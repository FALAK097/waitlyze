"use client";

import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

import { CloudflareEmailIntegration } from "./cloudflare-email-integration";
import { IntegrationGridCard } from "./integration-grid-card";
import { ResendIntegration } from "./resend-integration";

/**
 * Workspace email sender configuration panel for Resend and Cloudflare Email.
 */
export function EmailSenderPanel({
  workspaceId,
  initialResendConnection = null,
  resendLoadError = false,
  initialCloudflareEmailConnection = null,
  cloudflareEmailLoadError = false,
  accountEmail = "",
  appOrigin = "",
  canManage,
}) {
  const router = useRouter();

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <h2 id="settings-panel-heading" className="mb-1.5! text-2xl!">
            Email sender
          </h2>
          <p className="m-0 text-product-text-secondary">
            Connect a verified sending domain with Resend or Cloudflare Email for subscriber mail.
          </p>
        </div>
        <Button
          variant="ghost"
          nativeButton={false}
          render={
            <Link prefetch={false} href="/docs/resend" target="_blank" rel="noopener noreferrer" />
          }
        >
          View docs <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden="true" />
        </Button>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        {resendLoadError ? (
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
        )}

        {cloudflareEmailLoadError ? (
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
        )}
      </div>

      <p className="mt-4 mb-0 text-xs leading-relaxed text-product-text-secondary">
        Use Resend for signup confirmations, broadcasts, and automated sequences. Use Cloudflare
        Email for transactional signup confirmations.
      </p>
    </div>
  );
}
