"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export const SCENE_W = 860;
export const TOUR_EASE = [0.22, 1, 0.36, 1];

function Chip({ children, tone = "neutral" }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full px-2 text-[10px] font-medium whitespace-nowrap",
        tone === "accent" && "bg-[#e7f8b8] text-[#193422]",
        tone === "success" && "bg-[#e8f5ee] text-[#196642]",
        tone === "neutral" && "bg-product-bg-inset text-product-text-secondary",
        tone === "outline" && "text-product-text-secondary ring-1 ring-product-border-subtle",
      )}
    >
      {children}
    </span>
  );
}

function Dot({ tone = "success" }) {
  return (
    <span
      className={cn(
        "inline-block size-1.5 rounded-full",
        tone === "success" && "bg-[#196642]",
        tone === "muted" && "bg-product-text-muted/60",
        tone === "accent" && "bg-[#8fbf12]",
      )}
      aria-hidden="true"
    />
  );
}

function Toolbar({ title, action }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <p className="text-[13px] font-semibold tracking-tight text-product-text-primary">
          {title}
        </p>
      </div>
      {action && (
        <span className="inline-flex h-6 items-center rounded-md bg-product-text-primary px-2.5 text-[10px] font-semibold text-product-bg-inset">
          {action}
        </span>
      )}
    </div>
  );
}

function Field({ label, value, muted }) {
  return (
    <label className="block">
      <span className="block text-[9.5px] font-medium text-product-text-muted">{label}</span>
      <span
        className={cn(
          "mt-1 flex h-7 items-center rounded-md border border-product-border-subtle bg-white px-2 text-[10.5px]",
          muted ? "text-product-text-muted" : "text-product-text-primary",
        )}
      >
        {value}
      </span>
    </label>
  );
}

function SceneProjects() {
  const rows = [
    ["Beta launch", "Waitlist", "Published", "1,284", "312", "24%"],
    ["Onboarding survey", "Form", "Published", "648", "201", "31%"],
    ["Support feedback", "Form", "Draft", "0", "0", "—"],
  ];
  return (
    <div className="flex h-full flex-col gap-3 bg-white p-5">
      <Toolbar title="Projects" action="New project" />
      <div className="flex items-center gap-1.5">
        <Chip tone="outline">All</Chip>
        <Chip>Draft</Chip>
        <Chip>Published</Chip>
        <Chip>Paused</Chip>
        <span className="ms-auto flex h-6 w-40 items-center rounded-md bg-product-bg-inset px-2 text-[10px] text-product-text-muted">
          Search projects
        </span>
      </div>
      <div className="overflow-hidden rounded-lg border border-product-border-subtle">
        <div className="grid grid-cols-[1.7fr_0.8fr_0.8fr_0.7fr] gap-2 bg-product-bg-inset/70 px-3 py-1.5 text-[9px] font-semibold tracking-wide text-product-text-muted uppercase">
          <span>Project</span>
          <span>Visitors</span>
          <span>Responses</span>
          <span>Conversion</span>
        </div>
        {rows.map(([name, kind, status, visitors, responses, conversion], index) => (
          <div
            key={name}
            className={cn(
              "grid grid-cols-[1.7fr_0.8fr_0.8fr_0.7fr] items-center gap-2 px-3 py-2 text-[10.5px] text-product-text-secondary",
              index > 0 && "border-t border-product-border-subtle",
            )}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <Dot tone={status === "Published" ? "success" : "muted"} />
              <span className="truncate font-medium text-product-text-primary">{name}</span>
              <Chip tone="outline">{kind}</Chip>
            </span>
            <span className="tabular-nums">{visitors}</span>
            <span className="tabular-nums">{responses}</span>
            <span className="tabular-nums">{conversion}</span>
          </div>
        ))}
      </div>
      <div className="mt-auto flex items-center gap-2 rounded-lg bg-product-bg-inset/60 px-3 py-2 text-[10px] text-product-text-secondary">
        <Chip tone="accent">Tip</Chip>
        <span>Open a project to edit, publish and share it.</span>
      </div>
    </div>
  );
}

