import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { cn } from "@/lib/utils";

import SignupButton from "./signup-button";

import "./final-cta.css";

export default function FinalCta({ className = "", compact = false }) {
  return (
    <section
      id="final-cta"
      className={cn("wl-final-cta", compact ? "wl-final-cta-compact" : "", className)}
      aria-labelledby="wl-final-cta-title"
    >
      <div className="wl-final-cta-content">
        <p className="wl-final-cta-eyebrow">WHEN YOU’RE READY</p>
        <h2 id="wl-final-cta-title">Start with a form. Or a waiting list.</h2>
        <p>
          Collect feedback, welcome applicants or grow an audience for your next launch. Free to
          start.
        </p>
        <div className="wl-final-cta-actions">
          <SignupButton className="wl-final-cta-primary">Start for free</SignupButton>
          <a
            className="wl-final-cta-secondary"
            href="https://github.com/FALAK097/waitlyze"
            target="_blank"
            rel="noopener noreferrer"
          >
            View the source <HugeiconsIcon icon={ArrowUpRight01Icon} size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
