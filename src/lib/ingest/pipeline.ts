/**
 * Shared deterministic statement ingestion pipeline.
 * Runs dedup -> bank-ledger reconciliation -> payee memory -> rule map -> Sarvam Prism.
 * NEVER mutates the ledger: strictly returns a pending `StatementProposal`.
 */

import crypto from "node:crypto";
import { lookupPayeeMemory } from "@/lib/ingest/payeeMemory";
import type {
  ClassifiedStatementRow,
  ParsedStatementRow,
  StatementProposal,
  UnknownPayeeItem,
} from "@/lib/ingest/types";
import {
  computeDedupHash,
  deduplicateTransactions,
  normalizePayee,
  verifyReconciliation,
} from "@/lib/math";
import {
  classifyByDeterministicRule,
  classifyWithPrism,
} from "@/lib/sarvam/prism";

export async function buildStatementProposal(input: {
  fileName: string;
  fileType: "csv" | "pdf";
  parserSource: "papaparse" | "sarvam-vision-v1";
  rawRows: ParsedStatementRow[];
  openingBalancePaise: number;
  closingBalancePaise: number;
  warnings?: string[];
  skipRemotePrism?: boolean;
}): Promise<StatementProposal> {
  const warnings = [...(input.warnings ?? [])];

  // 1. Deterministic deduplication using date + amountPaise + normalizedPayee + refId
  const dedupInputs = input.rawRows.map((row) => ({
    ...row,
    payee: row.description,
    type: row.direction === "IN" ? ("INCOME" as const) : ("EXPENSE" as const),
  }));

  const { unique, duplicates } = deduplicateTransactions(dedupInputs);
  const duplicateCount = duplicates.length;

  // 2. Reconcile strictly on unique bank-ledger cash movements (Opening + In - Out === Closing)
  let totalInPaise = 0;
  let totalOutPaise = 0;
  for (const row of unique) {
    if (row.direction === "IN") {
      totalInPaise += row.amountPaise;
    } else {
      totalOutPaise += row.amountPaise;
    }
  }

  const reconciliation = verifyReconciliation({
    openingBalancePaise: input.openingBalancePaise,
    totalInPaise,
    totalOutPaise,
    closingBalancePaise: input.closingBalancePaise,
  });

  // 3. Classify payees: memory -> deterministic rules -> Sarvam Prism (for unknown payees only)
  const classifiedRows: ClassifiedStatementRow[] = [];
  let prismConfigured = Boolean(process.env.SARVAM_API_KEY?.trim());
  let ownTransferCount = 0;
  let ownTransferExcludedPaise = 0;

  for (let i = 0; i < unique.length; i += 1) {
    const row = unique[i];
    const normalized = normalizePayee(row.description);
    const dedupHash = computeDedupHash({
      date: row.date,
      amountPaise: row.amountPaise,
      normalizedPayee: normalized,
      refId: row.refId,
    });

    // 3a. Payee memory check
    const memoryHit = await lookupPayeeMemory(normalized);
    let classification: Omit<ClassifiedStatementRow, keyof ParsedStatementRow | "id" | "normalizedPayee" | "dedupHash" | "isOwnTransfer" | "excludedFromTotals">;

    if (memoryHit) {
      const type = memoryHit.isOwnAccount
        ? "OWN_TRANSFER"
        : row.direction === "IN"
          ? "INCOME"
          : "EXPENSE";
      classification = {
        type,
        category: memoryHit.category,
        workspaceType: memoryHit.workspaceType,
        confidence: 1,
        classifiedBy: "MEMORY",
        needsUserTag: false,
      };
    } else {
      // 3b. Fast deterministic keyword rule map
      const ruleHit = classifyByDeterministicRule(row.description, row.direction);
      if (ruleHit) {
        classification = {
          type: ruleHit.type,
          category: ruleHit.category,
          workspaceType: ruleHit.workspaceType,
          confidence: ruleHit.confidence,
          classifiedBy: ruleHit.classifiedBy,
          needsUserTag: ruleHit.needsUserTag,
        };
      } else if (input.skipRemotePrism) {
        classification = {
          type: row.direction === "IN" ? "INCOME" : "EXPENSE",
          category: "Other",
          workspaceType: "HOME",
          confidence: 0.4,
          classifiedBy: "FALLBACK",
          needsUserTag: true,
        };
      } else {
        // 3c. Call Sarvam Prism for genuinely unknown payee
        const prismRes = await classifyWithPrism(row.description, row.direction);
        prismConfigured = prismRes.prismConfigured;
        classification = {
          type: prismRes.result.type,
          category: prismRes.result.category,
          workspaceType: prismRes.result.workspaceType,
          confidence: prismRes.result.confidence,
          classifiedBy: prismRes.result.classifiedBy,
          needsUserTag: prismRes.result.needsUserTag,
        };
      }
    }

    const isOwnTransfer = classification.type === "OWN_TRANSFER";
    if (isOwnTransfer) {
      ownTransferCount += 1;
      ownTransferExcludedPaise += row.amountPaise;
    }

    classifiedRows.push({
      id: `row-${i + 1}-${dedupHash.slice(0, 8)}`,
      date: row.date,
      description: row.description,
      amountPaise: row.amountPaise,
      direction: row.direction,
      refId: row.refId ?? null,
      normalizedPayee: normalized,
      dedupHash,
      type: classification.type,
      category: classification.category,
      workspaceType: classification.workspaceType,
      isOwnTransfer,
      excludedFromTotals: isOwnTransfer,
      confidence: classification.confidence,
      classifiedBy: classification.classifiedBy,
      needsUserTag: classification.needsUserTag,
    });
  }

  // 4. Aggregate unknown payees (confidence < 0.75) for 1-click user tagging
  const unknownMap = new Map<string, UnknownPayeeItem>();
  for (const row of classifiedRows) {
    if (!row.needsUserTag) continue;
    const existing = unknownMap.get(row.normalizedPayee);
    if (existing) {
      existing.totalAmountPaise += row.amountPaise;
      existing.count += 1;
    } else {
      unknownMap.set(row.normalizedPayee, {
        normalizedPayee: row.normalizedPayee,
        sampleDescription: row.description,
        totalAmountPaise: row.amountPaise,
        count: 1,
        suggestedCategory: row.category,
        suggestedWorkspace: row.workspaceType,
        confidence: row.confidence,
      });
    }
  }

  return {
    proposalId: crypto.randomUUID(),
    fileName: input.fileName,
    fileType: input.fileType,
    parserSource: input.parserSource,
    openingBalancePaise: input.openingBalancePaise,
    closingBalancePaise: input.closingBalancePaise,
    totalInPaise,
    totalOutPaise,
    reconciliation,
    duplicateCount,
    ownTransferCount,
    ownTransferExcludedPaise,
    unknownPayees: Array.from(unknownMap.values()),
    rows: classifiedRows,
    warnings,
    prismConfigured,
  };
}
