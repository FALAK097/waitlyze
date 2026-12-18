"use client";

import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  changeWorkspaceMemberRole,
  inviteWorkspaceMember,
  removeWorkspaceMember,
  resendWorkspaceInvitation,
  revokeWorkspaceInvite,
  transferWorkspaceOwnership,
} from "@/app/actions/workspace-invitations";
import { UpgradeButton } from "@/components/shared/upgrade-button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { nameInitial } from "@/lib/name-initial.mjs";
import { formatProductDate } from "@/lib/product-date.mjs";
import { cn } from "@/lib/utils";

function formatDate(value) {
  return formatProductDate(value, { includeTime: false });
}

function memberMatches(member, needle) {
  if (!needle) return true;
  return (
    (member.user.name || "").toLowerCase().includes(needle) ||
    (member.user.email || "").toLowerCase().includes(needle) ||
    member.role.toLowerCase().includes(needle) ||
    "active".includes(needle)
  );
}

function invitationMatches(invitation, needle) {
  if (!needle) return true;
  const status = invitation.status === "SEND_FAILED" ? "failed" : "pending";
  return (
    (invitation.emailNormalized || "").toLowerCase().includes(needle) ||
    invitation.role.toLowerCase().includes(needle) ||
    status.includes(needle)
  );
}

