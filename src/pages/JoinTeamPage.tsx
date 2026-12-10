import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, CheckCircle2, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FormField, formatCode } from '../components/ui';
import { Team, User } from '../types';

export function JoinTeamPage() {
  const { findTeamByCode, submitJoinRequest } = useApp();
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ team: Team; owner?: User } | null>(null);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPreview(null);
    const res = findTeamByCode(codeInput);
    if (!res.ok || !res.data) {
      setError(res.error || 'Could not find team.');
      return;
    }
    setPreview(res.data);
  };

  const handleConfirmJoin = () => {
    if (!preview) return;
    setError(null);
    const res = submitJoinRequest(preview.team.id);
    if (!res.ok || !res.data) {
      setError(res.error || 'Unable to submit join request.');
      return;
    }
    navigate(`/join-request/${res.data.id}`);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="max-w-xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/onboarding')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-indigo-600 text-white flex items-center justify-center">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <span className="font-display font-bold text-sm">Team Hub</span>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Join a team</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Enter a 6-digit code generated on this browser to preview the team and request approval.
          </p>
        </div>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-5">
          <form onSubmit={handleLookup} className="flex flex-col gap-4" noValidate>
            <FormField
              label="6-digit team code"
              htmlFor="join-code"
              required
              hint="Example demo code (if demo workspace is loaded): 482910"
            >
              <div className="flex gap-2">
                <input
                  id="join-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={9}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="482910"
                  className="flex-1 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-base font-mono tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium whitespace-nowrap cursor-pointer"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>Find team</span>
                </button>
              </div>
            </FormField>
          </form>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2.5 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {preview && (
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/50 dark:bg-indigo-950/30 p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                    Team found · Code {formatCode(preview.team.code)}
                  </p>
                  <h2 className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {preview.team.name}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Owner: {preview.owner?.name || 'Workspace Owner'}
                  </p>
                  {preview.team.description && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {preview.team.description}
                    </p>
                  )}
                </div>
                <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmJoin}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
                >
                  Request to join
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
