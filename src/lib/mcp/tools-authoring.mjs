import { createHash } from "node:crypto";

import { PutObjectCommand } from "@aws-sdk/client-s3";
import * as z from "zod/v4";

import {
  updateWaitlistSnapshotOp,
  parseTemplateSnapshotOrDefault,
  publicBaseUrl,
} from "@/lib/api/platform-ops.mjs";
import { getWorkspaceEntitlements } from "@/lib/billing/plans.mjs";
import { createDraft } from "@/lib/campaigns/create-draft.mjs";
import {
  evaluateFormLogic,
  sanitizeCustomFieldAnswers,
  pickHiddenFields,
  pickCustomFields,
} from "@/lib/campaigns/form-rules.mjs";
import { DraftRevisionConflict } from "@/lib/campaigns/save-draft-snapshot.mjs";
import { env } from "@/lib/env.mjs";
import { applyAuthoringChanges } from "@/lib/forms/authoring.mjs";
import { questionDefaults } from "@/lib/forms/defaults.mjs";
import { patchSchema } from "@/lib/forms/patch-schema.mjs";
import { inspectImport } from "@/lib/forms/portable.mjs";
import { requireWaitlistAccess, requireWorkspaceAccess, runTool } from "@/lib/mcp/tool-helpers.mjs";
import prisma from "@/lib/prisma.js";
import { r2 } from "@/lib/r2";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  brandSchema,
  calculationSchema,
  customFieldSchema,
  endingScreenSchema,
  listTemplates,
  logicRuleSchema,
  snapshotTemplate,
  templateSnapshotSchema,
  templateFormSchema,
  statusPageSchema,
  sanitizeLegacySnapshotForRead,
} from "@/lib/templates/catalog.mjs";
import { TEMPLATE_IDS } from "@/lib/templates/gallery.mjs";
import { normalizeUploadedImage } from "@/lib/uploads/image.mjs";

const id = z.string().min(1).max(40);
const formSettingsSchema = z.strictObject(
  Object.fromEntries(
    Object.entries(templateFormSchema.shape).filter(
      ([key]) => !["customFields", "logicRules", "endingScreens", "calculations"].includes(key),
    ),
  ),
);
const operations = z.union([
  z.object({ action: z.literal("form_settings"), patch: patchSchema(formSettingsSchema) }),
  z.object({ action: z.literal("confirmation"), patch: patchSchema(statusPageSchema) }),
  z.object({ action: z.literal("brand"), patch: patchSchema(brandSchema) }),
  ...[
    ["question", customFieldSchema],
    ["calculation", calculationSchema],
    ["rule", logicRuleSchema],
    ["ending", endingScreenSchema],
  ].flatMap(([entity, schema]) => [
    z.object({
      entity: z.literal(entity),
      action: z.literal("add"),
      value: schema,
      beforeId: id.optional(),
    }),
    z.object({
      entity: z.literal(entity),
      action: z.literal("update"),
      id,
      patch: patchSchema(schema.omit({ id: true })),
      unset: z.array(z.string().min(1).max(80)).max(40).optional(),
    }),
    z.object({ entity: z.literal(entity), action: z.literal("remove"), id }),
    z.object({
      entity: z.literal(entity),
      action: z.literal("move"),
      id,
      beforeId: id.optional(),
      step: z.number().int().min(1).max(30).optional(),
    }),
  ]),
]);

const creationHash = (request) =>
  createHash("sha256").update(JSON.stringify(request)).digest("hex");
async function authoringRetry(workspaceId, creationKey, requestHash, userId) {
  const existing = await prisma.waitList.findUnique({
    where: { workspaceId_creationKey: { workspaceId, creationKey } },
  });
  if (!existing) return null;
  if (existing.userId !== userId || existing.creationRequestHash !== requestHash)
    throw new Error(
      "This creation key belongs to a different request. Use a new creationKey for changed content or source revisions.",
    );
  return {
    id: existing.id,
    recovered: true,
    templateRevision: existing.templateRevision,
    currentPreferences: {
      fraudMode: existing.fraudMode,
      sendEmailsToSubscribers: existing.sendEmailsToSubscribers,
      showReferrals: existing.showReferrals,
    },
    published: Boolean(existing.publishedRevision),
    recovery:
      "This is the original creation receipt. Read the current project before editing or publishing; later edits are preserved.",
    editorUrl: `${publicBaseUrl()}/projects/${existing.id}`,
  };
}

