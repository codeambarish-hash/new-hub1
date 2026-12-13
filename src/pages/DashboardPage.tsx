import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  ListTodo,
  CheckSquare,
  Wallet,
  UserPlus,
  Plus,
  ArrowRight,
  Check,
  X,
  Calendar,
  History,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  Avatar,
  EmptyState,
  PageHeader,
  PriorityBadge,
  StatCard,
  StatusBadge,
  formatCode,
  formatShortDate,
} from '../components/ui';
import { PriorityLevel } from '../types';
import { formatRelativeTime, getActivityVisual } from './ActivityPage';

export function DashboardPage() {
  const {
    state,
    currentUser,
    activeTeam,
    activeMembership,
    reviewJoinRequest,
    toggleTodo,
    addTodo,
  } = useApp();
  const navigate = useNavigate();

  const [quickTodoTitle, setQuickTodoTitle] = useState('');
  const [quickTodoPriority, setQuickTodoPriority] = useState<PriorityLevel>('medium');

  if (!activeTeam || !currentUser) return null;

  const isOwner = activeMembership?.role === 'owner';
  const todayIso = new Date().toISOString().slice(0, 10);

  const activeMembers = useMemo(
    () => state.memberships.filter((m) => m.teamId === activeTeam.id && m.status === 'active'),
    [state.memberships, activeTeam.id]
  );

  const pendingRequests = useMemo(
    () => state.joinRequests.filter((r) => r.teamId === activeTeam.id && r.status === 'pending'),
    [state.joinRequests, activeTeam.id]
  );

  const teamTodos = useMemo(
    () => state.todos.filter((t) => t.teamId === activeTeam.id),
    [state.todos, activeTeam.id]
  );
  const openTodos = teamTodos.filter((t) => !t.completed);
  const completedTodosCount = teamTodos.length - openTodos.length;

  const teamTasks = useMemo(
    () => state.tasks.filter((t) => t.teamId === activeTeam.id),
    [state.tasks, activeTeam.id]
  );
  const doneTasksCount = teamTasks.filter((t) => t.status === 'done').length;
  const upcomingTasks = teamTasks
    .filter((t) => t.status !== 'done')
    .sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'))
    .slice(0, 5);

  const teamPayments = useMemo(
    () => state.payments.filter((p) => p.teamId === activeTeam.id),
    [state.payments, activeTeam.id]
  );
  const openPaymentsTotal = teamPayments
    .filter((p) => p.status === 'open')
    .reduce((sum, p) => sum + p.amount, 0);
  const primaryCurrency = teamPayments[0]?.currency || 'USD';

  const recentActivity = useMemo(
    () =>
      (state.activityLog || [])
        .filter((entry) => entry.teamId === activeTeam.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6),
    [state.activityLog, activeTeam.id]
  );

  const getUser = (id?: string) => state.users.find((u) => u.id === id);

  const handleQuickAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTodoTitle.trim()) return;
    const res = addTodo({
      title: quickTodoTitle,
      category: 'personal',
      priority: quickTodoPriority,
    });
    if (res.ok) {
      setQuickTodoTitle('');
      setQuickTodoPriority('medium');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Hello, ${currentUser.name.split(' ')[0]}`}
        description={`${activeTeam.name} · Individual workspace overview · Team code ${formatCode(
          activeTeam.code
        )}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/todos')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add to-do</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <CheckSquare className="w-4 h-4" aria-hidden="true" />
              <span>Add task</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/team/invite')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Invite member</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/payments')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <Wallet className="w-4 h-4" aria-hidden="true" />
              <span>Record payment</span>
            </button>
          </div>
        }
      />

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Team members"
          value={`${activeMembers.length} / ${activeTeam.sizeLimit}`}
          hint={`Code ${formatCode(activeTeam.code)}`}
          icon={<Users className="w-4 h-4" aria-hidden="true" />}
        />
        <StatCard
          label="Individual to-do list"
          value={`${completedTodosCount} / ${teamTodos.length}`}
          hint={`${openTodos.length} remaining to handle`}
          icon={<ListTodo className="w-4 h-4" aria-hidden="true" />}
        />
        <StatCard
          label="Team task progress"
          value={`${doneTasksCount} / ${teamTasks.length}`}
          hint={
            teamTasks.length
              ? `${Math.round((doneTasksCount / teamTasks.length) * 100)}% completed`
              : 'No tasks created yet'
          }
          icon={<CheckSquare className="w-4 h-4" aria-hidden="true" />}
        />
        <StatCard
          label="Open shared costs"
          value={`${primaryCurrency} ${openPaymentsTotal.toFixed(2)}`}
          hint={`${teamPayments.filter((p) => p.status === 'open').length} open records`}
          icon={<Wallet className="w-4 h-4" aria-hidden="true" />}
        />
      </section>

      {/* Pending Join Requests (Owner Only) */}
      {isOwner && pendingRequests.length > 0 && (
        <section className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/70 p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                Pending join requests ({pendingRequests.length})
              </h2>
              <p className="text-xs text-amber-800 dark:text-amber-300/80">
                Review local join requests submitted with code {formatCode(activeTeam.code)}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/team')}
              className="text-xs font-medium text-amber-900 dark:text-amber-200 hover:underline cursor-pointer"
            >
              Manage team
            </button>
          </div>
          <div className="flex flex-col gap-2">
            {pendingRequests.map((req) => {
              const requester = getUser(req.userId);
              return (
                <div
                  key={req.id}
                  className="rounded-lg bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900/60 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      name={requester?.name || 'User'}
                      initials={requester?.avatarInitials}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {requester?.name || 'Local User'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {requester?.email} · Requested {formatShortDate(req.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => reviewJoinRequest(req.id, 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewJoinRequest(req.id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Content Grid: Individual To-Do List + Tasks & Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Solo Manager's Individual To-Do List */}
        <section className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                My Team Management To-Do List
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Handle follow-ups, team operations, and personal priorities individually.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/todos')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>Open full list</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleQuickAddTodo} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={quickTodoTitle}
              onChange={(e) => setQuickTodoTitle(e.target.value)}
              placeholder="Quick add a personal action item..."
              aria-label="Quick add to-do item"
              className="flex-1 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <select
                aria-label="Quick add to-do priority"
                value={quickTodoPriority}
                onChange={(e) => setQuickTodoPriority(e.target.value as PriorityLevel)}
                className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>

          {openTodos.length === 0 ? (
            <EmptyState
              icon={<ListTodo className="w-5 h-5" />}
              title="All caught up"
              description="No open items on your individual to-do list. Add one above to stay on top of your team."
            />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {openTodos.slice(0, 6).map((item) => {
                const related = getUser(item.relatedMemberId);
                const isOverdue = item.dueDate && item.dueDate < todayIso;
                return (
                  <li key={item.id} className="py-3 flex items-start justify-between gap-3">
                    <label className="flex items-start gap-3 min-w-0 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => toggleTodo(item.id)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="capitalize">{item.category.replace('-', ' ')}</span>
                          {related && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Re: {related.name}</span>
                            </>
                          )}
                          {item.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  isOverdue
                                    ? 'text-red-600 dark:text-red-400 font-medium tabular-nums'
                                    : 'tabular-nums'
                                }
                              >
                                {isOverdue ? 'Overdue · ' : ''}
                                {formatShortDate(item.dueDate)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </label>
                    <PriorityBadge priority={item.priority} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right 5 Cols: Upcoming Tasks & Recent Payments */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Upcoming / Overdue Tasks */}
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Upcoming &amp; overdue tasks
              </h2>
              <button
                type="button"
                onClick={() => navigate('/tasks')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            {upcomingTasks.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                No pending tasks. Create a task checklist item to track team deliverables.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingTasks.map((task) => {
                  const assignee = getUser(task.assigneeId);
                  const overdue = task.dueDate && task.dueDate < todayIso;
                  return (
                    <li key={task.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {task.title}
                        </p>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{assignee ? assignee.name : 'Unassigned'}</span>
                          {task.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`inline-flex items-center gap-1 tabular-nums ${
                                  overdue ? 'text-red-600 dark:text-red-400 font-medium' : ''
                                }`}
                              >
                                <Calendar className="w-3 h-3" aria-hidden="true" />
                                {formatShortDate(task.dueDate)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <StatusBadge
                        label={task.status === 'in-progress' ? 'In progress' : 'To do'}
                        tone={task.status === 'in-progress' ? 'amber' : 'gray'}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Recent Payment Records */}
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recent payment records
              </h2>
              <button
                type="button"
                onClick={() => navigate('/payments')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            {teamPayments.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                No payment records logged yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {teamPayments.slice(0, 4).map((pay) => {
                  const payer = getUser(pay.paidBy);
                  const share = pay.amount / Math.max(1, pay.sharedWith.length);
                  return (
                    <li key={pay.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {pay.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Paid by {payer?.name || 'Member'} · {pay.currency} {share.toFixed(2)}/person
                        </p>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end gap-1">
                        <span className="text-sm font-mono font-semibold tabular-nums">
                          {pay.currency} {pay.amount.toFixed(2)}
                        </span>
                        <StatusBadge
                          label={pay.status}
                          tone={
                            pay.status === 'settled'
                              ? 'green'
                              : pay.status === 'open'
                                ? 'amber'
                                : 'gray'
                          }
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Team Activity Log & Timeline Feed */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <History className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Team Activity Timeline
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Recent task completions, project creation, and team member updates.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/activity')}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>View full timeline</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {recentActivity.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
            No activity logged yet. Complete a task or add a team member to start your timeline.
          </p>
        ) : (
          <ol className="relative border-l border-slate-200 dark:border-slate-800 ml-3.5 space-y-4">
            {recentActivity.map((entry) => {
              const actor = getUser(entry.actorId);
              const { Icon, nodeClass, badgeLabel, badgeTone } = getActivityVisual(entry.type);
              return (
                <li key={entry.id} className="pl-6 relative">
                  <span
                    className={`absolute -left-3.5 top-0.5 w-7 h-7 rounded-full border flex items-center justify-center ${nodeClass}`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {entry.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {actor ? `${actor.name} · ` : ''}
                        {entry.detail ? `${entry.detail} · ` : ''}
                        <span className="tabular-nums">{formatRelativeTime(entry.createdAt)}</span>
                      </p>
                    </div>
                    <div className="shrink-0 self-start sm:self-center">
                      <StatusBadge label={badgeLabel} tone={badgeTone} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
