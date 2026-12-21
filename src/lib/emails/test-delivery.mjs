import { randomUUID } from "node:crypto";

import "server-only";

import {
  CustomerSenderNotConnectedError,
  resolveEmailSender,
} from "@/lib/email/sender-resolution.mjs";
import { sendCustomerEmail } from "@/lib/integrations/customer-email-sender.mjs";
import prisma from "@/lib/prisma";
import { consumePublicBudget } from "@/lib/security/public-rate-limit.mjs";
import { requireCampaignFeature } from "@/lib/workspaces/authorize";

const TEST_ADDRESS_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A waitlist override takes precedence over the workspace sender. Subscriber
// email tests never use Waitlyze's platform credentials.
export async function senderForWaitlist(waitListId) {
  const waitlist = await prisma.waitList.findUnique({
    where: { id: waitListId },
    select: { workspaceId: true },
  });
  return resolveEmailSender(prisma, {
    waitListId,
    workspaceId: waitlist?.workspaceId,
  });
}

export async function deliverTestEmail({
  waitListId,
  to,
  waitlistSelect,
  validate,
  prepareEmail,
  successMessage,
}) {
  if (typeof to !== "string" || to.length > 320 || !TEST_ADDRESS_PATTERN.test(to)) {
    return { success: false, message: "Enter one valid test email address." };
  }
  const validationError = validate?.();
  if (validationError) return { success: false, message: validationError };

  try {
    const { user, campaign, scope } = await requireCampaignFeature(
      waitListId,
      "sendEmail",
      "emailMarketing",
    );
    await consumePublicBudget(prisma, {
      kind: "testEmail",
      campaignId: campaign.workspaceId || campaign.id,
      actorId: user.id,
      email: to,
    });

    const waitList = await prisma.waitList.findFirst({
      where: { id: waitListId, ...scope },
      select: waitlistSelect,
    });
    if (!waitList) return { success: false, message: "Waitlist not found" };

    const prepared = await prepareEmail({ waitList, scope });
    if (prepared.error) return { success: false, message: prepared.error };

    const provider = await senderForWaitlist(waitListId);
    const result = await sendCustomerEmail(prisma, provider, {
      to,
      ...prepared.email,
      idempotencyKey: `test-email:${waitListId}:${randomUUID()}`,
    });
    if (result?.error) {
      return {
        success: false,
        message:
          `Email provider error: ${result.error.name || result.error.code || "FAILED"} ${result.error.message || ""}`.trim(),
      };
    }

    return { success: true, message: successMessage(to) };
  } catch (error) {
    console.error(error);
    if (error?.code === "SENDER_NEEDS_ATTENTION")
      return {
        success: false,
        message: "The email sender needs attention. Update or remove it in settings.",
      };
    if (error instanceof CustomerSenderNotConnectedError)
      return {
        success: false,
        message: "Connect your email sender before sending subscriber email.",
      };
    if (error?.code === "CUSTOMER_PROVIDER_CONFIG_INVALID")
      return {
        success: false,
        message: error.message || "Update your email sender settings before testing.",
      };
    if (error?.code === "CUSTOMER_PROVIDER_MARKETING_UNSUPPORTED")
      return {
        success: false,
        message:
          error.message ||
          "Loops does not support marketing broadcasts or automations. Choose Resend, Postmark, SendGrid, or Brevo.",
      };
    if (error?.code === "EMAIL_PROVIDER_UNREACHABLE")
      return {
        success: false,
        message: "Could not reach your email provider. Please try again.",
      };
    if (error?.code === "DELIVERY_UNCERTAIN")
      return {
        success: false,
        message: "Delivery could not be confirmed. Check your email provider logs before retrying.",
      };
    if (typeof error?.code === "string" && error.code.startsWith("CUSTOMER_EMAIL_HTTP_"))
      return {
        success: false,
        message: "Your email provider rejected the test email. Check your sender settings.",
      };
    return { success: false, message: "Failed to send email" };
  }
}
