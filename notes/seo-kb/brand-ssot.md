# Brand SSOT: Waitlyze (waitlyze.com)

Last verified: 2026-12-11

## Product mechanics

- Open-source form builder, conversational survey platform, and referral waitlist system (`https://github.com/FALAK097/waitlyze`).
- Unified **Projects** workspace for both **Waitlists** (`/w/[slug]`) and **Forms** (`/f/[slug]`, supporting conversational 1-question-at-a-time, multi-step wizard, classic single-page, and full-landing layouts).
- **20 starter templates** (`/templates/[id]`): 14 waitlist templates and 6 form templates (beta applications, lead qualification, NPS surveys, contact/support, event registration, job applications).
- **15 field types & up to 60 fields per project**: short/long text, number, dropdown, multi-select, checkbox, legal consent link, star rating, 0–10 NPS scale, date, URL, E.164 phone, R2 file upload (`10 MB` Free / `50 MB` Pro), hidden URL params, and read-only statement cards.
- **Logic & lifecycle**: conditional `show_field`, `hide_field`, `add_points`, `add_tag`, `route_ending`, `disqualify`, branching ending screens, URL parameter prefill, partial draft saving (Pro), max submission caps, scheduled open/close windows, and waitlist overflow mode.
- **Embeds & AnyForm** (`/js/embed.js`): inline, popup modal, side drawer, floating button (`fab`), behavioral triggers (`delay`, `scroll`, `exit`), and `WaitlyzeEmbed.wrapForm` to capture submissions from any existing HTML form.
- **Emails, integrations & developer stack**: BYO verified Resend sender for confirmation, receipts, broadcasts, and automations; Composio app actions, Slack/Discord alerts, signed webhooks, dynamic CSV export, OpenAPI (`/openapi.json`), REST API v1, and 70-tool Streamable HTTP MCP server (`/mcp`).

## Pricing tiers (verified from `src/lib/billing/pricing.mjs` and `src/lib/billing/plans.mjs`)

- **Free:** `$0` forever — `1` workspace, `1` waitlist, `3` forms, `1` member, **`500` visible responses per calendar month (UTC)** with **unlimited response collection** (extra submissions remain saved safely and unlock if you upgrade to Pro), all 15 field types, conditional logic, embeds, `10 MB` R2 uploads, and verified API access.
- **Pro:** `$15/month` or `$119/year` (`$9.92/month` equivalent) flat per workspace for unlimited workspaces, waitlists, forms, visible & exportable responses, and team members, plus branding removal, custom domains, `50 MB` file uploads, partial submission capture, BYOE Resend broadcasts/automations, and integrations. No per-response surcharge.

## Boundaries (what Waitlyze does NOT do)

- Does not ship physical products, issue gift cards, or automatically fulfill referral rewards.
- Does not provide a shared bulk email sender for broadcasts without connecting a verified Resend sender.
- Does not claim unverified compliance attestations (such as SOC 2 or ISO 27001).
- Open-source codebase does not imply managed self-hosting support.
