"use client";

import { Mail01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

function statusMeta(sender, legacyResend) {
  const active = sender || legacyResend;
  if (!active) return { label: null, tone: "neutral" };
  if (active.status === "CONNECTED") return { label: "Connected", tone: "connected" };
  if (active.status === "NEEDS_ATTENTION") return { label: "Needs attention", tone: "danger" };
  return { label: "Needs test", tone: "neutral" };
}

function cardDescription(sender, legacyResend) {
  if (sender?.fromEmail) {
    const label = sender.providerName || sender.toolkitSlug || "Connected provider";
    return `Sending via ${label} · ${sender.fromEmail}`;
  }
  if (legacyResend?.fromEmail) {
    return `Sending via legacy Resend key · ${legacyResend.fromEmail}`;
  }
  return "Choose Resend, Postmark, SendGrid, Brevo, or Loops to send subscriber emails and verifications.";
}

export function EmailSenderSettings({
  workspaceId,
  accountEmail = "",
  canManage,
  initialSummary = null,
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  const [sender, setSender] = useState(initialSummary?.sender || null);
  const [legacyResend, setLegacyResend] = useState(initialSummary?.legacyResend || null);
  const [eligibleConnections, setEligibleConnections] = useState([]);

  const [connectionId, setConnectionId] = useState(initialSummary?.sender?.connectionId || "");
  const [fromEmail, setFromEmail] = useState(initialSummary?.sender?.fromEmail || "");
  const [transactionalId, setTransactionalId] = useState(
    initialSummary?.sender?.transactionalId || "",
  );
  const [transactionalStream, setTransactionalStream] = useState(
    initialSummary?.sender?.transactionalStream || "",
  );
  const [broadcastStream, setBroadcastStream] = useState(
    initialSummary?.sender?.broadcastStream || "",
  );
  const [testTo, setTestTo] = useState(accountEmail || "");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    setSender(initialSummary?.sender || null);
    setLegacyResend(initialSummary?.legacyResend || null);
  }, [initialSummary]);

  const loadSettings = useCallback(
    async ({ preserveFormError = false } = {}) => {
      setLoading(true);
      setLoadError("");
      try {
        const response = await fetch(
          `/api/settings/integrations/email-sender?workspaceId=${encodeURIComponent(workspaceId)}`,
          { cache: "no-store" },
        );
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(body?.error || "Could not load email sender settings.");
        }
        const nextSender = body?.data?.sender || null;
        const nextLegacy = body?.data?.legacyResend || null;
        const nextConnections = Array.isArray(body?.data?.eligibleConnections)
          ? body.data.eligibleConnections
          : [];
        setSender(nextSender);
        setLegacyResend(nextLegacy);
        setEligibleConnections(nextConnections);
        setConnectionId((current) => {
          if (
            nextSender?.connectionId &&
            nextConnections.some((c) => c.id === nextSender.connectionId)
          ) {
            return nextSender.connectionId;
          }
          if (current && nextConnections.some((c) => c.id === current)) return current;
          return nextConnections[0]?.id || "";
        });
        setFromEmail(nextSender?.fromEmail || "");
        setTransactionalId(nextSender?.transactionalId || "");
        setTransactionalStream(nextSender?.transactionalStream || "");
        setBroadcastStream(nextSender?.broadcastStream || "");
        if (!preserveFormError) setFormError("");
      } catch (error) {
        setLoadError(error?.message || "Could not load email sender settings.");
      } finally {
        setLoading(false);
      }
    },
    [workspaceId],
  );

  useEffect(() => {
    if (open) void loadSettings();
  }, [open, loadSettings]);

  const selectedConnection = useMemo(
    () => eligibleConnections.find((item) => item.id === connectionId) || null,
    [eligibleConnections, connectionId],
  );
  const selectedToolkit = selectedConnection?.toolkitSlug || "";
  const isLoops = selectedToolkit === "loops_so";
  const isPostmark = selectedToolkit === "postmark";
  const hasActiveSavedConnection = Boolean(
    sender?.connectionId && eligibleConnections.some((item) => item.id === sender.connectionId),
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!sender) return Boolean(connectionId || fromEmail.trim());
    return (
      connectionId !== (sender.connectionId || "") ||
      fromEmail.trim() !== (sender.fromEmail || "") ||
      (isLoops && transactionalId.trim() !== (sender.transactionalId || "")) ||
      (isPostmark &&
        (transactionalStream.trim() !== (sender.transactionalStream || "") ||
          broadcastStream.trim() !== (sender.broadcastStream || "")))
    );
  }, [
    broadcastStream,
    connectionId,
    fromEmail,
    isLoops,
    isPostmark,
    sender,
    transactionalId,
    transactionalStream,
  ]);

  const pill = statusMeta(sender, legacyResend);
  const description = cardDescription(sender, legacyResend);

  async function handleSave(event) {
    event.preventDefault();
    if (!canManage || !connectionId) return;
    setSaving(true);
    setFormError("");
    try {
      const response = await fetch(
        `/api/settings/integrations/email-sender?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            connectionId,
            fromEmail: fromEmail.trim(),
            ...(isLoops ? { transactionalId: transactionalId.trim() } : {}),
            ...(isPostmark
              ? {
                  transactionalStream: transactionalStream.trim(),
                  broadcastStream: broadcastStream.trim(),
                }
              : {}),
          }),
        },
      );
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFormError(body?.error || "Could not save email sender settings.");
        return;
      }
      setSender(body.data);
      toast.success("Email sender saved. Send a test email to activate it.");
      router.refresh();
    } catch {
      setFormError("Could not save email sender settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    if (!canManage || !sender || hasUnsavedChanges) return;
    setTesting(true);
    setFormError("");
    try {
      const response = await fetch(
        `/api/settings/integrations/email-sender/test?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: testTo.trim() || accountEmail,
            ...(sender.updatedAt ? { expectedUpdatedAt: sender.updatedAt } : {}),
          }),
        },
      );
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = body?.error || "Test email failed.";
        await loadSettings({ preserveFormError: true });
        setFormError(message);
        router.refresh();
        return;
      }
      setSender((current) =>
        current
          ? {
              ...current,
              status: "CONNECTED",
              lastTestedAt: body?.data?.lastTestedAt || new Date().toISOString(),
              updatedAt: body?.data?.updatedAt || current.updatedAt,
              lastErrorCode: null,
            }
          : current,
      );
      toast.success(`Test email sent to ${body?.data?.sentTo || testTo || accountEmail}.`);
      router.refresh();
    } catch {
      setFormError("Test email failed. Please try again.");
    } finally {
      setTesting(false);
    }
  }

  async function handleRemove() {
    if (!canManage) return;
    setRemoving(true);
    setFormError("");
    try {
      const response = await fetch(
        `/api/settings/integrations/email-sender?workspaceId=${encodeURIComponent(workspaceId)}`,
        { method: "DELETE" },
      );
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFormError(body?.error || "Could not remove email sender.");
        return;
      }
      setSender(null);
      setFromEmail("");
      setTransactionalId("");
      setTransactionalStream("");
      setBroadcastStream("");
      setConfirmRemoveOpen(false);
      toast.success("Email sender removed.");
      router.refresh();
    } catch {
      setFormError("Could not remove email sender.");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <IntegrationGridCard
          name="Email sender"
          description={description}
          logoNode={
            <span
              className="grid size-8 shrink-0 place-items-center rounded-md bg-product-bg-inset text-product-text-primary"
              aria-hidden="true"
            >
              <HugeiconsIcon icon={Mail01Icon} size={18} />
            </span>
          }
          status={pill.label}
          statusTone={pill.tone}
          action={
            <SheetTrigger render={<Button variant="outline" size="sm" />}>
              {sender || legacyResend ? "Manage" : canManage ? "Configure" : "View"}
            </SheetTrigger>
          }
        />
        <SheetContent className="sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Email sender</SheetTitle>
            <SheetDescription>
              Select a connected provider to send verification emails, receipts, automations, and
              broadcasts using your own account and sending limits.
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-4 overflow-y-auto px-6 pb-6">
            {loading ? (
              <p
                className="m-0 flex items-center gap-2 text-sm text-product-text-secondary"
                role="status"
              >
                <Spinner />
                Loading email sender settings…
              </p>
            ) : null}

            {loadError ? (
              <Alert variant="destructive">
                <AlertTitle>Could not load email sender settings</AlertTitle>
                <AlertDescription>
                  <div className="grid justify-items-start gap-2">
                    <span>{loadError}</span>
                    <Button variant="outline" size="sm" onClick={() => void loadSettings()}>
                      Try again
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            ) : null}

            {!sender && legacyResend ? (
              <Alert>
                <AlertTitle>Legacy Resend key active</AlertTitle>
                <AlertDescription>
                  Your workspace is currently sending via a saved Resend API key (
                  {legacyResend.fromEmail}). You can keep using it, or select a connected provider
                  below to switch.
                </AlertDescription>
              </Alert>
            ) : null}

            {sender?.status === "NEEDS_ATTENTION" ? (
              <Alert variant="destructive">
                <AlertTitle>Email sender needs attention</AlertTitle>
                <AlertDescription>
                  {sender.lastErrorCode === "CONNECTION_DISCONNECTED"
                    ? "The linked provider account was disconnected. Reconnect it and save again."
                    : "The last test or delivery failed. Verify your settings and run a test email."}
                </AlertDescription>
              </Alert>
            ) : null}

            {sender?.status === "NEEDS_TEST" ? (
              <Alert>
                <AlertTitle>Test required before sending</AlertTitle>
                <AlertDescription>
                  A passing test email is required before verification emails, receipts,
                  automations, or broadcasts can use this sender.
                </AlertDescription>
              </Alert>
            ) : null}

            {!loading && eligibleConnections.length === 0 ? (
              <Alert>
                <AlertTitle>No email provider connected yet</AlertTitle>
                <AlertDescription>
                  Connect Resend, Postmark, SendGrid, Brevo, or Loops in the integrations grid
                  first, then return here to select it as your workspace email sender.
                </AlertDescription>
              </Alert>
            ) : null}

            {formError ? (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            {eligibleConnections.length > 0 ? (
              <form className="grid gap-4" onSubmit={handleSave}>
                <div className="grid gap-1.5">
                  <Label htmlFor="email-sender-connection">Connected provider</Label>
                  <Select
                    value={connectionId}
                    onValueChange={(value) => {
                      if (value) setConnectionId(value);
                    }}
                    disabled={!canManage || saving || testing}
                  >
                    <SelectTrigger id="email-sender-connection" className="w-full">
                      <SelectValue placeholder="Choose a provider">
                        {selectedConnection
                          ? `${selectedConnection.providerName}${selectedConnection.accountLabel ? ` · ${selectedConnection.accountLabel}` : ""}`
                          : "Choose a provider"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent align="start">
                      {eligibleConnections.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.providerName}
                          {item.accountLabel ? ` · ${item.accountLabel}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="email-sender-from">
                    {isLoops ? "Reply-to email" : "From email"}
                  </Label>
                  <Input
                    id="email-sender-from"
                    type="email"
                    required
                    value={fromEmail}
                    onChange={(event) => setFromEmail(event.target.value)}
                    placeholder="hello@yourdomain.com"
                    disabled={!canManage || saving || testing}
                  />
                  {isLoops ? (
                    <p className="m-0 text-xs text-product-text-secondary">
                      Loops sends from the address configured on your transactional template and
                      uses this address for replies.
                    </p>
                  ) : (
                    <p className="m-0 text-xs text-product-text-secondary">
                      Use a sender address verified in your connected provider account.
                    </p>
                  )}
                </div>

                {isLoops ? (
                  <div className="grid gap-1.5">
                    <Label htmlFor="email-sender-loops-template">Transactional template ID</Label>
                    <Input
                      id="email-sender-loops-template"
                      required
                      value={transactionalId}
                      onChange={(event) => setTransactionalId(event.target.value)}
                      placeholder="cm..."
                      disabled={!canManage || saving || testing}
                    />
                    <p className="m-0 text-xs text-product-text-secondary">
                      Create a transactional template in your Loops account using{" "}
                      <code className="font-mono">{`{data.subject}`}</code>,{" "}
                      <code className="font-mono">{`{data.paragraphs}`}</code>,{" "}
                      <code className="font-mono">{`{data.links}`}</code>, and{" "}
                      <code className="font-mono">{`{data.replyTo}`}</code>. Loops sends
                      transactional subscriber emails (verifications, receipts, and offboarding);
                      broadcasts and marketing automations require Resend, Postmark, SendGrid, or
                      Brevo.
                    </p>
                  </div>
                ) : null}

                {isPostmark ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="grid gap-1.5">
                      <Label htmlFor="email-sender-postmark-tx">Transactional stream</Label>
                      <Input
                        id="email-sender-postmark-tx"
                        value={transactionalStream}
                        onChange={(event) => setTransactionalStream(event.target.value)}
                        placeholder="outbound"
                        disabled={!canManage || saving || testing}
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="email-sender-postmark-bc">Broadcast stream</Label>
                      <Input
                        id="email-sender-postmark-bc"
                        value={broadcastStream}
                        onChange={(event) => setBroadcastStream(event.target.value)}
                        placeholder="broadcast"
                        disabled={!canManage || saving || testing}
                      />
                    </div>
                  </div>
                ) : null}

                {canManage ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" disabled={saving || testing || !connectionId}>
                      {saving ? "Saving…" : "Save sender"}
                    </Button>
                  </div>
                ) : null}
              </form>
            ) : null}

            {sender && canManage ? (
              <>
                <Separator />
                <div className="grid gap-3">
                  <div className="grid gap-1.5">
                    <Label htmlFor="email-sender-test-to">Test recipient</Label>
                    <Input
                      id="email-sender-test-to"
                      type="email"
                      value={testTo}
                      onChange={(event) => setTestTo(event.target.value)}
                      placeholder={accountEmail || "you@yourdomain.com"}
                      disabled={testing || saving || !hasActiveSavedConnection}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={
                        testing ||
                        saving ||
                        removing ||
                        hasUnsavedChanges ||
                        !hasActiveSavedConnection
                      }
                      onClick={() => void handleTest()}
                    >
                      {testing ? "Sending test…" : "Send test email"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={saving || testing || removing}
                      onClick={() => setConfirmRemoveOpen(true)}
                    >
                      Remove sender
                    </Button>
                    {sender.lastTestedAt ? (
                      <span className="text-xs text-product-text-secondary">
                        Last tested {new Date(sender.lastTestedAt).toLocaleString()}
                      </span>
                    ) : null}
                  </div>
                  {!hasActiveSavedConnection ? (
                    <p className="m-0 text-xs text-product-text-secondary">
                      Reconnect the linked email provider to test, or remove this sender.
                    </p>
                  ) : hasUnsavedChanges ? (
                    <p className="m-0 text-xs text-product-text-secondary">
                      Save your changes before running a test email.
                    </p>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmRemoveOpen}
        onOpenChange={setConfirmRemoveOpen}
        title="Remove workspace email sender?"
        description="Waitlyze will stop using this connected provider for subscriber verifications, receipts, automations, and broadcasts. Your provider account remains connected in Integrations."
        confirmLabel="Remove sender"
        pendingLabel="Removing…"
        variant="destructive"
        onConfirm={handleRemove}
      />
    </>
  );
}
