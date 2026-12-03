"use client";

import { ArrowUpRight01Icon, Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

import { CloudflareEmailIntegration } from "./cloudflare-email-integration";
import { ComposioIntegrationsPanel } from "./composio-integrations-panel";
import { IntegrationGridCard } from "./integration-grid-card";
import { ResendIntegration } from "./resend-integration";
import { WebhookSettings } from "./webhook-settings";

function matchesSearch(query, text) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return text.toLowerCase().includes(needle);
}

export function IntegrationsPanel({
  workspaceId,
  initialResendConnection = null,
  resendLoadError = false,
  initialCloudflareEmailConnection = null,
  cloudflareEmailLoadError = false,
  accountEmail = "",
  appOrigin = "",
  waitlists = [],
  waitlistsLoadError = false,
  webhookCount = 0,
  webhookCountError = false,
  canManage,
  composioReturnContext = null,
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [webhooksOpen, setWebhooksOpen] = useState(false);
  const [selectedWaitlistId, setSelectedWaitlistId] = useState(() => waitlists[0]?.id || "");
  const effectiveWaitlistId = waitlists.some((item) => item.id === selectedWaitlistId)
    ? selectedWaitlistId
    : waitlists[0]?.id || "";
  const effectiveWaitlistName =
    waitlists.find((item) => item.id === effectiveWaitlistId)?.name || "Untitled waitlist";

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <h2 id="settings-panel-heading" className="mb-1.5! text-2xl!">
            Integrations
          </h2>
          <p className="m-0 text-product-text-secondary">
            Connect your apps and manage email senders, webhooks, and automations across your
            waitlists.
          </p>
        </div>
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
        {matchesSearch(search, "Resend email confirmation broadcast automation domain sender") ? (
          resendLoadError ? (
            <IntegrationGridCard
              name="Resend"
              description="Couldn’t load your Resend sender status right now."
              logo="/integrations/resend.svg"
              status="Status unavailable"
              statusTone="danger"
              action={
                <Button variant="outline" size="sm" onClick={() => router.refresh()}>
                  Retry
                </Button>
              }
            />
          ) : (
            <ResendIntegration
              workspaceId={workspaceId}
              initialConnection={initialResendConnection}
              accountEmail={accountEmail}
              canManage={canManage}
              appOrigin={appOrigin}
            />
          )
        ) : null}

        {matchesSearch(
          search,
          "Cloudflare Email Sending BYOK domain transactional confirmation sender",
        ) ? (
          cloudflareEmailLoadError ? (
            <IntegrationGridCard
              name="Cloudflare Email"
              description="Couldn’t load your Cloudflare Email sender status right now."
              logo="/integrations/cloudflare.svg"
              status="Status unavailable"
              statusTone="danger"
              action={
                <Button variant="outline" size="sm" onClick={() => router.refresh()}>
                  Retry
                </Button>
              }
            />
          ) : (
            <CloudflareEmailIntegration
              workspaceId={workspaceId}
              initialConnection={initialCloudflareEmailConnection}
              accountEmail={accountEmail}
              canManage={canManage}
            />
          )
        ) : null}

        {matchesSearch(search, "Webhooks HTTP signed event delivery zapier endpoint") ? (
          <Sheet open={webhooksOpen} onOpenChange={setWebhooksOpen}>
            <IntegrationGridCard
              name="Webhooks"
              description={
                webhookCountError
                  ? "Couldn’t load workspace webhook count. Open to manage waitlist endpoints."
                  : webhookCount > 0
                    ? `${webhookCount} signed HTTPS endpoint${webhookCount === 1 ? "" : "s"} configured across your waitlists.`
                    : "Send signed signup, referral, and milestone events to an HTTPS endpoint."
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
                <SheetDescription>
                  Receive signed HTTP events for signups, email verifications, referrals, and
                  milestones.
                </SheetDescription>
              </SheetHeader>
              <div className="grid gap-4 overflow-y-auto px-6 pb-6">
                {waitlistsLoadError ? (
                  <Alert variant="destructive">
                    <AlertTitle>Couldn’t load your workspace waitlists.</AlertTitle>
                    <AlertDescription>
                      <div className="grid justify-items-start gap-3">
                        <p className="m-0">
                          Reload to pick a waitlist and configure webhook endpoints.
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
                      <Label htmlFor="webhook-waitlist-select">Waitlist</Label>
                      <Select
                        value={effectiveWaitlistId}
                        onValueChange={(value) => {
                          if (value) setSelectedWaitlistId(value);
                        }}
                      >
                        <SelectTrigger id="webhook-waitlist-select" className="w-full">
                          <SelectValue placeholder="Choose a waitlist">
                            {effectiveWaitlistName}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent align="start">
                          {waitlists.map((waitlist) => (
                            <SelectItem key={waitlist.id} value={waitlist.id}>
                              {waitlist.name || "Untitled waitlist"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {webhooksOpen && effectiveWaitlistId ? (
                      <WebhookSettings
                        key={effectiveWaitlistId}
                        waitListId={effectiveWaitlistId}
                        canManage={canManage}
                        onChange={() => router.refresh()}
                      />
                    ) : null}
                  </>
                ) : (
                  <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                    Create a waitlist first to add and test webhook endpoints.
                  </p>
                )}
              </div>
            </SheetContent>
          </Sheet>
        ) : null}

        <ComposioIntegrationsPanel
          workspaceId={workspaceId}
          waitlists={waitlists}
          canManage={canManage}
          search={search}
          returnContext={composioReturnContext}
          accountEmail={accountEmail}
        />
      </div>
    </div>
  );
}
