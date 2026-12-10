# Team Hub — product specification

## 1. Product definition

Team Hub is a clean workspace for small teams to create or join a team, invite members, share team information, collaborate through text chat, manage a task checklist, and record payment or cost-sharing items.

The uploaded sketch describes this flow:

1. A user signs in.
2. The user creates a team or joins an existing team.
3. A team owner enters a team name, team size, and email details.
4. The owner invites members.
5. The application generates a six-digit team code and a QR code.
6. A person joins with the code and waits for approval when approval is enabled.
7. Members can see team information, member profiles, and task details.
8. Members can communicate through team chat. Calling is represented as a future or demo action because a localStorage-only app cannot provide real calling.
9. Members can create a checklist to complete work.
10. The team can record payments and split or share costs.

The first release is a browser-only prototype. All data is stored in `localStorage` on the current browser and device.

## 2. Goals

- Make team creation and joining understandable within one minute.
- Give each team a clear home dashboard.
- Make invitations easy through a short code and QR code.
- Keep the interface professional, calm, and usable on mobile and desktop.
- Preserve data after refresh without requiring a server.
- Make all important states visible: pending invitations, pending join requests, empty checklists, unpaid items, and completed tasks.
- Keep the storage layer replaceable so a future API can use the same domain model.

## 3. Non-goals for the localStorage release

- No real SSO, OAuth, email delivery, password reset, or server-side authentication.
- No real multi-user synchronization across browsers or devices.
- No production password security. Never claim that localStorage passwords are securely encrypted.
- No real voice or video calling. The Call button may open a demo modal explaining that calling is a future integration.
- No real payment collection, card storage, bank transfer, or payment gateway.
- No server-generated QR codes or invitations. QR data is generated locally from the team code.

## 4. Recommended stack

Use a modern frontend-only stack:

- React with TypeScript.
- Vite for development and production builds.
- React Router for route-level navigation.
- Tailwind CSS for styling.
- A small icon library such as Lucide React.
- A QR-code package such as `qrcode.react`.
- Zod or equivalent runtime validation for form data.
- Vitest and React Testing Library for unit and interaction tests.

Do not add a backend, database service, authentication provider, or cloud storage.

## 5. Visual direction

The visual language should feel like a focused team workspace rather than a social network.

- Use a warm off-white page background, white cards, deep navy text, and one restrained indigo or teal accent.
- Use a consistent 8px spacing system.
- Use rounded cards with subtle borders and restrained shadows.
- Use a readable sans-serif font such as Inter, Geist, or the system UI stack.
- Use clear hierarchy: page title, supporting text, primary action, then content cards.
- Use status colors consistently: green for complete or approved, amber for pending, red for blocked or overdue, gray for inactive.
- Avoid dense tables on mobile. Convert member and payment tables into stacked cards below the tablet breakpoint.
- Provide visible focus states, keyboard-friendly controls, and sufficient color contrast.
- Use empty states with one clear action instead of blank containers.

## 6. Information architecture and routes

Use these routes. Protected routes should redirect to `/auth` when no local session exists.

| Route | Purpose |
|---|---|
| `/` | Redirect to `/dashboard` when signed in, otherwise `/auth`. |
| `/auth` | Local demo sign-in and account creation. |
| `/onboarding` | Choose Create team or Join team. |
| `/teams/new` | Create a team. |
| `/teams/join` | Enter a six-digit team code. |
| `/join-request/:requestId` | Show the current join-request status. |
| `/dashboard` | Team overview and quick actions. |
| `/team` | Team information and member directory. |
| `/team/invite` | Invite members and display the code or QR. |
| `/tasks` | Checklist and task management. |
| `/chat` | Team text chat. |
| `/payments` | Payment and cost-sharing records. |
| `/settings` | Profile, team preferences, export, reset, and sign out. |

On desktop, use a left sidebar with the team name, navigation, and profile menu. On mobile, use a compact header and a bottom navigation bar for Dashboard, Tasks, Chat, and More.

## 7. Screen requirements

### 7.1 Auth screen

Show a centered authentication card with the Team Hub logo, a short value statement, and two modes: Sign in and Create account.

Fields:

- Full name for account creation.
- Email.
- Password.
- Optional avatar initials generated from the name.

For this prototype, sign-in checks the locally stored user list. Include a clearly labeled `Use demo account` action that creates or signs into a local demo user. Show inline validation and a friendly message when credentials do not match.

Do not describe this as secure authentication.

### 7.2 Onboarding

After first sign-in, show two large choices:

- Create a team — for a team owner.
- Join a team — for an invited person.

Include a small explanation that the current prototype stores data only in this browser.

### 7.3 Create team

Fields:

