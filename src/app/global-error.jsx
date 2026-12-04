"use client";
import { useEffect } from "react";

import { StatusPage } from "@/components/product/status-page";
import { captureClientException } from "@/lib/posthog/client";

import "./globals.css";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    void captureClientException(error, "GlobalError");
  }, [error]);
  return (
    <html lang="en">
      <body>
        <StatusPage
          standalone
          code="500"
          title="Unable to load Waitlyze"
          description="Try loading the app again, or return home to continue."
          retry={reset}
        />
      </body>
    </html>
  );
}
