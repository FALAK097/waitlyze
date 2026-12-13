"use client";
import {
  UserGroupIcon,
  Task01Icon,
  FileImportIcon,
  ArrowRight01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useState } from "react";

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
  const [step, setStep] = useState(0);
  const steps = [
    [
      "Welcome to Waitlyze",
      "Create a waitlist for a launch, or a form for questions and feedback. Both live in Projects.",
    ],
    [
      "Make your draft yours",
      "Choose a template, edit questions and branding in Builder, and preview it as a visitor. Multi-step forms group questions into steps.",
    ],
    [
      "Publish, share and learn",
      "Use Share in Builder to publish a hosted link or embed. Responses and Insights show what people send and where they stop.",
    ],
  ];
  function finish(outcome = "completed") {
    onClose({ chapterId: "projects", stepId: "tour-" + step, stepIndex: step, outcome });
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) finish("skipped");
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogTitle>{steps[step][0]}</DialogTitle>
        <DialogDescription className="min-h-24 text-sm leading-relaxed">
          {steps[step][1]}
        </DialogDescription>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-product-text-secondary">
            {step + 1} of {steps.length}
          </span>
          <div className="flex gap-2">
            <Button
              variant="product-ghost"
              onClick={() => (step ? setStep(step - 1) : finish("skipped"))}
            >
              {step ? "Back" : "Skip tour"}
            </Button>
            <Button onClick={() => (step < steps.length - 1 ? setStep(step + 1) : finish())}>
              {step < steps.length - 1 ? "Next" : "Explore projects"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
