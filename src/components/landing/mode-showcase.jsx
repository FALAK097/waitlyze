"use client";

import { ArrowRight01Icon, CheckmarkCircle02Icon, Copy01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const ROLES = [
  { id: "founder", label: "Founder / Executive", points: 40 },
  { id: "product", label: "Product / Engineering", points: 25 },
  { id: "growth", label: "Marketing / Growth", points: 20 },
];

/**
 * Interactive landing switcher demonstrating Waitlyze's two core modes
 * (Conversational Form and Viral Waitlist) without network round-trips.
 */
export default function ModeShowcase() {
  const [mode, setMode] = useState("form");
  const [role, setRole] = useState(ROLES[0]);
  const [nps, setNps] = useState(9);
  const [formSubmitted, setFormSubmitted] = useState(false);

  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistJoined, setWaitlistJoined] = useState(false);
  const [copied, setCopied] = useState(false);

  const computedScore = role.points + (nps >= 9 ? 50 : nps >= 7 ? 20 : 0);
  const routedEnding =
    nps >= 9
      ? "VIP Fast-Track Ending -> Priority onboarding + #qualified tag"
      : "Standard Confirmation -> Thank you + survey summary receipt";

  function handleJoinWaitlist(event) {
    event.preventDefault();
    if (!waitlistEmail.trim()) return;
    setWaitlistJoined(true);
  }

  return (
    <section className="wl-section pt-4" aria-labelledby="mode-showcase-title">
      <div className="mx-auto w-full max-w-5xl rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-product-border-subtle pb-5">
          <div>
            <p className="m-0 text-xs font-semibold tracking-widest text-product-text-secondary uppercase">
              LIVE INTERACTIVE PREVIEW
            </p>
            <h2
              id="mode-showcase-title"
              className="mt-1 mb-0 font-product-display text-2xl font-semibold tracking-tight"
            >
              Switch modes in one workspace.
            </h2>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Product mode">
            <Button
              type="button"
              size="sm"
              variant={mode === "form" ? "default" : "outline"}
              aria-pressed={mode === "form"}
              onClick={() => setMode("form")}
            >
              Conversational Form
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "waitlist" ? "default" : "outline"}
              aria-pressed={mode === "waitlist"}
              onClick={() => setMode("waitlist")}
            >
              Waitlist + Referrals
            </Button>
          </div>
        </div>

        {mode === "form" ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="grid gap-5 rounded-xl border border-product-border-subtle bg-product-bg-page p-5 lg:col-span-7">
              {!formSubmitted ? (
                <>
                  <div className="flex items-center justify-between text-xs text-product-text-secondary">
                    <span>Beta Application & NPS (/f/acme-beta)</span>
                    <span>2 questions · Logic enabled</span>
                  </div>
                  <div className="grid gap-2">
                    <p className="m-0 text-sm font-semibold text-product-text-primary">
                      1. Which team are you on?
                    </p>
                    <div className="grid gap-2">
                      {ROLES.map((item) => {
                        const selected = role.id === item.id;
                        return (
                          <Button
                            variant="plain"
                            size="auto"
                            key={item.id}
                            type="button"
                            onClick={() => setRole(item)}
                            className={cn(
                              "flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition",
                              selected
                                ? "border-product-text-primary bg-product-accent-solid/35 font-semibold text-product-text-primary"
                                : "border-product-border-subtle bg-white text-product-text-secondary hover:border-product-text-secondary",
                            )}
                          >
                            <span>{item.label}</span>
                            <span className="text-xs text-product-text-secondary">
                              +{item.points} pts
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <p className="m-0 text-sm font-semibold text-product-text-primary">
                      2. How likely are you to recommend this workflow? (0–10)
                    </p>
                    <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">
                      {Array.from({ length: 11 }, (_, score) => (
                        <Button
                          variant="plain"
                          size="auto"
                          key={score}
                          type="button"
                          onClick={() => setNps(score)}
                          className={cn(
                            "h-9 rounded-md border text-xs font-semibold transition",
                            nps === score
                              ? "border-product-text-primary bg-product-accent-solid text-product-accent-label"
                              : "border-product-border-subtle bg-white text-product-text-secondary hover:border-product-text-secondary",
                          )}
                        >
                          {score}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <Button type="button" onClick={() => setFormSubmitted(true)}>
                      Preview branching ending
                      <HugeiconsIcon icon={ArrowRight01Icon} size={15} aria-hidden="true" />
                    </Button>
                    <span className="text-xs text-product-text-secondary">
                      Unlimited collection on Free
                    </span>
                  </div>
                </>
              ) : (
                <div className="grid gap-3 py-4 text-left">
                  <div className="flex items-center gap-2 text-product-success-text">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={20} aria-hidden="true" />
                    <span className="text-sm font-semibold">Ending triggered by logic rule</span>
                  </div>
                  <h3 className="m-0 font-product-display text-xl font-semibold">
                    {nps >= 9 ? "Fast-track invited!" : "Thanks for the feedback!"}
                  </h3>
                  <p className="m-0 text-sm text-product-text-secondary">
                    Waitlyze scored this submission at <strong>{computedScore} pts</strong>, applied
                    tag <code>{nps >= 9 ? "#promoter" : "#feedback"}</code>, and routed to your
                    custom ending card.
                  </p>
                  <div className="pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setFormSubmitted(false)}
                    >
                      Try different answers
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid content-between gap-4 rounded-xl border border-product-border-subtle bg-white p-5 lg:col-span-5">
              <div className="grid gap-3">
                <p className="m-0 text-xs font-semibold tracking-wider text-product-text-secondary uppercase">
                  Live rule evaluation
                </p>
                <div className="grid gap-2 text-sm">
                  <div className="flex items-center justify-between rounded-lg bg-product-bg-inset px-3 py-2">
                    <span className="text-product-text-secondary">Lead qualification score</span>
                    <strong className="tabular-nums">{computedScore} pts</strong>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-product-bg-inset px-3 py-2">
                    <span className="text-product-text-secondary">Auto-applied tags</span>
                    <div className="flex gap-1.5">
                      <Badge variant="outline">#{role.id}</Badge>
                      <Badge variant="outline">{nps >= 9 ? "#vip" : "#standard"}</Badge>
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border border-product-border-subtle px-3 py-2.5 text-xs text-product-text-secondary">
                  <strong className="block text-product-text-primary">Ending route</strong>
                  {routedEnding}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-product-border-subtle pt-4">
                <Link
                  href="/form-builder"
                  className="text-sm font-medium text-product-text-primary underline underline-offset-4"
                >
                  Explore Form Builder
                </Link>
                <Link
                  href="/demo"
                  className="text-sm font-medium text-product-text-primary underline underline-offset-4"
                >
                  Open full 5-tab demo
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="grid gap-4 rounded-xl border border-product-border-subtle bg-product-bg-page p-5 lg:col-span-7">
              {!waitlistJoined ? (
                <form onSubmit={handleJoinWaitlist} className="grid gap-4">
                  <div className="flex items-center justify-between text-xs text-product-text-secondary">
                    <span>Hosted Launch Page (/w/acme-launch)</span>
                    <span>Double opt-in + referral ledger</span>
                  </div>
                  <h3 className="m-0 font-product-display text-xl font-semibold">
                    Get early access to Nova AI
                  </h3>
                  <p className="m-0 text-sm text-product-text-secondary">
                    Join 1,420 builders waiting. Share your referral link to move ahead in line.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      type="email"
                      required
                      placeholder="founder@company.com"
                      value={waitlistEmail}
                      onChange={(event) => setWaitlistEmail(event.target.value)}
                      className="min-w-48 flex-1"
                    />
                    <Button type="submit">Join waitlist</Button>
                  </div>
                </form>
              ) : (
                <div className="grid gap-3 py-2 text-left">
                  <div className="flex items-center gap-2 text-product-success-text">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={20} aria-hidden="true" />
                    <span className="text-sm font-semibold">Confirmed queue entry</span>
                  </div>
                  <div className="flex flex-wrap gap-4 rounded-lg border border-product-border-subtle bg-white p-3.5 text-sm">
                    <div>
                      <span className="block text-xs text-product-text-secondary">Position</span>
                      <strong className="text-lg tabular-nums">#128</strong>
                    </div>
                    <div>
                      <span className="block text-xs text-product-text-secondary">Points</span>
                      <strong className="text-lg tabular-nums">50</strong>
                    </div>
                    <div>
                      <span className="block text-xs text-product-text-secondary">Next reward</span>
                      <strong>3 referrals -&gt; 3 mo Pro</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input readOnly value="https://waitlyze.com/w/acme-launch?r=fg7k2" />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCopied(true)}
                    >
                      <HugeiconsIcon icon={Copy01Icon} size={14} aria-hidden="true" />
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                  <div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setWaitlistJoined(false);
                        setCopied(false);
                      }}
                    >
                      Reset preview
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid content-between gap-4 rounded-xl border border-product-border-subtle bg-white p-5 lg:col-span-5">
              <div className="grid gap-3 text-sm text-product-text-secondary">
                <p className="m-0 text-xs font-semibold tracking-wider text-product-text-secondary uppercase">
                  Built-in growth safeguards
                </p>
                <p className="m-0">
                  Only verified referrals earn points and queue jumps. Velocity checks, Cloudflare
                  Turnstile, and a fraud review queue prevent self-referral gaming.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-product-border-subtle pt-4">
                <Link
                  href="/waitlist-software"
                  className="text-sm font-medium text-product-text-primary underline underline-offset-4"
                >
                  Explore Waitlist Software
                </Link>
                <Link
                  href="/demo"
                  className="text-sm font-medium text-product-text-primary underline underline-offset-4"
                >
                  Open full 5-tab demo
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
