"use client";

import { AppProgressBar as ProgressBar } from "next-nprogress-bar";
import { useEffect, useState } from "react";

import { AuthModalProvider } from "@/components/auth/auth-modal-provider";
import { Toaster } from "@/components/ui/sonner";
import { PostHogProvider } from "@/lib/posthog/provider";

// No endpoint: annotations stay in localStorage (copy/paste into an agent).
// Set NEXT_PUBLIC_AGENTATION_ENDPOINT and run `pnpm agentation` for MCP sync.
const agentationEndpoint = process.env.NEXT_PUBLIC_AGENTATION_ENDPOINT;

function DevAgentation() {
  const [Agentation, setAgentation] = useState(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    let cancelled = false;
    import("agentation").then(({ Agentation: AgentationComponent }) => {
      if (!cancelled) setAgentation(() => AgentationComponent);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!Agentation) return null;
  return <Agentation {...(agentationEndpoint ? { endpoint: agentationEndpoint } : {})} />;
}

export function Providers({ children }) {
  return (
    <PostHogProvider>
      <AuthModalProvider>
        <ProgressBar height="4px" color="#C6FE1E" options={{ showSpinner: false }} shallowRouting />
        <Toaster />
        {children}
        {process.env.NODE_ENV === "development" && <DevAgentation />}
      </AuthModalProvider>
    </PostHogProvider>
  );
}
