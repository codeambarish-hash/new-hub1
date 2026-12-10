import React, { useMemo, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Copy, Download, Mail, Trash2, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import {
  EmptyState,
  FormField,
  PageHeader,
  StatusBadge,
  formatCode,
  formatShortDate,
} from '../components/ui';

export function InvitePage() {
  const { state, activeTeam, activeMembership, prepareInvitation, revokeInvitation } = useApp();
  const { showToast } = useToast();

  const [emailInput, setEmailInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  if (!activeTeam) return null;

  const canInvite = activeMembership?.role === 'owner' || activeMembership?.role === 'admin';

  const teamInvitations = useMemo(
    () => state.invitations.filter((i) => i.teamId === activeTeam.id),
    [state.invitations, activeTeam.id]
  );

  const invitationText = `Join "${activeTeam.name}" in Team Hub (local browser prototype).\nTeam Code: ${activeTeam.code}\nSteps: Open Team Hub on this browser, choose "Join a team", and enter the 6-digit code above.`;

  const qrPayload = JSON.stringify({
    app: 'Team Hub (local)',
    teamName: activeTeam.name,
    teamCode: activeTeam.code,
  });

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeTeam.code);
    } catch {
      // Clipboard may be restricted
    }
    setCopiedCode(true);
    showToast(`Copied team code ${activeTeam.code}.`);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(invitationText);
    } catch {
      // Clipboard may be restricted
    }
    setCopiedText(true);
    showToast('Copied local invitation text.');
    window.setTimeout(() => setCopiedText(false), 1800);
  };

  const handleDownloadQr = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `team-hub-${activeTeam.code}-qr.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Downloaded QR code image.');
  };

  const handlePrepare = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = prepareInvitation(emailInput);
    if (!res.ok) {
      setError(res.error || 'Could not prepare invitation.');
      return;
    }
    setEmailInput('');
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Invite members"
        description={`Share the 6-digit code or local QR card for ${activeTeam.name}, or prepare email invitations locally.`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Code & QR Card */}
        <section className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col items-center text-center gap-5">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {activeTeam.name} · 6-digit joining code
            </p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-widest text-indigo-600 dark:text-indigo-400 tabular-nums">
              {formatCode(activeTeam.code)}
            </p>
          </div>

          <div
            ref={qrWrapperRef}
            className="p-4 rounded-xl bg-white border border-slate-200 inline-flex items-center justify-center"
            aria-label={`QR code for team ${activeTeam.name} code ${activeTeam.code}`}
          >
            <QRCodeCanvas value={qrPayload} size={172} level="M" includeMargin={false} />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 w-full">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
            >
              {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? 'Copied' : 'Copy code'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download QR</span>
            </button>
          </div>

          <div className="w-full text-left rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Shareable invitation text
              </span>
              <button
                type="button"
                onClick={handleCopyText}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {copiedText ? 'Copied' : 'Copy text'}
              </button>
            </div>
            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words">
              {invitationText}
            </pre>
          </div>
        </section>

        {/* Right: Prepare Email Invitations & Pending List */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4">
            <div>
              <h2 className="text-base font-semibold">Prepare email invitation</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Because this prototype runs locally without an email server, saving an address creates a local pending record marked &ldquo;Invitation prepared&rdquo;.
              </p>
            </div>

            {canInvite ? (
              <form onSubmit={handlePrepare} noValidate className="flex flex-col gap-3">
                <FormField label="Teammate email" htmlFor="invite-email" error={error || undefined}>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="invite-email"
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="teammate@example.com"
                      className="flex-1 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium whitespace-nowrap cursor-pointer"
                    >
                      <Mail className="w-4 h-4" aria-hidden="true" />
                      <span>Prepare invite</span>
                    </button>
                  </div>
                </FormField>
              </form>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Only owners and admins can prepare email invitations.
              </p>
            )}
          </section>

          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4">
            <h2 className="text-base font-semibold">
              Prepared invitations ({teamInvitations.length})
            </h2>

            {teamInvitations.length === 0 ? (
              <EmptyState
                icon={<Mail className="w-5 h-5" />}
                title="No invitations prepared yet"
                description="Add an email above to prepare a local invitation record."
              />
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {teamInvitations.map((inv) => (
                  <li
                    key={inv.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{inv.email}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {inv.status === 'pending' ? 'Invitation prepared' : inv.status} ·{' '}
                        {formatShortDate(inv.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge
                        label={inv.status === 'pending' ? 'Prepared' : inv.status}
                        tone={
                          inv.status === 'pending'
                            ? 'amber'
                            : inv.status === 'accepted'
                              ? 'green'
                              : 'gray'
                        }
                      />
                      {canInvite && inv.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => revokeInvitation(inv.id)}
                          aria-label={`Revoke invitation for ${inv.email}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Revoke</span>
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
