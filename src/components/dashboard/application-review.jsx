import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Disclosure } from "@/components/ui/disclosure";
import { Textarea } from "@/components/ui/textarea";
import { reviewStates } from "@/lib/forms/review-states.mjs";

function ReviewEditor({ data, save, busy }) {
  const { review, reviewers } = data;
  const [state, setState] = useState(review.state);
  const [assigneeId, setAssignee] = useState(review.assigneeId);
  const [notes, setNotes] = useState(review.notes);
  const person = (id) => reviewers.find((u) => u.id === id)?.name || "Former reviewer";
  const control =
    "w-full rounded-md border border-product-border-subtle bg-product-bg-surface p-2 text-sm";
  return (
    <section
      className="grid gap-3 text-caption"
      aria-label="Application review"
      data-ph-no-capture=""
    >
      <h3 className="text-sm font-semibold">Application review</h3>
      <div className="grid gap-2 sm:grid-cols-2">
        <label>
          Reviewer
          <ChoiceSelect
            aria-label="Reviewer"
            className={control}
            value={assigneeId || ""}
            onValueChange={(id) => setAssignee(id || null)}
            options={[
              { value: "", label: "Unassigned" },
              ...reviewers.map((u) => ({ value: u.id, label: u.name })),
            ]}
          />
        </label>
        <label>
          Decision
          <ChoiceSelect
            aria-label="Decision"
            className={control}
            value={state}
            onValueChange={setState}
            options={reviewStates.map((label) => ({ value: label, label }))}
          />
        </label>
      </div>
      <label>
        Private notes
        <Textarea
          className={control}
          rows={3}
          maxLength={2000}
          value={notes}
          placeholder="Visible to owners and admins"
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      {state === "Approved" && review.state !== state && (
        <p>Approval disables the respondent’s edit link.</p>
      )}
      <Button
        size="sm"
        disabled={
          busy ||
          (state === review.state && assigneeId === review.assigneeId && notes === review.notes)
        }
        onClick={() =>
          save({
            action: "review",
            state,
            assigneeId,
            notes,
            version: review.version,
            editRevision: data.editRevision,
          })
        }
      >
        Save review
      </Button>
      {review.history.length > 0 && (
        <Disclosure title={<>Review history</>}>
          {review.history.toReversed().map((entry, i) => (
            <p key={i} className="my-2 wrap-anywhere">
              {new Date(entry.at).toLocaleString()} · {person(entry.by)} · {entry.state} ·{" "}
              {entry.assigneeId ? person(entry.assigneeId) : "Unassigned"}
              {entry.notesChanged ? " · Notes edited" : ""}
            </p>
          ))}
        </Disclosure>
      )}
    </section>
  );
}

export function ApplicationReview({ id, response, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url =
    "/api/wait-lists/" +
    encodeURIComponent(id) +
    "/reviews?response=" +
    encodeURIComponent(response);
  const { data, refetch, isError } = useQuery({
    queryKey: ["application", id, response],
    queryFn: async ({ signal }) => {
      const r = await fetch(url, { signal });
      if (!r.ok) throw Error();
      return r.json();
    },
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  async function save(body) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        setError((await r.json()).message || "Couldn’t save changes.");
        return;
      }
      await refetch();
      onSaved();
      toast.success(body.action === "cancel" ? "Reservation canceled." : "Review saved.");
    } catch {
      setError("Couldn’t save changes. Try again.");
    } finally {
      setBusy(false);
    }
  }
  if (isError || error)
    return (
      <div role="alert">
        {error || "Couldn’t load review."}
        <Button
          variant="ghost"
          onClick={() => {
            setError("");
            void refetch();
          }}
        >
          Reload
        </Button>
      </div>
    );
  if (!data || (!data.review && !data.canCancel && !data.canceled)) return null;
  return (
    <div className="grid gap-3 border-t border-product-border-subtle py-4">
      {data.review && (
        <ReviewEditor key={data.review.version} data={data} save={save} busy={busy} />
      )}
      {data.canceled ? (
        <p className="text-caption">Reservation canceled</p>
      ) : (
        data.canCancel && (
          <ConfirmAction
            size="sm"
            variant="outline"
            disabled={busy}
            title="Cancel this reservation?"
            description="This releases the places and disables the edit link. The response stays in your inbox."
            confirmLabel="Cancel reservation"
            onConfirm={() => save({ action: "cancel" })}
          >
            Cancel reservation
          </ConfirmAction>
        )
      )}
    </div>
  );
}
