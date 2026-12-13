import { Task01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

export function ProjectKindIcon({ kind }) {
  const form = kind === "FORM";
  return (
    <span
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-product-bg-inset text-product-text-secondary"
      title={form ? "Form" : "Waitlist"}
    >
      <HugeiconsIcon
        icon={form ? Task01Icon : UserGroupIcon}
        className="size-4"
        aria-hidden="true"
      />
      <span className="sr-only">{form ? "Form" : "Waitlist"}</span>
    </span>
  );
}
