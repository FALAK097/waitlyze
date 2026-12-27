import { useCallback, useEffect, useRef } from "react";

export function useFormVisit({ waitListId, revision, session, enabled, step }) {
  const seenRef = useRef(new Set());
  const lastRef = useRef(null);
  const lastFieldRef = useRef(null);
  const prevStepRef = useRef(step);
  const queue = useRef(Promise.resolve());
  const reach = useCallback(
    (target) => {
      const isExplicit = typeof target === "string" && target.length > 0;
      const nextStep = isExplicit ? target : step;
      if (!enabled || !revision || !nextStep) return;
      if (!isExplicit && (seenRef.current.has(nextStep) || lastFieldRef.current)) return;
      if (isExplicit) {
        if (lastRef.current === nextStep) return;
        lastFieldRef.current = nextStep;
      }
      seenRef.current.add(nextStep);
      lastRef.current = nextStep;
      const body = JSON.stringify({
        waitListId,
        revision,
        visitId: session().visitId,
        step: nextStep,
      });
      queue.current = queue.current
        .then(() =>
          fetch("/api/v1/forms/visit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            keepalive: true,
          }),
        )
        .catch(() => {});
    },
    [enabled, revision, step, waitListId, session],
  );
  useEffect(() => {
    if (prevStepRef.current === step) return;
    prevStepRef.current = step;
    if (lastRef.current && step) {
      lastFieldRef.current = null;
      reach(step);
    }
  }, [reach, step]);
  reach.reset = () => {
    seenRef.current.clear();
    lastRef.current = null;
    lastFieldRef.current = null;
    prevStepRef.current = step;
  };
  return reach;
}
