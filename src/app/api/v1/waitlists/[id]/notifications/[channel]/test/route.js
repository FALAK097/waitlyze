import { testNotificationChannelOp } from "@/lib/api/infra-ops.mjs";
import {
  authenticateV1,
  requireV1Waitlist,
  v1CorsResponse,
  v1Error,
  v1Json,
} from "@/lib/api/v1-auth.mjs";
import { mapOpError } from "@/lib/api/v1-errors.mjs";
import { parseChatProvider } from "@/lib/integrations/chat-notifiers.mjs";

export function OPTIONS() {
  return v1CorsResponse();
}

export async function POST(request, { params }) {
  const { id, channel } = await params;
  const auth = await authenticateV1(request, "integrations:write");
  if (auth.response) return auth.response;
  const { authContext, budget } = auth;

  const provider = parseChatProvider(channel);
  if (!provider) {
    return v1Error(
      400,
      "INVALID_CHANNEL",
      "Channel must be 'slack', 'discord', 'teams', 'google_chat', or 'telegram'.",
      undefined,
      budget,
    );
  }

  const check = await requireV1Waitlist(authContext, id, "manageConnections", {
    id: true,
    workspaceId: true,
  });
  if (check.error) return check.error;

  try {
    const result = await testNotificationChannelOp({
      waitlistId: check.waitlist.id,
      channel: provider,
    });
    return v1Json(result, { budget });
  } catch (error) {
    return mapOpError(error, budget);
  }
}
