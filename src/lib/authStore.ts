/**
 * Client-side Account & Persona Onboarding store (`undiyal_accounts_v1` & `undiyal_session_v1`).
 * Supports normal Email + Password login, 2-step onboarding across 4 work categories,
 * clean zero-data starts for new accounts, and 1-click isolated Ramesh Kirana Quick Demo.
 */

import type { LanguageCode } from "@/lib/i18n";
import type { WorkspaceType } from "@/lib/math";

export const ACCOUNTS_STORAGE_KEY = "undiyal_accounts_v1";
export const SESSION_STORAGE_KEY = "undiyal_session_v1";
export const DEMO_ACCOUNT_ID = "demo-ramesh-kirana";

export type WorkCategory =
  | "DAILY_WAGER"
  | "SALARIED"
  | "BUSINESS"
  | "MULTI_BUSINESS";

export interface AccountWorkspace {
  id: string;
  type: WorkspaceType;
  name: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  language: LanguageCode;
  workCategory: WorkCategory;
  isDemo: boolean;
  createdAt: string;
  workspaces: AccountWorkspace[];
  // Persona-specific baselines (strictly integer paise)
  avgDailyEarningPaise?: number;
  workDaysPerWeek?: number;
  monthlySalaryPaise?: number;
  salaryDayOfMonth?: number;
  businessName?: string;
  avgMonthlyRevenuePaise?: number;
  businesses?: string[];
  combinedMonthlyRevenuePaise?: number;
}

export interface AuthSession {
  accountId: string;
  isDemo: boolean;
}

/**
 * Lightweight synchronous salted digest for local demo auth storage
 * (avoids storing raw plaintext passwords in localStorage).
 */
export function hashPasswordLocal(email: string, password: string): string {
  const input = `undiyal-v1:${email.trim().toLowerCase()}:${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 16777619);
    h2 = Math.imul(h2 ^ ch, 2654435761);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
}

export function createDemoRameshAccount(): UserAccount {
  return {
    id: DEMO_ACCOUNT_ID,
    name: "Ramesh",
    email: "ramesh@demo.undiyal",
    passwordHash: "",
    language: "EN",
    workCategory: "BUSINESS",
    isDemo: true,
    createdAt: "2026-12-01T00:00:00Z",
    businessName: "Ramesh Kirana",
    avgMonthlyRevenuePaise: 14200000,
    workspaces: [
      { id: "HOME", type: "HOME", name: "Ramesh Home" },
      { id: "BUSINESS", type: "BUSINESS", name: "Ramesh Kirana" },
    ],
  };
}

export function buildWorkspacesForPersona(input: {
  name: string;
  workCategory: WorkCategory;
  businessName?: string;
  businesses?: string[];
}): AccountWorkspace[] {
  const firstName = input.name.trim().split(/\s+/)[0] || "My";
  const homeWs: AccountWorkspace = {
    id: "HOME",
    type: "HOME",
    name: `${firstName}'s Personal`,
  };

  if (input.workCategory === "DAILY_WAGER" || input.workCategory === "SALARIED") {
    return [homeWs];
  }

  if (input.workCategory === "BUSINESS") {
    return [
      homeWs,
      {
        id: "BUSINESS",
        type: "BUSINESS",
        name: input.businessName?.trim() || "My Business",
      },
    ];
  }

  const cleanBusinesses = (input.businesses ?? [])
    .map((b) => b.trim())
    .filter(Boolean);
  const bizList =
    cleanBusinesses.length > 0 ? cleanBusinesses : ["Business 1", "Business 2"];

  return [
    homeWs,
    ...bizList.map((bizName, idx) => ({
      id: idx === 0 ? "BUSINESS" : `BUSINESS_${idx + 1}`,
      type: "BUSINESS" as const,
      name: bizName,
    })),
  ];
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function loadAccounts(): UserAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as UserAccount[]) : [];
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: UserAccount[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadAuthSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed.accountId) return null;
    return {
      accountId: parsed.accountId,
      isDemo: Boolean(parsed.isDemo),
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore
  }
}

export function resolveAccountBySession(session: AuthSession | null): UserAccount | null {
  if (!session) return null;
  if (session.isDemo || session.accountId === DEMO_ACCOUNT_ID) {
    return createDemoRameshAccount();
  }
  const accounts = loadAccounts();
  return accounts.find((a) => a.id === session.accountId) ?? null;
}

export function getWorkCategoryLabel(category: WorkCategory): string {
  switch (category) {
    case "DAILY_WAGER":
      return "Daily Wager";
    case "SALARIED":
      return "Monthly Salaried";
    case "BUSINESS":
      return "Single Business";
    case "MULTI_BUSINESS":
      return "Multi-Business";
  }
}