- Team name, required, 2–80 characters.
- Team size, required, positive integer between 1 and 500.
- Owner display name, prefilled from the current profile.
- Optional team description.

On submit:

- Create a team with a unique six-digit code.
- Add the current user as an owner and active member.
- Create a default welcome task list.
- Navigate to `/team/invite` with a success message.

### 7.4 Invite screen

Show the team name, six-digit code, QR code, copy button, and a shareable invitation text block.

Allow the owner to enter one or more email addresses. Since no email service exists, saving an email creates a pending invitation record and shows `Invitation prepared` rather than pretending it was sent.

Include:

- Copy code.
- Copy invitation text.
- Download QR as an image if supported by the selected QR package.
- Pending invitations list.
- Revoke invitation action.

Invitation text should include the team name, team code, and a local-app instruction. Do not generate a fake public link.

### 7.5 Join team

Allow a user to enter exactly six numeric characters. Normalize whitespace and reject invalid values.

If the code exists:

- Create a pending join request unless the user is already a member.
- Show the team name and owner name before confirmation.
- Let the user submit the request.

For a local prototype, provide an owner-only `Approve` action in the Team screen. When approved, the requester becomes an active member. When rejected, the request becomes rejected and can be resubmitted only after an explicit reset action.

### 7.6 Dashboard

Show:

- Greeting and current team name.
- Team status card with member count and team code.
- Task progress, such as completed versus total.
- Pending join requests for owners.
- Upcoming or overdue tasks.
- Recent chat messages.
- Recent payment records.
- Quick actions: Invite member, Add task, Start chat, Add payment.

Use skeletons only for simulated transitions. Do not create artificial loading delays.

### 7.7 Team and members

Show team details and a member directory.

Each member card includes:

- Avatar initials.
- Name.
- Email.
- Role: Owner, Admin, or Member.
- Status: Active, Pending, or Removed.
- Joined date.
- Actions allowed by role.

Owners can approve or reject join requests, change a member role, and remove a member. Prevent removing the only owner. For this prototype, display email but do not require a mobile number.

Add a member detail drawer or route with profile information, assigned tasks, payment balance, and a demo Chat action. A Call action opens an informational modal instead of initiating a call.

### 7.8 Tasks

Create a checklist for team work.

Task fields:

- Title, required.
- Description, optional.
- Assignee, optional.
- Due date, optional.
- Priority: Low, Medium, High.
- Status: Todo, In progress, Done.

Support add, edit, delete, assign, mark done, filter, and search. Show progress at the top. Keep completed tasks available in a collapsible section.

### 7.9 Chat

Provide a team text-chat screen with:

- Message list.
- Sender avatar and name.
- Timestamp.
- Composer with character limit.
- Empty state for a new team.
- Delete-own-message action.

Persist messages locally. Simulate no real-time behavior. Add a short label such as `Local workspace` so the user understands that another browser will not receive messages.

### 7.10 Payments and sharing

Treat payments as records, not transactions.

Fields:

- Title or reason.
- Amount and currency.
- Paid by member.
- Shared with selected members.
- Date.
- Status: Open, Settled, or Cancelled.
- Optional note.

Calculate each participant's equal share by default. Allow the owner or creator to mark a record as settled. Show totals for team spending, open balance, and settled amount.

Use clear language such as `Record payment` and `Split cost`. Do not show checkout or payment-card controls.

### 7.11 Settings

Include:

- Edit display name and avatar initials.
- Theme preference: system, light, or dark.
- Export all local data as JSON.
- Import a previously exported JSON file after validation.
- Reset current workspace with a typed confirmation.
- Sign out.

The reset action must explain that it permanently removes local data from this browser.

## 8. Data model

Use stable string IDs generated with `crypto.randomUUID()` where available.

```ts
type User = {
  id: string;
  name: string;
  email: string;
  passwordMarker: string; // Prototype-only credential marker. Never call this secure encryption.
  avatarUrl?: string;
  createdAt: string;
};

type Team = {
  id: string;
  name: string;
  description?: string;
  sizeLimit: number;
  code: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
};

type Membership = {
  id: string;
  teamId: string;
  userId: string;
  role: 'owner' | 'admin' | 'member';
  status: 'active' | 'pending' | 'removed';
  joinedAt?: string;
};

type Invitation = {
  id: string;
  teamId: string;
  email: string;
  invitedBy: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt: string;
};

type JoinRequest = {
  id: string;
  teamId: string;
  userId: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
};

type Task = {
  id: string;
  teamId: string;
  title: string;
  description?: string;
  assigneeId?: string;
  dueDate?: string;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in-progress' | 'done';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

type ChatMessage = {
  id: string;
  teamId: string;
  senderId: string;
  body: string;
  createdAt: string;
};

type PaymentRecord = {
  id: string;
  teamId: string;
  title: string;
  amount: number;
  currency: string;
  paidBy: string;
  sharedWith: string[];
  status: 'open' | 'settled' | 'cancelled';
  note?: string;
  createdAt: string;
  settledAt?: string;
};

type AppState = {
  version: 1;
  users: User[];
  teams: Team[];
  memberships: Membership[];
  invitations: Invitation[];
  joinRequests: JoinRequest[];
  tasks: Task[];
  messages: ChatMessage[];
  payments: PaymentRecord[];
  session: { userId: string } | null;
  preferences: { theme: 'system' | 'light' | 'dark' };
};
```

