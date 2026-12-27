import { useCallback, useEffect, useRef } from "react";

export function useFormVisit({ waitListId, revision, session, enabled, step }) {
  const seenRef = useRef(new Set());
  const lastRef = useRef(null);
  const queue = useRef(Promise.resolve());
  const reach = useCallback(
    (target) => {
      const nextStep = typeof target === "string" && target ? target : step;
      if (!enabled || !revision || !nextStep) return;
      if (seenRef.current.has(nextStep) && lastRef.current === nextStep) return;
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
    if (lastRef.current && step) reach(step);
  }, [reach, step]);
  reach.reset = () => {
    seenRef.current.clear();
    lastRef.current = null;
  };
  return reach;
}
