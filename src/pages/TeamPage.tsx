import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  Plus,
  Check,
  X,
  Trash2,
  ListTodo,
  QrCode,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  Avatar,
  ConfirmDialog,
  FormField,
  PageHeader,
  StatusBadge,
  formatCode,
  formatShortDate,
} from '../components/ui';
import { MemberRole, Membership } from '../types';

export function TeamPage() {
  const {
    state,
    activeTeam,
    activeMembership,
    reviewJoinRequest,
    changeMemberRole,
    removeMember,
    addMemberDirectly,
    addTodo,
  } = useApp();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<'active' | 'removed' | 'all'>('active');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<Membership | null>(null);

  // Add member directly modal (for single-user solo management)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<'admin' | 'member'>('member');
  const [addError, setAddError] = useState<string | null>(null);

  // Quick follow-up to-do inside member drawer
  const [drawerTodoTitle, setDrawerTodoTitle] = useState('');

  if (!activeTeam) return null;

  const isOwner = activeMembership?.role === 'owner';
  const isOwnerOrAdmin = activeMembership?.role === 'owner' || activeMembership?.role === 'admin';

  const teamMemberships = useMemo(
    () => state.memberships.filter((m) => m.teamId === activeTeam.id),
    [state.memberships, activeTeam.id]
  );

  const visibleMemberships = teamMemberships.filter((m) => {
    if (statusFilter === 'all') return true;
    return m.status === statusFilter;
  });

  const activeCount = teamMemberships.filter((m) => m.status === 'active').length;
  const activeOwnerCount = teamMemberships.filter(
    (m) => m.status === 'active' && m.role === 'owner'
  ).length;

  const pendingRequests = useMemo(
    () => state.joinRequests.filter((r) => r.teamId === activeTeam.id && r.status === 'pending'),
    [state.joinRequests, activeTeam.id]
  );

  const getUser = (id: string) => state.users.find((u) => u.id === id);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const res = addMemberDirectly({ name: memberName, email: memberEmail, role: memberRole });
    if (!res.ok) {
      setAddError(res.error || 'Could not add member.');
      return;
    }
    setMemberName('');
    setMemberEmail('');
    setMemberRole('member');
    setAddModalOpen(false);
  };

  // Selected Member Drawer details
  const drawerUser = selectedUserId ? getUser(selectedUserId) : null;
  const drawerMembership = selectedUserId
    ? teamMemberships.find((m) => m.userId === selectedUserId)
    : null;
  const drawerTasks = selectedUserId
    ? state.tasks.filter((t) => t.teamId === activeTeam.id && t.assigneeId === selectedUserId)
    : [];
  const drawerTodos = selectedUserId
    ? state.todos.filter((t) => t.teamId === activeTeam.id && t.relatedMemberId === selectedUserId)
    : [];
  const drawerBalance = useMemo(() => {
    if (!selectedUserId) return 0;
    let net = 0;
    state.payments
      .filter((p) => p.teamId === activeTeam.id && p.status === 'open')
      .forEach((p) => {
        const share = p.amount / Math.max(1, p.sharedWith.length);
        if (p.paidBy === selectedUserId) net += p.amount;
        if (p.sharedWith.includes(selectedUserId)) net -= share;
      });
    return net;
  }, [selectedUserId, state.payments, activeTeam.id]);

  const handleAddDrawerTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !drawerTodoTitle.trim()) return;
    const res = addTodo({
      title: drawerTodoTitle,
      category: 'follow-up',
      relatedMemberId: selectedUserId,
      priority: 'medium',
    });
    if (res.ok) setDrawerTodoTitle('');
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Team & members"
        description={`${activeTeam.name} · ${activeCount} of ${activeTeam.sizeLimit} seats used · Code ${formatCode(
          activeTeam.code
        )}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {isOwnerOrAdmin && (
              <button
                type="button"
                onClick={() => {
                  setAddError(null);
                  setAddModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add member</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/team/invite')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <QrCode className="w-4 h-4" aria-hidden="true" />
              <span>Code &amp; QR invite</span>
            </button>
          </div>
        }
      />

      {/* Team Info Summary */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {activeTeam.name}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {activeTeam.description || 'No team description added yet.'}
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Team code</p>
            <p className="font-mono text-base font-semibold tracking-wider tabular-nums">
              {formatCode(activeTeam.code)}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Created</p>
            <p className="text-sm font-medium tabular-nums">{formatShortDate(activeTeam.createdAt)}</p>
          </div>
        </div>
      </section>

      {/* Pending Join Requests (Owner Only) */}
      {isOwner && pendingRequests.length > 0 && (
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/70 p-5 flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Pending join requests ({pendingRequests.length})
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {pendingRequests.map((req) => {
              const user = getUser(req.userId);
              return (
                <div
                  key={req.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={user?.name || 'User'} initials={user?.avatarInitials} />
                    <div>
                      <p className="text-sm font-medium">{user?.name || 'Local User'}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {user?.email} · Requested {formatShortDate(req.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => reviewJoinRequest(req.id, 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewJoinRequest(req.id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Member Directory Filter */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          {(
            [
              { id: 'active', label: `Active (${activeCount})` },
              {
                id: 'removed',
                label: `Removed (${teamMemberships.filter((m) => m.status === 'removed').length})`,
              },
              { id: 'all', label: `All (${teamMemberships.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Table */}
      <section className="hidden md:block rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-medium text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4">Member</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Joined</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {visibleMemberships.map((mem) => {
              const user = getUser(mem.userId);
              if (!user) return null;
              const isOnlyOwner = mem.role === 'owner' && activeOwnerCount <= 1;
              return (
                <tr key={mem.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => setSelectedUserId(user.id)}
                      className="flex items-center gap-3 text-left cursor-pointer group"
                    >
                      <Avatar name={user.name} initials={user.avatarInitials} />
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                          {user.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                      </div>
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    {isOwner && mem.status === 'active' && !isOnlyOwner ? (
                      <select
                        aria-label={`Change role for ${user.name}`}
                        value={mem.role}
                        onChange={(e) => changeMemberRole(mem.id, e.target.value as MemberRole)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-medium capitalize"
                      >
                        <option value="owner">Owner</option>
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                      </select>
                    ) : (
                      <StatusBadge
                        label={mem.role.charAt(0).toUpperCase() + mem.role.slice(1)}
                        tone={mem.role === 'owner' ? 'indigo' : mem.role === 'admin' ? 'amber' : 'gray'}
                      />
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge
                      label={mem.status.charAt(0).toUpperCase() + mem.status.slice(1)}
                      tone={
                        mem.status === 'active'
                          ? 'green'
                          : mem.status === 'pending'
                            ? 'amber'
                            : 'gray'
                      }
                    />
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatShortDate(mem.joinedAt)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(user.id)}
                        className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Details
                      </button>
                      {isOwner && mem.status === 'active' && !isOnlyOwner && (
                        <button
                          type="button"
                          onClick={() => setRemoveTarget(mem)}
                          aria-label={`Remove ${user.name}`}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Mobile Stacked Member Cards */}
      <section className="md:hidden flex flex-col gap-3">
        {visibleMemberships.map((mem) => {
          const user = getUser(mem.userId);
          if (!user) return null;
          const isOnlyOwner = mem.role === 'owner' && activeOwnerCount <= 1;
          return (
            <div
              key={mem.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className="flex items-center gap-3 text-left cursor-pointer"
                >
                  <Avatar name={user.name} initials={user.avatarInitials} />
                  <div>
                    <p className="text-sm font-semibold">{user.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                  </div>
                </button>
                <StatusBadge
                  label={mem.status}
                  tone={mem.status === 'active' ? 'green' : 'gray'}
                />
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="capitalize text-slate-600 dark:text-slate-400">
                  Role: {mem.role} · Joined {formatShortDate(mem.joinedAt)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUserId(user.id)}
                    className="font-medium text-indigo-600 dark:text-indigo-400 cursor-pointer"
                  >
                    Details
                  </button>
                  {isOwner && mem.status === 'active' && !isOnlyOwner && (
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(mem)}
                      className="text-red-600 dark:text-red-400 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Member Detail Drawer (Tasks, Individual Follow-Up To-Dos, Payment Balance — NO Call/Chat) */}
      {drawerUser && drawerMembership && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-drawer-title"
          className="fixed inset-0 z-50 bg-slate-950/60 flex justify-end"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto p-6 shadow-xl flex flex-col gap-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={drawerUser.name} initials={drawerUser.avatarInitials} size="lg" />
                <div>
                  <h2 id="member-drawer-title" className="text-lg font-bold">
                    {drawerUser.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{drawerUser.email}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <StatusBadge
                      label={drawerMembership.role}
                      tone={drawerMembership.role === 'owner' ? 'indigo' : 'gray'}
                    />
                    <StatusBadge
                      label={drawerMembership.status}
                      tone={drawerMembership.status === 'active' ? 'green' : 'gray'}
                    />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                aria-label="Close member details"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Balance */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Open shared cost balance
              </span>
              <span
                className={`font-mono text-sm font-semibold tabular-nums ${
                  drawerBalance > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : drawerBalance < 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {drawerBalance >= 0 ? `+$${drawerBalance.toFixed(2)}` : `-$${Math.abs(drawerBalance).toFixed(2)}`}
              </span>
            </div>

            {/* Individual Follow-Up To-Do Creator */}
            <div className="flex flex-col gap-2.5">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <ListTodo className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Personal follow-up to-dos ({drawerTodos.length})</span>
              </h3>
              <form onSubmit={handleAddDrawerTodo} className="flex gap-2">
                <input
                  type="text"
                  value={drawerTodoTitle}
                  onChange={(e) => setDrawerTodoTitle(e.target.value)}
                  placeholder={`Add to-do for ${drawerUser.name.split(' ')[0]}...`}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium cursor-pointer"
                >
                  Add
                </button>
              </form>
              {drawerTodos.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No personal follow-up items linked to this member yet.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {drawerTodos.map((td) => (
                    <li
                      key={td.id}
                      className="text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                    >
                      <span className={td.completed ? 'line-through text-slate-400' : ''}>
                        {td.title}
                      </span>
                      <StatusBadge label={td.completed ? 'Done' : td.priority} tone={td.completed ? 'green' : 'amber'} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Assigned Tasks */}
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Assigned tasks ({drawerTasks.length})</h3>
              {drawerTasks.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No team tasks currently assigned.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {drawerTasks.map((t) => (
                    <li
                      key={t.id}
                      className="text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{t.title}</span>
                      <StatusBadge
                        label={t.status}
                        tone={t.status === 'done' ? 'green' : t.status === 'in-progress' ? 'amber' : 'gray'}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Direct Add Member Modal (Solo Management) */}
      {addModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-member-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
        >
          <form
            onSubmit={handleAddMember}
            noValidate
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h2 id="add-member-title" className="text-lg font-semibold">
                  Add team member
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add a person directly to manage their tasks, follow-up to-dos, and cost splits from your solo workspace.
            </p>

            <FormField label="Full name" htmlFor="direct-mem-name" required>
              <input
                id="direct-mem-name"
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="e.g., Dana Kim"
                className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </FormField>

            <FormField label="Email address" htmlFor="direct-mem-email" required>
              <input
                id="direct-mem-email"
                type="email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="dana@studio.local"
                className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </FormField>

            <FormField label="Role" htmlFor="direct-mem-role">
              <select
                id="direct-mem-role"
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as 'admin' | 'member')}
                className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </FormField>

            {addError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {addError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
              >
                Add member
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Remove Member */}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove team member?"
        description="This member will be marked as removed in your local directory. Their historical tasks and payment records remain intact."
        confirmLabel="Remove member"
        destructive
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) removeMember(removeTarget.id);
        }}
      />
    </div>
  );
}
