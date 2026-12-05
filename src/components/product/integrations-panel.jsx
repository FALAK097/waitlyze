"use client";

import {
  ArrowUpRight01Icon,
  Cancel01Icon,
  Mail01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { ComposioIntegrationsPanel } from "./composio-integrations-panel";
import { IntegrationGridCard } from "./integration-grid-card";
import { ResendIntegration } from "./resend-integration";
import { WebhookSettings } from "./webhook-settings";

const GUIDED_INTEGRATIONS = [
  ["Carrd", "/docs/integrations/carrd", "/integrations/carrd.png"],
  ["Webflow", "/docs/integrations/webflow", "/integrations/webflow.png"],
  ["Framer", "/docs/integrations/framer", "/integrations/framer.jpg"],
  ["WordPress", "/docs/integrations/wordpress", "/integrations/wordpress.png"],
  ["Squarespace", "/docs/integrations/squarespace", "/integrations/squarespace.png"],
  ["Shopify", "/docs/integrations/shopify", "/integrations/shopify.png"],
  ["Tally", "/docs/integrations/tally", "/integrations/tally.jpeg"],
  ["Typeform", "/docs/integrations/typeform", "/integrations/typeform.svg"],
  ["Jotform", "/docs/integrations/jotform", "/integrations/jotform.svg"],
  ["Fillout", "/docs/integrations/fillout", "/integrations/fillout.png"],
];

function matchesSearch(query, text) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return text.toLowerCase().includes(needle);
}

export function IntegrationsPanel({
  workspaceId,
  initialResendConnection = null,
  resendLoadError = false,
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
  const guidedIntegrations = GUIDED_INTEGRATIONS.filter(([name]) => matchesSearch(search, name));

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id="settings-panel-heading" className="m-0! text-2xl!">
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

      <Tabs defaultValue="connections">
        <TabsList variant="line" aria-label="Integration sections">
          <TabsTrigger value="connections">Connections</TabsTrigger>
          <TabsTrigger value="setup">Setup</TabsTrigger>
        </TabsList>
        <TabsContent value="connections">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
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
                  statusTone={
                    webhookCountError ? "danger" : webhookCount > 0 ? "connected" : "neutral"
                  }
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
                      Signed HTTP events for signups, verifications, referrals, and milestones.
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
              waitlistsLoadError={waitlistsLoadError}
              canManage={canManage}
              search={search}
              returnContext={composioReturnContext}
              accountEmail={accountEmail}
            />

            {matchesSearch(search, "email sender confirmation broadcast automation domain") ? (
              resendLoadError ? (
                <IntegrationGridCard
                  name="Email sender"
                  description="Couldn’t load your email sender status right now."
                  logoNode={
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-product-bg-inset text-product-text-secondary">
                      <HugeiconsIcon icon={Mail01Icon} size={18} aria-hidden="true" />
                    </span>
                  }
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
          </div>
        </TabsContent>
        <TabsContent value="setup">
          {guidedIntegrations.length ? (
            <section className="mt-8" aria-labelledby="integration-guides-heading">
              <div className="mb-3">
                <h3 id="integration-guides-heading" className="m-0! text-lg!">
                  Website embeds and form sources
                </h3>
                <p className="mt-1 mb-0 text-sm text-product-text-secondary">
                  These platforms connect through an embed, Zapier, or the Waitlyze API rather than
                  an account connection here.
                </p>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {guidedIntegrations.map(([name, href, logo]) => (
                  <IntegrationGridCard
                    key={name}
                    name={name}
                    description="Setup guide for connecting this platform to a Waitlyze waitlist."
                    logo={logo}
                    action={
                      <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={href} target="_blank" rel="noopener noreferrer" />}
                      >
                        Setup guide{" "}
                        <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
                      </Button>
                    }
                  />
                ))}
              </div>
            </section>
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
