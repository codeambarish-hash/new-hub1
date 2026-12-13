import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActionResult,
  ActivityCategory,
  ActivityEventType,
  ActivityLogEntry,
  AppState,
  JoinRequest,
  MemberRole,
  Membership,
  PaymentRecord,
  PaymentStatus,
  PriorityLevel,
  Task,
  TaskStatus,
  Team,
  ThemePreference,
  TodoCategory,
  TodoItem,
  User,
} from '../types';
import {
  createDemoWorkspaceState,
  createEmptyState,
  exportState,
  generateId,
  generateUniqueTeamCode,
  getInitials,
  importState,
  loadState,
  makePasswordMarker,
  resetState,
  saveState,
} from '../storage/repository';
import { emailInputSchema, teamCodeSchema } from '../storage/schema';
import { useToast } from './ToastContext';

interface AppContextValue {
  state: AppState;
  storageCorrupted: boolean;
  storageError: string | null;
  acknowledgeCorruptedStorage: () => void;

  currentUser: User | null;
  activeTeam: Team | null;
  activeMembership: Membership | null;
  userTeams: Team[];

  // Auth
  createAccount: (input: { name: string; email: string; password: string }) => ActionResult<User>;
  signIn: (input: { email: string; password: string }) => ActionResult<User>;
  useDemoAccount: () => void;
  signOut: () => void;
  updateProfile: (input: { name: string; avatarInitials?: string }) => ActionResult;

  // Teams & Joining
  createTeam: (input: {
    name: string;
    sizeLimit: number;
    description?: string;
    ownerDisplayName?: string;
  }) => ActionResult<Team>;
  selectTeam: (teamId: string) => void;
  findTeamByCode: (rawCode: string) => ActionResult<{ team: Team; owner: User | undefined }>;
  submitJoinRequest: (teamId: string) => ActionResult<JoinRequest>;
  resetRejectedJoinRequest: (requestId: string) => ActionResult;

  // Invitations & Members (including single-user direct add)
  prepareInvitation: (email: string) => ActionResult;
  revokeInvitation: (invitationId: string) => ActionResult;
  addMemberDirectly: (input: {
    name: string;
    email: string;
    role: Exclude<MemberRole, 'owner'>;
  }) => ActionResult;
  reviewJoinRequest: (requestId: string, decision: 'approved' | 'rejected') => ActionResult;
  changeMemberRole: (membershipId: string, role: MemberRole) => ActionResult;
  removeMember: (membershipId: string) => ActionResult;
  updateTeamSettings: (input: { name: string; description?: string; sizeLimit: number }) => ActionResult;

  // Individual To-Do List (Single-user solo team management)
  addTodo: (input: {
    title: string;
    note?: string;
    category: TodoCategory;
    relatedMemberId?: string;
    dueDate?: string;
    priority: PriorityLevel;
  }) => ActionResult<TodoItem>;
  updateTodo: (
    todoId: string,
    updates: Partial<Pick<TodoItem, 'title' | 'note' | 'category' | 'relatedMemberId' | 'dueDate' | 'priority' | 'completed'>>
  ) => ActionResult;
  toggleTodo: (todoId: string) => ActionResult;
  deleteTodo: (todoId: string) => ActionResult;
  clearCompletedTodos: () => ActionResult;

  // Tasks
  addTask: (input: {
    title: string;
    description?: string;
    assigneeId?: string;
    dueDate?: string;
    priority: PriorityLevel;
    status?: TaskStatus;
  }) => ActionResult<Task>;
  updateTask: (
    taskId: string,
    updates: Partial<Pick<Task, 'title' | 'description' | 'assigneeId' | 'dueDate' | 'priority' | 'status'>>
  ) => ActionResult;
  deleteTask: (taskId: string) => ActionResult;

  // Payments & Cost Sharing
  recordPayment: (input: {
    title: string;
    amount: number;
    currency: string;
    paidBy: string;
    sharedWith: string[];
    date: string;
    note?: string;
  }) => ActionResult<PaymentRecord>;
  updatePaymentStatus: (paymentId: string, status: PaymentStatus) => ActionResult;
  deletePayment: (paymentId: string) => ActionResult;

