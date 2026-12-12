import { createDraftWaitlistOp, waitlistPublicUrl } from "@/lib/api/platform-ops.mjs";
import {
  authenticateV1,
  resolveV1Workspace,
  v1CorsResponse,
  v1Error,
  v1Json,
} from "@/lib/api/v1-auth.mjs";
import { mapOpError } from "@/lib/api/v1-errors.mjs";
import prisma from "@/lib/prisma";
import { selectedWorkspaceId } from "@/lib/workspaces/current";
import { AccessError, campaignScope } from "@/lib/workspaces/service.mjs";

export function OPTIONS() {
  return v1CorsResponse();
}

export async function GET(request) {
  let budget = null;
  try {
    const authResult = await authenticateV1(request, "campaigns:read");
    if (authResult.response) return authResult.response;
    const { authContext } = authResult;
    budget = authResult.budget;

    const params = request.nextUrl.searchParams;
    const status = params.get("status") || "ALL";
    const search = (params.get("search") || "").trim();
    const limit = Math.min(
      Math.max(Number.parseInt(params.get("limit") || "100", 10) || 100, 1),
      100,
    );
    const offset = Math.max(Number.parseInt(params.get("offset") || "0", 10) || 0, 0);

    const requestedWorkspaceId = params.get("workspaceId");
    const workspaceId =
      authContext.workspaceId ||
      requestedWorkspaceId ||
      (authContext.authType === "session" ? await selectedWorkspaceId(authContext.userId) : null);

    const where = {
      ...campaignScope(authContext.userId, "viewCampaign", workspaceId || undefined),
      kind: "FORM",
      ...(authContext.waitlistId ? { id: authContext.waitlistId } : {}),
      ...(status !== "ALL" && ["DRAFT", "PUBLISHED", "PAUSED"].includes(status) ? { status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { description: { contains: search } },
              { publicSlug: { contains: search } },
            ],
          }
        : {}),
    };

    const [total, forms] = await Promise.all([
      prisma.waitList.count({ where }),
      prisma.waitList.findMany({
        where,
        select: {
          id: true,
          name: true,
          description: true,
          status: true,
          kind: true,
          presentationMode: true,
          submissionPolicy: true,
          publicSlug: true,
          workspaceId: true,
          createdAt: true,
          updatedAt: true,
          customDomain: { select: { hostname: true, status: true } },
          _count: { select: { signUps: { where: { submissionStatus: { not: "PARTIAL" } } } } },
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
      }),
    ]);

    const data = forms.map((f) => {
      const activeHost = f.customDomain?.status === "ACTIVE" ? f.customDomain.hostname : null;
      return {
        id: f.id,
        name: f.name,
        description: f.description,
        status: f.status,
        kind: f.kind,
        presentationMode: f.presentationMode,
        submissionPolicy: f.submissionPolicy,
        publicSlug: f.publicSlug,
        publicUrl: waitlistPublicUrl(f.publicSlug, activeHost, "FORM"),
        customDomain: f.customDomain?.hostname || null,
        workspaceId: f.workspaceId,
        totalResponses: f._count.signUps,
        createdAt: f.createdAt,
        updatedAt: f.updatedAt,
      };
    });

    return v1Json(data, { budget, pagination: { total, limit, offset } });
  } catch (error) {
    if (error instanceof AccessError) return mapOpError(error, budget);
    return v1Error(500, "server_error", "Internal server error", undefined, budget);
  }
}

export async function POST(request) {
  let budget = null;
  try {
    const authResult = await authenticateV1(request, "campaigns:write");
    if (authResult.response) return authResult.response;
    const { authContext } = authResult;
    budget = authResult.budget;

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return v1Error(400, "invalid_request", "JSON body is required.");
    }

    const ws = await resolveV1Workspace(authContext, body.workspaceId || null, "editCampaign");
    if (ws.error) return ws.error;

    if (typeof body.name !== "string" || !body.name.trim()) {
      return v1Error(400, "invalid_name", "Form name is required.");
    }

    const presentationMode = [
      "LANDING_PAGE",
      "CLASSIC_FORM",
      "MULTI_STEP",
      "CONVERSATIONAL",
    ].includes(body.presentationMode)
      ? body.presentationMode
      : "CONVERSATIONAL";

    const draft = await createDraftWaitlistOp({
      userId: authContext.userId,
      workspaceId: ws.workspaceId,
      name: body.name.trim(),
      description: typeof body.description === "string" ? body.description : "",
      websiteUrl: typeof body.websiteUrl === "string" ? body.websiteUrl : null,
      publicSlug: typeof body.publicSlug === "string" ? body.publicSlug : undefined,
      templateId: typeof body.templateId === "string" ? body.templateId : "form-contact",
      kind: "FORM",
      presentationMode,
      showReferrals: typeof body.showReferrals === "boolean" ? body.showReferrals : false,
      sendEmailsToSubscribers:
        typeof body.sendEmailsToSubscribers === "boolean" ? body.sendEmailsToSubscribers : true,
      creationKey: typeof body.creationKey === "string" ? body.creationKey : undefined,
    });

    return v1Json(
      {
        id: draft.id,
        name: draft.name,
        description: draft.description,
        status: draft.status,
        kind: draft.kind,
        presentationMode: draft.presentationMode,
        publicSlug: draft.publicSlug,
        publicUrl: waitlistPublicUrl(draft.publicSlug, null, "FORM"),
        workspaceId: draft.workspaceId,
        templateRevision: draft.templateRevision,
        createdAt: draft.createdAt,
      },
      { status: 201, budget },
    );
  } catch (error) {
    if (error?.name === "ZodError") {
      return v1Error(
        400,
        "validation_error",
        error.message || "Invalid form input.",
        undefined,
        budget,
      );
    }
    return mapOpError(error, budget);
  }
}
