"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const choices = [
  ["MILESTONE_COUNTS", "Milestone counts (1, 10, 100, 1,000)"],
  ["VERIFIED_SIGNUP", "Every verified signup"],
  ["REWARD_TIER_UNLOCKED", "Reward tier unlocked"],
];

export const CHAT_CHANNELS = [
  {
    provider: "SLACK",
    slug: "slack",
    name: "Slack",
    description: "Send signup and milestone notifications to a Slack channel.",
    sheetDescription: "Post signup updates to a Slack channel using an incoming webhook.",
    placeholder: "https://hooks.slack.com/services/…",
    logo: "/integrations/slack.svg",
  },
  {
    provider: "DISCORD",
    slug: "discord",
    name: "Discord",
    description: "Send signup and milestone notifications to your Discord server.",
    sheetDescription: "Post signup updates to a Discord channel or thread using a webhook.",
    placeholder: "https://discord.com/api/webhooks/…",
    logo: "/integrations/discord.svg",
  },
  {
    provider: "TEAMS",
    slug: "teams",
    name: "Microsoft Teams",
    description: "Post signup milestones and reward alerts to a Microsoft Teams channel.",
    sheetDescription: "Connect a Microsoft Teams incoming webhook or Teams Workflows URL.",
    placeholder: "https://…webhook.office.com/webhookb2/…",
    logo: "/integrations/teams.svg",
  },
  {
    provider: "GOOGLE_CHAT",
    slug: "google_chat",
    name: "Google Chat",
    description: "Deliver signup and milestone updates to a Google Workspace Chat space.",
    sheetDescription:
      "Create an incoming webhook in your Google Chat space settings and paste its URL.",
    placeholder: "https://chat.googleapis.com/v1/spaces/…/messages?key=…&token=…",
    logo: "/integrations/google-chat.svg",
  },
  {
    provider: "TELEGRAM",
    slug: "telegram",
    name: "Telegram",
    description: "Send instant launch updates to a Telegram group, channel, or topic.",
    sheetDescription:
      "Provide a BotFather bot token and target chat ID. Credentials are encrypted and never displayed again.",
    placeholder: "123456789:ABCdefGHIjklMNOpqrSTUvwxYZ…",
    logo: "/integrations/telegram.svg",
  },
];

async function safeReadJson(response, defaultError = "Request failed") {
  const text = await response.text().catch(() => "");
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {}
  if (!response.ok) {
    throw new Error(data?.error || defaultError);
  }
  return data;
}

