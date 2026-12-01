"use client";

import { Copy01Icon, Loading03Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

import { IntegrationGridCard } from "./integration-grid-card";

export function ResendIntegration({
  workspaceId,
  initialConnection,
  accountEmail,
  canManage,
  appOrigin,
  logo,
}) {
  const [connection, setConnection] = useState(initialConnection);
  const [open, setOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [fromEmail, setFromEmail] = useState(initialConnection?.fromEmail || "");
  const [busy, setBusy] = useState("");
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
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
    if (!response.ok)
      throw new Error(data.error || "The request could not be completed. Try again.");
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
      setConfirmDisconnect(false);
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
          ? "Saved. Send a test email to activate Resend."
          : "Saved. Add the webhook in Resend, then save its signing secret.",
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
  function disconnect() {
    perform("disconnect", async () => {
      await request(`/api/settings/integrations/resend${workspaceQuery}`, "DELETE");
      setConnection(null);
      setApiKey("");
      setWebhookSecret("");
      setFromEmail("");
      setConfirmDisconnect(false);
      toast.success("Resend disconnected.");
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
        name="Resend"
        description={
          connection?.fromEmail
            ? `${connection.fromEmail} · Confirmation, broadcast, and automation email.`
            : "Send confirmation, broadcast, and automation email from your domain."
        }
        logo="/integrations/resend.svg"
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
          <SheetTitle>{connection ? "Manage Resend" : "Connect Resend"}</SheetTitle>
          <SheetDescription>
            Send confirmation email and Pro campaigns from your verified domain.
          </SheetDescription>
        </SheetHeader>
        <div className="p-6 pt-0">
          <div className="grid gap-7 pt-6">
            {webhookUrl && (
              <div className="grid gap-2.5 rounded-lg border border-product-bg-inset bg-product-bg-inset px-4 py-3.5 [&_input]:font-mono [&_input]:text-caption">
                <p className="m-0 text-caption leading-relaxed text-product-text-secondary">
                  <strong className="text-product-text-primary">Webhook endpoint</strong> - add this
                  URL in your Resend account and subscribe to <code>email.bounced</code> and{" "}
                  <code>email.complained</code>. Copy the signing secret Resend shows you and save
                  it below.
                </p>
                <InputGroup className="h-10">
                  <InputGroupInput aria-label="Webhook URL" readOnly value={webhookUrl} />
                  {canManage && (
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        size="icon-xs"
                        aria-label="Copy webhook URL"
                        onClick={copyWebhookUrl}
                      >
                        <HugeiconsIcon icon={Copy01Icon} size={16} aria-hidden="true" />
                      </InputGroupButton>
                    </InputGroupAddon>
                  )}
                </InputGroup>
              </div>
            )}
            {canManage ? (
              <form onSubmit={save} className="grid gap-3.5 [&>button]:justify-self-start">
                <div className="product-field [&_input]:font-mono [&_input]:text-caption">
                  <label htmlFor="resend-api-key">
                    <span>Sending API key</span>
                  </label>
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
                {connection && (
                  <p className="mb-4! text-sm leading-relaxed text-product-text-secondary">
                    Your saved key stays encrypted and cannot be viewed or copied.
                  </p>
                )}
                <label className="product-field" htmlFor="resend-sender-email">
                  <span>Sender email</span>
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
                </label>
                <label className="product-field" htmlFor="resend-webhook-secret">
                  <span>Webhook signing secret</span>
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
                </label>
                {connection && !connection.webhookConfigured && (
                  <p className="mb-4! text-sm leading-relaxed text-product-text-secondary">
                    Save the signing secret before testing or sending waitlist email.
                  </p>
                )}
                <Button type="submit" disabled={Boolean(busy)}>
                  {busy === "save" && (
                    <HugeiconsIcon
                      icon={Loading03Icon}
                      className="animate-spin motion-reduce:animate-none"
                      size={16}
                      aria-hidden="true"
                    />
                  )}
                  {busy === "save" ? "Saving…" : connection ? "Save changes" : "Save connection"}
                </Button>
              </form>
            ) : (
              <p>Only workspace owners and admins can change this connection.</p>
            )}
            {canManage && connection && (
              <div className="grid gap-3 [&>button]:justify-self-start">
                <p className="mb-4! text-sm leading-relaxed text-product-text-secondary">
                  Tests go to {accountEmail}. After saving the webhook signing secret, test this
                  connection before sending waitlist email.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  disabled={Boolean(busy) || !connection.webhookConfigured}
                  onClick={test}
                >
                  {busy === "test" ? "Sending…" : "Send test email"}
                </Button>
              </div>
            )}
            {canManage && connection && (
              <div className="grid gap-3 [&>div]:flex [&>div]:gap-3">
                {confirmDisconnect ? (
                  <>
                    <p className="text-sm">
                      Disconnect Resend? Waitlists with their own sender keep using it; other
                      subscriber mail pauses until a sender is connected.
                    </p>
                    <div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setConfirmDisconnect(false)}
                        disabled={Boolean(busy)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={disconnect}
                        disabled={Boolean(busy)}
                      >
                        {busy === "disconnect" ? "Disconnecting…" : "Disconnect Resend"}
                      </Button>
                    </div>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setConfirmDisconnect(true)}
                    disabled={Boolean(busy)}
                  >
                    Disconnect
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
