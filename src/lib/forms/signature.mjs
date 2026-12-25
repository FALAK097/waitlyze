const SIGNATURE_UPLOAD_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const SIGNATURE_KEY_RE =
  /^form-uploads\/(private\/)?[a-zA-Z0-9_-]+\/(?:[a-zA-Z0-9_-]+\/)?[a-zA-Z0-9_-]{21}\.(png|jpg|jpeg|webp)$/;

function normalizeUploadedSignatureFile(raw, { allowPreview = false } = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const key = typeof raw.key === "string" ? raw.key.trim() : "";
  if (!(allowPreview && key === "form-uploads/preview") && !SIGNATURE_KEY_RE.test(key)) return null;
  const url = typeof raw.url === "string" ? raw.url.trim() : "";
  if (url && (url.length > 500 || !/^(https?:\/\/|\/)/i.test(url))) return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  // oxlint-disable-next-line no-control-regex -- reject non-printing characters in file names.
  if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name)) return null;
  const size = Number(raw.size);
  if (!Number.isFinite(size) || size <= 0 || size > 10 * 1024 * 1024) return null;
  const type = typeof raw.type === "string" ? raw.type.trim().toLowerCase() : "";
  if (!SIGNATURE_UPLOAD_TYPES.has(type)) return null;
  return { key, url, name, size, type };
}

export function normalizeSignature(raw, { partial = false, allowPreview = false } = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  // oxlint-disable-next-line no-control-regex -- reject non-printing characters in signer names.
  if ((!partial && name.length < 2) || name.length > 160 || /[\u0000-\u001f\u007f]/.test(name))
    return null;
  if (raw.method === "typed") return { method: "typed", name, strokes: [] };
  if (raw.method === "uploaded") {
    if (raw.file == null)
      return partial ? { method: "uploaded", name, strokes: [], file: null } : null;
    const file = normalizeUploadedSignatureFile(raw.file, { allowPreview });
    return file ? { method: "uploaded", name, strokes: [], file } : null;
  }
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
