/**
 * Persistent live ledger overrides stored in localStorage (`undiyal_ledger_v1`).
 * Keyed by `workspace.id` (`HOME`, `BUSINESS`, `BUSINESS_2`, `BUSINESS_3`) so
 * Multi-Business accounts get isolated per-business ledgers + saved goal overrides.
 */

import type { DemoDailyCashflow, DemoLedgerEntry, DemoWorkspaceSnapshot } from "@/lib/demo-data";
import type { SafeToSaveResult, SavingsRateResult, SpendingLeak } from "@/lib/math";

export const LEDGER_STORAGE_KEY = "undiyal_ledger_v1";

export interface SavedGoalOverride {
  title: string;
  targetPaise: number;
  savedPaise?: number;
}

export interface LiveWorkspaceOverride {
  safeToSave: SafeToSaveResult;
  leaks: SpendingLeak[];
  savingsRate: SavingsRateResult;
  pendingUdhaarPaise?: number;
  monthlyIncomePaise?: number;
  monthlyExpensePaise?: number;
  categorySpend?: DemoWorkspaceSnapshot["categorySpend"];
  goal?: SavedGoalOverride;
  ledger: DemoLedgerEntry[];
  dailyCashflow7d: DemoDailyCashflow[];
}

export type LiveOverridesMap = Record<string, LiveWorkspaceOverride | undefined>;

export function loadLiveLedgerOverrides(
  storageKey: string = LEDGER_STORAGE_KEY
): LiveOverridesMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as LiveOverridesMap;
  } catch {
    return {};
  }
}

export function saveLiveLedgerOverrides(
  overrides: LiveOverridesMap,
  storageKey: string = LEDGER_STORAGE_KEY
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(overrides));
  } catch {
    // Gracefully ignore storage quota issues
  }
}

export function clearLiveLedgerOverrides(
  storageKey: string = LEDGER_STORAGE_KEY
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore
  }
}