export function registerAuthoringMcpTools(server, authContext) {
  server.registerTool(
    "waitlyze_import_form",
    {
      title: "Import a Form into a Private Draft",
      description:
        "Validates a portable/provider JSON, Markdown or CSV definition. Defaults to dry-run. Set dryRun=false to create; reuse creationKey when retrying. Never imports credentials or connections.",
      inputSchema: {
        workspaceId: z.string().min(1),
        format: z.enum([
          "json",
          "markdown",
          "csv",
          "typeform",
          "googleforms",
          "tally",
          "jotform",
          "youform",
          "fillout",
        ]),
        source: z.string().min(1).max(128000),
        dryRun: z.boolean().default(true),
        creationKey: z.uuid(),
        name: z.string().min(1).max(120),
        publicSlug: z.string().min(3).max(48),
      },
      annotations: { readOnlyHint: false, idempotentHint: true },
    },
    ({ workspaceId, format, source, dryRun, creationKey, name, publicSlug }) =>
      runTool(async () => {
        const workspace = await requireWorkspaceAccess(
          authContext,
          workspaceId,
          "waitlist:manage",
          "editCampaign",
        );
        const requestHash = creationHash({ operation: "import", format, source, name, publicSlug });
        if (!dryRun) {
          const retry = await authoringRetry(
            workspaceId,
            creationKey,
            requestHash,
            authContext.userId,
          );
          if (retry) return { ...retry, saved: true, dryRun: false };
        }
        const { form, ...report } = inspectImport(format, source);
        if (!report.valid || dryRun) return { ...report, dryRun: true, saved: false };
        const result = await createDraft(
          prisma,
          authContext.userId,
          workspace.workspaceId,
          {
            name,
            publicSlug,
            creationKey,
            kind: "FORM",
            templateId: "form-blank",
            sendEmailsToSubscribers: false,
          },
          {
            importedForm: form,
            useImportedThanks: format === "typeform",
            creationRequestHash: requestHash,
          },
        );
        return {
          ...report,
          ...result,
          saved: true,
          published: false,
          editorUrl: `${publicBaseUrl()}/projects/${result.id}`,
        };
      }),
  );

  server.registerTool(
    "waitlyze_upload_brand_image",
    {
      title: "Upload a Logo or Brand Image",
      description:
        "Uploads a raster image (base64, max 4MB decoded) and returns a public image URL for a logo/favicon/page. This makes the image public; never upload respondent attachments here. Does not change or publish a project.",
      inputSchema: { workspaceId: z.string().min(1), base64: z.string().min(1).max(5592408) },
      annotations: { readOnlyHint: false, openWorldHint: true },
    },
    ({ workspaceId, base64 }) =>
      runTool(async () => {
        await requireWorkspaceAccess(authContext, workspaceId, "waitlist:manage", "editCampaign");
        if (base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64))
          throw new Error("Provide standard base64 image bytes without a data URL prefix.");
        if (!(await checkRateLimit(prisma, authContext.userId, 10, 3600000)))
          throw Object.assign(new Error("Too many uploads. Try again later."), {
            code: "RATE_LIMITED",
          });
        const image = await normalizeUploadedImage(Buffer.from(base64, "base64"));
        const key = `${authContext.userId}-${crypto.randomUUID()}.${image.extension}`;
        await r2.send(
          new PutObjectCommand({
            Bucket: env.R2_BUCKET_NAME,
            Key: key,
            Body: image.data,
            ContentType: image.contentType,
            ContentDisposition: "inline",
          }),
        );
        return {
          key,
          url: `${env.NEXT_PUBLIC_R2_PUBLIC_URL}/${key}`,
          public: true,
          applied: false,
        };
      }),
  );
  server.registerTool(
    "waitlyze_get_authoring_schema",
    {
      title: "Discover Form and Brand Properties",
      description:
        "Returns the actual question, logic, ending and branding schemas. Read before authoring; unsupported types cannot be created. Draft edits never publish automatically.",
      inputSchema: {},
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    () =>
      runTool(async () => ({
        schemas: Object.fromEntries(
          Object.entries({
            question: customFieldSchema,
            calculation: calculationSchema,
            rule: logicRuleSchema,
            ending: endingScreenSchema,
            brand: brandSchema,
            formSettings: formSettingsSchema,
            confirmation: statusPageSchema,
          }).map(([key, schema]) => [
            key,
            z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }),
          ]),
        ),
        workflow: [
          "Discover templates and schema",
          "Read the project and its templateRevision",
          "Apply targeted edits with expectedRevision and dryRun=true",
          "Review diagnostics and changes",
          "Save using dryRun=false",
          "Read back, preview in the editor, then publish when requested",
        ],
        limits: { questions: 60, rules: 50, endings: 10, optionsPerQuestion: 40 },
        notes: [
          "Brand colors use six-digit hex values.",
          "Use the public editor preview for visual checks; validation alone does not render the page.",
          "A website URL does not automatically extract its branding.",
          "Paid capabilities remain subject to workspace entitlements.",
        ],
      })),
  );

  server.registerTool(
    "waitlyze_list_templates",
    {
      title: "Discover Form and Waitlist Templates",
      description: "Lists valid template IDs or returns one complete starter snapshot.",
      inputSchema: {
        kind: z.enum(["FORM", "WAITLIST"]).optional(),
        templateId: z.enum(TEMPLATE_IDS).optional(),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    ({ kind, templateId }) =>
      runTool(async () =>
        templateId
          ? { templateId, snapshot: snapshotTemplate(templateId) }
          : {
              templates: listTemplates()
                .filter((t) => !kind || (t.id.startsWith("form-") ? "FORM" : "WAITLIST") === kind)
                .map(({ snapshot, ...metadata }) => metadata),
            },
      ),
  );

  server.registerTool(
    "waitlyze_edit_project",
    {
      title: "Edit Questions, Logic, Endings and Brand",
      description:
        "Applies targeted operations atomically to a draft. Preserves unrelated content, checks dependencies, and requires the revision previously read. Defaults to dry-run; set dryRun=false to save. Never publishes.",
      inputSchema: {
        waitlistId: z.string().min(1),
        expectedRevision: z.number().int().positive(),
        dryRun: z.boolean().default(true),
        operations: z.array(operations).min(1).max(100),
      },
      annotations: { readOnlyHint: false, destructiveHint: true },
    },
    ({ waitlistId, expectedRevision, dryRun, operations: changes }) =>
      runTool(async () => {
        const { waitlist } = await requireWaitlistAccess(
          authContext,
          waitlistId,
          "waitlist:manage",
          "editCampaign",
          { id: true, workspaceId: true, templateRevision: true, templateSnapshot: true },
        );
        if (expectedRevision !== waitlist.templateRevision)
          throw new DraftRevisionConflict(waitlist);
        const report = applyAuthoringChanges(parseTemplateSnapshotOrDefault(waitlist), changes);
        const entitlements = await getWorkspaceEntitlements(prisma, waitlist.workspaceId);
        report.warnings = [];
        if (!entitlements.removeBranding && report.snapshot.brand.showPoweredBy === false) {
          report.snapshot.brand.showPoweredBy = true;
          report.warnings.push(
            "Removing Waitlyze branding requires Pro. Branding will remain visible.",
          );
        }
        const editorUrl = `${publicBaseUrl()}/projects/${waitlistId}`;
        if (dryRun || !report.valid)
          return {
            ...report,
            dryRun: true,
            saved: false,
            templateRevision: expectedRevision,
            editorUrl,
          };
        const saved = await updateWaitlistSnapshotOp({
          userId: authContext.userId,
          waitlist,
          snapshot: report.snapshot,
          expectedRevision,
        });
        return { ...report, ...saved, dryRun: false, saved: true, editorUrl, published: false };
      }),
  );

  server.registerTool(
    "waitlyze_preview_form_logic",
    {
      title: "Preview Form Logic with Sample Answers",
      description:
        "Evaluates the current draft using sample answers and question defaults. Returns visible/required questions, matching rules, scores, tags, ending and calculation results. Does not submit, save, send messages or publish. Final submission validation still applies.",
      inputSchema: {
        waitlistId: z.string().min(1),
        answers: z
          .array(z.strictObject({ id: z.string().min(1).max(40), value: z.unknown() }))
          .max(60)
          .default([]),
        hiddenFields: z.record(z.string().max(60), z.string().max(200)).default({}),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    ({ waitlistId, answers, hiddenFields }) =>
      runTool(async () => {
        if (JSON.stringify({ answers, hiddenFields }).length > 128000)
          throw new Error("Reduce the size of sample answers.");
        const { waitlist } = await requireWaitlistAccess(
          authContext,
          waitlistId,
          "waitlist:read",
          "viewCampaign",
          { id: true, templateRevision: true, templateSnapshot: true },
        );
        const snapshot = templateSnapshotSchema.parse(
          sanitizeLegacySnapshotForRead(waitlist.templateSnapshot),
        );
        const supplied = Object.create(null);
        for (const answer of answers)
          if (!Object.hasOwn(supplied, answer.id)) supplied[answer.id] = answer.value;
        const values = questionDefaults(snapshot.form, supplied);
        const hidden = pickHiddenFields({ hiddenFields }, snapshot.form);
        const entries =
          pickCustomFields({
            customFields: Object.entries(values).map(([id, value]) => ({ id, value })),
          }) || [];
        const logic = evaluateFormLogic(snapshot.form, entries, hidden);
        const validation = sanitizeCustomFieldAnswers(snapshot.form, entries, {
          hiddenFields: hidden,
        });
        const visible = snapshot.form.customFields.filter(
          (field) =>
            !["hidden", "statement"].includes(field.type) && !logic.hiddenFieldIds.has(field.id),
        );
        return {
          templateRevision: waitlist.templateRevision,
          visibleQuestionIds: visible.map((field) => field.id),
          requiredQuestionIds: visible
            .filter((field) => logic.requiredOverrides.get(field.id) ?? field.required)
            .map((field) => field.id),
          matchedRuleIds: logic.matchedIds,
          score: logic.bonusPoints,
          tags: logic.tags,
          endingId: logic.endingId,
          disqualified: logic.disqualified,
          calculations: logic.calculations,
          validation: {
            valid: !validation.error,
            error: validation.error || null,
            errorFieldId: validation.errorFieldId || null,
            scope:
              "custom-question answers; contact, capacity and publication checks run on submission",
          },
          saved: false,
          published: false,
        };
      }),
  );

  server.registerTool(
    "waitlyze_clone_project",
    {
      title: "Clone a Project as a Private Draft",
      description:
        "Copies form/page configuration and email/fraud preferences, without responses, integrations or notification recipients. Reuse the same creationKey when retrying. expectedRevision checks only the form/page snapshot. Fraud, subscriber-email and referral preferences are copied from the current source row and returned separately; review them, dates and links before publishing.",
      inputSchema: {
        waitlistId: z.string().min(1),
        expectedRevision: z.number().int().positive(),
        creationKey: z.uuid(),
        name: z.string().min(1).max(120),
        publicSlug: z.string().min(3).max(48),
      },
      annotations: { readOnlyHint: false, idempotentHint: true },
    },
    ({ waitlistId, expectedRevision, creationKey, name, publicSlug }) =>
      runTool(async () => {
        const { waitlist } = await requireWaitlistAccess(
          authContext,
          waitlistId,
          "waitlist:manage",
          "editCampaign",
        );
        if (authContext.waitlistId)
          throw Object.assign(new Error("Cloning requires a workspace-scoped credential."), {
            code: "WAITLIST_SCOPED_KEY",
          });
        const requestHash = creationHash({
          operation: "clone",
          waitlistId,
          expectedRevision,
          name,
          publicSlug,
        });
        const retry = await authoringRetry(
          waitlist.workspaceId,
          creationKey,
          requestHash,
          authContext.userId,
        );
        if (retry) return retry;
        if (expectedRevision !== waitlist.templateRevision)
          throw new DraftRevisionConflict(waitlist);
        const parsed = templateSnapshotSchema.safeParse(
          sanitizeLegacySnapshotForRead(waitlist.templateSnapshot),
        );
        if (!parsed.success)
          throw new Error("The source draft is unreadable. Repair it before cloning.");
        const copy = structuredClone(parsed.data);
        copy.form.notifyEmails = [];
        const result = await createDraft(
          prisma,
          authContext.userId,
          waitlist.workspaceId,
          {
            name,
            publicSlug,
            creationKey,
            kind: waitlist.kind,
            templateId: copy.templateId,
            showReferrals: waitlist.showReferrals,
            sendEmailsToSubscribers: waitlist.sendEmailsToSubscribers,
          },
          { copy, copyFraudMode: waitlist.fraudMode, creationRequestHash: requestHash },
        );
        return {
          ...result,
          revisionScope:
            "Form/page snapshot only; row-level preferences are current values outside this revision check.",
          copiedPreferences: {
            fraudMode: result.fraudMode,
            sendEmailsToSubscribers: result.sendEmailsToSubscribers,
            showReferrals: result.showReferrals,
          },
          published: false,
          editorUrl: `${publicBaseUrl()}/projects/${result.id}`,
        };
      }),
  );
}
