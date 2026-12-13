"use client";

import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUpRight01Icon,
  BubbleChatIcon,
  GemIcon,
  Logout01Icon,
  Compass01Icon,
  Task01Icon,
  Tick01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import { createWorkspace, selectWorkspace } from "@/app/actions/settings";
import PromoBanner from "@/components/landing/promo-banner";
import { useOnboarding } from "@/components/onboarding/onboarding-provider";
import { ChangelogIndicator } from "@/components/product/changelog-indicator";
import { UpgradeButton } from "@/components/shared/upgrade-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { signOut } from "@/lib/auth-client";
import { nameInitial } from "@/lib/name-initial.mjs";
import { resetClientUser } from "@/lib/posthog/client";
import { projectWidth } from "@/lib/project-layout";
import { cn } from "@/lib/utils";

const FeedbackForm = dynamic(() =>
  import("@/components/product/feedback-form").then((module) => module.FeedbackForm),
);

function WorkspaceAvatar({ name }) {
  return (
    <span
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-product-border-subtle bg-product-bg-inset text-xs font-semibold text-product-text-secondary"
      aria-hidden="true"
    >
      {nameInitial(name)}
    </span>
  );
}

function CreateWorkspaceDialog({ open, onOpenChange }) {
  const [state, action, pending] = useActionState(createWorkspace, null);
  useEffect(() => {
    if (state?.error) toast.error(state.error);
  }, [state]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Create workspace</DialogTitle>
        <Separator />
        <form action={action} className="grid gap-4">
          <div className="product-field">
            <Label htmlFor="workspace-name">Workspace name</Label>
            <Input
              id="workspace-name"
              name="name"
              required
              minLength={1}
              maxLength={80}
              placeholder="Acme Inc."
              disabled={pending}
              autoComplete="off"
              aria-invalid={!!state?.error}
            />
          </div>
          <Separator />
          <div className="product-actions">
            <DialogClose render={<Button variant="outline" />} disabled={pending}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating…" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function WorkspaceSwitcher({
  workspaces,
  selected,
  plan,
  canCreateWorkspace = true,
  workspaceId = null,
}) {
  const [pending, setPending] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  useEffect(() => {
    setCreateOpen(false);
  }, [selected]);
  const current = workspaces.find((workspace) => workspace.id === selected);
  async function switchTo(id) {
    if (id === selected || pending) return;
    setPending(true);
    const form = new FormData();
    form.set("workspaceId", id);
    try {
      await selectWorkspace(form);
    } catch (error) {
      // Server-action redirects throw; let navigation proceed.
      if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
      toast.error("Could not switch workspace. Try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="max-w-75 min-w-0 max-lg:max-w-none max-lg:flex-1 [&>button]:max-w-full [&>button]:gap-2 [&>button[data-popup-open]_svg:last-child]:rotate-180">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="workspace-switcher" />}
          disabled={pending}
          aria-label="Switch workspace"
        >
          <WorkspaceAvatar name={current?.name} />
          <span className="truncate font-medium max-sm:hidden">
            {pending ? "Switching…" : current?.name || "Workspace"}
          </span>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            className="text-product-text-secondary transition-transform duration-150 max-sm:hidden"
            aria-hidden="true"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" sideOffset={8} className="min-w-64">
          {workspaces.map((workspace) => (
            <DropdownMenuItem
              key={workspace.id}
              onClick={() => switchTo(workspace.id)}
              disabled={pending}
            >
              <WorkspaceAvatar name={workspace.name} />
              <span className="flex-1 truncate">{workspace.name}</span>
              {workspace.id === selected && (
                <>
                  {plan === "PRO" && (
                    <span className="mr-1 text-micro font-medium text-product-text-secondary uppercase">
                      {plan}
                    </span>
                  )}
                  <HugeiconsIcon icon={Tick01Icon} aria-hidden="true" />
                  <span className="sr-only">Current workspace</span>
                </>
              )}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          {canCreateWorkspace ? (
            <DropdownMenuItem onClick={() => setCreateOpen(true)} className="cursor-pointer">
              <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
              <span className="flex-1">Create workspace</span>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              render={
                <Link
                  href={`/settings?section=billing&workspaceId=${encodeURIComponent(workspaceId || selected)}`}
                />
              }
              className="cursor-pointer"
            >
              <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
              <span className="flex-1">Add workspace</span>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {canCreateWorkspace && (
        <CreateWorkspaceDialog open={createOpen} onOpenChange={setCreateOpen} />
      )}
    </div>
  );
}

/** Account dropdown with sign-out and feedback actions. */
function AccountMenu({ user, avatar }) {
  const { openTour } = useOnboarding();
  const [pending, setPending] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  /** Signs out the current user and returns them to the public home page. */
  async function leave() {
    setPending(true);
    try {
      const result = await signOut();
      if (result.error) throw new Error("Sign out failed");
      resetClientUser();
      window.location.assign("/");
    } catch {
      toast.error("Could not sign out. Try again.");
      setPending(false);
    }
  }
  return (
    <div className="order-3 ms-auto flex shrink-0 items-center gap-1 max-lg:order-2 sm:gap-2">
      <ChangelogIndicator />
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label="Send feedback"
                onClick={() => setFeedbackOpen(true)}
              />
            }
          >
            <HugeiconsIcon icon={BubbleChatIcon} className="size-6" aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent side="bottom">Send Feedback</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" />}
          aria-label="Open account menu"
        >
          {avatar}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="min-w-64">
          <div className="flex max-w-80 items-center gap-3 px-2 pt-3 pb-3 whitespace-nowrap">
            {avatar}
            <div className="ph-no-capture grid min-w-0 flex-1 gap-1">
              <strong className="text-sm font-semibold break-words">
                {user.name || "Account"}
              </strong>
              <span
                className="block max-w-full truncate text-xs text-product-text-secondary"
                title={user.email}
              >
                {user.email}
              </span>
            </div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="cursor-pointer" onClick={() => openTour("product")}>
            <HugeiconsIcon icon={Compass01Icon} aria-hidden="true" />
            <span className="flex-1">Product tour</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer" onClick={() => openTour("forms")}>
            <HugeiconsIcon icon={Task01Icon} aria-hidden="true" />
            <span className="flex-1">Forms tour</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            className="cursor-pointer"
            onClick={leave}
            disabled={pending}
          >
            <HugeiconsIcon icon={Logout01Icon} aria-hidden="true" />
            <span className="flex-1">{pending ? "Signing out…" : "Sign out"}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {feedbackOpen && (
        <FeedbackForm user={user} open={feedbackOpen} onOpenChange={setFeedbackOpen} />
      )}
    </div>
  );
}

function PlanBadge({ plan = "FREE" }) {
  if (plan !== "PRO") return null;
  return (
    <Link
      href="/settings?section=billing"
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-product-border-subtle bg-product-bg-inset px-2.5 py-0.5 text-xs font-semibold text-product-text-primary no-underline transition-colors hover:border-product-text-secondary/40 hover:bg-neutral-100"
      title="Pro plan · View billing"
    >
      <HugeiconsIcon
        icon={GemIcon}
        className="size-3 text-product-text-primary"
        aria-hidden="true"
      />
      <span>PRO</span>
    </Link>
  );
}

export function AppShellControls({
  user,
  avatar,
  workspaces,
  selectedWorkspace,
  plan = "FREE",
  canManageBilling = true,
  canCreateWorkspace = true,
  workspaceId = null,
}) {
  const router = useRouter();
  const [bannerContainer, setBannerContainer] = useState(null);

  useEffect(() => {
    setBannerContainer(document.getElementById("wl-app-banner-slot"));
  }, []);

  return (
    <>
      {plan === "FREE" && canManageBilling && (
        <>
          {bannerContainer &&
            createPortal(
              <PromoBanner
                variant="app"
                onRedeem={() =>
                  router.push(
                    `/settings?section=billing&workspaceId=${encodeURIComponent(workspaceId || selectedWorkspace)}`,
                  )
                }
              />,
              bannerContainer,
            )}
        </>
      )}
      <div className="order-1 flex max-w-115 min-w-0 items-center gap-2 max-lg:max-w-none max-lg:flex-1 xl:max-w-80">
        <WorkspaceSwitcher
          workspaces={workspaces}
          selected={selectedWorkspace}
          plan={plan}
          canCreateWorkspace={canCreateWorkspace}
          workspaceId={workspaceId || selectedWorkspace}
        />
        <PlanBadge plan={plan} />
        {plan === "FREE" && canManageBilling && (
          <UpgradeButton
            workspaceId={selectedWorkspace}
            canManageBilling={canManageBilling}
            currentPlan="FREE"
            label={<span className="max-sm:sr-only">Upgrade</span>}
            className="max-sm:size-8 max-sm:shrink-0 max-sm:p-0"
            variant="product-outline"
            size="sm"
          />
        )}
      </div>
      <AccountMenu user={user} avatar={avatar} />
    </>
  );
}

export function AppShell({ children, headerControls }) {
  const pathname = usePathname();
  const navLinkClass = cn(
    "inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg px-3 py-2 text-sm whitespace-nowrap text-product-text-secondary no-underline transition-colors duration-150 hover:bg-product-bg-inset hover:text-product-text-primary lg:flex-none",
  );
  return (
    <div className="min-h-dvh bg-white">
      <a
        className="absolute top-2 left-2 z-50 -translate-y-full bg-product-bg-surface p-3 focus:translate-y-0"
        href="#product-content"
      >
        Skip to content
      </a>
      <div id="wl-app-banner-slot" />
      <header className="border-b border-product-border-subtle bg-white">
        <div
          className={cn(
            projectWidth(pathname),
            "relative mx-auto flex min-h-18 items-center gap-2 px-4 py-3 max-lg:flex-wrap sm:gap-3 sm:px-5 lg:gap-4 lg:px-8",
          )}
        >
          <Link
            className="inline-flex min-h-11 min-w-8 shrink-0 items-center justify-start rounded-lg sm:min-w-11"
            href="/projects"
            aria-label="Waitlyze home"
          >
            <span className="inline-flex h-6 -skew-x-12 items-center gap-1" aria-hidden="true">
              <i className="block h-3.5 w-1.25 rounded-xs bg-product-accent-solid" />
              <i className="block h-5.5 w-1.25 rounded-xs bg-product-accent-solid" />
              <i className="block h-4.25 w-1.25 rounded-xs bg-product-accent-solid" />
            </span>
          </Link>
          <div className="contents">{headerControls}</div>
          <nav
            aria-label="Main navigation"
            className="order-2 ms-auto flex min-w-0 items-center gap-2 max-lg:order-4 max-lg:ms-0 max-lg:me-0 max-lg:w-full max-lg:justify-between max-lg:gap-1 xl:absolute xl:left-1/2 xl:-translate-x-1/2"
          >
            <Link
              className={cn(
                navLinkClass,
                pathname.startsWith("/projects") &&
                  "font-semibold text-product-text-primary underline decoration-product-accent-solid underline-offset-6",
              )}
              href="/projects"
              aria-current={pathname.startsWith("/projects") ? "page" : undefined}
            >
              Projects
            </Link>
            <Link
              className={cn(
                navLinkClass,
                pathname.startsWith("/settings") &&
                  "font-semibold text-product-text-primary underline decoration-product-accent-solid underline-offset-6",
              )}
              href="/settings"
              aria-current={pathname.startsWith("/settings") ? "page" : undefined}
            >
              Settings
            </Link>
            <Link
              prefetch={false}
              className={navLinkClass}
              href="/docs"
              target="_blank"
              rel="noreferrer"
            >
              Docs
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>
      <main
        id="product-content"
        tabIndex={-1}
        className={cn(
          projectWidth(pathname),
          "mx-auto w-full px-8 pt-6 pb-28 max-[359px]:px-4 max-md:px-5",
        )}
      >
        {children}
      </main>
    </div>
  );
}
