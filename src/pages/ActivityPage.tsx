import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FolderPlus,
  History,
  RotateCcw,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Wallet,
  Sparkles,
  Settings2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar, EmptyState, PageHeader, StatusBadge } from '../components/ui';
import { ActivityCategory, ActivityEventType, ActivityLogEntry } from '../types';

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getDateGroupLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Earlier';
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfItem = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfItem) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export function getActivityVisual(type: ActivityEventType): {
  Icon: React.ComponentType<{ className?: string }>;
  nodeClass: string;
  badgeLabel: string;
  badgeTone: 'green' | 'amber' | 'red' | 'gray' | 'indigo';
} {
  switch (type) {
    case 'task_completed':
    case 'todo_completed':
      return {
        Icon: CheckCircle2,
        nodeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
        badgeLabel: 'Completed',
        badgeTone: 'green',
      };
    case 'task_reopened':
    case 'todo_reopened':
      return {
        Icon: RotateCcw,
        nodeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
        badgeLabel: 'Reopened',
        badgeTone: 'amber',
      };
    case 'task_created':
    case 'todo_created':
      return {
        Icon: Sparkles,
        nodeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800',
        badgeLabel: 'Task',
        badgeTone: 'indigo',
      };
    case 'project_created':
      return {
        Icon: FolderPlus,
        nodeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800',
        badgeLabel: 'Project',
        badgeTone: 'indigo',
      };
    case 'project_updated':
      return {
        Icon: Settings2,
        nodeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        badgeLabel: 'Project',
        badgeTone: 'gray',
      };
    case 'member_added':
    case 'member_invited':
      return {
        Icon: UserPlus,
        nodeClass: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800',
        badgeLabel: 'Member',
        badgeTone: 'green',
      };
    case 'member_approved':
      return {
        Icon: UserCheck,
        nodeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
        badgeLabel: 'Approved',
        badgeTone: 'green',
      };
    case 'member_rejected':
    case 'member_removed':
      return {
        Icon: UserMinus,
        nodeClass: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800',
        badgeLabel: 'Member',
        badgeTone: 'red',
      };
    case 'member_role_changed':
      return {
        Icon: Users,
        nodeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
        badgeLabel: 'Role update',
        badgeTone: 'amber',
      };
    case 'payment_recorded':
    case 'payment_settled':
      return {
        Icon: Wallet,
        nodeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
        badgeLabel: type === 'payment_settled' ? 'Settled' : 'Payment',
        badgeTone: type === 'payment_settled' ? 'green' : 'amber',
      };
  }
}

export function ActivityPage() {
  const { state, activeTeam } = useApp();
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategory>('all');
  const [search, setSearch] = useState('');

  if (!activeTeam) return null;

  const teamEntries = useMemo(
    () =>
      (state.activityLog || [])
        .filter((entry) => entry.teamId === activeTeam.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.activityLog, activeTeam.id]
  );

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teamEntries.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (q) {
        const actorName = state.users.find((u) => u.id === entry.actorId)?.name || '';
        const hay = `${entry.title} ${entry.detail || ''} ${actorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [teamEntries, categoryFilter, search, state.users]);

  const groupedEntries = useMemo(() => {
    const groups: { label: string; items: ActivityLogEntry[] }[] = [];
    for (const entry of filteredEntries) {
      const label = getDateGroupLabel(entry.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(entry);
      } else {
        groups.push({ label, items: [entry] });
      }
    }
    return groups;
  }, [filteredEntries]);

  const counts = useMemo(
    () => ({
      all: teamEntries.length,
      task: teamEntries.filter((e) => e.category === 'task').length,
      member: teamEntries.filter((e) => e.category === 'member').length,
      project: teamEntries.filter((e) => e.category === 'project').length,
      payment: teamEntries.filter((e) => e.category === 'payment').length,
    }),
    [teamEntries]
  );

  const tabs: { id: 'all' | ActivityCategory; label: string; count: number }[] = [
    { id: 'all', label: 'All activity', count: counts.all },
    { id: 'task', label: 'Tasks & To-Dos', count: counts.task },
    { id: 'member', label: 'Team members', count: counts.member },
    { id: 'project', label: 'Projects', count: counts.project },
    { id: 'payment', label: 'Payments', count: counts.payment },
  ];

  const getUser = (id?: string) => state.users.find((u) => u.id === id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Activity Log & Timeline"
        description={`Chronological feed of task completions, project creation, and team member updates for ${activeTeam.name}.`}
      />

      {/* Filter Tabs + Search */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter activity by category"
          className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/75 dark:bg-slate-800/80 self-start"
        >
          {tabs.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                      : 'bg-slate-300/60 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search timeline..."
            aria-label="Search activity timeline"
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </section>

      {/* Timeline Feed */}
      {groupedEntries.length === 0 ? (
        <EmptyState
          icon={<History className="w-5 h-5" />}
          title={teamEntries.length === 0 ? 'No activity recorded yet' : 'No matching timeline events'}
          description={
            teamEntries.length === 0
              ? 'Complete a to-do or task, add a team member, or update project settings to see events logged here automatically.'
              : 'Try clearing your search or switching category tabs.'
          }
          action={
            search || categoryFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('all');
                }}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Reset filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {groupedEntries.map((group) => (
            <section key={group.label} className="flex flex-col gap-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                {group.label}
              </h2>

              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
                <ol className="relative border-l border-slate-200 dark:border-slate-800 ml-4 space-y-5">
                  {group.items.map((entry) => {
                    const actor = getUser(entry.actorId);
                    const { Icon, nodeClass, badgeLabel, badgeTone } = getActivityVisual(entry.type);
                    const exactTime = new Date(entry.createdAt).toLocaleTimeString(undefined, {
                      hour: 'numeric',
                      minute: '2-digit',
                    });

                    return (
                      <li key={entry.id} className="pl-7 relative">
                        <span
                          className={`absolute -left-4 top-0.5 w-8 h-8 rounded-full border flex items-center justify-center ${nodeClass}`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </span>

                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {entry.title}
                            </p>
                            {entry.detail && (
                              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                {entry.detail}
                              </p>
                            )}
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              {actor && (
                                <span className="inline-flex items-center gap-1.5">
                                  <Avatar
                                    name={actor.name}
                                    initials={actor.avatarInitials}
                                    size="sm"
                                  />
                                  <span className="font-medium text-slate-700 dark:text-slate-300">
                                    {actor.name}
                                  </span>
                                </span>
                              )}
                              <span aria-hidden="true">·</span>
                              <time dateTime={entry.createdAt} className="tabular-nums">
                                {formatRelativeTime(entry.createdAt)} ({exactTime})
                              </time>
                            </div>
                          </div>

                          <div className="shrink-0 self-start">
                            <StatusBadge label={badgeLabel} tone={badgeTone} />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
