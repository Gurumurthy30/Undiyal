/**
 * Safe-to-Save deterministic calculator.
 * Pure TypeScript — ZERO floating-point money math, ZERO AI imports.
 *
 * Formula:
 *   safeToSavePaise = max(0, availableCashPaise - committedOutflows14dPaise - operatingBufferPaise)
 *
 * Hard invariants:
 *   - Uncollected udhaar MUST NEVER be counted in `availableCashPaise`.
 *   - HOME operating buffer = max(200000, avgDailyEssentialPaise * 7)   [floor ₹2,000]
 *   - BUSINESS operating buffer = avgDailyRestockPaise * 3
 */

import { assertIntegerPaise } from "./format";

export type WorkspaceType = "HOME" | "BUSINESS";

export const HOME_MIN_BUFFER_PAISE = 200000; // ₹2,000 floor
export const HOME_BUFFER_DAYS = 7;
export const BUSINESS_BUFFER_DAYS = 3;

export interface SafeToSaveInput {
  workspaceType: WorkspaceType;
  /** Realized cash in hand/bank only. Excludes uncollected udhaar! */
  availableCashPaise: number;
  /** Committed unpaid bills/outflows due within the next 14 days (integer paise). */
  committedOutflows14dPaise: number;
  /** For HOME: average daily essential spend (paise). */
  avgDailyEssentialPaise?: number;
  /** For BUSINESS: average daily restock outlay (paise). */
  avgDailyRestockPaise?: number;
}

export interface SafeToSaveResult {
  safeToSavePaise: number;
  availableCashPaise: number;
  committedOutflowsPaise: number;
  operatingBufferPaise: number;
  shortfallPaise: number;
}

/**
 * Computes the workspace operating buffer strictly in integer paise.
 */
export function calculateOperatingBufferPaise(input: {
  workspaceType: WorkspaceType;
  avgDailyEssentialPaise?: number;
  avgDailyRestockPaise?: number;
}): number {
  if (input.workspaceType === "HOME") {
    const daily = assertIntegerPaise(input.avgDailyEssentialPaise ?? 0, "avgDailyEssentialPaise");
    if (daily < 0) {
      throw new RangeError("avgDailyEssentialPaise cannot be negative");
    }
    return Math.max(HOME_MIN_BUFFER_PAISE, daily * HOME_BUFFER_DAYS);
  }

  const dailyRestock = assertIntegerPaise(input.avgDailyRestockPaise ?? 0, "avgDailyRestockPaise");
  if (dailyRestock < 0) {
    throw new RangeError("avgDailyRestockPaise cannot be negative");
  }
  return dailyRestock * BUSINESS_BUFFER_DAYS;
}

/**
 * Computes Safe-to-Save Today and any shortfall strictly in integer paise.
 */
export function calculateSafeToSave(input: SafeToSaveInput): SafeToSaveResult {
  const availableCashPaise = assertIntegerPaise(input.availableCashPaise, "availableCashPaise");
  const committedOutflowsPaise = assertIntegerPaise(
    input.committedOutflows14dPaise,
    "committedOutflows14dPaise"
  );

  if (committedOutflowsPaise < 0) {
    throw new RangeError("committedOutflows14dPaise cannot be negative");
  }

  const operatingBufferPaise = calculateOperatingBufferPaise({
    workspaceType: input.workspaceType,
    avgDailyEssentialPaise: input.avgDailyEssentialPaise,
    avgDailyRestockPaise: input.avgDailyRestockPaise,
  });

  const netHeadroomPaise = availableCashPaise - committedOutflowsPaise - operatingBufferPaise;
  const safeToSavePaise = Math.max(0, netHeadroomPaise);
  const shortfallPaise = netHeadroomPaise < 0 ? Math.abs(netHeadroomPaise) : 0;

  return {
    safeToSavePaise,
    availableCashPaise,
    committedOutflowsPaise,
    operatingBufferPaise,
    shortfallPaise,
  };
}
