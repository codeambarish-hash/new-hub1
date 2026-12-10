# Build prompt: Team Hub local workspace

Build a polished, responsive frontend web application called **Team Hub**.

Read and follow [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) as the source of truth for product behavior, routes, data structures, permissions, and acceptance criteria.

## Core instruction

Implement a browser-only team workspace using `localStorage` as the only database. Do not add a backend, hosted database, real authentication provider, email service, real-time service, payment gateway, or external API.

The application must feel production-quality in its interface while clearly labeling prototype-only behavior. It must never claim that localStorage is secure, synchronized, or shared across devices.

## Technology

Use:

- React
- TypeScript
- Vite
- React Router
- Tailwind CSS
- Lucide React icons
- A QR-code React package
- Zod or equivalent validation
- Vitest and React Testing Library where the project supports tests

Use semantic HTML and accessible form controls. Do not use browser alerts for product feedback.

## Product flow

Implement this complete flow:

1. User opens the app and sees `/auth` when no local session exists.
2. User creates a local account or uses a clearly labeled demo account.
3. User chooses Create team or Join team.
4. A team owner creates a team with name, size limit, and description.
5. The app creates a unique six-digit team code and displays it with a QR code.
6. The owner prepares invitations by email. Since no email service exists, save invitations locally and say `Invitation prepared` rather than `Invitation sent`.
7. Another local user enters the team code.
8. The app creates a pending join request.
9. The owner approves or rejects the request from the team screen.
10. Approved members can view the dashboard, team directory, tasks, chat, and payment records according to their role.
11. All state survives refresh through `team-hub:app-state:v1`.
12. Settings supports JSON export, validated JSON import, theme preference, reset with typed confirmation, and sign out.

## Required routes

Create these routes and route guards:

- `/`
- `/auth`
- `/onboarding`
- `/teams/new`
- `/teams/join`
- `/join-request/:requestId`
- `/dashboard`
- `/team`
- `/team/invite`
- `/tasks`
- `/chat`
- `/payments`
- `/settings`

Protected routes must redirect to `/auth` if the local session is missing. Routes that need an active team must redirect to onboarding when the user has no active membership.

## Data and storage

Implement the exact domain entities in `PROJECT_SPEC.md`: users, teams, memberships, invitations, join requests, tasks, chat messages, payment records, session, and preferences.

Use a storage repository rather than calling localStorage directly from page components. Implement:

- `loadState()`
- `saveState(state)`
- `updateState(updater)`
- `exportState()`
- `importState(file)`
- `resetState()`

Validate all loaded and imported state. Recover gracefully from malformed JSON by showing a clear error and starting from safe defaults only after the user acknowledges the recovery. Preserve the `version` field for migrations.

Generate IDs with `crypto.randomUUID()` where available. Generate team codes with six numeric characters and check for collisions before saving.

## Pages and UI

### Auth

Create a centered card with Team Hub branding, Sign in/Create account tabs, fields for name, email, and password as appropriate, inline validation, and a `Use demo account` action. Use copy that makes it clear this is a local browser prototype.

### Onboarding

Show two clear cards: Create a team and Join a team. Explain local-only persistence in supporting text.

### Team creation

Collect team name, team size, and optional description. On success, create the team, owner membership, default welcome task, and navigate to the invite screen.

### Team invitation

Display team name, six-digit code, QR code, copy actions, invitation text, email invitation form, pending invitations, and revoke controls. Do not create a fake public invitation URL.

### Dashboard

Build a professional overview with greeting, team code, member count, task progress, pending join requests, upcoming tasks, recent messages, recent payments, and quick actions.

### Team directory

Show active, pending, and removed members. Include name, email, avatar initials, role, status, joined date, and role-appropriate actions. Do not require phone numbers. Provide member detail behavior with assigned tasks, payment balance, demo Chat, and a Call action that opens a future-feature modal.

### Tasks

Support title, description, assignee, due date, priority, and status. Support add, edit, delete, assign, complete, search, filtering, and progress display. Keep completed tasks in a collapsible area.

### Chat

Persist team text messages locally. Show sender identity and timestamp. Allow users to delete their own messages. Include a `Local workspace` note because there is no real-time sync.

### Payments

Treat payments as records. Support title, amount, currency, payer, shared members, note, and open/settled/cancelled status. Calculate equal shares. Use terms such as `Record payment` and `Split cost`; do not build checkout.

### Settings

Support profile editing, theme preference, JSON export, validated JSON import, typed-confirmation reset, and sign out.

## Permissions

Enforce permissions in both the interface and action handlers:

- Owner: manage team, members, invitations, requests, tasks, chat, and payments.
- Admin: manage tasks, invitations, chat, and payments; cannot remove the owner.
- Member: view team information, use chat, manage assigned tasks, and create payment records.

Never allow deletion of the only owner.

## Design requirements

Use a calm workspace style:

- Warm off-white background.
- White cards with subtle borders.
- Deep navy text.
- One indigo or teal accent.
- Consistent 8px spacing.
- Rounded cards and restrained shadows.
- Green, amber, red, and gray status treatments.
- Responsive sidebar on desktop.
- Compact header and bottom navigation on mobile.
- Mobile-friendly stacked cards instead of wide tables.
- Visible hover and keyboard focus states.
- Clear empty, loading, error, and success states.

Do not overuse gradients, glassmorphism, oversized text, or decorative illustrations. Keep actions obvious and content scannable.

## Error handling

Handle invalid and duplicate email invitations, malformed codes, duplicate membership, full teams, empty messages, invalid money values, payment records without participants, malformed imports, storage errors, and owner-removal attempts with inline errors or toast messages.

## Testing and completion checklist

Before considering the implementation complete, verify:

- `npm run build` succeeds.
- A user can create an account and team.
- A generated six-digit code can be used by another local account.
- Join requests can be approved and rejected.
- Invitations, tasks, messages, and payments persist after refresh.
- QR rendering works for the team code.
- Export and import preserve the workspace.
- Reset removes the workspace only after typed confirmation.
- Role permissions are enforced.
- The only owner cannot be removed.
- The UI works at 375px, tablet, and desktop widths.
- All controls are keyboard reachable.
- No copy claims that localStorage data is secure, encrypted, sent by email, real-time, or synchronized across devices.

Create clean feature-oriented folders, keep storage and domain logic separate from presentation, and write short comments only where a future developer needs to understand a local-only limitation or migration boundary.
