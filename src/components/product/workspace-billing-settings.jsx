"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { createBillingPortal, transferProSubscription } from "@/app/actions/billing";
import Pricing from "@/components/landing/pricing";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Intl formatters are expensive to build; hoist a single shared instance.
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const numberFormat = new Intl.NumberFormat("en");

function dateLabel(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? null : dateFormat.format(date);
}

function planStatusText({ interval, status, cancelAtPeriodEnd, periodEnd, hasBillingCustomer }) {
  if (!hasBillingCustomer && !interval && status === "ACTIVE") {
    return "Lifetime · Active";
  }
  const cadence = interval === "ANNUAL" ? "Annual" : "Monthly";
  const state =
    status === "PAST_DUE"
      ? "Payment needs attention"
      : cancelAtPeriodEnd
        ? "Cancels at period end"
        : "Active";
  const period = periodEnd
    ? ` · ${cancelAtPeriodEnd ? "access through" : "renews"} ${periodEnd}`
    : "";
  return `${cadence} billing · ${state}${period}`;
}

function CheckoutReturnBanner({
  onRefresh,
  workspaceId,
  workspaceIsSelected,
  canManageBilling,
  isPro,
}) {
  return (
    <div
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 text-sm"
      role="status"
    >
      <span>
        {isPro
          ? "Pro is active for this workspace."
          : "Confirming your subscription with Dodo Payments."}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {!workspaceIsSelected && canManageBilling && (
          <form action="/api/billing/return" method="post">
            <input type="hidden" name="workspaceId" value={workspaceId} />
            <Button type="submit" variant="outline" size="sm">
              Select this workspace
            </Button>
          </form>
        )}
        {!isPro && (
          <Button type="button" variant="ghost" size="sm" onClick={onRefresh}>
            Refresh status
          </Button>
        )}
      </div>
    </div>
  );
}

