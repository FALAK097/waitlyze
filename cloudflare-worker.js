// OpenNext generates this entrypoint at build time.
// @ts-ignore
import nextWorker from "./.open-next/worker.js";
import {
  appendVaryAccept,
  isCacheablePublicDocument,
  isCacheablePublicResponse,
  publicDocumentCacheHeaders,
  publicDocumentCacheKey,
} from "./src/lib/edge-public-page-cache.mjs";
import {
  MCP_DEFAULT_PROTOCOL_VERSION,
  MCP_INITIALIZE_RESULT_PREFIX,
  MCP_INITIALIZE_RESULT_SUFFIX,
  MCP_LEGACY_PROTOCOL_VERSIONS,
  MCP_PROMPTS_LIST_RESULT_JSON,
  MCP_RESOURCES_LIST_RESULT_JSON,
  MCP_RESOURCE_TEMPLATES_LIST_RESULT_JSON,
  MCP_TOOLS_LIST_RESULT_JSON,
} from "./src/lib/mcp/edge-cache.mjs";
import { reportError } from "./src/lib/observability/report-error.mjs";
import { isPostHogRelayPath, proxyPostHogRequest } from "./src/lib/posthog/proxy.mjs";

// The OpenNext cache implementations use these durable object exports.
// @ts-ignore
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

const MACHINE_PATHS = new Set(["/agent-instructions.md", "/ai.txt", "/llms.txt", "/llms-full.txt"]);
const MARKDOWN_TYPE = "text/markdown";

function prefersMarkdown(acceptHeader) {
  if (!acceptHeader?.toLowerCase().includes(MARKDOWN_TYPE)) return false;
  const entries = acceptHeader.split(",").map((entry) => {
    const [type, ...params] = entry.trim().split(";");
    let quality = 1;
    for (const param of params) {
      const [key, value] = param.trim().split("=");
      if (key.toLowerCase() === "q") quality = Number.parseFloat(value) || 0;
    }
    return { type: type.trim().toLowerCase(), quality };
  });

  const markdown = entries.find((entry) => entry.type === MARKDOWN_TYPE);
  if (!markdown || markdown.quality <= 0) return false;
  const html =
    entries.find((entry) => entry.type === "text/html") ??
    entries.find((entry) => entry.type === "text/*") ??
    entries.find((entry) => entry.type === "*/*");
  return !html || markdown.quality > html.quality;
}

function hasSessionCookie(request) {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return false;
  const names = new Set([
    "ba.session_token",
    "ba-session_token",
    "ba_session_token",
    "__Secure-ba.session_token",
    "__Secure-ba-session_token",
    "__Secure-ba_session_token",
    "better-auth.session_token",
    "__Secure-better-auth.session_token",
    "ba.session_data",
    "ba-session_data",
    "ba_session_data",
    "__Secure-ba.session_data",
    "__Secure-ba-session_data",
    "__Secure-ba_session_data",
    "better-auth.session_data",
    "__Secure-better-auth.session_data",
  ]);
  return cookieHeader.split(";").some((cookie) => {
    const name = cookie.trim().split("=", 1)[0];
    return names.has(name);
  });
}

const WELL_KNOWN_CACHE_PATHS = new Set([
  "/.well-known/oauth-authorization-server",
  "/.well-known/oauth-protected-resource",
  "/.well-known/openid-configuration",
  "/.well-known/api-catalog",
]);
const WELL_KNOWN_CACHE_STATUSES = new Set([200, 302]);
const EDGE_HEALTH_CACHE_TTL_MS = 30 * 1000;
const EDGE_HEALTH_FAILURE_TTL_MS = 5 * 1000;

let edgeHealthProbe = { expiresAt: 0, ok: true, latencyMs: 0 };

