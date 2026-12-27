export async function onRequestError(error, request, context) {
  const { isLocalHostname, requestErrorProperties } =
    await import("./lib/observability/report-error.mjs");
  const rawHost = Array.isArray(request?.headers?.host)
    ? request.headers.host[0]
    : request?.headers?.host;
  const host = typeof rawHost === "string" ? rawHost.replace(/:\d+$/, "") : "";
  if (host && isLocalHostname(host)) return;

  const message = error instanceof Error ? error.message : String(error || "");
  if (
    message === "Invalid Server Actions request." ||
    (error?.name === "TypeError" && message.includes("No initial boundary string"))
  ) {
    const cfContext = globalThis[Symbol.for("__cloudflare-context__")];
    if (cfContext?.ctx) cfContext.ctx.__waitlyzeErrorReported = true;
    return;
  }

  const { captureServerException } = await import("./lib/posthog/server.mjs");
  await captureServerException(error, {
    ...requestErrorProperties(request, context.routePath),
    source: "next-request",
    route_type: context.routeType,
    digest: error?.digest,
  });
}
