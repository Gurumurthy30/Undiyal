"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  QrCode,
  ShieldCheck,
  X,
} from "lucide-react";
import type { LanguageCode, UIStrings } from "@/lib/i18n";
import { formatINR } from "@/lib/math";
import type { ReminderTone } from "@/lib/udhaar/guardrails";

interface UdhaarReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  payeeName: string;
  amountPaise: number;
  merchantName: string;
  upiId: string;
  onSaveUpiId: (nextUpi: string) => void;
  lastRemindedAt?: string | null;
  onMarkReminded: (iso: string) => void;
  language: LanguageCode;
  t: UIStrings;
}

interface ReminderPayload {
  message: string;
  qrDataUrl: string;
  upiLink: string;
  whatsappUrl: string;
  isQuietHours: boolean;
  inCooldown: boolean;
}

export function UdhaarReminderModal({
  isOpen,
  onClose,
  payeeName,
  amountPaise,
  merchantName,
  upiId,
  onSaveUpiId,
  lastRemindedAt,
  onMarkReminded,
  language,
  t,
}: UdhaarReminderModalProps) {
  const [tone, setTone] = useState<ReminderTone>("GENTLE");
  const [draftUpi, setDraftUpi] = useState(upiId);
  const [message, setMessage] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [isQuietHours, setIsQuietHours] = useState(false);
  const [inCooldown, setInCooldown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const r = t.reminder;

  useEffect(() => {
    setDraftUpi(upiId);
  }, [upiId, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    async function fetchDraft() {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch("/api/udhaar/reminder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            payeeName,
            amountPaise,
            upiId: draftUpi.trim(),
            merchantName,
            tone,
            lang: language.toLowerCase(),
            lastRemindedAt: lastRemindedAt ?? null,
          }),
        });
        const data = (await res.json().catch(() => null)) as
          | (ReminderPayload & { ok?: boolean; error?: string })
          | null;

        if (!active) return;
        if (!res.ok || !data?.ok) {
          setErrorMsg(data?.error ?? "Could not prepare reminder.");
          return;
        }
        setMessage(data.message);
        setQrDataUrl(data.qrDataUrl);
        setIsQuietHours(data.isQuietHours);
        setInCooldown(data.inCooldown);
      } catch {
        if (active) setErrorMsg("Network error while drafting reminder.");
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void fetchDraft();
    return () => {
      active = false;
    };
  }, [isOpen, payeeName, amountPaise, merchantName, tone, language, lastRemindedAt, draftUpi]);

  if (!isOpen) return null;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

  async function handleCopyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg("Copy failed — select text manually.");
    }
  }

  function handleDownloadQr() {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `undiyal-upi-${payeeName.toLowerCase().replace(/\s+/g, "-")}.png`;
    link.click();
  }

  function handleOpenWhatsApp() {
    onMarkReminded(new Date().toISOString());
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#111827]/35 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-[0_24px_60px_rgba(16,24,40,0.18)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E4E7EC] px-6 py-4">
          <div>
            <h2
              id="reminder-modal-title"
              className="text-base font-semibold tracking-tight text-[#111827]"
            >
              {r.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#667085] tabular-nums">
              {payeeName} · <strong className="text-[#111827]">{formatINR(amountPaise)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.uploadModal.cancel}
            className="cursor-pointer rounded-lg p-1.5 text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* Guardrail Badges (Quiet Hours & 72h Cooldown) */}
          {(isQuietHours || inCooldown) && (
            <div className="space-y-2">
              {isQuietHours && (
                <div className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                  <span>{r.quietHoursWarning}</span>
                </div>
              )}
              {inCooldown && (
                <div className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                  <span>{r.cooldownWarning}</span>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <p className="rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
              {errorMsg}
            </p>
          )}

          {/* Tone Toggle */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#344054]">{r.toneLabel}</span>
            <div className="inline-flex rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] p-0.5">
              {(["GENTLE", "FIRM"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTone(option)}
                  className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    tone === option
                      ? "bg-[#111827] text-white"
                      : "text-[#667085] hover:text-[#111827]"
                  }`}
                >
                  {option === "GENTLE" ? r.toneGentle : r.toneFirm}
                </button>
              ))}
            </div>
          </div>

          {/* Editable Polite Message */}
          <div>
            <label
              htmlFor="reminder-message-box"
              className="mb-1.5 block text-xs font-semibold text-[#344054]"
            >
              {r.messageLabel}
            </label>
            <textarea
              id="reminder-message-box"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-[#D0D5DD] bg-[#FAFAFB] px-3.5 py-2.5 text-sm leading-relaxed text-[#111827] focus:border-[#4F46E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
            />
          </div>

          {/* UPI QR Code Section */}
          <div className="rounded-2xl border border-[#E4E7EC] bg-[#FAFAFB] p-4">
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              {isLoading ? (
                <div className="flex h-[132px] w-[132px] shrink-0 items-center justify-center rounded-xl border border-[#E4E7EC] bg-white">
                  <Loader2 className="h-5 w-5 animate-spin text-[#4F46E5]" />
                </div>
              ) : qrDataUrl ? (
                <div className="shrink-0 rounded-xl border border-[#E4E7EC] bg-white p-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt={`UPI QR for ${formatINR(amountPaise)}`}
                    width={116}
                    height={116}
                    className="h-[116px] w-[116px]"
                  />
                </div>
              ) : (
                <div className="flex h-[132px] w-[132px] shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-[#D0D5DD] bg-white p-3 text-center">
                  <QrCode className="h-7 w-7 text-[#98A2B3]" />
                  <p className="mt-1.5 text-[10px] font-medium text-[#667085]">
                    {r.addUpiHint}
                  </p>
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#111827] sm:justify-start">
                  <ShieldCheck className="h-4 w-4 text-[#059669]" />
                  {r.upiSectionTitle}
                </div>
                <input
                  type="text"
                  value={draftUpi}
                  onChange={(e) => {
                    setDraftUpi(e.target.value);
                    onSaveUpiId(e.target.value);
                  }}
                  placeholder={t.upiPlaceholder}
                  className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs text-[#111827] placeholder:text-[#98A2B3] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
                />
                <p className="text-[11px] text-[#667085]">{r.neverAutoSent}</p>
                {qrDataUrl && (
                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#344054] transition hover:bg-[#F9FAFB]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {r.downloadQr}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E4E7EC] bg-[#FAFAFB] px-6 py-3.5">
          <button
            type="button"
            onClick={() => void handleCopyMessage()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D0D5DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#344054] transition hover:bg-[#F9FAFB]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                {t.copied}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                {r.copyMessage}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleOpenWhatsApp}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1F2937]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {r.openWhatsApp}
          </button>
        </div>
      </div>
    </div>
  );
}
