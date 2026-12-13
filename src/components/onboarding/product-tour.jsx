"use client";
import {
  UserGroupIcon,
  Task01Icon,
  FileImportIcon,
  ArrowRight01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
const paths = [
  ["WAITLIST", "Create a waitlist", "Collect signups and track referrals.", UserGroupIcon],
  ["FORM", "Create a form", "Start blank or use a template.", Task01Icon],
  ["FORM&import=1", "Import a form", "Bring questions from another app or file.", FileImportIcon],
];
export function ProjectChoices({ onChoose }) {
  return (
    <div className="mx-auto grid w-full max-w-md gap-2 text-left">
      {paths.map(([query, title, description, icon]) => (
        <Button
          key={query}
          variant="product-outline"
          size="project-choice"
          nativeButton={false}
          render={<Link href={"/waitlists/new?kind=" + query} />}
          onClick={() => onChoose?.(title)}
        >
          <HugeiconsIcon icon={icon} aria-hidden="true" className="size-5" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{title}</span>
            <span className="block text-caption font-normal text-product-text-secondary">
              {description}
            </span>
          </span>
          <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
        </Button>
      ))}
    </div>
  );
}
export function ProductTour({ open, onClose }) {
  function finish(stepId) {
    onClose({
      chapterId: "projects",
      stepId: stepId || "start",
      stepIndex: 0,
      outcome: stepId ? "completed" : "skipped",
    });
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) finish();
      }}
    >
      <DialogContent>
        <DialogTitle>Getting started</DialogTitle>
        <DialogDescription>
          Choose a project, preview your draft and publish when you’re ready.
        </DialogDescription>
        <ProjectChoices onChoose={finish} />
      </DialogContent>
    </Dialog>
  );
}
