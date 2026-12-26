/**
 * Deterministic Irregular Debt & Loan Math Engine.
 * Strictly integer-paise math — ZERO AI imports.
 *
 * Supports real Indian borrowing/lending patterns:
 *   - Interest rate in `% per month` (e.g., 2%/month = 24%/year) OR `% per year`
 *   - Optional `totalTermsMonths` & `termsAlreadyPaid` tracking
 *   - Payment types: `INTEREST_ONLY`, `PRINCIPAL_ONLY`, or `MIXED` (interest first, then principal)
 *   - Random payment amounts, skipped months, and lump-sum payoffs
 */

import { assertIntegerPaise } from "./format";

export type DebtDirection = "BORROWED" | "LENT";
export type DebtStatus = "ACTIVE" | "PAID_OFF" | "INTEREST_GROWING";
export type InterestRateUnit = "YEAR" | "MONTH";
export type DebtPaymentType = "MIXED" | "INTEREST_ONLY" | "PRINCIPAL_ONLY";

export interface DebtPayment {
  id: string;
  date: string; // YYYY-MM-DD
  amountPaise: number;
  paymentType?: DebtPaymentType;
  note?: string;
}

export interface DebtRecord {
  id: string;
  direction: DebtDirection;
  lenderOrBorrowerName: string;
  principalPaise: number;
  annualInterestRatePct: number;
  interestRateUnit?: InterestRateUnit;
  /** Optional display rate value in the user's chosen unit (e.g., 2 for 2%/month). */
  displayInterestRatePct?: number;
  totalTermsMonths?: number;
  termsAlreadyPaid?: number;
  startDate: string; // YYYY-MM-DD
  notes?: string;
  payments: DebtPayment[];
}

export interface IrregularDebtStatus {
  remainingPrincipalPaise: number;
  unpaidInterestPaise: number;
  totalPayoffPaise: number;
  totalPaidPaise: number;
  totalInterestPaidPaise: number;
  missedMonthsCount: number;
  next30DayInterestPaise: number;
  effectiveAnnualRatePct: number;
  termsPaidCount: number;
  totalTermsMonths: number | null;
  status: DebtStatus;
}

const MS_PER_DAY = 86_400_000;
const DAYS_PER_MONTH = 30;

