"use client";

import { ArrowRight01Icon, CheckmarkCircle02Icon, Copy01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { evaluateFormLogic } from "@/lib/campaigns/form-rules.mjs";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "conversational", label: "Conversational Form" },
  { id: "multistep", label: "Multi-step Intake" },
  { id: "waitlist", label: "Waitlist + Referrals" },
  { id: "logic", label: "Logic & Lead Scoring" },
  { id: "insights", label: "Responses & Insights" },
];

const DEMO_FORM_CONFIG = {
  customFields: [
    { id: "team-size", label: "Team size", type: "select" },
    { id: "nps", label: "Recommend likelihood", type: "nps" },
    { id: "enterprise-note", label: "Enterprise SLA notes", type: "textarea" },
  ],
  logicRules: [
    {
      id: "r1",
      fieldId: "team-size",
      operator: "equals",
      value: "50+",
      action: "add_points",
      points: 40,
      targetId: "",
      tag: "",
    },
    {
      id: "r2",
      fieldId: "team-size",
      operator: "equals",
      value: "50+",
      action: "add_tag",
      tag: "enterprise",
      points: 0,
      targetId: "",
    },
    {
      id: "r3",
      fieldId: "nps",
      operator: "gte",
      value: "9",
      action: "add_tag",
      tag: "promoter",
      points: 0,
      targetId: "",
    },
    {
      id: "r4",
      fieldId: "nps",
      operator: "gte",
      value: "9",
      action: "route_ending",
      targetId: "end-vip",
      points: 0,
      tag: "",
    },
    {
      id: "r5",
      fieldId: "team-size",
      operator: "equals",
      value: "1-5",
      action: "hide_field",
      targetId: "enterprise-note",
      points: 0,
      tag: "",
    },
  ],
  endingScreens: [
    {
      id: "end-vip",
      title: "VIP Onboarding Unlocked",
      body: "You qualify for fast-track onboarding.",
      buttonLabel: "Book kickoff call",
      buttonUrl: "/pricing",
      showReferralCard: true,
    },
  ],
};

const SAMPLE_RESPONSES = [
  {
    id: "1",
    email: "maya@northstar.io",
    role: "50+ · Enterprise",
    nps: 10,
    score: 90,
    tags: ["enterprise", "promoter"],
    state: "QUALIFIED",
  },
  {
    id: "2",
    email: "alex@tinycraft.dev",
    role: "6-50 · Growth",
    nps: 8,
    score: 35,
    tags: ["growth"],
    state: "COMPLETED",
  },
  {
    id: "3",
    email: "Anonymous respondent",
    role: "1-5 · Solo",
    nps: 9,
    score: 50,
    tags: ["promoter"],
    state: "COMPLETED",
  },
];

