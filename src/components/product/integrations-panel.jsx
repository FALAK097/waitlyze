"use client";

import { ArrowUpRight01Icon, Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { ComposioIntegrationsPanel } from "./composio-integrations-panel";
import { EmailSenderSettings } from "./email-sender-settings";
import { IntegrationGridCard } from "./integration-grid-card";
import { WebhookSettings } from "./webhook-settings";

function matchesSearch(query, text) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return text.toLowerCase().includes(needle);
}

export function IntegrationsPanel({
  workspaceId,
  accountEmail = "",
  waitlists = [],
  waitlistsLoadError = false,
  webhookCount = 0,
  webhookCountError = false,
  canManage,
  composioReturnContext = null,
  emailSenderSummary = null,
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [webhooksOpen, setWebhooksOpen] = useState(false);
  const projectId = useSearchParams().get("projectId");
  const [selectedWaitlistId, setSelectedWaitlistId] = useState(
    () => projectId || waitlists[0]?.id || "",
  );
  const effectiveWaitlistId = waitlists.some((item) => item.id === selectedWaitlistId)
    ? selectedWaitlistId
    : waitlists[0]?.id || "";
  const effectiveWaitlistName =
    waitlists.find((item) => item.id === effectiveWaitlistId)?.name || "Untitled project";

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id="settings-panel-heading" className="m-0! text-xl!">
          Integrations
        </h2>
        <Button
          variant="ghost"
          nativeButton={false}
          render={
            <Link
              prefetch={false}
              href="/docs/integrations/overview"
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          View docs <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden="true" />
        </Button>
      </div>

      <div className="mb-5 max-w-sm">
        <InputGroup>
          <InputGroupAddon align="inline-start">
            <HugeiconsIcon icon={Search01Icon} size={16} aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            name="workspace-integration-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search integrations…"
            aria-label="Search integrations"
          />
          {search ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label="Clear integration search"
                onClick={() => setSearch("")}
              >
                <HugeiconsIcon icon={Cancel01Icon} size={14} aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {matchesSearch(
          search,
          "Email sender Resend Postmark SendGrid Brevo Loops SMTP transactional broadcasts verification",
        ) ? (
          <EmailSenderSettings
            workspaceId={workspaceId}
            accountEmail={accountEmail}
            canManage={canManage}
            initialSummary={emailSenderSummary}
          />
        ) : null}

        {matchesSearch(search, "Webhooks HTTP signed event delivery zapier endpoint") ? (
          <Sheet open={webhooksOpen} onOpenChange={setWebhooksOpen}>
            <IntegrationGridCard
              name="Webhooks"
              description={
                webhookCountError
                  ? "Couldn’t load workspace webhook count. Open to manage project endpoints."
                  : webhookCount > 0
                    ? `${webhookCount} signed HTTPS endpoint${webhookCount === 1 ? "" : "s"} configured across your projects.`
                    : "Send signed project events to an HTTPS endpoint."
              }
              logo="/integrations/webhooks.svg"
              status={
                webhookCountError
                  ? "Status unavailable"
                  : webhookCount > 0
                    ? `${webhookCount} configured`
                    : null
              }
              statusTone={webhookCountError ? "danger" : webhookCount > 0 ? "connected" : "neutral"}
              action={
                <SheetTrigger render={<Button variant="outline" size="sm" />}>
                  {webhookCount > 0 ? "Manage" : canManage ? "Configure" : "View"}
                </SheetTrigger>
              }
            />
            <SheetContent className="sm:max-w-lg">
              <SheetHeader>
                <SheetTitle>Webhooks</SheetTitle>
                <SheetDescription>Send signed project events to your server.</SheetDescription>
              </SheetHeader>
              <div className="grid gap-4 overflow-y-auto px-6 pb-6">
                {waitlistsLoadError ? (
                  <Alert variant="destructive">
                    <AlertTitle>Couldn’t load your workspace projects.</AlertTitle>
                    <AlertDescription>
                      <div className="grid justify-items-start gap-3">
                        <p className="m-0">
                          Reload to pick a project and configure webhook endpoints.
                        </p>
                        <Button variant="outline" size="sm" onClick={() => router.refresh()}>
                          Try again
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                ) : waitlists.length > 0 ? (
                  <>
                    <div className="grid gap-1.5">
                      <Label htmlFor="webhook-waitlist-select">Project</Label>
                      <Select
                        value={effectiveWaitlistId}
                        onValueChange={(value) => {
                          if (value) setSelectedWaitlistId(value);
                        }}
                      >
                        <SelectTrigger id="webhook-waitlist-select" className="w-full">
                          <SelectValue placeholder="Choose a project">
                            {effectiveWaitlistName}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent align="start">
                          {waitlists.map((waitlist) => (
                            <SelectItem key={waitlist.id} value={waitlist.id}>
                              {waitlist.name || "Untitled project"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {webhooksOpen && effectiveWaitlistId ? (
                      <WebhookSettings
                        isForm={
                          waitlists.find((item) => item.id === effectiveWaitlistId)?.kind === "FORM"
                        }
                        key={effectiveWaitlistId}
                        waitListId={effectiveWaitlistId}
                        canManage={canManage}
                        onChange={() => router.refresh()}
                      />
                    ) : null}
                  </>
                ) : (
                  <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                    Create a project first to add and test webhook endpoints.
                  </p>
                )}
              </div>
            </SheetContent>
          </Sheet>
        ) : null}

        <ComposioIntegrationsPanel
          workspaceId={workspaceId}
          waitlists={waitlists}
          waitlistsLoadError={waitlistsLoadError}
          canManage={canManage}
          search={search}
          returnContext={composioReturnContext}
          accountEmail={accountEmail}
        />
      </div>
    </div>
  );
}
