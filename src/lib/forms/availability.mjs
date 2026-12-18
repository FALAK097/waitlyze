export async function fullChoices(db, waitListId, form, excludeSignupId) {
  const fields = form.customFields.filter((f) => Object.keys(f.capacities || {}).length);
  if (!fields.length) return {};
  const counts = await db.choiceSeat.groupBy({
    by: ["fieldId", "choiceKey"],
    where: {
      waitListId,
      ...(excludeSignupId ? { signupId: { not: excludeSignupId } } : {}),
      fieldId: { in: fields.map((f) => f.id) },
    },
    _count: true,
  });
  const full = {};
  for (const field of fields) {
    const keys = counts
      .filter((row) => row.fieldId === field.id && row._count >= field.capacities[row.choiceKey])
      .map((row) => row.choiceKey);
    if (keys.length) full[field.id] = keys;
  }
  return full;
}

// SQLite adapters can translate a trigger abort to a generic constraint error.
// Check the submitted keys against live inventory before reporting a conflict.
export async function capacityConflict(error, db, id, form, answers) {
  if (String(error).includes("CHOICE_FULL")) return true;
  if (error?.code !== "P2003" && !/constraint/i.test(String(error))) return false;
  if (!form?.customFields.some((f) => Object.keys(f.capacities || {}).length)) return false;
  const full = await fullChoices(db, id, form);
  return answers.some((a) => a.choiceKeys?.some((k) => k && full[a.id]?.includes(k)));
}
