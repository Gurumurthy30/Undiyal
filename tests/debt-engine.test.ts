import { describe, expect, it } from "vitest";
import {
  calculateIrregularDebtStatus,
  normalizeAnnualRatePct,
  type DebtRecord,
} from "../src/lib/math";

describe("Irregular Debt & Loan reducing-balance math engine", () => {
  it("reduces principal accurately on a regular 30-day payment", () => {
    const debt: DebtRecord = {
      id: "d-reg",
      direction: "BORROWED",
      lenderOrBorrowerName: "Cooperative Bank",
      principalPaise: 10000000, // ₹1,00,000
      annualInterestRatePct: 12,
      startDate: "2026-01-01",
      payments: [
        {
          id: "p-1",
          date: "2026-01-31", // 30 days elapsed -> 98630 paise interest
          amountPaise: 1000000, // ₹10,000
          paymentType: "MIXED",
        },
      ],
    };

    const status = calculateIrregularDebtStatus(debt, "2026-01-31");
    expect(status.totalInterestPaidPaise).toBe(98630);
    expect(status.remainingPrincipalPaise).toBe(9098630);
    expect(status.unpaidInterestPaise).toBe(0);
    expect(status.totalPayoffPaise).toBe(9098630);
    expect(status.totalPaidPaise).toBe(1000000);
    expect(status.missedMonthsCount).toBe(0);
    expect(status.termsPaidCount).toBe(1);
    expect(status.status).toBe("ACTIVE");
  });

  it("supports % per month (e.g., 2%/month = 24%/year) and tracks terms paid", () => {
    expect(normalizeAnnualRatePct(2, "MONTH")).toBe(24);
    expect(normalizeAnnualRatePct(12, "YEAR")).toBe(12);

    const debt: DebtRecord = {
      id: "d-monthly",
      direction: "BORROWED",
      lenderOrBorrowerName: "Local Lender",
      principalPaise: 5000000, // ₹50,000
      interestRateUnit: "MONTH",
      displayInterestRatePct: 2,
      annualInterestRatePct: 24,
      totalTermsMonths: 12,
      termsAlreadyPaid: 2,
      startDate: "2026-01-01",
      payments: [
        { id: "p-1", date: "2026-01-31", amountPaise: 100000, paymentType: "INTEREST_ONLY" },
      ],
    };

    // 30d at 24% p.a.: round(5000000 * 2400 * 30 / 3650000) = 98630 paise
    const status = calculateIrregularDebtStatus(debt, "2026-01-31");
    expect(status.effectiveAnnualRatePct).toBe(24);
    expect(status.totalInterestPaidPaise).toBe(98630);
    expect(status.remainingPrincipalPaise).toBe(5000000); // untouched by INTEREST_ONLY!
    expect(status.unpaidInterestPaise).toBe(0);
    expect(status.termsPaidCount).toBe(3); // 2 prior + 1 logged
    expect(status.totalTermsMonths).toBe(12);
  });

  it("applies PRINCIPAL_ONLY payment directly to principal without clearing unpaid interest", () => {
    const debt: DebtRecord = {
      id: "d-prin",
      direction: "BORROWED",
      lenderOrBorrowerName: "Gold Loan",
      principalPaise: 10000000, // ₹1,00,000
      annualInterestRatePct: 12,
      startDate: "2026-01-01",
      payments: [
        {
          id: "p-1",
          date: "2026-01-31", // interest accrued = 98630 paise
          amountPaise: 1000000, // ₹10,000 principal only
          paymentType: "PRINCIPAL_ONLY",
        },
      ],
    };

    const status = calculateIrregularDebtStatus(debt, "2026-01-31");
    expect(status.remainingPrincipalPaise).toBe(9000000); // full ₹10,000 reduced principal
    expect(status.unpaidInterestPaise).toBe(98630); // interest remains pending
    expect(status.totalInterestPaidPaise).toBe(0);
    expect(status.totalPaidPaise).toBe(1000000);
    expect(status.totalPayoffPaise).toBe(9098630);
  });

  it("tracks skipped months and accrues interest properly without losing track", () => {
    const debt: DebtRecord = {
      id: "d-skip",
      direction: "BORROWED",
      lenderOrBorrowerName: "Local Lender",
      principalPaise: 10000000, // ₹1,00,000
      annualInterestRatePct: 12,
      startDate: "2026-01-01",
      payments: [
        { id: "p-1", date: "2026-01-31", amountPaise: 500000, paymentType: "MIXED" },
      ],
    };

    const status = calculateIrregularDebtStatus(debt, "2026-04-01");
    expect(status.missedMonthsCount).toBe(2);
    expect(status.status).toBe("INTEREST_GROWING");
    expect(status.remainingPrincipalPaise).toBe(9598630);
    expect(status.unpaidInterestPaise).toBe(189343);
    expect(status.totalPayoffPaise).toBe(9598630 + 189343);
  });

  it("applies a random lump-sum MIXED payment to accrued unpaid interest FIRST, then principal", () => {
    const debt: DebtRecord = {
      id: "d-lump",
      direction: "BORROWED",
      lenderOrBorrowerName: "Friend Ravi",
      principalPaise: 5000000, // ₹50,000
      annualInterestRatePct: 10,
      startDate: "2026-01-01",
      payments: [
        { id: "p-1", date: "2026-03-02", amountPaise: 1000000, paymentType: "MIXED" },
      ],
    };

    const status = calculateIrregularDebtStatus(debt, "2026-03-02");
    expect(status.totalInterestPaidPaise).toBe(82192);
    expect(status.remainingPrincipalPaise).toBe(4082192);
    expect(status.unpaidInterestPaise).toBe(0);
    expect(status.totalPaidPaise).toBe(1000000);
  });

  it("marks debt PAID_OFF with 0 remaining balance when cleared completely", () => {
    const debt: DebtRecord = {
      id: "d-paid",
      direction: "LENT",
      lenderOrBorrowerName: "Suresh",
      principalPaise: 1000000, // ₹10,000
      annualInterestRatePct: 0,
      startDate: "2026-01-01",
      payments: [
        { id: "p-1", date: "2026-01-10", amountPaise: 400000 },
        { id: "p-2", date: "2026-02-01", amountPaise: 650000 },
      ],
    };

    const status = calculateIrregularDebtStatus(debt, "2026-03-01");
    expect(status.remainingPrincipalPaise).toBe(0);
    expect(status.unpaidInterestPaise).toBe(0);
    expect(status.totalPayoffPaise).toBe(0);
    expect(status.totalPaidPaise).toBe(1000000);
    expect(status.next30DayInterestPaise).toBe(0);
    expect(status.missedMonthsCount).toBe(0);
    expect(status.status).toBe("PAID_OFF");
  });
});
