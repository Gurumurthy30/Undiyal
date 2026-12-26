/**
 * Real Chat History Maintainer & Preferences store persisted in localStorage.
 * Versioned keys:
 *   - `undiyal_chats_v1` — full chat sessions & message histories
 *   - `undiyal_prefs_v1` — preferredLang, activeWorkspace, upiId
 */

import type { LanguageCode } from "@/lib/i18n";
import type { WorkspaceType } from "@/lib/math";
import type { TransactionProposal } from "@/lib/proposals/store";

export const CHAT_STORAGE_KEY = "undiyal_chats_v1";
export const PREFS_STORAGE_KEY = "undiyal_prefs_v1";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  meta?: string;
  fromVoice?: boolean;
  isError?: boolean;
  retryPrompt?: string;
  retryIncludeUdhaarProposal?: boolean;
  txProposal?: TransactionProposal;
}

export interface ChatSession {
  id: string;
  title: string;
  workspace: WorkspaceType;
  updatedAt: string;
  messages: ChatMessage[];
}

export type ThemeMode = "light" | "dark";

export interface UserPreferences {
  preferredLang: LanguageCode;
  activeWorkspace: WorkspaceType;
  upiId: string;
  theme: ThemeMode;
}

const DEFAULT_PREFS: UserPreferences = {
  preferredLang: "EN",
  activeWorkspace: "HOME",
  upiId: "",
  theme: "light",
};

/**
 * Generates a concise title (~35 chars) from the user's first message in a new chat.
 */
export function autoTitleFromMessage(text: string, maxLen = 35): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "New Chat";
  if (cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen).trimEnd();
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace >= 18 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut}…`;
}

export function createEmptySession(workspace: WorkspaceType): ChatSession {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: "New Chat",
    workspace,
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

/**
 * Returns 3 realistic pre-populated demo chat sessions for Ramesh on first load.
 * Contains genuine 2-turn exchanges grounded in synthetic `seed_demo.sql` numbers.
 */
export function createInitialDemoSessions(): ChatSession[] {
  const now = Date.now();
  return [
    {
      id: "demo-chat-dec-audit",
      title: "Dec Bank Statement Audit",
      workspace: "HOME",
      updatedAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      messages: [
        {
          id: "m-audit-u1",
          role: "user",
          content: "Can you verify my December bank statement reconciliation?",
        },
        {
          id: "m-audit-a1",
          role: "assistant",
          meta: "Verified Statement · papaparse",
          content: [
            "### Reconciliation Matched ✓",
            "Your December sample statement balances to the exact paisa after deduplication:",
            "",
            "| Check | Verified Amount |",
            "| :--- | ---: |",
            "| Opening Balance | **₹22,000** |",
            "| Total In (Credits) | **+₹18,500** |",
            "| Total Out (Bank Debits) | **−₹24,300** |",
            "| Closing Balance | **₹16,200** |",
            "",
            "- **1 duplicate row** removed (`SWIGGY WEEKEND BIRYANI`, **₹1,500**).",
            "- **1 own-transfer** excluded from spending totals (**₹5,000**).",
          ].join("\n"),
        },
      ],
    },
    {
      id: "demo-chat-suresh-udhaar",
      title: "Suresh Udhaar Follow-up",
      workspace: "BUSINESS",
      updatedAt: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
      messages: [
        {
          id: "m-udhaar-u1",
          role: "user",
          content: "How much does Suresh still owe me? Draft a polite reminder.",
        },
        {
          id: "m-udhaar-a1",
          role: "assistant",
          meta: "sarvam-105b-conversations · Verified",
          content: [
            "**Suresh** currently has an overdue *udhaar* balance of **₹3,250** (**8 days overdue**). It is strictly excluded from your Available Cash.",
            "",
            "> Vanakkam Suresh, just a gentle reminder about the pending kirana bill of **₹3,250**. Please settle it whenever convenient. Thank you! — Ramesh Kirana",
          ].join("\n"),
        },
      ],
    },
    {
      id: "demo-chat-leak-check",
      title: "Monthly Leak Check",
      workspace: "HOME",
      updatedAt: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(),
      messages: [
        {
          id: "m-leak-u1",
          role: "user",
          content: "Which non-essential categories are leaking money this month?",
        },
        {
          id: "m-leak-a1",
          role: "assistant",
          meta: "sarvam-105b-conversations · Verified",
          content: [
            "Two non-essential Home categories jumped **≥ 25%** over the prior 30 days (essentials like groceries & rent are ignored):",
            "",
            "| Category | Prior 30d | Current 30d | Save/yr if halved |",
            "| :--- | ---: | ---: | ---: |",
            "| Food Delivery | ₹2,600 | **₹4,800** (+85%) | **₹28,800/yr** |",
            "| Tea & Snacks | ₹1,200 | **₹1,950** (+63%) | **₹11,700/yr** |",
            "",
            "Cutting **Food Delivery** in half alone could boost your **Emergency Fund** (**₹18,000 / ₹50,000**) significantly faster.",
          ].join("\n"),
        },
      ],
    },
  ];
}

export function loadChatSessions(
  options?: { storageKey?: string; seedIfEmpty?: boolean }
): ChatSession[] {
  const key = options?.storageKey ?? CHAT_STORAGE_KEY;
  const seedIfEmpty = options?.seedIfEmpty ?? true;
  if (typeof window === "undefined") {
    return seedIfEmpty ? createInitialDemoSessions() : [createEmptySession("HOME")];
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const initial = seedIfEmpty
        ? createInitialDemoSessions()
        : [createEmptySession("HOME")];
      window.localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createEmptySession("HOME")];
    }
    return parsed as ChatSession[];
  } catch {
    return seedIfEmpty ? createInitialDemoSessions() : [createEmptySession("HOME")];
  }
}

export function saveChatSessions(
  sessions: ChatSession[],
  storageKey: string = CHAT_STORAGE_KEY
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadUserPreferences(): UserPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      preferredLang:
        parsed.preferredLang === "TA" || parsed.preferredLang === "HI"
          ? parsed.preferredLang
          : "EN",
      activeWorkspace:
        parsed.activeWorkspace === "BUSINESS" ? "BUSINESS" : "HOME",
      upiId: typeof parsed.upiId === "string" ? parsed.upiId : "",
      theme: parsed.theme === "dark" ? "dark" : "light",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return "Just now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}
