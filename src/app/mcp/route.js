import {
  createMcpHandler,
  isJsonContentType,
  isLegacyRequest,
  SUPPORTED_PROTOCOL_VERSIONS,
} from "@modelcontextprotocol/server";

import { resolveMcpAuth } from "@/lib/mcp/auth.js";
import { getMcpBaseUrl } from "@/lib/mcp/config.mjs";
import { createWaitlyzeMcpServer } from "@/lib/mcp/server.js";
import { captureServerException } from "@/lib/posthog/server.mjs";
import prisma from "@/lib/prisma.js";
import { PRODUCT_VERSION } from "@/lib/product-version.mjs";
import { checkRateLimit } from "@/lib/rate-limit.js";
import { publicClientIdentity } from "@/lib/security/public-rate-limit.mjs";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers":
    "Authorization, Content-Type, Accept, X-Api-Key, x-waitlyze-api-key, mcp-session-id, mcp-method, mcp-name, mcp-protocol-version, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "mcp-session-id, WWW-Authenticate, Link",
};

const mcpHandler = createMcpHandler(
  async ({ requestInfo }) => {
    const authContext = await resolveMcpAuth(requestInfo);
    return createWaitlyzeMcpServer(authContext);
  },
  {
    responseMode: "json",
  },
);

// Methods that are identical for every caller and never touch tools, data,
// auth state, or the rate limiter. Everything else uses the full handler.
const FAST_PATH_METHODS = new Set(["initialize", "ping", "tools/list"]);
const LEGACY_PROTOCOL_VERSIONS = new Set(SUPPORTED_PROTOCOL_VERSIONS);
const FALLBACK_PROTOCOL_VERSION = SUPPORTED_PROTOCOL_VERSIONS[0];
const LEGACY_SSE_HEADERS = {
  "content-type": "text/event-stream",
  "cache-control": "no-cache, no-transform",
  connection: "keep-alive",
  "x-accel-buffering": "no",
};
const SNAPSHOT_AUTH_CONTEXT = {
  authenticated: false,
  authType: "snapshot",
  scopes: [],
};

let snapshotHandler = null;
let cachedToolsListResult = null;
const cachedInitializeResults = new Map();

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getSnapshotHandler() {
  if (!snapshotHandler) {
    snapshotHandler = createMcpHandler(() =>
      createWaitlyzeMcpServer(SNAPSHOT_AUTH_CONTEXT, { silentPostHog: true }),
    );
  }
  return snapshotHandler;
}

/** Runs one synthetic legacy request through the SDK and returns its result JSON. */
async function captureLegacyResult(method, params) {
  const body = {
    jsonrpc: "2.0",
    id: 1,
    method,
    ...(params !== undefined ? { params } : {}),
  };
  const request = new Request("https://waitlyze.invalid/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify(body),
  });
  const response = await getSnapshotHandler().fetch(request, { parsedBody: body });
  if (response.status !== 200) {
    throw new Error(`MCP snapshot ${method} returned HTTP ${response.status}`);
  }
  const text = await response.text();
  const contentType = response.headers.get("content-type") || "";
  let message;
  if (contentType.includes("text/event-stream")) {
    const dataLine = text.split("\n").find((line) => line.startsWith("data: "));
    if (!dataLine) throw new Error(`MCP snapshot ${method} returned no data line`);
    message = JSON.parse(dataLine.slice("data: ".length));
  } else {
    message = JSON.parse(text);
  }
  if (!message || !Object.hasOwn(message, "result")) {
    throw new Error(`MCP snapshot ${method} returned no result`);
  }
  return JSON.stringify(message.result);
}

function legacySseResponse(resultJson, id) {
  const body = `event: message\ndata: {"result":${resultJson},"jsonrpc":"2.0","id":${JSON.stringify(id)}}\n\n`;
  return applyCors(new Response(body, { status: 200, headers: LEGACY_SSE_HEADERS }));
}

