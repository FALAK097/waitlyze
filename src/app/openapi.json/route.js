import { NextResponse } from "next/server";

import { FORM_TEMPLATE_IDS } from "@/lib/templates/gallery.mjs";

const BASE_URL = (process.env.BETTER_AUTH_URL || "https://waitlyze.com").replace(/\/$/, "");

function buildSpec() {
  const errResp = {
    description: "Error response",
    content: {
      "application/json": {
        schema: { $ref: "#/components/schemas/Error" },
      },
    },
  };

  const spec = {
    openapi: "3.1.0",
    info: {
      title: "Waitlyze Public REST API",
      version: "1.4.0",
      description:
        "Complete REST API for Waitlyze: unified Waitlists and Conversational Forms, unlimited response collection (Free shows up to 500 responses/month; Pro unlocks full history), 18 question types, conditional logic & lead scoring, partial submissions, R2 file uploads, referral points, hosted page snapshots, analytics & Form Insights, webhooks, integrations, and workspaces.",
      "x-versioning-policy":
        "The current stable version is v1, versioned in the URL path (/api/v1). Backward-compatible additions (new optional fields, new endpoints) ship without a version bump. Breaking changes ship behind a new /api/vN path. Deprecations are announced on the changelog (https://waitlyze.userjot.com/updates) and signalled mechanically: deprecated responses carry 'Deprecation: true' and a 'Sunset' HTTP date header at least 90 days before removal.",
      "x-rate-limit-policy":
        "Rate limits are per API key and per client identity. Responses carry standard RateLimit-Limit, RateLimit-Remaining, and RateLimit-Reset (RFC 9331) headers plus X-RateLimit-* aliases. When a limit is exhausted, requests receive HTTP 429 with a Retry-After header (seconds).",
    },
    servers: [{ url: BASE_URL, description: "Waitlyze API Host" }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "Waitlyze API key (wl2_<keyId>_<secret>) or OAuth 2.0 access token.",
        },
        ApiKeyHeader: {
          type: "apiKey",
          in: "header",
          name: "X-Api-Key",
          description: "Waitlyze API key (wl2_<keyId>_<secret>).",
        },
        OAuth2: {
          type: "oauth2",
          description:
            "OAuth 2.0 authorization-code flow for agents and MCP clients. Discovery: /.well-known/oauth-protected-resource and /.well-known/oauth-authorization-server.",
          flows: {
            authorizationCode: {
              authorizationUrl: `${BASE_URL}/api/auth/oauth2/authorize`,
              tokenUrl: `${BASE_URL}/api/auth/oauth2/token`,
              refreshUrl: `${BASE_URL}/api/auth/oauth2/token`,
              scopes: {
                openid: "OpenID Connect identity",
                profile: "Read basic profile",
                email: "Read email address",
                offline_access: "Refresh tokens",
                "mcp:read": "Read Waitlyze data via MCP",
                "mcp:write": "Change Waitlyze data via MCP",
              },
            },
          },
        },
      },
      schemas: {
        Error: {
          type: "object",
          description:
            "Consistent error envelope. 'error.code' is a machine-readable code, 'error.message' and top-level 'message' are human-readable.",
          properties: {
            success: { type: "boolean", enum: [false] },
            error: {
              type: "object",
              properties: {
                code: { type: "string" },
                message: { type: "string" },
              },
            },
            message: { type: "string" },
          },
        },
        SuccessEnvelope: {
          type: "object",
          description: "Success envelope. 'data' carries the endpoint-specific payload.",
          properties: {
            success: { type: "boolean", enum: [true] },
            data: { type: "object" },
          },
          required: ["success", "data"],
        },
        SignupResult: {
          type: "object",
          description: "Live signup state returned by the public signup endpoints.",
          properties: {
            success: { type: "boolean", enum: [true] },
            data: {
              type: "object",
              properties: {
                id: { type: "string" },
                email: { type: "string", format: "email" },
                waitlist_id: { type: "string" },
                waitlist_name: { type: ["string", "null"] },
                waitlist_slug: { type: ["string", "null"] },
                public_url: { type: ["string", "null"] },
                total_signups: { type: ["integer", "null"] },
                rank: { type: ["integer", "null"] },
                position: { type: ["integer", "null"] },
                display_position: { type: ["integer", "null"] },
                points: { type: "integer" },
                referral_count: { type: ["integer", "null"] },
                next_reward: { type: ["string", "object", "null"] },
                unlocked_rewards: { type: "array", items: { type: "object" } },
                spots_to_advance: { type: ["integer", "null"] },
                counts_hidden: { type: "boolean" },
                referral_code: { type: ["string", "null"] },
                referral_link: { type: ["string", "null"] },
                verified: { type: "boolean" },
                verified_at: { type: ["string", "null"] },
                marketing_consent: { type: "boolean" },
                phone: { type: ["string", "null"] },
                custom_fields: { type: "array", items: { type: "object" } },
                created_at: { type: ["string", "null"] },
                idempotentReplay: { type: "boolean" },
                collected: {
                  type: "boolean",
                  description:
                    "True when the signup was saved beyond Free's 500 visible responses per UTC calendar month.",
                },
                hidden: {
                  type: "boolean",
                  description:
                    "True when the signup record is hidden until the workspace upgrades to Pro.",
                },
              },
            },
          },
          required: ["success", "data"],
        },
      },
      responses: {
        Unauthorized: {
          description: "Missing, invalid, or out-of-scope API key.",
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/Error" } },
          },
        },
        RateLimited: {
          description: "Rate limit exhausted. Includes a Retry-After header (seconds).",
          headers: {
            "Retry-After": { schema: { type: "integer" }, description: "Seconds to wait." },
          },
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/Error" } },
          },
        },
        ServerError: {
          description: "Unexpected server error.",
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/Error" } },
          },
        },
      },
    },
    security: [{ BearerAuth: [] }, { ApiKeyHeader: [] }, { OAuth2: ["mcp:read"] }],
    paths: {
      "/api/waitlist": {
        get: {
          summary: "Look up subscriber by email (live position & total_signups)",
          parameters: [
            {
              name: "waitlistId",
              in: "query",
              required: true,
              schema: { type: "string" },
            },
            {
              name: "email",
              in: "query",
              required: true,
              schema: { type: "string", format: "email" },
            },
          ],
          responses: {
            200: {
              description:
                "Live subscriber position, points, referral link, and total_signups for visible signups; Free returns 404 for signups beyond its monthly 500-response allowance.",
            },
            404: errResp,
          },
        },
        post: {
          summary: "Create or replay a waitlist signup",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["waitlistId", "email"],
                  properties: {
                    waitlistId: { type: "string" },
                    email: { type: "string", format: "email" },
                    ref: { type: "string" },
                    referralCode: { type: "string" },
                    phone: { type: "string" },
                    customFields: { type: "object", additionalProperties: true },
                    marketingConsent: { type: "boolean" },
                    utm_source: { type: "string" },
                    utm_medium: { type: "string" },
                    utm_campaign: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description:
                "Subscriber created. For signups beyond Free's monthly 500-response allowance, the response contains only a minimal collected/hidden status.",
            },
            200: {
              description:
                "Existing subscriber returned idempotently. For hidden Free signups, the response contains only a minimal collected/hidden status.",
            },
          },
        },
      },
      "/api/waitlist/points": {
        post: {
          summary: "Award custom event points to a verified subscriber",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "event"],
                  properties: {
                    email: { type: "string", format: "email" },
                    event: { type: "string" },
                    idempotencyKey: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { 200: { description: "Updated points balance" }, 400: errResp },
        },
      },
      "/api/v1/workspaces": {
        get: {
          summary: "List workspaces with live waitlist/member/signup counts",
          responses: { 200: { description: "Workspace list" } },
        },
        post: {
          summary: "Create a team workspace",
          responses: { 201: { description: "Workspace created" } },
        },
      },
      "/api/v1/workspaces/{workspaceId}": {
        parameters: [
          { name: "workspaceId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "Get workspace details, plan entitlements, usage, and integrations",
          responses: { 200: { description: "Workspace detail" } },
        },
        patch: {
          summary: "Rename workspace",
          responses: { 200: { description: "Workspace updated" } },
        },
      },
      "/api/v1/workspaces/{workspaceId}/members": {
        parameters: [
          { name: "workspaceId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "List workspace members and active invitations",
          responses: { 200: { description: "Members & invites" } },
        },
        post: {
          summary: "Invite teammate to workspace",
          responses: { 201: { description: "Invitation sent" } },
        },
        patch: {
          summary: "Change workspace member role",
          responses: { 200: { description: "Role updated" } },
        },
        delete: {
          summary: "Remove member or revoke pending invitation",
          responses: { 200: { description: "Removed" } },
        },
      },
      "/api/v1/workspaces/{workspaceId}/audit": {
        parameters: [
          { name: "workspaceId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "List paginated workspace audit events",
          responses: { 200: { description: "Audit events" } },
        },
      },
      "/api/v1/workspaces/{workspaceId}/suppressions": {
        parameters: [
          { name: "workspaceId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "List email suppressions",
          responses: { 200: { description: "Suppression list" } },
        },
        post: {
          summary: "Add address to suppression list",
          responses: { 201: { description: "Added" } },
        },
        delete: {
          summary: "Remove address from suppression list",
          responses: { 200: { description: "Deleted" } },
        },
      },
      "/api/v1/workspaces/{workspaceId}/integrations/resend": {
        parameters: [
          { name: "workspaceId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "Get workspace Resend sender status",
          responses: { 200: { description: "Resend config" } },
        },
        put: {
          summary: "Connect/update workspace Resend API key & From email",
          responses: { 200: { description: "Saved" } },
        },
        delete: {
          summary: "Disconnect workspace Resend integration",
          responses: { 200: { description: "Disconnected" } },
        },
      },
      "/api/v1/workspaces/{workspaceId}/integrations/resend/test": {
        parameters: [
          { name: "workspaceId", in: "path", required: true, schema: { type: "string" } },
        ],
        post: {
          summary: "Send test email via workspace Resend connection",
          responses: { 200: { description: "Sent" } },
        },
      },
      "/api/v1/workspaces/{workspaceId}/integrations/resend/domains": {
        parameters: [
          { name: "workspaceId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "List verified Resend sending domains",
          responses: { 200: { description: "Domains list" } },
        },
      },
      "/api/v1/api-keys": {
        get: { summary: "List API keys", responses: { 200: { description: "API keys" } } },
        post: {
          summary: "Create waitlist- or workspace-scoped wl2_ API key",
          responses: { 201: { description: "Key created (secret shown once)" } },
        },
      },
      "/api/v1/api-keys/{id}": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        delete: { summary: "Revoke API key", responses: { 200: { description: "Revoked" } } },
      },
      "/api/v1/forms": {
        get: {
          summary: "List Form projects (kind=FORM) with presentationMode and response counts",
          responses: { 200: { description: "Forms list" } },
        },
        post: {
          summary: "Create a Form project (Free includes 3 forms + 1 waitlist; Pro unlimited)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name"],
                  properties: {
                    name: { type: "string" },
                    templateId: { type: "string", enum: FORM_TEMPLATE_IDS },
                    presentationMode: {
                      type: "string",
                      enum: ["LANDING_PAGE", "CLASSIC_FORM", "MULTI_STEP", "CONVERSATIONAL"],
                    },
                    workspaceId: { type: "string" },
                    description: { type: "string" },
                    publicSlug: { type: "string" },
                    creationKey: {
                      type: "string",
                      description: "Reuse the key when retrying draft creation.",
                    },
                  },
                },
              },
            },
          },
          responses: { 201: { description: "Form project created" }, 403: errResp },
        },
      },
      "/api/v1/forms/{id}/insights": {
        get: {
          summary: "Get form response insights (analytics:read)",
          description:
            "Aggregates visible responses only, enforcing workspace membership and monthly visibility rules.",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            {
              name: "days",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 90, default: 30 },
            },
            { name: "timeZone", in: "query", schema: { type: "string", default: "UTC" } },
          ],
          responses: {
            200: { description: "Form insights" },
            401: { description: "Authentication required" },
            403: { description: "Insufficient scope or role" },
            404: { description: "Form not found" },
            429: { description: "Rate limit exceeded" },
          },
        },
      },
      "/api/v1/forms/validate": {
        post: {
          summary: "Preview a form import without creating a project",
          description:
            "Requires campaigns:read. Supports Waitlyze JSON, Markdown, question CSV and source app definitions. Returns a preview or actionable validation errors.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["format", "source"],
                  properties: {
                    format: {
                      type: "string",
                      enum: [
                        "json",
                        "markdown",
                        "csv",
                        "googleforms",
                        "typeform",
                        "tally",
                        "jotform",
                        "youform",
                        "fillout",
                      ],
                    },
                    source: { type: "string", maxLength: 128000 },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "Import preview, including valid, errors and questions.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["success", "data"],
                    properties: {
                      success: { type: "boolean", enum: [true] },
                      data: {
                        type: "object",
                        required: ["valid", "errors", "questions"],
                        properties: {
                          valid: { type: "boolean" },
                          errors: { type: "array", items: { type: "string" } },
                          questions: { type: "array", items: { type: "object" } },
                          rules: { type: "integer", minimum: 0 },
                          endings: { type: "integer", minimum: 0 },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: errResp,
            403: errResp,
            429: errResp,
          },
        },
      },
      "/api/v1/sign_up": {
        post: {
          summary:
            "Public waitlist signup or form response submission (supports customFields, hiddenFields, branching endings, scoring, and resumeToken promotion)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["waitListId", "hypeSession"],
                  properties: {
                    waitListId: { type: "string" },
                    hypeSession: { type: "string" },
                    email: { type: "string", format: "email" },
                    phone: { type: "string" },
                    marketingConsent: { type: "boolean" },
                    resumeToken: { type: "string" },
                    hiddenFields: { type: "object", additionalProperties: true },
                    customFields: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: { id: { type: "string" }, value: {} },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "Submission accepted (or promoted from partial draft)" },
            403: errResp,
          },
        },
      },
      "/api/v1/sign_up/partial": {
        post: {
          summary:
            "Save partial in-progress response (Pro feature when enablePartialSubmissions is on)",
          responses: { 200: { description: "Partial progress saved" }, 400: errResp },
        },
      },
      "/api/forms/upload": {
        post: {
          summary: "Upload a respondent file attachment to R2 (max 10 MB Free, 50 MB Pro)",
          responses: {
            200: { description: "Returns uploaded key, url, name, size, and type" },
            400: errResp,
          },
        },
      },
      "/api/v1/waitlists": {
        get: {
          summary:
            "List waitlists and forms (optional ?kind=WAITLIST|FORM filter) with live counts",
          responses: { 200: { description: "Projects" } },
        },
        post: {
          summary: "Create draft waitlist or form project",
          responses: { 201: { description: "Project created" } },
        },
      },
      "/api/v1/waitlists/{id}": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "Get waitlist details with live totalSignups, verifiedSignups, customDomain",
          responses: { 200: { description: "Waitlist" } },
        },
        patch: {
          summary: "Update waitlist settings",
          responses: { 200: { description: "Updated" } },
        },
        delete: { summary: "Delete waitlist", responses: { 200: { description: "Deleted" } } },
      },
      "/api/v1/waitlists/{id}/page": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "Get hosted page snapshot, form rules, and rewards",
          responses: { 200: { description: "Snapshot" } },
        },
        put: {
          summary: "Replace or patch draft snapshot",
          responses: { 200: { description: "Saved" } },
        },
        patch: {
          summary: "Patch form rules, rewards/tiers, or snapshot sections",
          responses: { 200: { description: "Updated" } },
        },
      },
      "/api/v1/waitlists/{id}/rehearsal": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: {
          summary: "Run pre-flight launch readiness rehearsal checks",
          responses: { 200: { description: "Rehearsal report" } },
        },
      },
      "/api/v1/waitlists/{id}/publish": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: {
          summary: "Publish waitlist draft snapshot live",
          responses: { 200: { description: "Published" } },
        },
      },
      "/api/v1/waitlists/{id}/pause": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Pause live waitlist", responses: { 200: { description: "Paused" } } },
      },
      "/api/v1/waitlists/{id}/rollback": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: {
          summary: "Rollback published snapshot to previous revision",
          responses: { 200: { description: "Rolled back" } },
        },
      },
      "/api/v1/waitlists/{id}/analytics": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary:
            "Get live waitlist/form funnel, traffic, referral, geo/device analytics, and formInsights (choice splits, NPS score, rating buckets, completion funnel)",
          responses: { 200: { description: "Analytics & Form Insights" } },
        },
      },
      "/api/v1/waitlists/{id}/subscribers": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "List paginated subscribers with live positions & points",
          responses: { 200: { description: "Subscribers" } },
        },
        post: {
          summary: "Add subscriber or bulk import up to 500 JSON subscribers",
          responses: { 201: { description: "Added/imported" } },
        },
      },
      "/api/v1/waitlists/{id}/subscribers/{subscriberId}": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "subscriberId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "Get subscriber details with live totalSignups & reward progress",
          responses: { 200: { description: "Subscriber" } },
        },
        patch: {
          summary: "Update subscriber verification, phone, customFields, marketingConsent",
          responses: { 200: { description: "Updated" } },
        },
        delete: { summary: "Delete subscriber", responses: { 200: { description: "Deleted" } } },
      },
      "/api/v1/forms/{id}/responses": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "Filter and export visible form responses",
          description:
            "Uses the dashboard's answer, score, tag, date and My reviews predicates. Requires subscribers:read and audience access. Review state and assignee are returned only to authorized reviewers; private notes are excluded. CSV and JSON use the same filtered population. Dates filter submission time in UTC, inclusively. Numeric min/max apply to numeric question types. Pagination counts responses and supports at most 64 per page.",
          parameters: [
            ...[
              "q",
              "question",
              "answer",
              "tag",
              "country",
              "city",
              "source",
              "landing",
              "utm",
              "device",
            ].map((name) => ({ name, in: "query", schema: { type: "string" } })),
            ...["min", "max", "score", "maxScore"].map((name) => ({
              name,
              in: "query",
              schema: { type: "number" },
            })),
            ...["from", "until"].map((name) => ({
              name,
              in: "query",
              schema: { type: "string", format: "date" },
            })),
            {
              name: "mine",
              in: "query",
              schema: { enum: ["0", "1"] },
              description: "1 selects responses assigned to the authenticated reviewer.",
            },
            {
              name: "status",
              in: "query",
              schema: {
                enum: [
                  "all",
                  "verified",
                  "pending",
                  "completed",
                  "partial",
                  "qualified",
                  "disqualified",
                ],
                default: "all",
              },
            },
            {
              name: "sort",
              in: "query",
              schema: { enum: ["joined_asc", "joined_desc"], default: "joined_desc" },
            },
            { name: "format", in: "query", schema: { enum: ["json", "csv"], default: "json" } },
            {
              name: "layout",
              in: "query",
              schema: { enum: ["answers", "groups"], default: "answers" },
            },
            {
              name: "limit",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 64, default: 32 },
            },
            { name: "offset", in: "query", schema: { type: "integer", minimum: 0, default: 0 } },
          ],
          responses: {
            200: {
              description: "Visible responses with pagination, or a fixed-schema CSV",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", enum: [true] },
                      data: { type: "array", items: { type: "object" } },
                      pagination: { type: "object" },
                    },
                    required: ["success", "data"],
                  },
                },
                "text/csv": { schema: { type: "string" } },
              },
            },
            400: errResp,
            401: errResp,
            403: errResp,
            404: errResp,
          },
        },
      },
      "/api/v1/waitlists/{id}/subscribers/{subscriberId}/review": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "subscriberId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "Read an application review and current concurrency revisions",
          description:
            "Requires subscribers:read and an owner/admin role. Excludes locked and partial responses. Private notes are returned only to authorized reviewers.",
          responses: {
            200: { description: "Review, reviewers, editRevision and cancellation availability" },
            404: errResp,
          },
        },
        post: {
          summary: "Update a review or cancel a capacity reservation",
          description:
            "Requires subscribers:write and an owner/admin role. Review updates require the current review version and answer editRevision. Decisions may enqueue configured webhooks. Cancellation invalidates correction access and releases reserved capacity.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    {
                      type: "object",
                      additionalProperties: false,
                      required: ["action"],
                      properties: { action: { const: "cancel" } },
                    },
                    {
                      type: "object",
                      additionalProperties: false,
                      required: [
                        "action",
                        "state",
                        "version",
                        "assigneeId",
                        "notes",
                        "editRevision",
                      ],
                      properties: {
                        action: { const: "review" },
                        state: { enum: ["Unreviewed", "In review", "Approved", "Declined"] },
                        version: { type: "integer", minimum: 0 },
                        editRevision: { type: "integer", minimum: 0 },
                        assigneeId: { type: ["string", "null"], maxLength: 128 },
                        notes: { type: "string", maxLength: 2000 },
                      },
                    },
                  ],
                },
              },
            },
          },
          responses: {
            200: { description: "Saved or canceled" },
            400: errResp,
            404: errResp,
            409: errResp,
          },
        },
      },
      "/api/v1/waitlists/{id}/subscribers/{subscriberId}/points": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "subscriberId", in: "path", required: true, schema: { type: "string" } },
        ],
        post: {
          summary: "Award custom event points to subscriber",
          responses: { 200: { description: "Points awarded" } },
        },
      },
      "/api/v1/waitlists/{id}/subscribers/batch": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: {
          summary: "Bulk offboard, resubscribe, delete, or retry verification emails",
          responses: { 200: { description: "Batch result" } },
        },
      },
      "/api/v1/waitlists/{id}/subscribers/export": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "Paginated export (JSON or CSV)",
          description:
            "CSV pages contain at most 64 responses. Follow X-Next-Offset until empty. Answer and group layouts preserve publication provenance; historical answers require layout=answers instead of wide columns.",
          parameters: [
            { name: "format", in: "query", schema: { enum: ["json", "csv"], default: "json" } },
            {
              name: "layout",
              in: "query",
              schema: { enum: ["wide", "answers", "groups"], default: "wide" },
            },
            {
              name: "limit",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 2000 },
              description: "CSV limits are clamped to 64 responses.",
            },
            { name: "offset", in: "query", schema: { type: "integer", minimum: 0, default: 0 } },
          ],
          responses: { 200: { description: "Export payload" } },
        },
      },
      "/api/v1/waitlists/{id}/referrals/reviews": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "List flagged referral fraud reviews",
          responses: { 200: { description: "Reviews" } },
        },
      },
      "/api/v1/waitlists/{id}/referrals/reviews/{referralId}": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "referralId", in: "path", required: true, schema: { type: "string" } },
        ],
        patch: {
          summary: "Approve or exclude a flagged referral",
          responses: { 200: { description: "Resolved" } },
        },
      },
      "/api/v1/waitlists/{id}/broadcasts": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: { summary: "List broadcasts", responses: { 200: { description: "Broadcasts" } } },
        post: {
          summary: "Create draft broadcast",
          responses: { 201: { description: "Draft broadcast created" } },
        },
      },
      "/api/v1/waitlists/{id}/broadcasts/preview": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "Preview eligible recipient count and masked sample emails",
          responses: { 200: { description: "Preview" } },
        },
      },
      "/api/v1/waitlists/{id}/broadcasts/{broadcastId}": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "broadcastId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: { summary: "Get broadcast detail", responses: { 200: { description: "Broadcast" } } },
        patch: {
          summary: "Update draft broadcast",
          responses: { 200: { description: "Updated" } },
        },
        delete: {
          summary: "Delete draft/canceled broadcast",
          responses: { 200: { description: "Deleted" } },
        },
      },
      "/api/v1/waitlists/{id}/broadcasts/{broadcastId}/send": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "broadcastId", in: "path", required: true, schema: { type: "string" } },
        ],
        post: {
          summary: "Queue and send broadcast immediately",
          responses: { 200: { description: "Queued" } },
        },
      },
      "/api/v1/waitlists/{id}/broadcasts/{broadcastId}/schedule": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "broadcastId", in: "path", required: true, schema: { type: "string" } },
        ],
        post: {
          summary: "Schedule broadcast for a future ISO timestamp",
          responses: { 200: { description: "Scheduled" } },
        },
      },
      "/api/v1/waitlists/{id}/broadcasts/{broadcastId}/cancel": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "broadcastId", in: "path", required: true, schema: { type: "string" } },
        ],
        post: {
          summary: "Cancel scheduled or sending broadcast",
          responses: { 200: { description: "Canceled" } },
        },
      },
      "/api/v1/waitlists/{id}/broadcasts/{broadcastId}/test": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "broadcastId", in: "path", required: true, schema: { type: "string" } },
        ],
        post: { summary: "Send test broadcast email", responses: { 200: { description: "Sent" } } },
      },
      "/api/v1/waitlists/{id}/automations": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "List lifecycle automation recipes",
          responses: { 200: { description: "Automations" } },
        },
      },
      "/api/v1/waitlists/{id}/automations/{recipeId}": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "recipeId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: { summary: "Get automation recipe", responses: { 200: { description: "Recipe" } } },
        patch: {
          summary: "Update automation config or ENABLED/PAUSED status",
          responses: { 200: { description: "Updated" } },
        },
      },
      "/api/v1/waitlists/{id}/automations/{recipeId}/test": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "recipeId", in: "path", required: true, schema: { type: "string" } },
        ],
        post: {
          summary: "Send test automation email",
          responses: { 200: { description: "Sent" } },
        },
      },
      "/api/v1/waitlists/{id}/email-templates": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "List transactional email templates",
          responses: { 200: { description: "Templates" } },
        },
        put: {
          summary: "Create or update a transactional email template",
          responses: { 200: { description: "Saved" } },
        },
      },
      "/api/v1/waitlists/{id}/email-templates/test": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: {
          summary: "Send test transactional template email",
          responses: { 200: { description: "Sent" } },
        },
      },
      "/api/v1/waitlists/{id}/email-logs": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "List recent automation & broadcast delivery logs",
          responses: { 200: { description: "Logs" } },
        },
      },
      "/api/v1/waitlists/{id}/domain": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: { summary: "Get custom domain status", responses: { 200: { description: "Domain" } } },
        post: {
          summary: "Connect custom domain",
          responses: { 201: { description: "Connected" } },
        },
        patch: {
          summary: "Verify custom domain DNS",
          responses: { 200: { description: "Verified" } },
        },
        delete: { summary: "Remove custom domain", responses: { 200: { description: "Removed" } } },
      },
      "/api/v1/waitlists/{id}/email-sender": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "Get effective waitlist email sender",
          responses: { 200: { description: "Sender" } },
        },
        put: {
          summary: "Set waitlist-specific Resend API key & From email",
          responses: { 200: { description: "Saved" } },
        },
        delete: {
          summary: "Remove waitlist sender override",
          responses: { 200: { description: "Disconnected" } },
        },
      },
      "/api/v1/waitlists/{id}/email-sender/test": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: {
          summary: "Send test email via waitlist sender",
          responses: { 200: { description: "Sent" } },
        },
      },
      "/api/v1/waitlists/{id}/notifications/{channel}": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          {
            name: "channel",
            in: "path",
            required: true,
            schema: { type: "string", enum: ["slack", "discord"] },
          },
        ],
        get: {
          summary: "Get Slack/Discord channel config",
          responses: { 200: { description: "Config" } },
        },
        put: {
          summary: "Configure Slack/Discord webhook & triggers",
          responses: { 200: { description: "Saved" } },
        },
        delete: {
          summary: "Disconnect Slack/Discord channel",
          responses: { 200: { description: "Disconnected" } },
        },
      },
      "/api/v1/waitlists/{id}/notifications/{channel}/test": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          {
            name: "channel",
            in: "path",
            required: true,
            schema: { type: "string", enum: ["slack", "discord"] },
          },
        ],
        post: {
          summary: "Send test Slack/Discord notification",
          responses: { 200: { description: "Sent" } },
        },
      },
      "/api/v1/waitlists/{id}/webhooks": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: { summary: "List webhooks", responses: { 200: { description: "Webhooks" } } },
        post: {
          summary: "Create webhook subscription",
          responses: { 201: { description: "Created" } },
        },
      },
      "/api/v1/waitlists/{id}/webhooks/{subscriptionId}": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "subscriptionId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "Get webhook subscription",
          responses: { 200: { description: "Webhook" } },
        },
        patch: {
          summary: "Update webhook subscription",
          responses: { 200: { description: "Updated" } },
        },
        delete: {
          summary: "Delete webhook subscription",
          responses: { 200: { description: "Deleted" } },
        },
      },
      "/api/v1/waitlists/{id}/webhooks/{subscriptionId}/test": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "subscriptionId", in: "path", required: true, schema: { type: "string" } },
        ],
        post: {
          summary: "Send test webhook event",
          responses: { 200: { description: "Dispatched" } },
        },
      },
      "/api/v1/waitlists/{id}/webhooks/{subscriptionId}/rotate": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "subscriptionId", in: "path", required: true, schema: { type: "string" } },
        ],
        post: {
          summary: "Rotate webhook signing secret",
          responses: { 200: { description: "Rotated" } },
        },
      },
      "/api/v1/waitlists/{id}/webhooks/{subscriptionId}/deliveries": {
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
          { name: "subscriptionId", in: "path", required: true, schema: { type: "string" } },
        ],
        get: {
          summary: "List recent webhook delivery logs",
          responses: { 200: { description: "Deliveries" } },
        },
        post: {
          summary: "Replay a failed webhook delivery",
          responses: { 200: { description: "Replayed" } },
        },
      },
    },
  };

  // Every operation carries a stable, unique operationId — LLM function-calling
  // and client generators key on these. Public signup endpoints get semantic
  // ids; the v1 surface derives deterministic camelCase ids from method + path
  // so future operations are covered without manual bookkeeping.
  const OPERATION_ID_OVERRIDES = {
    "get /api/waitlist": "lookupSignup",
    "post /api/waitlist": "createSignup",
    "post /api/waitlist/points": "awardEventPoints",
  };

  for (const [path, methods] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (!operation || typeof operation !== "object" || operation.operationId) continue;
      const override = OPERATION_ID_OVERRIDES[`${method} ${path}`];
      if (override) {
        operation.operationId = override;
        continue;
      }
      const camel = path
        .split("/")
        .filter(Boolean)
        .map((segment) =>
          segment.replace(/[{}]/g, "").replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
        )
        .map((segment, index) =>
          index === 0 ? segment : segment.charAt(0).toUpperCase() + segment.slice(1),
        )
        .join("");
      operation.operationId = `${method}${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
    }
  }

  // Typed response coverage: every operation must tell agents what it returns.
  // 2xx responses without an explicit schema get the success envelope (the
  // public signup endpoints get the fully typed SignupResult); 4xx/5xx get the
  // shared Error schema, so the error model is consistently referenced.
  const RESPONSE_SCHEMA_OVERRIDES = {
    createSignup: "SignupResult",
    lookupSignup: "SignupResult",
    awardEventPoints: "SignupResult",
  };

  for (const [, methods] of Object.entries(spec.paths)) {
    for (const [, operation] of Object.entries(methods)) {
      if (!operation || typeof operation !== "object") continue;
      operation.responses = operation.responses || {};
      // Shared error contract on every operation: auth failures, rate limits,
      // and server faults, all referencing the typed Error schema.
      if (!operation.responses[401]) {
        operation.responses[401] = { $ref: "#/components/responses/Unauthorized" };
      }
      if (!operation.responses[429]) {
        operation.responses[429] = { $ref: "#/components/responses/RateLimited" };
      }
      if (!operation.responses[500] && !operation.responses.default) {
        operation.responses.default = { $ref: "#/components/responses/ServerError" };
      }
      for (const [status, response] of Object.entries(operation.responses)) {
        if (!response || typeof response !== "object" || response.$ref) continue;
        const isSuccess = Number(status) >= 200 && Number(status) < 300;
        if (response.content?.["application/json"]?.schema) continue;
        const schemaRef = isSuccess
          ? (RESPONSE_SCHEMA_OVERRIDES[operation.operationId] ?? "SuccessEnvelope")
          : "Error";
        response.content = {
          "application/json": { schema: { $ref: `#/components/schemas/${schemaRef}` } },
        };
      }
    }
  }

  return spec;
}

export function GET() {
  return NextResponse.json(buildSpec(), {
    headers: {
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
