"use client";

import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  TRANSACTIONAL_API_PROVIDERS,
  TRANSACTIONAL_PROVIDER_META,
} from "@/lib/integrations/smtp-api-email-senders.mjs";

import { CloudflareEmailIntegration } from "./cloudflare-email-integration";
import { ComposioIntegrationsPanel } from "./composio-integrations-panel";
import { ResendIntegration } from "./resend-integration";
import { TransactionalEmailIntegration } from "./transactional-email-integration";

function matchesSearch(query, text) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return text.toLowerCase().includes(needle);
}

export function IntegrationsPanel({
  workspaceId,
  initialConnection,
  initialCloudflareConnection,
  initialTransactionalConnections = {},
  accountEmail,
  canManage,
  appOrigin,
  composioReturnContext,
  returnWaitlistId = null,
}) {
  const [search, setSearch] = useState("");

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <h2 id="settings-panel-heading" className="mb-1.5! text-2xl!">
            Connections
          </h2>
          <p className="m-0 text-product-text-secondary">
            Connect your tools once for this workspace, then use them across your waitlists.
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
        {matchesSearch(search, "Resend email confirmation broadcast automation domain") ? (
          <ResendIntegration
            workspaceId={workspaceId}
            initialConnection={initialConnection}
            accountEmail={accountEmail}
            canManage={canManage}
            appOrigin={appOrigin}
            logo={
              <Image
                src="/integrations/resend.svg"
                width={32}
                height={32}
                alt=""
                unoptimized
                className="size-8 shrink-0 bg-transparent object-contain outline-none"
              />
            }
          />
        ) : null}
        {matchesSearch(search, "Cloudflare Email transactional confirmation sender") ? (
          <CloudflareEmailIntegration
            workspaceId={workspaceId}
            initialConnection={initialCloudflareConnection}
            canManage={canManage}
          />
        ) : null}
        {TRANSACTIONAL_API_PROVIDERS.map((provider) => {
          const meta = TRANSACTIONAL_PROVIDER_META[provider];
          if (!matchesSearch(search, `${meta.label} ${meta.description} email transactional`)) {
            return null;
          }
          return (
            <TransactionalEmailIntegration
              key={provider}
              workspaceId={workspaceId}
              meta={meta}
              initialConnection={initialTransactionalConnections[provider] || null}
              canManage={canManage}
            />
          );
        })}
        <ComposioIntegrationsPanel
          workspaceId={workspaceId}
          canManage={canManage}
          search={search}
          returnContext={composioReturnContext}
          returnWaitlistId={returnWaitlistId}
        />
      </div>
    </div>
  );
}
