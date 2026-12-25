import { describe, expect, it } from "vitest";
import {
  calculateGoalCompletion,
  calculateOperatingBufferPaise,
  calculateSafeToSave,
  calculateSavingsRate,
  computeDedupHash,
  deduplicateTransactions,
  detectSpendingLeaks,
  formatINR,
  summarizeIncomeExpense,
  tagTransactionsForTotals,
  verifyReconciliation,
} from "../src/lib/math";

describe("Undiyal deterministic integer-paise math engine", () => {
  describe("precision & Indian INR formatting", () => {
    it("adds paise strictly as integers without floating-point drift (10 + 20 === 30)", () => {
      expect(10 + 20).toBe(30);
      expect(Number.isSafeInteger(10 + 20)).toBe(true);
      expect(formatINR(10 + 20)).toBe("₹0.30");
    });

    it("formats Indian lakh and crore groupings cleanly", () => {
      expect(formatINR(0)).toBe("₹0");
      expect(formatINR(99900)).toBe("₹999");
      expect(formatINR(10050)).toBe("₹100.50");
      expect(formatINR(12500000)).toBe("₹1,25,000");
      expect(formatINR(123456789)).toBe("₹12,34,567.89");
      expect(formatINR(-350000)).toBe("-₹3,500");
    });

    it("rejects floating-point rupee inputs passed as paise", () => {
      expect(() => formatINR(100.5)).toThrow(RangeError);
    });
  });

  describe("reconciler, deduplication & own-transfer exclusion", () => {
    it("matches when opening + in - out === closing", () => {
      const result = verifyReconciliation({
        openingBalancePaise: 2200000, // ₹22,000
        totalInPaise: 3500000, // ₹35,000
        totalOutPaise: 1800000, // ₹18,000
        closingBalancePaise: 3900000, // ₹39,000
      });

      expect(result).toEqual({ matched: true, diffPaise: 0 });
    });

    it("detects exact reconciliation mismatch in integer paise", () => {
      const result = verifyReconciliation({
        openingBalancePaise: 2200000,
        totalInPaise: 3500000,
        totalOutPaise: 1800000,
        closingBalancePaise: 3899500, // ₹5.00 short (500 paise)
      });

      expect(result).toEqual({ matched: false, diffPaise: 500 });
    });

    it("generates deterministic dedup hashes and removes duplicate transactions", () => {
      const h1 = computeDedupHash({
        date: "2026-12-20",
        amountPaise: 195000,
        normalizedPayee: "Corner  Tea Stall!",
        refId: "UTR123",
      });
      const h2 = computeDedupHash({
        date: "2026-12-20T14:30:00Z",
        amountPaise: 195000,
        normalizedPayee: "corner tea stall",
        refId: "utr123",
      });
      expect(h1).toBe(h2);

      const { unique, duplicates } = deduplicateTransactions([
        {
          date: "2026-12-20",
          amountPaise: 195000,
          payee: "Corner Tea Stall",
          type: "EXPENSE",
          refId: "UTR123",
        },
        {
          date: "2026-12-20",
          amountPaise: 195000,
          payee: "corner  tea stall",
          type: "EXPENSE",
          refId: "utr123",
        },
        {
          date: "2026-12-21",
          amountPaise: 500000,
          payee: "Ramesh Savings Bank",
          type: "OWN_TRANSFER",
          refId: "UTR124",
        },
      ]);

      expect(unique).toHaveLength(2);
      expect(duplicates).toHaveLength(1);
      expect(duplicates[0].amountPaise).toBe(195000);
    });

    it("flags OWN_TRANSFER rows and excludes them from income & expense totals", () => {
      const rows = [
        { date: "2026-12-10", amountPaise: 3500000, payee: "Shop Draw", type: "INCOME" as const },
        { date: "2026-12-11", amountPaise: 1800000, payee: "Fresh Mart", type: "EXPENSE" as const },
        { date: "2026-12-12", amountPaise: 500000, payee: "Own Savings", type: "OWN_TRANSFER" as const },
        { date: "2026-12-13", amountPaise: 325000, payee: "Suresh", type: "UDHAAR_GIVEN" as const },
      ];

      const tagged = tagTransactionsForTotals(rows);
      expect(tagged[2].isOwnTransfer).toBe(true);
      expect(tagged[2].excludedFromTotals).toBe(true);
      expect(tagged[0].excludedFromTotals).toBe(false);

      const summary = summarizeIncomeExpense(rows);
      expect(summary).toEqual({
        incomePaise: 3500000,
        expensePaise: 1800000,
        ownTransferExcludedPaise: 500000,
        ownTransferCount: 1,
      });
    });
  });

  describe("Safe to Save worked examples", () => {
    it("Worked Example 1 (Ramesh Home): ₹22,000 - ₹12,700 - ₹4,200 = ₹5,100 Safe to Save", () => {
      const result = calculateSafeToSave({
        workspaceType: "HOME",
        availableCashPaise: 2200000, // ₹22,000 (excludes ₹3,250 uncollected udhaar)
        committedOutflows14dPaise: 1270000, // ₹12,700
        avgDailyEssentialPaise: 60000, // ₹600/day * 7 = ₹4,200
      });

      expect(result).toEqual({
        safeToSavePaise: 510000, // ₹5,100
        availableCashPaise: 2200000,
        committedOutflowsPaise: 1270000,
        operatingBufferPaise: 420000,
        shortfallPaise: 0,
      });
      expect(formatINR(result.safeToSavePaise)).toBe("₹5,100");
    });

    it("enforces HOME buffer floor of ₹2,000 (200000 paise)", () => {
      expect(
        calculateOperatingBufferPaise({
          workspaceType: "HOME",
          avgDailyEssentialPaise: 15000, // ₹150/day * 7 = ₹1,050 < ₹2,000 floor
        })
      ).toBe(200000);
    });

    it("Worked Example 2 (Ramesh Shop): ₹37,000 - ₹28,500 - ₹12,000 = ₹0 Safe to Save (shortfall ₹3,500)", () => {
      const result = calculateSafeToSave({
        workspaceType: "BUSINESS",
        availableCashPaise: 3700000, // ₹37,000
        committedOutflows14dPaise: 2850000, // ₹28,500
        avgDailyRestockPaise: 400000, // ₹4,000/day * 3 = ₹12,000
      });

      expect(result).toEqual({
        safeToSavePaise: 0,
        availableCashPaise: 3700000,
        committedOutflowsPaise: 2850000,
        operatingBufferPaise: 1200000,
        shortfallPaise: 350000, // ₹3,500
      });
      expect(formatINR(result.safeToSavePaise)).toBe("₹0");
      expect(formatINR(result.shortfallPaise)).toBe("₹3,500");
    });
  });

  describe("spending leak detector", () => {
    it("flags >= 25% spikes, >= ₹1,000 no-baseline categories, skips essentials, and calculates 1-year savings", () => {
      const leaks = detectSpendingLeaks([
        {
          category: "food_delivery",
          current30dPaise: 480000, // ₹4,800
          prior30dPaise: 260000, // ₹2,600 (+85%)
        },
        {
          category: "tea_snacks",
          current30dPaise: 195000, // ₹1,950
          prior30dPaise: 120000, // ₹1,200 (+63%)
        },
        {
          category: "gaming_apps",
          current30dPaise: 120000, // ₹1,200 with no baseline (>= ₹1,000)
          prior30dPaise: 0,
        },
        {
          category: "streaming",
          current30dPaise: 60000, // ₹600 with no baseline (< ₹1,000)
          prior30dPaise: 0,
        },
        {
          category: "movie_tickets",
          current30dPaise: 120000, // +20% (< 25% threshold)
          prior30dPaise: 100000,
        },
        {
          category: "groceries", // essential — must be ignored
          current30dPaise: 2500000,
          prior30dPaise: 1500000,
        },
      ]);

      expect(leaks.map((l) => l.category)).toEqual([
        "food_delivery",
        "tea_snacks",
        "gaming_apps",
      ]);

      // food_delivery: halve ₹4,800 -> save ₹2,400/mo * 12 = ₹28,800/yr
      expect(leaks[0]).toMatchObject({
        category: "food_delivery",
        deltaPaise: 220000,
        percentIncrease: 85,
        annualizedSavingsIfHalvedPaise: 2880000,
      });

      // tea_snacks: halve ₹1,950 -> save ₹975/mo * 12 = ₹11,700/yr
      expect(leaks[1]).toMatchObject({
        category: "tea_snacks",
        deltaPaise: 75000,
        percentIncrease: 63,
        annualizedSavingsIfHalvedPaise: 1170000,
      });

      // gaming_apps: no baseline -> percentIncrease is null
      expect(leaks[2]).toMatchObject({
        category: "gaming_apps",
        deltaPaise: 120000,
        percentIncrease: null,
        annualizedSavingsIfHalvedPaise: 720000,
      });
    });
  });

  describe("savings rate & goal completion", () => {
    it("computes monthly savings rate and safely guards zero income", () => {
      expect(
        calculateSavingsRate({ incomePaise: 3500000, expensePaise: 2475000 })
      ).toEqual({
        incomePaise: 3500000,
        expensePaise: 2475000,
        netSavingsPaise: 1025000,
        savingsRatePercent: 29.3,
      });

      expect(
        calculateSavingsRate({ incomePaise: 0, expensePaise: 500000 })
      ).toEqual({
        incomePaise: 0,
        expensePaise: 500000,
        netSavingsPaise: -500000,
        savingsRatePercent: 0,
      });
    });

    it("computes Emergency Fund goal completion (₹18,000 / ₹50,000 = 36%)", () => {
      expect(
        calculateGoalCompletion({ savedPaise: 1800000, targetPaise: 5000000 })
      ).toEqual({
        savedPaise: 1800000,
        targetPaise: 5000000,
        remainingPaise: 3200000,
        completionPercent: 36,
      });
    });
  });
});