function SceneBuilder() {
  return (
    <div className="grid h-full grid-cols-[150px_1fr_170px] bg-white">
      <div className="flex flex-col gap-2 border-r border-product-border-subtle p-3">
        <p className="text-[9px] font-semibold tracking-wide text-product-text-muted uppercase">
          Blocks
        </p>
        {["Hero", "Benefits", "Form", "FAQ"].map((block, index) => (
          <div
            key={block}
            className={cn(
              "flex h-7 items-center justify-between rounded-md border px-2 text-[10.5px]",
              index === 2
                ? "border-product-text-primary/25 bg-[#e8f5ee] font-medium text-[#196642]"
                : "border-product-border-subtle text-product-text-secondary",
            )}
          >
            {block}
            <span className="text-[9px] text-product-text-muted">⋮⋮</span>
          </div>
        ))}
        <div className="mt-1 flex h-7 items-center justify-center rounded-md border border-dashed border-product-border-control text-[10px] text-product-text-muted">
          Add block
        </div>
      </div>
      <div className="flex flex-col gap-3 bg-product-bg-inset/40 p-4">
        <div className="flex items-center gap-1.5">
          <Chip tone="outline">Desktop</Chip>
          <Chip>Mobile</Chip>
          <span className="ms-auto inline-flex h-5 items-center gap-1 rounded-full bg-white px-2 text-[9px] font-medium text-[#196642] ring-1 ring-product-border-subtle">
            <Dot /> Saved
          </span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-product-border-subtle bg-white p-5">
          <p className="max-w-[280px] text-center text-[15px] leading-tight font-semibold tracking-tight text-product-text-primary">
            Ship the next version with us
          </p>
          <p className="mt-1 max-w-[260px] text-center text-[10px] text-product-text-secondary">
            Early access opens in January. Join the list and pick your invite slot.
          </p>
          <div className="mt-3 flex w-full max-w-[260px] gap-1.5">
            <span className="flex h-7 flex-1 items-center rounded-md border border-product-border-subtle px-2 text-[10px] text-product-text-muted">
              you@company.com
            </span>
            <span className="inline-flex h-7 items-center rounded-md bg-product-accent-solid px-3 text-[10px] font-semibold text-product-text-primary">
              Join
            </span>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2.5 border-l border-product-border-subtle p-3">
        <p className="text-[9px] font-semibold tracking-wide text-product-text-muted uppercase">
          Settings
        </p>
        <Field label="Heading" value="Ship the next version" />
        <Field label="Button label" value="Join the waitlist" />
        <Field label="Brand colour" value="#c8f93f" />
        <div className="mt-auto flex h-7 items-center justify-center rounded-md bg-product-text-primary text-[10px] font-semibold text-product-bg-inset">
          Publish changes
        </div>
      </div>
    </div>
  );
}

