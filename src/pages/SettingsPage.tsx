import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  Upload,
  RotateCcw,
  LogOut,
  Monitor,
  Sun,
  Moon,
  ShieldAlert,
  Database,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ThemePreference } from '../types';
import { Avatar, ConfirmDialog, FormField, PageHeader, formatCode } from '../components/ui';

export function SettingsPage() {
  const {
    state,
    currentUser,
    activeTeam,
    activeMembership,
    updateProfile,
    updateTeamSettings,
    setThemePreference,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetWorkspaceData,
    signOut,
  } = useApp();
  const navigate = useNavigate();

  // Profile form state
  const [displayName, setDisplayName] = useState(currentUser?.name || '');
  const [initials, setInitials] = useState(currentUser?.avatarInitials || '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  // Team form state
  const [teamName, setTeamName] = useState(activeTeam?.name || '');
  const [teamDesc, setTeamDesc] = useState(activeTeam?.description || '');
  const [teamSize, setTeamSize] = useState(String(activeTeam?.sizeLimit ?? 10));
  const [teamError, setTeamError] = useState<string | null>(null);
  const [teamSaved, setTeamSaved] = useState(false);

  // Import / Reset state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  useEffect(() => {
    setDisplayName(currentUser?.name || '');
    setInitials(currentUser?.avatarInitials || '');
  }, [currentUser?.id, currentUser?.name, currentUser?.avatarInitials]);

  useEffect(() => {
    setTeamName(activeTeam?.name || '');
    setTeamDesc(activeTeam?.description || '');
    setTeamSize(String(activeTeam?.sizeLimit ?? 10));
  }, [activeTeam?.id, activeTeam?.name, activeTeam?.description, activeTeam?.sizeLimit]);

  if (!currentUser || !activeTeam) return null;

  const isOwner = activeMembership?.role === 'owner';
  const activeMemberCount = state.memberships.filter(
    (m) => m.teamId === activeTeam.id && m.status === 'active'
  ).length;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(false);
    const res = updateProfile({
      name: displayName,
      avatarInitials: initials,
    });
    if (!res.ok) {
      setProfileError(res.error || 'Could not save profile.');
      return;
    }
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleSaveTeam = (e: React.FormEvent) => {
    e.preventDefault();
    setTeamError(null);
    setTeamSaved(false);
    const parsedSize = Number(teamSize);
    const res = updateTeamSettings({
      name: teamName,
      description: teamDesc,
      sizeLimit: parsedSize,
    });
    if (!res.ok) {
      setTeamError(res.error || 'Could not update team details.');
      return;
    }
    setTeamSaved(true);
    window.setTimeout(() => setTeamSaved(false), 2000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImporting(true);
    const res = await importWorkspaceJson(file);
    setImporting(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (!res.ok) {
      setImportError(res.error || 'Failed to import JSON backup.');
    }
  };

  const themeOptions: { value: ThemePreference; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { value: 'system', label: 'System', icon: Monitor },
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Settings"
        description="Manage your local profile, workspace preferences, and browser JSON backups."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Card */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Your Profile
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stored locally in this browser for your active session.
              </p>
            </div>
            <Avatar name={displayName || currentUser.name} initials={initials || undefined} size="lg" />
          </div>

          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
            <FormField label="Display name" htmlFor="settings-display-name" required>
              <input
                id="settings-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                minLength={2}
                maxLength={80}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Avatar initials"
                htmlFor="settings-initials"
                hint="Up to 3 letters (optional)."
              >
                <input
                  id="settings-initials"
                  type="text"
                  value={initials}
                  onChange={(e) => setInitials(e.target.value.toUpperCase().slice(0, 3))}
                  maxLength={3}
                  placeholder="AM"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono uppercase text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </FormField>

              <FormField label="Account email" htmlFor="settings-email" hint="Local sign-in identifier.">
                <input
                  id="settings-email"
                  type="email"
                  value={currentUser.email}
                  readOnly
                  disabled
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
                />
              </FormField>
            </div>

            {profileError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {profileError}
              </p>
            )}

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  signOut();
                  navigate('/auth');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
              >
                {profileSaved && <Check className="w-4 h-4" aria-hidden="true" />}
                <span>{profileSaved ? 'Saved' : 'Save profile'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Team Settings Card */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Team Workspace
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isOwner
                  ? 'Update your active workspace name, capacity, and summary.'
                  : 'Only the team owner can edit team workspace settings.'}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Team Code</span>
              <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCode(activeTeam.code)}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveTeam} className="flex flex-col gap-4">
            <FormField label="Team name" htmlFor="settings-team-name" required>
              <input
                id="settings-team-name"
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                disabled={!isOwner}
                required
                minLength={2}
                maxLength={80}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </FormField>

            <FormField label="Description" htmlFor="settings-team-desc">
              <textarea
                id="settings-team-desc"
                rows={2}
                value={teamDesc}
                onChange={(e) => setTeamDesc(e.target.value)}
                disabled={!isOwner}
                maxLength={240}
                placeholder="Short summary of what this team handles..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </FormField>

            <FormField
              label="Member capacity"
              htmlFor="settings-team-size"
              hint={`Currently ${activeMemberCount} active member${activeMemberCount === 1 ? '' : 's'} (max 500).`}
            >
              <input
                id="settings-team-size"
                type="number"
                min={activeMemberCount}
                max={500}
                value={teamSize}
                onChange={(e) => setTeamSize(e.target.value)}
                disabled={!isOwner}
                required
                className="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </FormField>

            {teamError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {teamError}
              </p>
            )}

            {isOwner && (
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
                >
                  {teamSaved && <Check className="w-4 h-4" aria-hidden="true" />}
                  <span>{teamSaved ? 'Saved' : 'Save team settings'}</span>
                </button>
              </div>
            )}
          </form>
        </section>
      </div>

      {/* Appearance */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Appearance</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose how Team Hub looks in this browser.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-md" role="radiogroup" aria-label="Theme preference">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = state.preferences.theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setThemePreference(opt.value)}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-500'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Backup, Restore & Reset */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
            <Database className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Local Data & Backups
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
              Team Hub runs entirely in this browser using <span className="font-mono">localStorage</span>.
              Data is not encrypted, sent to a server, or synced across devices. Export a JSON backup anytime to move or archive your workspace.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={exportWorkspaceJson}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export JSON backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Import JSON backup file"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{importing ? 'Importing...' : 'Import JSON backup'}</span>
          </button>
        </div>

        {importError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
          >
            {importError}
          </div>
        )}

        <div className="border-t border-slate-200 dark:border-slate-800 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Reset local workspace
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Permanently deletes all local accounts, teams, to-dos, tasks, and payment records from this browser.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setResetDialogOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-red-300 dark:border-red-800/80 text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset workspace</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset all local Team Hub data?"
        description="This permanently removes all teams, members, to-do items, tasks, and payment records stored in this browser's localStorage. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Reset everything"
        destructive
        requiredText="RESET"
        onConfirm={() => {
          resetWorkspaceData();
          navigate('/auth');
        }}
        onClose={() => setResetDialogOpen(false)}
      />
    </div>
  );
}
