import { useCallback, useEffect, useRef } from "react";
export function useFormVisit({ waitListId, revision, session, enabled, step }) {
  const last = useRef(null);
  const queue = useRef(Promise.resolve());
  const reach = useCallback(() => {
    if (!enabled || !revision || !step || last.current === step) return;
    last.current = step;
    const body = JSON.stringify({ waitListId, revision, visitId: session().visitId, step });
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
  }, [enabled, revision, step, waitListId, session]);
  useEffect(() => {
    if (last.current) reach();
  }, [reach]);
  reach.reset = () => {
    last.current = null;
  };
  return reach;
}
