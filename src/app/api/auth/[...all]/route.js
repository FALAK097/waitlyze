import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";
import { captureServerException } from "@/lib/posthog/server.mjs";

const { GET: handleAuth } = toNextJsHandler(auth);

async function handleRequest(request) {
  try {
    return await handleAuth(request);
  } catch (error) {
    if (error?.code !== "RATE_LIMIT_UNAVAILABLE") throw error;

    const storageCode = error.cause?.code;
    await captureServerException(error, {
      service: "auth",
      source: "auth-rate-limit",
      method: request.method,
      status: 503,
      storage_error_code:
        typeof storageCode === "string" && /^P\d{4}$/.test(storageCode) ? storageCode : undefined,
    });
    return Response.json(
      { code: error.code, message: error.message },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60" } },
    );
  }
}

export { handleRequest as GET, handleRequest as POST };
