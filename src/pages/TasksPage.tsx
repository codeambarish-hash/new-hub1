import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
  Calendar,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  Avatar,
  EmptyState,
  FormField,
  PageHeader,
  StatusBadge,
  formatShortDate,
} from '../components/ui';
import { PriorityLevel, Task, TaskStatus } from '../types';

export function TasksPage() {
  const { state, activeTeam, addTask, updateTask, deleteTask } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'in-progress'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [completedOpen, setCompletedOpen] = useState(true);

  // Modal state for Add / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [formError, setFormError] = useState<string | null>(null);

  if (!activeTeam) return null;

  const todayIso = new Date().toISOString().slice(0, 10);

  const activeMembers = useMemo(() => {
    const ids = new Set(
      state.memberships
        .filter((m) => m.teamId === activeTeam.id && m.status === 'active')
        .map((m) => m.userId)
    );
    return state.users.filter((u) => ids.has(u.id));
  }, [state.memberships, state.users, activeTeam.id]);

  const teamTasks = useMemo(
    () => state.tasks.filter((t) => t.teamId === activeTeam.id),
    [state.tasks, activeTeam.id]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teamTasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (assigneeFilter === 'unassigned' && t.assigneeId) return false;
      if (assigneeFilter !== 'all' && assigneeFilter !== 'unassigned' && t.assigneeId !== assigneeFilter) {
        return false;
      }
      if (q && !`${t.title} ${t.description || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [teamTasks, priorityFilter, assigneeFilter, search]);

  const openTasks = filtered.filter((t) => {
    if (t.status === 'done') return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    return true;
  });
  const doneTasks = filtered.filter((t) => t.status === 'done');

  const totalCount = teamTasks.length;
  const doneCount = teamTasks.filter((t) => t.status === 'done').length;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  const openAddModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setAssigneeId('');
    setDueDate('');
    setPriority('medium');
    setStatus('todo');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setAssigneeId(task.assigneeId || '');
    setDueDate(task.dueDate || '');
    setPriority(task.priority);
    setStatus(task.status);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (editingTask) {
      const res = updateTask(editingTask.id, {
        title,
        description: description || undefined,
        assigneeId: assigneeId || undefined,
        dueDate: dueDate || undefined,
        priority,
        status,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not update task.');
        return;
      }
    } else {
      const res = addTask({
        title,
        description: description || undefined,
        assigneeId: assigneeId || undefined,
        dueDate: dueDate || undefined,
        priority,
        status,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not add task.');
        return;
      }
    }
    setModalOpen(false);
  };

  const getUser = (id?: string) => state.users.find((u) => u.id === id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tasks"
        description="Structured team work checklist with assignees, due dates, priority, and progress tracking."
        action={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add task</span>
          </button>
        }
      />

      {/* Progress Bar */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-800 dark:text-slate-200">
            Completed {doneCount} of {totalCount} team tasks
          </span>
          <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {pct}%
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      {/* Filters */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          {(
            [
              { id: 'all', label: 'All open' },
              { id: 'todo', label: 'To do' },
              { id: 'in-progress', label: 'In progress' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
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
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="w-full sm:w-52 pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <select
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="all">All assignees</option>
            <option value="unassigned">Unassigned</option>
            {activeMembers.map((m) => (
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

      {/* Active Tasks List */}
      {openTasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-5 h-5" />}
          title="No open tasks"
          description="Create a task to track team deliverables and assign ownership."
          action={
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium cursor-pointer"
            >
              Add first task
            </button>
          }
        />
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {openTasks.map((task) => {
            const assignee = getUser(task.assigneeId);
            const overdue = task.dueDate && task.dueDate < todayIso;
            return (
              <div
                key={task.id}
                className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={false}
                    onChange={() => updateTask(task.id, { status: 'done' })}
                    aria-label={`Mark "${task.title}" done`}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      {assignee ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Avatar name={assignee.name} initials={assignee.avatarInitials} size="sm" />
                          <span>{assignee.name}</span>
                        </span>
                      ) : (
                        <span>Unassigned</span>
                      )}
                      {task.dueDate && (
                        <span
                          className={`inline-flex items-center gap-1 tabular-nums ${
                            overdue ? 'text-red-600 dark:text-red-400 font-medium' : ''
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          {overdue ? 'Overdue · ' : ''}
                          {formatShortDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-center shrink-0">
                  <select
                    aria-label={`Change status for ${task.title}`}
                    value={task.status}
                    onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-medium"
                  >
                    <option value="todo">To do</option>
                    <option value="in-progress">In progress</option>
                    <option value="done">Done</option>
                  </select>
                  <StatusBadge
                    label={task.priority}
                    tone={
                      task.priority === 'high'
                        ? 'red'
                        : task.priority === 'medium'
                          ? 'amber'
                          : 'gray'
                    }
                  />
                  <button
                    type="button"
                    onClick={() => openEditModal(task)}
                    aria-label={`Edit ${task.title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Collapsible Completed Tasks */}
      {doneTasks.length > 0 && (
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setCompletedOpen((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/40 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {completedOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              <span>Completed tasks ({doneTasks.length})</span>
            </span>
            <StatusBadge label="Done" tone="green" />
          </button>

          {completedOpen && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {doneTasks.map((task) => (
                <div
                  key={task.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 opacity-80"
                >
                  <label className="flex items-center gap-3 min-w-0 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked
                      onChange={() => updateTask(task.id, { status: 'todo' })}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 cursor-pointer"
                    />
                    <span className="text-sm line-through text-slate-500 dark:text-slate-400 truncate">
                      {task.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Add / Edit Task Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-modal-heading"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
        >
          <form
            onSubmit={handleSave}
            noValidate
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="task-modal-heading" className="text-lg font-semibold">
                {editingTask ? 'Edit task' : 'Add task'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <FormField label="Task title" htmlFor="task-title" required>
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Finalize release notes"
                className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </FormField>

            <FormField label="Description" htmlFor="task-desc">
              <textarea
                id="task-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional details or acceptance notes"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Assignee" htmlFor="task-assignee">
                <select
                  id="task-assignee"
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {activeMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Due date" htmlFor="task-due">
                <input
                  id="task-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm font-mono tabular-nums"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Priority" htmlFor="task-prio">
                <select
                  id="task-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </FormField>

              <FormField label="Status" htmlFor="task-status">
                <select
                  id="task-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm"
                >
                  <option value="todo">To do</option>
                  <option value="in-progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </FormField>
            </div>

            {formError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
              >
                {editingTask ? 'Save changes' : 'Create task'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
