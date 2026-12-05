# Waitlyze Zapier app

This is a private Zapier Platform app project for Waitlyze. It contains instant triggers for new signup, signup verified, completed referral, and milestone reached, plus a create-signup action. The application source is not a public App Directory listing; Zapier must separately review and approve a public integration.

## Requirements

- Node.js 20.0.0 or later, supported by Zapier Platform CLI 19.
- A Waitlyze workspace API key with `campaigns:read`, `subscribers:read`, `subscribers:write`, and `webhooks:write` scopes.
- A Zapier account with access to create a private integration.

## Develop and validate

From this directory:

```sh
pnpm install
pnpm exec zapier-platform validate
pnpm exec zapier-platform register --audience private --role employee --category marketing-automation
pnpm exec zapier-platform push
```

The CLI creates `.zapierapprc`; keep it local. Add the API key in Zapier's connection setup or in a local `.env` used only for local invoke commands. Never commit credentials.

## Behavior and limits

- Each active Zap creates one signed Waitlyze webhook endpoint and deletes it when the Zap is turned off.
- Trigger and action setup uses a dynamic picker of published waitlists from the connected workspace.
- Waitlyze currently allows at most five webhook endpoints per waitlist across all integrations, so a waitlist can have fewer than five Zapier hooks when other endpoints already exist.
- Webhook deliveries are retried by Waitlyze. Zapier receives the stable event `id`; use it as a deduplication key in downstream actions.
- Create Signup does not automatically verify the address. Marketing consent defaults to false and should be set true only when explicit opt-in was collected.
- Test samples are illustrative. Use a test waitlist and real test signup to validate field mappings before enabling a production Zap.
