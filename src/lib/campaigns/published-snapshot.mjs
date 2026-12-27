// Single-query loaders for waitlist publication snapshots. Kept dependency-free
// (no Prisma import) because form-rules.mjs is also imported by client code.
function parseSnapshotColumn(value) {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function normalizeRow(rows) {
  const row = rows?.[0];
  if (!row) return null;
  return {
    publishedRevision: row.publishedRevision == null ? null : Number(row.publishedRevision),
    snapshot: parseSnapshotColumn(row.snapshot),
  };
}

export async function findPublishedSnapshot(db, waitListId) {
  const rows = await db.$queryRaw`
    SELECT w."publishedRevision" AS "publishedRevision",
           p."snapshot" AS "snapshot"
    FROM "wait_lists" AS w
    LEFT JOIN "wait_list_publication_revisions" AS p
      ON p."waitListId" = w."id" AND p."revision" = w."publishedRevision"
    WHERE w."id" = ${waitListId} AND w."status" = 'PUBLISHED'
    LIMIT 1
  `;
  return normalizeRow(rows);
}

export async function findSnapshot(db, waitListId) {
  const rows = await db.$queryRaw`
    SELECT w."publishedRevision" AS "publishedRevision",
           p."snapshot" AS "snapshot"
    FROM "wait_lists" AS w
    LEFT JOIN "wait_list_publication_revisions" AS p
      ON p."waitListId" = w."id" AND p."revision" = w."publishedRevision"
    WHERE w."id" = ${waitListId}
    LIMIT 1
  `;
  return normalizeRow(rows);
}
