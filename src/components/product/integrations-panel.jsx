"use client";

import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { ComposioIntegrationsPanel } from "./composio-integrations-panel";
import { IntegrationGridCard } from "./integration-grid-card";
import { WebhookSettings } from "./webhook-settings";

function matchesSearch(query, text) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return text.toLowerCase().includes(needle);
}

export function IntegrationsPanel({
  workspaceId,
  waitlists = [],
  webhookCount = 0,
  canManage,
  composioReturnContext = null,
}) {
  const [search, setSearch] = useState("");
  const [webhooksOpen, setWebhooksOpen] = useState(false);
  const [selectedWaitlistId, setSelectedWaitlistId] = useState(() => waitlists[0]?.id || "");

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <h2 id="settings-panel-heading" className="mb-1.5! text-2xl!">
            Integrations
          </h2>
          <p className="m-0 text-product-text-secondary">
            Connect your apps and manage webhooks and automations across your waitlists.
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
        <Input
          type="search"
          name="workspace-integration-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search integrations…"
          aria-label="Search integrations"
        />
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {matchesSearch(search, "Webhooks HTTP signed event delivery zapier endpoint") ? (
          <Sheet open={webhooksOpen} onOpenChange={setWebhooksOpen}>
            <IntegrationGridCard
              name="Webhooks"
              description={
                webhookCount > 0
                  ? `${webhookCount} signed HTTPS endpoint${webhookCount === 1 ? "" : "s"} configured across your waitlists.`
                  : "Send signed signup, referral, and milestone events to an HTTPS endpoint."
              }
              logo="/integrations/webhooks.svg"
              status={webhookCount > 0 ? `${webhookCount} configured` : null}
              statusTone={webhookCount > 0 ? "connected" : "neutral"}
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
                {waitlists.length > 0 ? (
                  <>
                    <label
                      className="grid gap-1.5 text-sm font-medium text-product-text-primary"
                      htmlFor="webhook-waitlist-select"
                    >
                      Waitlist
                      <select
                        id="webhook-waitlist-select"
                        name="webhook-waitlist-select"
                        className="h-9 rounded-lg border border-product-border-subtle bg-product-bg-surface px-2.5 font-normal text-product-text-primary"
                        value={selectedWaitlistId}
                        onChange={(event) => setSelectedWaitlistId(event.target.value)}
                      >
                        {waitlists.map((waitlist) => (
                          <option key={waitlist.id} value={waitlist.id}>
                            {waitlist.name || "Untitled waitlist"}
                          </option>
                        ))}
                      </select>
                    </label>
                    {webhooksOpen && selectedWaitlistId ? (
                      <WebhookSettings
                        key={selectedWaitlistId}
                        waitListId={selectedWaitlistId}
                        canManage={canManage}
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
        />
      </div>
    </div>
  );
}
