/**
 * Deterministic savings rate and goal completion calculators.
 * Pure TypeScript — ZERO floating-point money math, ZERO AI imports.
 */

import { assertIntegerPaise } from "./format";

export interface SavingsRateResult {
  incomePaise: number;
  expensePaise: number;
  netSavingsPaise: number;
  /** Percentage rounded to 1 decimal place (e.g., 28.6). Returns 0 when income is 0. */
  savingsRatePercent: number;
}

export interface GoalCompletionResult {
  savedPaise: number;
  targetPaise: number;
  remainingPaise: number;
  /** Clamped 0..100 integer percentage for crisp progress bars. */
  completionPercent: number;
}

/**
 * Computes monthly savings rate `% = ((income - expense) / income) * 100`.
 * Safely returns 0 when income is 0 (no NaN / Infinity).
 */
export function calculateSavingsRate(input: {
  incomePaise: number;
  expensePaise: number;
}): SavingsRateResult {
  const incomePaise = assertIntegerPaise(input.incomePaise, "incomePaise");
  const expensePaise = assertIntegerPaise(input.expensePaise, "expensePaise");

  if (incomePaise < 0 || expensePaise < 0) {
    throw new RangeError("incomePaise and expensePaise must be non-negative");
  }

  const netSavingsPaise = incomePaise - expensePaise;
  if (incomePaise === 0) {
    return {
      incomePaise,
      expensePaise,
      netSavingsPaise,
      savingsRatePercent: 0,
    };
  }

  // Tenths-of-a-percent integer arithmetic avoids float drift
  const tenths = Math.round((netSavingsPaise * 1000) / incomePaise);
  return {
    incomePaise,
    expensePaise,
    netSavingsPaise,
    savingsRatePercent: tenths / 10,
  };
}

/**
 * Computes goal completion percentage and remaining integer paise.
 */
export function calculateGoalCompletion(input: {
  savedPaise: number;
  targetPaise: number;
}): GoalCompletionResult {
  const savedPaise = assertIntegerPaise(input.savedPaise, "savedPaise");
  const targetPaise = assertIntegerPaise(input.targetPaise, "targetPaise");

  if (savedPaise < 0) {
    throw new RangeError("savedPaise cannot be negative");
  }
  if (targetPaise <= 0) {
    throw new RangeError("targetPaise must be greater than 0");
  }

  const remainingPaise = Math.max(0, targetPaise - savedPaise);
  const rawPercent = Math.floor((savedPaise * 100) / targetPaise);
  const completionPercent = Math.min(100, Math.max(0, rawPercent));

  return {
    savedPaise,
    targetPaise,
    remainingPaise,
    completionPercent,
  };
}
