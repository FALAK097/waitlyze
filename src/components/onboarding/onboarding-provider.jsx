"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { toast } from "sonner";

import { completeOnboarding } from "@/app/actions/onboarding";
import { trackClientEvent } from "@/lib/posthog/client";
import { POSTHOG_EVENTS } from "@/lib/posthog/events.mjs";

const ProductTour = dynamic(
  () => import("@/components/onboarding/product-tour").then((module) => module.ProductTour),
  { ssr: false },
);

const OnboardingContext = createContext(null);

export function OnboardingProvider({ children, initialOpen, userName }) {
  const [needsCompletion, setNeedsCompletion] = useState(initialOpen);
  const [manualOpen, setManualOpen] = useState(false);

  const open = manualOpen;
  const entry = "account_menu";

  const openTour = useCallback(() => {
    setManualOpen(true);
  }, []);

  const closeTour = useCallback(
    async ({ chapterId, outcome, stepId, stepIndex }) => {
      setManualOpen(false);

      trackClientEvent(POSTHOG_EVENTS.ONBOARDING_TOUR_FINISHED, {
        entry,
        outcome,
        chapter_id: chapterId,
        step_id: stepId,
        step_number: stepIndex + 1,
      });

      if (!needsCompletion) return;

      try {
        const result = await completeOnboarding();
        if (result?.ok) {
          setNeedsCompletion(false);
        } else {
          toast.error(result?.message || "Could not save your tour progress.");
        }
      } catch {
        toast.error("Could not save your tour progress.");
      }
    },
    [needsCompletion],
  );

  const value = useMemo(() => ({ openTour }), [openTour]);

  return (
    <OnboardingContext.Provider value={value}>
      {children}
      {open && <ProductTour open={open} entry={entry} userName={userName} onClose={closeTour} />}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (!context) throw new Error("useOnboarding must be used inside OnboardingProvider");
  return context;
}
