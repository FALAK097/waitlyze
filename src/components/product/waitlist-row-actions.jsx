"use client";

import { Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { deleteWaitlist } from "@/app/actions/delete-waitlist";
import { cloneProject } from "@/app/actions/waitLists";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function WaitlistRowActions({ id, name, kind }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const displayName = name || (kind === "FORM" ? "Untitled form" : "Untitled waitlist");
  async function remove(event) {
    event.preventDefault();
    setPending(true);
    try {
      const result = await deleteWaitlist(id, confirmation);
      if (result.error) {
        toast.error(result.error);
        setPending(false);
        return;
      }
      toast.success(kind === "FORM" ? "Form deleted." : "Waitlist deleted.");
      setConfirmOpen(false);
      setConfirmation("");
      router.refresh();
    } catch {
      toast.error("Could not delete this project. Try again.");
      setPending(false);
    }
  }
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        className="max-md:min-h-11"
        disabled={pending}
        type="button"
        aria-label={"Clone " + displayName}
        onClick={async () => {
          setPending(true);
          try {
            const result = await cloneProject(id);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            toast.success("Private draft created.");
            router.push("/projects/" + result.id);
          } catch {
            toast.error("Could not clone this project.");
          } finally {
            setPending(false);
          }
        }}
      >
        Clone
      </Button>
      <Button
        disabled={pending}
        type="button"
        variant="ghost-destructive"
        size="icon-touch"
        className="max-md:size-11"
        aria-label={`Delete ${displayName}`}
        onClick={() => {
          setConfirmation("");
          setConfirmOpen(true);
        }}
      >
        <HugeiconsIcon icon={Delete02Icon} aria-hidden="true" />
      </Button>
      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!pending) {
            setConfirmOpen(open);
            setConfirmation("");
          }
        }}
      >
        <DialogContent>
          <DialogTitle>Delete {displayName}?</DialogTitle>
          <DialogDescription>
            This permanently deletes the project and all its data. This cannot be undone.
          </DialogDescription>
          <form onSubmit={remove} className="product-form">
            <div className="product-field">
              <Label htmlFor={`delete-confirm-${id}`}>
                Type &ldquo;{displayName}&rdquo; to confirm
              </Label>
              <Input
                id={`delete-confirm-${id}`}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                disabled={pending}
                autoComplete="off"
              />
            </div>
            <div className="product-actions">
              <DialogClose render={<Button variant="outline" />} disabled={pending}>
                Cancel
              </DialogClose>
              <Button
                type="submit"
                variant="destructive"
                disabled={pending || confirmation !== displayName}
              >
                {pending ? "Deleting…" : "Permanently delete"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
