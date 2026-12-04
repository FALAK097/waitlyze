export async function onRequestError(error, request, context) {
  const { captureServerException } = await import("./lib/posthog/server.mjs");
  const { requestErrorProperties } = await import("./lib/observability/report-error.mjs");
  await captureServerException(error, {
    ...requestErrorProperties(request, context.routePath),
    source: "next-request",
    route_type: context.routeType,
    digest: error?.digest,
  });
}
