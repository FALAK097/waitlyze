import { workspaceRoleCan } from "../workspaces/service.mjs";
import { enqueueFounderNotice } from "./founder-notifications.mjs";

const DAY = 86_400_000;
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

// Once a project belongs to a workspace, membership is authoritative even for
// its historical creator. Unlinked projects keep the legacy owner fallback.
async function resolveAuthorizedCreatorEmail(db, project) {
  if (!project?.userId) return null;
  if (project.workspaceId) {
    const member = await db.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId: project.workspaceId, userId: project.userId },
      },
      select: { role: true, user: { select: { email: true } } },
    });
    if (!member || !workspaceRoleCan("viewCampaign", member.role)) return null;
    return (
      String(member.user?.email || "")
        .trim()
        .toLowerCase() || null
    );
  }
  const creator = await db.user.findUnique({
    where: { id: project.userId },
    select: { email: true },
  });
  return (
    String(creator?.email || "")
      .trim()
      .toLowerCase() || null
  );
}

const SWEEP_CURSOR_EVENT_KEY = "inactivity-sweep:cursor";

// Stable keys make repeated cron runs and concurrent dispatchers safe. Projects
// that already reached seven days get only the final reminder, never a burst.
// Batched lookups, page/time bounds, and a persisted cursor prevent starvation.
export async function queueInactivityReminders(
  db,
  now = new Date(),
  { maxPages = 5, budgetMs = 2_000 } = {},
) {
  const startedAt = Date.now();
  const cursorRow = await db.outboxEvent.findUnique({
    where: { eventKey: SWEEP_CURSOR_EVENT_KEY },
    select: { payload: true },
  });
  const initialCursor =
    typeof cursorRow?.payload?.cursor === "string" && cursorRow.payload.cursor
      ? cursorRow.payload.cursor
      : null;
  let pages = 0;
  let cursor = initialCursor;
  let nextCursor = initialCursor;
  while (pages < maxPages && Date.now() - startedAt < budgetMs) {
    const projects = await db.waitList.findMany({
      where: {
        ...(cursor ? { id: { gt: cursor } } : {}),
        status: { in: ["DRAFT", "PUBLISHED"] },
        createdAt: {
          lte: new Date(now.getTime() - 3 * DAY),
          gte: new Date(now.getTime() - 14 * DAY),
        },
        signUps: { none: {} },
      },
      orderBy: { id: "asc" },
      take: 100,
      select: { id: true, name: true, createdAt: true, userId: true, workspaceId: true },
    });
    if (projects.length === 0) {
      if (cursor && pages === 0) {
        cursor = null;
        nextCursor = null;
        continue;
      }
      nextCursor = null;
      break;
    }
    const existingEvents = await db.outboxEvent.findMany({
      where: {
        waitListId: { in: projects.map((project) => project.id) },
        type: "FOUNDER_NOTICE_REQUESTED",
      },
      select: { eventKey: true },
    });
    const sentKeys = new Set();
    for (const event of existingEvents) {
      const match = /^founder-notice:(inactivity:[^:]+:(?:3|7)):/.exec(event.eventKey);
      if (match) sentKeys.add(match[1]);
    }
    const pending = [];
    for (const project of projects) {
      if (!project.userId) continue;
      const day = now - project.createdAt >= 7 * DAY ? 7 : 3;
      const key = `inactivity:${project.id}:${day}`;
      if (!sentKeys.has(key)) pending.push({ project, day, key });
    }
    let lastHandledId = cursor;
    let budgetReached = false;
    if (pending.length > 0) {
      const pendingById = new Map(pending.map((item) => [item.project.id, item]));
      const linked = pending.filter(({ project }) => Boolean(project.workspaceId));
      const unlinked = pending.filter(({ project }) => !project.workspaceId);
      const memberEmails = new Map();
      if (linked.length > 0) {
        const members = await db.workspaceMember.findMany({
          where: {
            workspaceId: { in: [...new Set(linked.map(({ project }) => project.workspaceId))] },
            userId: { in: [...new Set(linked.map(({ project }) => project.userId))] },
          },
          select: {
            workspaceId: true,
            userId: true,
            role: true,
            user: { select: { email: true } },
          },
        });
        for (const member of members) {
          if (!workspaceRoleCan("viewCampaign", member.role)) continue;
          const email = String(member.user?.email || "")
            .trim()
            .toLowerCase();
          if (email) memberEmails.set(`${member.workspaceId}:${member.userId}`, email);
        }
      }
      const userEmails = new Map();
      if (unlinked.length > 0) {
        const users = await db.user.findMany({
          where: { id: { in: [...new Set(unlinked.map(({ project }) => project.userId))] } },
          select: { id: true, email: true },
        });
        for (const user of users) {
          const email = String(user.email || "")
            .trim()
            .toLowerCase();
          if (email) userEmails.set(user.id, email);
        }
      }
      for (const project of projects) {
        const item = pendingById.get(project.id);
        if (item) {
          if (Date.now() - startedAt >= budgetMs) {
            budgetReached = true;
            break;
          }
          const creatorEmail = project.workspaceId
            ? memberEmails.get(`${project.workspaceId}:${project.userId}`) || null
            : userEmails.get(project.userId) || null;
          if (creatorEmail) {
            const name = project.name || "Your project";
            const url = `${String(process.env.BETTER_AUTH_URL || "https://waitlyze.com").replace(/\/$/, "")}/projects/${encodeURIComponent(project.id)}`;
            const message =
              item.day === 3
                ? `It's been 3 days since you created ${name}, and there are no responses or signups yet. Have you checked that it's live and shared or embedded it somewhere your audience can find it?`
                : `It's been 7 days since you created ${name}, and there are still no responses or signups. Check that it's live, test your embed, and share the link with your audience. This is your final reminder.`;
            await enqueueFounderNotice(db, {
              kind: `inactivity-${item.day}`,
              waitListId: project.id,
              to: creatorEmail,
              subject: item.day === 3 ? `Is ${name} live?` : `One last reminder to share ${name}`,
              html: `<p>${escapeHtml(message)}</p><p><a href="${escapeHtml(url)}">Open your project</a></p>`,
              text: `${message}\n\nOpen your project: ${url}`,
              idempotencyKey: item.key,
              availableAt: now,
            });
          }
        }
        lastHandledId = project.id;
      }
    }
    if (budgetReached) {
      nextCursor = lastHandledId;
      break;
    }
    pages++;
    if (projects.length < 100) {
      nextCursor = null;
      break;
    }
    cursor = projects.at(-1).id;
    nextCursor = cursor;
  }
  if (nextCursor !== initialCursor) {
    await db.outboxEvent.upsert({
      where: { eventKey: SWEEP_CURSOR_EVENT_KEY },
      update: { payload: { cursor: nextCursor }, processedAt: now },
      create: {
        eventKey: SWEEP_CURSOR_EVENT_KEY,
        type: "INACTIVITY_SWEEP_CURSOR",
        status: "DELIVERED",
        processedAt: now,
        payload: { cursor: nextCursor },
      },
    });
  }
}

export async function inactivityReminderEligible(db, event, now) {
  if (!["inactivity-3", "inactivity-7"].includes(event.payload?.kind)) return false;
  const project = event.waitListId
    ? await db.waitList.findUnique({
        where: { id: event.waitListId },
        select: {
          status: true,
          createdAt: true,
          userId: true,
          workspaceId: true,
          _count: { select: { signUps: true } },
        },
      })
    : null;
  if (!project || !["DRAFT", "PUBLISHED"].includes(project.status) || project._count.signUps > 0)
    return false;
  const age = now - project.createdAt;
  const inWindow =
    event.payload.kind === "inactivity-3"
      ? age >= 3 * DAY && age < 7 * DAY
      : age >= 7 * DAY && age < 14 * DAY;
  if (!inWindow) return false;
  const recipientEmail = String(event.payload?.to || "")
    .trim()
    .toLowerCase();
  if (!recipientEmail) return false;
  const authorizedEmail = await resolveAuthorizedCreatorEmail(db, project);
  return Boolean(authorizedEmail && authorizedEmail === recipientEmail);
}
