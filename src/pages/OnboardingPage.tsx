import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, KeyRound, ArrowRight, Layers, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function OnboardingPage() {
  const { currentUser, userTeams, signOut } = useApp();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <Layers className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-display font-bold text-base">Team Hub</span>
        </div>
        <div className="flex items-center gap-3">
          {userTeams.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Back to dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              signOut();
              navigate('/auth');
            }}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 flex flex-col justify-center gap-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-balance">
            Welcome{currentUser ? `, ${currentUser.name}` : ''}. Choose how to begin.
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400 max-w-xl">
            Set up a team workspace to manage individually with your own to-do list, task checklists, and cost records—or join an existing local team using a 6-digit code.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            type="button"
            onClick={() => navigate('/teams/new')}
            className="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 p-6 flex flex-col justify-between gap-6 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <PlusCircle className="w-6 h-6" aria-hidden="true" />
              </div>
              <ArrowRight
                className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors"
                aria-hidden="true"
              />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Create a team
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                For a solo manager or team owner. Configure team capacity, generate a 6-digit code and QR invite, and organize work with a personal to-do list.
              </p>
            </div>
            <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
              Start team setup
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/teams/join')}
            className="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-600 dark:hover:border-teal-500 p-6 flex flex-col justify-between gap-6 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                <KeyRound className="w-6 h-6" aria-hidden="true" />
              </div>
              <ArrowRight
                className="w-5 h-5 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors"
                aria-hidden="true"
              />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Join a team
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Have a 6-digit code for a team created in this browser? Preview the team and submit a join request for owner approval.
              </p>
            </div>
            <span className="text-sm font-medium text-teal-700 dark:text-teal-400">
              Enter 6-digit code
            </span>
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Browser-only workspace: teams, to-do items, tasks, and payment records are saved only in this browser&apos;s local storage.
        </p>
      </main>
    </div>
  );
}
