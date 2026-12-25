// Keep legacy-shaped publications readable by earlier runtimes when no calculation is configured.
// New feature data is retained: this does not downgrade snapshots that use it.
export function publicationSnapshot(snapshot) {
  if (!Array.isArray(snapshot.form?.calculations) || snapshot.form.calculations.length)
    return snapshot;
  const form = { ...snapshot.form };
  delete form.calculations;
  return { ...snapshot, form };
}
