import { McpServer } from "@modelcontextprotocol/server";
import { instrument } from "@posthog/mcp";

import { getServerPostHog } from "@/lib/posthog/server.mjs";
import { PRODUCT_VERSION } from "@/lib/product-version.mjs";

import { registerWaitlyzePrompts } from "./prompts.js";
import { registerWaitlyzeResources } from "./resources.js";
import { addReviewSafeToolAnnotations } from "./review-annotations.mjs";
import { registerWaitlyzeTools } from "./tools.js";

const NOOP_POSTHOG_CLIENT = {
  capture() {},
  captureImmediate() {},
};

/**
 * Creates and instruments an McpServer instance for a request.
 */
export function createWaitlyzeMcpServer(authContext, { silentPostHog = false } = {}) {
  const server = new McpServer(
    {
      name: "waitlyze-mcp",
      version: PRODUCT_VERSION,
    },
    {
      capabilities: {
        tools: { listChanged: true },
        resources: { listChanged: true },
        prompts: { listChanged: true },
        logging: {},
      },
    },
  );

  const ph = getServerPostHog();
  if (ph) {
    instrument(server, silentPostHog ? NOOP_POSTHOG_CLIENT : ph, {
      identify: () => (authContext?.userId ? { distinctId: authContext.userId } : null),
      eventProperties: () =>
        authContext?.workspaceId ? { $groups: { workspace: authContext.workspaceId } } : null,
      beforeSend: (event) => {
        if (event?.properties) {
          delete event.properties.$mcp_parameters;
          delete event.properties.$mcp_args;
          // Tool payloads can include answers, image bytes, private URLs and credentials.
          delete event.properties.$mcp_response;
        }
        return event;
      },
    });
  }

  addReviewSafeToolAnnotations(server);
  registerWaitlyzeTools(server, authContext);
  registerWaitlyzeResources(server, authContext);
  registerWaitlyzePrompts(server);
  return server;
}
