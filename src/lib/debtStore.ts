/**
 * Per-account Irregular Debts & Loans persistence (`undiyal_debts_v1`).
 */

import type { DebtRecord } from "@/lib/math";

export const DEBTS_STORAGE_KEY = "undiyal_debts_v1";

type DebtsByAccount = Record<string, DebtRecord[]>;

function loadAllDebts(): DebtsByAccount {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(DEBTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as DebtsByAccount) : {};
  } catch {
    return {};
  }
}

function saveAllDebts(all: DebtsByAccount): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEBTS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadAccountDebts(accountId: string): DebtRecord[] {
  const all = loadAllDebts();
  return all[accountId] ?? [];
}

export function saveAccountDebts(accountId: string, debts: DebtRecord[]): void {
  const all = loadAllDebts();
  all[accountId] = debts;
  saveAllDebts(all);
}

export function clearAccountDebts(accountId: string): void {
  const all = loadAllDebts();
  delete all[accountId];
  saveAllDebts(all);
}
