"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname();
  const [needsCompletion, setNeedsCompletion] = useState(initialOpen);
  const [dismissedFirstRun, setDismissedFirstRun] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);

  // Defer the automatic first-run tour on /projects/new so it never stacks on
  // top of the auto-opened New Project dialog (e.g. template or blueprint signup).
  const isDeferredRoute = pathname === "/projects/new";
  const autoOpen = needsCompletion && !dismissedFirstRun && !isDeferredRoute;
  const open = manualOpen || autoOpen;
  const entry = manualOpen ? "account_menu" : "first_run";

  const openTour = useCallback(() => {
    setManualOpen(true);
  }, []);

  const closeTour = useCallback(
    async ({ chapterId, outcome, stepId, stepIndex }) => {
      setManualOpen(false);
      setDismissedFirstRun(true);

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
    [entry, needsCompletion],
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
