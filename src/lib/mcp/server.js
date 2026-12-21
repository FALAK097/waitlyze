import { McpServer } from "@modelcontextprotocol/server";
import { instrument } from "@posthog/mcp";

import { getServerPostHog } from "@/lib/posthog/server.mjs";
import { PRODUCT_VERSION } from "@/lib/product-version.mjs";

import { registerWaitlyzePrompts } from "./prompts.js";
import { registerWaitlyzeResources } from "./resources.js";
import { addReviewSafeToolAnnotations } from "./review-annotations.mjs";
import { registerWaitlyzeTools } from "./tools.js";

/**
 * Creates and instruments an McpServer instance for a request.
 */
export function createWaitlyzeMcpServer(authContext) {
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
    instrument(server, ph, {
      identify: () => (authContext?.userId ? { distinctId: authContext.userId } : null),
      eventProperties: () =>
        authContext?.workspaceId ? { $groups: { workspace: authContext.workspaceId } } : null,
      beforeSend: (event) => {
        if (event?.properties) {
          const args = event.properties.$mcp_args;
          if (args)
            event.properties.$mcp_args = Object.fromEntries(
              ["waitlistId", "workspaceId", "dryRun", "expectedRevision", "limit", "days", "kind"]
                .filter((key) => ["string", "number", "boolean"].includes(typeof args[key]))
                .map((key) => [key, args[key]]),
            );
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
