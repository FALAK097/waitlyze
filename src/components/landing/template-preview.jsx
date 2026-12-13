export default function TemplatePreview({ template }) {
  const isForm = template.kind === "FORM";
  const form = template.snapshot.form;
  const questions = [
    ...(form.collectEmail ? [{ id: "email", label: "Email address" }] : []),
    ...(form.customFields || []),
  ];
  const hero = template.snapshot.sections.find((section) => section.type === "hero");
  return (
    <span
      className="flex aspect-video min-h-60 w-full min-w-0 flex-col gap-1.5 overflow-hidden rounded-lg p-4"
      style={{
        backgroundColor: template.snapshot.brand.pageBackground,
        color: template.snapshot.brand.textColor,
      }}
      aria-hidden="true"
    >
      <span className="text-micro font-medium tracking-wider uppercase opacity-60">
        {isForm
          ? {
              classic: "Classic form",
              multistep: "Multi-step form",
              conversational: "Conversational form",
            }[form.presentationMode]
          : "Waitlist"}
      </span>
      {!isForm && (
        <span
          className="h-1.5 w-16 rounded-full opacity-80"
          style={{ backgroundColor: template.snapshot.brand.textColor }}
        />
      )}
      <span className="line-clamp-2 shrink-0 font-product-display text-lg leading-snug font-semibold tracking-tight">
        {hero?.heading || template.name}
      </span>
      {isForm ? (
        <span className="grid shrink-0 gap-2 text-xs">
          {(questions.length
            ? questions.slice(0, 2)
            : [{ id: "blank", label: "Add your first question" }]
          ).map((q) => (
            <span key={q.id} className="grid gap-1">
              <span className="truncate">{q.label}</span>
              {["rating", "nps"].includes(q.type) ? (
                <span className="flex gap-1 opacity-50">
                  {Array.from({ length: q.type === "nps" ? 11 : q.max || 5 }, (_, i) => (
                    <span
                      key={i}
                      className="grid size-4 place-items-center rounded border border-current text-[0.6rem]"
                    >
                      {q.type === "nps" ? i : i + 1}
                    </span>
                  ))}
                </span>
              ) : ["select", "multiselect"].includes(q.type) ? (
                <span className="flex min-w-0 gap-1 opacity-50">
                  {q.options.slice(0, 2).map((option) => (
                    <span
                      key={option}
                      className="max-w-28 truncate rounded border border-current px-1"
                    >
                      {option}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="block h-4 rounded border border-current opacity-15" />
              )}
            </span>
          ))}
        </span>
      ) : (
        <span className="line-clamp-1 text-xs opacity-70">{hero?.body || ""}</span>
      )}
      <span className="mt-auto flex items-center gap-2">
        <span
          className="inline-block h-6 w-24 rounded-full"
          style={{ backgroundColor: template.snapshot.brand.accentColor }}
        />
        <span
          className="inline-block h-6 w-12 rounded-full opacity-20"
          style={{ backgroundColor: template.snapshot.brand.textColor }}
        />
      </span>
    </span>
  );
}
