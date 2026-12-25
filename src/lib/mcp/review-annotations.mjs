const DESTRUCTIVE_TOOL_OVERRIDES = new Set([
  // These can replace saved drafts or cancel queued email runs, so the change
  // may not be recoverable after the action completes.
  "waitlyze_create_broadcast",
  "waitlyze_upsert_email_template",
  "waitlyze_set_automation_status",
  "waitlyze_publish_waitlist",
  "waitlyze_schedule_broadcast",
  "waitlyze_send_test_email",
]);

const OPEN_WORLD_TOOLS = new Set([
  "waitlyze_upload_brand_image",
  "waitlyze_manage_workspace_member",
  "waitlyze_manage_workspace_email_integration",
  "waitlyze_publish_waitlist",
  "waitlyze_pause_waitlist",
  "waitlyze_rollback_waitlist",
  "waitlyze_manage_custom_domain",
  "waitlyze_manage_email_sender",
  "waitlyze_create_webhook",
  "waitlyze_update_webhook",
  "waitlyze_test_webhook",
  "waitlyze_rotate_webhook_secret",
  "waitlyze_manage_webhook_deliveries",
  "waitlyze_add_subscriber",
  "waitlyze_import_subscribers",
  "waitlyze_bulk_audience_action",
  "waitlyze_send_broadcast",
  "waitlyze_schedule_broadcast",
  "waitlyze_set_automation_status",
  "waitlyze_send_test_email",
  "waitlyze_review_response",
  "waitlyze_manage_chat_notifications",
]);

/** Ensure the OpenAI review scanner receives explicit, direct booleans for every tool. */
export function addReviewSafeToolAnnotations(server) {
  const registerTool = server.registerTool.bind(server);

  server.registerTool = (name, config, callback) => {
    const annotations = config.annotations || {};
    return registerTool(
      name,
      {
        ...config,
        annotations: {
          ...annotations,
          readOnlyHint: annotations.readOnlyHint === true,
          destructiveHint:
            DESTRUCTIVE_TOOL_OVERRIDES.has(name) || annotations.destructiveHint === true,
          openWorldHint: OPEN_WORLD_TOOLS.has(name),
        },
      },
      callback,
    );
  };

  return server;
}
