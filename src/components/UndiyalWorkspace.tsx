"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  Bell,
  BookOpen,
  Check,
  FileSpreadsheet,
  Menu,
  MessageSquare,
  Mic,
  PanelRightOpen,
  Paperclip,
  PiggyBank,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Store,
  User,
  Wallet,
  X,
} from "lucide-react";
import { RightSummaryRail } from "@/components/RightSummaryRail";
import { DEMO_WORKSPACES } from "@/lib/demo-data";
import { I18N, type LanguageCode } from "@/lib/i18n";
import {
  calculateGoalCompletion,
  calculateSafeToSave,
  calculateSavingsRate,
  detectSpendingLeaks,
  formatINR,
  type WorkspaceType,
} from "@/lib/math";

type NavView = "assistant" | "ledger" | "goals" | "udhaar";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  meta?: string;
  proposal?: {
    title: string;
    detail: string;
    amountPaise: number;
    saved: boolean;
  };
}

function getEditorialGreetingKey():
  | "greetingMorning"
  | "greetingAfternoon"
  | "greetingEvening" {
  const hour = new Date().getHours();
  if (hour < 12) return "greetingMorning";
  if (hour < 17) return "greetingAfternoon";
  return "greetingEvening";
}

function formatCategoryLabel(category: string): string {
  return category
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function UndiyalWorkspace() {
  const [workspaceType, setWorkspaceType] = useState<WorkspaceType>("HOME");
  const [language, setLanguage] = useState<LanguageCode>("EN");
  const [activeNav, setActiveNav] = useState<NavView>("assistant");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [composerValue, setComposerValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [greetingKey, setGreetingKey] = useState<
    "greetingMorning" | "greetingAfternoon" | "greetingEvening"
  >("greetingEvening");

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setGreetingKey(getEditorialGreetingKey());
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const t = I18N[language];
  const isPersonal = workspaceType === "HOME";
  const snapshot = DEMO_WORKSPACES[workspaceType];

  const safeToSave = useMemo(
    () =>
      calculateSafeToSave({
        workspaceType: snapshot.type,
        availableCashPaise: snapshot.availableCashPaise,
        committedOutflows14dPaise: snapshot.committedOutflows14dPaise,
        avgDailyEssentialPaise: snapshot.avgDailyEssentialPaise,
        avgDailyRestockPaise: snapshot.avgDailyRestockPaise,
      }),
    [snapshot]
  );

  const goalProgress = useMemo(
    () =>
      calculateGoalCompletion({
        savedPaise: snapshot.goal.savedPaise,
        targetPaise: snapshot.goal.targetPaise,
      }),
    [snapshot.goal]
  );

  const savingsRate = useMemo(
    () =>
      calculateSavingsRate({
        incomePaise: snapshot.monthlyIncomePaise,
        expensePaise: snapshot.monthlyExpensePaise,
      }),
    [snapshot.monthlyExpensePaise, snapshot.monthlyIncomePaise]
  );

  const leaks = useMemo(
    () => detectSpendingLeaks(snapshot.categorySpend),
    [snapshot.categorySpend]
  );
  const topLeak = leaks[0] ?? null;

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  }

  async function handleCopySummary() {
    const summary = [
      `Undiyal (${snapshot.name})`,
      `${t.safeToSaveToday}: ${formatINR(safeToSave.safeToSavePaise)}`,
      `${t.committedOutflows}: ${formatINR(safeToSave.committedOutflowsPaise)}`,
      `${t.operatingBuffer}: ${formatINR(safeToSave.operatingBufferPaise)}`,
      `${t.pendingUdhaar}: ${formatINR(snapshot.pendingUdhaarPaise)} (excluded)`,
    ].join(" | ");

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      showToast(t.copied);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast(summary);
    }
  }

  async function submitPrompt(rawText: string, includeUdhaarProposal = false) {
    const prompt = rawText.trim();
    if (!prompt || isSending) return;

    setActiveNav("assistant");
    setMobileNavOpen(false);
    setComposerValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: prompt,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsSending(true);

    try {
      const res = await fetch("/api/sarvam/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, language }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        model?: string;
        reply?: string;
        message?: string;
      };

      const deterministicFooter = `Verified snapshot (${snapshot.name}): Safe to Save ${formatINR(
        safeToSave.safeToSavePaise
      )} · Cash ${formatINR(safeToSave.availableCashPaise)} − Outflows ${formatINR(
        safeToSave.committedOutflowsPaise
      )} − Buffer ${formatINR(safeToSave.operatingBufferPaise)}.`;

      if (data.ok && data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: data.reply ?? "",
            meta: `${data.model ?? "sarvam-105b-conversations"} · ${t.verified}`,
            proposal: includeUdhaarProposal && snapshot.overdueUdhaar
              ? {
                  title: `Stage reminder for ${snapshot.overdueUdhaar.payeeName}`,
                  detail: `Queue an udhaar follow-up proposal (${formatINR(
                    snapshot.overdueUdhaar.amountPaise
                  )}). Nothing is sent or saved until you approve.`,
                  amountPaise: snapshot.overdueUdhaar.amountPaise,
                  saved: false,
                }
              : undefined,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content:
              data.configured === false
                ? `${t.noKeyTitle}. ${t.noKeyBody}\n\n${deterministicFooter}`
                : `${data.message ?? "Sarvam AI is temporarily unavailable."}\n\n${deterministicFooter}`,
            meta: data.configured === false ? "Deterministic Preview" : "Fallback Summary",
            proposal: includeUdhaarProposal && snapshot.overdueUdhaar
              ? {
                  title: `Draft reminder: ${snapshot.overdueUdhaar.payeeName}`,
                  detail: `Staged locally for ${formatINR(
                    snapshot.overdueUdhaar.amountPaise
                  )} (${snapshot.overdueUdhaar.daysOverdue}d overdue). Approve to record reminder.`,
                  amountPaise: snapshot.overdueUdhaar.amountPaise,
                  saved: false,
                }
              : undefined,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: `Could not reach /api/sarvam/chat. Your verified local math remains active: Safe to Save ${formatINR(
            safeToSave.safeToSavePaise
          )}.`,
          meta: "Offline Math",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  function handleApproveProposal(msgId: string) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.proposal
          ? { ...m, proposal: { ...m.proposal, saved: true } }
          : m
      )
    );
    showToast("Proposal approved & saved to queue (demo mode)");
  }

  function handleNewChat() {
    setMessages([]);
    setActiveNav("assistant");
    setComposerValue("");
    setMobileNavOpen(false);
  }

  function handleTextareaInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setComposerValue(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitPrompt(composerValue);
    }
  }

  // Workspace semantic accent tokens (Royal Blue Personal / Burnt Terracotta Shop)
  const wsPillActive = isPersonal
    ? "bg-[#EFF6FF] text-[#2563EB] border-[#2563EB]/25"
    : "bg-[#FFF7ED] text-[#C2410C] border-[#C2410C]/25";
  const wsBadgeSoft = isPersonal
    ? "bg-[#EFF6FF] text-[#2563EB]"
    : "bg-[#FFF7ED] text-[#C2410C]";

  const navItems: Array<{ id: NavView; label: string; icon: typeof MessageSquare }> = [
    { id: "assistant", label: t.navAssistant, icon: MessageSquare },
    { id: "ledger", label: t.navLedger, icon: ReceiptText },
    { id: "goals", label: t.navGoals, icon: Wallet },
    { id: "udhaar", label: t.navUdhaar, icon: BookOpen },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col px-2 py-2.5">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-2 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#111827] text-white shadow-[0_1px_2px_rgba(16,24,40,0.12)]">
            <PiggyBank className="h-4 w-4" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <div className="text-[14px] font-bold tracking-tight text-[#111827]">
              {t.appName}
            </div>
            <div className="text-[10px] font-medium text-[#667085]">
              {t.tamilMark}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="rounded-lg p-1 text-[#667085] hover:bg-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Action: + New Chat (Obsidian Ink) */}
      <button
        type="button"
        onClick={handleNewChat}
        className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#111827] px-3 py-2.5 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.08)] transition hover:bg-[#1F2937]"
      >
        <Plus className="h-4 w-4" strokeWidth={2.4} />
        {t.newChat}
      </button>

      {/* Workspace Segmented Toggle */}
      <div
        className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-[#E4E7EC] bg-white/80 p-1"
        role="group"
        aria-label="Workspace switcher"
      >
        <button
          type="button"
          onClick={() => setWorkspaceType("HOME")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            isPersonal
              ? "bg-[#EFF6FF] text-[#2563EB] shadow-[0_1px_2px_rgba(37,99,235,0.08)]"
              : "text-[#667085] hover:text-[#111827]"
          }`}
        >
          <User className="h-3.5 w-3.5" strokeWidth={2.2} />
          {t.personal}
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceType("BUSINESS")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            !isPersonal
              ? "bg-[#FFF7ED] text-[#C2410C] shadow-[0_1px_2px_rgba(194,65,12,0.08)]"
              : "text-[#667085] hover:text-[#111827]"
          }`}
        >
          <Store className="h-3.5 w-3.5" strokeWidth={2.2} />
          {t.shop}
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="space-y-1" aria-label="Workspace navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveNav(item.id);
                setMobileNavOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition ${
                active
                  ? "border border-[#E4E7EC] bg-white font-medium text-[#111827] shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                  : "border border-transparent text-[#475467] hover:bg-white/70 hover:text-[#111827]"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? "text-[#4F46E5]" : "text-[#667085]"}`}
                strokeWidth={active ? 2.2 : 1.9}
              />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Recent Threads */}
      <div className="mt-6 flex-1 overflow-y-auto px-1">
        <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-[#98A2B3]">
          {t.recentSection}
        </p>
        <div className="space-y-1">
          {snapshot.recentThreads.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={() => void submitPrompt(thread.prompt)}
              className="w-full rounded-xl px-2.5 py-2 text-left transition hover:bg-white/80"
            >
              <p className="truncate text-[12px] font-medium text-[#344054]">
                {thread.title}
              </p>
              <p className="text-[10px] text-[#98A2B3]">{thread.timeAgo}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Language & Profile Footer */}
      <div className="mt-3 space-y-2.5 border-t border-[#E4E7EC] pt-3">
        <div
          className="grid grid-cols-3 gap-1 rounded-xl border border-[#E4E7EC] bg-white p-1"
          role="group"
          aria-label="Language switcher"
        >
          {(["EN", "TA", "HI"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLanguage(code)}
              className={`rounded-lg py-1 text-[11px] font-semibold transition ${
                language === code
                  ? "bg-[#EEF2FF] text-[#4F46E5]"
                  : "text-[#667085] hover:text-[#111827]"
              }`}
            >
              {code}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 px-2 py-1">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${wsBadgeSoft}`}
          >
            RK
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-semibold text-[#111827]">
              Ramesh Kirana
            </p>
            <p className="truncate text-[10px] text-[#667085]">
              Demo dataset · Integer paise
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen gap-2.5 overflow-hidden bg-[#F4F5F7] p-2.5">
      {/* Left Sidebar — Desktop */}
      <aside className="hidden w-[250px] shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Left Sidebar — Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#111827]/30 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-[264px] bg-[#F4F5F7] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Center AI Workspace — Floating White Canvas */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.05)]">
        {/* Subtle Top Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E4E7EC] px-5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E7EC] text-[#475467] hover:bg-[#F9FAFB] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${wsPillActive}`}
            >
              {isPersonal ? (
                <User className="h-3 w-3" strokeWidth={2.4} />
              ) : (
                <Store className="h-3 w-3" strokeWidth={2.4} />
              )}
              {snapshot.name}
            </span>

            <span className="hidden items-center gap-1 text-[11px] font-medium text-[#667085] sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
              {t.verified}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {toast && (
              <span className="hidden rounded-full border border-[#E4E7EC] bg-[#F9FAFB] px-3 py-1 text-[11px] font-medium text-[#111827] md:inline-block">
                {toast}
              </span>
            )}
            <button
              type="button"
              onClick={() => setMobileRailOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#344054] transition hover:bg-[#F9FAFB] xl:hidden"
            >
              <PanelRightOpen className="h-3.5 w-3.5" />
              {t.insightsToggle}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <div className="flex-1 overflow-y-auto px-5 py-6">
          {activeNav === "ledger" ? (
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                    {t.navLedger}
                  </h2>
                  <p className="text-xs text-[#667085]">
                    {snapshot.name} · Integer-paise entries (`OWN_TRANSFER` excluded from totals)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav("assistant")}
                  className="rounded-lg border border-[#E4E7EC] px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB]"
                >
                  Back to {t.navAssistant}
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E4E7EC]">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Payee</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7] bg-white">
                    {snapshot.recentLedger.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#FAFAFB]">
                        <td className="px-4 py-3 text-xs text-[#667085]">
                          {tx.dateLabel}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#111827]">
                          {tx.payee}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#475467]">
                          {formatCategoryLabel(tx.category)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              tx.type === "OWN_TRANSFER"
                                ? "bg-[#F2F4F7] text-[#475467]"
                                : tx.type === "INCOME"
                                  ? "bg-[#ECFDF5] text-[#059669]"
                                  : tx.type === "UDHAAR_GIVEN"
                                    ? "bg-[#FEF2F2] text-[#DC2626]"
                                    : "bg-[#EEF2FF] text-[#4F46E5]"
                            }`}
                          >
                            {tx.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#111827] tabular-nums">
                          {formatINR(tx.amountPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeNav === "goals" ? (
            <div className="mx-auto max-w-2xl space-y-4">
              <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                {t.navGoals}
              </h2>
              <div className="rounded-2xl border border-[#E4E7EC] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                  Upcoming 14-day {t.committedOutflows}
                </p>
                <div className="mt-3 divide-y divide-[#F2F4F7]">
                  {snapshot.outflows.map((item) => (
                    <div
                      key={item.title}
                      className="flex items-center justify-between py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#111827]">{item.title}</p>
                        <p className="text-xs text-[#667085]">
                          Due in {item.dueInDays} days
                        </p>
                      </div>
                      <span className="font-semibold text-[#111827] tabular-nums">
                        {formatINR(item.amountPaise)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : activeNav === "udhaar" ? (
            <div className="mx-auto max-w-2xl space-y-4">
              <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                {t.navUdhaar}
              </h2>
              {snapshot.overdueUdhaar && (
                <div className="rounded-2xl border border-[#E4E7EC] p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="inline-flex rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                        {t.overdueDays(snapshot.overdueUdhaar.daysOverdue)}
                      </span>
                      <h3 className="mt-2 text-lg font-semibold text-[#111827]">
                        {snapshot.overdueUdhaar.payeeName}
                      </h3>
                      <p className="mt-1 text-sm text-[#475467]">
                        {snapshot.overdueUdhaar.note}. Strictly excluded from{" "}
                        {t.availableCash}.
                      </p>
                    </div>
                    <span className="text-2xl font-bold text-[#111827] tabular-nums">
                      {formatINR(snapshot.overdueUdhaar.amountPaise)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void submitPrompt(t.starters.udhaarPrompt, true)}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1F2937]"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Draft polite reminder with Sarvam AI
                  </button>
                </div>
              )}
            </div>
          ) : messages.length === 0 ? (
            /* Welcome / Empty State — Editorial Newsreader + 3-Stat Pulse + 2×2 Cards */
            <div className="mx-auto flex max-w-2xl flex-col justify-center py-4 sm:py-8">
              <div className="text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4F46E5]/20 bg-[#EEF2FF] px-3 py-1 text-[11px] font-semibold text-[#4F46E5]">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
                  {t.aiPill}
                </span>

                <h1 className="mt-4 font-serif text-3xl font-normal tracking-tight text-[#111827] sm:text-[34px]">
                  {t[greetingKey]}
                </h1>
              </div>

              {/* Compact 3-Stat Financial Pulse Row */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] px-3 py-1.5 text-xs text-[#475467] tabular-nums">
                  {t.pulseSafeToSave}:{" "}
                  <strong className="font-bold text-[#111827]">
                    {formatINR(safeToSave.safeToSavePaise)}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2]/70 px-3 py-1.5 text-xs text-[#7F1D1D] tabular-nums">
                  {t.pulsePendingUdhaar}:{" "}
                  <strong className="font-bold text-[#DC2626]">
                    {formatINR(snapshot.pendingUdhaarPaise)}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] px-3 py-1.5 text-xs text-[#475467] tabular-nums">
                  {t.pulseSavingsRate}:{" "}
                  <strong className="font-bold text-[#059669]">
                    {savingsRate.savingsRatePercent}%
                  </strong>
                </span>
              </div>

              {/* 2×2 Grid of Starter Action Cards */}
              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void submitPrompt(t.starters.safePrompt)}
                  className="group rounded-2xl border border-[#E4E7EC] bg-white p-4 text-left transition hover:border-[#4F46E5]/40 hover:shadow-[0_4px_14px_rgba(16,24,40,0.06)]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
                    <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={2.1} />
                  </div>
                  <h3 className="mt-3 text-[13.5px] font-semibold text-[#111827] group-hover:text-[#4F46E5]">
                    {t.starters.safeTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                    {t.starters.safeDesc}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => void submitPrompt(t.starters.leakPrompt)}
                  className="group rounded-2xl border border-[#E4E7EC] bg-white p-4 text-left transition hover:border-[#4F46E5]/40 hover:shadow-[0_4px_14px_rgba(16,24,40,0.06)]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
                    <AlertCircle className="h-[18px] w-[18px]" strokeWidth={2.1} />
                  </div>
                  <h3 className="mt-3 text-[13.5px] font-semibold text-[#111827] group-hover:text-[#4F46E5]">
                    {t.starters.leakTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                    {t.starters.leakDesc}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => void submitPrompt(t.starters.udhaarPrompt, true)}
                  className="group rounded-2xl border border-[#E4E7EC] bg-white p-4 text-left transition hover:border-[#4F46E5]/40 hover:shadow-[0_4px_14px_rgba(16,24,40,0.06)]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                    <Bell className="h-[18px] w-[18px]" strokeWidth={2.1} />
                  </div>
                  <h3 className="mt-3 text-[13.5px] font-semibold text-[#111827] group-hover:text-[#4F46E5]">
                    {t.starters.udhaarTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                    {t.starters.udhaarDesc}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => void submitPrompt(t.starters.uploadPrompt)}
                  className="group rounded-2xl border border-[#E4E7EC] bg-white p-4 text-left transition hover:border-[#4F46E5]/40 hover:shadow-[0_4px_14px_rgba(16,24,40,0.06)]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <FileSpreadsheet
                      className="h-[18px] w-[18px]"
                      strokeWidth={2.1}
                    />
                  </div>
                  <h3 className="mt-3 text-[13.5px] font-semibold text-[#111827] group-hover:text-[#4F46E5]">
                    {t.starters.uploadTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                    {t.starters.uploadDesc}
                  </p>
                </button>
              </div>
            </div>
          ) : (
            /* Active Chat Conversation */
            <div className="mx-auto max-w-2xl space-y-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "user" ? (
                    <div className="max-w-[82%] rounded-2xl rounded-br-md bg-[#111827] px-4 py-2.5 text-sm leading-relaxed text-white">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="max-w-[92%] space-y-2.5 rounded-2xl rounded-bl-md border border-[#E4E7EC] bg-[#FAFAFB] px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#EEF2FF] text-[#4F46E5]">
                          <Sparkles className="h-3 w-3" />
                        </span>
                        <span className="text-[11px] font-semibold text-[#4F46E5]">
                          {msg.meta ?? t.aiPill}
                        </span>
                      </div>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-[#1F2937]">
                        {msg.content}
                      </p>

                      {msg.proposal && (
                        <div className="rounded-xl border border-[#E4E7EC] bg-white p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-[#111827]">
                                {msg.proposal.title}
                              </p>
                              <p className="mt-0.5 text-xs text-[#667085]">
                                {msg.proposal.detail}
                              </p>
                            </div>
                            <span className="text-xs font-bold text-[#111827] tabular-nums">
                              {formatINR(msg.proposal.amountPaise)}
                            </span>
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={msg.proposal.saved}
                              onClick={() => handleApproveProposal(msg.id)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                msg.proposal.saved
                                  ? "bg-[#ECFDF5] text-[#059669]"
                                  : "bg-[#111827] text-white hover:bg-[#1F2937]"
                              }`}
                            >
                              {msg.proposal.saved ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  Saved to queue
                                </>
                              ) : (
                                <>
                                  <ArrowUpRight className="h-3.5 w-3.5" />
                                  {t.approveAndSave}
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {isSending && (
                <div className="flex items-center gap-2 text-xs font-medium text-[#4F46E5]">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  {t.thinking}
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>
          )}
        </div>

        {/* Floating Bottom Composer */}
        <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-5 pt-2 sm:px-6">
          <div className="rounded-3xl border border-[#D0D5DD] bg-white px-3.5 py-2.5 shadow-[0_4px_20px_rgba(16,24,40,0.06)] transition focus-within:border-[#4F46E5] focus-within:ring-4 focus-within:ring-[#4F46E5]/10">
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() =>
                  showToast("CSV / PDF statement upload with dedup lands next.")
                }
                title={t.uploadTitle}
                aria-label={t.uploadTitle}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#111827]"
              >
                <Paperclip className="h-[18px] w-[18px]" strokeWidth={2} />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={composerValue}
                onChange={handleTextareaInput}
                onKeyDown={handleKeyDown}
                placeholder={t.composerPlaceholder}
                className="max-h-[140px] min-h-[36px] flex-1 resize-none bg-transparent py-1.5 text-[15px] leading-snug text-[#111827] placeholder:text-[#98A2B3] focus:outline-none"
              />

              <button
                type="button"
                onClick={() =>
                  void submitPrompt(
                    composerValue.trim() || t.starters.safePrompt
                  )
                }
                title={t.voiceTitle}
                aria-label={t.voiceTitle}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#667085] transition hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
              >
                <Mic className="h-[18px] w-[18px]" strokeWidth={2} />
              </button>

              <button
                type="button"
                disabled={isSending || composerValue.trim().length === 0}
                onClick={() => void submitPrompt(composerValue)}
                title={t.sendTitle}
                aria-label={t.sendTitle}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111827] text-white transition hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:bg-[#E4E7EC] disabled:text-[#98A2B3]"
              >
                <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />
              </button>
            </div>
          </div>

          <p className="mt-2.5 text-center text-[11px] text-[#667085]">
            {t.composerCaption}
          </p>
        </div>
      </main>

      {/* Right Summary Rail — Floating Bento Cards (xl+) */}
      <aside className="hidden w-[330px] shrink-0 overflow-y-auto xl:flex xl:flex-col">
        <RightSummaryRail
          snapshot={snapshot}
          safeToSave={safeToSave}
          goalProgress={goalProgress}
          savingsRate={savingsRate}
          topLeak={topLeak}
          t={t}
          copied={copied}
          onCopySummary={() => void handleCopySummary()}
          onReadAloud={() => showToast(t.readAloudNote)}
          onInspectLeak={() => void submitPrompt(t.starters.leakPrompt)}
          onRemindUdhaar={() => void submitPrompt(t.starters.udhaarPrompt, true)}
        />
      </aside>

      {/* Right Summary Rail — Slide-over Drawer for < xl viewports */}
      {mobileRailOpen && (
        <div className="fixed inset-0 z-40 flex justify-end xl:hidden">
          <div
            className="fixed inset-0 bg-[#111827]/30 backdrop-blur-[1px]"
            onClick={() => setMobileRailOpen(false)}
          />
          <aside className="relative z-50 flex h-full w-[340px] max-w-[92vw] flex-col overflow-y-auto bg-[#F4F5F7] p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                {t.insightsToggle}
              </span>
              <button
                type="button"
                onClick={() => setMobileRailOpen(false)}
                className="rounded-lg p-1 text-[#667085] hover:bg-white"
                aria-label="Close summary drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <RightSummaryRail
              snapshot={snapshot}
              safeToSave={safeToSave}
              goalProgress={goalProgress}
              savingsRate={savingsRate}
              topLeak={topLeak}
              t={t}
              copied={copied}
              onCopySummary={() => void handleCopySummary()}
              onReadAloud={() => showToast(t.readAloudNote)}
              onInspectLeak={() => {
                setMobileRailOpen(false);
                void submitPrompt(t.starters.leakPrompt);
              }}
              onRemindUdhaar={() => {
                setMobileRailOpen(false);
                void submitPrompt(t.starters.udhaarPrompt, true);
              }}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