## 9. localStorage design

Use one namespaced key:

```text
team-hub:app-state:v1
```

Create a storage module with these functions:

- `loadState()` — parse, validate, migrate, and return default state when missing.
- `saveState(state)` — serialize the whole state and write it.
- `updateState(updater)` — update immutably and save once.
- `exportState()` — return a downloadable JSON file.
- `importState(file)` — validate the imported object before replacing state.
- `resetState()` — remove only the Team Hub key.

Write state through a React context or a small store hook. Avoid direct `localStorage` calls inside UI components.

Use a schema validator to reject malformed imports. Add a version field from the first release so future migrations can be added.

For password handling, use a demo marker or a browser-side hash if a credential flow is required. Do not imply that browser-side hashing makes this suitable for production. The production migration should move authentication to a server before real users or sensitive data are introduced.

## 10. Permissions

- **Owner:** manage team settings, members, invitations, join requests, tasks, chat, and payment records.
- **Admin:** manage tasks, invitations, chat, and payment records. Cannot remove the owner or transfer ownership unless explicitly implemented.
- **Member:** view team information, use chat, manage tasks assigned to them, and create payment records.

Enforce permissions in action handlers as well as in the UI. Hidden buttons alone are not sufficient.

## 11. Reusable components

Create reusable components instead of repeating page markup:

- `AppShell`
- `Sidebar`
- `MobileBottomNav`
- `PageHeader`
- `StatCard`
- `StatusBadge`
- `Avatar`
- `EmptyState`
- `ConfirmDialog`
- `ToastProvider`
- `FormField`
- `MemberCard`
- `TaskCard`
- `ChatComposer`
- `PaymentCard`
- `QrInviteCard`
- `Skeleton`

Use accessible dialog semantics, labels connected to inputs, button types, and keyboard navigation.

## 12. Validation and error states

Handle these cases visibly:

- Empty required fields.
- Invalid email.
- Duplicate email invitation.
- Duplicate team code collision, with regeneration.
- Invalid six-digit code.
- Joining a team twice.
- Team at its configured capacity.
- Removing the only owner.
- Empty chat message.
- Negative or non-numeric payment amount.
- Payment with no selected participants.
- Invalid imported JSON.
- Storage quota or parse errors.

Use inline errors for forms and toast messages for successful actions. Do not rely on browser alerts.

## 13. Acceptance criteria

- A new user can create a local account, create a team, and see the dashboard.
- The created team has a unique six-digit code and a visible QR representation.
- A second locally created user can join with the code and appear as a pending request.
- An owner can approve the request and the member appears in the active directory.
- The owner can prepare an invitation for an email without claiming that an email was sent.
- A user can create, assign, filter, complete, and delete tasks.
- Team members can add and delete their own chat messages, and refresh does not erase them.
- A user can record a shared payment and see calculated equal shares.
- Refreshing the page preserves all application data.
- Export and import restore a valid workspace.
- Reset removes the local workspace after typed confirmation.
- The layout works at 375px mobile width, tablet width, and desktop width.
- Keyboard users can reach every interactive control and see focus states.
- No screen claims that localStorage data is securely encrypted or synchronized online.

## 14. Suggested implementation order

1. Set up the React, TypeScript, Vite, Tailwind, routing, and icon dependencies.
2. Define types, defaults, validation schemas, and the localStorage repository.
3. Add the app provider, session handling, route guards, and demo-account action.
4. Build the application shell and responsive navigation.
5. Implement team creation, code generation, join requests, and membership permissions.
6. Implement the dashboard and member directory.
7. Implement invitations and QR rendering.
8. Implement tasks, chat, and payments.
9. Implement settings, export/import, reset, and theme preference.
10. Add validation, accessibility checks, responsive polish, and tests.
11. Test refresh persistence and malformed localStorage recovery.

## 15. Future backend migration

Keep business logic in repository or service functions so the UI does not depend on localStorage details. A later backend can replace the repository with API calls and add real authentication, email invitations, WebSocket chat, server-side permissions, encrypted credential storage, audit logs, and payment-provider integrations.
