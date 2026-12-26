"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CopyCheck,
  FileSpreadsheet,
  Loader2,
  ShieldCheck,
  Sparkles,
  Store,
  Upload,
  User,
  X,
} from "lucide-react";
import type { UIStrings } from "@/lib/i18n";
import type {
  ApproveIngestResponse,
  StatementProposal,
} from "@/lib/ingest/types";
import { formatINR, type WorkspaceType } from "@/lib/math";

interface StatementUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeWorkspace: WorkspaceType;
  t: UIStrings;
  onApproved: (result: ApproveIngestResponse, proposal: StatementProposal) => void;
}

type ModalStage = "idle" | "processing" | "preview" | "approving";

export function StatementUploadModal({
  isOpen,
  onClose,
  activeWorkspace,
  t,
  onApproved,
}: StatementUploadModalProps) {
  const [stage, setStage] = useState<ModalStage>("idle");
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [proposal, setProposal] = useState<StatementProposal | null>(null);
  const [payeeChoices, setPayeeChoices] = useState<Record<string, WorkspaceType>>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const m = t.uploadModal;

  function resetModal() {
    setStage("idle");
    setActiveStep(1);
    setErrorMsg(null);
    setProposal(null);
    setPayeeChoices({});
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleClose() {
    if (stage === "approving") return;
    resetModal();
    onClose();
  }

  async function processFile(file: File) {
    setErrorMsg(null);
    setStage("processing");
    setActiveStep(1);

    const stepTimer2 = window.setTimeout(() => setActiveStep(2), 450);
    const stepTimer3 = window.setTimeout(() => setActiveStep(3), 900);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/ingest/statement", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        ok?: boolean;
        proposal?: StatementProposal;
        error?: string;
      };

      window.clearTimeout(stepTimer2);
      window.clearTimeout(stepTimer3);

      if (!res.ok || !data.ok || !data.proposal) {
        setStage("idle");
        setErrorMsg(
          data.error ?? "Could not read this statement. Try a standard CSV export."
        );
        return;
      }

      const initialChoices: Record<string, WorkspaceType> = {};
      for (const item of data.proposal.unknownPayees) {
        initialChoices[item.normalizedPayee] = item.suggestedWorkspace;
      }

      setPayeeChoices(initialChoices);
      setProposal(data.proposal);
      setStage("preview");
    } catch {
      window.clearTimeout(stepTimer2);
      window.clearTimeout(stepTimer3);
      setStage("idle");
      setErrorMsg("Network error while uploading statement. Please try again.");
    }
  }

  async function handleLoadSample() {
    setErrorMsg(null);
    setStage("processing");
    setActiveStep(1);

    try {
      const sampleRes = await fetch("/api/ingest/sample");
      if (!sampleRes.ok) {
        setStage("idle");
        setErrorMsg("Could not load sample fixture.");
        return;
      }
      const csvText = await sampleRes.text();
      const sampleFile = new File([csvText], "ramesh_dec2026_sample.csv", {
        type: "text/csv",
      });
      await processFile(sampleFile);
    } catch {
      setStage("idle");
      setErrorMsg("Failed to fetch sample statement.");
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  async function handleApproveImport() {
    if (!proposal || stage === "approving") return;
    setStage("approving");
    setErrorMsg(null);

    try {
      const payeeOverrides = Object.entries(payeeChoices).map(
        ([normalizedPayee, workspaceType]) => ({
          normalizedPayee,
          workspaceType,
        })
      );

      const res = await fetch("/api/ingest/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proposalId: proposal.proposalId,
          workspaceType: activeWorkspace,
          openingBalancePaise: proposal.openingBalancePaise,
          closingBalancePaise: proposal.closingBalancePaise,
          rows: proposal.rows,
          payeeOverrides,
        }),
      });

      const data = (await res.json()) as ApproveIngestResponse & { error?: string };
      if (!res.ok || !data.ok) {
        setStage("preview");
        setErrorMsg(data.error ?? "Failed to approve statement import.");
        return;
      }

      onApproved(data, proposal);
      resetModal();
      onClose();
    } catch {
      setStage("preview");
      setErrorMsg("Network error while importing transactions.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#111827]/35 backdrop-blur-[2px]"
        onClick={handleClose}
      />

      {/* Modal Panel */}
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-[0_24px_60px_rgba(16,24,40,0.18)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E4E7EC] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
              <FileSpreadsheet className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </div>
            <div>
              <h2
                id="upload-modal-title"
                className="text-base font-semibold tracking-tight text-[#111827]"
              >
                {m.title}
              </h2>
              <p className="text-xs text-[#667085]">{m.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {errorMsg && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-3.5 py-3 text-xs text-[#B91C1C]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {stage === "idle" && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                  isDragging
                    ? "border-[#4F46E5] bg-[#EEF2FF]/60"
                    : "border-[#D0D5DD] bg-[#FAFAFB] hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF]/25"
                }`}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E4E7EC] bg-white text-[#4F46E5] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <Upload className="h-5 w-5" strokeWidth={2} />
                </div>
                <p className="mt-3.5 text-sm font-semibold text-[#111827]">
                  {m.dropTitle}
                </p>
                <p className="mt-1 text-xs text-[#667085]">{m.dropHint}</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.pdf,text/csv,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                <button
                  type="button"
                  onClick={() => void handleLoadSample()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#4F46E5]/25 bg-[#EEF2FF] px-4 py-2.5 text-xs font-semibold text-[#4F46E5] transition hover:bg-[#E0E7FF] sm:w-auto"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {m.loadSample}
                </button>

                <p className="text-[11px] text-[#667085]">{m.encryptedNote}</p>
              </div>
            </div>
          )}

          {stage === "processing" && (
            <div className="flex flex-col items-center py-8">
              <Loader2 className="h-7 w-7 animate-spin text-[#4F46E5]" />
              <div className="mt-6 w-full max-w-sm space-y-2.5">
                {([
                  { step: 1 as const, label: m.stepReading },
                  { step: 2 as const, label: m.stepMath },
                  { step: 3 as const, label: m.stepPrism },
                ]).map(({ step, label }) => {
                  const done = activeStep > step;
                  const current = activeStep === step;
                  return (
                    <div
                      key={step}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                        current
                          ? "border-[#4F46E5]/30 bg-[#EEF2FF]/70 text-[#4F46E5]"
                          : done
                            ? "border-[#059669]/20 bg-[#ECFDF5]/60 text-[#059669]"
                            : "border-[#E4E7EC] bg-[#FAFAFB] text-[#98A2B3]"
                      }`}
                    >
                      <span>{label}</span>
                      {done ? (
                        <Check className="h-4 w-4" />
                      ) : current ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(stage === "preview" || stage === "approving") && proposal && (
            <div className="space-y-4">
              {/* Reconciliation Banner */}
              <div
                className={`rounded-2xl border p-4 ${
                  proposal.reconciliation.matched
                    ? "border-[#059669]/25 bg-[#ECFDF5]/70"
                    : "border-[#FDE68A] bg-[#FFFBEB]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {proposal.reconciliation.matched ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 shrink-0 text-[#D97706]" />
                    )}
                    <span
                      className={`text-sm font-semibold ${
                        proposal.reconciliation.matched
                          ? "text-[#065F46]"
                          : "text-[#92400E]"
                      }`}
                    >
                      {proposal.reconciliation.matched
                        ? `${m.reconciledOk} ✓`
                        : `${formatINR(Math.abs(proposal.reconciliation.diffPaise))} ${m.reconciledDiff}`}
                    </span>
                  </div>

                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#475467] shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
                    {proposal.parserSource}
                  </span>
                </div>

                {/* Opening / In / Out / Closing formula numbers */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-xl bg-white/80 px-3 py-2">
                    <p className="text-[10px] text-[#667085]">{m.openingLabel}</p>
                    <p className="font-semibold text-[#111827] tabular-nums">
                      {formatINR(proposal.openingBalancePaise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/80 px-3 py-2">
                    <p className="text-[10px] text-[#667085]">{m.inLabel}</p>
                    <p className="font-semibold text-[#059669] tabular-nums">
                      +{formatINR(proposal.totalInPaise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/80 px-3 py-2">
                    <p className="text-[10px] text-[#667085]">{m.outLabel}</p>
                    <p className="font-semibold text-[#111827] tabular-nums">
                      −{formatINR(proposal.totalOutPaise)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/80 px-3 py-2">
                    <p className="text-[10px] text-[#667085]">{m.closingLabel}</p>
                    <p className="font-semibold text-[#111827] tabular-nums">
                      {formatINR(proposal.closingBalancePaise)}
                    </p>
                  </div>
                </div>

                {/* Dedup & Own Transfer Pills */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#E4E7EC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#344054]">
                    <CopyCheck className="h-3.5 w-3.5 text-[#4F46E5]" />
                    {m.duplicatesRemoved(proposal.duplicateCount)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#E4E7EC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#344054]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#667085]" />
                    {m.ownTransfersExcluded(proposal.ownTransferCount)}
                    {proposal.ownTransferExcludedPaise > 0
                      ? ` (${formatINR(proposal.ownTransferExcludedPaise)})`
                      : ""}
                  </span>
                </div>
              </div>

              {/* Unknown Payees Quick-Tagger */}
              {proposal.unknownPayees.length > 0 && (
                <div className="rounded-2xl border border-[#E4E7EC] bg-[#FAFAFB] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#111827]">
                      {m.unknownTitle} ({proposal.unknownPayees.length})
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-semibold text-[#4F46E5]">
                      <Sparkles className="h-3 w-3" />
                      {m.unknownHint}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {proposal.unknownPayees.map((item) => {
                      const chosen =
                        payeeChoices[item.normalizedPayee] ?? item.suggestedWorkspace;
                      return (
                        <div
                          key={item.normalizedPayee}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E7EC] bg-white px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#111827]">
                              {item.sampleDescription}
                            </p>
                            <p className="text-[11px] text-[#667085] tabular-nums">
                              {formatINR(item.totalAmountPaise)} · {item.count} row
                              {item.count === 1 ? "" : "s"}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                setPayeeChoices((prev) => ({
                                  ...prev,
                                  [item.normalizedPayee]: "HOME",
                                }))
                              }
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                                chosen === "HOME"
                                  ? "bg-[#EFF6FF] text-[#2563EB] shadow-[0_1px_2px_rgba(37,99,235,0.1)]"
                                  : "text-[#667085] hover:text-[#111827]"
                              }`}
                            >
                              <User className="h-3 w-3" />
                              {t.personal}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPayeeChoices((prev) => ({
                                  ...prev,
                                  [item.normalizedPayee]: "BUSINESS",
                                }))
                              }
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                                chosen === "BUSINESS"
                                  ? "bg-[#FFF7ED] text-[#C2410C] shadow-[0_1px_2px_rgba(194,65,12,0.1)]"
                                  : "text-[#667085] hover:text-[#111827]"
                              }`}
                            >
                              <Store className="h-3 w-3" />
                              {t.shop}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compact Transactions Preview */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111827]">
                    {m.rowsPreviewTitle(proposal.rows.length)}
                  </span>
                  <button
                    type="button"
                    onClick={resetModal}
                    className="text-[11px] font-medium text-[#4F46E5] hover:underline"
                  >
                    {m.tryAnother}
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto rounded-xl border border-[#E4E7EC]">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b border-[#E4E7EC] bg-[#F9FAFB] text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                      <tr>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Description</th>
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2">Tag</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F4F7] bg-white">
                      {proposal.rows.map((row) => {
                        const effectiveWs =
                          payeeChoices[row.normalizedPayee] ?? row.workspaceType;
                        return (
                          <tr
                            key={row.id}
                            className={row.isOwnTransfer ? "opacity-60" : ""}
                          >
                            <td className="whitespace-nowrap px-3 py-2 text-[#667085]">
                              {row.date}
                            </td>
                            <td className="px-3 py-2 font-medium text-[#111827]">
                              {row.description}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-[#475467]">
                              {row.category}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2">
                              {row.isOwnTransfer ? (
                                <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[10px] font-semibold text-[#475467]">
                                  Excluded
                                </span>
                              ) : (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    effectiveWs === "BUSINESS"
                                      ? "bg-[#FFF7ED] text-[#C2410C]"
                                      : "bg-[#EFF6FF] text-[#2563EB]"
                                  }`}
                                >
                                  {effectiveWs === "BUSINESS" ? t.shop : t.personal}
                                </span>
                              )}
                            </td>
                            <td
                              className={`whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums ${
                                row.direction === "IN"
                                  ? "text-[#059669]"
                                  : "text-[#111827]"
                              }`}
                            >
                              {row.direction === "IN" ? "+" : "−"}
                              {formatINR(row.amountPaise)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E4E7EC] bg-[#FAFAFB] px-6 py-3.5">
          <span className="text-[11px] text-[#667085]">
            {proposal ? proposal.fileName : "CSV / PDF · Zero auto-save"}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={stage === "approving"}
              className="rounded-xl border border-[#D0D5DD] bg-white px-4 py-2 text-xs font-semibold text-[#344054] transition hover:bg-[#F9FAFB] disabled:opacity-50"
            >
              {m.cancel}
            </button>

            {(stage === "preview" || stage === "approving") && (
              <button
                type="button"
                disabled={stage === "approving"}
                onClick={() => void handleApproveImport()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.08)] transition hover:bg-[#1F2937] disabled:opacity-60"
              >
                {stage === "approving" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {m.importing}
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                    {m.approveImport}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
