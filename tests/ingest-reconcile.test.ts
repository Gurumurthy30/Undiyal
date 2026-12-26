import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { parseCsvStatement, parseRupeesToPaise } from "../src/lib/ingest/csv";
import {
  clearLocalPayeeMemory,
  rememberPayeeLocal,
} from "../src/lib/ingest/payeeMemory";
import { buildStatementProposal } from "../src/lib/ingest/pipeline";
import { summarizeIncomeExpense } from "../src/lib/math";
import { isEncryptedPdf } from "../src/lib/sarvam/vision";

describe("Day 2 statement ingestion & reconciliation pipeline", () => {
  beforeEach(() => {
    clearLocalPayeeMemory();
  });

  it("parses INR strings to integer paise strictly without floating-point drift", () => {
    expect(parseRupeesToPaise("22000.00")).toBe(2200000);
    expect(parseRupeesToPaise("₹1,450.50")).toBe(145050);
    expect(parseRupeesToPaise("100.5")).toBe(10050);
    expect(parseRupeesToPaise("500")).toBe(50000);
    expect(parseRupeesToPaise("0.05")).toBe(5);
    expect(parseRupeesToPaise("")).toBeNull();
    expect(parseRupeesToPaise("-")).toBeNull();
  });

  it("parses ramesh_dec2026_sample.csv cleanly with opening & closing balances", () => {
    const csvPath = path.join(
      process.cwd(),
      "tests",
      "fixtures",
      "ramesh_dec2026_sample.csv"
    );
    const csvText = fs.readFileSync(csvPath, "utf8");
    const parsed = parseCsvStatement(csvText);

    expect(parsed.rows).toHaveLength(12);
    expect(parsed.openingBalancePaise).toBe(2200000); // ₹22,000
    expect(parsed.closingBalancePaise).toBe(1620000); // ₹16,200
  });

  it("removes duplicate row, excludes OWN_TRANSFER, reconciles exact paise, and flags unknown payees", async () => {
    const csvPath = path.join(
      process.cwd(),
      "tests",
      "fixtures",
      "ramesh_dec2026_sample.csv"
    );
    const csvText = fs.readFileSync(csvPath, "utf8");
    const parsed = parseCsvStatement(csvText);

    const proposal = await buildStatementProposal({
      fileName: "ramesh_dec2026_sample.csv",
      fileType: "csv",
      parserSource: "papaparse",
      rawRows: parsed.rows,
      openingBalancePaise: parsed.openingBalancePaise,
      closingBalancePaise: parsed.closingBalancePaise,
      warnings: parsed.warnings,
      skipRemotePrism: true,
    });

    // Exact dedup & reconciliation checks
    expect(proposal.rows).toHaveLength(11);
    expect(proposal.duplicateCount).toBe(1);
    expect(proposal.totalInPaise).toBe(1850000); // ₹18,500
    expect(proposal.totalOutPaise).toBe(2430000); // ₹24,300
    expect(proposal.reconciliation).toEqual({ matched: true, diffPaise: 0 });

    // Own transfer excluded from income/expense summaries
    expect(proposal.ownTransferCount).toBe(1);
    expect(proposal.ownTransferExcludedPaise).toBe(500000); // ₹5,000

    const pnlSummary = summarizeIncomeExpense(
      proposal.rows.map((r) => ({
        date: r.date,
        amountPaise: r.amountPaise,
        payee: r.normalizedPayee,
        type: r.type,
        refId: r.refId,
      }))
    );
    expect(pnlSummary.incomePaise).toBe(1850000);
    expect(pnlSummary.expensePaise).toBe(1930000); // ₹24,300 - ₹5,000 self transfer
    expect(pnlSummary.ownTransferExcludedPaise).toBe(500000);

    // Deterministic keyword rules caught known payees cleanly
    const swiggyTotal = proposal.rows
      .filter((r) => r.category === "Food & Delivery")
      .reduce((acc, r) => acc + r.amountPaise, 0);
    expect(swiggyTotal).toBe(480000); // ₹1,450 + ₹1,850 + ₹1,500 (deduplicated)

    const wholesaleRow = proposal.rows.find((r) =>
      r.description.includes("SRI MURUGAN TRADERS")
    );
    expect(wholesaleRow?.category).toBe("Shop Inventory");
    expect(wholesaleRow?.workspaceType).toBe("BUSINESS");

    // Unknown payees flagged for quick Personal vs Shop tagging
    const unknownNames = proposal.unknownPayees.map((u) => u.normalizedPayee);
    expect(unknownNames).toEqual(
      expect.arrayContaining(["balaji agencies", "kaveri enterprises"])
    );
  });

  it("remembers tagged unknown payees via payee memory on subsequent imports", async () => {
    rememberPayeeLocal({
      normalizedPayee: "balaji agencies",
      workspaceType: "BUSINESS",
      category: "Shop Inventory",
    });

    const csvPath = path.join(
      process.cwd(),
      "tests",
      "fixtures",
      "ramesh_dec2026_sample.csv"
    );
    const csvText = fs.readFileSync(csvPath, "utf8");
    const parsed = parseCsvStatement(csvText);

    const proposal = await buildStatementProposal({
      fileName: "ramesh_dec2026_sample.csv",
      fileType: "csv",
      parserSource: "papaparse",
      rawRows: parsed.rows,
      openingBalancePaise: parsed.openingBalancePaise,
      closingBalancePaise: parsed.closingBalancePaise,
      skipRemotePrism: true,
    });

    const balaji = proposal.rows.find(
      (r) => r.normalizedPayee === "balaji agencies"
    );
    expect(balaji?.workspaceType).toBe("BUSINESS");
    expect(balaji?.classifiedBy).toBe("MEMORY");
    expect(balaji?.needsUserTag).toBe(false);
    expect(
      proposal.unknownPayees.some((u) => u.normalizedPayee === "balaji agencies")
    ).toBe(false);
  });

  it("detects encrypted PDFs safely without attempting decryption", () => {
    const encryptedBytes = new TextEncoder().encode(
      "%PDF-1.7\n1 0 obj << /Filter /Standard /Encrypt 2 0 R >> endobj"
    );
    const plainBytes = new TextEncoder().encode(
      "%PDF-1.7\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj"
    );

    expect(isEncryptedPdf(encryptedBytes)).toBe(true);
    expect(isEncryptedPdf(plainBytes)).toBe(false);
  });
});
