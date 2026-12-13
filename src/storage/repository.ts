import { AppState } from '../types';
import { appStateSchema } from './schema';

export const STORAGE_KEY = 'team-hub:app-state:v1';

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Prototype-only credential marker stored in browser localStorage.
 * Never claim this provides production authentication or encryption.
 */
export function makePasswordMarker(password: string): string {
  return `local:${password.trim()}`;
}

export function generateUniqueTeamCode(existingCodes: string[]): string {
  const taken = new Set(existingCodes);
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    if (!taken.has(code)) return code;
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function createEmptyState(): AppState {
  return {
    version: 1,
    users: [],
    teams: [],
    memberships: [],
    invitations: [],
    joinRequests: [],
    tasks: [],
    todos: [],
    payments: [],
    activityLog: [],
    session: null,
    preferences: {
      theme: 'light',
    },
  };
}

export function createDemoWorkspaceState(): AppState {
  const now = new Date();
  const iso = (daysOffset: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString();
  };
  const dateOnly = (daysOffset: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().slice(0, 10);
  };

  const ownerId = 'user-demo-owner';
  const leadId = 'user-demo-maya';
  const devId = 'user-demo-jordan';
  const opsId = 'user-demo-priya';
  const requesterId = 'user-demo-sam';
  const teamId = 'team-demo-northstar';

  return {
    version: 1,
    users: [
      {
        id: ownerId,
        name: 'Alex Rivera',
        email: 'alex@northstar.local',
        passwordMarker: makePasswordMarker('demo1234'),
        avatarInitials: 'AR',
        createdAt: iso(-28),
      },
      {
        id: leadId,
        name: 'Maya Chen',
        email: 'maya@northstar.local',
        passwordMarker: makePasswordMarker('demo1234'),
        avatarInitials: 'MC',
        createdAt: iso(-25),
      },
      {
        id: devId,
        name: 'Jordan Lee',
        email: 'jordan@northstar.local',
        passwordMarker: makePasswordMarker('demo1234'),
        avatarInitials: 'JL',
        createdAt: iso(-20),
      },
      {
        id: opsId,
        name: 'Priya Nair',
        email: 'priya@northstar.local',
        passwordMarker: makePasswordMarker('demo1234'),
        avatarInitials: 'PN',
        createdAt: iso(-16),
      },
      {
        id: requesterId,
        name: 'Sam Patel',
        email: 'sam@northstar.local',
        passwordMarker: makePasswordMarker('demo1234'),
        avatarInitials: 'SP',
        createdAt: iso(-2),
      },
    ],
    teams: [
      {
        id: teamId,
        name: 'Northstar Product Studio',
        description:
          'Solo-managed product team workspace tracking milestones, individual follow-ups, deliverables, and shared expenses.',
        sizeLimit: 12,
        code: '482910',
        ownerId,
        createdAt: iso(-28),
        updatedAt: iso(-1),
      },
    ],
    memberships: [
      {
        id: 'mem-1',
        teamId,
        userId: ownerId,
        role: 'owner',
        status: 'active',
        joinedAt: iso(-28),
      },
      {
        id: 'mem-2',
        teamId,
        userId: leadId,
        role: 'admin',
        status: 'active',
        joinedAt: iso(-25),
      },
      {
        id: 'mem-3',
        teamId,
        userId: devId,
        role: 'member',
        status: 'active',
        joinedAt: iso(-20),
      },
      {
        id: 'mem-4',
        teamId,
        userId: opsId,
        role: 'member',
        status: 'active',
        joinedAt: iso(-16),
      },
    ],
    invitations: [
      {
        id: 'inv-1',
        teamId,
        email: 'elena.brooks@studio.local',
        invitedBy: ownerId,
        status: 'pending',
        createdAt: iso(-3),
      },
    ],
    joinRequests: [
      {
        id: 'req-1',
        teamId,
        userId: requesterId,
        status: 'pending',
        createdAt: iso(-1),
      },
    ],
    tasks: [
      {
        id: 'task-1',
        teamId,
        title: 'Finalize Q4 release checklist',
        description: 'Verify QA sign-off criteria, changelog entries, and deployment notes.',
        assigneeId: ownerId,
        dueDate: dateOnly(2),
        priority: 'high',
        status: 'in-progress',
        createdBy: ownerId,
        createdAt: iso(-5),
        updatedAt: iso(-1),
      },
      {
        id: 'task-2',
        teamId,
        title: 'Audit onboarding flow copy & spacing',
        description: 'Review mobile 375px layout and empty-state guidance across all screens.',
        assigneeId: leadId,
        dueDate: dateOnly(4),
        priority: 'medium',
        status: 'todo',
        createdBy: ownerId,
        createdAt: iso(-4),
        updatedAt: iso(-4),
      },
      {
        id: 'task-3',
        teamId,
        title: 'Compile hardware vendor quotes',
        description: 'Compare 3 supplier lead times and update shared cost tracker.',
        assigneeId: opsId,
        dueDate: dateOnly(-1),
        priority: 'high',
        status: 'todo',
        createdBy: ownerId,
        createdAt: iso(-6),
        updatedAt: iso(-2),
      },
      {
        id: 'task-4',
        teamId,
        title: 'Configure local JSON backup routine',
        description: 'Export weekly snapshot from Settings and verify schema import.',
        assigneeId: devId,
        dueDate: dateOnly(-3),
        priority: 'low',
        status: 'done',
        createdBy: ownerId,
        createdAt: iso(-10),
        updatedAt: iso(-3),
      },
    ],
    todos: [
      {
        id: 'todo-1',
        teamId,
        title: 'Review Sam Patel join request in Team directory',
        note: 'Confirm role assignment before approving access.',
        category: 'team-ops',
        relatedMemberId: requesterId,
        dueDate: dateOnly(0),
        priority: 'high',
        completed: false,
        createdBy: ownerId,
        createdAt: iso(-1),
        updatedAt: iso(-1),
      },
      {
        id: 'todo-2',
        teamId,
        title: 'Check in individually on Maya’s onboarding design specs',
        note: 'Verify mobile breakpoint screenshots and typography scale.',
        category: 'follow-up',
        relatedMemberId: leadId,
        dueDate: dateOnly(1),
        priority: 'medium',
        completed: false,
        createdBy: ownerId,
        createdAt: iso(-2),
        updatedAt: iso(-2),
      },
      {
        id: 'todo-3',
        teamId,
        title: 'Reconcile December lab lunch and equipment split',
        note: 'Mark reimbursed items as settled in Payments.',
        category: 'personal',
        relatedMemberId: opsId,
        dueDate: dateOnly(2),
        priority: 'medium',
        completed: false,
        createdBy: ownerId,
        createdAt: iso(-2),
        updatedAt: iso(-2),
      },
      {
        id: 'todo-4',
        teamId,
        title: 'Prepare Demo Day milestone summary sheet',
        note: 'Single-page overview of completed tasks and active risks.',
        category: 'milestone',
        dueDate: dateOnly(4),
        priority: 'high',
        completed: false,
        createdBy: ownerId,
        createdAt: iso(-3),
        updatedAt: iso(-3),
      },
      {
        id: 'todo-5',
        teamId,
        title: 'Export team backup JSON before sprint review',
        note: 'Stored offline in local archive folder.',
        category: 'personal',
        dueDate: dateOnly(-1),
        priority: 'low',
        completed: true,
        createdBy: ownerId,
        createdAt: iso(-5),
        updatedAt: iso(-1),
      },
    ],
    payments: [
      {
        id: 'pay-1',
        teamId,
        title: 'Team sprint working lunch',
        amount: 68.0,
        currency: 'USD',
        paidBy: opsId,
        sharedWith: [ownerId, leadId, devId, opsId],
        date: dateOnly(-2),
        status: 'open',
        note: 'Split equally across all 4 active members.',
        createdBy: ownerId,
        createdAt: iso(-2),
      },
      {
        id: 'pay-2',
        teamId,
        title: 'Prototyping hardware & cable kit',
        amount: 96.0,
        currency: 'USD',
        paidBy: devId,
        sharedWith: [ownerId, devId, opsId],
        date: dateOnly(-5),
        status: 'open',
        note: 'Shared lab supplies for Sprint 3.',
        createdBy: ownerId,
        createdAt: iso(-5),
      },
      {
        id: 'pay-3',
        teamId,
        title: 'Presentation board printing',
        amount: 40.0,
        currency: 'USD',
        paidBy: leadId,
        sharedWith: [ownerId, leadId, devId, opsId],
        date: dateOnly(-10),
        status: 'settled',
        note: 'Reimbursed in full.',
        createdBy: ownerId,
        createdAt: iso(-10),
        settledAt: iso(-6),
      },
    ],
    activityLog: [
      {
        id: 'act-1',
        teamId,
        category: 'task',
        type: 'todo_completed',
        actorId: ownerId,
        title: 'Completed to-do "Export team backup JSON before sprint review"',
        detail: 'Low priority · Personal checklist',
        createdAt: iso(-1),
      },
      {
        id: 'act-2',
        teamId,
        category: 'member',
        type: 'member_invited',
        actorId: ownerId,
        title: 'Prepared invitation for elena.brooks@studio.local',
        detail: 'Pending local invite using team code 482 910',
        createdAt: iso(-3),
      },
      {
        id: 'act-3',
        teamId,
        category: 'task',
        type: 'task_completed',
        actorId: devId,
        title: 'Completed task "Configure local JSON backup routine"',
        detail: 'Marked done on team checklist',
        createdAt: iso(-3),
      },
      {
        id: 'act-4',
        teamId,
        category: 'payment',
        type: 'payment_settled',
        actorId: ownerId,
        title: 'Settled "Presentation board printing" (USD 40.00)',
        detail: 'Split equally across 4 members',
        createdAt: iso(-6),
      },
      {
        id: 'act-5',
        teamId,
        category: 'member',
        type: 'member_added',
        actorId: ownerId,
        title: 'Added Priya Nair to Northstar Product Studio',
        detail: 'Assigned role: Member',
        createdAt: iso(-16),
      },
      {
        id: 'act-6',
        teamId,
        category: 'member',
        type: 'member_role_changed',
        actorId: ownerId,
        title: 'Promoted Maya Chen to Admin',
        detail: 'Updated team workspace permissions',
        createdAt: iso(-22),
      },
      {
        id: 'act-7',
        teamId,
        category: 'project',
        type: 'project_created',
        actorId: ownerId,
        title: 'Created project workspace "Northstar Product Studio"',
        detail: 'Capacity 12 members · Code 482 910',
        createdAt: iso(-28),
      },
    ],
    session: {
      userId: ownerId,
      activeTeamId: teamId,
    },
    preferences: {
      theme: 'light',
    },
  };
}

export interface LoadStateResult {
  state: AppState;
  corrupted: boolean;
  errorMessage?: string;
}

export function loadState(): LoadStateResult {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createEmptyState(), corrupted: false };
    }
    const parsedJson = JSON.parse(raw);
    const validated = appStateSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        state: createEmptyState(),
        corrupted: true,
        errorMessage: 'Stored local workspace data did not match the expected schema.',
      };
    }
    return { state: validated.data, corrupted: false };
  } catch {
    return {
      state: createEmptyState(),
      corrupted: true,
      errorMessage: 'Stored local workspace data contains malformed JSON.',
    };
  }
}

export function saveState(state: AppState): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to save to browser localStorage (storage quota may be full).',
    };
  }
}

export function updateState(updater: (current: AppState) => AppState): {
  state: AppState;
  ok: boolean;
  error?: string;
} {
  const { state: current } = loadState();
  const next = updater(current);
  const res = saveState(next);
  return { state: next, ...res };
}

export function exportState(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `team-hub-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importState(
  file: File
): Promise<{ ok: true; state: AppState } | { ok: false; error: string }> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const validated = appStateSchema.safeParse(parsed);
    if (!validated.success) {
      return {
        ok: false,
        error: 'The selected JSON file is not a valid Team Hub backup (schema mismatch).',
      };
    }
    const saved = saveState(validated.data);
    if (!saved.ok) {
      return { ok: false, error: saved.error || 'Failed to persist imported data.' };
    }
    return { ok: true, state: validated.data };
  } catch {
    return {
      ok: false,
      error: 'Could not read or parse the selected file as valid JSON.',
    };
  }
}

export function resetState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
