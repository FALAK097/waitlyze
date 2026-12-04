"use client";
import { useEffect } from "react";

import { StatusPage } from "@/components/product/status-page";
import { captureClientException } from "@/lib/posthog/client";
export default function ProductError({ error, reset }) {
  useEffect(() => {
    void captureClientException(error, "ProductError");
  }, [error]);
  return (
    <StatusPage
      code="500"
      title="Unable to load this page"
      description="Try loading the page again, or return to your waitlists."
      href="/waitlists"
      linkLabel="Back to waitlists"
      retry={reset}
    />
  );
}