function CurrentPlanCard({
  plan,
  interval,
  status,
  periodEnd,
  cancelAtPeriodEnd,
  canManageBilling,
  hasBillingCustomer,
  waitlistCount,
  formCount = 0,
  monthlyVisibleCount = 0,
  signupCount,
  memberCount,
  portalPending,
  portalError,
  onOpenPortal,
}) {
  const pro = plan === "PRO";
  return (
    <section
      className="rounded-xl border border-product-border-subtle bg-product-bg-surface p-5 sm:p-6"
      aria-label="Current plan"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-product-text-secondary uppercase">
            Current plan
          </p>
          <h3 className="mt-2 font-product-display text-2xl font-semibold tracking-tight">
            {pro ? "Pro" : "Free"}
          </h3>
          <p className="mt-1 text-sm text-product-text-secondary">
            {pro
              ? planStatusText({
                  interval,
                  status,
                  cancelAtPeriodEnd,
                  periodEnd,
                  hasBillingCustomer,
                })
              : hasBillingCustomer
                ? status === "PAST_DUE" || status === "ON_HOLD"
                  ? "Subscription needs attention"
                  : "Subscription ended"
                : "Free forever"}
          </p>
        </div>
        {canManageBilling && hasBillingCustomer && (
          <Button
            type="button"
            variant="product-outline"
            onClick={onOpenPortal}
            disabled={portalPending}
          >
            {portalPending ? "Opening…" : "Manage subscription"}
          </Button>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 border-t border-product-border-subtle pt-4 sm:grid-cols-4 sm:gap-4">
        <Usage label="Waitlists" value={waitlistCount} limit={pro ? null : 1} />
        <Usage label="Forms" value={formCount} limit={pro ? null : 3} />
        <Usage
          label={pro ? "Total responses" : "Visible this month"}
          value={pro ? signupCount : monthlyVisibleCount}
          limit={pro ? null : 500}
        />
        <Usage label="Members" value={memberCount} limit={pro ? null : 1} />
      </div>
      {!pro && (
        <p className="mt-3 text-xs text-product-text-secondary">
          Free includes 1 waitlist, 3 forms, and up to 500 visible responses per month. Extra
          responses are still collected and saved—upgrade to Pro anytime to view and export them
          all.
        </p>
      )}
      {!canManageBilling && (
        <p className="mt-4 text-xs text-product-text-secondary">
          Only this workspace’s owner can change its plan or billing details.
        </p>
      )}
      {portalError && (
        <p className="mt-3 text-sm text-product-danger-text" role="alert">
          {portalError}
        </p>
      )}
    </section>
  );
}

function MoveProNotice({
  otherProWorkspace,
  canManageBilling,
  transferPending,
  transferError,
  onMovePro,
}) {
  return (
    <section
      className="mb-5 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 sm:p-5"
      aria-label="Move Pro to this workspace"
    >
      <p className="text-sm font-semibold">You already have Pro on {otherProWorkspace.name}.</p>
      <p className="mt-1 text-sm text-product-text-secondary">
        Move it here instead of paying for a second subscription.
      </p>
      {canManageBilling ? (
        <Button
          type="button"
          variant="product-outline"
          size="sm"
          className="mt-3"
          onClick={onMovePro}
          disabled={transferPending}
        >
          {transferPending ? "Moving…" : "Move Pro here"}
        </Button>
      ) : (
        <p className="mt-3 text-sm text-product-text-secondary">
          Ask the owner of {otherProWorkspace.name} to manage that subscription.
        </p>
      )}
      {transferError && (
        <p className="mt-3 text-sm text-product-danger-text" role="alert">
          {transferError}
        </p>
      )}
    </section>
  );
}

export function WorkspaceBillingSettings({
  workspaceId,
  workspaceName,
  plan,
  interval,
  status,
  currentPeriodEnd,
  cancelAtPeriodEnd,
  canManageBilling,
  waitlistCount,
  formCount = 0,
  monthlyVisibleCount = 0,
  signupCount,
  memberCount,
  hasBillingCustomer,
  otherProWorkspace = null,
  checkoutReturn = false,
  workspaceIsSelected = true,
}) {
  const router = useRouter();
  const [portalPending, setPortalPending] = useState(false);
  const [error, setError] = useState("");
  const [transferPending, setTransferPending] = useState(false);
  const [transferError, setTransferError] = useState("");
  const periodEnd = dateLabel(currentPeriodEnd);

  useEffect(() => {
    if (!checkoutReturn || plan === "PRO") return;
    let attempts = 0;
    const timer = window.setInterval(() => {
      router.refresh();
      attempts += 1;
      if (attempts >= 20) window.clearInterval(timer);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [checkoutReturn, plan, router]);

  async function openPortal() {
    setPortalPending(true);
    setError("");
    try {
      const result = await createBillingPortal(workspaceId);
      if (result?.portalUrl) {
        window.location.assign(result.portalUrl);
        return;
      }
      setError(result?.error || "Could not open billing management. Try again.");
    } catch {
      setError("Could not open billing management. Try again.");
    } finally {
      setPortalPending(false);
    }
  }

  async function moveProHere() {
    setTransferPending(true);
    setTransferError("");
    try {
      const result = await transferProSubscription(workspaceId);
      if (result?.error) {
        setTransferError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setTransferError("Could not move Pro. Try again.");
    } finally {
      setTransferPending(false);
    }
  }

  return (
    <div className="min-w-0 flex-1" aria-labelledby="settings-panel-heading">
      <header className="mb-7">
        <h2 id="settings-panel-heading" className="mb-1.5!">
          Billing
        </h2>
        <p className="text-product-text-secondary">Plans and usage for {workspaceName}.</p>
      </header>

      {checkoutReturn && (plan !== "PRO" || !workspaceIsSelected) && (
        <CheckoutReturnBanner
          onRefresh={() => router.refresh()}
          workspaceId={workspaceId}
          workspaceIsSelected={workspaceIsSelected}
          canManageBilling={canManageBilling}
          isPro={plan === "PRO"}
        />
      )}

      {plan !== "PRO" && otherProWorkspace && (
        <MoveProNotice
          otherProWorkspace={otherProWorkspace}
          canManageBilling={canManageBilling}
          transferPending={transferPending}
          transferError={transferError}
          onMovePro={moveProHere}
        />
      )}

      <CurrentPlanCard
        plan={plan}
        interval={interval}
        status={status}
        periodEnd={periodEnd}
        cancelAtPeriodEnd={cancelAtPeriodEnd}
        canManageBilling={canManageBilling}
        hasBillingCustomer={hasBillingCustomer}
        waitlistCount={waitlistCount}
        formCount={formCount}
        monthlyVisibleCount={monthlyVisibleCount}
        signupCount={signupCount}
        memberCount={memberCount}
        portalPending={portalPending}
        portalError={error}
        onOpenPortal={openPortal}
      />

      <div className="mt-8">
        <Pricing
          isModal
          currentPlan={plan}
          currentInterval={interval}
          canManageBilling={canManageBilling}
          workspaceId={workspaceId}
          billingNeedsAttention={status === "ON_HOLD" || status === "PAST_DUE"}
        />
      </div>
    </div>
  );
}

function Usage({ label, value, limit }) {
  const atLimit = limit !== null && value >= limit;
  return (
    <div className="min-w-0">
      <p className="text-xs text-product-text-secondary">{label}</p>
      <p
        className={cn(
          "mt-1 truncate text-sm font-semibold",
          atLimit ? "text-product-danger-text" : "text-product-text-primary",
        )}
      >
        {numberFormat.format(value)}{" "}
        {limit === null ? (
          <span className="font-normal text-product-text-secondary">· unlimited</span>
        ) : (
          <span className="font-normal text-product-text-secondary">
            / {numberFormat.format(limit)}
          </span>
        )}
      </p>
    </div>
  );
}
