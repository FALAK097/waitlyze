"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { deleteWaitlist } from "@/app/actions/delete-waitlist";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DeleteWaitlist({ id, name, isForm }) {
  const noun = isForm ? "form" : "waitlist";
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  function changeOpen(next) {
    if (pending) return;
    setOpen(next);
    if (!next) {
      setConfirmation("");
      setError("");
    }
  }
  async function remove(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const result = await deleteWaitlist(id, confirmation.trim());
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
        setPending(false);
        return;
      }
      toast.success(isForm ? "Form deleted." : "Waitlist deleted.");
      setOpen(false);
      router.replace("/waitlists");
      router.refresh();
    } catch {
      setError(`Could not delete this ${noun}. Try again.`);
      toast.error(`Could not delete this ${noun}. Try again.`);
      setPending(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="grid min-w-0 gap-1">
        <p className="m-0">
          <strong className="text-base">Export your data first.</strong>
        </p>
        <p className="m-0 text-product-text-secondary">
          This decision is permanent and can&rsquo;t be undone.
        </p>
      </div>
      <Button type="button" variant="outline-destructive" onClick={() => changeOpen(true)}>
        Delete {noun}
      </Button>
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogContent>
          <DialogTitle>Delete {name}?</DialogTitle>
          <DialogDescription>
            This permanently deletes the {noun} and all its data. This cannot be undone.
          </DialogDescription>
          <form onSubmit={remove} className="product-form">
            <div className="product-field">
              <Label htmlFor="delete-confirmation">Type &ldquo;{name}&rdquo; to confirm</Label>
              <Input
                id="delete-confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                disabled={pending}
                autoComplete="off"
                aria-invalid={!!error}
              />
            </div>
            <div className="product-actions">
              <DialogClose render={<Button variant="outline" />} disabled={pending}>
                Cancel
              </DialogClose>
              <Button
                type="submit"
                variant="destructive"
                disabled={pending || confirmation.trim() !== name}
              >
                {pending ? "Deleting…" : `Delete ${noun}`}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
