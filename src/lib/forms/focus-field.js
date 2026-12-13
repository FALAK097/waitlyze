// Moves focus to the first control of a field (looked up by its id) so a
// respondent lands on the answer that needs correcting.
export function focusField(fieldId) {
  if (typeof document === "undefined" || !fieldId) return;
  const wrapper = Array.from(document.querySelectorAll("[data-field-id]")).find(
    (node) => node.dataset.fieldId === fieldId,
  );
  const control = wrapper?.querySelector(
    'input:not([type="hidden"]):not([disabled]), select, textarea, button:not([disabled]), [tabindex="0"]',
  );
  control?.focus();
}
