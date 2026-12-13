import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { ToastProvider } from './context/ToastContext';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { AuthPage } from './pages/AuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { CreateTeamPage } from './pages/CreateTeamPage';
import { JoinTeamPage } from './pages/JoinTeamPage';
import { JoinRequestStatusPage } from './pages/JoinRequestStatusPage';
import { DashboardPage } from './pages/DashboardPage';
import { TodosPage } from './pages/TodosPage';
import { TasksPage } from './pages/TasksPage';
import { ActivityPage } from './pages/ActivityPage';
import { TeamPage } from './pages/TeamPage';
import { InvitePage } from './pages/InvitePage';
import { PaymentsPage } from './pages/PaymentsPage';
import { SettingsPage } from './pages/SettingsPage';

function CorruptedStorageRecovery() {
  const { storageError, acknowledgeCorruptedStorage } = useApp();

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-slate-950 flex items-center justify-center p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="corrupted-title"
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-6 flex flex-col gap-4"
      >
        <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center">
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h1
            id="corrupted-title"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            Local workspace data could not be read
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {storageError ||
              'Saved Team Hub data in this browser appears corrupted or incompatible with the current schema.'}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Your existing browser storage has not been overwritten yet. Acknowledge below to reset to a clean workspace.
          </p>
        </div>
        <button
          type="button"
          onClick={acknowledgeCorruptedStorage}
          className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Reset to clean workspace</span>
        </button>
      </div>
    </div>
  );
}

function RootRedirect() {
  const { currentUser, activeTeam } = useApp();
  if (!currentUser) return <Navigate to="/auth" replace />;
  if (!activeTeam) return <Navigate to="/onboarding" replace />;
  return <Navigate to="/dashboard" replace />;
}

function PublicOnlyAuth() {
  const { currentUser, activeTeam } = useApp();
  if (currentUser) {
    return <Navigate to={activeTeam ? '/dashboard' : '/onboarding'} replace />;
  }
  return <AuthPage />;
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

function RequireTeam({ children }: { children: React.ReactNode }) {
  const { currentUser, activeTeam } = useApp();
  if (!currentUser) return <Navigate to="/auth" replace />;
  if (!activeTeam) return <Navigate to="/onboarding" replace />;
  return <AppShell>{children}</AppShell>;
}

function AppRoutes() {
  const { storageCorrupted } = useApp();

  if (storageCorrupted) {
    return <CorruptedStorageRecovery />;
  }

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/auth" element={<PublicOnlyAuth />} />
      <Route
        path="/onboarding"
        element={
          <RequireAuth>
            <OnboardingPage />
          </RequireAuth>
        }
      />
      <Route
        path="/teams/new"
        element={
          <RequireAuth>
            <CreateTeamPage />
          </RequireAuth>
        }
      />
      <Route
        path="/teams/join"
        element={
          <RequireAuth>
            <JoinTeamPage />
          </RequireAuth>
        }
      />
      <Route
        path="/join-request/:requestId"
        element={
          <RequireAuth>
            <JoinRequestStatusPage />
          </RequireAuth>
        }
      />
      <Route
        path="/dashboard"
        element={
          <RequireTeam>
            <DashboardPage />
          </RequireTeam>
        }
      />
      <Route
        path="/todos"
        element={
          <RequireTeam>
            <TodosPage />
          </RequireTeam>
        }
      />
      <Route
        path="/tasks"
        element={
          <RequireTeam>
            <TasksPage />
          </RequireTeam>
        }
      />
      <Route
        path="/activity"
        element={
          <RequireTeam>
            <ActivityPage />
          </RequireTeam>
        }
      />
      <Route
        path="/team"
        element={
          <RequireTeam>
            <TeamPage />
          </RequireTeam>
        }
      />
      <Route
        path="/team/invite"
        element={
          <RequireTeam>
            <InvitePage />
          </RequireTeam>
        }
      />
      <Route
        path="/payments"
        element={
          <RequireTeam>
            <PaymentsPage />
          </RequireTeam>
        }
      />
      <Route
        path="/settings"
        element={
          <RequireTeam>
            <SettingsPage />
          </RequireTeam>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppProvider>
          <AppRoutes />
        </AppProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