async function probeDatabaseForEdgeHealth(env) {
  const now = Date.now();
  if (edgeHealthProbe.expiresAt > now) return edgeHealthProbe;
  const start = Date.now();
  try {
    await env.DB.prepare("SELECT 1").first();
    edgeHealthProbe = {
      expiresAt: now + EDGE_HEALTH_CACHE_TTL_MS,
      ok: true,
      latencyMs: Date.now() - start,
    };
  } catch {
    edgeHealthProbe = {
      expiresAt: now + EDGE_HEALTH_FAILURE_TTL_MS,
      ok: false,
      latencyMs: Date.now() - start,
    };
  }
  return edgeHealthProbe;
}

async function edgeHealthResponse(request, env, pathname) {
  const probe = await probeDatabaseForEdgeHealth(env);
  const status = probe.ok ? 200 : 503;
  const isApiV1 = pathname === "/api/v1/health";
  const payload = isApiV1
    ? { status: probe.ok ? "ok" : "degraded", component: "api" }
    : {
        status: probe.ok ? "ok" : "degraded",
        database: probe.ok ? "connected" : "disconnected",
        latencyMs: probe.latencyMs,
        timestamp: new Date().toISOString(),
      };
  const headers = {
    "content-type": "application/json",
    "cache-control": isApiV1 ? "no-store" : "no-store, no-cache, must-revalidate",
  };
  if (request.method === "HEAD") return new Response(null, { status, headers });
  return new Response(JSON.stringify(payload), { status, headers });
}

