"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  Copy,
  FileSpreadsheet,
  Menu,
  MessageSquare,
  Mic,
  PanelRightOpen,
  Paperclip,
  PiggyBank,
  Plus,
  ReceiptText,
  RotateCcw,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Store,
  Trash2,
  User,
  Volume2,
  Wallet,
  X,
} from "lucide-react";
import { AnalyticsPlots } from "@/components/AnalyticsPlots";
import {
  ApprovalCard,
  type ProposalApproveResult,
} from "@/components/ApprovalCard";
import { ChatMarkdown } from "@/components/ChatMarkdown";
import { DebtsView } from "@/components/DebtsView";
import { RightSummaryRail } from "@/components/RightSummaryRail";
import { SafePathsView } from "@/components/SafePathsView";
import { SettingsModal } from "@/components/SettingsModal";
import { StatementUploadModal } from "@/components/StatementUploadModal";
import { UdhaarReminderModal } from "@/components/UdhaarReminderModal";
import {
  getInitials,
  getWorkCategoryLabel,
  type UserAccount,
} from "@/lib/authStore";
import {
  loadAccountDebts,
  saveAccountDebts,
} from "@/lib/debtStore";
import {
  playAudioChunks,
  type AudioPlaybackProgress,
  type ChunkPlayerController,
} from "@/lib/audioPlayer";
import {
  CHAT_STORAGE_KEY,
  autoTitleFromMessage,
  createEmptySession,
  createInitialDemoSessions,
  formatRelativeTime,
  loadChatSessions,
  loadUserPreferences,
  saveChatSessions,
  saveUserPreferences,
  type ChatMessage,
  type ChatSession,
  type ThemeMode,
} from "@/lib/chatStore";
import {
  clearLiveLedgerOverrides,
  loadLiveLedgerOverrides,
  saveLiveLedgerOverrides,
  type LiveOverridesMap,
} from "@/lib/ledgerStore";
import type {
  LedgerStateInput,
  TransactionProposal,
} from "@/lib/proposals/store";
import {
  DEMO_DEBTS,
  DEMO_WORKSPACES,
  type DemoDailyCashflow,
  type DemoLedgerEntry,
  type DemoUdhaar,
  type DemoWorkspaceSnapshot,
} from "@/lib/demo-data";
import { parseRupeesToPaise } from "@/lib/ingest/csv";
import { I18N, type LanguageCode } from "@/lib/i18n";
import type {
  ApproveIngestResponse,
  StatementProposal,
} from "@/lib/ingest/types";
import {
  calculateGoalCompletion,
  calculateSafeToSave,
  calculateSavingsRate,
  detectSpendingLeaks,
  formatINR,
  type DebtRecord,
  type SafeToSaveResult,
  type SavingsRateResult,
  type SpendingLeak,
  type WorkspaceType,
} from "@/lib/math";

type NavView =
  | "assistant"
  | "ledger"
  | "goals"
  | "debts"
  | "udhaar"
  | "analytics"
  | "safepaths";

function buildCleanSnapshot(account: UserAccount, wsType: WorkspaceType): DemoWorkspaceSnapshot {
  const wsMeta = account.workspaces.find((w) => w.type === wsType);
  return {
    type: wsType,
    label: wsType === "BUSINESS" ? "Shop" : "Personal",
    name: wsMeta?.name ?? (wsType === "BUSINESS" ? "My Business" : `${account.name.split(" ")[0]}'s Personal`),
    availableCashPaise: 0,
    pendingUdhaarPaise: 0,
    committedOutflows14dPaise: 0,
    avgDailyEssentialPaise: 0,
    avgDailyRestockPaise: 0,
    monthlyIncomePaise: 0,
    monthlyExpensePaise: 0,
    outflows: [],
    goal: {
      id: `goal-${wsType.toLowerCase()}`,
      title: wsType === "BUSINESS" ? "Restock Reserve" : "Emergency Fund",
      savedPaise: 0,
      targetPaise: 5000000,
      targetDateLabel: "Target",
    },
    overdueUdhaar: null,
    categorySpend: [],
    dailyCashflow7d: [
      { day: "Mon", inflowPaise: 0, outflowPaise: 0 },
      { day: "Tue", inflowPaise: 0, outflowPaise: 0 },
      { day: "Wed", inflowPaise: 0, outflowPaise: 0 },
      { day: "Thu", inflowPaise: 0, outflowPaise: 0 },
      { day: "Fri", inflowPaise: 0, outflowPaise: 0 },
      { day: "Sat", inflowPaise: 0, outflowPaise: 0 },
      { day: "Sun", inflowPaise: 0, outflowPaise: 0 },
    ],
    recentLedger: [],
    recentThreads: [],
  };
}

interface UndiyalWorkspaceProps {
  account: UserAccount;
  onSignOut: () => void;
  onSwitchToDemo: () => void;
}

const LEDGER_CATEGORIES = [
  "food_delivery",
  "fuel_transport",
  "groceries",
  "restock",
  "utilities",
  "tea_snacks",
  "udhaar",
  "sales",
  "salary_draw",
  "transfer",
  "other",
];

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

