"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Loader2,
  Pencil,
  ShieldCheck,
  Store,
  User,
  X,
  XCircle,
} from "lucide-react";
import type { UIStrings } from "@/lib/i18n";
import { parseRupeesToPaise } from "@/lib/ingest/csv";
import { formatINR, type WorkspaceType } from "@/lib/math";
import type {
  CommittedLedgerMutation,
  LedgerStateInput,
  ProposalStatus,
  RecomputedLedgerSnapshot,
  TransactionProposal,
} from "@/lib/proposals/store";

export interface ProposalApproveResult extends RecomputedLedgerSnapshot {
  ok: true;
  savedTo: "supabase" | "memory";
  proposalId: string;
  committedTransaction: CommittedLedgerMutation;
}

interface ApprovalCardProps {
  proposal: TransactionProposal;
  currentLedgerState: LedgerStateInput;
  t: UIStrings;
  onApproved: (result: ProposalApproveResult) => void;
  onRejected: (proposalId: string) => void;
}

const TYPE_LABELS: Record<TransactionProposal["type"], string> = {
  INCOME: "Income",
  EXPENSE: "Expense",
  UDHAAR_GIVEN: "Udhaar Given",
  UDHAAR_TAKEN: "Udhaar Taken",
  REPAYMENT: "Repayment",
};

const CATEGORY_OPTIONS = [
  "food_delivery",
  "fuel_transport",
  "groceries",
  "restock",
  "utilities",
  "tea_snacks",
  "udhaar",
  "sales",
  "other",
];