async function serveWellKnownWithEdgeCache(request, env, ctx) {
  const cacheUrl = new URL(request.url);
  cacheUrl.search = "";
  cacheUrl.searchParams.set("__waitlyze_version", env.CF_VERSION_METADATA?.id || "unknown");
  const cacheKey = new Request(cacheUrl.toString(), { method: "GET" });
  const cached = await caches.default.match(cacheKey);
  if (cached) {
    return new Response(cached.body, {
      status: cached.status,
      statusText: cached.statusText,
      headers: new Headers(cached.headers),
    });
  }
  const response = await nextWorker.fetch(request, env, ctx);
  const headers = new Headers(response.headers);
  if (!headers.has("cache-control")) {
    headers.set("cache-control", "public, max-age=3600");
  }
  const cacheControl = headers.get("cache-control") || "";
  const canCache =
    WELL_KNOWN_CACHE_STATUSES.has(response.status) &&
    !headers.has("set-cookie") &&
    !cacheControl.includes("no-store") &&
    !cacheControl.includes("private");
  if (!canCache) {
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
  const toCache = new Response(response.clone().body, {
    status: response.status,
    statusText: response.statusText,
    headers: new Headers(headers),
  });
  ctx.waitUntil(caches.default.put(cacheKey, toCache).catch(() => {}));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// MCP handshake/list methods are identical for every caller. Serving them here,
// before Next.js loads the /mcp route chunk, avoids paying the OpenNext route
// module-evaluation CPU on every cold isolate and directory-crawler request.
const MCP_EDGE_FAST_METHODS = new Set([
  "initialize",
  "ping",
  "tools/list",
  "prompts/list",
  "resources/list",
  "resources/templates/list",
]);
const MCP_EDGE_MAX_BODY_BYTES = 64 * 1024;
const MCP_EDGE_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers":
    "Authorization, Content-Type, Accept, X-Api-Key, x-waitlyze-api-key, mcp-session-id, mcp-method, mcp-name, mcp-protocol-version, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "mcp-session-id, WWW-Authenticate, Link",
};

function mcpEdgeBaseHeaders(baseUrl) {
  const headers = new Headers(MCP_EDGE_CORS_HEADERS);
  headers.set(
    "Link",
    `<${baseUrl}/.well-known/oauth-protected-resource>; rel="oauth-protected-resource"`,
  );
  return headers;
}

function mcpEdgeSseHeaders(baseUrl) {
  const headers = mcpEdgeBaseHeaders(baseUrl);
  headers.set("content-type", "text/event-stream");
  headers.set("cache-control", "no-cache, no-transform");
  headers.set("connection", "keep-alive");
  headers.set("x-accel-buffering", "no");
  return headers;
}

function mcpEdgeSseResponse(resultJson, id, baseUrl) {
  const body = `event: message\ndata: {"result":${resultJson},"jsonrpc":"2.0","id":${JSON.stringify(id)}}\n\n`;
  return new Response(body, { status: 200, headers: mcpEdgeSseHeaders(baseUrl) });
}

function mcpEdgeMethodNotFoundResponse(id, baseUrl) {
  const body = `event: message\ndata: {"jsonrpc":"2.0","id":${JSON.stringify(id)},"error":{"code":-32601,"message":"Method not found"}}\n\n`;
  return new Response(body, { status: 200, headers: mcpEdgeSseHeaders(baseUrl) });
}

function hasMcpAuthHeaders(headers) {
  return (
    headers.has("authorization") || headers.has("x-api-key") || headers.has("x-waitlyze-api-key")
  );
}

const MCP_FULL_HANDLER_METHODS = new Set([
  "tools/call",
  "resources/read",
  "resources/subscribe",
  "resources/unsubscribe",
  "prompts/get",
  "completion/complete",
  "logging/setLevel",
]);

function hasModernEnvelope(params) {
  return Boolean(
    params &&
    typeof params === "object" &&
    params._meta &&
    typeof params._meta === "object" &&
    Object.keys(params._meta).some((key) => key.includes("modelcontextprotocol")),
  );
}

function mcpEdgeJsonHeaders(baseUrl) {
  const headers = mcpEdgeBaseHeaders(baseUrl);
  headers.set("content-type", "application/json");
  headers.set("cache-control", "no-store");
  return headers;
}

function mcpEdgeJsonError(status, code, message, id, baseUrl, data) {
  const error = data === undefined ? { code, message } : { code, message, data };
  return new Response(JSON.stringify({ jsonrpc: "2.0", error, id: id === undefined ? null : id }), {
    status,
    headers: mcpEdgeJsonHeaders(baseUrl),
  });
}

function mcpEdgeModernMismatchResponse(method, id, protocolVersion, baseUrl) {
  if (method === "initialize") {
    const message =
      "Bad Request: the request headers and body disagree: an initialize request (legacy handshake) was sent with a modern MCP-Protocol-Version header";
    return mcpEdgeJsonError(400, -32020, message, id, baseUrl, {
      mismatch: { header: protocolVersion, body: message },
    });
  }
  // The SDK rejects modern-only list probes without a modern envelope with an empty 400.
  return new Response(null, { status: 400, headers: mcpEdgeBaseHeaders(baseUrl) });
}

function buildMcpEdgeFastPath(bodyText, request, baseUrl) {
  if (bodyText.length > MCP_EDGE_MAX_BODY_BYTES) return null;
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) return null;
  let parsedBody;
  try {
    parsedBody = JSON.parse(bodyText);
  } catch {
    return mcpEdgeJsonError(400, -32700, "Parse error", null, baseUrl);
  }
  if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) return null;
  if (parsedBody.jsonrpc !== "2.0" || typeof parsedBody.method !== "string") {
    return mcpEdgeJsonError(400, -32600, "Invalid Request", parsedBody.id, baseUrl);
  }
  const { method, id, params } = parsedBody;
  const hasId = Object.hasOwn(parsedBody, "id");
  const validId = typeof id === "string" || (typeof id === "number" && Number.isFinite(id));

  // Probing methods that this server does not implement: answer with the same
  // JSON-RPC Method-not-found error the SDK handler returns, without loading it.
  if (method === "server/discover" || method === "subscriptions/listen") {
    if (!hasId || !validId) return null;
    return mcpEdgeMethodNotFoundResponse(id, baseUrl);
  }
  // Notifications are fire-and-forget for every protocol era; acknowledge cheaply.
  if (method.startsWith("notifications/")) {
    if (hasId && id !== undefined) return null;
    return new Response(null, { status: 202, headers: mcpEdgeBaseHeaders(baseUrl) });
  }
  if (!MCP_EDGE_FAST_METHODS.has(method)) {
    if (MCP_FULL_HANDLER_METHODS.has(method)) return null;
    if (!hasId || !validId) return null;
    return mcpEdgeMethodNotFoundResponse(id, baseUrl);
  }
  if (!hasId || !validId) return mcpEdgeJsonError(400, -32600, "Invalid Request", null, baseUrl);
  if (
    params !== undefined &&
    (params === null || typeof params !== "object" || Array.isArray(params))
  )
    return mcpEdgeJsonError(400, -32602, "Invalid params", id, baseUrl);

  const protocolVersion = request.headers.get("mcp-protocol-version");
  const legacy = !protocolVersion || MCP_LEGACY_PROTOCOL_VERSIONS.has(protocolVersion);
  if (!legacy) {
    // A real 2026-07-28 client carries a modern request envelope; leave it to the SDK.
    if (hasModernEnvelope(params)) return null;
    return mcpEdgeModernMismatchResponse(method, id, protocolVersion, baseUrl);
  }

  if (method === "initialize") {
    if (
      !params ||
      typeof params.protocolVersion !== "string" ||
      typeof params.capabilities !== "object" ||
      params.capabilities === null ||
      Array.isArray(params.capabilities) ||
      typeof params.clientInfo !== "object" ||
      params.clientInfo === null ||
      typeof params.clientInfo.name !== "string" ||
      typeof params.clientInfo.version !== "string"
    )
      return mcpEdgeJsonError(400, -32602, "Invalid params", id, baseUrl);
    const negotiatedVersion = MCP_LEGACY_PROTOCOL_VERSIONS.has(params.protocolVersion)
      ? params.protocolVersion
      : MCP_DEFAULT_PROTOCOL_VERSION;
    const resultJson =
      MCP_INITIALIZE_RESULT_PREFIX + negotiatedVersion + MCP_INITIALIZE_RESULT_SUFFIX;
    return mcpEdgeSseResponse(resultJson, id, baseUrl);
  }
  if (method === "ping") return mcpEdgeSseResponse("{}", id, baseUrl);
  // Plain lists only; paginated cursors fall back to the SDK handler.
  if (params && params.cursor !== undefined) return null;
  if (method === "tools/list") {
    return mcpEdgeSseResponse(MCP_TOOLS_LIST_RESULT_JSON, id, baseUrl);
  }
  // Public list snapshots are served to anonymous callers. Authenticated callers
  // may see per-workspace resources, so their requests stay on the full handler.
  if (hasMcpAuthHeaders(request.headers)) return null;
  if (method === "prompts/list") {
    return mcpEdgeSseResponse(MCP_PROMPTS_LIST_RESULT_JSON, id, baseUrl);
  }
  if (method === "resources/list") {
    return mcpEdgeSseResponse(MCP_RESOURCES_LIST_RESULT_JSON, id, baseUrl);
  }
  if (method === "resources/templates/list") {
    return mcpEdgeSseResponse(MCP_RESOURCE_TEMPLATES_LIST_RESULT_JSON, id, baseUrl);
  }
  return null;
}

