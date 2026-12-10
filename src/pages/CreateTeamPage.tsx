import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FormField } from '../components/ui';

export function CreateTeamPage() {
  const { currentUser, createTeam } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [sizeLimit, setSizeLimit] = useState('12');
  const [ownerDisplayName, setOwnerDisplayName] = useState(currentUser?.name || '');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedSize = Number(sizeLimit);
    const res = createTeam({
      name,
      sizeLimit: parsedSize,
      description,
      ownerDisplayName,
    });
    if (!res.ok) {
      setError(res.error || 'Could not create team.');
      return;
    }
    navigate('/team/invite');
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="max-w-2xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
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

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Create a team</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            A unique 6-digit code, QR invitation card, and starter to-do list will be generated locally.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-5"
        >
          <FormField
            label="Team name"
            htmlFor="team-name"
            required
            hint="Between 2 and 80 characters."
          >
            <input
              id="team-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Northstar Product Studio"
              className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Team size limit"
              htmlFor="team-size"
              required
              hint="Whole number between 1 and 500."
            >
              <input
                id="team-size"
                type="number"
                min={1}
                max={500}
                value={sizeLimit}
                onChange={(e) => setSizeLimit(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </FormField>

            <FormField label="Owner display name" htmlFor="owner-name" required>
              <input
                id="owner-name"
                type="text"
                value={ownerDisplayName}
                onChange={(e) => setOwnerDisplayName(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </FormField>
          </div>

          <FormField label="Team description" htmlFor="team-desc" hint="Optional summary of your project or goal.">
            <textarea
              id="team-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What work is this team focused on?"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </FormField>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2.5 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => navigate('/onboarding')}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
            >
              Create team
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
