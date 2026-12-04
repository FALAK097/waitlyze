"use client";
import { useEffect } from "react";

import { StatusPage } from "@/components/product/status-page";
import { captureClientException } from "@/lib/posthog/client";

export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    void captureClientException(error, "ErrorPage");
  }, [error]);
  return (
    <StatusPage
      standalone
      code="500"
      title="Unable to load this page"
      description="Try loading the page again, or return home to continue."
      retry={reset}
    />
  );
}