function parseIsoDayUtcMs(isoDate: string): number {
  const clean = isoDate.trim().slice(0, 10);
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    throw new RangeError(`Invalid ISO date (expected YYYY-MM-DD): ${isoDate}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return Date.UTC(year, month, day);
}

function diffDaysUtc(fromMs: number, toMs: number): number {
  if (toMs <= fromMs) return 0;
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

function accrueSimpleInterestPaise(
  principalPaise: number,
  annualRateBps: number,
  days: number
): number {
  if (principalPaise <= 0 || annualRateBps <= 0 || days <= 0) {
    return 0;
  }
  return Math.round((principalPaise * annualRateBps * days) / (10_000 * 365));
}

function countMissed30DayWindows(
  startMs: number,
  asOfMs: number,
  paymentDatesMs: number[]
): number {
  const totalDays = diffDaysUtc(startMs, asOfMs);
  const completedWindows = Math.floor(totalDays / DAYS_PER_MONTH);
  if (completedWindows <= 0) return 0;

  let missed = 0;
  for (let w = 0; w < completedWindows; w += 1) {
    const winStart = startMs + w * DAYS_PER_MONTH * MS_PER_DAY;
    const winEnd = startMs + (w + 1) * DAYS_PER_MONTH * MS_PER_DAY;
    const hasPayment = paymentDatesMs.some((pMs) =>
      w === 0 ? pMs >= winStart && pMs <= winEnd : pMs > winStart && pMs <= winEnd
    );
    if (!hasPayment) {
      missed += 1;
    }
  }
  return missed;
}

/**
 * Converts a user-entered interest rate into effective annual % (e.g., 2%/month -> 24%/year).
 */
export function normalizeAnnualRatePct(
  ratePct: number,
  unit: InterestRateUnit = "YEAR"
): number {
  return unit === "MONTH" ? ratePct * 12 : ratePct;
}

/**
 * Walks chronologically through actual irregular payments from `debt.startDate`
 * through `asOfDate`, accruing reducing-balance interest for exact elapsed days.
 */
export function calculateIrregularDebtStatus(
  debt: DebtRecord,
  asOfDate: string = new Date().toISOString().slice(0, 10)
): IrregularDebtStatus {
  const startPrincipal = assertIntegerPaise(debt.principalPaise, "principalPaise");
  if (startPrincipal < 0) {
    throw new RangeError("principalPaise cannot be negative");
  }

  const effectiveAnnualRatePct =
    debt.displayInterestRatePct !== undefined && debt.interestRateUnit === "MONTH"
      ? debt.displayInterestRatePct * 12
      : debt.annualInterestRatePct;

  if (!Number.isFinite(effectiveAnnualRatePct) || effectiveAnnualRatePct < 0) {
    throw new RangeError("annualInterestRatePct must be a non-negative number");
  }

  const annualRateBps = Math.round(effectiveAnnualRatePct * 100);
  const startMs = parseIsoDayUtcMs(debt.startDate);
  const asOfMs = parseIsoDayUtcMs(asOfDate);

  const validPayments = debt.payments
    .map((p) => ({
      amountPaise: assertIntegerPaise(p.amountPaise, `payment(${p.id}).amountPaise`),
      ms: parseIsoDayUtcMs(p.date),
      id: p.id,
      paymentType: p.paymentType ?? "MIXED",
    }))
    .filter((p) => {
      if (p.amountPaise < 0) {
        throw new RangeError(`Payment amountPaise cannot be negative for payment ${p.id}`);
      }
      return p.ms <= asOfMs && p.amountPaise > 0;
    })
    .sort((a, b) => a.ms - b.ms || a.id.localeCompare(b.id));

  let remainingPrincipalPaise = startPrincipal;
  let unpaidInterestPaise = 0;
  let totalPaidPaise = 0;
  let totalInterestPaidPaise = 0;
  let cursorMs = startMs;

  for (const payment of validPayments) {
    if (remainingPrincipalPaise === 0 && unpaidInterestPaise === 0) {
      break;
    }

    // 1. Accrue reducing-balance interest up to payment date
    if (payment.ms > cursorMs) {
      const elapsedDays = diffDaysUtc(cursorMs, payment.ms);
      unpaidInterestPaise += accrueSimpleInterestPaise(
        remainingPrincipalPaise,
        annualRateBps,
        elapsedDays
      );
      cursorMs = payment.ms;
    }

    // 2. Apply payment according to paymentType
    let available = payment.amountPaise;

    if (payment.paymentType === "INTEREST_ONLY") {
      const interestApplied = Math.min(available, unpaidInterestPaise);
      unpaidInterestPaise -= interestApplied;
      totalInterestPaidPaise += interestApplied;
      totalPaidPaise += interestApplied;
    } else if (payment.paymentType === "PRINCIPAL_ONLY") {
      const principalApplied = Math.min(available, remainingPrincipalPaise);
      remainingPrincipalPaise -= principalApplied;
      totalPaidPaise += principalApplied;
    } else {
      // MIXED: clear unpaid interest FIRST, remainder reduces principal
      const interestApplied = Math.min(available, unpaidInterestPaise);
      unpaidInterestPaise -= interestApplied;
      totalInterestPaidPaise += interestApplied;
      available -= interestApplied;

      const principalApplied = Math.min(available, remainingPrincipalPaise);
      remainingPrincipalPaise -= principalApplied;

      totalPaidPaise += interestApplied + principalApplied;
    }
  }

  // 3. Accrue interest from last event date through asOfDate
  if (remainingPrincipalPaise > 0 && asOfMs > cursorMs) {
    const tailDays = diffDaysUtc(cursorMs, asOfMs);
    unpaidInterestPaise += accrueSimpleInterestPaise(
      remainingPrincipalPaise,
      annualRateBps,
      tailDays
    );
  }

  const totalPayoffPaise = remainingPrincipalPaise + unpaidInterestPaise;
  const next30DayInterestPaise = accrueSimpleInterestPaise(
    remainingPrincipalPaise,
    annualRateBps,
    DAYS_PER_MONTH
  );

  const paidOff = remainingPrincipalPaise === 0 && unpaidInterestPaise === 0;
  const missedMonthsCount = paidOff
    ? 0
    : countMissed30DayWindows(
        startMs,
        asOfMs,
        validPayments.map((p) => p.ms)
      );

  const priorTerms = Math.max(0, Math.trunc(debt.termsAlreadyPaid ?? 0));
  const termsPaidCount = priorTerms + validPayments.length;
  const totalTermsMonths =
    typeof debt.totalTermsMonths === "number" && debt.totalTermsMonths > 0
      ? Math.trunc(debt.totalTermsMonths)
      : null;

  let status: DebtStatus = "ACTIVE";
  if (paidOff) {
    status = "PAID_OFF";
  } else if (
    unpaidInterestPaise > 0 &&
    (missedMonthsCount >= 1 || unpaidInterestPaise >= next30DayInterestPaise)
  ) {
    status = "INTEREST_GROWING";
  }

  return {
    remainingPrincipalPaise,
    unpaidInterestPaise,
    totalPayoffPaise,
    totalPaidPaise,
    totalInterestPaidPaise,
    missedMonthsCount,
    next30DayInterestPaise,
    effectiveAnnualRatePct,
    termsPaidCount,
    totalTermsMonths,
    status,
  };
}
