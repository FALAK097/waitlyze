import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { SelectField } from "@/components/product/snapshot-editor-fields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const labels = {
  mine: "My reviews",
  question: "Question",
  answer: "Exact answer",
  min: "Minimum",
  max: "Maximum",
  score: "Min. score",
  maxScore: "Max. score",
  tag: "Tag",
  from: "From",
  until: "Through",
};
export function ResponseViews({ reviewsEnabled, id, fields, config, onApply }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [draft, setDraft] = useState(config);
  const url = "/api/wait-lists/" + encodeURIComponent(id) + "/views";
  async function request(method, view = "") {
    const response = await fetch(url + view, {
      method,
      ...(method === "POST"
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, config: draft }),
          }
        : {}),
    });
    if (!response.ok) throw new Error("Could not update views.");
    return response.json();
  }
  const { data = [], refetch } = useQuery({
    queryKey: ["responseViews", id],
    queryFn: () => request("GET"),
    enabled: open,
    gcTime: 0,
  });
  async function save(method, view) {
    try {
      await request(method, view);
      await refetch();
      if (method === "POST") {
        onApply(draft);
        setOpen(false);
        toast.success("Private view saved.");
      }
    } catch (e) {
      toast.error(e.message);
    }
  }
  const current = fields.find((f) => f.id === draft.extra.question);
  const entries = Object.entries(config.extra).filter(([, v]) => v);
  function set(key, value) {
    setDraft({ ...draft, extra: { ...draft.extra, [key]: value } });
  }
  const input = (key, type = "number") => (
    <label className="grid min-w-0 gap-1 text-caption" key={key}>
      {labels[key]}
      <Input
        type={type}
        value={draft.extra[key] || ""}
        onChange={(e) => set(key, e.target.value)}
      />
    </label>
  );
  return (
    <div className="flex flex-wrap items-center gap-2">
      {reviewsEnabled && (
        <Button
          size="sm"
          variant={config.extra.mine ? "secondary" : "outline"}
          aria-pressed={!!config.extra.mine}
          onClick={() =>
            onApply({ ...config, extra: { ...config.extra, mine: config.extra.mine ? "" : "1" } })
          }
        >
          My reviews
        </Button>
      )}
      <Sheet
        open={open}
        onOpenChange={(v) => {
          if (v) {
            setDraft(config);
            setName("");
          }
          setOpen(v);
        }}
      >
        <SheetTrigger render={<Button variant="outline" size="sm" />}>Filters & views</SheetTrigger>
        <SheetContent className="overflow-y-auto data-[side=right]:w-full">
          <div className="grid min-w-0 gap-4 p-5">
            <SheetTitle>Filter responses</SheetTitle>
            {data.map((item) => (
              <div key={item.id} className="flex min-w-0 items-center justify-between gap-2">
                <Button
                  className="min-w-0"
                  variant="ghost"
                  onClick={() => {
                    onApply(item.config);
                    setOpen(false);
                  }}
                >
                  <span className="truncate">{item.name}</span>
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => save("DELETE", "?view=" + item.id)}
                >
                  Delete
                </Button>
              </div>
            ))}
            <SelectField
              label="Question"
              value={draft.extra.question || "all"}
              options={[{ id: "all", label: "Any question" }, ...fields]}
              onChange={(question) =>
                setDraft({
                  ...draft,
                  extra: {
                    ...draft.extra,
                    question: question === "all" ? "" : question,
                    answer: "",
                    min: "",
                    max: "",
                  },
                })
              }
            />
            {current &&
              (["select", "multiselect"].includes(current.type) && current.options?.length ? (
                <SelectField
                  label="Choice"
                  value={draft.extra.answer || ""}
                  options={[
                    { id: "", label: "Any choice" },
                    ...current.options.map((label) => ({ id: label, label })),
                  ]}
                  onChange={(v) => set("answer", v)}
                />
              ) : ["number", "nps", "rating", "scale"].includes(current.type) ? (
                <div className="grid grid-cols-2 gap-2">
                  {input("min")}
                  {input("max")}
                </div>
              ) : (
                input("answer", "text")
              ))}
            <div className="grid grid-cols-2 gap-2">
              {input("from", "date")}
              {input("until", "date")}
              {input("score")}
              {input("maxScore")}
            </div>
            {input("tag", "text")}
            <Disclosure title={<>Choose and reorder columns</>}>
              {fields.map((f) => (
                <label key={f.id} className="my-2 flex items-center gap-2 text-caption">
                  <Checkbox
                    checked={draft.columns.includes(f.id)}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        columns: checked
                          ? [...draft.columns, f.id]
                          : draft.columns.filter((id) => id !== f.id),
                      })
                    }
                  />
                  <span className="truncate">{f.label}</span>
                </label>
              ))}
              {draft.columns.map((k, i) => (
                <div className="flex items-center justify-between gap-2 py-1" key={k}>
                  <span className="truncate">{fields.find((f) => f.id === k)?.label || k}</span>
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={!i}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        columns: draft.columns.with(i, draft.columns[i - 1]).with(i - 1, k),
                      })
                    }
                  >
                    Move up
                  </Button>
                </div>
              ))}
            </Disclosure>
            <Button
              onClick={() => {
                onApply(draft);
                setOpen(false);
              }}
            >
              Apply filters
            </Button>
            <label className="grid gap-1 text-caption">
              Private view name
              <Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            </label>
            <Button variant="outline" disabled={!name.trim()} onClick={() => save("POST")}>
              {data.some((v) => v.name === name.trim()) ? "Update view" : "Save view"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
      {entries.map(([key, value]) => (
        <span
          key={key}
          className="max-w-52 truncate rounded-md bg-product-bg-inset px-2 py-1 text-caption"
        >
          {labels[key]}
          {key !== "mine" && " · "}
          {key === "question"
            ? fields.find((f) => f.id === value)?.label || "Removed"
            : key === "mine"
              ? ""
              : value}
        </span>
      ))}
      {(entries.length > 0 || config.query || config.filter !== "all") && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onApply({ ...config, query: "", filter: "all", extra: {} })}
        >
          Clear all
        </Button>
      )}
    </div>
  );
}
