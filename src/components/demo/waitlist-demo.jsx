"use client";

import { Tabs } from "@base-ui/react/tabs";
import Link from "next/link";
import { useRef, useState } from "react";

import { CodeBlock } from "@/components/shared/code-block";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const snippet = `<div class="waitlyze-widget" data-key-id="YOUR_WAITLIST_ID"></div>
<script src="https://waitlyze.com/js/embed.js" defer></script>`;
const action =
  "w-full rounded-xl bg-product-accent-solid px-5 py-3 font-semibold text-product-accent-label hover:bg-product-accent-hover disabled:opacity-60";
const sample = { waitlistId: "YOUR_WAITLIST_ID", email: "alex@example.com" };

function Inspector() {
  const [operation, setOperation] = useState("signup");
  const examples = {
    signup: [
      "POST /api/waitlist",
      sample,
      {
        success: true,
        data: { email: sample.email, verified: false, position: 12, referral_count: 0 },
      },
    ],
    points: [
      "POST /api/waitlist/points",
      { ...sample, event: "survey", points: 10, idempotencyKey: "survey-123" },
      { success: true, data: { awarded: true, event: "survey", points: 10, balance: 60 } },
    ],
    mcp: [
      "POST /mcp",
      {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "waitlyze_list_waitlists", arguments: { limit: 1 } },
      },
      { waitlists: [{ name: "Orbit", totalSignups: 12 }] },
    ],
  };
  const [endpoint, request, response] = examples[operation];
  return (
    <div className="min-w-0">
      <label className="font-semibold">
        Example operation
        <ChoiceSelect
          aria-label="Example operation"
          className="mt-2 h-11 w-full"
          value={operation}
          onValueChange={setOperation}
          options={[
            { value: "signup", label: "Create a signup" },
            { value: "points", label: "Reward a verified signup" },
            { value: "mcp", label: "List waitlists with MCP" },
          ]}
        />
      </label>
      <p className="mt-4 text-sm">
        Independent examples with shortened results. Real calls require server credentials.{" "}
        <Link
          href={operation === "mcp" ? "/docs/api/mcp" : "/docs/api/reference"}
          className="underline"
        >
          Read the docs
        </Link>
      </p>
      <CodeBlock
        className="mt-3"
        label={endpoint}
        language="json"
        code={JSON.stringify(request, null, 2)}
      />
      <h3 className="mt-4 font-semibold">Example result</h3>
      <CodeBlock
        className="mt-3"
        label="Example response"
        language="json"
        code={JSON.stringify(response, null, 2)}
      />
    </div>
  );
}

function EmbedCode() {
  return (
    <div className="mb-6 min-w-0">
      <p>
        Replace YOUR_WAITLIST_ID with your public project ID from{" "}
        <Link className="underline" href="/docs/embed">
          Share
        </Link>
        . Try the local preview below.
      </p>
      <CodeBlock className="mt-3" label="HTML embed" language="html" code={snippet} />
    </div>
  );
}

