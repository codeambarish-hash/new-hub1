import React, { useMemo, useState } from 'react';
import {
  ListTodo,
  Plus,
  Search,
  Trash2,
  Pencil,
  ChevronDown,
  ChevronRight,
  Calendar,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  EmptyState,
  FormField,
  PageHeader,
  StatusBadge,
  formatShortDate,
} from '../components/ui';
import { PriorityLevel, TodoCategory, TodoItem } from '../types';

const CATEGORY_LABELS: Record<TodoCategory, string> = {
  personal: 'Personal',
  'follow-up': 'Member follow-up',
  'team-ops': 'Team ops',
  milestone: 'Milestone',
};

export function TodosPage() {
  const {
    state,
    activeTeam,
    addTodo,
    updateTodo,
    toggleTodo,
    deleteTodo,
    clearCompletedTodos,
  } = useApp();

  // Quick-add form
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<TodoCategory>('personal');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [dueDate, setDueDate] = useState('');
  const [relatedMemberId, setRelatedMemberId] = useState('');
  const [showAdvancedAdd, setShowAdvancedAdd] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TodoCategory>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [completedExpanded, setCompletedExpanded] = useState(true);

  // Edit modal
  const [editing, setEditing] = useState<TodoItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editCategory, setEditCategory] = useState<TodoCategory>('personal');
  const [editPriority, setEditPriority] = useState<PriorityLevel>('medium');
  const [editDueDate, setEditDueDate] = useState('');
  const [editMemberId, setEditMemberId] = useState('');

  if (!activeTeam) return null;

  const todayIso = new Date().toISOString().slice(0, 10);

  const activeTeamMembers = useMemo(() => {
    const memberIds = new Set(
      state.memberships
        .filter((m) => m.teamId === activeTeam.id && m.status === 'active')
        .map((m) => m.userId)
    );
    return state.users.filter((u) => memberIds.has(u.id));
  }, [state.memberships, state.users, activeTeam.id]);

  const allTeamTodos = useMemo(
    () => state.todos.filter((t) => t.teamId === activeTeam.id),
    [state.todos, activeTeam.id]
  );

  const filteredTodos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTeamTodos.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
      if (memberFilter === 'none' && item.relatedMemberId) return false;
      if (memberFilter !== 'all' && memberFilter !== 'none' && item.relatedMemberId !== memberFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.note || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allTeamTodos, categoryFilter, priorityFilter, memberFilter, search]);

  const activeItems = filteredTodos.filter((t) => !t.completed);
  const completedItems = filteredTodos.filter((t) => t.completed);

  const totalCount = allTeamTodos.length;
  const completedCount = allTeamTodos.filter((t) => t.completed).length;
  const pct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  const getUserName = (id?: string) => state.users.find((u) => u.id === id)?.name;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = addTodo({
      title,
      note,
      category,
      priority,
      dueDate: dueDate || undefined,
      relatedMemberId: relatedMemberId || undefined,
    });
    if (!res.ok) {
      setFormError(res.error || 'Unable to add to-do.');
      return;
    }
    setTitle('');
    setNote('');
    setDueDate('');
    setRelatedMemberId('');
  };

  const openEdit = (item: TodoItem) => {
    setEditing(item);
    setEditTitle(item.title);
    setEditNote(item.note || '');
    setEditCategory(item.category);
    setEditPriority(item.priority);
    setEditDueDate(item.dueDate || '');
    setEditMemberId(item.relatedMemberId || '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = updateTodo(editing.id, {
      title: editTitle,
      note: editNote || undefined,
      category: editCategory,
      priority: editPriority,
      dueDate: editDueDate || undefined,
      relatedMemberId: editMemberId || undefined,
    });
    if (res.ok) setEditing(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="To-Do List"
        description="Solo team management checklist — organize personal actions, member follow-ups, and operational steps individually without chats or meetings."
      />

      {/* Progress Overview */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-800 dark:text-slate-200">
            Individual progress · {completedCount} of {totalCount} completed
          </span>
          <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {pct}%
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      {/* Quick-Add To-Do Card */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <form onSubmit={handleAdd} className="flex flex-col gap-3" noValidate>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add an individual action item to manage your team..."
              aria-label="New to-do title"
              className="flex-1 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAdvancedAdd((v) => !v)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                {showAdvancedAdd ? 'Hide details' : 'Details'}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add to-do</span>
              </button>
            </div>
          </div>

          {showAdvancedAdd && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-col gap-1">
                <label htmlFor="todo-cat" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Focus area
                </label>
                <select
                  id="todo-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TodoCategory)}
                  className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-sm"
                >
                  <option value="personal">Personal</option>
                  <option value="follow-up">Member follow-up</option>
                  <option value="team-ops">Team ops</option>
                  <option value="milestone">Milestone</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="todo-member" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Related member (optional)
                </label>
                <select
                  id="todo-member"
                  value={relatedMemberId}
                  onChange={(e) => setRelatedMemberId(e.target.value)}
                  className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-sm"
                >
                  <option value="">Just me (Individual)</option>
                  {activeTeamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="todo-priority" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Priority
                </label>
                <select
                  id="todo-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="todo-due" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Due date
                </label>
                <input
                  id="todo-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-sm font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex flex-col gap-1">
                <label htmlFor="todo-note" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Private notes (optional)
                </label>
                <input
                  id="todo-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Context, reminder, or next step..."
                  className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          )}

          {formError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}
        </form>
      </section>

      {/* Filter & Search Bar */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'personal', label: 'Personal' },
              { id: 'follow-up', label: 'Follow-ups' },
              { id: 'team-ops', label: 'Team ops' },
              { id: 'milestone', label: 'Milestones' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                categoryFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-none">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search to-dos..."
              aria-label="Search to-do list"
              className="w-full sm:w-48 pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            aria-label="Filter by member"
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="all">All people</option>
            <option value="none">Just me (unlinked)</option>
            {activeTeamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | PriorityLevel)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </section>

      {/* Active Items */}
      <section className="flex flex-col gap-2.5">
        {activeItems.length === 0 ? (
          <EmptyState
            icon={<ListTodo className="w-5 h-5" />}
            title={allTeamTodos.length === 0 ? 'Your to-do list is empty' : 'No matching active to-dos'}
            description={
              allTeamTodos.length === 0
                ? 'Use the box above to capture personal reminders, team operations, or member follow-ups.'
                : 'Adjust your filters or check the completed section below.'
            }
          />
        ) : (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {activeItems.map((item) => {
              const memberName = getUserName(item.relatedMemberId);
              const isOverdue = item.dueDate && item.dueDate < todayIso;
              return (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => toggleTodo(item.id)}
                      aria-label={`Mark "${item.title}" complete`}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      {item.note && (
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                          {item.note}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span>{CATEGORY_LABELS[item.category]}</span>
                        {memberName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <UserIcon className="w-3 h-3" aria-hidden="true" />
                              {memberName}
                            </span>
                          </>
                        )}
                        {item.dueDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center gap-1 tabular-nums ${
                                isOverdue ? 'text-red-600 dark:text-red-400 font-medium' : ''
                              }`}
                            >
                              <Calendar className="w-3 h-3" aria-hidden="true" />
                              {isOverdue ? 'Overdue · ' : ''}
                              {formatShortDate(item.dueDate)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <StatusBadge
                      label={item.priority}
                      tone={
                        item.priority === 'high'
                          ? 'red'
                          : item.priority === 'medium'
                            ? 'amber'
                            : 'gray'
                      }
                    />
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit "${item.title}"`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTodo(item.id)}
                      aria-label={`Delete "${item.title}"`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Collapsible Completed Section */}
      {completedItems.length > 0 && (
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/40">
            <button
              type="button"
              onClick={() => setCompletedExpanded((v) => !v)}
              className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {completedExpanded ? (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Completed ({completedItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => clearCompletedTodos()}
              className="text-xs font-medium text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
            >
              Clear completed
            </button>
          </div>

          {completedExpanded && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {completedItems.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 opacity-75"
                >
                  <label className="flex items-center gap-3 min-w-0 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked
                      onChange={() => toggleTodo(item.id)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-sm line-through text-slate-500 dark:text-slate-400 truncate">
                      {item.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteTodo(item.id)}
                    aria-label={`Delete "${item.title}"`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Edit Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-todo-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="edit-todo-title" className="text-lg font-semibold">
                Edit to-do item
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <FormField label="Title" htmlFor="edit-todo-input" required>
              <input
                id="edit-todo-input"
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </FormField>

            <FormField label="Notes" htmlFor="edit-todo-note">
              <textarea
                id="edit-todo-note"
                rows={2}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Focus area" htmlFor="edit-todo-cat">
                <select
                  id="edit-todo-cat"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as TodoCategory)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm"
                >
                  <option value="personal">Personal</option>
                  <option value="follow-up">Member follow-up</option>
                  <option value="team-ops">Team ops</option>
                  <option value="milestone">Milestone</option>
                </select>
              </FormField>

              <FormField label="Priority" htmlFor="edit-todo-prio">
                <select
                  id="edit-todo-prio"
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as PriorityLevel)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Related member" htmlFor="edit-todo-member">
                <select
                  id="edit-todo-member"
                  value={editMemberId}
                  onChange={(e) => setEditMemberId(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm"
                >
                  <option value="">Just me</option>
                  {activeTeamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Due date" htmlFor="edit-todo-due">
                <input
                  id="edit-todo-due"
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm font-mono tabular-nums"
                />
              </FormField>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
