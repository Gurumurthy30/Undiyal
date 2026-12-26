"use client";

import { LogOut, Moon, RotateCcw, Settings, Sparkles, Store, Sun, User, X } from "lucide-react";
import type { ThemeMode } from "@/lib/chatStore";
import type { LanguageCode, UIStrings } from "@/lib/i18n";
import type { WorkspaceType } from "@/lib/math";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  defaultWorkspace: WorkspaceType;
  onChangeWorkspace: (ws: WorkspaceType) => void;
  upiId: string;
  onChangeUpiId: (upi: string) => void;
  isDemo: boolean;
  onResetDemo: () => void;
  onSwitchToDemo?: () => void;
  onSignOut: () => void;
  t: UIStrings;
}

export function SettingsModal({
  isOpen,
  onClose,
  language,
  onChangeLanguage,
  theme,
  onChangeTheme,
  defaultWorkspace,
  onChangeWorkspace,
  upiId,
  onChangeUpiId,
  isDemo,
  onResetDemo,
  onSwitchToDemo,
  onSignOut,
  t,
}: SettingsModalProps) {
  if (!isOpen) return null;
  const s = t.settings;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#111827]/35 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-[0_24px_60px_rgba(16,24,40,0.18)]">
        <div className="flex items-center justify-between border-b border-[#E4E7EC] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F2F4F7] text-[#111827]">
              <Settings className="h-4 w-4" />
            </div>
            <h2
              id="settings-modal-title"
              className="text-base font-semibold tracking-tight text-[#111827]"
            >
              {s.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={s.close}
            className="cursor-pointer rounded-lg p-1.5 text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-6 py-5">
          {/* Appearance / Theme */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#344054]">
              Appearance
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] p-1">
              <button
                type="button"
                onClick={() => onChangeTheme("light")}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                  theme === "light"
                    ? "bg-white text-[#111827] shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                    : "text-[#667085] hover:text-[#111827]"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light Mode
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme("dark")}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                  theme === "dark"
                    ? "bg-[#111827] text-white"
                    : "text-[#667085] hover:text-[#111827]"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark Mode
              </button>
            </div>
          </div>

          {/* Language */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#344054]">
              {s.languageLabel}
            </label>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] p-1">
              {([
                { code: "EN" as const, label: "English" },
                { code: "TA" as const, label: "தமிழ்" },
                { code: "HI" as const, label: "हिन्दी" },
              ]).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onChangeLanguage(opt.code)}
                  className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
                    language === opt.code
                      ? "bg-[#EEF2FF] text-[#4F46E5] shadow-[0_1px_2px_rgba(79,70,229,0.1)]"
                      : "text-[#667085] hover:text-[#111827]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Default Workspace */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#344054]">
              {s.defaultWorkspaceLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] p-1">
              <button
                type="button"
                onClick={() => onChangeWorkspace("HOME")}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                  defaultWorkspace === "HOME"
                    ? "bg-[#EFF6FF] text-[#2563EB]"
                    : "text-[#667085] hover:text-[#111827]"
                }`}
              >
                <User className="h-3.5 w-3.5" />
                {t.personal}
              </button>
              <button
                type="button"
                onClick={() => onChangeWorkspace("BUSINESS")}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                  defaultWorkspace === "BUSINESS"
                    ? "bg-[#FFF7ED] text-[#C2410C]"
                    : "text-[#667085] hover:text-[#111827]"
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                {t.shop}
              </button>
            </div>
          </div>

          {/* UPI ID */}
          <div>
            <label
              htmlFor="settings-upi-id"
              className="mb-1.5 block text-xs font-semibold text-[#344054]"
            >
              {s.upiLabel}
            </label>
            <input
              id="settings-upi-id"
              type="text"
              value={upiId}
              onChange={(e) => onChangeUpiId(e.target.value)}
              placeholder={t.upiPlaceholder}
              className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
            />
          </div>

          {/* Reset Demo Data OR Switch to Demo */}
          {isDemo ? (
            <div className="rounded-xl border border-[#FEE2E2] bg-[#FEF2F2]/60 p-3.5">
              <p className="text-xs font-semibold text-[#991B1B]">{s.resetTitle}</p>
              <p className="mt-0.5 text-[11px] text-[#7F1D1D]">{s.resetDesc}</p>
              <button
                type="button"
                onClick={onResetDemo}
                className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DC2626]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition hover:bg-[#FEE2E2]/50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {s.resetButton}
              </button>
            </div>
          ) : (
            onSwitchToDemo && (
              <div className="rounded-xl border border-[#E4E7EC] bg-[#FAFAFB] p-3.5">
                <p className="text-xs font-semibold text-[#111827]">Quick Demo Sandbox</p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Preview Ramesh Kirana 30-day sample data without affecting your account.
                </p>
                <button
                  type="button"
                  onClick={onSwitchToDemo}
                  className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#4F46E5]/25 bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#4F46E5] transition hover:bg-[#E0E7FF]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Switch to Demo
                </button>
              </div>
            )
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#E4E7EC] bg-[#FAFAFB] px-6 py-3">
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#667085] transition hover:bg-[#FEF2F2] hover:text-[#DC2626]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1F2937]"
          >
            {s.close}
          </button>
        </div>
      </div>
    </div>
  );
}
