import React, { useMemo, useState } from 'react';
import { Wallet, Plus, CheckCircle2, Ban, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  EmptyState,
  FormField,
  PageHeader,
  StatCard,
  StatusBadge,
  formatShortDate,
} from '../components/ui';

export function PaymentsPage() {
  const {
    state,
    currentUser,
    activeTeam,
    recordPayment,
    updatePaymentStatus,
    deletePayment,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [paidBy, setPaidBy] = useState(currentUser?.id || '');
  const [sharedWith, setSharedWith] = useState<string[]>([]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'settled' | 'cancelled'>('all');

  if (!activeTeam || !currentUser) return null;

  const activeMembers = useMemo(() => {
    const ids = new Set(
      state.memberships
        .filter((m) => m.teamId === activeTeam.id && m.status === 'active')
        .map((m) => m.userId)
    );
    return state.users.filter((u) => ids.has(u.id));
  }, [state.memberships, state.users, activeTeam.id]);

  const teamPayments = useMemo(
    () => state.payments.filter((p) => p.teamId === activeTeam.id),
    [state.payments, activeTeam.id]
  );

  const visiblePayments = teamPayments.filter((p) =>
    statusFilter === 'all' ? true : p.status === statusFilter
  );

  const totalSpend = teamPayments
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + p.amount, 0);
  const openBalance = teamPayments
    .filter((p) => p.status === 'open')
    .reduce((sum, p) => sum + p.amount, 0);
  const settledAmount = teamPayments
    .filter((p) => p.status === 'settled')
    .reduce((sum, p) => sum + p.amount, 0);
  const displayCurrency = teamPayments[0]?.currency || 'USD';

  const openModal = () => {
    setTitle('');
    setAmount('');
    setCurrency(displayCurrency);
    setPaidBy(currentUser.id);
    setSharedWith(activeMembers.map((m) => m.id));
    setDate(new Date().toISOString().slice(0, 10));
    setNote('');
    setFormError(null);
    setModalOpen(true);
  };

  const toggleParticipant = (userId: string) => {
    setSharedWith((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsedAmount = Number(amount);
    const res = recordPayment({
      title,
      amount: parsedAmount,
      currency,
      paidBy,
      sharedWith,
      date,
      note,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not record payment.');
      return;
    }
    setModalOpen(false);
  };

  const getUserName = (id: string) => state.users.find((u) => u.id === id)?.name || 'Member';
  const previewShare =
    Number(amount) > 0 && sharedWith.length > 0 ? Number(amount) / sharedWith.length : 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Payments & cost sharing"
        description="Track shared team expenses and equal participant splits locally. Records only — no card processing or bank transfers."
        action={
          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Record payment</span>
          </button>
        }
      />

      {/* Totals */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total team spending"
          value={`${displayCurrency} ${totalSpend.toFixed(2)}`}
          hint="Excludes cancelled records"
        />
        <StatCard
          label="Open balance"
          value={`${displayCurrency} ${openBalance.toFixed(2)}`}
          hint={`${teamPayments.filter((p) => p.status === 'open').length} open split records`}
        />
        <StatCard
          label="Settled amount"
          value={`${displayCurrency} ${settledAmount.toFixed(2)}`}
          hint={`${teamPayments.filter((p) => p.status === 'settled').length} settled records`}
        />
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
        {(['all', 'open', 'settled', 'cancelled'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
              statusFilter === st
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Records List (Stacked Cards for Clean Mobile + Desktop Scannability) */}
      {visiblePayments.length === 0 ? (
        <EmptyState
          icon={<Wallet className="w-5 h-5" />}
          title="No payment records"
          description="Record a team expense to calculate equal cost splits across selected members."
          action={
            <button
              type="button"
              onClick={openModal}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium cursor-pointer"
            >
              Record first payment
            </button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {visiblePayments.map((pay) => {
            const equalShare = pay.amount / Math.max(1, pay.sharedWith.length);
            return (
              <article
                key={pay.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {pay.title}
                      </h3>
                      <StatusBadge
                        label={pay.status}
                        tone={
                          pay.status === 'settled'
                            ? 'green'
                            : pay.status === 'open'
                              ? 'amber'
                              : 'gray'
                        }
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Paid by <strong className="text-slate-700 dark:text-slate-200">{getUserName(pay.paidBy)}</strong> ·{' '}
                      {formatShortDate(pay.date)} · Split across {pay.sharedWith.length} member
                      {pay.sharedWith.length === 1 ? '' : 's'}
                    </p>
                    {pay.note && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{pay.note}</p>
                    )}
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {pay.currency} {pay.amount.toFixed(2)}
                    </p>
                    <p className="font-mono text-xs text-teal-700 dark:text-teal-400 tabular-nums">
                      {pay.currency} {equalShare.toFixed(2)} / person
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Shared with: {pay.sharedWith.map(getUserName).join(', ')}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {pay.status === 'open' && (
                      <>
                        <button
                          type="button"
                          onClick={() => updatePaymentStatus(pay.id, 'settled')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark settled</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updatePaymentStatus(pay.id, 'cancelled')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </>
                    )}
                    {pay.status !== 'open' && (
                      <button
                        type="button"
                        onClick={() => updatePaymentStatus(pay.id, 'open')}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
                      >
                        Reopen
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deletePayment(pay.id)}
                      aria-label={`Delete ${pay.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Record Payment Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-pay-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
        >
          <form
            onSubmit={handleSubmit}
            noValidate
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="record-pay-title" className="text-lg font-semibold">
                Record payment &amp; split cost
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <FormField label="Title or reason" htmlFor="pay-title" required>
              <input
                id="pay-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Lab supplies or team lunch"
                className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </FormField>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <FormField label="Amount" htmlFor="pay-amount" required>
                  <input
                    id="pay-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </FormField>
              </div>
              <FormField label="Currency" htmlFor="pay-currency">
                <select
                  id="pay-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm font-mono"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Paid by" htmlFor="pay-payer" required>
                <select
                  id="pay-payer"
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm"
                >
                  {activeMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Date" htmlFor="pay-date">
                <input
                  id="pay-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-sm font-mono tabular-nums"
                />
              </FormField>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Split cost with *
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSharedWith(
                      sharedWith.length === activeMembers.length ? [] : activeMembers.map((m) => m.id)
                    )
                  }
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {sharedWith.length === activeMembers.length ? 'Clear all' : 'Select all'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeMembers.map((m) => (
                  <label
                    key={m.id}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={sharedWith.includes(m.id)}
                      onChange={() => toggleParticipant(m.id)}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span className="truncate">{m.name}</span>
                  </label>
                ))}
              </div>
              {previewShare > 0 && (
                <p className="text-xs font-mono text-teal-700 dark:text-teal-400 tabular-nums">
                  Equal share: {currency} {previewShare.toFixed(2)} per person ({sharedWith.length}{' '}
                  selected)
                </p>
              )}
            </div>

            <FormField label="Optional note" htmlFor="pay-note">
              <input
                id="pay-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Receipt reference or split note"
                className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </FormField>

            {formError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
              >
                Save record
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
