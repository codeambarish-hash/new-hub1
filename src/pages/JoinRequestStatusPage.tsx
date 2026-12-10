import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, CheckCircle2, XCircle, ArrowLeft, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge, formatShortDate } from '../components/ui';

export function JoinRequestStatusPage() {
  const { requestId } = useParams();
  const { state, currentUser, resetRejectedJoinRequest } = useApp();
  const navigate = useNavigate();

  const request = state.joinRequests.find((r) => r.id === requestId);
  const team = request ? state.teams.find((t) => t.id === request.teamId) : undefined;
  const owner = team ? state.users.find((u) => u.id === team.ownerId) : undefined;

  if (!request || !team) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] dark:bg-slate-950 flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center flex flex-col gap-4">
          <h1 className="text-xl font-bold">Join request not found</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This join request does not exist in local storage or has been cleared.
          </p>
          <button
            type="button"
            onClick={() => navigate('/onboarding')}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium cursor-pointer"
          >
            Back to onboarding
          </button>
        </div>
      </div>
    );
  }

  const isPending = request.status === 'pending';
  const isApproved = request.status === 'approved';
  const isRejected = request.status === 'rejected';

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center px-4 py-10">
      <div className="max-w-lg w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {isPending && (
              <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Clock className="w-6 h-6" aria-hidden="true" />
              </div>
            )}
            {isApproved && (
              <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
            )}
            {isRejected && (
              <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center">
                <XCircle className="w-6 h-6" aria-hidden="true" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold">{team.name}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Requested {formatShortDate(request.createdAt)} · Owner: {owner?.name || 'Owner'}
              </p>
            </div>
          </div>
          <StatusBadge
            label={isPending ? 'Pending approval' : isApproved ? 'Approved' : 'Rejected'}
            tone={isPending ? 'amber' : isApproved ? 'green' : 'red'}
          />
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400">
          {isPending &&
            `Your request as ${currentUser?.name || 'local user'} is awaiting approval from ${
              owner?.name || 'the team owner'
            }. Sign into the owner account on this browser to approve it from the Team screen.`}
          {isApproved &&
            'Your request has been approved! You are now an active member and can open the team dashboard.'}
          {isRejected &&
            'This join request was declined by the team owner. You may reset this request if you want to enter a code again.'}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigate('/onboarding')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Onboarding</span>
          </button>

          {isApproved && (
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
            >
              Open dashboard
            </button>
          )}

          {isRejected && (
            <button
              type="button"
              onClick={() => {
                resetRejectedJoinRequest(request.id);
                navigate('/teams/join');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset request</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
