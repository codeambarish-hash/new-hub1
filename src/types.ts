export type ThemePreference = 'system' | 'light' | 'dark';

export type MemberRole = 'owner' | 'admin' | 'member';
export type MembershipStatus = 'active' | 'pending' | 'removed';
export type InvitationStatus = 'pending' | 'accepted' | 'revoked';
export type JoinRequestStatus = 'pending' | 'approved' | 'rejected';

export type PriorityLevel = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type TodoCategory = 'personal' | 'team-ops' | 'follow-up' | 'milestone';
export type PaymentStatus = 'open' | 'settled' | 'cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  /** Prototype-only credential marker stored in browser localStorage. Not secure authentication. */
  passwordMarker: string;
  avatarInitials?: string;
  createdAt: string;
}

export interface Team {
  id: string;
  name: string;
  description?: string;
  sizeLimit: number;
  code: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Membership {
  id: string;
  teamId: string;
  userId: string;
  role: MemberRole;
  status: MembershipStatus;
  joinedAt?: string;
}

export interface Invitation {
  id: string;
  teamId: string;
  email: string;
  invitedBy: string;
  status: InvitationStatus;
  createdAt: string;
}

export interface JoinRequest {
  id: string;
  teamId: string;
  userId: string;
  status: JoinRequestStatus;
  createdAt: string;
  reviewedAt?: string;
}

export interface Task {
  id: string;
  teamId: string;
  title: string;
  description?: string;
  assigneeId?: string;
  dueDate?: string;
  priority: PriorityLevel;
  status: TaskStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Individual single-user To-Do List item for handling the team solo.
 * Replaces real-time chat, meetings, and calling with focused individual tracking.
 */
export interface TodoItem {
  id: string;
  teamId: string;
  title: string;
  note?: string;
  category: TodoCategory;
  relatedMemberId?: string;
  dueDate?: string;
  priority: PriorityLevel;
  completed: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  teamId: string;
  title: string;
  amount: number;
  currency: string;
  paidBy: string;
  sharedWith: string[];
  date: string;
  status: PaymentStatus;
  note?: string;
  createdBy: string;
  createdAt: string;
  settledAt?: string;
}

export type ActivityCategory = 'task' | 'project' | 'member' | 'payment';

export type ActivityEventType =
  | 'project_created'
  | 'project_updated'
  | 'task_created'
  | 'task_completed'
  | 'task_reopened'
  | 'todo_created'
  | 'todo_completed'
  | 'todo_reopened'
  | 'member_added'
  | 'member_approved'
  | 'member_rejected'
  | 'member_role_changed'
  | 'member_removed'
  | 'member_invited'
  | 'payment_recorded'
  | 'payment_settled';

export interface ActivityLogEntry {
  id: string;
  teamId: string;
  category: ActivityCategory;
  type: ActivityEventType;
  actorId?: string;
  title: string;
  detail?: string;
  createdAt: string;
}

export interface AppState {
  version: 1;
  users: User[];
  teams: Team[];
  memberships: Membership[];
  invitations: Invitation[];
  joinRequests: JoinRequest[];
  tasks: Task[];
  todos: TodoItem[];
  payments: PaymentRecord[];
  activityLog: ActivityLogEntry[];
  session: {
    userId: string;
    activeTeamId?: string;
  } | null;
  preferences: {
    theme: ThemePreference;
  };
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}