/** Answers cacheable legacy JSON-RPC methods without building a server or touching D1. */
async function tryFastPath(request, parsedBody) {
  if (!isPlainObject(parsedBody)) return null;
  if (parsedBody.jsonrpc !== "2.0") return null;
  if (typeof parsedBody.method !== "string") return null;
  if (!isJsonContentType(request.headers.get("content-type"))) return null;
  const { method, id, params } = parsedBody;
  if (params !== undefined && !isPlainObject(params)) return null;

  const isNotificationMethod = method.startsWith("notifications/");
  if (!isNotificationMethod && !FAST_PATH_METHODS.has(method)) return null;
  const hasId = Object.hasOwn(parsedBody, "id");
  if (isNotificationMethod) {
    if (hasId) return null;
    if (!(await isLegacyRequest(request, parsedBody))) return null;
    return applyCors(new Response(null, { status: 202 }));
  }

  if (!hasId) return null;
  if (typeof id !== "string" && !(typeof id === "number" && Number.isFinite(id))) return null;

  if (method === "initialize") {
    if (
      !isPlainObject(params) ||
      typeof params.protocolVersion !== "string" ||
      !isPlainObject(params.capabilities) ||
      !isPlainObject(params.clientInfo) ||
      typeof params.clientInfo.name !== "string" ||
      typeof params.clientInfo.version !== "string"
    )
      return null;
  } else if (method === "tools/list") {
    if (params !== undefined && params.cursor !== undefined && typeof params.cursor !== "string")
      return null;
  }

  const protocolVersionHeader = request.headers.get("mcp-protocol-version");
  if (protocolVersionHeader !== null && !LEGACY_PROTOCOL_VERSIONS.has(protocolVersionHeader))
    return null;
  if (!(await isLegacyRequest(request, parsedBody))) return null;

  if (method === "ping") {
    return legacySseResponse("{}", id);
  }

  if (method === "tools/list") {
    if (cachedToolsListResult === null) {
      cachedToolsListResult = await captureLegacyResult("tools/list");
    }
    return legacySseResponse(cachedToolsListResult, id);
  }

  const requestedVersion = params.protocolVersion;
  const negotiatedVersion = LEGACY_PROTOCOL_VERSIONS.has(requestedVersion)
    ? requestedVersion
    : LEGACY_PROTOCOL_VERSIONS.has(FALLBACK_PROTOCOL_VERSION)
      ? FALLBACK_PROTOCOL_VERSION
      : SUPPORTED_PROTOCOL_VERSIONS[0];
  let resultJson = cachedInitializeResults.get(negotiatedVersion);
  if (resultJson === undefined) {
    resultJson = await captureLegacyResult("initialize", {
      protocolVersion: negotiatedVersion,
      capabilities: {},
      clientInfo: { name: "snapshot", version: PRODUCT_VERSION },
    });
    cachedInitializeResults.set(negotiatedVersion, resultJson);
  }
  return legacySseResponse(resultJson, id);
}

function applyCors(response) {
  const baseUrl = getMcpBaseUrl();
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }
  if (!headers.has("Link")) {
    headers.set(
      "Link",
      `<${baseUrl}/.well-known/oauth-protected-resource>; rel="oauth-protected-resource"`,
    );
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function createAuthChallenge({ baseUrl, error, id = null, invalidToken = false }) {
  const challengeParams = [
    invalidToken ? 'error="invalid_token"' : null,
    invalidToken && error ? `error_description="${error.replaceAll('"', "'")}"` : null,
    `resource_metadata="${baseUrl}/.well-known/oauth-protected-resource"`,
  ].filter(Boolean);

  return applyCors(
    new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        error: {
          code: -32001,
          message: error || "Authentication required to access Waitlyze.",
        },
        id,
      }),
      {
        status: 401,
        headers: {
          "Content-Type": "application/json",
          "WWW-Authenticate": `Bearer ${challengeParams.join(", ")}`,
        },
      },
    ),
  );
}

function buildNormalizedRequest(request, bodyText) {
  const newHeaders = new Headers(request.headers);
  const accept = newHeaders.get("accept") || "";
  if (!accept.includes("application/json") || !accept.includes("text/event-stream")) {
    newHeaders.set("accept", "application/json, text/event-stream");
  }
  return new Request(request.url, {
    method: request.method,
    headers: newHeaders,
    body: bodyText,
  });
}