function SceneFormBuilder() {
  const questions = [
    ["1", "Work email", "Short text", true],
    ["2", "Team size", "Dropdown", false],
    ["3", "What blocks you?", "Long text", false],
    ["4", "Screenshot", "File upload", false],
  ];
  return (
    <div className="grid h-full grid-cols-[168px_1fr_178px] bg-white">
      <div className="flex flex-col gap-2 border-r border-product-border-subtle p-3">
        <p className="text-[9px] font-semibold tracking-wide text-product-text-muted uppercase">
          Questions
        </p>
        {questions.map(([number, label, type, required]) => (
          <div
            key={number}
            className={cn(
              "rounded-md border px-2 py-1.5",
              number === "1"
                ? "border-product-text-primary/25 bg-[#e8f5ee]/60"
                : "border-product-border-subtle",
            )}
          >
            <p className="flex items-center gap-1 text-[10.5px] font-medium text-product-text-primary">
              <span className="inline-flex size-4 items-center justify-center rounded-full bg-white text-[8.5px] font-semibold ring-1 ring-product-border-subtle">
                {number}
              </span>
              <span className="truncate">{label}</span>
              {required && <span className="text-[#196642]">*</span>}
            </p>
            <p className="ps-5 text-[9px] text-product-text-muted">{type}</p>
          </div>
        ))}
        <div className="mt-0.5 flex h-7 items-center justify-center rounded-md border border-dashed border-product-border-control text-[10px] text-product-text-muted">
          Add question
        </div>
      </div>
      <div className="flex flex-col gap-2.5 bg-product-bg-inset/40 p-4">
        <div className="rounded-lg border border-product-border-subtle bg-white p-3">
          <p className="text-[9.5px] font-medium text-product-text-muted">Question 1</p>
          <p className="mt-1 text-[12.5px] font-semibold text-product-text-primary">Work email</p>
          <div className="mt-2 flex h-7 items-center rounded-md border border-product-border-subtle px-2 text-[10px] text-product-text-muted">
            name@company.com
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <Chip tone="accent">Required</Chip>
            <Chip tone="outline">Email validation</Chip>
          </div>
        </div>
        <div className="rounded-lg border border-product-border-subtle bg-white p-3">
          <p className="text-[9.5px] font-medium text-product-text-muted">Endings</p>
          <p className="mt-1 text-[11px] font-medium text-product-text-primary">
            Thanks — we will follow up in 2 days.
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            <Chip tone="success">Thank-you screen</Chip>
            <Chip tone="outline">Redirect</Chip>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2.5 border-l border-product-border-subtle p-3">
        <p className="text-[9px] font-semibold tracking-wide text-product-text-muted uppercase">
          Logic
        </p>
        <div className="rounded-md border border-product-border-subtle p-2">
          <p className="text-[9.5px] text-product-text-secondary">
            If <span className="font-semibold text-product-text-primary">Team size</span> is
          </p>
          <div className="mt-1 flex h-6 items-center rounded-md bg-product-bg-inset px-2 text-[10px] text-product-text-primary">
            10 or more
          </div>
          <p className="mt-1.5 text-[9.5px] text-product-text-secondary">show</p>
          <div className="mt-1 flex h-6 items-center rounded-md bg-product-bg-inset px-2 text-[10px] text-product-text-primary">
            What blocks you?
          </div>
        </div>
        <div className="rounded-md border border-product-border-subtle p-2">
          <p className="text-[9px] font-semibold tracking-wide text-product-text-muted uppercase">
            Hidden fields
          </p>
          <p className="mt-1 text-[10px] text-product-text-secondary">
            Record <span className="font-medium text-product-text-primary">?utm_source</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function SceneShare() {
  return (
    <div className="grid h-full grid-cols-[178px_1fr] bg-white">
      <div className="flex flex-col gap-1.5 border-r border-product-border-subtle p-3">
        <p className="mb-1 text-[9px] font-semibold tracking-wide text-product-text-muted uppercase">
          Share
        </p>
        <div className="rounded-md bg-[#e8f5ee]/70 px-2 py-1.5 text-[10.5px] font-semibold text-[#196642]">
          Hosted link
        </div>
        <div className="px-2 py-1.5 text-[10.5px] text-product-text-secondary">Website embed</div>
        <div className="flex items-center justify-between px-2 py-1.5 text-[10.5px] text-product-text-secondary">
          Custom domain <Chip tone="accent">Pro</Chip>
        </div>
      </div>
      <div className="flex flex-col gap-2.5 p-4">
        <p className="text-[12px] font-semibold text-product-text-primary">Hosted link</p>
        <div className="flex items-center gap-1.5">
          <span className="flex h-7 flex-1 items-center rounded-md border border-product-border-subtle px-2 text-[10px] text-product-text-secondary">
            waitlyze.com/f/beta-feedback
          </span>
          <span className="inline-flex h-7 items-center rounded-md bg-product-text-primary px-2.5 text-[10px] font-semibold text-product-bg-inset">
            Copy
          </span>
        </div>
        <div className="rounded-lg border border-product-border-subtle p-2.5">
          <div className="flex items-center gap-1.5">
            <p className="text-[10.5px] font-semibold text-product-text-primary">Website embed</p>
            <Chip tone="outline">Inline</Chip>
            <Chip>Pop-up</Chip>
          </div>
          <pre className="mt-2 overflow-hidden rounded-md bg-product-bg-inset px-2 py-1.5 text-[8.5px] leading-relaxed text-product-text-secondary">
            {
              '<div class="waitlyze-widget" data-key-id="…"></div>\n<script src="…/js/embed.js" defer></script>'
            }
          </pre>
        </div>
        <div className="mt-auto flex items-center gap-2 rounded-lg bg-product-bg-inset/60 px-3 py-2 text-[10px] text-product-text-secondary">
          <Dot tone="accent" />
          <span>Published 2 minutes ago — changes stay private until you publish again.</span>
        </div>
      </div>
    </div>
  );
}

function SceneResponses() {
  const rows = [
    ["Ava Chen", "ava@studio.co", "9", "Complete"],
    ["Noah Patel", "noah@mixly.io", "7", "Complete"],
    ["Mia Rossi", "mia@bruno.it", "—", "In progress"],
    ["Leo Kim", "leo@orbit.app", "8", "Complete"],
  ];
  return (
    <div className="flex h-full flex-col gap-3 bg-white p-5">
      <Toolbar title="Responses" action="Export CSV" />
      <div className="flex items-center gap-1.5">
        <span className="flex h-6 w-36 items-center rounded-md bg-product-bg-inset px-2 text-[10px] text-product-text-muted">
          Search answers
        </span>
        <Chip tone="outline">Status</Chip>
        <Chip>Score</Chip>
        <Chip>Date</Chip>
        <span className="ms-auto text-[10px] text-product-text-muted">4 of 48</span>
      </div>
      <div className="overflow-hidden rounded-lg border border-product-border-subtle">
        <div className="grid grid-cols-[1.1fr_1.3fr_0.5fr_0.8fr] gap-2 bg-product-bg-inset/70 px-3 py-1.5 text-[9px] font-semibold tracking-wide text-product-text-muted uppercase">
          <span>Respondent</span>
          <span>Email</span>
          <span>Score</span>
          <span>Status</span>
        </div>
        {rows.map(([name, email, score, status], index) => (
          <div
            key={email}
            className={cn(
              "grid grid-cols-[1.1fr_1.3fr_0.5fr_0.8fr] items-center gap-2 px-3 py-2 text-[10.5px] text-product-text-secondary",
              index === 0 && "bg-[#e8f5ee]/35",
              index > 0 && "border-t border-product-border-subtle",
            )}
          >
            <span className="truncate font-medium text-product-text-primary">{name}</span>
            <span className="truncate">{email}</span>
            <span className="tabular-nums">{score}</span>
            <span className="flex items-center gap-1.5">
              <Dot tone={status === "Complete" ? "success" : "muted"} />
              {status}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-auto flex items-center gap-2 rounded-lg bg-product-bg-inset/60 px-3 py-2 text-[10px] text-product-text-secondary">
        <Chip tone="outline">Attachment</Chip>
        <span>Private uploads open through the app, never from a public URL.</span>
      </div>
    </div>
  );
}

function SceneInsights() {
  return (
    <div className="flex h-full flex-col gap-3 bg-white p-5">
      <Toolbar title="Insights" />
      <div className="grid grid-cols-4 gap-2">
        {[
          ["Visits", "1,284"],
          ["Starts", "672"],
          ["Completed", "463"],
          ["Completion", "69%"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-product-border-subtle p-2.5">
            <p className="text-[9px] font-medium text-product-text-muted">{label}</p>
            <p className="mt-0.5 text-[15px] font-semibold tracking-tight text-product-text-primary tabular-nums">
              {value}
            </p>
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <div className="flex-1 rounded-lg border border-product-border-subtle p-3">
          <p className="text-[10px] font-semibold text-product-text-primary">Responses per day</p>
          <div className="mt-2 flex h-24 items-end gap-1.5">
            {[38, 52, 44, 86, 72, 96, 64].map((height, index) => (
              <div
                key={index}
                className={cn("flex-1 rounded-t-sm", index === 5 ? "bg-[#c8f93f]" : "bg-[#e8f5ee]")}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
        <div className="w-[240px] rounded-lg border border-product-border-subtle p-3">
          <p className="text-[10px] font-semibold text-product-text-primary">Question drop-off</p>
          <div className="mt-2 space-y-2">
            {[
              ["Work email", 94],
              ["Team size", 88],
              ["What blocks you?", 71],
              ["Screenshot", 52],
            ].map(([label, percentage]) => (
              <div key={label}>
                <div className="flex items-center justify-between text-[9px] text-product-text-secondary">
                  <span className="truncate">{label}</span>
                  <span className="tabular-nums">{percentage}%</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-product-bg-inset">
                  <div
                    className="h-full rounded-full bg-[#196642]"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SceneIntegrations() {
  const cards = [
    ["Google Sheets", "Send answers to a sheet", true],
    ["Notion", "Create a database row", false],
    ["Slack", "Post to a channel", true],
  ];
  return (
    <div className="flex h-full flex-col gap-3 bg-white p-5">
      <Toolbar title="Integrations" />
      <div className="grid grid-cols-3 gap-2">
        {cards.map(([name, description, connected]) => (
          <div key={name} className="rounded-lg border border-product-border-subtle p-3">
            <div className="flex items-center justify-between">
              <span className="flex size-6 items-center justify-center rounded-md bg-product-bg-inset text-[9px] font-semibold text-product-text-secondary">
                {name.slice(0, 1)}
              </span>
              {connected ? <Chip tone="success">Connected</Chip> : <Chip>Connect</Chip>}
            </div>
            <p className="mt-2 text-[11px] font-semibold text-product-text-primary">{name}</p>
            <p className="mt-0.5 text-[9.5px] leading-snug text-product-text-secondary">
              {description}
            </p>
          </div>
        ))}
      </div>
      <div className="rounded-lg border border-product-border-subtle p-3">
        <p className="text-[10px] font-semibold text-product-text-primary">Automations</p>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="flex h-7 flex-1 items-center rounded-md bg-product-bg-inset px-2 text-[10px] text-product-text-secondary">
            When a response is completed
          </span>
          <span className="flex h-7 flex-1 items-center rounded-md bg-product-bg-inset px-2 text-[10px] text-product-text-secondary">
            Append a row to QA sheet
          </span>
          <Chip tone="accent">On</Chip>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[9.5px] text-product-text-secondary">
          <Dot />
          Last delivery succeeded · retries on failure
        </div>
      </div>
      <div className="mt-auto flex items-center gap-2 rounded-lg bg-product-bg-inset/60 px-3 py-2 text-[10px] text-product-text-secondary">
        <Chip tone="outline">Webhooks</Chip>
        <span>Signed events and scoped API keys for custom flows.</span>
      </div>
    </div>
  );
}

function SceneWorkspace() {
  return (
    <div className="grid h-full grid-cols-[170px_1fr] bg-white">
      <div className="flex flex-col gap-1 border-r border-product-border-subtle p-3">
        <p className="mb-1 text-[9px] font-semibold tracking-wide text-product-text-muted uppercase">
          Settings
        </p>
        {["Profile", "Workspace", "Billing", "Members", "Integrations", "API keys", "Audit"].map(
          (item, index) => (
            <div
              key={item}
              className={cn(
                "rounded-md px-2 py-1.5 text-[10.5px]",
                index === 3
                  ? "bg-[#e8f5ee]/70 font-semibold text-[#196642]"
                  : "text-product-text-secondary",
              )}
            >
              {item}
            </div>
          ),
        )}
      </div>
      <div className="flex flex-col gap-2.5 p-4">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold text-product-text-primary">Members</p>
          <span className="inline-flex h-6 items-center rounded-md bg-product-text-primary px-2.5 text-[10px] font-semibold text-product-bg-inset">
            Invite
          </span>
        </div>
        <div className="overflow-hidden rounded-lg border border-product-border-subtle">
          {[
            ["Falak Gala", "Owner", "falak@waitlyze.com"],
            ["Priya Shah", "Admin", "priya@waitlyze.com"],
            ["Sam Lee", "Member", "sam@waitlyze.com"],
          ].map(([name, role, email], index) => (
            <div
              key={email}
              className={cn(
                "flex items-center gap-2 px-3 py-2",
                index > 0 && "border-t border-product-border-subtle",
              )}
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-product-bg-inset text-[9px] font-semibold text-product-text-secondary">
                {name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10.5px] font-medium text-product-text-primary">
                  {name}
                </span>
                <span className="block truncate text-[9px] text-product-text-muted">{email}</span>
              </span>
              <Chip tone={role === "Owner" ? "accent" : "outline"}>{role}</Chip>
            </div>
          ))}
        </div>
        <div className="mt-auto flex items-center gap-2 rounded-lg bg-product-bg-inset/60 px-3 py-2 text-[10px] text-product-text-secondary">
          <Chip tone="success">Pro</Chip>
          <span>One plan covers every project in the workspace.</span>
        </div>
      </div>
    </div>
  );
}

const SCENES = {
  projects: SceneProjects,
  builder: SceneBuilder,
  formBuilder: SceneFormBuilder,
  share: SceneShare,
  responses: SceneResponses,
  insights: SceneInsights,
  integrations: SceneIntegrations,
  workspace: SceneWorkspace,
};

export function TourScene({ id }) {
  const Scene = SCENES[id] ?? SceneProjects;
  return <Scene />;
}

export function TourStage({ children, className }) {
  const boxRef = useRef(null);
  const [size, setSize] = useState({ k: 1, h: 460 });

  useIsomorphicLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const fit = () => {
      const k = el.clientWidth / SCENE_W;
      if (k > 0) setSize({ k, h: Math.ceil(el.clientHeight / k) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden bg-product-bg-inset select-none",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage: "radial-gradient(circle, hsl(210 4% 58% / 0.3) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
        aria-hidden="true"
      />

      <div
        ref={boxRef}
        className="absolute top-[5.5%] right-0 bottom-0 left-[3.5%] overflow-hidden rounded-tl-[12px] bg-white shadow-[0_18px_48px_-24px_rgba(0,22,13,0.18)] ring-1 ring-product-border-subtle"
      >
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 origin-top-left"
          style={{ width: SCENE_W, height: size.h, transform: `scale(${size.k})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
