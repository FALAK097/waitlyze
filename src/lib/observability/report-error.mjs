import { PostHog } from "posthog-node";

function scrubError(error) {
  if (!(error instanceof Error)) return new Error("Non-Error exception");
  // Prisma validation messages can embed complete queries and customer values.
  const prisma = error.name?.startsWith("Prisma");
  const redact = (text) =>
    String(text)
      .replace(/(https?:\/\/[^\s?#]+)[?#][^\s)]+/g, "$1?[redacted]")
      .replace(/Bearer\s+[^\s]+/gi, "Bearer [redacted]")
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]");
  const safe = new Error(
    prisma ? `${error.name}: ${error.code || "database failure"}` : redact(error.message),
  );
  safe.name = error.name;
  if (error.stack)
    safe.stack = [
      `${safe.name}: ${safe.message}`,
      ...error.stack
        .split("\n")
        .filter((line) => /^\s+at /.test(line))
        .map(redact),
    ].join("\n");
  return safe;
}

export function isLocalHostname(hostname) {
  const normalized = String(hostname || "")
    .toLowerCase()
    .replace(/\.$/, "");
  return (
    !normalized ||
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]" ||
    normalized.endsWith(".localhost")
  );
}

export function shouldReportError(config, properties = {}) {
  if (properties?.__local === true) return false;
  const nodeEnv =
    config?.NODE_ENV ?? (typeof process !== "undefined" ? process.env?.NODE_ENV : undefined);
  if (nodeEnv && nodeEnv !== "production") return false;
  if (config?.BETTER_AUTH_URL) {
    try {
      if (isLocalHostname(new URL(config.BETTER_AUTH_URL).hostname)) return false;
    } catch {
      // Ignore malformed configured URLs and continue checking other guards.
    }
  }
  return true;
}

// Request-owned clients avoid cross-request I/O in Workers. No bodies, cookies,
// query strings, or credentials are attached to error events.
export async function reportError(error, config, properties = {}) {
  if (!shouldReportError(config, properties)) return;
  const token = config.POSTHOG_PROJECT_TOKEN || config.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token) return;
  const { __local: _local, ...safeProperties } = properties;
  try {
    const client = new PostHog(token, {
      host: config.POSTHOG_HOST || config.NEXT_PUBLIC_POSTHOG_HOST,
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 3000,
      fetchRetryCount: 0,
      disableGeoip: true,
    });
    await client.captureExceptionImmediate(scrubError(error), crypto.randomUUID(), {
      $process_person_profile: false,
      environment: config.NODE_ENV || "production",
      ...safeProperties,
    });
  } catch {
    console.warn("Error reporting failed");
  }
}

export function requestErrorProperties(request, route) {
  return {
    route: route || "unknown",
    method: request.method,
    service: route?.startsWith("/mcp") ? "mcp" : route?.startsWith("/api") ? "api" : "web",
  };
}
