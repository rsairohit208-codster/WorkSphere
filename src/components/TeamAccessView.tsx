import { useState } from 'react';
import { Mail, Plus, Trash2, Save } from 'lucide-react';
import {
  ROLE_LABELS,
  type Role,
  type Workspace,
  type WorkspaceInvite,
  type WorkspaceMember,
} from '../types';
import { Avatar } from './Avatar';

interface TeamAccessViewProps {
  workspace: Workspace;
  members: WorkspaceMember[];
  invites: WorkspaceInvite[];
  currentUserId: string;
  canAdmin: boolean;
  onUpdateWorkspace: (input: { name: string; description: string; industry: string }) => Promise<void>;
  onUpdateMemberRole: (memberId: string, role: Exclude<Role, 'owner'>) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
  onOpenAddRoster: () => void;
  onOpenInvite: () => void;
  onRevokeInvite: (inviteId: string) => Promise<void>;
}

export function TeamAccessView({
  workspace,
  members,
  invites,
  currentUserId,
  canAdmin,
  onUpdateWorkspace,
  onUpdateMemberRole,
  onRemoveMember,
  onOpenAddRoster,
  onOpenInvite,
  onRevokeInvite,
}: TeamAccessViewProps) {
  const [wsName, setWsName] = useState(workspace.name);
  const [wsIndustry, setWsIndustry] = useState(workspace.industry);
  const [wsDesc, setWsDesc] = useState(workspace.description);
  const [savingWs, setSavingWs] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveWs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) return;
    setSavingWs(true);
    try {
      await onUpdateWorkspace({ name: wsName.trim(), industry: wsIndustry.trim(), description: wsDesc.trim() });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSavingWs(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Team & Access Control
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Manage workspace members, role-based permissions, client collaborators, and workspace settings.
          </p>
        </div>

        {canAdmin && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAddRoster}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Member
            </button>
            <button
              type="button"
              onClick={onOpenInvite}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              Invite by Email
            </button>
          </div>
        )}
      </div>

      {/* Members Directory */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Workspace members ({members.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-6 pr-3">Member</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3 text-right">Weekly Capacity</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 pl-3 pr-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {members.map((m) => {
                const isSelf = m.memberId === currentUserId;
                const isOwner = m.role === 'owner';
                return (
                  <tr key={m.memberId} className="h-14">
                    <td className="pl-6 pr-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={m.displayName} src={m.photoURL} size="sm" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-slate-100 text-xs sm:text-sm truncate">
                            {m.displayName} {isSelf && <span className="text-slate-400 font-normal">(You)</span>}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {m.title || 'Collaborator'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {m.department || '—'}
                    </td>
                    <td className="px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {m.role === 'client' ? '—' : `${m.weeklyCapacityHours}h/wk`}
                    </td>
                    <td className="px-3 whitespace-nowrap">
                      {canAdmin && !isOwner && !isSelf ? (
                        <select
                          aria-label={`Role for ${m.displayName}`}
                          value={m.role}
                          onChange={(e) => void onUpdateMemberRole(m.memberId, e.target.value as Exclude<Role, 'owner'>)}
                          className="text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-slate-800 dark:text-slate-200"
                        >
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="member">Member</option>
                          <option value="client">Client</option>
                        </select>
                      ) : (
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {ROLE_LABELS[m.role]}
                        </span>
                      )}
                    </td>
                    <td className="pl-3 pr-6 text-right whitespace-nowrap">
                      {canAdmin && !isOwner && !isSelf && (
                        <button
                          type="button"
                          onClick={() => void onRemoveMember(m.memberId)}
                          aria-label={`Remove ${m.displayName}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pending Email Invitations (Owner/Admin only — PII isolated) */}
      {canAdmin && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Pending invitations ({invites.filter((i) => i.status === 'pending').length})
            </h2>
          </div>
          {invites.length === 0 ? (
            <div className="px-6 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No email invitations sent yet. Invite teammates or external clients to track onboarding.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {invites.map((inv) => (
                <div key={inv.inviteId} className="px-6 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {inv.email}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Role: {ROLE_LABELS[inv.role]} · Status: {inv.status}
                    </div>
                  </div>
                  {inv.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => void onRevokeInvite(inv.inviteId)}
                      className="text-xs font-medium text-red-700 dark:text-red-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Role Reference Matrix */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
          Role permissions overview
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Role</th>
                <th className="py-2 px-3 font-medium">Projects & Templates</th>
                <th className="py-2 px-3 font-medium">Tasks & Milestones</th>
                <th className="py-2 px-3 font-medium">Client Visibility Control</th>
                <th className="py-2 pl-3 font-medium">Workspace & RBAC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
              <tr className="h-9"><td className="font-semibold pr-4">Owner</td><td className="px-3">Create, edit, delete</td><td className="px-3">Full access</td><td className="px-3">Yes</td><td className="pl-3">Full control</td></tr>
              <tr className="h-9"><td className="font-semibold pr-4">Admin</td><td className="px-3">Create, edit, delete</td><td className="px-3">Full access</td><td className="px-3">Yes</td><td className="pl-3">Members & settings</td></tr>
              <tr className="h-9"><td className="font-semibold pr-4">Manager</td><td className="px-3">Create & edit</td><td className="px-3">Full access</td><td className="px-3">Yes</td><td className="pl-3">View only</td></tr>
              <tr className="h-9"><td className="font-semibold pr-4">Member</td><td className="px-3">View & contribute</td><td className="px-3">Create & update</td><td className="px-3">No</td><td className="pl-3">View only</td></tr>
              <tr className="h-9"><td className="font-semibold pr-4">Client</td><td className="px-3">Shared projects only</td><td className="px-3">View & comment</td><td className="px-3">No</td><td className="pl-3">None</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Workspace Settings */}
      {canAdmin && (
        <form
          onSubmit={handleSaveWs}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 max-w-2xl"
        >
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Workspace settings
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-ws-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Workspace name
              </label>
              <input
                id="set-ws-name"
                type="text"
                maxLength={100}
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="set-ws-ind" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Industry
              </label>
              <input
                id="set-ws-ind"
                type="text"
                maxLength={60}
                value={wsIndustry}
                onChange={(e) => setWsIndustry(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label htmlFor="set-ws-desc" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Description
            </label>
            <textarea
              id="set-ws-desc"
              rows={2}
              maxLength={400}
              value={wsDesc}
              onChange={(e) => setWsDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 resize-none"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingWs}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingWs ? 'Saving...' : 'Save Settings'}
            </button>
            {savedNotice && (
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Changes saved
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
