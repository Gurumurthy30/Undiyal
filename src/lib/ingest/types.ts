import type {
  ReconciliationResult,
  SpendingLeak,
  SafeToSaveResult,
  SavingsRateResult,
  TransactionType,
  WorkspaceType,
} from "@/lib/math";

export const STATEMENT_CATEGORIES = [
  "Food & Delivery",
  "Fuel & Transport",
  "Groceries",
  "Shop Inventory",
  "Utilities & Bills",
  "Own Transfer",
  "Udhaar / Personal",
  "Other",
] as const;

export type StatementCategory = (typeof STATEMENT_CATEGORIES)[number];

export interface ParsedStatementRow {
  date: string;
  description: string;
  amountPaise: number;
  direction: "IN" | "OUT";
  refId?: string | null;
}

export interface ClassifiedStatementRow extends ParsedStatementRow {
  id: string;
  normalizedPayee: string;
  dedupHash: string;
  type: TransactionType;
  category: StatementCategory;
  workspaceType: WorkspaceType;
  isOwnTransfer: boolean;
  excludedFromTotals: boolean;
  confidence: number;
  classifiedBy: "RULE" | "MEMORY" | "PRISM" | "FALLBACK";
  needsUserTag: boolean;
}

export interface UnknownPayeeItem {
  normalizedPayee: string;
  sampleDescription: string;
  totalAmountPaise: number;
  count: number;
  suggestedCategory: StatementCategory;
  suggestedWorkspace: WorkspaceType;
  confidence: number;
}

export interface StatementProposal {
  proposalId: string;
  fileName: string;
  fileType: "csv" | "pdf";
  parserSource: "papaparse" | "sarvam-vision-v1";
  openingBalancePaise: number;
  closingBalancePaise: number;
  totalInPaise: number;
  totalOutPaise: number;
  reconciliation: ReconciliationResult;
  duplicateCount: number;
  ownTransferCount: number;
  ownTransferExcludedPaise: number;
  unknownPayees: UnknownPayeeItem[];
  rows: ClassifiedStatementRow[];
  warnings: string[];
  prismConfigured: boolean;
}

export interface ApproveIngestRequest {
  proposalId?: string;
  workspaceType?: WorkspaceType;
  openingBalancePaise?: number;
  closingBalancePaise?: number;
  rows: ClassifiedStatementRow[];
  payeeOverrides?: Array<{
    normalizedPayee: string;
    workspaceType: WorkspaceType;
    category?: StatementCategory;
  }>;
  priorCategorySpend?: Array<{
    category: string;
    prior30dPaise: number;
  }>;
}

export interface ApproveIngestResponse {
  ok: true;
  savedTo: "supabase" | "memory";
  importedCount: number;
  rememberedPayeeCount: number;
  excludedOwnTransferCount: number;
  totalIncomePaise: number;
  totalExpensePaise: number;
  safeToSave: SafeToSaveResult;
  leaks: SpendingLeak[];
  savingsRate: SavingsRateResult;
  rows: ClassifiedStatementRow[];
}

export const CATEGORY_TO_MATH_KEY: Record<StatementCategory, string> = {
  "Food & Delivery": "food_delivery",
  "Fuel & Transport": "fuel_transport",
  Groceries: "groceries",
  "Shop Inventory": "restock",
  "Utilities & Bills": "utilities",
  "Own Transfer": "transfer",
  "Udhaar / Personal": "udhaar",
  Other: "other",
};
