import { z } from 'zod';

export const userSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100),
  email: z.string().email(),
  passwordMarker: z.string(),
  avatarInitials: z.string().max(4).optional(),
  createdAt: z.string(),
});

export const teamSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).max(80),
  description: z.string().max(500).optional(),
  sizeLimit: z.number().int().min(1).max(500),
  code: z.string().regex(/^\d{6}$/),
  ownerId: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const membershipSchema = z.object({
  id: z.string().min(1),
  teamId: z.string().min(1),
  userId: z.string().min(1),
  role: z.enum(['owner', 'admin', 'member']),
  status: z.enum(['active', 'pending', 'removed']),
  joinedAt: z.string().optional(),
});

export const invitationSchema = z.object({
  id: z.string().min(1),
  teamId: z.string().min(1),
  email: z.string().email(),
  invitedBy: z.string().min(1),
  status: z.enum(['pending', 'accepted', 'revoked']),
  createdAt: z.string(),
});

export const joinRequestSchema = z.object({
  id: z.string().min(1),
  teamId: z.string().min(1),
  userId: z.string().min(1),
  status: z.enum(['pending', 'approved', 'rejected']),
  createdAt: z.string(),
  reviewedAt: z.string().optional(),
});

export const taskSchema = z.object({
  id: z.string().min(1),
  teamId: z.string().min(1),
  title: z.string().min(1).max(160),
  description: z.string().max(1000).optional(),
  assigneeId: z.string().optional(),
  dueDate: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']),
  status: z.enum(['todo', 'in-progress', 'done']),
  createdBy: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const todoItemSchema = z.object({
  id: z.string().min(1),
  teamId: z.string().min(1),
  title: z.string().min(1).max(200),
  note: z.string().max(600).optional(),
  category: z.enum(['personal', 'team-ops', 'follow-up', 'milestone']),
  relatedMemberId: z.string().optional(),
  dueDate: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']),
  completed: z.boolean(),
  createdBy: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const paymentRecordSchema = z.object({
  id: z.string().min(1),
  teamId: z.string().min(1),
  title: z.string().min(1).max(160),
  amount: z.number().positive(),
  currency: z.string().min(1).max(6),
  paidBy: z.string().min(1),
  sharedWith: z.array(z.string().min(1)).min(1),
  date: z.string(),
  status: z.enum(['open', 'settled', 'cancelled']),
  note: z.string().max(500).optional(),
  createdBy: z.string().min(1),
  createdAt: z.string(),
  settledAt: z.string().optional(),
});

export const activityLogEntrySchema = z.object({
  id: z.string().min(1),
  teamId: z.string().min(1),
  category: z.enum(['task', 'project', 'member', 'payment']),
  type: z.enum([
    'project_created',
    'project_updated',
    'task_created',
    'task_completed',
    'task_reopened',
    'todo_created',
    'todo_completed',
    'todo_reopened',
    'member_added',
    'member_approved',
    'member_rejected',
    'member_role_changed',
    'member_removed',
    'member_invited',
    'payment_recorded',
    'payment_settled',
  ]),
  actorId: z.string().optional(),
  title: z.string().min(1).max(240),
  detail: z.string().max(500).optional(),
  createdAt: z.string(),
});

export const appStateSchema = z.object({
  version: z.literal(1),
  users: z.array(userSchema),
  teams: z.array(teamSchema),
  memberships: z.array(membershipSchema),
  invitations: z.array(invitationSchema),
  joinRequests: z.array(joinRequestSchema),
  tasks: z.array(taskSchema),
  todos: z.array(todoItemSchema).default([]),
  payments: z.array(paymentRecordSchema),
  activityLog: z.array(activityLogEntrySchema).default([]),
  session: z
    .object({
      userId: z.string().min(1),
      activeTeamId: z.string().optional(),
    })
    .nullable(),
  preferences: z.object({
    theme: z.enum(['system', 'light', 'dark']),
  }),
});

export const emailInputSchema = z.string().trim().email('Enter a valid email address.');
export const teamCodeSchema = z
  .string()
  .transform((v) => v.replace(/\s+/g, ''))
  .pipe(z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit numeric team code.'));