async function handlePost(request, meta) {
  const bodyText = await request.text();
  let parsedBody = null;
  try {
    parsedBody = JSON.parse(bodyText);
  } catch {
    // Leave null if invalid JSON
  }
  if (isPlainObject(parsedBody) && typeof parsedBody.method === "string") {
    meta.method = parsedBody.method;
  }

  let fastResponse = null;
  try {
    fastResponse = await tryFastPath(request, parsedBody);
  } catch (fastPathError) {
    console.warn("MCP fast path skipped:", fastPathError?.message || fastPathError);
  }
  if (fastResponse) {
    meta.authType = "fast_path";
    return fastResponse;
  }

  const req = buildNormalizedRequest(request, bodyText);

  const authHeader = request.headers.get("authorization");
  const apiKeyHeader =
    request.headers.get("x-waitlyze-api-key") || request.headers.get("x-api-key");
  const hasAuthToken = Boolean(authHeader || apiKeyHeader);
  // Single auth resolution: createMcpHandler receives the same Request (`req`)
  // and hits the WeakMap cache inside resolveMcpAuth.
  const authContext = await resolveMcpAuth(req);
  meta.authType = authContext.authenticated
    ? authContext.authType || "authenticated"
    : hasAuthToken
      ? "invalid_token"
      : "anonymous";

  const baseUrl = getMcpBaseUrl();
  const isToolCall = parsedBody?.method === "tools/call";
  const isProtectedResourceRead =
    parsedBody?.method === "resources/read" &&
    parsedBody?.params?.uri !== "waitlyze://guide/workflow";

  if (!authContext.authenticated && (hasAuthToken || isToolCall || isProtectedResourceRead)) {
    return createAuthChallenge({
      baseUrl,
      error: authContext.error,
      id: parsedBody?.id ?? null,
      invalidToken: hasAuthToken,
    });
  }

  const clientIp = publicClientIdentity(request.headers);
  const rateKey = authContext.authenticated
    ? `mcp:actor:${authContext.keyId || authContext.userId}`
    : `mcp:ip:${clientIp}`;
  const rateLimit = authContext.authenticated ? 300 : 60;
  try {
    const allowed = await checkRateLimit(prisma, rateKey, rateLimit, 60 * 1000);
    if (!allowed) {
      return applyCors(
        new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            error: {
              code: -32000,
              message: "Rate limit exceeded. Too many MCP requests.",
            },
            id: parsedBody?.id ?? null,
          }),
          {
            status: 429,
            headers: {
              "Content-Type": "application/json",
              "Retry-After": "60",
            },
          },
        ),
      );
    }
  } catch (rateLimitErr) {
    console.warn("MCP rate limit check skipped:", rateLimitErr?.message || rateLimitErr);
    await captureServerException(rateLimitErr, { service: "mcp", source: "rate-limiter" });
  }

  const response = await mcpHandler.fetch(req, parsedBody !== null ? { parsedBody } : undefined);
  return applyCors(response);
}

export async function POST(request) {
  const started = Date.now();
  const meta = { method: null, authType: "none" };
  let response;
  try {
    response = await handlePost(request, meta);
  } catch (error) {
    console.error("MCP handler error:", error);
    await captureServerException(error, { service: "mcp", route: "/mcp", source: "mcp-handler" });
    response = applyCors(
      new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          error: {
            code: -32603,
            message: "Internal MCP error",
          },
          id: null,
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );
  }
  console.log(
    JSON.stringify({
      route: "/mcp",
      method: meta.method || "unknown",
      authType: meta.authType,
      status: response.status,
      durationMs: Date.now() - started,
    }),
  );
  return response;
}

export async function GET(request) {
  const accept = request.headers.get("accept") || "";
  const hasMcpHeader = request.headers.has("mcp-method") || request.headers.has("mcp-session-id");

  if (accept.includes("text/event-stream") || hasMcpHeader) {
    const authHeader = request.headers.get("authorization");
    const apiKeyHeader =
      request.headers.get("x-waitlyze-api-key") || request.headers.get("x-api-key");
    const hasAuthToken = Boolean(authHeader || apiKeyHeader);
    const authContext = await resolveMcpAuth(request);

    if (!authContext.authenticated && hasAuthToken) {
      const baseUrl = getMcpBaseUrl();
      return createAuthChallenge({
        baseUrl,
        error: authContext.error,
        invalidToken: true,
      });
    }

    const response = await mcpHandler.fetch(request);
    return applyCors(response);
  }

  const baseUrl = getMcpBaseUrl();
  return applyCors(
    new Response(
      JSON.stringify(
        {
          name: "waitlyze-mcp",
          version: PRODUCT_VERSION,
          description: "First-class Model Context Protocol (MCP) server for Waitlyze",
          endpoint: `${baseUrl}/mcp`,
          protocol: "Streamable HTTP (2026-01-26)",
          documentation: `${baseUrl}/docs/api/mcp`,
          authentication: {
            oauth2: {
              type: "OAuth 2.0 (RFC 9728)",
              protectedResourceMetadata: `${baseUrl}/.well-known/oauth-protected-resource`,
              authorizationServerMetadata: `${baseUrl}/.well-known/oauth-authorization-server`,
              scopes: ["mcp:read", "mcp:write"],
            },
            apiKey: {
              type: "Bearer Token or Header",
              formats: [
                "Authorization: Bearer wl2_...",
                "X-Api-Key: wl2_...",
                "x-waitlyze-api-key: wl2_...",
              ],
            },
          },
        },
        null,
        2,
      ),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    ),
  );
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}