function getHost(request) {
  return new URL(request.url).hostname.toLowerCase().replace(/\.$/, "");
}

function isPlatformHost(hostname) {
  return (
    !hostname ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".workers.dev")
  );
}

function rewriteRequest(request, pathname, search, extraHeaders = {}) {
  const url = new URL(request.url);
  url.pathname = pathname;
  url.search = search;
  const headers = new Headers(request.headers);
  for (const [name, value] of Object.entries(extraHeaders)) headers.set(name, value);
  return new Request(url, { method: request.method, headers, cf: request.cf });
}

function assetHeaders(object) {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("last-modified", object.uploaded.toUTCString());
  headers.set("content-length", String(object.size));
  if (!headers.has("cache-control"))
    headers.set("cache-control", "public, max-age=300, s-maxage=300");
  headers.set("access-control-allow-origin", "*");
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-security-policy", "default-src 'none'; sandbox");
  return headers;
}

async function servePublicAsset(request, bucket, ctx) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, HEAD, OPTIONS",
        "access-control-allow-headers": "If-None-Match, Range",
        "access-control-max-age": "86400",
      },
    });
  }
  if (request.method !== "GET" && request.method !== "HEAD")
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD, OPTIONS" },
    });

  let key;
  try {
    key = decodeURIComponent(new URL(request.url).pathname.slice(1));
  } catch {
    return new Response("Not found", { status: 404 });
  }
  if (!key || key.includes("/") || key.includes("\\") || key === "." || key === "..")
    return new Response("Not found", { status: 404 });

  const cacheUrl = new URL(request.url);
  cacheUrl.pathname = `/${encodeURIComponent(key)}`;
  cacheUrl.search = "";
  const cacheKey = new Request(cacheUrl);
  if (request.method === "GET" && !request.headers.has("range")) {
    const cached = await caches.default.match(cacheKey);
    if (cached) {
      const ifNoneMatch = request.headers.get("if-none-match");
      if (ifNoneMatch?.split(",").some((value) => value.trim() === cached.headers.get("etag")))
        return new Response(null, { status: 304, headers: cached.headers });
      return cached;
    }
  }

  const object = await bucket.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = assetHeaders(object);
  const ifNoneMatch = request.headers.get("if-none-match");
  if (ifNoneMatch?.split(",").some((value) => value.trim() === object.httpEtag))
    return new Response(null, { status: 304, headers });
  const response = new Response(request.method === "HEAD" ? null : object.body, { headers });
  if (request.method === "GET" && !request.headers.has("range"))
    ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
  return response;
}

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = getHost(request);
    const appRoot = String(env.APP_ROOT_DOMAIN || "waitlyze.com").toLowerCase();

    // Collapse every public HTTP URL onto its HTTPS equivalent before cache,
    // markdown negotiation, or custom-domain routing can serve duplicate HTML.
    // Keep local development on plain HTTP so `wrangler dev` remains usable.
    if (url.protocol === "http:" && !isPlatformHost(hostname)) {
      const target = new URL(url.toString());
      target.protocol = "https:";
      return Response.redirect(target.toString(), 301);
    }

    // Permanent www → apex redirect that preserves path and query, so www can
    // never serve duplicate content even if the zone-level rule is removed.
    if (hostname === `www.${appRoot}`) {
      const target = new URL(url.toString());
      target.hostname = appRoot;
      target.protocol = "https:";
      return Response.redirect(target.toString(), 308);
    }

    // Redirect any *.workers.dev subdomain access to the canonical apex domain.
    if (hostname.endsWith(".workers.dev")) {
      const target = new URL(url.toString());
      target.hostname = appRoot;
      target.protocol = "https:";
      return Response.redirect(target.toString(), 308);
    }

    // Google has discovered and indexed both HTTP and HTTPS versions of the
    // same public pages. Canonical tags are only hints, so make the preferred
    // transport unambiguous before any app, asset, or custom-domain handling.
    if (url.protocol !== "https:" && !isPlatformHost(hostname)) {
      const target = new URL(url.toString());
      target.protocol = "https:";
      return Response.redirect(target.toString(), 308);
    }

    // The wildcard SaaS route also receives the custom R2 hostname. Serve it
    // from the existing private bucket binding rather than forwarding it to
    // the Next.js application or exposing the bucket's S3 endpoint.
    if (hostname === `assets.${appRoot}` && url.pathname === "/__health") {
      if (!["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 405 });
      // A missing probe object is fine: the read verifies the live R2 binding.
      try {
        await env.WAITLYZE_UPLOADS.head("__waitlyze_health_probe__");
        return new Response(
          request.method === "HEAD" ? null : '{"status":"ok","component":"assets"}',
          { headers: { "content-type": "application/json", "cache-control": "no-store" } },
        );
      } catch {
        return new Response(null, { status: 503, headers: { "cache-control": "no-store" } });
      }
    }
    if (hostname === `assets.${appRoot}`)
      return servePublicAsset(request, env.WAITLYZE_UPLOADS, ctx);

    const isAppHost = hostname === appRoot || hostname?.endsWith(`.${appRoot}`);
    const isCustomHost = Boolean(appRoot) && !isPlatformHost(hostname) && !isAppHost;
    const { pathname } = url;
    const isReadMethod = request.method === "GET" || request.method === "HEAD";

    const isPlatform = isPlatformHost(hostname);
    const shouldSendHsts = url.protocol === "https:" && !isPlatform;
    const isSensitiveFramePath =
      pathname.startsWith("/onboarding") ||
      pathname.startsWith("/connect") ||
      pathname.startsWith("/projects") ||
      pathname.startsWith("/api-keys") ||
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/waitlists") ||
      pathname.startsWith("/settings") ||
      pathname.startsWith("/accept-invitation") ||
      pathname.startsWith("/verify");
    const isSecretTokenPath =
      pathname.startsWith("/verify/") || pathname.startsWith("/accept-invitation/");
    const isNonIndexableAsset =
      pathname.startsWith("/og/") ||
      pathname === "/opengraph-image" ||
      pathname === "/apple-icon.png" ||
      pathname === "/icon.svg" ||
      MACHINE_PATHS.has(pathname);
    const finalizeResponse = (response, { varyAccept = false } = {}) => {
      const headers = new Headers(response.headers);
      if (isNonIndexableAsset && !headers.has("x-robots-tag")) {
        headers.set("x-robots-tag", "noindex");
      }
      if (shouldSendHsts && !headers.has("strict-transport-security")) {
        headers.set("strict-transport-security", "max-age=31536000; includeSubDomains");
      }
      if (!headers.has("x-content-type-options")) {
        headers.set("x-content-type-options", "nosniff");
      }
      if (!headers.has("referrer-policy")) {
        headers.set(
          "referrer-policy",
          isSecretTokenPath ? "no-referrer" : "strict-origin-when-cross-origin",
        );
      }
      if (!headers.has("permissions-policy")) {
        headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
      }
      if (isSensitiveFramePath) {
        if (!headers.has("x-frame-options")) {
          headers.set("x-frame-options", "DENY");
        }
        if (!headers.has("content-security-policy")) {
          headers.set("content-security-policy", "frame-ancestors 'none'");
        }
      }
      if (
        isReadMethod &&
        pathname.startsWith("/_next/static/") &&
        !headers.has("access-control-allow-origin")
      ) {
        headers.set("access-control-allow-origin", "*");
      }
      if (varyAccept) appendVaryAccept(headers);
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    };

    if (!isCustomHost && isPostHogRelayPath(pathname)) {
      return proxyPostHogRequest(request, { env, ctx });
    }

    if (MACHINE_PATHS.has(pathname))
      return finalizeResponse(await nextWorker.fetch(request, env, ctx));

    if (!isCustomHost && pathname === "/mcp" && request.method === "POST") {
      const bodyText = await request.text();
      const fastResponse = buildMcpEdgeFastPath(bodyText, request, `https://${appRoot}`);
      if (fastResponse) return finalizeResponse(fastResponse);
      const replayHeaders = new Headers(request.headers);
      replayHeaders.delete("content-length");
      const replay = new Request(request.url, {
        method: "POST",
        headers: replayHeaders,
        body: bodyText,
      });
      return finalizeResponse(await nextWorker.fetch(replay, env, ctx));
    }

    if (
      !isCustomHost &&
      isReadMethod &&
      (pathname === "/changelog" ||
        pathname === "/docs/changelog" ||
        pathname === "/docs/changelog.md")
    ) {
      return Response.redirect("https://waitlyze.userjot.com/updates", 308);
    }

    if (!isCustomHost) {
      // Well-known URIs (RFC 8615) are fixed machine endpoints — never rewrite
      // them into the markdown catalog.
      const directMarkdown =
        isReadMethod &&
        pathname.endsWith(".md") &&
        !pathname.startsWith("/api") &&
        !pathname.startsWith("/.well-known/") &&
        !pathname.startsWith("/llms.mdx/");
      const negotiatedMarkdown =
        isReadMethod &&
        prefersMarkdown(request.headers.get("accept")) &&
        !pathname.startsWith("/api") &&
        !pathname.startsWith("/_next") &&
        !pathname.startsWith("/domain") &&
        !pathname.startsWith("/.well-known/") &&
        !pathname.startsWith("/llms.mdx/");
      if (directMarkdown || negotiatedMarkdown) {
        const cleanPath = directMarkdown ? pathname.replace(/\.md$/, "") : pathname;
        const mdResponse = await nextWorker.fetch(
          rewriteRequest(request, "/api/md", `?path=${encodeURIComponent(cleanPath || "/")}`, {
            "x-waitlyze-markdown-path": cleanPath || "/",
          }),
          env,
          ctx,
        );
        return finalizeResponse(mdResponse, { varyAccept: true });
      }
    }

    const protectedRoute =
      pathname.startsWith("/onboarding") ||
      pathname.startsWith("/projects") ||
      pathname.startsWith("/api-keys") ||
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/waitlists") ||
      pathname.startsWith("/settings");
    if (protectedRoute && !hasSessionCookie(request))
      return Response.redirect(new URL("/", request.url), 307);

    const isFileRequest = /\.[a-z0-9]+$/i.test(pathname);
    if (
      isCustomHost &&
      isReadMethod &&
      !isFileRequest &&
      pathname !== "/domain" &&
      !pathname.startsWith("/api") &&
      !pathname.startsWith("/_next/")
    ) {
      return finalizeResponse(
        await nextWorker.fetch(rewriteRequest(request, "/domain", ""), env, ctx),
      );
    }

    if (!isCustomHost && isReadMethod) {
      if (
        (pathname === "/api/health" &&
          (url.searchParams.get("component") || "database") === "database") ||
        pathname === "/api/v1/health"
      ) {
        return finalizeResponse(await edgeHealthResponse(request, env, pathname));
      }
      if (
        pathname === "/api/auth/get-session" &&
        request.method === "GET" &&
        !hasSessionCookie(request)
      ) {
        return finalizeResponse(
          new Response("null", {
            status: 200,
            headers: { "content-type": "application/json", "cache-control": "no-store" },
          }),
        );
      }
    }

    if (
      !isCustomHost &&
      request.method === "GET" &&
      WELL_KNOWN_CACHE_PATHS.has(pathname) &&
      !request.headers.has("cookie") &&
      !request.headers.has("authorization")
    ) {
      return finalizeResponse(await serveWellKnownWithEdgeCache(request, env, ctx));
    }

    if (isCacheablePublicDocument(request)) {
      // Next's static HTML is normally read from the incremental cache on
      // every request. Keep these anonymous documents in the Worker region's
      // cache for up to 1 hour to match the hourly ISR revalidation on covered
      // pages; the cache key includes the deployment version id so new
      // releases invalidate entries immediately.
      const cacheKey = publicDocumentCacheKey(request, env.CF_VERSION_METADATA?.id);
      const cached = await caches.default.match(cacheKey);
      if (cached) {
        const headers = publicDocumentCacheHeaders(cached.headers);
        headers.set("x-waitlyze-public-cache", "HIT");
        return finalizeResponse(
          new Response(cached.body, {
            status: cached.status,
            statusText: cached.statusText,
            headers,
          }),
          { varyAccept: true },
        );
      }
      const response = await nextWorker.fetch(request, env, ctx);
      if (isCacheablePublicResponse(response)) {
        const headers = publicDocumentCacheHeaders(response.headers, { stored: true });
        headers.set("x-waitlyze-public-cache", "HIT");
        const toCache = new Response(response.clone().body, {
          status: response.status,
          headers,
        });
        ctx.waitUntil(caches.default.put(cacheKey, toCache));
        const originalHeaders = publicDocumentCacheHeaders(response.headers);
        originalHeaders.set("x-waitlyze-public-cache", "MISS");
        return finalizeResponse(
          new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers: originalHeaders,
          }),
          { varyAccept: true },
        );
      }
      return finalizeResponse(response, { varyAccept: !isCustomHost && isReadMethod });
    }

    const upstream = await nextWorker.fetch(request, env, ctx);
    const shouldVaryAccept =
      !isCustomHost &&
      isReadMethod &&
      !isFileRequest &&
      !pathname.startsWith("/api") &&
      !pathname.startsWith("/_next");
    return finalizeResponse(upstream, { varyAccept: shouldVaryAccept });
  },

  // Cloudflare Email Sending lifecycle events (event subscription → queue).
  // Forward each batch to the app's internal ingestion route, which applies
  // permanent bounces and complaints to workspace suppression.
  async queue(batch, env, ctx) {
    const appRoot = String(env.APP_ROOT_DOMAIN || "waitlyze.com").toLowerCase();
    const events = [];
    for (const message of batch.messages) {
      try {
        events.push(message.body);
      } catch {
        // A malformed body must not block the rest of the batch.
      }
    }
    if (!events.length) {
      for (const message of batch.messages) message.ack();
      return;
    }
    let ok = false;
    try {
      const response = await env.WORKER_SELF_REFERENCE.fetch(
        new Request(`https://${appRoot}/api/internal/email-events`, {
          method: "POST",
          headers: {
            authorization: `Bearer ${env.EMAIL_EVENTS_SECRET || env.OUTBOX_DISPATCH_SECRET || ""}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ events }),
        }),
      );
      ok = response.ok;
      if (!ok) {
        console.error("email-event ingestion returned", response.status);
        ctx.waitUntil(
          reportError(new Error(`Email event ingestion HTTP ${response.status}`), env, {
            service: "email-queue",
            source: "queue",
            queue: batch.queue,
          }),
        );
      }
    } catch (error) {
      console.error("email-event ingestion failed:", error?.name || error?.message || "unknown");
      ctx.waitUntil(
        reportError(error, env, { service: "email-queue", source: "queue", queue: batch.queue }),
      );
    }
    for (const message of batch.messages) {
      if (ok) message.ack();
      else message.retry();
    }
  },
};

export default {
  ...worker,
  async fetch(request, env, ctx) {
    const isLocalRequest = isPlatformHost(getHost(request));
    if (isLocalRequest) ctx.__waitlyzeLocalRequest = true;
    try {
      const response = await worker.fetch(request, env, ctx);
      if (
        !isLocalRequest &&
        response.status >= 500 &&
        !ctx.__waitlyzeErrorReported &&
        !isPostHogRelayPath(new URL(request.url).pathname)
      ) {
        ctx.waitUntil(
          reportError(new Error(`Worker returned HTTP ${response.status}`), env, {
            service: "worker",
            source: "http-response",
            method: request.method,
            status: response.status,
          }),
        );
      }
      return response;
    } catch (error) {
      if (!isLocalRequest) {
        ctx.waitUntil(
          reportError(error, env, {
            service: "worker",
            source: "worker-fetch",
            method: request.method,
          }),
        );
      }
      throw error;
    }
  },
};
