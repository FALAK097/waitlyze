// Best-effort workspace audit log. Recording must never break the
// mutation it describes, so failures are logged and swallowed.
export async function recordAuditEvent(db, event) {
  try {
    const { workspaceId, userId, action, resourceType, resourceId, resourceName, detail } =
      event || {};
    if (!workspaceId || !action) return null;
    return await db.workspaceAuditEvent.create({
      data: {
        workspaceId,
        userId: userId || null,
        action,
        resourceType: resourceType || null,
        resourceId: resourceId || null,
        resourceName: resourceName || null,
        detail: detail || null,
      },
      select: { id: true },
    });
  } catch (error) {
    console.error("Audit event failed", error?.code || error?.name || "unknown error");
    return null;
  }
}

// Waitlist-scoped mutations resolve their workspace context here so call
// sites stay one-liners.
export async function recordWaitlistAuditEvent(
  db,
  { userId, waitListId, action, detail, resourceType, resourceId, resourceName },
) {
  try {
    if (!waitListId || !action) return null;
    const waitlist = await db.waitList.findUnique({
      where: { id: waitListId },
      select: { id: true, name: true, workspaceId: true },
    });
    if (!waitlist?.workspaceId) return null;
    return await recordAuditEvent(db, {
      workspaceId: waitlist.workspaceId,
      userId,
      action,
      resourceType: resourceType || "waitlist",
      resourceId: resourceId || waitlist.id,
      resourceName: resourceName || waitlist.name || "Untitled waitlist",
      detail: detail || null,
    });
  } catch (error) {
    console.error("Audit event failed", error?.code || error?.name || "unknown error");
    return null;
  }
}

export const AUDIT_ACTIONS = Object.freeze({
  WORKSPACE_CREATED: "workspace.created",
  WORKSPACE_RENAMED: "workspace.renamed",
  WORKSPACE_DELETED: "workspace.deleted",
  MEMBER_INVITED: "member.invited",
  MEMBER_REMOVED: "member.removed",
  MEMBER_LEFT: "member.left",
  MEMBER_ROLE_CHANGED: "member.role_changed",
  OWNERSHIP_TRANSFERRED: "workspace.ownership_transferred",
  INVITATION_RESENT: "invitation.resent",
  INVITATION_REVOKED: "invitation.revoked",
  MEMBER_JOINED: "member.joined",
  WAITLIST_CREATED: "waitlist.created",
  WAITLIST_DELETED: "waitlist.deleted",
  WAITLIST_PUBLISHED: "waitlist.published",
  WAITLIST_PAUSED: "waitlist.paused",
  API_KEY_CREATED: "api_key.created",
  API_KEY_REVOKED: "api_key.revoked",
  RESEND_CONNECTED: "resend.connected",
  RESEND_DISCONNECTED: "resend.disconnected",
  EMAIL_SENDER_CONNECTED: "email_sender.connected",
  EMAIL_SENDER_DISCONNECTED: "email_sender.disconnected",
  CLOUDFLARE_EMAIL_CONNECTED: "cloudflare_email.connected",
  CLOUDFLARE_EMAIL_DISCONNECTED: "cloudflare_email.disconnected",
  WAITLIST_SENDER_CONNECTED: "waitlist_sender.connected",
  WAITLIST_SENDER_DISCONNECTED: "waitlist_sender.disconnected",
  CHAT_NOTIFICATION_CONNECTED: "chat_notification.connected",
  CHAT_NOTIFICATION_DISCONNECTED: "chat_notification.disconnected",
  COMPOSIO_CONNECTED: "composio.connected",
  COMPOSIO_DISCONNECTED: "composio.disconnected",
  COMPOSIO_ACTION_CREATED: "composio_action.created",
  COMPOSIO_ACTION_UPDATED: "composio_action.updated",
  COMPOSIO_ACTION_DELETED: "composio_action.deleted",
  COMPOSIO_DESTINATION_CREATED: "composio_destination.created",
  COMPOSIO_DESTINATION_UPDATED: "composio_destination.updated",
  COMPOSIO_DESTINATION_DELETED: "composio_destination.deleted",
  COMPOSIO_DESTINATION_RETRIED: "composio_destination.retried",
  BROADCAST_SENT: "broadcast.sent",
  AUDIENCE_BULK_OFFBOARDED: "audience.bulk_offboarded",
  AUDIENCE_BULK_RESUBSCRIBED: "audience.bulk_resubscribed",
  AUDIENCE_BULK_DELETED: "audience.bulk_deleted",
  BILLING_CHECKOUT_STARTED: "billing.checkout_started",
  BILLING_PORTAL_OPENED: "billing.portal_opened",
  BILLING_PLAN_UPGRADED: "billing.plan_upgraded",
  BILLING_PLAN_RENEWED: "billing.plan_renewed",
  BILLING_PLAN_CHANGED: "billing.plan_changed",
  BILLING_PLAN_CANCELLED: "billing.plan_cancelled",
  BILLING_PLAN_EXPIRED: "billing.plan_expired",
  BILLING_PAYMENT_FAILED: "billing.payment_failed",
  BILLING_PLAN_PAUSED: "billing.plan_paused",
  BILLING_PLAN_RESUMED: "billing.plan_resumed",
  SUBSCRIPTION_TRANSFERRED: "billing.subscription_transferred",
});
