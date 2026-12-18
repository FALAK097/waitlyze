export const ALLOWED_EXTENSIONS = new Map([
  ["application/pdf", "pdf"],
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["text/plain", "txt"],
  ["text/csv", "csv"],
  ["application/zip", "zip"],
  ["application/x-zip-compressed", "zip"],
  ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"],
]);

export function acceptsUpload(field, mime) {
  if (!ALLOWED_EXTENSIONS.has(mime)) return false;
  if (!Array.isArray(field.allowedMimeTypes) || !field.allowedMimeTypes.length) return true;
  return field.allowedMimeTypes.some((pattern) => {
    const clean = String(pattern || "")
      .trim()
      .toLowerCase();
    return clean.endsWith("/*") ? mime.startsWith(clean.slice(0, -1)) : mime === clean;
  });
}