export function UndiyalWorkspace({
  account,
  onSignOut,
  onSwitchToDemo,
}: UndiyalWorkspaceProps) {
  const chatStorageKey = account.isDemo
    ? CHAT_STORAGE_KEY
    : `${CHAT_STORAGE_KEY}:${account.id}`;
  const ledgerStorageKey = account.isDemo
    ? "undiyal_ledger_v1"
    : `undiyal_ledger_v1:${account.id}`;

  const hasBusinessWorkspace = account.workspaces.some((w) => w.type === "BUSINESS");
  const primaryMerchantName =
    account.businessName ||
    account.businesses?.[0] ||
    (account.isDemo ? "Ramesh Kirana" : account.name);
  const firstName = account.name.trim().split(/\s+/)[0] || "there";

  const [workspaceType, setWorkspaceType] = useState<WorkspaceType>("HOME");
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>("HOME");
  const [language, setLanguage] = useState<LanguageCode>(account.language);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [upiId, setUpiId] = useState("");
  const [activeNav, setActiveNav] = useState<NavView>("assistant");
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>("");
  const [isHydrated, setIsHydrated] = useState(false);
  const [debts, setDebts] = useState<DebtRecord[]>([]);
  const [composerValue, setComposerValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [selectedUdhaar, setSelectedUdhaar] = useState<DemoUdhaar | null>(null);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalTitleDraft, setGoalTitleDraft] = useState("");
  const [goalTargetDraft, setGoalTargetDraft] = useState("");
  const [lastRemindedAt, setLastRemindedAt] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState<AudioPlaybackProgress | null>(null);
  const [liveOverrides, setLiveOverrides] = useState<LiveOverridesMap>({});
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micHint, setMicHint] = useState<string | null>(null);
  const [greetingKey, setGreetingKey] = useState<
    "greetingMorning" | "greetingAfternoon" | "greetingEvening"
  >("greetingEvening");

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingCancelRef = useRef(false);
  const recordingStartMsRef = useRef(0);
  const activePlayerRef = useRef<ChunkPlayerController | null>(null);

  useEffect(() => {
    setGreetingKey(getEditorialGreetingKey());
    const prefs = loadUserPreferences();
    setLanguage(account.isDemo ? prefs.preferredLang : account.language);
    setTheme(prefs.theme);
    document.documentElement.classList.toggle("dark", prefs.theme === "dark");
    const initWsType: WorkspaceType =
      hasBusinessWorkspace && prefs.activeWorkspace === "BUSINESS"
        ? "BUSINESS"
        : "HOME";
    setWorkspaceType(initWsType);
    setActiveWorkspaceId(initWsType);
    setUpiId(prefs.upiId);

    const loaded = loadChatSessions({
      storageKey: chatStorageKey,
      seedIfEmpty: account.isDemo,
    });
    const initial =
      loaded.length > 0
        ? loaded
        : account.isDemo
          ? createInitialDemoSessions()
          : [createEmptySession("HOME")];
    setSessions(initial);
    setActiveChatId(initial[0].id);

    const storedOverrides = loadLiveLedgerOverrides(ledgerStorageKey);
    if (Object.keys(storedOverrides).length > 0) {
      setLiveOverrides(storedOverrides);
    }

    const loadedDebts = loadAccountDebts(account.id);
    setDebts(
      loadedDebts.length === 0 && account.isDemo ? DEMO_DEBTS : loadedDebts
    );
    setIsHydrated(true);

    return () => {
      if (recordingTimerRef.current) window.clearInterval(recordingTimerRef.current);
      mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      activePlayerRef.current?.stop();
      activePlayerRef.current = null;
    };
  }, [account.id, account.isDemo, account.language, chatStorageKey, hasBusinessWorkspace, ledgerStorageKey]);

  useEffect(() => {
    if (!isHydrated) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [isHydrated, theme]);

  useEffect(() => {
    if (!isHydrated) return;
    saveChatSessions(sessions, chatStorageKey);
  }, [isHydrated, sessions, chatStorageKey]);

  useEffect(() => {
    if (!isHydrated) return;
    saveLiveLedgerOverrides(liveOverrides, ledgerStorageKey);
  }, [isHydrated, liveOverrides, ledgerStorageKey]);

  useEffect(() => {
    if (!isHydrated) return;
    saveAccountDebts(account.id, debts);
  }, [isHydrated, account.id, debts]);

  useEffect(() => {
    if (!isHydrated) return;
    saveUserPreferences({
      preferredLang: language,
      activeWorkspace: workspaceType,
      upiId,
      theme,
    });
  }, [isHydrated, language, workspaceType, upiId, theme]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeChatId) ?? sessions[0] ?? null,
    [sessions, activeChatId]
  );

  const messages = useMemo(
    () => activeSession?.messages ?? [],
    [activeSession]
  );

  function setMessages(
    updater: (prev: ChatMessage[]) => ChatMessage[]
  ) {
    setSessions((prevSessions) => {
      const targetId = activeChatId || prevSessions[0]?.id;
      if (!targetId) {
        const fresh = createEmptySession(workspaceType);
        const nextMsgs = updater([]);
        const firstUser = nextMsgs.find((m) => m.role === "user");
        return [
          {
            ...fresh,
            title: firstUser ? autoTitleFromMessage(firstUser.content) : fresh.title,
            updatedAt: new Date().toISOString(),
            messages: nextMsgs,
          },
        ];
      }

      return prevSessions.map((session) => {
        if (session.id !== targetId) return session;
        const nextMsgs = updater(session.messages);
        const firstUser = nextMsgs.find((m) => m.role === "user");
        const shouldAutoTitle =
          session.title === "New Chat" && Boolean(firstUser?.content);
        return {
          ...session,
          title: shouldAutoTitle
            ? autoTitleFromMessage(firstUser!.content)
            : session.title,
          updatedAt: new Date().toISOString(),
          messages: nextMsgs,
        };
      });
    });
  }

  useEffect(() => {
    if (
      activeNav !== "assistant" ||
      (messages.length === 0 && !isSending && !isTranscribing)
    ) {
      return;
    }
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    }
  }, [activeNav, messages, isSending, isTranscribing]);

  const t = I18N[language];
  const isPersonal = workspaceType === "HOME";
  const baseSnapshot = useMemo(
    () =>
      account.isDemo
        ? DEMO_WORKSPACES[workspaceType]
        : buildCleanSnapshot(account, workspaceType),
    [account, workspaceType]
  );
  const activeOverride = liveOverrides[activeWorkspaceId] ?? liveOverrides[workspaceType];

  const personalizedGreeting = useMemo(() => {
    if (account.isDemo) return t[greetingKey];
    const base = t[greetingKey];
    return base.replace(/Ramesh|ரமேஷ்|रमेश/g, firstName);
  }, [account.isDemo, firstName, greetingKey, t]);

  const analyticsWorkspaces = useMemo(() => {
    return account.workspaces.map((ws) => {
      const base = account.isDemo
        ? DEMO_WORKSPACES[ws.type]
        : buildCleanSnapshot(account, ws.type);
      const ov = liveOverrides[ws.id] ?? (ws.id === "HOME" || ws.id === "BUSINESS" ? liveOverrides[ws.type] : undefined);
      const safe = ov
        ? ov.safeToSave
        : calculateSafeToSave({
            workspaceType: ws.type,
            availableCashPaise: base.availableCashPaise,
            committedOutflows14dPaise: base.committedOutflows14dPaise,
            avgDailyEssentialPaise: base.avgDailyEssentialPaise,
            avgDailyRestockPaise: base.avgDailyRestockPaise,
          });
      return {
        id: ws.id,
        name: ws.name,
        type: ws.type,
        inflowPaise: ov?.monthlyIncomePaise ?? base.monthlyIncomePaise,
        outflowPaise: ov?.monthlyExpensePaise ?? base.monthlyExpensePaise,
        safeToSavePaise: safe.safeToSavePaise,
        pendingUdhaarPaise: ov?.pendingUdhaarPaise ?? base.pendingUdhaarPaise,
        committedOutflowsPaise: base.committedOutflows14dPaise,
        ledger: ov?.ledger ?? base.recentLedger,
      };
    });
  }, [account, liveOverrides]);

  const activeAnalyticsWs =
    analyticsWorkspaces.find((w) => w.type === workspaceType) ??
    analyticsWorkspaces[0];

  const snapshot: DemoWorkspaceSnapshot = useMemo(
    () =>
      activeOverride
        ? {
            ...baseSnapshot,
            availableCashPaise: activeOverride.safeToSave.availableCashPaise,
            pendingUdhaarPaise:
              activeOverride.pendingUdhaarPaise ?? baseSnapshot.pendingUdhaarPaise,
            monthlyIncomePaise:
              activeOverride.monthlyIncomePaise ?? baseSnapshot.monthlyIncomePaise,
            monthlyExpensePaise:
              activeOverride.monthlyExpensePaise ?? baseSnapshot.monthlyExpensePaise,
            categorySpend:
              activeOverride.categorySpend ?? baseSnapshot.categorySpend,
            goal: activeOverride.goal
              ? {
                  ...baseSnapshot.goal,
                  title: activeOverride.goal.title,
                  targetPaise: activeOverride.goal.targetPaise,
                  savedPaise:
                    activeOverride.goal.savedPaise ?? baseSnapshot.goal.savedPaise,
                }
              : baseSnapshot.goal,
            recentLedger: activeOverride.ledger,
            dailyCashflow7d: activeOverride.dailyCashflow7d,
          }
        : baseSnapshot,
    [activeOverride, baseSnapshot]
  );

  const safeToSave = useMemo(
    () =>
      activeOverride
        ? activeOverride.safeToSave
        : calculateSafeToSave({
            workspaceType: baseSnapshot.type,
            availableCashPaise: baseSnapshot.availableCashPaise,
            committedOutflows14dPaise: baseSnapshot.committedOutflows14dPaise,
            avgDailyEssentialPaise: baseSnapshot.avgDailyEssentialPaise,
            avgDailyRestockPaise: baseSnapshot.avgDailyRestockPaise,
          }),
    [activeOverride, baseSnapshot]
  );

  const effectiveGoal = useMemo(
    () =>
      activeOverride?.goal
        ? {
            ...baseSnapshot.goal,
            title: activeOverride.goal.title,
            targetPaise: activeOverride.goal.targetPaise,
            savedPaise:
              activeOverride.goal.savedPaise ?? baseSnapshot.goal.savedPaise,
          }
        : baseSnapshot.goal,
    [activeOverride?.goal, baseSnapshot.goal]
  );

  const goalProgress = useMemo(
    () =>
      calculateGoalCompletion({
        savedPaise: effectiveGoal.savedPaise,
        targetPaise: effectiveGoal.targetPaise,
      }),
    [effectiveGoal]
  );

  const savingsRate = useMemo(
    () =>
      activeOverride
        ? activeOverride.savingsRate
        : calculateSavingsRate({
            incomePaise: baseSnapshot.monthlyIncomePaise,
            expensePaise: baseSnapshot.monthlyExpensePaise,
          }),
    [activeOverride, baseSnapshot.monthlyExpensePaise, baseSnapshot.monthlyIncomePaise]
  );

  const leaks = useMemo(
    () =>
      activeOverride
        ? activeOverride.leaks
        : detectSpendingLeaks(baseSnapshot.categorySpend),
    [activeOverride, baseSnapshot.categorySpend]
  );
  const topLeak = leaks[0] ?? null;

  function handleStatementApproved(
    result: ApproveIngestResponse,
    proposal: StatementProposal
  ) {
    // Build updated 7-day cashflow bars from imported rows (weekday buckets)
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
    const orderedDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const bucket = new Map<string, { inflowPaise: number; outflowPaise: number }>();
    for (const d of orderedDays) {
      bucket.set(d, { inflowPaise: 0, outflowPaise: 0 });
    }
    for (const row of result.rows) {
      if (row.workspaceType !== workspaceType || row.isOwnTransfer) continue;
      const dt = new Date(`${row.date}T12:00:00Z`);
      const label = dayNames[dt.getUTCDay()] ?? "Mon";
      const entry = bucket.get(label)!;
      if (row.direction === "IN") {
        entry.inflowPaise += row.amountPaise;
      } else {
        entry.outflowPaise += row.amountPaise;
      }
    }
    const updatedCashflow: DemoDailyCashflow[] = orderedDays.map((day) => ({
      day,
      inflowPaise: bucket.get(day)!.inflowPaise,
      outflowPaise: bucket.get(day)!.outflowPaise,
    }));

    const hasCashflowBars = updatedCashflow.some(
      (d) => d.inflowPaise > 0 || d.outflowPaise > 0
    );

    const importedLedgerEntries: DemoLedgerEntry[] = result.rows
      .filter((r) => r.workspaceType === workspaceType)
      .map((r) => ({
        id: r.id,
        dateLabel: r.date.slice(5),
        payee: r.description,
        category: r.category,
        type: r.type,
        amountPaise: r.amountPaise,
        mode: "Statement",
      }));

    setLiveOverrides((prev) => ({
      ...prev,
      [workspaceType]: {
        safeToSave: result.safeToSave,
        leaks: result.leaks,
        savingsRate: result.savingsRate,
        ledger: [...importedLedgerEntries, ...baseSnapshot.recentLedger],
        dailyCashflow7d: hasCashflowBars
          ? updatedCashflow
          : baseSnapshot.dailyCashflow7d,
      },
    }));

    const topUpdatedLeak = result.leaks[0];
    const reconLine = proposal.reconciliation.matched
      ? "**Opening + In − Out = Closing** ✓"
      : `**${formatINR(Math.abs(proposal.reconciliation.diffPaise))} difference** — please review rows`;

    const summaryLines = [
      `### Statement Import Complete`,
      `Imported **${result.importedCount}** unique transaction(s) from \`${proposal.fileName}\` (${
        result.savedTo === "supabase" ? "saved to Supabase" : "live session state"
      }).`,
      "",
      `- **Reconciliation:** ${reconLine}`,
      `- **Filtered out:** ${proposal.duplicateCount} duplicate(s), ${result.excludedOwnTransferCount} own-transfer(s)`,
      result.rememberedPayeeCount > 0
        ? `- **Payee memory:** Saved **${result.rememberedPayeeCount}** Personal/Shop tag(s)`
        : null,
      `- **Updated Safe to Save Today:** **${formatINR(result.safeToSave.safeToSavePaise)}**`,
      topUpdatedLeak
        ? `- **Top Leak:** ${formatCategoryLabel(topUpdatedLeak.category)} (**${formatINR(
            topUpdatedLeak.annualizedSavingsIfHalvedPaise
          )}/yr** if halved)`
        : null,
    ].filter((line): line is string => line !== null);

    setActiveNav("assistant");
    setMessages((prev) => [
      ...prev,
      {
        id: `imp-${Date.now()}`,
        role: "assistant",
        meta: `Statement Approved · ${proposal.parserSource}`,
        content: summaryLines.join("\n"),
      },
    ]);
    showToast(`Imported ${result.importedCount} verified rows`);
  }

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
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(summary);
    }
  }

  async function handleCopyMessage(msgId: string, content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMsgId(msgId);
      showToast(t.copied);
      window.setTimeout(
        () => setCopiedMsgId((curr) => (curr === msgId ? null : curr)),
        2000
      );
    } catch {
      showToast("Copy failed — select text manually.");
    }
  }

  function getBaseSnapshotFor(ws: WorkspaceType): DemoWorkspaceSnapshot {
    return account.isDemo
      ? DEMO_WORKSPACES[ws]
      : buildCleanSnapshot(account, ws);
  }

  function buildLedgerStateInput(ws: WorkspaceType = workspaceType): LedgerStateInput {
    const snap = ws === workspaceType ? snapshot : getBaseSnapshotFor(ws);
    return {
      workspace: snap.type,
      workspaceName: snap.name,
      availableCashPaise:
        ws === workspaceType ? safeToSave.availableCashPaise : snap.availableCashPaise,
      pendingUdhaarPaise: snap.pendingUdhaarPaise,
      committedOutflows14dPaise: snap.committedOutflows14dPaise,
      avgDailyEssentialPaise: snap.avgDailyEssentialPaise,
      avgDailyRestockPaise: snap.avgDailyRestockPaise,
      monthlyIncomePaise: snap.monthlyIncomePaise,
      monthlyExpensePaise: snap.monthlyExpensePaise,
      categorySpend: snap.categorySpend,
      overdueUdhaar: snap.overdueUdhaar
        ? {
            payeeName: snap.overdueUdhaar.payeeName,
            amountPaise: snap.overdueUdhaar.amountPaise,
            daysOverdue: snap.overdueUdhaar.daysOverdue,
          }
        : null,
    };
  }

  function handleProposalApproved(result: ProposalApproveResult) {
    const tx = result.committedTransaction;
    const targetWs = tx.workspace;
    const targetBase = getBaseSnapshotFor(targetWs);
    const existingOverride = liveOverrides[targetWs];
    const prevLedger = existingOverride?.ledger ?? targetBase.recentLedger;
    const prevCashflow =
      existingOverride?.dailyCashflow7d ?? targetBase.dailyCashflow7d;

    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
    const todayLabel = dayNames[new Date().getDay()] ?? "Mon";
    const nextCashflow = prevCashflow.map((d) => {
      if (d.day !== todayLabel) return d;
      if (tx.type === "INCOME" || tx.type === "REPAYMENT" || tx.type === "UDHAAR_TAKEN") {
        return { ...d, inflowPaise: d.inflowPaise + tx.amountPaise };
      }
      return { ...d, outflowPaise: d.outflowPaise + tx.amountPaise };
    });

    const newLedgerRow: DemoLedgerEntry = {
      id: tx.id,
      dateLabel: "Today",
      payee: tx.payeeName,
      category: tx.category,
      type: tx.type,
      amountPaise: tx.amountPaise,
      mode: tx.paymentMode,
    };

    setLiveOverrides((prev) => ({
      ...prev,
      [targetWs]: {
        safeToSave: result.safeToSave,
        leaks: result.leaks,
        savingsRate: result.savingsRate,
        pendingUdhaarPaise: result.pendingUdhaarPaise,
        monthlyIncomePaise: result.monthlyIncomePaise,
        monthlyExpensePaise: result.monthlyExpensePaise,
        categorySpend: result.categorySpend,
        ledger: [newLedgerRow, ...prevLedger],
        dailyCashflow7d: nextCashflow,
      },
    }));

    // Persist APPROVED status inside the saved chat session so reload preserves card state
    setSessions((prev) =>
      prev.map((s) => ({
        ...s,
        messages: s.messages.map((m) =>
          m.txProposal?.id === result.proposalId
            ? { ...m, txProposal: { ...m.txProposal, status: "APPROVED" } }
            : m
        ),
      }))
    );

    showToast(
      `Saved ${formatINR(tx.amountPaise)} (${tx.payeeName}) · ${
        result.savedTo === "supabase" ? "Supabase" : "Live state"
      }`
    );
  }

  function handleProposalRejected(proposalId: string) {
    setSessions((prev) =>
      prev.map((s) => ({
        ...s,
        messages: s.messages.map((m) =>
          m.txProposal?.id === proposalId
            ? { ...m, txProposal: { ...m.txProposal, status: "REJECTED" } }
            : m
        ),
      }))
    );
    showToast("Entry cancelled — nothing was saved.");
  }

  async function submitPrompt(
    rawText: string,
    includeUdhaarProposal = false,
    options?: { isRetry?: boolean; failedMsgId?: string }
  ) {
    const prompt = rawText.trim();
    if (!prompt || isSending) return;

    setActiveNav("assistant");
    setMobileNavOpen(false);
    if (!options?.isRetry) {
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
    } else if (options.failedMsgId) {
      setMessages((prev) => prev.filter((m) => m.id !== options.failedMsgId));
    }

    setIsSending(true);

    const history = messages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({
        role: m.role,
        content: m.content.slice(0, 1800),
      }));

    try {
      const res = await fetch("/api/voice/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: prompt,
          lang: language.toLowerCase(),
          activeWorkspace: workspaceType,
          currentLedgerStateJson: buildLedgerStateInput(workspaceType),
          history,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        kind?: "PROPOSAL" | "ANSWER";
        configured?: boolean;
        model?: string;
        proposal?: TransactionProposal;
        replyText?: string;
        message?: string;
        error?: string;
      } | null;

      if (res.ok && data?.ok && data.kind === "PROPOSAL" && data.proposal) {
        setMessages((prev) => [
          ...prev,
          {
            id: `p-${Date.now()}`,
            role: "assistant",
            content:
              data.replyText ??
              "Please review the transaction below and click **Approve & Save**.",
            meta: `${data.model ?? "sarvam-105b-conversations"} · Pending Approval`,
            txProposal: data.proposal,
          },
        ]);
      } else if (res.ok && data?.ok && data.replyText) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: data.replyText ?? "",
            meta: `${data.model ?? "sarvam-105b-conversations"} · ${t.verified}`,
          },
        ]);
      } else if (data?.configured === false) {
        const deterministicSnapshot = [
          `**${t.noKeyTitle}.** ${t.noKeyBody}`,
          "",
          `| Metric | Verified Amount |`,
          `| :--- | ---: |`,
          `| ${t.safeToSaveToday} | **${formatINR(safeToSave.safeToSavePaise)}** |`,
          `| ${t.availableCash} | ${formatINR(safeToSave.availableCashPaise)} |`,
          `| ${t.committedOutflows} | ${formatINR(safeToSave.committedOutflowsPaise)} |`,
          `| ${t.operatingBuffer} | ${formatINR(safeToSave.operatingBufferPaise)} |`,
        ].join("\n");

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: deterministicSnapshot,
            meta: "Deterministic Preview",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            isError: true,
            retryPrompt: prompt,
            retryIncludeUdhaarProposal: includeUdhaarProposal,
            meta: `Request Failed (HTTP ${res.status})`,
            content:
              data?.message ??
              data?.error ??
              "Sarvam AI could not respond right now. Your verified local math remains active.",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          isError: true,
          retryPrompt: prompt,
          retryIncludeUdhaarProposal: includeUdhaarProposal,
          meta: "Network Error",
          content: `Could not reach \`/api/voice/turn\`. Check your connection and retry — your local math (**${formatINR(
            safeToSave.safeToSavePaise
          )}** safe to save) is unaffected.`,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  function cleanupRecordingTracks() {
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    mediaStreamRef.current = null;
    mediaRecorderRef.current = null;
  }

  async function sendVoiceAudio(audioBlob: Blob, durationSeconds: number) {
    setActiveNav("assistant");
    setIsTranscribing(true);
    setIsSending(true);
    setMicHint(null);

    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, "voice.webm");
      formData.append("lang", language.toLowerCase());
      formData.append("activeWorkspace", workspaceType);
      formData.append("durationSeconds", String(Math.round(durationSeconds)));
      formData.append(
        "currentLedgerStateJson",
        JSON.stringify(buildLedgerStateInput(workspaceType))
      );

      const res = await fetch("/api/voice/turn", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        kind?: "PROPOSAL" | "ANSWER";
        configured?: boolean;
        model?: string;
        transcript?: string;
        proposal?: TransactionProposal;
        replyText?: string;
        message?: string;
        error?: string;
      } | null;

      if (data?.transcript) {
        setMessages((prev) => [
          ...prev,
          {
            id: `uv-${Date.now()}`,
            role: "user",
            fromVoice: true,
            content: data.transcript!,
          },
        ]);
      }

      if (res.ok && data?.ok && data.kind === "PROPOSAL" && data.proposal) {
        setMessages((prev) => [
          ...prev,
          {
            id: `pv-${Date.now()}`,
            role: "assistant",
            content:
              data.replyText ??
              "Please review this entry and click **Approve & Save**.",
            meta: `Saaras v4 → ${data.model ?? "sarvam-105b"} · Pending Approval`,
            txProposal: data.proposal,
          },
        ]);
      } else if (res.ok && data?.ok && data.replyText) {
        setMessages((prev) => [
          ...prev,
          {
            id: `av-${Date.now()}`,
            role: "assistant",
            content: data.replyText!,
            meta: `Saaras v4 → ${data.model ?? "sarvam-105b"} · ${t.verified}`,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `errv-${Date.now()}`,
            role: "assistant",
            isError: true,
            meta: data?.configured === false ? "Voice Setup Required" : "Voice Error",
            content:
              data?.message ??
              data?.error ??
              "Could not transcribe this clip. Please try again or type below.",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `errv-${Date.now()}`,
          role: "assistant",
          isError: true,
          meta: "Network Error",
          content: "Could not upload voice clip to `/api/voice/turn`. Please retry or type below.",
        },
      ]);
    } finally {
      setIsTranscribing(false);
      setIsSending(false);
    }
  }

  async function startVoiceRecording() {
    if (isSending || isRecording) return;
    setMicHint(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setMicHint(t.voice.micDeniedHint);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recordingCancelRef.current = false;
      recordingStartMsRef.current = Date.now();
      setRecordingSeconds(0);
      setIsRecording(true);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const elapsedSec = (Date.now() - recordingStartMsRef.current) / 1000;
        const cancelled = recordingCancelRef.current;
        const blobType = recorder.mimeType || "audio/webm";
        const chunks = audioChunksRef.current;
        cleanupRecordingTracks();
        setIsRecording(false);
        setRecordingSeconds(0);

        if (!cancelled && chunks.length > 0) {
          const blob = new Blob(chunks, { type: blobType });
          void sendVoiceAudio(blob, elapsedSec);
        }
      };

      recorder.start();

      // Auto-stop at 29 seconds so we strictly stay under saaras:v4's 30s limit
      recordingTimerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - recordingStartMsRef.current) / 1000);
        setRecordingSeconds(secs);
        if (secs >= 29 && mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
        }
      }, 250);
    } catch {
      cleanupRecordingTracks();
      setIsRecording(false);
      setMicHint(t.voice.micDeniedHint);
    }
  }

  function stopVoiceAndSend() {
    recordingCancelRef.current = false;
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }

  function cancelVoiceRecording() {
    recordingCancelRef.current = true;
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecordingTracks();
      setIsRecording(false);
      setRecordingSeconds(0);
    }
  }

  function stopActiveAudio() {
    if (activePlayerRef.current) {
      activePlayerRef.current.stop();
      activePlayerRef.current = null;
    }
    setLoadingAudioId(null);
    setPlayingAudioId(null);
    setAudioProgress(null);
  }

  async function handleReadAloud(audioId: string, text: string) {
    if (playingAudioId === audioId || loadingAudioId === audioId) {
      stopActiveAudio();
      return;
    }

    stopActiveAudio();
    setLoadingAudioId(audioId);
    setAudioProgress(null);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          lang: language.toLowerCase(),
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        chunks?: string[];
        mimeType?: string;
        message?: string;
      } | null;

      if (!res.ok || !data?.ok || !data.chunks || data.chunks.length === 0) {
        setLoadingAudioId(null);
        showToast(data?.message ?? "Read aloud unavailable right now.");
        return;
      }

      setLoadingAudioId(null);
      setPlayingAudioId(audioId);
      activePlayerRef.current = playAudioChunks({
        chunks: data.chunks,
        mimeType: data.mimeType ?? "audio/wav",
        onProgress: (prog) => setAudioProgress(prog),
        onEnded: () => {
          activePlayerRef.current = null;
          setPlayingAudioId(null);
          setAudioProgress(null);
        },
        onError: (msg) => {
          activePlayerRef.current = null;
          setPlayingAudioId(null);
          setAudioProgress(null);
          showToast(msg);
        },
      });
    } catch {
      setLoadingAudioId(null);
      setPlayingAudioId(null);
      showToast("Network error while loading audio.");
    }
  }

  function handleSaveGoalEdit(e: React.FormEvent) {
    e.preventDefault();
    const targetPaise = parseRupeesToPaise(goalTargetDraft);
    const cleanTitle = goalTitleDraft.trim();
    if (!cleanTitle || targetPaise === null || targetPaise <= 0) {
      showToast("Enter a valid goal name and positive ₹ target.");
      return;
    }
    const existing =
      liveOverrides[activeWorkspaceId] ??
      recomputeWorkspaceFromLedger(
        workspaceType,
        snapshot.recentLedger,
        0,
        0,
        0,
        0
      );
    setLiveOverrides((prev) => ({
      ...prev,
      [activeWorkspaceId]: {
        ...existing,
        goal: {
          title: cleanTitle,
          targetPaise,
          savedPaise: effectiveGoal.savedPaise,
        },
      },
    }));
    setEditingGoal(false);
    showToast(`Goal updated: ${cleanTitle} (${formatINR(targetPaise)})`);
  }

  function handleResetDemoData() {
    stopActiveAudio();
    clearLiveLedgerOverrides(ledgerStorageKey);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(chatStorageKey);
    }
    const freshSessions = createInitialDemoSessions();
    setLiveOverrides({});
    setDebts(DEMO_DEBTS);
    setSessions(freshSessions);
    setActiveChatId(freshSessions[0].id);
    setLastRemindedAt(null);
    setActiveNav("assistant");
    setSettingsModalOpen(false);
    showToast("Demo data reset to clean Ramesh Kirana 30-day seed");
  }

  function recomputeWorkspaceFromLedger(
    ws: WorkspaceType,
    nextLedger: DemoLedgerEntry[],
    cashDeltaPaise: number,
    udhaarDeltaPaise: number,
    incomeDeltaPaise: number,
    expenseDeltaPaise: number
  ) {
    const base = getBaseSnapshotFor(ws);
    const currentOverride = liveOverrides[ws];
    const currentCash =
      currentOverride?.safeToSave.availableCashPaise ?? base.availableCashPaise;
    const currentUdhaar =
      currentOverride?.pendingUdhaarPaise ?? base.pendingUdhaarPaise;
    const currentInc =
      currentOverride?.monthlyIncomePaise ?? base.monthlyIncomePaise;
    const currentExp =
      currentOverride?.monthlyExpensePaise ?? base.monthlyExpensePaise;

    const nextCash = Math.max(0, currentCash + cashDeltaPaise);
    const nextUdhaar = Math.max(0, currentUdhaar + udhaarDeltaPaise);
    const nextInc = Math.max(0, currentInc + incomeDeltaPaise);
    const nextExp = Math.max(0, currentExp + expenseDeltaPaise);

    // Recompute category spend current 30d from non-transfer EXPENSE ledger rows
    const priorMap = new Map(
      base.categorySpend.map((c) => [c.category, c.prior30dPaise])
    );
    const currentByCat = new Map<string, number>();
    for (const row of nextLedger) {
      if (row.type !== "EXPENSE") continue;
      const key = row.category.toLowerCase().replace(/\s+/g, "_");
      currentByCat.set(key, (currentByCat.get(key) ?? 0) + row.amountPaise);
    }
    const allCats = new Set([...priorMap.keys(), ...currentByCat.keys()]);
    const nextCategorySpend = Array.from(allCats).map((category) => ({
      category,
      current30dPaise: currentByCat.get(category) ?? 0,
      prior30dPaise: priorMap.get(category) ?? 0,
    }));

    return {
      safeToSave: calculateSafeToSave({
        workspaceType: ws,
        availableCashPaise: nextCash,
        committedOutflows14dPaise: base.committedOutflows14dPaise,
        avgDailyEssentialPaise: base.avgDailyEssentialPaise,
        avgDailyRestockPaise: base.avgDailyRestockPaise,
      }),
      savingsRate: calculateSavingsRate({
        incomePaise: nextInc,
        expensePaise: nextExp,
      }),
      leaks: detectSpendingLeaks(nextCategorySpend),
      pendingUdhaarPaise: nextUdhaar,
      monthlyIncomePaise: nextInc,
      monthlyExpensePaise: nextExp,
      categorySpend: nextCategorySpend,
      ledger: nextLedger,
      dailyCashflow7d:
        currentOverride?.dailyCashflow7d ?? base.dailyCashflow7d,
    };
  }

  function handleLedgerToggleWorkspace(tx: DemoLedgerEntry) {
    const otherWs: WorkspaceType = workspaceType === "HOME" ? "BUSINESS" : "HOME";
    const remaining = snapshot.recentLedger.filter((r) => r.id !== tx.id);
    const otherBase = getBaseSnapshotFor(otherWs);
    const otherCurrentLedger = liveOverrides[otherWs]?.ledger ?? otherBase.recentLedger;

    const isOut = tx.type === "EXPENSE" || tx.type === "UDHAAR_GIVEN";
    const cashDeltaFrom = isOut ? tx.amountPaise : tx.type === "INCOME" || tx.type === "REPAYMENT" ? -tx.amountPaise : 0;
    const udhaarDeltaFrom = tx.type === "UDHAAR_GIVEN" ? -tx.amountPaise : tx.type === "REPAYMENT" ? tx.amountPaise : 0;
    const incDeltaFrom = tx.type === "INCOME" ? -tx.amountPaise : 0;
    const expDeltaFrom = tx.type === "EXPENSE" ? -tx.amountPaise : 0;

    setLiveOverrides((prev) => ({
      ...prev,
      [workspaceType]: recomputeWorkspaceFromLedger(
        workspaceType,
        remaining,
        cashDeltaFrom,
        udhaarDeltaFrom,
        incDeltaFrom,
        expDeltaFrom
      ),
      [otherWs]: recomputeWorkspaceFromLedger(
        otherWs,
        [tx, ...otherCurrentLedger],
        -cashDeltaFrom,
        -udhaarDeltaFrom,
        -incDeltaFrom,
        -expDeltaFrom
      ),
    }));
    showToast(`Moved "${tx.payee}" to ${otherWs === "BUSINESS" ? t.shop : t.personal}`);
  }

  function handleLedgerChangeCategory(txId: string, nextCategory: string) {
    const nextLedger = snapshot.recentLedger.map((r) =>
      r.id === txId ? { ...r, category: nextCategory } : r
    );
    setLiveOverrides((prev) => ({
      ...prev,
      [workspaceType]: recomputeWorkspaceFromLedger(
        workspaceType,
        nextLedger,
        0,
        0,
        0,
        0
      ),
    }));
  }

  function handleLedgerDeleteRow(tx: DemoLedgerEntry) {
    const remaining = snapshot.recentLedger.filter((r) => r.id !== tx.id);
    const isOut = tx.type === "EXPENSE" || tx.type === "UDHAAR_GIVEN";
    const cashDelta = isOut ? tx.amountPaise : tx.type === "INCOME" || tx.type === "REPAYMENT" ? -tx.amountPaise : 0;
    const udhaarDelta = tx.type === "UDHAAR_GIVEN" ? -tx.amountPaise : tx.type === "REPAYMENT" ? tx.amountPaise : 0;
    const incDelta = tx.type === "INCOME" ? -tx.amountPaise : 0;
    const expDelta = tx.type === "EXPENSE" ? -tx.amountPaise : 0;

    setLiveOverrides((prev) => ({
      ...prev,
      [workspaceType]: recomputeWorkspaceFromLedger(
        workspaceType,
        remaining,
        cashDelta,
        udhaarDelta,
        incDelta,
        expDelta
      ),
    }));
    showToast(`Removed "${tx.payee}" (${formatINR(tx.amountPaise)})`);
  }

  function handleNewChat() {
    const fresh = createEmptySession(workspaceType);
    setSessions((prev) => [fresh, ...prev]);
    setActiveChatId(fresh.id);
    setActiveNav("assistant");
    setComposerValue("");
    setMobileNavOpen(false);
  }

  function handleSelectChat(session: ChatSession) {
    setActiveChatId(session.id);
    setWorkspaceType(session.workspace);
    setActiveNav("assistant");
    setMobileNavOpen(false);
  }

  function handleDeleteChat(sessionId: string) {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh = createEmptySession(workspaceType);
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (activeChatId === sessionId) {
        setActiveChatId(remaining[0].id);
      }
      return remaining;
    });
    showToast("Chat deleted");
  }

  function handleRegenerateMessage(assistantMsgIndex: number) {
    if (isSending) return;
    // Find the most recent user message strictly before this assistant bubble
    let prevUserPrompt: string | null = null;
    for (let i = assistantMsgIndex - 1; i >= 0; i -= 1) {
      if (messages[i]?.role === "user") {
        prevUserPrompt = messages[i].content;
        break;
      }
    }
    if (!prevUserPrompt) return;
    const failedId = messages[assistantMsgIndex]?.id;
    void submitPrompt(prevUserPrompt, false, {
      isRetry: true,
      failedMsgId: failedId,
    });
  }

  function handleTextareaInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setComposerValue(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!isSending && composerValue.trim().length > 0) {
        void submitPrompt(composerValue);
      }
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
    { id: "debts", label: "Debts & Loans", icon: Scale },
    { id: "goals", label: t.navGoals, icon: Wallet },
    { id: "udhaar", label: t.navUdhaar, icon: BookOpen },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "safepaths", label: t.navSafePaths, icon: ShieldCheck },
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

      {/* Workspace Selector (persona-adaptive, supports Multi-Business per-venture ledgers) */}
      {hasBusinessWorkspace && (
        <div
          className="mb-4 flex flex-wrap gap-1 rounded-xl border border-[#E4E7EC] bg-white/80 p-1"
          role="group"
          aria-label="Workspace switcher"
        >
          {account.workspaces.map((ws) => {
            const active = activeWorkspaceId === ws.id;
            const isBiz = ws.type === "BUSINESS";
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => {
                  setActiveWorkspaceId(ws.id);
                  setWorkspaceType(ws.type);
                }}
                className={`flex min-w-[46%] flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? isBiz
                      ? "bg-[#FFF7ED] text-[#C2410C] shadow-[0_1px_2px_rgba(194,65,12,0.08)]"
                      : "bg-[#EFF6FF] text-[#2563EB] shadow-[0_1px_2px_rgba(37,99,235,0.08)]"
                    : "text-[#667085] hover:text-[#111827]"
                }`}
              >
                {isBiz ? (
                  <Store className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                ) : (
                  <User className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                )}
                <span className="truncate">
                  {ws.id === "HOME"
                    ? t.personal
                    : account.workCategory === "MULTI_BUSINESS"
                      ? ws.name
                      : t.shop}
                </span>
              </button>
            );
          })}
        </div>
      )}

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

      {/* Recent Saved Chat Sessions */}
      <div className="mt-6 min-h-0 flex-1 overflow-y-auto px-1">
        <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-[#98A2B3]">
          {t.recentSection}
        </p>
        <div className="space-y-1">
          {sessions.map((session) => {
            const isActive =
              activeNav === "assistant" && session.id === activeSession?.id;
            return (
              <div
                key={session.id}
                className={`group flex items-center gap-1 rounded-xl border px-2 py-1.5 transition ${
                  isActive
                    ? "border-[#E4E7EC] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                    : "border-transparent hover:bg-white/75"
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectChat(session)}
                  title={session.title}
                  className="min-w-0 flex-1 cursor-pointer text-left"
                >
                  <p
                    className={`truncate text-[12px] ${
                      isActive
                        ? "font-semibold text-[#111827]"
                        : "font-medium text-[#344054]"
                    }`}
                  >
                    {session.title}
                  </p>
                  <p className="text-[10px] text-[#98A2B3]">
                    {session.workspace === "BUSINESS" ? t.shop : t.personal} ·{" "}
                    {formatRelativeTime(session.updatedAt)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteChat(session.id);
                  }}
                  title={t.deleteChat}
                  aria-label={`${t.deleteChat}: ${session.title}`}
                  className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#98A2B3] opacity-0 transition hover:bg-[#FEF2F2] hover:text-[#DC2626] group-hover:opacity-100 focus:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Profile & Settings Footer (Language & Theme live in Settings) */}
      <div className="mt-3 border-t border-[#E4E7EC] pt-3">
        <div className="flex items-center justify-between gap-2 px-2 py-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${wsBadgeSoft}`}
            >
              {getInitials(account.name)}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-semibold text-[#111827]">
                {account.name}
              </p>
              <p className="truncate text-[10px] text-[#667085]">
                {account.isDemo
                  ? "Quick Demo · Integer paise"
                  : getWorkCategoryLabel(account.workCategory)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              setSettingsModalOpen(true);
            }}
            title={t.settings.title}
            aria-label={t.settings.title}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent text-[#667085] transition hover:border-[#E4E7EC] hover:bg-white hover:text-[#111827]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen min-w-0 gap-2.5 overflow-hidden bg-[#F4F5F7] p-2.5">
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
        <div
          ref={scrollContainerRef}
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-5 py-6"
        >
          {activeNav === "safepaths" ? (
            <SafePathsView t={t} />
          ) : activeNav === "debts" ? (
            <DebtsView
              debts={debts}
              onAddDebt={(debt) => {
                setDebts((prev) => [debt, ...prev]);
                showToast(`Added ${debt.lenderOrBorrowerName}`);
              }}
              onLogPayment={(debtId, payment) => {
                setDebts((prev) =>
                  prev.map((d) =>
                    d.id === debtId
                      ? { ...d, payments: [...d.payments, payment] }
                      : d
                  )
                );
                showToast(`Applied payment of ${formatINR(payment.amountPaise)}`);
              }}
              onDeleteDebt={(debtId) => {
                setDebts((prev) => prev.filter((d) => d.id !== debtId));
                showToast("Debt record removed");
              }}
            />
          ) : activeNav === "analytics" ? (
            <div className="mx-auto max-w-3xl space-y-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                  Analytics
                </h2>
                <p className="text-xs text-[#667085]">
                  {getWorkCategoryLabel(account.workCategory)} view · Computed strictly from your ledger
                </p>
              </div>
              {activeAnalyticsWs && (
                <AnalyticsPlots
                  account={account}
                  workspaces={analyticsWorkspaces}
                  activeWorkspace={activeAnalyticsWs}
                  variant="full"
                />
              )}
            </div>
          ) : activeNav === "ledger" ? (
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                    {t.navLedger}
                  </h2>
                  <p className="text-xs text-[#667085]">
                    {snapshot.name} · {t.ledgerSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav("assistant")}
                  className="cursor-pointer rounded-lg border border-[#E4E7EC] px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB]"
                >
                  {t.backToAssistant}
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#E4E7EC]">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                    <tr>
                      <th className="px-3.5 py-3">{t.ledgerColDate}</th>
                      <th className="px-3.5 py-3">{t.ledgerColPayee}</th>
                      <th className="px-3.5 py-3">{t.ledgerColCategory}</th>
                      <th className="px-3.5 py-3">{t.ledgerColTag}</th>
                      <th className="px-3.5 py-3 text-right">{t.ledgerColAmount}</th>
                      <th className="px-3 py-3 text-center">{t.ledgerColAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7] bg-white">
                    {snapshot.recentLedger.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-xs text-[#667085]"
                        >
                          No entries yet. Upload a CSV/PDF statement or log your first expense via voice or chat.
                        </td>
                      </tr>
                    ) : (
                      snapshot.recentLedger.map((tx) => {
                      const normCat = tx.category.toLowerCase().replace(/\s+/g, "_");
                      return (
                        <tr key={tx.id} className="hover:bg-[#FAFAFB]">
                          <td className="whitespace-nowrap px-3.5 py-3 text-xs text-[#667085]">
                            {tx.dateLabel}
                          </td>
                          <td className="px-3.5 py-3">
                            <p className="font-medium text-[#111827]">{tx.payee}</p>
                            <span
                              className={`mt-0.5 inline-flex rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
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
                          <td className="px-3.5 py-3">
                            <select
                              value={normCat}
                              aria-label={`${t.ledgerColCategory} ${tx.payee}`}
                              onChange={(e) =>
                                handleLedgerChangeCategory(tx.id, e.target.value)
                              }
                              className="cursor-pointer rounded-lg border border-[#E4E7EC] bg-[#FAFAFB] px-2 py-1 text-xs text-[#344054] focus:border-[#4F46E5] focus:outline-none"
                            >
                              {!LEDGER_CATEGORIES.includes(normCat) && (
                                <option value={normCat}>
                                  {formatCategoryLabel(tx.category)}
                                </option>
                              )}
                              {LEDGER_CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {formatCategoryLabel(c)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3.5 py-3">
                            <button
                              type="button"
                              onClick={() => handleLedgerToggleWorkspace(tx)}
                              title={t.ledgerEditHint}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition hover:opacity-80 ${
                                isPersonal
                                  ? "bg-[#EFF6FF] text-[#2563EB]"
                                  : "bg-[#FFF7ED] text-[#C2410C]"
                              }`}
                            >
                              {isPersonal ? (
                                <User className="h-3 w-3" />
                              ) : (
                                <Store className="h-3 w-3" />
                              )}
                              {isPersonal ? t.personal : t.shop}
                            </button>
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 text-right font-semibold text-[#111827] tabular-nums">
                            {formatINR(tx.amountPaise)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleLedgerDeleteRow(tx)}
                              title={t.ledgerDeleteTitle}
                              aria-label={t.ledgerDeleteTitle}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#98A2B3] transition hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeNav === "goals" ? (
            <div className="mx-auto max-w-2xl space-y-4">
              <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                {t.navGoals}
              </h2>

              <div className="rounded-2xl border border-[#E4E7EC] bg-[#FAFAFB] p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                      {effectiveGoal.title}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#111827] tabular-nums">
                      {formatINR(goalProgress.savedPaise)}{" "}
                      <span className="text-sm font-normal text-[#667085]">
                        / {formatINR(goalProgress.targetPaise)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#4F46E5] tabular-nums">
                      {goalProgress.completionPercent}%
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setGoalTitleDraft(effectiveGoal.title);
                        setGoalTargetDraft(String(Math.trunc(effectiveGoal.targetPaise / 100)));
                        setEditingGoal((prev) => !prev);
                      }}
                      className="cursor-pointer rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#344054] transition hover:bg-[#F9FAFB]"
                    >
                      {editingGoal ? "Cancel" : "Edit Target"}
                    </button>
                  </div>
                </div>

                {editingGoal && (
                  <form
                    onSubmit={handleSaveGoalEdit}
                    className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-[#E4E7EC] bg-white p-3"
                  >
                    <div className="min-w-[160px] flex-1">
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                        Goal Name
                      </label>
                      <input
                        type="text"
                        value={goalTitleDraft}
                        onChange={(e) => setGoalTitleDraft(e.target.value)}
                        className="w-full rounded-lg border border-[#D0D5DD] px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                      />
                    </div>
                    <div className="w-32">
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                        Target (₹)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={goalTargetDraft}
                        onChange={(e) => setGoalTargetDraft(e.target.value)}
                        className="w-full rounded-lg border border-[#D0D5DD] px-2.5 py-1.5 text-xs tabular-nums focus:border-[#4F46E5] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="cursor-pointer rounded-lg bg-[#111827] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1F2937]"
                    >
                      Save Goal
                    </button>
                  </form>
                )}

                <p className="mt-2 text-xs text-[#667085] tabular-nums">
                  {t.safeToSaveToday}:{" "}
                  <strong className="font-semibold text-[#111827]">
                    {formatINR(safeToSave.safeToSavePaise)}
                  </strong>{" "}
                  · {t.pulseSavingsRate}:{" "}
                  <strong className="font-semibold text-[#059669]">
                    {savingsRate.savingsRatePercent}%
                  </strong>
                </p>
              </div>

              <div className="rounded-2xl border border-[#E4E7EC] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                  {t.upcomingOutflowsTitle}
                </p>
                <div className="mt-3 divide-y divide-[#F2F4F7]">
                  {snapshot.outflows.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#667085]">
                      No committed bills added yet. Log upcoming rent, EMIs, or restock bills in chat.
                    </p>
                  ) : (
                    snapshot.outflows.map((item) => (
                      <div
                        key={item.title}
                        className="flex items-center justify-between py-3 text-sm"
                      >
                        <div>
                          <p className="font-medium text-[#111827]">{item.title}</p>
                          <p className="text-xs text-[#667085]">
                            {t.dueInDays(item.dueInDays)}
                          </p>
                        </div>
                        <span className="font-semibold text-[#111827] tabular-nums">
                          {formatINR(item.amountPaise)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : activeNav === "udhaar" ? (
            <div className="mx-auto max-w-2xl space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
                  {t.navUdhaar}
                </h2>
                <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#DC2626] tabular-nums">
                  {t.pendingUdhaar}: {formatINR(snapshot.pendingUdhaarPaise)}
                </span>
              </div>

              {/* Persistent UPI ID setting (saved in localStorage) */}
              <div className="rounded-2xl border border-[#E4E7EC] bg-[#FAFAFB] p-4">
                <label
                  htmlFor="undiyal-upi-id"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#667085]"
                >
                  {t.upiLabel}
                </label>
                <input
                  id="undiyal-upi-id"
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder={t.upiPlaceholder}
                  className="mt-1.5 w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
                />
              </div>

              {(snapshot.udhaarList && snapshot.udhaarList.length > 0
                ? snapshot.udhaarList
                : snapshot.overdueUdhaar
                  ? [snapshot.overdueUdhaar]
                  : []
              ).length > 0 ? (
                <div className="space-y-3">
                  {(snapshot.udhaarList && snapshot.udhaarList.length > 0
                    ? snapshot.udhaarList
                    : snapshot.overdueUdhaar
                      ? [snapshot.overdueUdhaar]
                      : []
                  ).map((entry) => (
                    <div
                      key={entry.id ?? entry.payeeName}
                      className="rounded-2xl border border-[#E4E7EC] bg-white p-5"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              entry.status === "DUE_SOON"
                                ? "bg-[#EFF6FF] text-[#2563EB]"
                                : entry.status === "PARTIAL"
                                  ? "bg-[#FFFBEB] text-[#B45309]"
                                  : "bg-[#FEF2F2] text-[#DC2626]"
                            }`}
                          >
                            {entry.status === "DUE_SOON"
                              ? "Due soon"
                              : entry.status === "PARTIAL"
                                ? "Partial paid"
                                : t.overdueDays(entry.daysOverdue)}
                          </span>
                          <h3 className="mt-2 text-lg font-semibold text-[#111827]">
                            {entry.payeeName}
                          </h3>
                          <p className="mt-1 text-sm text-[#475467]">
                            {entry.note}.
                          </p>
                        </div>
                        <span className="text-2xl font-bold text-[#111827] tabular-nums">
                          {formatINR(entry.amountPaise)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUdhaar(entry);
                          setReminderModalOpen(true);
                        }}
                        className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1F2937]"
                      >
                        <Bell className="h-3.5 w-3.5" />
                        {t.draftReminderBtn}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#D0D5DD] bg-[#FAFAFB] px-6 py-10 text-center">
                  <BookOpen className="mx-auto h-8 w-8 text-[#98A2B3]" />
                  <p className="mt-2.5 text-sm font-semibold text-[#111827]">
                    No pending udhaar tracked yet
                  </p>
                  <p className="mt-1 text-xs text-[#667085]">
                    Log an udhaar entry via chat or voice — it stays strictly excluded from Available Cash.
                  </p>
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
                  {personalizedGreeting}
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
                  onClick={() =>
                    void submitPrompt(
                      account.isDemo
                        ? t.starters.udhaarPrompt
                        : "How does Undiyal track udhaar separately from my Available Cash?"
                    )
                  }
                  className="group rounded-2xl border border-[#E4E7EC] bg-white p-4 text-left transition hover:border-[#4F46E5]/40 hover:shadow-[0_4px_14px_rgba(16,24,40,0.06)]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                    <Bell className="h-[18px] w-[18px]" strokeWidth={2.1} />
                  </div>
                  <h3 className="mt-3 text-[13.5px] font-semibold text-[#111827] group-hover:text-[#4F46E5]">
                    {t.starters.udhaarTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                    {account.isDemo
                      ? t.starters.udhaarDesc
                      : "Track pending credit & draft polite UPI QR reminders"}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setUploadModalOpen(true)}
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
              {messages.map((msg, msgIndex) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "user" ? (
                    <div className="max-w-[82%] break-words rounded-2xl rounded-br-md bg-[#111827] px-4 py-2.5 text-[14.5px] leading-relaxed text-white">
                      {msg.fromVoice && (
                        <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white/90">
                          <Mic className="h-2.5 w-2.5" />
                          Voice
                        </span>
                      )}
                      <p>{msg.content}</p>
                    </div>
                  ) : msg.isError ? (
                    <div className="min-w-0 max-w-[92%] space-y-2.5 rounded-2xl rounded-bl-md border border-[#FEE2E2] bg-[#FEF2F2] px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                          <span className="text-[11px] font-semibold text-[#DC2626]">
                            {msg.meta ?? "Error"}
                          </span>
                        </div>
                      </div>
                      <ChatMarkdown content={msg.content} />
                      {msg.retryPrompt && (
                        <button
                          type="button"
                          disabled={isSending}
                          onClick={() =>
                            void submitPrompt(
                              msg.retryPrompt!,
                              msg.retryIncludeUdhaarProposal ?? false,
                              { isRetry: true, failedMsgId: msg.id }
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DC2626]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition hover:bg-[#FEE2E2]/40 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {t.retryLabel}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="min-w-0 max-w-[92%] space-y-2.5 overflow-hidden rounded-2xl rounded-bl-md border border-[#E4E7EC] bg-[#FAFAFB] px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#EEF2FF] text-[#4F46E5]">
                            <Sparkles className="h-3 w-3" />
                          </span>
                          <span className="truncate text-[11px] font-semibold text-[#4F46E5]">
                            {msg.meta ?? t.aiPill}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleCopyMessage(msg.id, msg.content)}
                            title={copiedMsgId === msg.id ? t.copied : t.copyReply}
                            aria-label={t.copyReply}
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#667085] transition hover:bg-white hover:text-[#111827]"
                          >
                            {copiedMsgId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-[#059669]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isSending || msgIndex === 0}
                            onClick={() => handleRegenerateMessage(msgIndex)}
                            title={t.regenerateReply}
                            aria-label={t.regenerateReply}
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#667085] transition hover:bg-white hover:text-[#111827] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleReadAloud(msg.id, msg.content)}
                            title={
                              playingAudioId === msg.id || loadingAudioId === msg.id
                                ? t.readAloudStop
                                : t.readAloudNote
                            }
                            aria-label={
                              playingAudioId === msg.id || loadingAudioId === msg.id
                                ? t.readAloudStop
                                : t.readAloudNote
                            }
                            className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition ${
                              playingAudioId === msg.id || loadingAudioId === msg.id
                                ? "bg-[#EEF2FF] text-[#4F46E5]"
                                : "text-[#667085] hover:bg-white hover:text-[#111827]"
                            }`}
                          >
                            {playingAudioId === msg.id || loadingAudioId === msg.id ? (
                              <Square className="h-3 w-3 animate-pulse fill-current" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Audio loading / live playback progress bar inside AI reply card */}
                      {(loadingAudioId === msg.id || playingAudioId === msg.id) && (
                        <div className="rounded-xl border border-[#4F46E5]/20 bg-[#EEF2FF]/60 px-3 py-2">
                          <div className="flex items-center justify-between text-[10px] font-semibold text-[#4F46E5] tabular-nums">
                            <span>
                              {loadingAudioId === msg.id
                                ? "Preparing audio…"
                                : `Playing ${audioProgress ? `(${audioProgress.chunkIndex}/${audioProgress.chunkCount}) · 0:${String(audioProgress.elapsedSec).padStart(2, "0")}` : "…"}`}
                            </span>
                            <button
                              type="button"
                              onClick={stopActiveAudio}
                              className="cursor-pointer underline hover:text-[#312E81]"
                            >
                              Stop
                            </button>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                            {loadingAudioId === msg.id ? (
                              <div className="h-full w-2/5 animate-pulse rounded-full bg-[#4F46E5]" />
                            ) : (
                              <div
                                className="h-full rounded-full bg-[#4F46E5] transition-all duration-150"
                                style={{ width: `${audioProgress?.progressPct ?? 12}%` }}
                              />
                            )}
                          </div>
                        </div>
                      )}

                      <ChatMarkdown content={msg.content} />

                      {msg.txProposal && (
                        <ApprovalCard
                          proposal={msg.txProposal}
                          currentLedgerState={buildLedgerStateInput(
                            msg.txProposal.workspace
                          )}
                          t={t}
                          onApproved={handleProposalApproved}
                          onRejected={handleProposalRejected}
                        />
                      )}
                    </div>
                  )}
                </div>
              ))}

              {isSending && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-bl-md border border-[#E4E7EC] bg-[#FAFAFB] px-4 py-3 text-xs font-medium text-[#4F46E5]">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#EEF2FF]">
                      <Sparkles className="h-3 w-3 animate-pulse" />
                    </span>
                    <span>
                      {isTranscribing
                        ? t.voice.transcribing
                        : t.thinkingLabel}
                    </span>
                    <span className="flex items-center gap-1" aria-hidden="true">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#4F46E5]/70 [animation-delay:0ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#4F46E5]/70 [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#4F46E5]/70 [animation-delay:300ms]" />
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Floating Bottom Composer */}
        <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-5 pt-2 sm:px-6">
          {micHint && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              <span>{micHint}</span>
              <button
                type="button"
                onClick={() => setMicHint(null)}
                aria-label="Dismiss hint"
                className="cursor-pointer rounded p-0.5 hover:bg-white/60"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {isRecording ? (
            <div className="flex items-center justify-between gap-3 rounded-3xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 shadow-[0_4px_20px_rgba(220,38,38,0.08)]">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#DC2626] opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-[#DC2626]" />
                </span>
                <span className="text-sm font-semibold text-[#991B1B] tabular-nums">
                  {t.voice.recordingLabel} 0:
                  {String(recordingSeconds).padStart(2, "0")} / 0:30
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelVoiceRecording}
                  title={t.voice.cancel}
                  aria-label="Cancel recording"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E4E7EC] bg-white text-[#475467] transition hover:text-[#111827]"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={stopVoiceAndSend}
                  title={t.voice.stopAndSend}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1F2937]"
                >
                  <Square className="h-3 w-3 fill-current" />
                  {t.voice.stopAndSend}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#D0D5DD] bg-white px-3.5 py-2.5 shadow-[0_4px_20px_rgba(16,24,40,0.06)] transition focus-within:border-[#4F46E5] focus-within:ring-4 focus-within:ring-[#4F46E5]/10">
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(true)}
                  title={t.uploadTitle}
                  aria-label={t.uploadTitle}
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#667085] transition hover:bg-[#F2F4F7] hover:text-[#111827]"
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
                  disabled={isSending}
                  onClick={() => void startVoiceRecording()}
                  title={t.voiceTitle}
                  aria-label={t.voiceTitle}
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#667085] transition hover:bg-[#EEF2FF] hover:text-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Mic className="h-[18px] w-[18px]" strokeWidth={2} />
                </button>

                <button
                  type="button"
                  disabled={isSending || composerValue.trim().length === 0}
                  onClick={() => void submitPrompt(composerValue)}
                  title={t.sendTitle}
                  aria-label={t.sendTitle}
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#111827] text-white transition hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:bg-[#E4E7EC] disabled:text-[#98A2B3]"
                >
                  <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />
                </button>
              </div>
            </div>
          )}

          <p className="mt-2.5 text-center text-[11px] text-[#667085]">
            {t.composerCaption}
          </p>
        </div>
      </main>

      {/* Right Summary Rail — Floating Bento Cards (xl+) */}
      <aside className="hidden min-h-0 w-[330px] shrink-0 overflow-y-auto overflow-x-hidden pr-0.5 xl:flex xl:flex-col">
        <RightSummaryRail
          snapshot={snapshot}
          safeToSave={safeToSave}
          goalProgress={goalProgress}
          savingsRate={savingsRate}
          topLeak={topLeak}
          t={t}
          copied={copied}
          isLoadingAudio={loadingAudioId === "summary-rail"}
          isPlayingSummary={playingAudioId === "summary-rail"}
          audioProgress={playingAudioId === "summary-rail" ? audioProgress : null}
          onCopySummary={() => void handleCopySummary()}
          onReadAloud={() =>
            void handleReadAloud(
              "summary-rail",
              `${t.safeToSaveToday}: ${formatINR(safeToSave.safeToSavePaise)}. ${t.availableCash}: ${formatINR(
                safeToSave.availableCashPaise
              )}. ${t.committedOutflows}: ${formatINR(safeToSave.committedOutflowsPaise)}. ${t.pendingUdhaar}: ${formatINR(
                snapshot.pendingUdhaarPaise
              )}.`
            )
          }
          onExploreSafePaths={() => setActiveNav("safepaths")}
          onInspectLeak={() => void submitPrompt(t.starters.leakPrompt)}
          onRemindUdhaar={() => setReminderModalOpen(true)}
          analyticsNode={
            activeAnalyticsWs ? (
              <AnalyticsPlots
                account={account}
                workspaces={analyticsWorkspaces}
                activeWorkspace={activeAnalyticsWs}
                variant="rail"
              />
            ) : undefined
          }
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
              isPlayingSummary={playingAudioId === "summary-rail"}
              onCopySummary={() => void handleCopySummary()}
              onReadAloud={() =>
                void handleReadAloud(
                  "summary-rail",
                  `${t.safeToSaveToday}: ${formatINR(safeToSave.safeToSavePaise)}.`
                )
              }
              onExploreSafePaths={() => {
                setMobileRailOpen(false);
                setActiveNav("safepaths");
              }}
              onInspectLeak={() => {
                setMobileRailOpen(false);
                void submitPrompt(t.starters.leakPrompt);
              }}
              onRemindUdhaar={() => {
                setMobileRailOpen(false);
                setReminderModalOpen(true);
              }}
              analyticsNode={
                activeAnalyticsWs ? (
                  <AnalyticsPlots
                    account={account}
                    workspaces={analyticsWorkspaces}
                    activeWorkspace={activeAnalyticsWs}
                    variant="rail"
                  />
                ) : undefined
              }
            />
          </aside>
        </div>
      )}

      {/* Statement Upload Modal (Approval-First CSV / unencrypted PDF) */}
      <StatementUploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        activeWorkspace={workspaceType}
        t={t}
        onApproved={handleStatementApproved}
      />

      {/* Polite Udhaar Reminder & UPI QR Modal */}
      {(selectedUdhaar ?? snapshot.overdueUdhaar) && (
        <UdhaarReminderModal
          isOpen={reminderModalOpen}
          onClose={() => {
            setReminderModalOpen(false);
            setSelectedUdhaar(null);
          }}
          payeeName={(selectedUdhaar ?? snapshot.overdueUdhaar)!.payeeName}
          amountPaise={(selectedUdhaar ?? snapshot.overdueUdhaar)!.amountPaise}
          merchantName={primaryMerchantName}
          upiId={upiId}
          onSaveUpiId={setUpiId}
          lastRemindedAt={lastRemindedAt}
          onMarkReminded={(iso) => {
            setLastRemindedAt(iso);
            showToast("Reminder drafted in WhatsApp — press Send when ready.");
          }}
          language={language}
          t={t}
        />
      )}

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        language={language}
        onChangeLanguage={setLanguage}
        theme={theme}
        onChangeTheme={setTheme}
        defaultWorkspace={workspaceType}
        onChangeWorkspace={(ws) => {
          setWorkspaceType(ws);
          setActiveWorkspaceId(ws);
        }}
        upiId={upiId}
        onChangeUpiId={setUpiId}
        isDemo={account.isDemo}
        onResetDemo={handleResetDemoData}
        onSwitchToDemo={onSwitchToDemo}
        onSignOut={onSignOut}
        t={t}
      />
    </div>
  );
}
