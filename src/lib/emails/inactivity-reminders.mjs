import { enqueueFounderNotice } from "./founder-notifications.mjs";

const DAY = 86_400_000;
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

// Stable keys make repeated cron runs and concurrent dispatchers safe. Projects
// that already reached seven days get only the final reminder, never a burst.
export async function queueInactivityReminders(db, now = new Date()) {
  let cursor;
  while (true) {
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
      select: { id: true, name: true, createdAt: true, userId: true },
    });
    for (const project of projects) {
      const day = now - project.createdAt >= 7 * DAY ? 7 : 3;
      const key = `inactivity:${project.id}:${day}`;
      const existing = await db.outboxEvent.findFirst({
        where: { eventKey: { startsWith: `founder-notice:${key}:` } },
        select: { id: true },
      });
      if (existing || !project.userId) continue;
      const creator = await db.user.findUnique({
        where: { id: project.userId },
        select: { email: true },
      });
      if (!creator?.email) continue;
      const name = project.name || "Your project";
      const url = `${String(process.env.BETTER_AUTH_URL || "https://waitlyze.com").replace(/\/$/, "")}/projects/${encodeURIComponent(project.id)}`;
      const message =
        day === 3
          ? `It's been 3 days since you created ${name}, and there are no responses or signups yet. Have you checked that it's live and shared or embedded it somewhere your audience can find it?`
          : `It's been 7 days since you created ${name}, and there are still no responses or signups. Check that it's live, test your embed, and share the link with your audience. This is your final reminder.`;
      await enqueueFounderNotice(db, {
        kind: `inactivity-${day}`,
        waitListId: project.id,
        to: creator.email,
        subject: day === 3 ? `Is ${name} live?` : `One last reminder to share ${name}`,
        html: `<p>${escapeHtml(message)}</p><p><a href="${escapeHtml(url)}">Open your project</a></p>`,
        text: `${message}\n\nOpen your project: ${url}`,
        idempotencyKey: key,
      });
    }
    if (projects.length < 100) break;
    cursor = projects.at(-1).id;
  }
}

export async function inactivityReminderEligible(db, event, now) {
  if (!["inactivity-3", "inactivity-7"].includes(event.payload?.kind)) return false;
  const project = event.waitListId
    ? await db.waitList.findUnique({
        where: { id: event.waitListId },
        select: { status: true, createdAt: true, _count: { select: { signUps: true } } },
      })
    : null;
  if (!project || !["DRAFT", "PUBLISHED"].includes(project.status) || project._count.signUps > 0)
    return false;
  const age = now - project.createdAt;
  return event.payload.kind === "inactivity-3"
    ? age >= 3 * DAY && age < 7 * DAY
    : age >= 7 * DAY && age < 14 * DAY;
}
