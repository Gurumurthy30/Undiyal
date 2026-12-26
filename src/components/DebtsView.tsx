"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Scale,
  Trash2,
  X,
} from "lucide-react";
import { parseRupeesToPaise } from "@/lib/ingest/csv";
import {
  calculateIrregularDebtStatus,
  formatINR,
  normalizeAnnualRatePct,
  type DebtDirection,
  type DebtPaymentType,
  type DebtRecord,
  type InterestRateUnit,
} from "@/lib/math";

interface DebtsViewProps {
  debts: DebtRecord[];
  onAddDebt: (debt: DebtRecord) => void;
  onLogPayment: (
    debtId: string,
    payment: {
      id: string;
      date: string;
      amountPaise: number;
      paymentType: DebtPaymentType;
      note?: string;
    }
  ) => void;
  onDeleteDebt: (debtId: string) => void;
}

const PAYMENT_TYPE_LABEL: Record<DebtPaymentType, string> = {
  MIXED: "Mixed (Interest + Principal)",
  INTEREST_ONLY: "Interest Only",
  PRINCIPAL_ONLY: "Principal Only",
};

export function DebtsView({
  debts,
  onAddDebt,
  onLogPayment,
  onDeleteDebt,
}: DebtsViewProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [direction, setDirection] = useState<DebtDirection>("BORROWED");
  const [partyName, setPartyName] = useState("");
  const [principalRupees, setPrincipalRupees] = useState("");
  const [interestPct, setInterestPct] = useState("2");
  const [rateUnit, setRateUnit] = useState<InterestRateUnit>("MONTH");
  const [totalTerms, setTotalTerms] = useState("");
  const [termsPaid, setTermsPaid] = useState("0");
  const [startDate, setStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [payingDebtId, setPayingDebtId] = useState<string | null>(null);
  const [payAmountRupees, setPayAmountRupees] = useState("");
  const [payType, setPayType] = useState<DebtPaymentType>("MIXED");
  const [payDate, setPayDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [payNote, setPayNote] = useState("");
  const [payError, setPayError] = useState<string | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  const statuses = debts.map((d) => ({
    debt: d,
    status: calculateIrregularDebtStatus(d, todayIso),
  }));

  const totalBorrowedPayoffPaise = statuses
    .filter((s) => s.debt.direction === "BORROWED")
    .reduce((sum, s) => sum + s.status.totalPayoffPaise, 0);
  const totalLentReceivablePaise = statuses
    .filter((s) => s.debt.direction === "LENT")
    .reduce((sum, s) => sum + s.status.totalPayoffPaise, 0);
  const totalNext30dInterestPaise = statuses
    .filter((s) => s.debt.direction === "BORROWED")
    .reduce((sum, s) => sum + s.status.next30DayInterestPaise, 0);

  function handleCreateDebt(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const principalPaise = parseRupeesToPaise(principalRupees);
    const rawRate = Number(interestPct);
    if (!partyName.trim()) {
      setFormError("Enter the lender or borrower name.");
      return;
    }
    if (principalPaise === null || principalPaise <= 0) {
      setFormError("Enter a valid positive principal amount.");
      return;
    }
    if (!Number.isFinite(rawRate) || rawRate < 0) {
      setFormError("Enter a valid interest rate (0 or higher).");
      return;
    }

    const parsedTotalTerms = Number.parseInt(totalTerms, 10);
    const parsedTermsPaid = Number.parseInt(termsPaid, 10);

    onAddDebt({
      id: `debt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      direction,
      lenderOrBorrowerName: partyName.trim(),
      principalPaise,
      interestRateUnit: rateUnit,
      displayInterestRatePct: rawRate,
      annualInterestRatePct: normalizeAnnualRatePct(rawRate, rateUnit),
      totalTermsMonths:
        Number.isFinite(parsedTotalTerms) && parsedTotalTerms > 0
          ? parsedTotalTerms
          : undefined,
      termsAlreadyPaid:
        Number.isFinite(parsedTermsPaid) && parsedTermsPaid > 0
          ? parsedTermsPaid
          : 0,
      startDate,
      notes: notes.trim() || undefined,
      payments: [],
    });

    setPartyName("");
    setPrincipalRupees("");
    setInterestPct("2");
    setRateUnit("MONTH");
    setTotalTerms("");
    setTermsPaid("0");
    setNotes("");
    setShowAddForm(false);
  }

  function handleSubmitPayment(e: React.FormEvent, debtId: string) {
    e.preventDefault();
    setPayError(null);
    const amountPaise = parseRupeesToPaise(payAmountRupees);
    if (amountPaise === null || amountPaise <= 0) {
      setPayError("Enter a valid positive payment amount.");
      return;
    }

    onLogPayment(debtId, {
      id: `pay-${Date.now()}`,
      date: payDate,
      amountPaise,
      paymentType: payType,
      note: payNote.trim() || undefined,
    });

    setPayAmountRupees("");
    setPayNote("");
    setPayType("MIXED");
    setPayingDebtId(null);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
            Debts & Loans
          </h2>
          <p className="text-xs text-[#667085]">
            Supports % per month or % per year, irregular payments & skipped months
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1F2937]"
        >
          {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showAddForm ? "Close" : "Add Debt / Loan"}
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E7EC] bg-[#FAFAFB] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
            To Pay (Total Payoff)
          </p>
          <p className="mt-1 text-xl font-bold text-[#111827] tabular-nums">
            {formatINR(totalBorrowedPayoffPaise)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4E7EC] bg-[#FAFAFB] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
            To Collect (Lent)
          </p>
          <p className="mt-1 text-xl font-bold text-[#2563EB] tabular-nums">
            {formatINR(totalLentReceivablePaise)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#FEE2E2] bg-[#FEF2F2]/60 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#DC2626]">
            Next 30d Interest
          </p>
          <p className="mt-1 text-xl font-bold text-[#991B1B] tabular-nums">
            {formatINR(totalNext30dInterestPaise)}
          </p>
        </div>
      </div>

      {/* Add Debt Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateDebt}
          className="space-y-3 rounded-2xl border border-[#4F46E5]/25 bg-[#EEF2FF]/35 p-4"
        >
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E4E7EC] bg-white p-1">
            {(["BORROWED", "LENT"] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => setDirection(dir)}
                className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
                  direction === dir
                    ? dir === "BORROWED"
                      ? "bg-[#FEF2F2] text-[#DC2626]"
                      : "bg-[#EFF6FF] text-[#2563EB]"
                    : "text-[#667085]"
                }`}
              >
                {dir === "BORROWED" ? "I Borrowed Money" : "I Lent Money"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                {direction === "BORROWED" ? "Lender Name" : "Borrower Name"}
              </label>
              <input
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="e.g., Kaveri Finance / Bank"
                className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Principal Amount (₹)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={principalRupees}
                onChange={(e) => setPrincipalRupees(e.target.value)}
                placeholder="e.g., 40000"
                className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Interest Rate & Unit
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={interestPct}
                  onChange={(e) => setInterestPct(e.target.value)}
                  className="w-24 rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
                />
                <select
                  value={rateUnit}
                  onChange={(e) => setRateUnit(e.target.value as InterestRateUnit)}
                  className="flex-1 rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-medium text-[#111827] focus:border-[#4F46E5] focus:outline-none"
                >
                  <option value="MONTH">% per month (common)</option>
                  <option value="YEAR">% per year</option>
                </select>
              </div>
              {rateUnit === "MONTH" && Number(interestPct) > 0 && (
                <p className="mt-1 text-[10px] text-[#667085] tabular-nums">
                  Equals {(Number(interestPct) * 12).toFixed(1).replace(/\.0$/, "")}% per year
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Total Terms (months, optional)
              </label>
              <input
                type="number"
                min="1"
                value={totalTerms}
                onChange={(e) => setTotalTerms(e.target.value)}
                placeholder="e.g., 12"
                className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Terms Already Paid
              </label>
              <input
                type="number"
                min="0"
                value={termsPaid}
                onChange={(e) => setTermsPaid(e.target.value)}
                className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional note (e.g., shop freezer loan)"
            className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
          />

          {formError && (
            <p className="text-xs font-medium text-[#DC2626]">{formError}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="cursor-pointer rounded-xl border border-[#D0D5DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#344054]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1F2937]"
            >
              Save Debt / Loan
            </button>
          </div>
        </form>
      )}

      {/* Debt Cards or Empty State */}
      {statuses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D0D5DD] bg-[#FAFAFB] px-6 py-10 text-center">
          <Scale className="mx-auto h-8 w-8 text-[#98A2B3]" />
          <h3 className="mt-3 text-sm font-semibold text-[#111827]">
            No debts or loans tracked yet
          </h3>
          <p className="mt-1 text-xs text-[#667085]">
            Add local lender loans (% per month) or bank loans (% per year) to track exact remaining principal and pending interest.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {statuses.map(({ debt, status }) => {
            const isPaying = payingDebtId === debt.id;
            const rateDisplay =
              debt.interestRateUnit === "MONTH" && debt.displayInterestRatePct !== undefined
                ? `${debt.displayInterestRatePct}% / month (${status.effectiveAnnualRatePct}% p.a.)`
                : `${status.effectiveAnnualRatePct}% / year`;

            return (
              <article
                key={debt.id}
                className="rounded-2xl border border-[#E4E7EC] bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.04)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          debt.direction === "BORROWED"
                            ? "bg-[#FEF2F2] text-[#DC2626]"
                            : "bg-[#EFF6FF] text-[#2563EB]"
                        }`}
                      >
                        {debt.direction === "BORROWED" ? "To Pay" : "To Collect"}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          status.status === "PAID_OFF"
                            ? "bg-[#ECFDF5] text-[#059669]"
                            : status.status === "INTEREST_GROWING"
                              ? "bg-[#FFFBEB] text-[#B45309]"
                              : "bg-[#EEF2FF] text-[#4F46E5]"
                        }`}
                      >
                        {status.status === "PAID_OFF" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : status.status === "INTEREST_GROWING" ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : null}
                        {status.status === "PAID_OFF"
                          ? "PAID OFF"
                          : status.status === "INTEREST_GROWING"
                            ? "INTEREST GROWING"
                            : "ACTIVE"}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-[#111827]">
                      {debt.lenderOrBorrowerName}
                    </h3>
                    <p className="text-xs text-[#667085] tabular-nums">
                      Original {formatINR(debt.principalPaise)} · {rateDisplay} · Since {debt.startDate}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                      Total Payoff
                    </p>
                    <p className="text-2xl font-bold text-[#111827] tabular-nums">
                      {formatINR(status.totalPayoffPaise)}
                    </p>
                  </div>
                </div>

                {/* Skipped-month interest warning */}
                {status.status === "INTEREST_GROWING" && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
                    <span>
                      Pending interest is piling up ({status.missedMonthsCount} skipped month
                      {status.missedMonthsCount === 1 ? "" : "s"}). Clear interest soon to avoid extra load.
                    </span>
                  </div>
                )}

                {/* Key Debt Stats */}
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[#F2F4F7] bg-[#FAFAFB] p-3 text-xs sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] text-[#667085]">Remaining Principal</p>
                    <p className="font-semibold text-[#111827] tabular-nums">
                      {formatINR(status.remainingPrincipalPaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#667085]">Pending Interest</p>
                    <p className="font-semibold text-[#DC2626] tabular-nums">
                      {formatINR(status.unpaidInterestPaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#667085]">Terms Paid</p>
                    <p className="font-semibold text-[#111827] tabular-nums">
                      {status.totalTermsMonths
                        ? `${status.termsPaidCount} / ${status.totalTermsMonths}`
                        : `${status.termsPaidCount}`}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#667085]">Total Paid So Far</p>
                    <p className="font-semibold text-[#059669] tabular-nums">
                      {formatINR(status.totalPaidPaise)}
                    </p>
                  </div>
                </div>

                {/* Payment history badges */}
                {debt.payments.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {debt.payments.map((p) => (
                      <span
                        key={p.id}
                        className="rounded-lg border border-[#E4E7EC] bg-white px-2 py-1 text-[11px] text-[#475467] tabular-nums"
                      >
                        {p.date}: <strong className="text-[#111827]">{formatINR(p.amountPaise)}</strong>{" "}
                        <span className="text-[10px] text-[#667085]">
                          ({p.paymentType === "INTEREST_ONLY" ? "Interest" : p.paymentType === "PRINCIPAL_ONLY" ? "Principal" : "Mixed"})
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2F4F7] pt-3">
                  <button
                    type="button"
                    onClick={() => onDeleteDebt(debt.id)}
                    title="Delete record"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#667085] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>

                  {status.status !== "PAID_OFF" && (
                    <button
                      type="button"
                      onClick={() => {
                        setPayError(null);
                        setPayingDebtId(isPaying ? null : debt.id);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1F2937]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {isPaying ? "Cancel Payment" : "Log Payment"}
                    </button>
                  )}
                </div>

                {isPaying && (
                  <form
                    onSubmit={(e) => handleSubmitPayment(e, debt.id)}
                    className="mt-3 space-y-2.5 rounded-xl border border-[#E4E7EC] bg-[#FAFAFB] p-3"
                  >
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="date"
                        value={payDate}
                        onChange={(e) => setPayDate(e.target.value)}
                        className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                      />
                      <input
                        type="text"
                        inputMode="decimal"
                        value={payAmountRupees}
                        onChange={(e) => setPayAmountRupees(e.target.value)}
                        placeholder="Amount ₹"
                        className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs tabular-nums focus:border-[#4F46E5] focus:outline-none"
                      />
                      <select
                        value={payType}
                        onChange={(e) => setPayType(e.target.value as DebtPaymentType)}
                        className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111827] focus:border-[#4F46E5] focus:outline-none"
                      >
                        {(["MIXED", "INTEREST_ONLY", "PRINCIPAL_ONLY"] as const).map((pt) => (
                          <option key={pt} value={pt}>
                            {PAYMENT_TYPE_LABEL[pt]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={payNote}
                        onChange={(e) => setPayNote(e.target.value)}
                        placeholder="Optional note"
                        className="flex-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="cursor-pointer rounded-lg bg-[#4F46E5] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#4338CA]"
                      >
                        Save Payment
                      </button>
                    </div>

                    {payError && (
                      <p className="text-[11px] font-medium text-[#DC2626]">
                        {payError}
                      </p>
                    )}
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
