"use client";

import { useState } from "react";
import { toast } from "sonner";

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

import { IntegrationGridCard } from "./integration-grid-card";

export function CloudflareEmailIntegration({ workspaceId, initialConnection, canManage }) {
  const [connection, setConnection] = useState(initialConnection || null);
  const [open, setOpen] = useState(false);
  const [accountId, setAccountId] = useState(initialConnection?.accountId || "");
  const [apiToken, setApiToken] = useState("");
  const [fromEmail, setFromEmail] = useState(initialConnection?.fromEmail || "");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const query = `?workspaceId=${encodeURIComponent(workspaceId)}`;

  async function request(method, body) {
    const response = await fetch(`/api/settings/integrations/cloudflare-email${query}`, {
      method,
      ...(body
        ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
        : {}),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not complete the request.");
    return data;
  }

  async function perform(action, callback) {
    setBusy(action);
    setError("");
    try {
      await callback();
    } catch (failure) {
      setError(failure.message || "Check the connection details and try again.");
    } finally {
      setBusy("");
    }
  }

  function save(event) {
    event.preventDefault();
    perform("save", async () => {
      const result = await request("PUT", { accountId, apiToken, fromEmail });
      setConnection(result.data);
      setApiToken("");
      toast.success("Cloudflare Email saved. Send a test to activate it.");
    });
  }

  function test() {
    perform("test", async () => {
      const response = await fetch(`/api/settings/integrations/cloudflare-email/test${query}`, {
        method: "POST",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The test email could not be sent.");
      setConnection((current) => ({ ...current, ...result.data }));
      toast.success(`Test email sent to ${result.data.sentTo}.`);
    });
  }

  function disconnect() {
    perform("disconnect", async () => {
      await request("DELETE");
      setConnection(null);
      setAccountId("");
      setApiToken("");
      setFromEmail("");
      setConfirmDisconnect(false);
      toast.success("Cloudflare Email disconnected.");
    });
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
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (!next) {
          setApiToken("");
          setError("");
          setConfirmDisconnect(false);
        }
      }}
    >
      <IntegrationGridCard
        name="Cloudflare Email"
        description={
          connection?.fromEmail
            ? `${connection.fromEmail} · Transactional email from Cloudflare.`
            : "Send transactional confirmation email from your Cloudflare account."
        }
        logo="/integrations/cloudflare.svg"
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
            Provide a Cloudflare account ID, API token with Email Sending permissions, and an
            onboarded sender address. Your token is encrypted and never shown again.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-5 overflow-y-auto px-6 pb-6">
          {error ? (
            <p role="alert" className="m-0 text-sm text-product-danger-text">
              {error}
            </p>
          ) : null}
          {connection ? (
            <p className="m-0 text-sm text-product-text-secondary">
              {connection.status === "CONNECTED"
                ? `Connected · last tested ${connection.lastTestedAt ? new Date(connection.lastTestedAt).toLocaleString() : "not recorded"}`
                : `${connection.status}${connection.lastErrorCode ? ` · ${connection.lastErrorCode}` : ""}`}
            </p>
          ) : null}
          {canManage ? (
            <form onSubmit={save} className="grid gap-3">
              <label className="grid gap-1.5 text-sm font-medium" htmlFor="cf-email-account">
                Cloudflare account ID
                <Input
                  id="cf-email-account"
                  name="accountId"
                  value={accountId}
                  onChange={(event) => setAccountId(event.target.value)}
                  placeholder="32-character account ID"
                  autoComplete="off"
                  required
                  maxLength={32}
                  disabled={Boolean(busy)}
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium" htmlFor="cf-email-token">
                API token
                <Input
                  id="cf-email-token"
                  name="apiToken"
                  type="password"
                  value={apiToken}
                  onChange={(event) => setApiToken(event.target.value)}
                  placeholder={connection ? "Saved token · enter a replacement" : "Paste API token"}
                  autoComplete="new-password"
                  required={!connection}
                  maxLength={512}
                  disabled={Boolean(busy)}
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium" htmlFor="cf-email-sender">
                Sender email
                <Input
                  id="cf-email-sender"
                  name="fromEmail"
                  type="email"
                  value={fromEmail}
                  onChange={(event) => setFromEmail(event.target.value)}
                  placeholder="hello@example.com"
                  autoComplete="email"
                  required
                  disabled={Boolean(busy)}
                />
              </label>
              <Button type="submit" disabled={Boolean(busy)}>
                {busy === "save" ? "Saving…" : connection ? "Save changes" : "Save connection"}
              </Button>
            </form>
          ) : (
            <p className="m-0 text-sm text-product-text-secondary">
              Only workspace owners and admins can change this connection.
            </p>
          )}

          {connection && canManage ? (
            <div className="flex flex-wrap gap-2 border-t border-product-border-subtle pt-4">
              <Button variant="outline" disabled={Boolean(busy)} onClick={test}>
                {busy === "test" ? "Sending…" : "Send test email"}
              </Button>
              {confirmDisconnect ? (
                <>
                  <Button variant="destructive" disabled={Boolean(busy)} onClick={disconnect}>
                    {busy === "disconnect" ? "Disconnecting…" : "Confirm disconnect"}
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={Boolean(busy)}
                    onClick={() => setConfirmDisconnect(false)}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <Button
                  variant="ghost"
                  disabled={Boolean(busy)}
                  onClick={() => setConfirmDisconnect(true)}
                >
                  Disconnect
                </Button>
              )}
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
