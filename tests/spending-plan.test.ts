import { describe, expect, it } from "vitest";
import {
  analyzeSpendingPlan,
  classifySpendingBucket,
} from "../src/lib/math";
import {
  cleanTextForTts,
  splitIntoSpeechChunks,
} from "../src/lib/sarvam/tts";

describe("Needs / Wants / Can Skip spending plan analyzer", () => {
  it("classifies everyday Indian categories into NEED, WANT, and SKIP accurately", () => {
    expect(classifySpendingBucket("rent")).toBe("NEED");
    expect(classifySpendingBucket("electricity")).toBe("NEED");
    expect(classifySpendingBucket("groceries")).toBe("NEED");
    expect(classifySpendingBucket("medical")).toBe("NEED");
    expect(classifySpendingBucket("restock")).toBe("NEED");

    expect(classifySpendingBucket("shopping")).toBe("WANT");
    expect(classifySpendingBucket("fuel_transport")).toBe("WANT");

    expect(classifySpendingBucket("food_delivery")).toBe("SKIP");
    expect(classifySpendingBucket("impulse_upi")).toBe("SKIP");
    expect(classifySpendingBucket("tea_snacks")).toBe("SKIP");
  });

  it("computes exact bucket totals, top categories, and Skip + 20% Wants savings potential", () => {
    const plan = analyzeSpendingPlan([
      { category: "rent", amountPaise: 950000, type: "EXPENSE" }, // NEED
      { category: "groceries", amountPaise: 500000, type: "EXPENSE" }, // NEED
      { category: "shopping", amountPaise: 300000, type: "EXPENSE" }, // WANT
      { category: "food_delivery", amountPaise: 250000, type: "EXPENSE" }, // SKIP
      { category: "transfer", amountPaise: 500000, type: "OWN_TRANSFER" }, // excluded!
      { category: "sales", amountPaise: 2000000, type: "INCOME" }, // excluded!
    ]);

    expect(plan.totalSpentPaise).toBe(2000000); // ₹20,000
    expect(plan.needsPaise).toBe(1450000); // ₹14,500
    expect(plan.wantsPaise).toBe(300000); // ₹3,000
    expect(plan.skipsPaise).toBe(250000); // ₹2,500

    // Skip ₹2,500 + 20% of ₹3,000 (₹600) = ₹3,100/mo -> ₹37,200/yr
    expect(plan.potentialMonthlySavingsPaise).toBe(310000);
    expect(plan.potentialAnnualSavingsPaise).toBe(3720000);
    expect(plan.topCategories[0]).toMatchObject({
      category: "rent",
      amountPaise: 950000,
      bucket: "NEED",
    });
  });
});

describe("Bulbul TTS sanitizer & sentence-boundary chunker", () => {
  it("converts ₹ to 'rupees ', strips Markdown & URLs, and chunks text <= 450 chars", () => {
    const raw =
      "### Summary\nYour **Safe to Save** is ₹5,100. Check https://example.com for details.\n" +
      "Saving ₹500 each week builds a strong cushion over one full year. ".repeat(12);

    const cleaned = cleanTextForTts(raw);
    expect(cleaned).toContain("rupees 5,100");
    expect(cleaned).not.toContain("₹");
    expect(cleaned).not.toContain("https://");
    expect(cleaned).not.toContain("**");
    expect(cleaned).not.toContain("###");

    const chunks = splitIntoSpeechChunks(cleaned, 450);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(450);
    }
  });
});
