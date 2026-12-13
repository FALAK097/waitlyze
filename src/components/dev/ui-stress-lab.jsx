"use client";

import { useQueryState, parseAsStringLiteral } from "nuqs";

import { FormInsightsPanel } from "@/components/product/form-insights-panel";
import { ProjectsTable } from "@/components/product/projects-table";
import { SnapshotPageBuilder } from "@/components/product/snapshot-page-builder";
import { TeamAccessSettings } from "@/components/product/team-access-settings";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { nameInitial } from "@/lib/name-initial.mjs";

import { UiInteractionProbe } from "./ui-interaction-probe";
import { DATA_STATES, stressInsights, stressProjects, stressSnapshot } from "./ui-stress-data.mjs";

const surfaces = ["projects", "builder", "insights", "team"];
const noWrite = async () => ({
  ok: false,
  message: "This is a local fixture. No project is changed.",
});

export function UiStressLab({ snapshot }) {
  const [data, setData] = useQueryState(
    "data",
    parseAsStringLiteral(DATA_STATES).withDefault("demo"),
  );
  const [surface, setSurface] = useQueryState(
    "surface",
    parseAsStringLiteral(surfaces).withDefault("projects"),
  );
  const [environment, setEnvironment] = useQueryState(
    "environment",
    parseAsStringLiteral(["normal", "large-text", "rtl", "dark-form"]).withDefault("normal"),
  );
  const projects = stressProjects(data);
  return (
    <div className="grid min-w-0 gap-5 pb-28">
      <UiInteractionProbe />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-lg font-medium">UI stress lab</h1>
        <ChoiceSelect
          aria-label="Surface"
          value={surface}
          onValueChange={setSurface}
          options={surfaces.map((value) => ({ value, label: value }))}
        />
        <ChoiceSelect
          aria-label="Environment"
          value={environment}
          onValueChange={setEnvironment}
          options={[
            { value: "normal", label: "Normal" },
            { value: "large-text", label: "200% text" },
            { value: "rtl", label: "RTL" },
            { value: "dark-form", label: "Dark form theme" },
          ]}
        />
        <p className="text-caption text-product-text-secondary">
          Local fixtures. No submissions or project writes.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3" aria-label="Avatar fallbacks">
        {["👩🏽‍💻 Priya", "🦊 Fox", "王秀英", "Đặng Thị Ngọc Hân", "Jo", ""].map((name) => (
          <Avatar key={name} title={name || "Missing name"}>
            <AvatarImage src="/ui-stress-missing-avatar.png" alt="" />
            <AvatarFallback>{nameInitial(name)}</AvatarFallback>
          </Avatar>
        ))}
      </div>
      <div
        className="max-w-full min-w-0"
        data-stress-surface={surface}
        dir={environment === "rtl" ? "rtl" : undefined}
        style={{ zoom: environment === "large-text" ? 2 : 1 }}
      >
        {surface === "projects" &&
          (projects.length ? (
            <ProjectsTable waitlists={projects.slice(0, 25)} query="" sort="updated_desc" />
          ) : (
            <p>No projects yet.</p>
          ))}
        {surface === "projects" && data === "1000" && (
          <p className="py-3 text-caption">
            Showing 25 of 1,000 projects (the product paginates at 25).
          </p>
        )}
        {surface === "insights" && (
          <FormInsightsPanel
            key={data}
            insights={stressInsights(data)}
            waitListId="ui-stress"
            timeZone="UTC"
            formatDate={(value) => value}
          />
        )}
        {surface === "team" && (
          <TeamAccessSettings
            workspaceId="ui-stress"
            members={projects.map((p, i) => ({
              userId: p.id,
              role: i % 2 ? "MEMBER" : "ADMIN",
              createdAt: "2026-12-13T00:00:00Z",
              user: {
                name: [
                  "Aleksandra Wiśniewska-Kowalczyk",
                  "👩🏽‍💻 Priya",
                  "Jo",
                  "王秀英",
                  "نور الهدى عبد الرحمن",
                  "",
                ][i % 6],
                email:
                  i === 0
                    ? "bartholomew.fitzgerald@northwind-industries-holdings.example.com"
                    : `person-${i}@example.com`,
                image: "/ui-stress-missing-avatar.png",
              },
            }))}
            invitations={[]}
            canManage={false}
            plan="PRO"
            secureInvitesConfigured={false}
          />
        )}
        {surface === "builder" && (
          <SnapshotPageBuilder
            key={`${data}-${environment === "dark-form"}`}
            waitList={{
              id: `ui-stress-${data}`,
              name: "Customer research",
              kind: "FORM",
              status: "DRAFT",
              templateSnapshot: stressSnapshot(snapshot, data, environment === "dark-form"),
              templateRevision: 1,
              snapshotReplacement: null,
              canPartialSubmissions: true,
            }}
            saveDraftPage={noWrite}
            replaceInvalidDraftPage={noWrite}
            publishPage={noWrite}
            pausePage={noWrite}
            rollbackPage={noWrite}
            canPublish={false}
            publicationOrigin="http://localhost:3000"
            turnstileConfigured={false}
          />
        )}
      </div>
      <div
        className="fixed bottom-20 left-1/2 z-50 flex w-max max-w-[calc(100vw-16px)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-lg border border-product-border-subtle bg-product-bg-inset p-1 shadow-sm sm:bottom-4"
        aria-label="Fixture data"
      >
        {DATA_STATES.map((value) => (
          <Button
            key={value}
            size="xs"
            variant={data === value ? "outline" : "ghost"}
            aria-pressed={data === value}
            onClick={() => setData(value)}
          >
            {
              {
                demo: "Demo data",
                worst: "Worst case",
                empty: "Empty",
                one: "One",
                1000: "1,000 rows",
              }[value]
            }
          </Button>
        ))}
      </div>
    </div>
  );
}