/** Zero-DB 5-tab interactive Waitlyze product sandbox for marketing & AEO visitors. */
export default function DemoSandbox() {
  const [tab, setTab] = useState("conversational");

  // Conversational state
  const [convStep, setConvStep] = useState(0);
  const [convGoal, setConvGoal] = useState("Launch waitlist & intake");
  const [convRating, setConvRating] = useState(5);
  const [convEmail, setConvEmail] = useState("");
  const [convDone, setConvDone] = useState(false);

  // Multi-step state
  const [msStep, setMsStep] = useState(1);
  const [msName, setMsName] = useState("Acme Labs");
  const [msVolume, setMsVolume] = useState("5,000+ / mo");
  const [msDone, setMsDone] = useState(false);

  // Waitlist state
  const [wlEmail, setWlEmail] = useState("");
  const [wlJoined, setWlJoined] = useState(false);
  const [wlCopied, setWlCopied] = useState(false);

  // Live logic playground state
  const [logicTeamSize, setLogicTeamSize] = useState("50+");
  const [logicNps, setLogicNps] = useState(9);

  // Insights filter
  const [selectedRow, setSelectedRow] = useState(SAMPLE_RESPONSES[0]);

  const logicResult = useMemo(() => {
    const evalOut = evaluateFormLogic(
      DEMO_FORM_CONFIG,
      { "team-size": logicTeamSize, nps: logicNps },
      { utm_source: "demo" },
    );
    return {
      bonusPoints: evalOut.bonusPoints,
      tags: Array.from(evalOut.tags),
      hiddenFields: Array.from(evalOut.hiddenFieldIds),
      endingId: evalOut.endingId || "default",
    };
  }, [logicTeamSize, logicNps]);

  return (
    <div className="mx-auto w-full max-w-5xl rounded-2xl border border-product-border-subtle bg-product-bg-surface p-5 shadow-xs sm:p-8">
      <div
        className="flex flex-wrap gap-2 border-b border-product-border-subtle pb-4"
        role="tablist"
      >
        {TABS.map((item) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            size="sm"
            variant={tab === item.id ? "default" : "outline"}
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {tab === "conversational" && (
        <div className="mt-6 grid gap-5 rounded-xl border border-product-border-subtle bg-product-bg-page p-6">
          <div className="grid gap-1.5">
            <div className="flex justify-between text-xs text-product-text-secondary">
              <span>Conversational mode (1 question at a time)</span>
              <span>{convDone ? "100%" : `${Math.round(((convStep + 1) / 3) * 100)}%`}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-product-bg-inset">
              <div
                className="h-full w-(--bar-w) rounded-full bg-product-text-primary transition-all"
                style={{
                  "--bar-w": convDone ? "100%" : `${Math.round(((convStep + 1) / 3) * 100)}%`,
                }}
              />
            </div>
          </div>

          {convDone ? (
            <div className="grid gap-3 py-2">
              <div className="flex items-center gap-2 text-product-success-text">
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={20} aria-hidden="true" />
                <span className="text-sm font-semibold">Response saved (no DB writes in demo)</span>
              </div>
              <p className="m-0 text-sm text-product-text-secondary">
                Goal: <strong>{convGoal}</strong> · Rating: <strong>{convRating}/5</strong>
                {convEmail ? ` · Email: ${convEmail}` : " · Anonymous mode"}
              </p>
              <div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setConvDone(false);
                    setConvStep(0);
                  }}
                >
                  Restart flow
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4">
              {convStep === 0 && (
                <div className="grid gap-2">
                  <p className="m-0 text-base font-semibold">
                    1. What are you building with Waitlyze?
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {[
                      "Launch waitlist & intake",
                      "NPS & feedback survey",
                      "Lead qualification",
                    ].map((opt) => (
                      <Button
                        variant="plain"
                        size="auto"
                        key={opt}
                        type="button"
                        onClick={() => {
                          setConvGoal(opt);
                          setConvStep(1);
                        }}
                        className={cn(
                          "rounded-lg border p-3 text-left text-sm transition",
                          convGoal === opt
                            ? "border-product-text-primary bg-product-accent-solid/35 font-semibold"
                            : "border-product-border-subtle bg-white hover:border-product-text-secondary",
                        )}
                      >
                        {opt}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {convStep === 1 && (
                <div className="grid gap-2">
                  <p className="m-0 text-base font-semibold">
                    2. How important is zero per-response pricing?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Button
                        variant="plain"
                        size="auto"
                        key={star}
                        type="button"
                        onClick={() => {
                          setConvRating(star);
                          setConvStep(2);
                        }}
                        className={cn(
                          "size-11 rounded-lg border text-sm font-semibold transition",
                          convRating === star
                            ? "border-product-text-primary bg-product-accent-solid text-product-accent-label"
                            : "border-product-border-subtle bg-white",
                        )}
                      >
                        {star}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {convStep === 2 && (
                <div className="grid gap-3">
                  <p className="m-0 text-base font-semibold">
                    3. Optional work email for your receipt
                  </p>
                  <Input
                    type="email"
                    placeholder="you@company.com (optional)"
                    value={convEmail}
                    onChange={(event) => setConvEmail(event.target.value)}
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={convStep === 0}
                  onClick={() => setConvStep((s) => Math.max(0, s - 1))}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    if (convStep < 2) setConvStep((s) => s + 1);
                    else setConvDone(true);
                  }}
                >
                  {convStep === 2 ? "Submit response" : "Continue"}
                  <HugeiconsIcon icon={ArrowRight01Icon} size={15} aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "multistep" && (
        <div className="mt-6 grid gap-5 rounded-xl border border-product-border-subtle bg-product-bg-page p-6">
          <div className="flex items-center justify-between text-xs text-product-text-secondary">
            <span>Multi-step wizard (grouped by field.step)</span>
            <span>{msDone ? "Submitted" : `Step ${msStep} of 2`}</span>
          </div>
          {msDone ? (
            <div className="grid gap-3">
              <p className="m-0 font-semibold text-product-success-text">
                Submitted: {msName} ({msVolume})
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setMsDone(false);
                  setMsStep(1);
                }}
              >
                Reset multi-step demo
              </Button>
            </div>
          ) : msStep === 1 ? (
            <div className="grid gap-3">
              <label className="grid gap-1 text-sm font-medium">
                Company or project name
                <Input value={msName} onChange={(e) => setMsName(e.target.value)} />
              </label>
              <div>
                <Button type="button" onClick={() => setMsStep(2)}>
                  Next step
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-3">
              <p className="m-0 text-sm font-medium">Expected monthly responses</p>
              <div className="flex flex-wrap gap-2">
                {["< 500 / mo", "500–5,000 / mo", "5,000+ / mo"].map((vol) => (
                  <Button
                    key={vol}
                    type="button"
                    size="sm"
                    variant={msVolume === vol ? "default" : "outline"}
                    onClick={() => setMsVolume(vol)}
                  >
                    {vol}
                  </Button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setMsStep(1)}>
                  Back
                </Button>
                <Button type="button" onClick={() => setMsDone(true)}>
                  Complete application
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "waitlist" && (
        <div className="mt-6 grid gap-5 rounded-xl border border-product-border-subtle bg-product-bg-page p-6">
          {!wlJoined ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (wlEmail.trim()) setWlJoined(true);
              }}
              className="grid gap-3"
            >
              <h3 className="m-0 font-product-display text-xl font-semibold">
                Join the Nova Launch Waitlist
              </h3>
              <p className="m-0 text-sm text-product-text-secondary">
                Share your verified referral link after joining to earn +30 points per friend.
              </p>
              <div className="flex flex-wrap gap-2">
                <Input
                  type="email"
                  required
                  placeholder="builder@domain.com"
                  value={wlEmail}
                  onChange={(e) => setWlEmail(e.target.value)}
                  className="min-w-52 flex-1"
                />
                <Button type="submit">Join waitlist</Button>
              </div>
            </form>
          ) : (
            <div className="grid gap-4">
              <div className="flex flex-wrap gap-6 text-sm">
                <div>
                  <span className="block text-xs text-product-text-secondary">Queue position</span>
                  <strong className="text-xl tabular-nums">#42</strong>
                </div>
                <div>
                  <span className="block text-xs text-product-text-secondary">Points</span>
                  <strong className="text-xl tabular-nums">50</strong>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Input readOnly value="https://waitlyze.com/w/nova?r=r9x1m" />
                <Button type="button" size="sm" variant="outline" onClick={() => setWlCopied(true)}>
                  <HugeiconsIcon icon={Copy01Icon} size={14} aria-hidden="true" />
                  {wlCopied ? "Copied" : "Copy link"}
                </Button>
              </div>
              <div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setWlJoined(false);
                    setWlCopied(false);
                  }}
                >
                  Reset
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "logic" && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="grid gap-4 rounded-xl border border-product-border-subtle bg-product-bg-page p-5">
            <h3 className="m-0 font-product-display text-lg font-semibold">Interactive inputs</h3>
            <div className="grid gap-2">
              <span className="text-xs font-semibold text-product-text-secondary">
                Q1: Team size (Rule: if 50+, +40 pts &amp; #enterprise; if 1-5, hide Q3)
              </span>
              <div className="flex flex-wrap gap-2">
                {["1-5", "6-50", "50+"].map((size) => (
                  <Button
                    key={size}
                    type="button"
                    size="sm"
                    variant={logicTeamSize === size ? "default" : "outline"}
                    onClick={() => setLogicTeamSize(size)}
                  >
                    {size}
                  </Button>
                ))}
              </div>
            </div>
            <div className="grid gap-2">
              <span className="text-xs font-semibold text-product-text-secondary">
                Q2: NPS Score (Rule: if &gt;= 9, add #promoter &amp; route to VIP ending)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[4, 7, 9, 10].map((val) => (
                  <Button
                    key={val}
                    type="button"
                    size="sm"
                    variant={logicNps === val ? "default" : "outline"}
                    onClick={() => setLogicNps(val)}
                  >
                    {val}
                  </Button>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-product-border-subtle bg-white p-3 text-xs">
              <span className="font-semibold">Q3: Enterprise SLA Notes — </span>
              {logicResult.hiddenFields.includes("enterprise-note") ? (
                <span className="text-product-text-muted">Hidden dynamically by logic rule</span>
              ) : (
                <span className="text-product-success-text">Visible for larger teams</span>
              )}
            </div>
          </div>

          <div className="grid content-start gap-3 rounded-xl border border-product-border-subtle bg-white p-5 text-sm">
            <h3 className="m-0 font-product-display text-lg font-semibold">
              Real `evaluateFormLogic()` output
            </h3>
            <div className="flex justify-between rounded-lg bg-product-bg-inset px-3 py-2">
              <span>Bonus qualification score</span>
              <strong className="tabular-nums">{logicResult.bonusPoints} pts</strong>
            </div>
            <div className="flex justify-between rounded-lg bg-product-bg-inset px-3 py-2">
              <span>Target ending ID</span>
              <code>{logicResult.endingId}</code>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-product-text-secondary">Applied tags:</span>
              {logicResult.tags.length > 0 ? (
                logicResult.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    #{tag}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-product-text-secondary">None triggered</span>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "insights" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="grid gap-3 rounded-xl border border-product-border-subtle bg-white p-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-sm font-semibold">Sample responses (click row)</h3>
              <Badge variant="secondary">NPS: +67 · 100% completed</Badge>
            </div>
            <div className="grid gap-2">
              {SAMPLE_RESPONSES.map((row) => (
                <Button
                  variant="plain"
                  size="auto"
                  key={row.id}
                  type="button"
                  onClick={() => setSelectedRow(row)}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-xs transition",
                    selectedRow.id === row.id
                      ? "border-product-text-primary bg-product-bg-inset"
                      : "border-product-border-subtle bg-white",
                  )}
                >
                  <div>
                    <p className="m-0 font-semibold text-product-text-primary">{row.email}</p>
                    <p className="m-0 text-product-text-secondary">{row.role}</p>
                  </div>
                  <Badge variant="outline">{row.state}</Badge>
                </Button>
              ))}
            </div>
          </div>

          <div className="grid content-start gap-3 rounded-xl border border-product-border-subtle bg-product-bg-page p-4 lg:col-span-5">
            <h3 className="m-0 text-sm font-semibold">Profile Drawer Preview</h3>
            <p className="m-0 text-xs text-product-text-secondary">{selectedRow.email}</p>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary">Score: {selectedRow.score} pts</Badge>
              {selectedRow.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  #{tag}
                </Badge>
              ))}
            </div>
            <div className="grid gap-2 rounded-lg bg-white p-3 text-xs">
              <div>
                <span className="text-product-text-secondary">Team tier: </span>
                <strong>{selectedRow.role}</strong>
              </div>
              <div>
                <span className="text-product-text-secondary">NPS rating: </span>
                <strong>{selectedRow.nps} / 10</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-product-border-subtle pt-4 text-sm">
        <span className="text-product-text-secondary">
          Ready to ship your own waitlist or form? Start free with 1 waitlist + 3 forms.
        </span>
        <Link
          href="/pricing"
          className="font-medium text-product-text-primary underline underline-offset-4"
        >
          See Free & Pro pricing
        </Link>
      </div>
    </div>
  );
}