function formatCategory(cat: string): string {
  return cat
    .split("_")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

function paiseToRupeeInput(paise: number): string {
  const whole = Math.trunc(paise / 100);
  const rem = Math.abs(paise % 100);
  return rem === 0 ? String(whole) : `${whole}.${String(rem).padStart(2, "0")}`;
}

export function ApprovalCard({
  proposal,
  currentLedgerState,
  t,
  onApproved,
  onRejected,
}: ApprovalCardProps) {
  const [status, setStatus] = useState<ProposalStatus>(proposal.status);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [amountInput, setAmountInput] = useState(
    paiseToRupeeInput(proposal.amountPaise)
  );
  const [payeeInput, setPayeeInput] = useState(proposal.payeeName);
  const [workspaceInput, setWorkspaceInput] = useState<WorkspaceType>(
    proposal.workspace
  );
  const [categoryInput, setCategoryInput] = useState(proposal.category);

  const effectivePaise =
    parseRupeesToPaise(amountInput) ?? proposal.amountPaise;
  const isShop = workspaceInput === "BUSINESS";

  const v = t.voice;

  async function handleApprove() {
    if (isSubmitting || status !== "PENDING") return;
    setErrorMsg(null);

    const parsedPaise = parseRupeesToPaise(amountInput);
    if (parsedPaise === null || parsedPaise <= 0) {
      setErrorMsg("Enter a valid positive rupee amount.");
      return;
    }

    const cleanPayee = payeeInput.trim();
    if (!cleanPayee) {
      setErrorMsg("Payee name cannot be empty.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/proposals/${encodeURIComponent(proposal.id)}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proposalHash: proposal.proposalHash,
          originalPayload: {
            workspace: proposal.workspace,
            type: proposal.type,
            amountPaise: proposal.amountPaise,
            payeeName: proposal.payeeName,
            category: proposal.category,
            paymentMode: proposal.paymentMode,
            note: proposal.note,
          },
          edits: {
            amountPaise: parsedPaise,
            payeeName: cleanPayee,
            workspace: workspaceInput,
            category: categoryInput,
          },
          currentLedgerState: {
            workspace: currentLedgerState.workspace,
            workspaceName: currentLedgerState.workspaceName,
            availableCashPaise: currentLedgerState.availableCashPaise,
            pendingUdhaarPaise: currentLedgerState.pendingUdhaarPaise,
            committedOutflows14dPaise: currentLedgerState.committedOutflows14dPaise,
            avgDailyEssentialPaise: currentLedgerState.avgDailyEssentialPaise,
            avgDailyRestockPaise: currentLedgerState.avgDailyRestockPaise,
            monthlyIncomePaise: currentLedgerState.monthlyIncomePaise,
            monthlyExpensePaise: currentLedgerState.monthlyExpensePaise,
            categorySpend: currentLedgerState.categorySpend,
          },
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | (ProposalApproveResult & { error?: string })
        | null;

      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error ?? "Could not approve this entry. Please retry.");
        return;
      }

      setStatus("APPROVED");
      setIsEditing(false);
      onApproved(data);
    } catch {
      setErrorMsg("Network error while approving. Entry was not saved.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleReject() {
    if (isSubmitting || status !== "PENDING") return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      await fetch(`/api/proposals/${encodeURIComponent(proposal.id)}/reject`, {
        method: "POST",
      });
      setStatus("REJECTED");
      setIsEditing(false);
      onRejected(proposal.id);
    } catch {
      setErrorMsg("Could not cancel right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className={`mt-2 rounded-2xl border p-4 transition ${
        status === "APPROVED"
          ? "border-[#059669]/30 bg-[#ECFDF5]/60"
          : status === "REJECTED"
            ? "border-[#E4E7EC] bg-[#F9FAFB] opacity-80"
            : "border-[#E4E7EC] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.05)]"
      }`}
    >
      {/* Top badges */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
              isShop
                ? "bg-[#FFF7ED] text-[#C2410C]"
                : "bg-[#EFF6FF] text-[#2563EB]"
            }`}
          >
            {isShop ? (
              <Store className="h-3 w-3" />
            ) : (
              <User className="h-3 w-3" />
            )}
            {isShop ? t.shop : t.personal}
          </span>

          <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#4F46E5]">
            {TYPE_LABELS[proposal.type]}
          </span>

          <span className="rounded-full border border-[#E4E7EC] bg-[#FAFAFB] px-2 py-0.5 text-[10px] font-medium text-[#475467]">
            {proposal.paymentMode}
          </span>
        </div>

        {status === "APPROVED" ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {v.approvedBadge}
          </span>
        ) : status === "REJECTED" ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#667085]">
            <XCircle className="h-3.5 w-3.5" />
            {v.cancelledBadge}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#667085]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#4F46E5]" />
            Signed
          </span>
        )}
      </div>

      {/* Main amount & payee display OR inline Edit mode */}
      {isEditing && status === "PENDING" ? (
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
              Amount (₹)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="w-full rounded-xl border border-[#D0D5DD] px-3 py-1.5 text-sm font-semibold text-[#111827] tabular-nums focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
              Payee
            </label>
            <input
              type="text"
              value={payeeInput}
              onChange={(e) => setPayeeInput(e.target.value)}
              className="w-full rounded-xl border border-[#D0D5DD] px-3 py-1.5 text-sm font-medium text-[#111827] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
              Workspace
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] p-0.5">
              <button
                type="button"
                onClick={() => setWorkspaceInput("HOME")}
                className={`cursor-pointer rounded-lg py-1 text-xs font-semibold transition ${
                  workspaceInput === "HOME"
                    ? "bg-[#EFF6FF] text-[#2563EB]"
                    : "text-[#667085]"
                }`}
              >
                {t.personal}
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceInput("BUSINESS")}
                className={`cursor-pointer rounded-lg py-1 text-xs font-semibold transition ${
                  workspaceInput === "BUSINESS"
                    ? "bg-[#FFF7ED] text-[#C2410C]"
                    : "text-[#667085]"
                }`}
              >
                {t.shop}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
              Category
            </label>
            <select
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value)}
              className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-1.5 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
            >
              {!CATEGORY_OPTIONS.includes(categoryInput) && (
                <option value={categoryInput}>
                  {formatCategory(categoryInput)}
                </option>
              )}
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {formatCategory(c)}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#111827]">
              {payeeInput}
            </p>
            <p className="text-xs text-[#667085]">
              {formatCategory(categoryInput)}
              {proposal.note ? ` · ${proposal.note}` : ""}
            </p>
          </div>
          <span className="shrink-0 text-2xl font-bold tracking-tight text-[#111827] tabular-nums">
            {formatINR(effectivePaise)}
          </span>
        </div>
      )}

      {errorMsg && (
        <p className="mt-2.5 rounded-lg bg-[#FEF2F2] px-2.5 py-1.5 text-[11px] font-medium text-[#DC2626]">
          {errorMsg}
        </p>
      )}

      {/* Pending notice & action buttons */}
      {status === "PENDING" && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2F4F7] pt-3">
          <span className="text-[11px] text-[#667085]">{v.waitingApproval}</span>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleReject()}
              title={v.cancel}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#475467] transition hover:bg-[#F9FAFB] disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" />
              {v.cancel}
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsEditing((prev) => !prev)}
              title={v.edit}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] px-2.5 py-1.5 text-xs font-semibold text-[#111827] transition hover:bg-[#EEF2FF] hover:text-[#4F46E5] disabled:opacity-50"
            >
              <Pencil className="h-3 w-3" />
              {isEditing ? v.doneEdit : v.edit}
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleApprove()}
              title={t.approveAndSave}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1F2937] disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
              )}
              {t.approveAndSave}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
