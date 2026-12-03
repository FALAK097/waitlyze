"use client";

import { Copy01Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";

import { IntegrationGridCard } from "./integration-grid-card";

export function CloudflareEmailIntegration({
  workspaceId,
  initialConnection,
  accountEmail,
  canManage,
  logo,
}) {
  const [connection, setConnection] = useState(initialConnection);
  const [open, setOpen] = useState(false);
  const [accountId, setAccountId] = useState(initialConnection?.accountId || "");
  const [apiToken, setApiToken] = useState("");
  const [fromEmail, setFromEmail] = useState(initialConnection?.fromEmail || "");
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState("");
  const [confirmDisconnectOpen, setConfirmDisconnectOpen] = useState(false);

  const effectiveWorkspaceId = connection?.workspaceId || workspaceId || null;
  const workspaceQuery = effectiveWorkspaceId
    ? `?workspaceId=${encodeURIComponent(effectiveWorkspaceId)}`
    : "";

  async function request(path, method, body) {
    const init = body
      ? { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
      : { method };
    const response = await fetch(path, init);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "The request could not be completed. Try again.");
    }
    return data;
  }

  async function perform(action, callback) {
    setBusy(action);
    try {
      await callback();
    } catch (failure) {
      toast.error(failure.message || "Check your connection and try again.");
    } finally {
      setBusy("");
    }
  }

  function changeOpen(next) {
    if (busy) return;
    setOpen(next);
    if (!next) {
      setApiToken("");
      setRevealed(false);
    }
  }

  function save(event) {
    event.preventDefault();
    perform("save", async () => {
      const data = await request(
        `/api/settings/integrations/cloudflare-email${workspaceQuery}`,
        "PUT",
        {
          accountId,
          apiToken,
          fromEmail,
        },
      );
      setConnection(data.data);
      setAccountId(data.data?.accountId || accountId.trim().toLowerCase());
      setApiToken("");
      setRevealed(false);
      toast.success("Saved. Send a test email to activate Cloudflare Email Sending.");
    });
  }

  function test() {
    perform("test", async () => {
      const data = await request(
        `/api/settings/integrations/cloudflare-email/test${workspaceQuery}`,
        "POST",
      );
      setConnection((current) => ({ ...current, ...data.data }));
      toast.success(`Test email sent to ${data.data.sentTo}.`);
    });
  }

  async function disconnect() {
    await perform("disconnect", async () => {
      await request(`/api/settings/integrations/cloudflare-email${workspaceQuery}`, "DELETE");
      setConnection(null);
      setAccountId("");
      setApiToken("");
      setFromEmail("");
      setRevealed(false);
      toast.success("Cloudflare Email disconnected.");
    });
  }

  async function copyToken() {
    try {
      await navigator.clipboard.writeText(apiToken);
      toast.success("Token copied.");
    } catch {
      toast.error("Copy is unavailable. Select the token and copy it manually.");
    }
  }

  const statusLabel =
    connection?.status === "CONNECTED"
      ? "Connected"
      : connection?.status === "NEEDS_TEST"
        ? "Needs test"
        : connection?.status === "NEEDS_ATTENTION"
          ? "Needs attention"
          : null;
  const statusTone =
    connection?.status === "CONNECTED"
      ? "connected"
      : connection?.status === "NEEDS_ATTENTION"
        ? "danger"
        : "neutral";

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <IntegrationGridCard
        name="Cloudflare Email"
        description={
          connection?.fromEmail
            ? `${connection.fromEmail} · Transactional verification email via Cloudflare.`
            : "Send confirmation email through your own Cloudflare Email Sending account."
        }
        logo="/integrations/cloudflare.svg"
        logoNode={logo}
        status={statusLabel}
        statusTone={statusTone}
        action={
          <SheetTrigger render={<Button variant="outline" size="sm" />}>
            {canManage ? (connection ? "Manage" : "Connect") : "View"}
          </SheetTrigger>
        }
      />
      <SheetContent>
        <SheetHeader>
          <SheetTitle>
            {connection ? "Manage Cloudflare Email" : "Connect Cloudflare Email"}
          </SheetTitle>
          <SheetDescription>
            Bring your Cloudflare account credentials to send transactional verification emails from
            your onboarded domain.
          </SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto px-6 pb-6">
          <div className="grid gap-6 pt-2">
            <Alert>
              <AlertTitle>Transactional verification sender</AlertTitle>
              <AlertDescription>
                Onboard your sending domain in Cloudflare Email Sending and use a token with{" "}
                <strong>Email Sending: Edit</strong> permission. Broadcasts and automated email
                sequences continue to use Resend.
              </AlertDescription>
            </Alert>

            {canManage ? (
              <form onSubmit={save} className="grid gap-4 [&>button]:justify-self-start">
                <div className="grid gap-1.5 [&_input]:font-mono [&_input]:text-caption">
                  <Label htmlFor="cloudflare-account-id">Cloudflare account ID</Label>
                  <Input
                    id="cloudflare-account-id"
                    type="text"
                    spellCheck="false"
                    value={accountId}
                    onChange={(event) => setAccountId(event.target.value)}
                    placeholder="32-character Cloudflare account ID"
                    pattern="[a-fA-F0-9]{32}"
                    minLength={32}
                    maxLength={32}
                    required
                    disabled={Boolean(busy)}
                  />
                </div>

                <div className="grid gap-1.5 [&_input]:font-mono [&_input]:text-caption">
                  <Label htmlFor="cloudflare-api-token">Cloudflare API token</Label>
                  <InputGroup className="h-10">
                    <InputGroupInput
                      id="cloudflare-api-token"
                      type={revealed ? "text" : "password"}
                      autoComplete="new-password"
                      spellCheck="false"
                      value={apiToken}
                      onChange={(event) => setApiToken(event.target.value)}
                      placeholder={connection ? "Saved token · enter a replacement" : "cf_…"}
                      required={!connection}
                      minLength={connection && !apiToken ? undefined : 20}
                      maxLength={512}
                      disabled={Boolean(busy)}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        size="icon-xs"
                        aria-label={revealed ? "Hide API token" : "Show API token"}
                        aria-pressed={revealed}
                        onClick={() => setRevealed(!revealed)}
                        disabled={!apiToken || Boolean(busy)}
                      >
                        {revealed ? (
                          <HugeiconsIcon icon={ViewOffIcon} size={16} aria-hidden="true" />
                        ) : (
                          <HugeiconsIcon icon={ViewIcon} size={16} aria-hidden="true" />
                        )}
                      </InputGroupButton>
                      <InputGroupButton
                        size="icon-xs"
                        aria-label="Copy entered API token"
                        disabled={!apiToken || Boolean(busy)}
                        onClick={copyToken}
                      >
                        <HugeiconsIcon icon={Copy01Icon} size={16} aria-hidden="true" />
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                  {connection ? (
                    <p className="m-0 text-xs leading-relaxed text-product-text-secondary">
                      Your saved token stays encrypted and cannot be viewed or copied.
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="cloudflare-sender-email">Sender email</Label>
                  <Input
                    id="cloudflare-sender-email"
                    type="email"
                    autoComplete="email"
                    value={fromEmail}
                    onChange={(event) => setFromEmail(event.target.value)}
                    placeholder="noreply@example.com"
                    required
                    disabled={Boolean(busy)}
                  />
                </div>

                <Button type="submit" disabled={Boolean(busy)}>
                  {busy === "save" ? <Spinner className="mr-1.5" /> : null}
                  {busy === "save" ? "Saving…" : connection ? "Save changes" : "Save connection"}
                </Button>
              </form>
            ) : (
              <p className="m-0 text-sm text-product-text-secondary">
                Only workspace owners and admins can change this connection.
              </p>
            )}

            {canManage && connection ? (
              <>
                <Separator />
                <div className="grid justify-items-start gap-3">
                  <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                    Tests go to {accountEmail}. Send a test email to activate this sender for
                    confirmation mail.
                  </p>
                  <Button type="button" variant="outline" disabled={Boolean(busy)} onClick={test}>
                    {busy === "test" ? <Spinner className="mr-1.5" /> : null}
                    {busy === "test" ? "Sending…" : "Send test email"}
                  </Button>
                </div>

                <Separator />
                <div>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={Boolean(busy)}
                    onClick={() => setConfirmDisconnectOpen(true)}
                  >
                    Disconnect
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </SheetContent>

      <ConfirmDialog
        open={confirmDisconnectOpen}
        onOpenChange={setConfirmDisconnectOpen}
        title="Disconnect Cloudflare Email?"
        description="Transactional verification email falls back to your workspace Resend sender when connected, or Waitlyze's default sender otherwise."
        confirmLabel="Disconnect Cloudflare Email"
        pendingLabel="Disconnecting…"
        onConfirm={disconnect}
      />
    </Sheet>
  );
}