function InviteDialog({ workspaceId, canInviteAdmins, canManageBilling }) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const close = () => setInviteOpen(false);
  return (
    <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
        Invite member
      </DialogTrigger>
      <DialogContent>
        <div className="max-w-120 [&_h2]:mt-0 [&_h2]:mr-10 [&_h2]:mb-2 [&_h2]:text-xl [&_p]:mt-0 [&_p]:mb-6">
          <DialogTitle>Invite a member</DialogTitle>
          <DialogDescription>Give a teammate access to this workspace.</DialogDescription>
          <InvitationForm
            workspaceId={workspaceId}
            canInviteAdmins={canInviteAdmins}
            canManageBilling={canManageBilling}
            onComplete={close}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** The toolbar slot between search and the members table. */
function TeamToolbarSlot({
  canManage,
  secureInvitesConfigured,
  memberCount,
  memberLimit,
  canManageBilling,
  workspaceId,
  canInviteAdmins,
}) {
  if (canManage && secureInvitesConfigured && memberLimit !== null && memberCount >= memberLimit) {
    return (
      <UpgradeButton
        label="Unlock team invitations"
        feature="Workspace collaboration"
        canManageBilling={canManageBilling}
        workspaceId={workspaceId}
        size="md"
      />
    );
  }
  if (canManage && secureInvitesConfigured) {
    return (
      <InviteDialog
        workspaceId={workspaceId}
        canInviteAdmins={canInviteAdmins}
        canManageBilling={canManageBilling}
      />
    );
  }
  return canManage ? (
    <p className="m-0 text-sm text-product-text-secondary tabular-nums" role="status">
      Invitations are unavailable. Ask your administrator to configure secure invitations.
    </p>
  ) : (
    <p className="m-0 text-sm text-product-text-secondary tabular-nums">
      An owner or admin can invite teammates.
    </p>
  );
}

export function TeamAccessSettings({
  workspaceId,
  members,
  invitations,
  canManage,
  canInviteAdmins,
  canManageBilling,
  plan = "FREE",
  memberLimit = 1,
  secureInvitesConfigured,
  currentUserId,
}) {
  const [memberQuery, setMemberQuery] = useState("");
  const [requestedPage, setPage] = useState(0);
  const [rowPending, startTransition] = useTransition();
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [transferTarget, setTransferTarget] = useState(null);
  const needle = memberQuery.trim().toLowerCase();
  const matchingMembers = members.filter((member) => memberMatches(member, needle));
  const matchingInvitations = invitations.filter((invite) => invitationMatches(invite, needle));
  const matchingCount = matchingMembers.length + matchingInvitations.length;
  const pageCount = Math.max(1, Math.ceil(matchingCount / 25));
  const page = Math.min(requestedPage, pageCount - 1);
  const offset = page * 25;
  const visibleMembers = matchingMembers.slice(offset, offset + 25);
  const visibleInvitations = matchingInvitations.slice(
    Math.max(0, offset - matchingMembers.length),
    Math.max(0, offset + 25 - matchingMembers.length),
  );

  function runRowAction(operation, ...args) {
    startTransition(async () => {
      try {
        const result = await operation(...args);
        if (result?.error) toast.error(result.error);
        else if (typeof result?.success === "string") {
          toast.success(result.success);
          setRevokeTarget(null);
          setRemoveTarget(null);
          setTransferTarget(null);
        }
      } catch {
        toast.error("Could not update this workspace. Check your connection and try again.");
      }
    });
  }
  function runInvitationAction(operation, invitationId) {
    runRowAction(operation, invitationId, workspaceId);
  }
  function confirmRemove() {
    if (!removeTarget) return;
    setRemoveTarget(null);
    runRowAction(removeWorkspaceMember, removeTarget.userId, workspaceId);
  }
  function confirmRevoke() {
    if (!revokeTarget) return;
    const target = revokeTarget;
    setRevokeTarget(null);
    runInvitationAction(revokeWorkspaceInvite, target.id);
  }
  function confirmTransfer() {
    if (!transferTarget) return;
    const target = transferTarget;
    setTransferTarget(null);
    runRowAction(transferWorkspaceOwnership, target.userId, workspaceId);
  }
  function changeRole(memberUserId, role) {
    runRowAction(changeWorkspaceMemberRole, memberUserId, workspaceId, role);
  }

  return (
    <div className="grid grid-cols-1 gap-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="w-full min-w-0 basis-full sm:max-w-70 sm:flex-1 sm:basis-auto"
          role="search"
        >
          <Label className="sr-only" htmlFor="team-member-search">
            Search members
          </Label>
          <Input
            id="team-member-search"
            type="search"
            value={memberQuery}
            onChange={(event) => {
              setMemberQuery(event.target.value);
              setPage(0);
            }}
            placeholder="Search"
            autoComplete="off"
            maxLength={120}
          />
        </div>
        <TeamToolbarSlot
          canManage={canManage}
          secureInvitesConfigured={secureInvitesConfigured}
          memberCount={members.length}
          memberLimit={memberLimit}
          canManageBilling={canManageBilling}
          workspaceId={workspaceId}
          canInviteAdmins={canInviteAdmins}
        />
      </div>

      {plan === "FREE" && memberLimit !== null && members.length > memberLimit && (
        <p
          className="m-0 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 text-sm"
          role="status"
        >
          This workspace has {members.length} members but the Free plan includes 1. Existing members
          keep access; upgrade to invite or add people.
        </p>
      )}

      <section className="min-w-0" aria-labelledby="team-members-heading">
        <h3 id="team-members-heading" className="sr-only">
          Members
        </h3>
        <div
          className={[
            "relative min-w-0 max-w-full overflow-x-auto rounded-xl border border-product-border-subtle bg-product-bg-surface no-scrollbar",
            "[&_th]:px-5 [&_th]:py-4 [&_th]:text-left",
            "[&_th]:border-b [&_th]:border-product-border-subtle",
            "[&_th:first-child]:w-9/25 [&_th:nth-child(2)]:w-4/25",
            "[&_th:nth-child(3)]:w-7/50 [&_th:nth-child(4)]:w-4/25",
            "[&_td]:px-5 [&_td]:py-4 [&_td]:border-b [&_td]:border-product-border-subtle",
            "[&_td]:text-product-text-secondary [&_tbody_td:nth-child(2)]:capitalize",
            "max-[767px]:[&_table]:min-w-210",
            "max-[767px]:[&_th]:px-4 max-[767px]:[&_th]:py-3.5",
            "max-[767px]:[&_td]:px-4 max-[767px]:[&_td]:py-3.5",
          ].join(" ")}
        >
          <Table scrollLabel="Workspace members">
            <TableHeader>
              <TableRow>
                <TableHead scope="col">User</TableHead>
                <TableHead scope="col">Role</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col">Joined</TableHead>
                <TableHead scope="col">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleMembers.map((member) => {
                const isSelf = currentUserId && member.userId === currentUserId;
                const label = member.user.name || member.user.email;
                return (
                  <TableRow key={member.userId}>
                    <TableHead scope="row">
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar aria-hidden="true">
                          <AvatarImage src={member.user.image || member.user.imageUrl} alt="" />
                          <AvatarFallback>
                            {nameInitial(member.user.name || member.user.email)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="grid min-w-32 flex-1 gap-0.5 wrap-anywhere whitespace-normal">
                          <strong className="block text-sm font-medium">
                            {label}
                            {isSelf ? " (you)" : ""}
                          </strong>
                          <span className="block text-caption leading-relaxed text-product-text-secondary">
                            {member.user.email}
                          </span>
                        </span>
                      </span>
                    </TableHead>
                    <TableCell>
                      {canManage && !isSelf ? (
                        <Select
                          value={member.role}
                          onValueChange={(role) => changeRole(member.userId, role)}
                          disabled={rowPending}
                        >
                          <SelectTrigger aria-label={`Change role for ${label}`}>
                            <SelectValue>
                              {member.role === "ADMIN" ? "Admin" : "Member"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="MEMBER">Member</SelectItem>
                            {canInviteAdmins ? <SelectItem value="ADMIN">Admin</SelectItem> : null}
                          </SelectContent>
                        </Select>
                      ) : (
                        member.role.toLowerCase()
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap text-product-text-primary"
                        data-tone="success"
                      >
                        <span aria-hidden="true" className="text-micro text-product-success-text">
                          ●
                        </span>
                        Active
                      </span>
                    </TableCell>
                    <TableCell>{member.createdAt ? formatDate(member.createdAt) : "-"}</TableCell>
                    <TableCell>
                      {canManage && !isSelf && (
                        <div className="flex flex-wrap gap-2">
                          {canInviteAdmins && member.role !== "OWNER" && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={rowPending}
                              aria-label={`Make ${label} the workspace owner`}
                              onClick={() => setTransferTarget({ userId: member.userId, label })}
                            >
                              Make owner
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={rowPending}
                            aria-label={`Remove ${label} from the workspace`}
                            onClick={() => setRemoveTarget({ userId: member.userId, label })}
                          >
                            Remove
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {visibleInvitations.map((invite) => {
                const failed = invite.status === "SEND_FAILED";
                return (
                  <TableRow key={invite.id}>
                    <TableHead scope="row">
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar aria-hidden="true">
                          <AvatarFallback>{nameInitial(invite.emailNormalized)}</AvatarFallback>
                        </Avatar>
                        <span className="grid min-w-32 flex-1 gap-0.5 wrap-anywhere whitespace-normal">
                          <strong className="block text-sm font-medium">
                            {invite.emailNormalized}
                          </strong>
                          <span className="block text-caption leading-relaxed text-product-text-secondary">
                            {failed
                              ? "Email delivery failed"
                              : `Sent ${formatDate(invite.createdAt)} · expires ${formatDate(invite.expiresAt)}`}
                          </span>
                        </span>
                      </span>
                    </TableHead>
                    <TableCell>{invite.role.toLowerCase()}</TableCell>
                    <TableCell>
                      <span
                        className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap text-product-text-primary"
                        data-tone={failed ? "danger" : "info"}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "text-micro",
                            failed ? "text-product-danger-text" : "text-product-text-muted",
                          )}
                        >
                          ●
                        </span>
                        {failed ? "Failed" : "Pending"}
                      </span>
                    </TableCell>
                    <TableCell>{formatDate(invite.createdAt)}</TableCell>
                    <TableCell>
                      {canManage && (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={rowPending || !secureInvitesConfigured}
                            aria-label={`Resend invitation to ${invite.emailNormalized}`}
                            onClick={() =>
                              runInvitationAction(resendWorkspaceInvitation, invite.id)
                            }
                          >
                            Resend
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={rowPending}
                            aria-label={`Revoke invitation to ${invite.emailNormalized}`}
                            onClick={() => setRevokeTarget(invite)}
                          >
                            Revoke
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {!visibleMembers.length && !visibleInvitations.length && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <p className="m-0 py-8 text-center text-product-text-secondary">
                      Nobody matches this search.
                    </p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-caption text-product-text-secondary" aria-live="polite">
            {matchingCount > 1
              ? `${(offset + 1).toLocaleString()}–${Math.min(offset + 25, matchingCount).toLocaleString()}`
              : String(matchingCount)}{" "}
            of {matchingCount.toLocaleString()} {matchingCount === 1 ? "person" : "people"}
            {needle ? " matching your search" : ""}
          </p>
          {pageCount > 1 && (
            <nav className="flex items-center gap-3" aria-label="Team pages">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <span className="text-caption tabular-nums">
                {page + 1} / {pageCount.toLocaleString()}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page + 1 === pageCount}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </nav>
          )}
        </div>
      </section>
      <AlertDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke invitation?</AlertDialogTitle>
            <AlertDialogDescription>
              {revokeTarget
                ? `Revoke the invitation to ${revokeTarget.emailNormalized}? They will not be able to join with it.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmRevoke} disabled={rowPending}>
              Revoke invitation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove member?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget
                ? `Remove ${removeTarget.label} from this workspace? They will lose access immediately.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmRemove} disabled={rowPending}>
              Remove member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={Boolean(transferTarget)}
        onOpenChange={(open) => {
          if (!open) setTransferTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Transfer ownership?</AlertDialogTitle>
            <AlertDialogDescription>
              {transferTarget
                ? `Make ${transferTarget.label} the owner of this workspace? They become the owner immediately and you become an admin.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmTransfer} disabled={rowPending}>
              Make owner
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InvitationForm({ workspaceId, canInviteAdmins, canManageBilling, onComplete }) {
  const [state, action, pending] = useActionState(inviteWorkspaceMember, {});
  const [role, setRole] = useState("MEMBER");
  useEffect(() => {
    if (state?.error) toast.error(state.error);
    else if (typeof state?.success === "string") toast.success(state.success);
  }, [state]);
  useEffect(() => {
    if (state.success) onComplete();
  }, [state, onComplete]);
  return (
    <form action={action} className="grid gap-4.5 border-0 bg-transparent p-0">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <label className="grid gap-2 text-sm font-medium" htmlFor="team-invite-email">
        Email address
        <Input
          id="team-invite-email"
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="teammate@company.com"
          aria-invalid={Boolean(state.error)}
        />
      </label>
      <div className="grid gap-2 text-sm font-medium">
        <Label htmlFor="team-invite-role">Role</Label>
        <Select name="role" value={role} onValueChange={setRole}>
          <SelectTrigger id="team-invite-role">
            <SelectValue>{role === "ADMIN" ? "Admin" : "Member"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="MEMBER">Member</SelectItem>
            {canInviteAdmins ? <SelectItem value="ADMIN">Admin</SelectItem> : null}
          </SelectContent>
        </Select>
      </div>
      <p className="mb-4! text-sm leading-relaxed text-product-text-secondary">
        Members can edit waitlists. Admins can also manage workspace settings.
      </p>
      {state.code === "PLAN_UPGRADE_REQUIRED" && (
        <UpgradeButton
          label="Compare Pro plans"
          feature="Workspace collaboration"
          canManageBilling={canManageBilling}
          workspaceId={workspaceId}
          size="md"
        />
      )}
      <Button type="submit" disabled={pending} aria-busy={pending}>
        {pending ? "Sending invitation…" : "Send invitation"}
      </Button>
    </form>
  );
}
