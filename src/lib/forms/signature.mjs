export function normalizeSignature(raw, { partial = false } = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  // oxlint-disable-next-line no-control-regex -- reject non-printing characters in signer names.
  if ((!partial && name.length < 2) || name.length > 160 || /[\u0000-\u001f\u007f]/.test(name))
    return null;
  if (raw.method === "typed") return { method: "typed", name, strokes: [] };
  if (
    raw.method !== "drawn" ||
    !Array.isArray(raw.strokes) ||
    (!partial && !raw.strokes.length) ||
    raw.strokes.length > 64
  )
    return null;
  let count = 0,
    length = 0;
  const strokes = [];
  for (const stroke of raw.strokes) {
    if (!Array.isArray(stroke) || stroke.length < (partial ? 1 : 2) || stroke.length > 512)
      return null;
    const clean = [];
    for (const point of stroke) {
      if (
        !Array.isArray(point) ||
        point.length !== 2 ||
        point.some((n) => typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 1)
      )
        return null;
      const normalized = point.map((n) => Math.round(n * 10000) / 10000);
      const previous = clean.at(-1);
      if (previous) length += Math.hypot(normalized[0] - previous[0], normalized[1] - previous[1]);
      clean.push(normalized);
      if (++count > 2048) return null;
    }
    strokes.push(clean);
  }
  return partial || length >= 0.02 ? { method: "drawn", name, strokes } : null;
}

export function signatureSvg(raw) {
  const value = normalizeSignature(raw);
  if (!value || value.method !== "drawn") return "";
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 200"><rect width="600" height="200" fill="white"/>' +
    value.strokes
      .map(
        (stroke) =>
          '<polyline fill="none" stroke="#182018" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="' +
          stroke.map(([x, y]) => `${x * 600},${y * 200}`).join(" ") +
          '"/>',
      )
      .join("") +
    "</svg>"
  );
}