  // Preferences & Data lifecycle
  setThemePreference: (theme: ThemePreference) => void;
  exportWorkspaceJson: () => void;
  importWorkspaceJson: (file: File) => Promise<ActionResult>;
  resetWorkspaceData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeActivityEntry(input: {
  teamId: string;
  category: ActivityCategory;
  type: ActivityEventType;
  actorId?: string;
  title: string;
  detail?: string;
  createdAt?: string;
}): ActivityLogEntry {
  return {
    id: generateId('act'),
    teamId: input.teamId,
    category: input.category,
    type: input.type,
    actorId: input.actorId,
    title: input.title,
    detail: input.detail,
    createdAt: input.createdAt || new Date().toISOString(),
  };
}

function prependActivity(list: ActivityLogEntry[], entry: ActivityLogEntry): ActivityLogEntry[] {
  return [entry, ...list].slice(0, 200);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();

  const initialLoad = useMemo(() => loadState(), []);
  const [state, setState] = useState<AppState>(initialLoad.state);
  const [storageCorrupted, setStorageCorrupted] = useState<boolean>(initialLoad.corrupted);
  const [storageError, setStorageError] = useState<string | null>(initialLoad.errorMessage || null);

  const commitState = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setState((prev) => {
        const next = updater(prev);
        const res = saveState(next);
        if (!res.ok && res.error) {
          showToast(res.error, 'error');
        }
        return next;
      });
    },
    [showToast]
  );

  // Sync dark/light/system theme with documentElement
  useEffect(() => {
    const apply = () => {
      const pref = state.preferences.theme;
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = pref === 'dark' || (pref === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', shouldBeDark);
    };
    apply();
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.preferences.theme]);

  const acknowledgeCorruptedStorage = useCallback(() => {
    resetState();
    const fresh = createEmptyState();
    saveState(fresh);
    setState(fresh);
    setStorageCorrupted(false);
    setStorageError(null);
    showToast('Workspace reset to a clean default state.', 'info');
  }, [showToast]);

  const currentUser = useMemo(() => {
    if (!state.session) return null;
    return state.users.find((u) => u.id === state.session?.userId) || null;
  }, [state.session, state.users]);

  const activeUserMemberships = useMemo(() => {
    if (!currentUser) return [];
    return state.memberships.filter((m) => m.userId === currentUser.id && m.status === 'active');
  }, [currentUser, state.memberships]);

  const userTeams = useMemo(() => {
    const teamIds = new Set(activeUserMemberships.map((m) => m.teamId));
    return state.teams.filter((t) => teamIds.has(t.id));
  }, [activeUserMemberships, state.teams]);

  const activeTeam = useMemo(() => {
    if (!currentUser || userTeams.length === 0) return null;
    if (state.session?.activeTeamId) {
      const found = userTeams.find((t) => t.id === state.session?.activeTeamId);
      if (found) return found;
    }
    return userTeams[0];
  }, [currentUser, userTeams, state.session?.activeTeamId]);

  const activeMembership = useMemo(() => {
    if (!currentUser || !activeTeam) return null;
    return (
      state.memberships.find(
        (m) => m.teamId === activeTeam.id && m.userId === currentUser.id && m.status === 'active'
      ) || null
    );
  }, [currentUser, activeTeam, state.memberships]);

  // --- Auth ---
  const createAccount = useCallback(
    (input: { name: string; email: string; password: string }): ActionResult<User> => {
      const name = input.name.trim();
      const emailCheck = emailInputSchema.safeParse(input.email);
      if (name.length < 2) {
        return { ok: false, error: 'Full name must be at least 2 characters.' };
      }
      if (!emailCheck.success) {
        return { ok: false, error: emailCheck.error.issues[0]?.message || 'Invalid email address.' };
      }
      if (input.password.trim().length < 4) {
        return { ok: false, error: 'Password must be at least 4 characters for this local demo.' };
      }
      const normalizedEmail = emailCheck.data.toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return { ok: false, error: 'A local account with this email already exists. Try signing in.' };
      }

      const newUser: User = {
        id: generateId('user'),
        name,
        email: normalizedEmail,
        passwordMarker: makePasswordMarker(input.password),
        avatarInitials: getInitials(name),
        createdAt: new Date().toISOString(),
      };

      commitState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        session: { userId: newUser.id },
      }));
      showToast(`Welcome, ${newUser.name}. Local account created.`);
      return { ok: true, data: newUser };
    },
    [state.users, commitState, showToast]
  );

  const signIn = useCallback(
    (input: { email: string; password: string }): ActionResult<User> => {
      const emailCheck = emailInputSchema.safeParse(input.email);
      if (!emailCheck.success) {
        return { ok: false, error: 'Enter a valid email address.' };
      }
      const normalizedEmail = emailCheck.data.toLowerCase();
      const match = state.users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!match || match.passwordMarker !== makePasswordMarker(input.password)) {
        return {
          ok: false,
          error: 'No local account matched those credentials. Check your details or use the demo account.',
        };
      }
      const firstActive = state.memberships.find(
        (m) => m.userId === match.id && m.status === 'active'
      );
      commitState((prev) => ({
        ...prev,
        session: { userId: match.id, activeTeamId: firstActive?.teamId },
      }));
      showToast(`Signed in as ${match.name}.`);
      return { ok: true, data: match };
    },
    [state.users, state.memberships, commitState, showToast]
  );

  const useDemoAccount = useCallback(() => {
    const demoEmail = 'alex@northstar.local';
    const existingDemo = state.users.find((u) => u.email.toLowerCase() === demoEmail);
    if (existingDemo) {
      const demoTeam = state.memberships.find(
        (m) => m.userId === existingDemo.id && m.status === 'active'
      );
      commitState((prev) => ({
        ...prev,
        session: { userId: existingDemo.id, activeTeamId: demoTeam?.teamId },
      }));
      showToast('Signed into the local demo workspace.');
      return;
    }

    const demo = createDemoWorkspaceState();
    commitState((prev) => ({
      ...demo,
      users: [...demo.users, ...prev.users.filter((u) => !demo.users.some((d) => d.email === u.email))],
      teams: [...demo.teams, ...prev.teams.filter((t) => !demo.teams.some((d) => d.id === t.id))],
      memberships: [...demo.memberships, ...prev.memberships],
      invitations: [...demo.invitations, ...prev.invitations],
      joinRequests: [...demo.joinRequests, ...prev.joinRequests],
      tasks: [...demo.tasks, ...prev.tasks],
      todos: [...demo.todos, ...prev.todos],
      payments: [...demo.payments, ...prev.payments],
      activityLog: [...demo.activityLog, ...prev.activityLog],
      preferences: prev.preferences,
    }));
    showToast('Loaded local demo workspace (Northstar Product Studio).');
  }, [state.users, state.memberships, commitState, showToast]);

  const signOut = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      session: null,
    }));
    showToast('Signed out of local session.', 'info');
  }, [commitState, showToast]);

  const updateProfile = useCallback(
    (input: { name: string; avatarInitials?: string }): ActionResult => {
      if (!currentUser) return { ok: false, error: 'You must be signed in.' };
      const name = input.name.trim();
      if (name.length < 2) return { ok: false, error: 'Display name must be at least 2 characters.' };
      const initials = (input.avatarInitials?.trim() || getInitials(name)).slice(0, 3).toUpperCase();
      commitState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, name, avatarInitials: initials } : u
        ),
      }));
      showToast('Profile updated.');
      return { ok: true };
    },
    [currentUser, commitState, showToast]
  );

  // --- Teams & Joining ---
  const createTeam = useCallback(
    (input: {
      name: string;
      sizeLimit: number;
      description?: string;
      ownerDisplayName?: string;
    }): ActionResult<Team> => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      const name = input.name.trim();
      if (name.length < 2 || name.length > 80) {
        return { ok: false, error: 'Team name must be between 2 and 80 characters.' };
      }
      if (!Number.isInteger(input.sizeLimit) || input.sizeLimit < 1 || input.sizeLimit > 500) {
        return { ok: false, error: 'Team size must be a whole number between 1 and 500.' };
      }

      const now = new Date().toISOString();
      const code = generateUniqueTeamCode(state.teams.map((t) => t.code));
      const newTeam: Team = {
        id: generateId('team'),
        name,
        description: input.description?.trim() || undefined,
        sizeLimit: input.sizeLimit,
        code,
        ownerId: currentUser.id,
        createdAt: now,
        updatedAt: now,
      };
      const ownerMembership: Membership = {
        id: generateId('mem'),
        teamId: newTeam.id,
        userId: currentUser.id,
        role: 'owner',
        status: 'active',
        joinedAt: now,
      };
      const welcomeTask: Task = {
        id: generateId('task'),
        teamId: newTeam.id,
        title: `Set up ${name} workspace & invite members`,
        description: 'Review team capacity, share the 6-digit code, and outline your first sprint.',
        assigneeId: currentUser.id,
        priority: 'medium',
        status: 'todo',
        createdBy: currentUser.id,
        createdAt: now,
        updatedAt: now,
      };
      const welcomeTodo: TodoItem = {
        id: generateId('todo'),
        teamId: newTeam.id,
        title: `Add team members or share code ${code}`,
        note: 'Manage your team roster directly from Team Directory or Invite screen.',
        category: 'team-ops',
        priority: 'high',
        completed: false,
        createdBy: currentUser.id,
        createdAt: now,
        updatedAt: now,
      };

      const ownerNameUpdate = input.ownerDisplayName?.trim();

      commitState((prev) => ({
        ...prev,
        users:
          ownerNameUpdate && ownerNameUpdate.length >= 2
            ? prev.users.map((u) =>
                u.id === currentUser.id
                  ? { ...u, name: ownerNameUpdate, avatarInitials: getInitials(ownerNameUpdate) }
                  : u
              )
            : prev.users,
        teams: [...prev.teams, newTeam],
        memberships: [...prev.memberships, ownerMembership],
        tasks: [...prev.tasks, welcomeTask],
        todos: [...prev.todos, welcomeTodo],
        activityLog: prependActivity(
          prev.activityLog,
          makeActivityEntry({
            teamId: newTeam.id,
            category: 'project',
            type: 'project_created',
            actorId: currentUser.id,
            title: `Created project workspace "${name}"`,
            detail: `Capacity ${input.sizeLimit} · Code ${code.slice(0, 3)} ${code.slice(3)}`,
            createdAt: now,
          })
        ),
        session: { userId: currentUser.id, activeTeamId: newTeam.id },
      }));
      showToast(`Team "${name}" created with code ${code}.`);
      return { ok: true, data: newTeam };
    },
    [currentUser, state.teams, commitState, showToast]
  );

  const selectTeam = useCallback(
    (teamId: string) => {
      if (!currentUser) return;
      const isMember = state.memberships.some(
        (m) => m.teamId === teamId && m.userId === currentUser.id && m.status === 'active'
      );
      if (!isMember) return;
      commitState((prev) => ({
        ...prev,
        session: prev.session ? { ...prev.session, activeTeamId: teamId } : null,
      }));
    },
    [currentUser, state.memberships, commitState]
  );

  const findTeamByCode = useCallback(
    (rawCode: string): ActionResult<{ team: Team; owner: User | undefined }> => {
      const parsed = teamCodeSchema.safeParse(rawCode);
      if (!parsed.success) {
        return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid 6-digit team code.' };
      }
      const team = state.teams.find((t) => t.code === parsed.data);
      if (!team) {
        return {
          ok: false,
          error: `No team with code ${parsed.data} exists in this browser's local storage.`,
        };
      }
      const owner = state.users.find((u) => u.id === team.ownerId);
      return { ok: true, data: { team, owner } };
    },
    [state.teams, state.users]
  );

  const submitJoinRequest = useCallback(
    (teamId: string): ActionResult<JoinRequest> => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      const team = state.teams.find((t) => t.id === teamId);
      if (!team) return { ok: false, error: 'Team not found.' };

      const alreadyActive = state.memberships.some(
        (m) => m.teamId === teamId && m.userId === currentUser.id && m.status === 'active'
      );
      if (alreadyActive) {
        return { ok: false, error: `You are already an active member of ${team.name}.` };
      }

      const activeCount = state.memberships.filter(
        (m) => m.teamId === teamId && m.status === 'active'
      ).length;
      if (activeCount >= team.sizeLimit) {
        return { ok: false, error: `${team.name} has reached its member capacity (${team.sizeLimit}).` };
      }

      const existingReq = state.joinRequests.find(
        (r) => r.teamId === teamId && r.userId === currentUser.id
      );
      if (existingReq) {
        if (existingReq.status === 'pending') {
          return { ok: true, data: existingReq };
        }
        if (existingReq.status === 'rejected') {
          return {
            ok: false,
            error: 'Your previous join request was rejected. Reset the request on its status page before trying again.',
          };
        }
      }

      const req: JoinRequest = {
        id: generateId('req'),
        teamId,
        userId: currentUser.id,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      commitState((prev) => ({
        ...prev,
        joinRequests: [...prev.joinRequests, req],
      }));
      showToast(`Join request submitted for ${team.name}.`);
      return { ok: true, data: req };
    },
    [currentUser, state.teams, state.memberships, state.joinRequests, commitState, showToast]
  );

  const resetRejectedJoinRequest = useCallback(
    (requestId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      const req = state.joinRequests.find((r) => r.id === requestId && r.userId === currentUser.id);
      if (!req || req.status !== 'rejected') {
        return { ok: false, error: 'Only rejected requests can be reset.' };
      }
      commitState((prev) => ({
        ...prev,
        joinRequests: prev.joinRequests.filter((r) => r.id !== requestId),
      }));
      showToast('Rejected request cleared. You can submit a new code.', 'info');
      return { ok: true };
    },
    [currentUser, state.joinRequests, commitState, showToast]
  );

  // --- Invitations & Members ---
  const prepareInvitation = useCallback(
    (email: string): ActionResult => {
      if (!currentUser || !activeTeam || !activeMembership) {
        return { ok: false, error: 'No active team selected.' };
      }
      if (activeMembership.role !== 'owner' && activeMembership.role !== 'admin') {
        return { ok: false, error: 'Only owners and admins can prepare invitations.' };
      }
      const parsed = emailInputSchema.safeParse(email);
      if (!parsed.success) {
        return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid email.' };
      }
      const normalized = parsed.data.toLowerCase();

      const dupInvite = state.invitations.some(
        (i) => i.teamId === activeTeam.id && i.email.toLowerCase() === normalized && i.status === 'pending'
      );
      if (dupInvite) {
        return { ok: false, error: `A pending invitation for ${normalized} already exists.` };
      }

      const existingUser = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (
        existingUser &&
        state.memberships.some(
          (m) => m.teamId === activeTeam.id && m.userId === existingUser.id && m.status === 'active'
        )
      ) {
        return { ok: false, error: `${normalized} is already an active team member.` };
      }

      const activeCount = state.memberships.filter(
        (m) => m.teamId === activeTeam.id && m.status === 'active'
      ).length;
      if (activeCount >= activeTeam.sizeLimit) {
        return { ok: false, error: `Team is at its configured capacity of ${activeTeam.sizeLimit}.` };
      }

      commitState((prev) => ({
        ...prev,
        invitations: [
          {
            id: generateId('inv'),
            teamId: activeTeam.id,
            email: normalized,
            invitedBy: currentUser.id,
            status: 'pending',
            createdAt: new Date().toISOString(),
          },
          ...prev.invitations,
        ],
        activityLog: prependActivity(
          prev.activityLog,
          makeActivityEntry({
            teamId: activeTeam.id,
            category: 'member',
            type: 'member_invited',
            actorId: currentUser.id,
            title: `Prepared invitation for ${normalized}`,
            detail: `Invite code ${activeTeam.code.slice(0, 3)} ${activeTeam.code.slice(3)}`,
          })
        ),
      }));
      showToast(`Invitation prepared for ${normalized}.`);
      return { ok: true };
    },
    [currentUser, activeTeam, activeMembership, state.invitations, state.users, state.memberships, commitState, showToast]
  );

  const revokeInvitation = useCallback(
    (invitationId: string): ActionResult => {
      if (!activeMembership || (activeMembership.role !== 'owner' && activeMembership.role !== 'admin')) {
        return { ok: false, error: 'Only owners and admins can revoke invitations.' };
      }
      commitState((prev) => ({
        ...prev,
        invitations: prev.invitations.map((inv) =>
          inv.id === invitationId ? { ...inv, status: 'revoked' } : inv
        ),
      }));
      showToast('Invitation revoked.', 'info');
      return { ok: true };
    },
    [activeMembership, commitState, showToast]
  );

  /** Single-user convenience: lets the solo manager add team members directly into the directory. */
  const addMemberDirectly = useCallback(
    (input: { name: string; email: string; role: Exclude<MemberRole, 'owner'> }): ActionResult => {
      if (!activeTeam || !activeMembership) return { ok: false, error: 'No active team.' };
      if (activeMembership.role !== 'owner' && activeMembership.role !== 'admin') {
        return { ok: false, error: 'Only owners and admins can add members.' };
      }
      const name = input.name.trim();
      if (name.length < 2) return { ok: false, error: 'Member name must be at least 2 characters.' };
      const emailCheck = emailInputSchema.safeParse(input.email);
      if (!emailCheck.success) {
        return { ok: false, error: emailCheck.error.issues[0]?.message || 'Enter a valid email.' };
      }
      const normalized = emailCheck.data.toLowerCase();

      const activeCount = state.memberships.filter(
        (m) => m.teamId === activeTeam.id && m.status === 'active'
      ).length;
      if (activeCount >= activeTeam.sizeLimit) {
        return { ok: false, error: `Team capacity (${activeTeam.sizeLimit}) reached.` };
      }

      const existingUser = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (
        existingUser &&
        state.memberships.some(
          (m) => m.teamId === activeTeam.id && m.userId === existingUser.id && m.status === 'active'
        )
      ) {
        return { ok: false, error: 'This person is already an active member of the team.' };
      }

      const now = new Date().toISOString();
      const targetUser: User = existingUser || {
        id: generateId('user'),
        name,
        email: normalized,
        passwordMarker: makePasswordMarker('member1234'),
        avatarInitials: getInitials(name),
        createdAt: now,
      };

      commitState((prev) => {
        const users = existingUser ? prev.users : [...prev.users, targetUser];
        const existingMem = prev.memberships.find(
          (m) => m.teamId === activeTeam.id && m.userId === targetUser.id
        );
        const memberships = existingMem
          ? prev.memberships.map((m) =>
              m.id === existingMem.id
                ? { ...m, role: input.role, status: 'active' as const, joinedAt: now }
                : m
            )
          : [
              ...prev.memberships,
              {
                id: generateId('mem'),
                teamId: activeTeam.id,
                userId: targetUser.id,
                role: input.role,
                status: 'active' as const,
                joinedAt: now,
              },
            ];
        return {
          ...prev,
          users,
          memberships,
          activityLog: prependActivity(
            prev.activityLog,
            makeActivityEntry({
              teamId: activeTeam.id,
              category: 'member',
              type: 'member_added',
              actorId: currentUser?.id,
              title: `Added ${name} to ${activeTeam.name}`,
              detail: `Role assigned: ${input.role === 'admin' ? 'Admin' : 'Member'}`,
              createdAt: now,
            })
          ),
        };
      });
      showToast(`${name} added to ${activeTeam.name}.`);
      return { ok: true };
    },
    [activeTeam, activeMembership, state.memberships, state.users, commitState, showToast]
  );

  const reviewJoinRequest = useCallback(
    (requestId: string, decision: 'approved' | 'rejected'): ActionResult => {
      if (!activeTeam || !activeMembership || activeMembership.role !== 'owner') {
        return { ok: false, error: 'Only the team owner can review join requests.' };
      }
      const req = state.joinRequests.find((r) => r.id === requestId && r.teamId === activeTeam.id);
      if (!req || req.status !== 'pending') {
        return { ok: false, error: 'Join request is no longer pending.' };
      }
      if (decision === 'approved') {
        const activeCount = state.memberships.filter(
          (m) => m.teamId === activeTeam.id && m.status === 'active'
        ).length;
        if (activeCount >= activeTeam.sizeLimit) {
          return { ok: false, error: `Cannot approve: team has reached capacity (${activeTeam.sizeLimit}).` };
        }
      }

      const now = new Date().toISOString();
      commitState((prev) => {
        const joinRequests = prev.joinRequests.map((r) =>
          r.id === requestId ? { ...r, status: decision, reviewedAt: now } : r
        );
        let memberships = prev.memberships;
        if (decision === 'approved') {
          const existing = prev.memberships.find(
            (m) => m.teamId === activeTeam.id && m.userId === req.userId
          );
          if (existing) {
            memberships = prev.memberships.map((m) =>
              m.id === existing.id ? { ...m, status: 'active' as const, joinedAt: now } : m
            );
          } else {
            memberships = [
              ...prev.memberships,
              {
                id: generateId('mem'),
                teamId: activeTeam.id,
                userId: req.userId,
                role: 'member' as const,
                status: 'active' as const,
                joinedAt: now,
              },
            ];
          }
        }
        const requesterName =
          prev.users.find((u) => u.id === req.userId)?.name || 'Team member';
        return {
          ...prev,
          joinRequests,
          memberships,
          activityLog: prependActivity(
            prev.activityLog,
            makeActivityEntry({
              teamId: activeTeam.id,
              category: 'member',
              type: decision === 'approved' ? 'member_approved' : 'member_rejected',
              actorId: currentUser?.id,
              title:
                decision === 'approved'
                  ? `Approved ${requesterName}'s join request`
                  : `Rejected ${requesterName}'s join request`,
              detail: decision === 'approved' ? 'Added as active team member' : undefined,
              createdAt: now,
            })
          ),
        };
      });
      showToast(decision === 'approved' ? 'Join request approved.' : 'Join request rejected.', 'info');
      return { ok: true };
    },
    [activeTeam, activeMembership, state.joinRequests, state.memberships, commitState, showToast]
  );

  const changeMemberRole = useCallback(
    (membershipId: string, role: MemberRole): ActionResult => {
      if (!activeTeam || !activeMembership || activeMembership.role !== 'owner') {
        return { ok: false, error: 'Only the team owner can change roles.' };
      }
      const target = state.memberships.find((m) => m.id === membershipId && m.teamId === activeTeam.id);
      if (!target) return { ok: false, error: 'Member not found.' };

      const activeOwners = state.memberships.filter(
        (m) => m.teamId === activeTeam.id && m.status === 'active' && m.role === 'owner'
      );
      if (target.role === 'owner' && role !== 'owner' && activeOwners.length <= 1) {
        return { ok: false, error: 'Cannot demote the only team owner.' };
      }

      commitState((prev) => {
        const targetUser = prev.users.find((u) => u.id === target.userId);
        return {
          ...prev,
          memberships: prev.memberships.map((m) => (m.id === membershipId ? { ...m, role } : m)),
          activityLog: prependActivity(
            prev.activityLog,
            makeActivityEntry({
              teamId: activeTeam.id,
              category: 'member',
              type: 'member_role_changed',
              actorId: currentUser?.id,
              title: `Updated ${targetUser?.name || 'member'}'s role to ${role}`,
              detail: 'Team directory permissions updated',
            })
          ),
        };
      });
      showToast(`Member role updated to ${role}.`);
      return { ok: true };
    },
    [activeTeam, activeMembership, state.memberships, commitState, showToast]
  );

  const removeMember = useCallback(
    (membershipId: string): ActionResult => {
      if (!activeTeam || !activeMembership || activeMembership.role !== 'owner') {
        return { ok: false, error: 'Only the team owner can remove members.' };
      }
      const target = state.memberships.find((m) => m.id === membershipId && m.teamId === activeTeam.id);
      if (!target) return { ok: false, error: 'Member not found.' };

      const activeOwners = state.memberships.filter(
        (m) => m.teamId === activeTeam.id && m.status === 'active' && m.role === 'owner'
      );
      if (target.role === 'owner' && activeOwners.length <= 1) {
        return { ok: false, error: 'Cannot remove the only owner of the team.' };
      }

      commitState((prev) => {
        const targetUser = prev.users.find((u) => u.id === target.userId);
        return {
          ...prev,
          memberships: prev.memberships.map((m) =>
            m.id === membershipId ? { ...m, status: 'removed' } : m
          ),
          activityLog: prependActivity(
            prev.activityLog,
            makeActivityEntry({
              teamId: activeTeam.id,
              category: 'member',
              type: 'member_removed',
              actorId: currentUser?.id,
              title: `Removed ${targetUser?.name || 'member'} from ${activeTeam.name}`,
              detail: 'Membership marked removed',
            })
          ),
        };
      });
      showToast('Member marked as removed.', 'info');
      return { ok: true };
    },
    [activeTeam, activeMembership, state.memberships, commitState, showToast]
  );

  const updateTeamSettings = useCallback(
    (input: { name: string; description?: string; sizeLimit: number }): ActionResult => {
      if (!activeTeam || !activeMembership || activeMembership.role !== 'owner') {
        return { ok: false, error: 'Only the team owner can update team settings.' };
      }
      const name = input.name.trim();
      if (name.length < 2 || name.length > 80) {
        return { ok: false, error: 'Team name must be between 2 and 80 characters.' };
      }
      const activeCount = state.memberships.filter(
        (m) => m.teamId === activeTeam.id && m.status === 'active'
      ).length;
      if (!Number.isInteger(input.sizeLimit) || input.sizeLimit < activeCount || input.sizeLimit > 500) {
        return {
          ok: false,
          error: `Team size must be between current active member count (${activeCount}) and 500.`,
        };
      }
      commitState((prev) => ({
        ...prev,
        teams: prev.teams.map((t) =>
          t.id === activeTeam.id
            ? {
                ...t,
                name,
                description: input.description?.trim() || undefined,
                sizeLimit: input.sizeLimit,
                updatedAt: new Date().toISOString(),
              }
            : t
        ),
        activityLog: prependActivity(
          prev.activityLog,
          makeActivityEntry({
            teamId: activeTeam.id,
            category: 'project',
            type: 'project_updated',
            actorId: currentUser?.id,
            title: `Updated project settings for "${name}"`,
            detail: `Member capacity set to ${input.sizeLimit}`,
          })
        ),
      }));
      showToast('Team details saved.');
      return { ok: true };
    },
    [activeTeam, activeMembership, state.memberships, commitState, showToast]
  );

  // --- Individual To-Do List ---
  const addTodo = useCallback(
    (input: {
      title: string;
      note?: string;
      category: TodoCategory;
      relatedMemberId?: string;
      dueDate?: string;
      priority: PriorityLevel;
    }): ActionResult<TodoItem> => {
      if (!currentUser || !activeTeam) return { ok: false, error: 'No active workspace.' };
      const title = input.title.trim();
      if (!title) return { ok: false, error: 'To-do item title is required.' };
      const now = new Date().toISOString();
      const item: TodoItem = {
        id: generateId('todo'),
        teamId: activeTeam.id,
        title,
        note: input.note?.trim() || undefined,
        category: input.category,
        relatedMemberId: input.relatedMemberId || undefined,
        dueDate: input.dueDate || undefined,
        priority: input.priority,
        completed: false,
        createdBy: currentUser.id,
        createdAt: now,
        updatedAt: now,
      };
      commitState((prev) => ({
        ...prev,
        todos: [item, ...prev.todos],
        activityLog: prependActivity(
          prev.activityLog,
          makeActivityEntry({
            teamId: activeTeam.id,
            category: 'task',
            type: 'todo_created',
            actorId: currentUser.id,
            title: `Added to-do "${item.title}"`,
            detail: `${item.priority.charAt(0).toUpperCase() + item.priority.slice(1)} priority`,
            createdAt: now,
          })
        ),
      }));
      showToast('Added to your To-Do List.');
      return { ok: true, data: item };
    },
    [currentUser, activeTeam, commitState, showToast]
  );

  const updateTodo = useCallback(
    (
      todoId: string,
      updates: Partial<
        Pick<
          TodoItem,
          'title' | 'note' | 'category' | 'relatedMemberId' | 'dueDate' | 'priority' | 'completed'
        >
      >
    ): ActionResult => {
      if (!currentUser || !activeTeam) return { ok: false, error: 'No active workspace.' };
      if (updates.title !== undefined && !updates.title.trim()) {
        return { ok: false, error: 'Title cannot be empty.' };
      }
      commitState((prev) => ({
        ...prev,
        todos: prev.todos.map((item) =>
          item.id === todoId && item.teamId === activeTeam.id
            ? {
                ...item,
                ...updates,
                title: updates.title !== undefined ? updates.title.trim() : item.title,
                updatedAt: new Date().toISOString(),
              }
            : item
        ),
      }));
      showToast('To-do updated.');
      return { ok: true };
    },
    [currentUser, activeTeam, commitState, showToast]
  );

  const toggleTodo = useCallback(
    (todoId: string): ActionResult => {
      if (!activeTeam) return { ok: false, error: 'No active workspace.' };
      commitState((prev) => {
        const target = prev.todos.find((item) => item.id === todoId && item.teamId === activeTeam.id);
        if (!target) return prev;
        const nextCompleted = !target.completed;
        const now = new Date().toISOString();
        return {
          ...prev,
          todos: prev.todos.map((item) =>
            item.id === todoId && item.teamId === activeTeam.id
              ? { ...item, completed: nextCompleted, updatedAt: now }
              : item
          ),
          activityLog: prependActivity(
            prev.activityLog,
            makeActivityEntry({
              teamId: activeTeam.id,
              category: 'task',
              type: nextCompleted ? 'todo_completed' : 'todo_reopened',
              actorId: currentUser?.id,
              title: nextCompleted
                ? `Completed to-do "${target.title}"`
                : `Reopened to-do "${target.title}"`,
              detail: `${target.priority.charAt(0).toUpperCase() + target.priority.slice(1)} priority`,
              createdAt: now,
            })
          ),
        };
      });
      return { ok: true };
    },
    [activeTeam, currentUser?.id, commitState]
  );

  const deleteTodo = useCallback(
    (todoId: string): ActionResult => {
      if (!activeTeam) return { ok: false, error: 'No active workspace.' };
      commitState((prev) => ({
        ...prev,
        todos: prev.todos.filter((item) => !(item.id === todoId && item.teamId === activeTeam.id)),
      }));
      showToast('To-do removed.', 'info');
      return { ok: true };
    },
    [activeTeam, commitState, showToast]
  );

  const clearCompletedTodos = useCallback((): ActionResult => {
    if (!activeTeam) return { ok: false, error: 'No active workspace.' };
    commitState((prev) => ({
      ...prev,
      todos: prev.todos.filter((item) => !(item.teamId === activeTeam.id && item.completed)),
    }));
    showToast('Cleared completed to-dos.', 'info');
    return { ok: true };
  }, [activeTeam, commitState, showToast]);

  // --- Tasks ---
  const addTask = useCallback(
    (input: {
      title: string;
      description?: string;
      assigneeId?: string;
      dueDate?: string;
      priority: PriorityLevel;
      status?: TaskStatus;
    }): ActionResult<Task> => {
      if (!currentUser || !activeTeam || !activeMembership) {
        return { ok: false, error: 'No active team.' };
      }
      const title = input.title.trim();
      if (!title) return { ok: false, error: 'Task title is required.' };
      const now = new Date().toISOString();
      const task: Task = {
        id: generateId('task'),
        teamId: activeTeam.id,
        title,
        description: input.description?.trim() || undefined,
        assigneeId: input.assigneeId || undefined,
        dueDate: input.dueDate || undefined,
        priority: input.priority,
        status: input.status || 'todo',
        createdBy: currentUser.id,
        createdAt: now,
        updatedAt: now,
      };
      commitState((prev) => ({
        ...prev,
        tasks: [task, ...prev.tasks],
        activityLog: prependActivity(
          prev.activityLog,
          makeActivityEntry({
            teamId: activeTeam.id,
            category: 'task',
            type: 'task_created',
            actorId: currentUser.id,
            title: `Created task "${task.title}"`,
            detail: `${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} priority`,
            createdAt: now,
          })
        ),
      }));
      showToast('Task added.');
      return { ok: true, data: task };
    },
    [currentUser, activeTeam, activeMembership, commitState, showToast]
  );

  const updateTask = useCallback(
    (
      taskId: string,
      updates: Partial<
        Pick<Task, 'title' | 'description' | 'assigneeId' | 'dueDate' | 'priority' | 'status'>
      >
    ): ActionResult => {
      if (!currentUser || !activeTeam || !activeMembership) {
        return { ok: false, error: 'No active team.' };
      }
      const existing = state.tasks.find((t) => t.id === taskId && t.teamId === activeTeam.id);
      if (!existing) return { ok: false, error: 'Task not found.' };

      const canManage =
        activeMembership.role === 'owner' ||
        activeMembership.role === 'admin' ||
        existing.assigneeId === currentUser.id ||
        existing.createdBy === currentUser.id;
      if (!canManage) {
        return { ok: false, error: 'Members can only edit tasks assigned to them.' };
      }
      if (updates.title !== undefined && !updates.title.trim()) {
        return { ok: false, error: 'Task title cannot be empty.' };
      }

      commitState((prev) => {
        const now = new Date().toISOString();
        const nextTitle = updates.title !== undefined ? updates.title.trim() : existing.title;
        let nextActivity = prev.activityLog;
        if (updates.status && updates.status !== existing.status) {
          if (updates.status === 'done') {
            nextActivity = prependActivity(
              prev.activityLog,
              makeActivityEntry({
                teamId: activeTeam.id,
                category: 'task',
                type: 'task_completed',
                actorId: currentUser.id,
                title: `Completed task "${nextTitle}"`,
                detail: 'Marked done on team checklist',
                createdAt: now,
              })
            );
          } else if (existing.status === 'done') {
            nextActivity = prependActivity(
              prev.activityLog,
              makeActivityEntry({
                teamId: activeTeam.id,
                category: 'task',
                type: 'task_reopened',
                actorId: currentUser.id,
                title: `Reopened task "${nextTitle}"`,
                detail: updates.status === 'in-progress' ? 'Moved to In progress' : 'Moved to To do',
                createdAt: now,
              })
            );
          }
        }
        return {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  ...updates,
                  title: nextTitle,
                  updatedAt: now,
                }
              : t
          ),
          activityLog: nextActivity,
        };
      });
      return { ok: true };
    },
    [currentUser, activeTeam, activeMembership, state.tasks, commitState]
  );

  const deleteTask = useCallback(
    (taskId: string): ActionResult => {
      if (!currentUser || !activeTeam || !activeMembership) {
        return { ok: false, error: 'No active team.' };
      }
      const existing = state.tasks.find((t) => t.id === taskId && t.teamId === activeTeam.id);
      if (!existing) return { ok: false, error: 'Task not found.' };

      const canDelete =
        activeMembership.role === 'owner' ||
        activeMembership.role === 'admin' ||
        existing.createdBy === currentUser.id;
      if (!canDelete) {
        return { ok: false, error: 'You do not have permission to delete this task.' };
      }

      commitState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
      showToast('Task deleted.', 'info');
      return { ok: true };
    },
    [currentUser, activeTeam, activeMembership, state.tasks, commitState, showToast]
  );

  // --- Payments ---
  const recordPayment = useCallback(
    (input: {
      title: string;
      amount: number;
      currency: string;
      paidBy: string;
      sharedWith: string[];
      date: string;
      note?: string;
    }): ActionResult<PaymentRecord> => {
      if (!currentUser || !activeTeam) return { ok: false, error: 'No active team.' };
      const title = input.title.trim();
      if (!title) return { ok: false, error: 'Enter a title or reason for this record.' };
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return { ok: false, error: 'Amount must be a positive number.' };
      }
      if (!input.paidBy) return { ok: false, error: 'Select who paid.' };
      if (!input.sharedWith || input.sharedWith.length === 0) {
        return { ok: false, error: 'Select at least one participant to share this cost.' };
      }

      const record: PaymentRecord = {
        id: generateId('pay'),
        teamId: activeTeam.id,
        title,
        amount: Math.round(input.amount * 100) / 100,
        currency: input.currency || 'USD',
        paidBy: input.paidBy,
        sharedWith: input.sharedWith,
        date: input.date || new Date().toISOString().slice(0, 10),
        status: 'open',
        note: input.note?.trim() || undefined,
        createdBy: currentUser.id,
        createdAt: new Date().toISOString(),
      };
      commitState((prev) => ({
        ...prev,
        payments: [record, ...prev.payments],
        activityLog: prependActivity(
          prev.activityLog,
          makeActivityEntry({
            teamId: activeTeam.id,
            category: 'payment',
            type: 'payment_recorded',
            actorId: currentUser.id,
            title: `Logged payment "${record.title}" (${record.currency} ${record.amount.toFixed(2)})`,
            detail: `Shared across ${record.sharedWith.length} member${record.sharedWith.length === 1 ? '' : 's'}`,
            createdAt: record.createdAt,
          })
        ),
      }));
      showToast(`Recorded "${title}" (${record.currency} ${record.amount.toFixed(2)}).`);
      return { ok: true, data: record };
    },
    [currentUser, activeTeam, commitState, showToast]
  );

  const updatePaymentStatus = useCallback(
    (paymentId: string, status: PaymentStatus): ActionResult => {
      if (!currentUser || !activeTeam || !activeMembership) {
        return { ok: false, error: 'No active team.' };
      }
      const existing = state.payments.find((p) => p.id === paymentId && p.teamId === activeTeam.id);
      if (!existing) return { ok: false, error: 'Payment record not found.' };

      const canManage =
        activeMembership.role === 'owner' ||
        activeMembership.role === 'admin' ||
        existing.createdBy === currentUser.id ||
        existing.paidBy === currentUser.id;
      if (!canManage) {
        return { ok: false, error: 'Only the owner, admin, or record creator can update this status.' };
      }

      commitState((prev) => {
        const now = new Date().toISOString();
        return {
          ...prev,
          payments: prev.payments.map((p) =>
            p.id === paymentId
              ? {
                  ...p,
                  status,
                  settledAt: status === 'settled' ? now : undefined,
                }
              : p
          ),
          activityLog:
            status === 'settled'
              ? prependActivity(
                  prev.activityLog,
                  makeActivityEntry({
                    teamId: activeTeam.id,
                    category: 'payment',
                    type: 'payment_settled',
                    actorId: currentUser.id,
                    title: `Settled "${existing.title}" (${existing.currency} ${existing.amount.toFixed(2)})`,
                    detail: 'Marked reimbursed in Payments',
                    createdAt: now,
                  })
                )
              : prev.activityLog,
        };
      });
      showToast(`Payment marked as ${status}.`);
      return { ok: true };
    },
    [currentUser, activeTeam, activeMembership, state.payments, commitState, showToast]
  );

  const deletePayment = useCallback(
    (paymentId: string): ActionResult => {
      if (!currentUser || !activeTeam || !activeMembership) {
        return { ok: false, error: 'No active team.' };
      }
      const existing = state.payments.find((p) => p.id === paymentId && p.teamId === activeTeam.id);
      if (!existing) return { ok: false, error: 'Payment record not found.' };
      const canDelete =
        activeMembership.role === 'owner' ||
        activeMembership.role === 'admin' ||
        existing.createdBy === currentUser.id;
      if (!canDelete) return { ok: false, error: 'Permission denied.' };

      commitState((prev) => ({
        ...prev,
        payments: prev.payments.filter((p) => p.id !== paymentId),
      }));
      showToast('Payment record deleted.', 'info');
      return { ok: true };
    },
    [currentUser, activeTeam, activeMembership, state.payments, commitState, showToast]
  );

  // --- Preferences & Data ---
  const setThemePreference = useCallback(
    (theme: ThemePreference) => {
      commitState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, theme },
      }));
    },
    [commitState]
  );

  const exportWorkspaceJson = useCallback(() => {
    exportState(state);
    showToast('Exported local workspace JSON backup.');
  }, [state, showToast]);

  const importWorkspaceJson = useCallback(
    async (file: File): Promise<ActionResult> => {
      const res = await importState(file);
      if (!res.ok) {
        showToast(res.error, 'error');
        return { ok: false, error: res.error };
      }
      setState(res.state);
      showToast('Workspace restored from JSON backup.');
      return { ok: true };
    },
    [showToast]
  );

  const resetWorkspaceData = useCallback(() => {
    resetState();
    const empty = createEmptyState();
    setState(empty);
    showToast('All local Team Hub data permanently cleared from this browser.', 'info');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        state,
        storageCorrupted,
        storageError,
        acknowledgeCorruptedStorage,
        currentUser,
        activeTeam,
        activeMembership,
        userTeams,
        createAccount,
        signIn,
        useDemoAccount,
        signOut,
        updateProfile,
        createTeam,
        selectTeam,
        findTeamByCode,
        submitJoinRequest,
        resetRejectedJoinRequest,
        prepareInvitation,
        revokeInvitation,
        addMemberDirectly,
        reviewJoinRequest,
        changeMemberRole,
        removeMember,
        updateTeamSettings,
        addTodo,
        updateTodo,
        toggleTodo,
        deleteTodo,
        clearCompletedTodos,
        addTask,
        updateTask,
        deleteTask,
        recordPayment,
        updatePaymentStatus,
        deletePayment,
        setThemePreference,
        exportWorkspaceJson,
        importWorkspaceJson,
        resetWorkspaceData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