function Queue({ position, verified }) {
  const people = [
    "Mira",
    "Jon",
    "Ravi",
    "Jules",
    "Emi",
    "Hugo",
    "Sam",
    "Alba",
    "Ari",
    "Kai",
    "Zoe",
  ];
  people.splice(position - 1, 0, "You");
  const start = Math.max(0, Math.min(people.length - 4, position - 2));
  return (
    <aside
      className="relative isolate flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl bg-product-text-primary p-5 text-product-bg-surface sm:p-8"
      aria-label="Illustrative queue"
    >
      <svg
        className="pointer-events-none absolute -top-24 -right-32 -z-10 h-96 w-96 opacity-35"
        viewBox="0 0 400 400"
        aria-hidden="true"
      >
        {Array.from({ length: 18 }, (_, i) => (
          <ellipse
            key={i}
            cx="205"
            cy="200"
            rx={76 + i * 6}
            ry="172"
            transform={`rotate(${i * 5} 205 200)`}
            stroke="var(--product-accent-solid)"
            strokeWidth="0.8"
            fill="none"
          />
        ))}
      </svg>
      <div>
        <div className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <svg
            width="26"
            height="26"
            viewBox="0 0 26 26"
            aria-hidden="true"
            fill="none"
            stroke="var(--product-accent-solid)"
            strokeWidth="2"
          >
            <circle cx="13" cy="13" r="9" />
            <ellipse cx="13" cy="13" rx="13" ry="4" transform="rotate(-40 13 13)" />
          </svg>{" "}
          Orbit
        </div>
        <p className="mt-6 text-sm text-product-bg-surface/80">
          {verified ? "Your position" : "Starting position"}
        </p>
        <p className="mt-1 flex items-baseline gap-2">
          <strong className="text-5xl font-medium tracking-tight tabular-nums sm:text-6xl">
            #{position}
          </strong>{" "}
          <span className="text-product-bg-surface/80">of 12</span>
        </p>
      </div>
      <ol className="mt-5 grid gap-1 text-sm" aria-label="Nearby positions">
        {people.slice(start, start + 4).map((name, i) => (
          <li
            key={name}
            className={
              name === "You"
                ? "flex items-center gap-3 rounded-lg bg-product-accent-solid px-3 py-2 font-semibold text-product-text-primary"
                : "flex items-center gap-3 rounded-lg bg-product-bg-surface/10 px-3 py-2"
            }
          >
            <span className="w-7 tabular-nums">#{start + i + 1}</span>
            {name}
            {name === "You" && (
              <span className="ml-auto text-xs">{verified ? "Verified" : "Preview"}</span>
            )}
          </li>
        ))}
      </ol>
    </aside>
  );
}

