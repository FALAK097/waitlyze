"use client";

import { Copy01Icon, Mail01Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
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

export function ResendIntegration({
  workspaceId,
  initialConnection,
  accountEmail,
  canManage,
  appOrigin,
}) {
  const [connection, setConnection] = useState(initialConnection);
  const [open, setOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [fromEmail, setFromEmail] = useState(initialConnection?.fromEmail || "");
  const [busy, setBusy] = useState("");
  const [confirmDisconnectOpen, setConfirmDisconnectOpen] = useState(false);

  const effectiveWorkspaceId = connection?.workspaceId || workspaceId || null;
  const workspaceQuery = effectiveWorkspaceId
    ? `?workspaceId=${encodeURIComponent(effectiveWorkspaceId)}`
    : "";
  const webhookUrl =
    effectiveWorkspaceId && appOrigin
      ? `${String(appOrigin).replace(/\/$/, "")}/api/webhooks/resend/${encodeURIComponent(effectiveWorkspaceId)}`
      : null;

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
      setApiKey("");
      setWebhookSecret("");
      setRevealed(false);
    }
  }

  function save(event) {
    event.preventDefault();
    perform("save", async () => {
      const data = await request(`/api/settings/integrations/resend${workspaceQuery}`, "PUT", {
        apiKey,
        fromEmail,
        webhookSecret,
      });
      setConnection(data.data);
      setApiKey("");
      setWebhookSecret("");
      setRevealed(false);
      toast.success(
        data.data?.webhookConfigured
          ? "Saved. Send a test email to activate your sender."
          : "Saved. Add the webhook at your email provider, then save its signing secret.",
      );
    });
  }

  function test() {
    perform("test", async () => {
      const data = await request(`/api/settings/integrations/resend/test${workspaceQuery}`, "POST");
      setConnection((current) => ({ ...current, ...data.data }));
      toast.success(`Test email sent to ${data.data.sentTo}.`);
    });
  }

  async function disconnect() {
    await perform("disconnect", async () => {
      await request(`/api/settings/integrations/resend${workspaceQuery}`, "DELETE");
      setConnection(null);
      setApiKey("");
      setWebhookSecret("");
      setFromEmail("");
      setRevealed(false);
      toast.success("Email sender disconnected.");
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(apiKey);
      toast.success("Key copied.");
    } catch {
      toast.error("Copy is unavailable. Select the key and copy it manually.");
    }
  }

  async function copyWebhookUrl() {
    if (!webhookUrl) return;
    try {
      await navigator.clipboard.writeText(webhookUrl);
      toast.success("Webhook URL copied.");
    } catch {
      toast.error("Copy is unavailable. Select the URL and copy it manually.");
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
        name="Email sender"
        description={
          connection?.fromEmail
            ? `${connection.fromEmail} · Confirmation, broadcast, and automation email.`
            : "Connect your provider to send confirmation, broadcast, and automation email."
        }
        logoNode={
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-product-bg-inset text-product-text-secondary">
            <HugeiconsIcon icon={Mail01Icon} size={18} aria-hidden="true" />
          </span>
        }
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
            {connection ? "Manage email sender" : "Connect your email sender"}
          </SheetTitle>
          <SheetDescription>
            Use your verified provider account for waitlist email. Resend is currently supported.
          </SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto px-6 pb-6">
          <div className="grid gap-6 pt-2">
            {webhookUrl ? (
              <Alert>
                <AlertTitle>Webhook endpoint</AlertTitle>
                <AlertDescription>
                  <div className="mt-1 grid gap-2.5 [&_input]:font-mono [&_input]:text-caption">
                    <p className="m-0 leading-relaxed">
                      Subscribe to <code>email.bounced</code> and <code>email.complained</code>.
                    </p>
                    <InputGroup className="h-10">
                      <InputGroupInput aria-label="Webhook URL" readOnly value={webhookUrl} />
                      {canManage ? (
                        <InputGroupAddon align="inline-end">
                          <InputGroupButton
                            size="icon-xs"
                            aria-label="Copy webhook URL"
                            onClick={copyWebhookUrl}
                          >
                            <HugeiconsIcon icon={Copy01Icon} size={16} aria-hidden="true" />
                          </InputGroupButton>
                        </InputGroupAddon>
                      ) : null}
                    </InputGroup>
                  </div>
                </AlertDescription>
              </Alert>
            ) : null}

            {canManage ? (
              <form onSubmit={save} className="grid gap-4 [&>button]:justify-self-start">
                <div className="grid gap-1.5 [&_input]:font-mono [&_input]:text-caption">
                  <Label htmlFor="resend-api-key">Email provider sending API key</Label>
                  <InputGroup className="h-10">
                    <InputGroupInput
                      id="resend-api-key"
                      type={revealed ? "text" : "password"}
                      autoComplete="new-password"
                      spellCheck="false"
                      value={apiKey}
                      onChange={(event) => setApiKey(event.target.value)}
                      placeholder={connection ? "Saved key · enter a replacement" : "re_…"}
                      required={!connection}
                      maxLength={512}
                      disabled={Boolean(busy)}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        size="icon-xs"
                        aria-label={revealed ? "Hide API key" : "Show API key"}
                        aria-pressed={revealed}
                        onClick={() => setRevealed(!revealed)}
                        disabled={!apiKey || Boolean(busy)}
                      >
                        {revealed ? (
                          <HugeiconsIcon icon={ViewOffIcon} size={16} aria-hidden="true" />
                        ) : (
                          <HugeiconsIcon icon={ViewIcon} size={16} aria-hidden="true" />
                        )}
                      </InputGroupButton>
                      <InputGroupButton
                        size="icon-xs"
                        aria-label="Copy entered API key"
                        disabled={!apiKey || Boolean(busy)}
                        onClick={copy}
                      >
                        <HugeiconsIcon icon={Copy01Icon} size={16} aria-hidden="true" />
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="resend-sender-email">Sender email</Label>
                  <Input
                    id="resend-sender-email"
                    type="email"
                    autoComplete="email"
                    value={fromEmail}
                    onChange={(event) => setFromEmail(event.target.value)}
                    placeholder="hello@example.com"
                    required
                    disabled={Boolean(busy)}
                  />
                </div>

                <div className="grid gap-1.5 [&_input]:font-mono [&_input]:text-caption">
                  <Label htmlFor="resend-webhook-secret">Webhook signing secret</Label>
                  <Input
                    id="resend-webhook-secret"
                    type="password"
                    autoComplete="off"
                    spellCheck="false"
                    value={webhookSecret}
                    onChange={(event) => setWebhookSecret(event.target.value)}
                    placeholder={
                      connection?.webhookConfigured
                        ? "Saved secret · enter a replacement"
                        : "whsec_…"
                    }
                    maxLength={512}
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
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={Boolean(busy) || !connection.webhookConfigured}
                    onClick={test}
                  >
                    {busy === "test" ? <Spinner className="mr-1.5" /> : null}
                    {busy === "test"
                      ? "Sending…"
                      : accountEmail
                        ? `Send test email (${accountEmail})`
                        : "Send test email"}
                  </Button>
                </div>

                <Separator />
                <div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setConfirmDisconnectOpen(true)}
                    disabled={Boolean(busy)}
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
        title="Disconnect email sender?"
        description="Waitlists with their own sender keep using it; other subscriber mail pauses until a sender is connected."
        confirmLabel="Disconnect sender"
        pendingLabel="Disconnecting…"
        onConfirm={disconnect}
      />
    </Sheet>
  );
}