function useChannel(endpoint, initialRecord = undefined) {
  const [record, setRecord] = useState(initialRecord ?? null);
  const [url, setUrl] = useState("");
  const [botToken, setBotToken] = useState("");
  const [chatId, setChatId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [triggers, setTriggers] = useState(initialRecord?.triggers || ["MILESTONE_COUNTS"]);
  const [loading, setLoading] = useState(initialRecord === undefined);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  useEffect(() => {
    if (initialRecord !== undefined) return;
    const controller = new AbortController();
    fetch(endpoint, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await safeReadJson(response, "Could not load this channel.");
        return body;
      })
      .then((body) => {
        if (controller.signal.aborted || !body) return null;
        setRecord(body.data);
        setTriggers(body.data?.triggers || ["MILESTONE_COUNTS"]);
        return null;
      })
      .catch((failure) => {
        if (!controller.signal.aborted && failure.name !== "AbortError")
          setError(failure.message || "Could not load this channel.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [endpoint, initialRecord]);

  async function request(method, body) {
    setBusy(true);
    try {
      const response = await fetch(endpoint, {
        method,
        ...(body
          ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
          : {}),
      });
      const result = await safeReadJson(response, "Could not update this channel.");
      if (method === "DELETE") {
        setRecord(null);
        setTriggers(["MILESTONE_COUNTS"]);
        setConfirmDisconnect(false);
      } else {
        setRecord((previous) => ({
          ...previous,
          ...result?.data,
          lastErrorCode: result?.data?.lastErrorCode ?? null,
        }));
      }
      if (method === "PUT") {
        setUrl("");
        setBotToken("");
        setChatId("");
        setTopicId("");
      }
      toast.success(
        method === "POST"
          ? "Test message sent. Channel connected."
          : method === "DELETE"
            ? "Channel disconnected."
            : "Channel settings saved. Send a test to activate it.",
      );
    } catch (failure) {
      toast.error(failure.message || "Please try again.");
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        const refreshed = await safeReadJson(response, "").catch(() => null);
        if (refreshed?.data) setRecord(refreshed.data);
      } catch {
        /* Keep the last known status when offline. */
      }
    } finally {
      setBusy(false);
    }
  }

  return {
    record,
    url,
    setUrl,
    botToken,
    setBotToken,
    chatId,
    setChatId,
    topicId,
    setTopicId,
    triggers,
    setTriggers,
    loading,
    error,
    busy,
    confirmDisconnect,
    setConfirmDisconnect,
    request,
  };
}

function buildTelegramWebhookUrl(botToken, chatId, topicId) {
  const cleanToken = botToken.trim().replace(/^bot/i, "");
  const cleanChatId = chatId.trim();
  const cleanTopicId = topicId.trim();
  const endpoint = new URL(
    `https://api.telegram.org/bot${encodeURIComponent(cleanToken)}/sendMessage`,
  );
  endpoint.searchParams.set("chat_id", cleanChatId);
  if (cleanTopicId) endpoint.searchParams.set("message_thread_id", cleanTopicId);
  return endpoint.toString();
}

export function ChatChannelCard({ waitListId, meta, canManage, initialRecord }) {
  const [open, setOpen] = useState(false);
  const endpoint = `/api/wait-lists/${encodeURIComponent(waitListId)}/notifications/${meta.slug}`;
  const {
    record,
    url,
    setUrl,
    botToken,
    setBotToken,
    chatId,
    setChatId,
    topicId,
    setTopicId,
    triggers,
    setTriggers,
    error,
    busy,
    confirmDisconnect,
    setConfirmDisconnect,
    request,
  } = useChannel(endpoint, initialRecord);

  function changeOpen(next) {
    if (busy) return;
    setOpen(next);
    if (!next) {
      setConfirmDisconnect(false);
      if (!record) {
        setUrl("");
        setBotToken("");
        setChatId("");
        setTopicId("");
      }
    }
  }

  const statusLabel =
    record?.status === "CONNECTED"
      ? "Connected"
      : record?.status === "NEEDS_TEST"
        ? "Needs test"
        : record?.status === "NEEDS_ATTENTION"
          ? "Needs attention"
          : null;
  const statusTone =
    record?.status === "CONNECTED"
      ? "connected"
      : record?.status === "NEEDS_ATTENTION"
        ? "danger"
        : "neutral";

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <IntegrationGridCard
        name={meta.name}
        description={meta.description}
        logo={meta.logo}
        status={statusLabel}
        statusTone={statusTone}
        action={
          <SheetTrigger render={<Button variant="outline" size="sm" />}>
            {canManage ? (record ? "Manage" : "Connect") : "View"}
          </SheetTrigger>
        }
      />
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{record ? `Manage ${meta.name}` : `Connect ${meta.name}`}</SheetTitle>
          <SheetDescription>{meta.sheetDescription}</SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto px-6 pb-6">
          <div className="grid gap-6">
            {error ? (
              <p role="alert" className="text-sm text-product-danger-text">
                {error}
              </p>
            ) : null}

            {record && (
              <div className="rounded-lg border border-product-border-subtle bg-product-bg-inset p-4">
                <p className="m-0 text-sm font-medium text-product-text-primary">
                  {record.status === "CONNECTED"
                    ? "Connected"
                    : record.status === "NEEDS_TEST"
                      ? "Saved · awaiting test"
                      : "Needs attention"}
                </p>
                <p className="mt-1 mb-0 text-sm text-product-text-secondary">
                  {record.lastTestedAt
                    ? `Last tested ${formatProductDate(record.lastTestedAt)}`
                    : "Not tested yet"}
                  {record.lastErrorCode ? ` · ${record.lastErrorCode}` : ""}
                </p>
              </div>
            )}

            {canManage ? (
              <>
                <form
                  className="grid gap-2.5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const resolvedUrl =
                      meta.provider === "TELEGRAM"
                        ? buildTelegramWebhookUrl(botToken, chatId, topicId)
                        : url;
                    request("PUT", { webhookUrl: resolvedUrl, triggers });
                  }}
                >
                  {meta.provider === "TELEGRAM" ? (
                    <>
                      <div className="grid gap-1.5">
                        <Label htmlFor="telegram-bot-token">
                          {record ? "Replace bot token" : "Bot token"}
                        </Label>
                        <Input
                          id="telegram-bot-token"
                          type="password"
                          value={botToken}
                          onChange={(event) => setBotToken(event.target.value)}
                          placeholder={meta.placeholder}
                          autoComplete="new-password"
                          spellCheck="false"
                          required
                          maxLength={160}
                          disabled={busy}
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <Label htmlFor="telegram-chat-id">Chat ID or @channel</Label>
                        <Input
                          id="telegram-chat-id"
                          value={chatId}
                          onChange={(event) => setChatId(event.target.value)}
                          placeholder="-1001234567890 or @launchchannel"
                          autoComplete="off"
                          spellCheck="false"
                          required
                          maxLength={80}
                          disabled={busy}
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <Label htmlFor="telegram-topic-id">Topic ID (optional)</Label>
                        <Input
                          id="telegram-topic-id"
                          value={topicId}
                          onChange={(event) => setTopicId(event.target.value)}
                          placeholder="Forum topic message_thread_id"
                          autoComplete="off"
                          inputMode="numeric"
                          maxLength={12}
                          disabled={busy}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="grid gap-1.5">
                      <Label htmlFor={`${meta.provider}-webhook`}>
                        {record ? "Replace webhook URL" : "Webhook URL"}
                      </Label>
                      <Input
                        id={`${meta.provider}-webhook`}
                        type="url"
                        value={url}
                        onChange={(event) => setUrl(event.target.value)}
                        placeholder={meta.placeholder}
                        autoComplete="off"
                        required
                        maxLength={2048}
                        disabled={busy}
                      />
                    </div>
                  )}
                  <p className="m-0 text-xs text-product-text-secondary">
                    Credentials are encrypted and never displayed again. Saving requires a
                    successful test message to activate delivery.
                  </p>
                  <Button
                    type="submit"
                    className="justify-self-start"
                    disabled={busy || triggers.length === 0}
                  >
                    {record ? "Save replacement" : "Save destination"}
                  </Button>
                </form>

                <fieldset
                  className="grid gap-3 border-t border-product-border-subtle pt-4"
                  disabled={busy}
                >
                  <legend className="mb-2 text-sm font-medium">Send a message for</legend>
                  {choices.map(([key, label]) => (
                    <div key={key} className="flex items-center gap-3">
                      <Checkbox
                        id={`${meta.provider}-${key}`}
                        checked={triggers.includes(key)}
                        disabled={busy}
                        onCheckedChange={(checked) =>
                          setTriggers((previous) =>
                            checked ? [...previous, key] : previous.filter((item) => item !== key),
                          )
                        }
                      />
                      <Label htmlFor={`${meta.provider}-${key}`}>{label}</Label>
                    </div>
                  ))}
                  <p className="m-0 text-xs text-product-text-secondary">
                    Choose at least one trigger. Messages never include subscriber contact details.
                  </p>
                  {record && (
                    <Button
                      variant="outline"
                      className="justify-self-start"
                      disabled={busy || triggers.length === 0}
                      onClick={() => request("PATCH", { triggers })}
                    >
                      Save triggers
                    </Button>
                  )}
                </fieldset>

                {record && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-product-border-subtle pt-4">
                    <Button variant="outline" disabled={busy} onClick={() => request("POST")}>
                      Send test
                    </Button>
                    {confirmDisconnect ? (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="destructive"
                          disabled={busy}
                          onClick={() => request("DELETE")}
                        >
                          Confirm disconnect
                        </Button>
                        <Button
                          variant="ghost"
                          disabled={busy}
                          onClick={() => setConfirmDisconnect(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => setConfirmDisconnect(true)}
                      >
                        Disconnect
                      </Button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="m-0 text-sm text-product-text-secondary">
                Only owners and admins can change notification channels.
              </p>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function ChatNotificationSettings({ waitListId, canManage, initialChannels = [] }) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {CHAT_CHANNELS.map((meta) => (
        <ChatChannelCard
          key={meta.provider}
          waitListId={waitListId}
          meta={meta}
          canManage={canManage}
          initialRecord={
            initialChannels.find((channel) => channel.provider === meta.provider) || null
          }
        />
      ))}
    </div>
  );
}