export default function WaitlistDemo({ initialPoints, referralPoints }) {
  const [mode, setMode] = useState("Signup");
  const panel = useRef(null);
  function focusPanel() {
    requestAnimationFrame(() =>
      panel.current?.querySelector('[role="tabpanel"]:not([hidden])')?.focus(),
    );
  }
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState("start");
  const [referrals, setReferrals] = useState(0);
  const verified = stage === "verified";
  const positions = [12, 7, 3, 1];
  const points = initialPoints + referrals * referralPoints;
  function reset() {
    setAttempt((n) => n + 1);
    setReferrals(0);
    setStage("start");
    setMode("Signup");
    focusPanel();
  }
  const signup = (
    <div className="min-w-0 self-center sm:px-4">
      <h2 className="text-2xl font-semibold tracking-tight">
        {stage === "start"
          ? "Join the Orbit beta"
          : verified
            ? "You’re on the list"
            : "Confirm your place"}
      </h2>
      {stage === "start" ? (
        <form
          key={attempt}
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            setStage("pending");
            focusPanel();
          }}
          className="mt-4 grid gap-3"
        >
          {["Name", "Email", "Phone (optional)"].map((label, i) => (
            <label key={label} className="text-sm font-medium">
              {label}
              <Input
                className="mt-1 h-11 border-product-border-control px-3"
                type={["text", "email", "tel"][i]}
                required={i !== 2}
                defaultValue={["Alex", "alex@example.com", ""][i]}
                maxLength={100}
              />
            </label>
          ))}
          <Button variant="product-accent" className={action} type="submit">
            Join sample waitlist
          </Button>
        </form>
      ) : stage === "pending" ? (
        <div role="status">
          <p className="my-4">
            In a real launch, you’d receive a verification link. Use the button below to try that
            step here.
          </p>
          <Button
            variant="product-accent"
            className={action}
            onClick={() => {
              setStage("verified");
              setMode("Referrals");
              focusPanel();
            }}
          >
            Confirm sample email
          </Button>
        </div>
      ) : (
        <p className="mt-3">
          Email confirmed.{" "}
          <Button
            variant="plain"
            size="auto"
            onClick={() => setMode("Referrals")}
            className="underline"
          >
            View position
          </Button>
        </p>
      )}
    </div>
  );
  return (
    <Tabs.Root
      ref={panel}
      className="mt-6 min-w-0 rounded-3xl border border-product-border-subtle bg-product-bg-surface p-4 shadow-[0_12px_40px_-28px_#002b23] sm:p-6"
      value={mode}
      onValueChange={setMode}
    >
      <Tabs.List
        aria-label="Demo modes"
        className="grid grid-cols-4 gap-1 border-b border-product-border-subtle pb-3"
      >
        {["Signup", "Embed", "Referrals", "API & MCP"].map((item) => (
          <Tabs.Tab
            key={item}
            value={item}
            className="min-h-11 cursor-pointer rounded-lg text-xs font-semibold transition-colors hover:bg-product-bg-inset focus-visible:outline-2 focus-visible:outline-product-focus data-active:bg-product-text-primary data-active:text-product-bg-surface sm:text-sm"
          >
            {item}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      <Tabs.Panel value="Signup" className="mt-5 grid items-stretch gap-6 md:grid-cols-2">
        <div className="order-last md:order-first md:grid">
          <Queue position={positions[referrals]} verified={verified} />
        </div>
        {signup}
      </Tabs.Panel>
      <Tabs.Panel value="Embed" className="mt-6 grid gap-6 md:grid-cols-2">
        <EmbedCode />
        {signup}
      </Tabs.Panel>
      <Tabs.Panel value="Referrals" className="mt-6">
        {!verified ? (
          <>
            <p className="mb-4">Confirm a sample signup to start earning referral credit.</p>
            {signup}
          </>
        ) : (
          <div className="grid items-stretch gap-6 md:grid-cols-2">
            <Queue position={positions[referrals]} verified />
            <div className="self-center sm:px-4">
              <div aria-live="polite">
                <h2 className="text-2xl font-semibold tracking-tight">
                  {referrals === 3
                    ? "Beta milestone reached"
                    : referrals
                      ? `You moved up ${positions[referrals - 1] - positions[referrals]} places`
                      : "Your email is verified"}
                </h2>
                <p className="mt-2 text-product-text-secondary">
                  Position #{positions[referrals]} · {points} points
                </p>
                <div className="mt-6 flex gap-2" aria-hidden="true">
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={
                        step <= referrals
                          ? "h-2 flex-1 rounded-full bg-product-success-text"
                          : "h-2 flex-1 rounded-full bg-product-border-subtle"
                      }
                    />
                  ))}
                </div>
                <p className="mt-2 text-sm font-semibold">{referrals} of 3 verified referrals</p>
              </div>
              <p className="my-5 text-sm text-product-text-secondary">
                Each verified friend adds {referralPoints} points. The positions here are examples.
                Real rank depends on everyone’s referrals and signup order.
              </p>
              {referrals === 3 ? (
                <Link href="/templates" className={cn(action, "block text-center")}>
                  Choose a waitlist template →
                </Link>
              ) : (
                <Button
                  variant="plain"
                  size="auto"
                  className={action}
                  onClick={() => setReferrals((n) => Math.min(3, n + 1))}
                >
                  Simulate verified referral (+{referralPoints} pts)
                </Button>
              )}
            </div>
          </div>
        )}
      </Tabs.Panel>
      <Tabs.Panel value="API & MCP" className="mt-6">
        <Inspector />
      </Tabs.Panel>
      <div className="mt-4 flex items-center justify-between gap-2 text-xs text-product-text-secondary sm:text-sm">
        <span>Sample data only. No email is sent.</span>
        <Button
          variant="plain"
          size="auto"
          className="min-h-11 shrink-0 px-2 underline"
          onClick={reset}
        >
          Reset demo
        </Button>
      </div>
    </Tabs.Root>
  );
}
