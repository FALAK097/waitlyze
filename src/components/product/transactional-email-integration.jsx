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
import { formatProductDate } from "@/lib/product-date.mjs";

import { IntegrationGridCard } from "./integration-grid-card";

export function TransactionalEmailIntegration({ workspaceId, meta, initialConnection, canManage }) {
  const [connection, setConnection] = useState(initialConnection || null);
  const [open, setOpen] = useState(false);
  const [apiToken, setApiToken] = useState("");
  const [fromEmail, setFromEmail] = useState(initialConnection?.fromEmail || "");
  const [messageStream, setMessageStream] = useState(
    initialConnection?.messageStream || "outbound",
  );
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const query = `?workspaceId=${encodeURIComponent(workspaceId)}`;
  const endpoint = `/api/settings/integrations/transactional-email/${encodeURIComponent(meta.slug)}`;

  async function request(method, body) {
    const response = await fetch(`${endpoint}${query}`, {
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
      const payload = {
        apiToken,
        fromEmail,
        ...(meta.hasMessageStream ? { messageStream } : {}),
      };
      const result = await request("PUT", payload);
      setConnection(result.data);
      setApiToken("");
      toast.success(`${meta.label} saved. Send a test to activate it.`);
    });
  }

  function test() {
    perform("test", async () => {
      const response = await fetch(`${endpoint}/test${query}`, { method: "POST" });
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
      setApiToken("");
      setFromEmail("");
      setMessageStream("outbound");
      setConfirmDisconnect(false);
      toast.success(`${meta.label} disconnected.`);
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
        name={meta.label}
        description={
          connection?.fromEmail ? `${connection.fromEmail} · ${meta.description}` : meta.description
        }
        logo={meta.logo}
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
          <SheetTitle>{connection ? `Manage ${meta.label}` : `Connect ${meta.label}`}</SheetTitle>
          <SheetDescription>
            Provide a verified sender address and {meta.label} {meta.tokenLabel.toLowerCase()} for
            transactional signup confirmations. Your credential is encrypted and never shown again.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-5 overflow-y-auto px-6 pb-6">
          {error ? (
            <p role="alert" className="m-0 text-sm text-product-danger-text">
              {error}
            </p>
          ) : null}
          {connection ? (
            <div className="rounded-lg border border-product-border-subtle bg-product-bg-inset p-3.5">
              <p className="m-0 text-sm font-medium text-product-text-primary">
                {connection.status === "CONNECTED"
                  ? "Connected"
                  : connection.status === "NEEDS_TEST"
                    ? "Saved · awaiting test"
                    : "Needs attention"}
              </p>
              <p className="mt-1 mb-0 text-xs text-product-text-secondary">
                {connection.lastTestedAt
                  ? `Last tested ${formatProductDate(connection.lastTestedAt)}`
                  : "Not tested yet"}
                {connection.lastErrorCode ? ` · ${connection.lastErrorCode}` : ""}
              </p>
            </div>
          ) : null}
          {canManage ? (
            <form onSubmit={save} className="grid gap-3">
              <label
                className="grid gap-1.5 text-sm font-medium"
                htmlFor={`${meta.slug}-email-token`}
              >
                {meta.tokenLabel}
                <Input
                  id={`${meta.slug}-email-token`}
                  name="apiToken"
                  type="password"
                  value={apiToken}
                  onChange={(event) => setApiToken(event.target.value)}
                  placeholder={
                    connection
                      ? `Saved ${meta.tokenLabel.toLowerCase()} · enter a replacement`
                      : meta.tokenPlaceholder
                  }
                  autoComplete="new-password"
                  spellCheck="false"
                  required={!connection}
                  maxLength={512}
                  disabled={Boolean(busy)}
                />
              </label>
              <label
                className="grid gap-1.5 text-sm font-medium"
                htmlFor={`${meta.slug}-email-sender`}
              >
                Sender email
                <Input
                  id={`${meta.slug}-email-sender`}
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
              {meta.hasMessageStream ? (
                <label
                  className="grid gap-1.5 text-sm font-medium"
                  htmlFor={`${meta.slug}-message-stream`}
                >
                  Message stream ID
                  <Input
                    id={`${meta.slug}-message-stream`}
                    name="messageStream"
                    value={messageStream}
                    onChange={(event) => setMessageStream(event.target.value)}
                    placeholder="outbound"
                    autoComplete="off"
                    maxLength={64}
                    disabled={Boolean(busy)}
                  />
                </label>
              ) : null}
              <Button type="submit" className="justify-self-start" disabled={Boolean(busy)}>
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
