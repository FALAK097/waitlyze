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

// Request-owned clients avoid cross-request I/O in Workers. No bodies, cookies,
// query strings, or credentials are attached to error events.
export async function reportError(error, config, properties = {}) {
  const token = config.POSTHOG_PROJECT_TOKEN || config.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token) return;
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
      ...properties,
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
