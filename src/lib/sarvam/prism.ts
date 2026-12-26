/**
 * Fast deterministic payee rule-map + Sarvam Prism (`sarvam-prism`) classifier.
 * Uses `POST https://api.sarvam.ai/v2/systemone` with `api-subscription-key`.
 * Strictly NO third-party AI SDKs.
 */

import type { StatementCategory } from "@/lib/ingest/types";
import { STATEMENT_CATEGORIES } from "@/lib/ingest/types";
import type { TransactionType, WorkspaceType } from "@/lib/math";

export const SARVAM_PRISM_ENDPOINT = "https://api.sarvam.ai/v2/systemone";
export const SARVAM_PRISM_MODEL = "sarvam-prism";
export const PRISM_CONFIDENCE_THRESHOLD = 0.75;

export interface ClassificationResult {
  category: StatementCategory;
  workspaceType: WorkspaceType;
  type: TransactionType;
  confidence: number;
  classifiedBy: "RULE" | "PRISM" | "FALLBACK";
  needsUserTag: boolean;
}

interface RuleEntry {
  pattern: RegExp;
  category: StatementCategory;
  workspaceType: WorkspaceType;
  isOwnTransfer?: boolean;
  isUdhaar?: boolean;
}

/**
 * Deterministic keyword rules checked BEFORE calling Sarvam Prism
 * so common Indian payees incur zero API latency or cost.
 */
const DETERMINISTIC_RULES: RuleEntry[] = [
  {
    pattern:
      /\b(self\s*transfer|own\s*transfer|own\s*account|internal\s*transfer|to\s*self|ramesh\s*savings)\b/i,
    category: "Own Transfer",
    workspaceType: "HOME",
    isOwnTransfer: true,
  },
  {
    pattern: /\b(swiggy|zomato|eatsure|dominos|kfc|mcdonald|quickbite|tea\s*stall|bakery|cafe|restaurant|hotel)\b/i,
    category: "Food & Delivery",
    workspaceType: "HOME",
  },
  {
    pattern: /\b(hpcl|bpcl|iocl|indian\s*oil|bharat\s*petroleum|petrol|diesel|fuel|shell|uber|ola|rapido|metro|irctc)\b/i,
    category: "Fuel & Transport",
    workspaceType: "HOME",
  },
  {
    pattern: /\b(fresh\s*mart|dmart|bigbasket|blinkit|zepto|grocer|vegetable|super\s*market|reliance\s*smart|milk)\b/i,
    category: "Groceries",
    workspaceType: "HOME",
  },
  {
    pattern: /\b(wholesale|traders|distributors|kirana\s*stock|annamalai|restock|sri\s*murugan\s*traders|inventory|supplier)\b/i,
    category: "Shop Inventory",
    workspaceType: "BUSINESS",
  },
  {
    pattern: /\b(tneb|eb\s*bill|electricity|bescom|water|broadband|fiber|airtel|jio|vi\s|recharge|rent|gas\s*bill|indane|bharat\s*gas)\b/i,
    category: "Utilities & Bills",
    workspaceType: "HOME",
  },
  {
    pattern: /\b(udhaar|hand\s*loan|borrowed|repay|credit\s*given)\b/i,
    category: "Udhaar / Personal",
    workspaceType: "HOME",
    isUdhaar: true,
  },
];

/**
 * Checks the deterministic keyword rules first. Returns null if genuinely unknown.
 */
export function classifyByDeterministicRule(
  description: string,
  direction: "IN" | "OUT"
): ClassificationResult | null {
  const clean = description.trim();

  // Household draws / shop sales incoming credits are high-confidence income
  if (direction === "IN" && /\b(salary|household\s*draw|counter\s*sales|shop\s*sales|payout|settlement)\b/i.test(clean)) {
    return {
      category: /\b(shop|counter|sales)\b/i.test(clean) ? "Shop Inventory" : "Other",
      workspaceType: /\b(shop|counter|sales)\b/i.test(clean) ? "BUSINESS" : "HOME",
      type: "INCOME",
      confidence: 0.96,
      classifiedBy: "RULE",
      needsUserTag: false,
    };
  }

  for (const rule of DETERMINISTIC_RULES) {
    if (rule.pattern.test(clean)) {
      let type: TransactionType = direction === "IN" ? "INCOME" : "EXPENSE";
      if (rule.isOwnTransfer) {
        type = "OWN_TRANSFER";
      } else if (rule.isUdhaar) {
        type = direction === "IN" ? "REPAYMENT" : "UDHAAR_GIVEN";
      }

      return {
        category: rule.category,
        workspaceType: rule.workspaceType,
        type,
        confidence: 0.95,
        classifiedBy: "RULE",
        needsUserTag: false,
      };
    }
  }

  return null;
}

interface PrismResponse {
  answers?: {
    category?: {
      choice?: string;
      probabilities?: Record<string, number>;
    };
    workspace?: {
      choice?: string;
      probabilities?: Record<string, number>;
    };
  };
}

/**
 * Calls Sarvam Prism (`POST /v2/systemone`) to classify an unknown payee description.
 * Gracefully falls back with `needsUserTag: true` if SARVAM_API_KEY is unset or Prism fails.
 */
export async function classifyWithPrism(
  description: string,
  direction: "IN" | "OUT"
): Promise<{ result: ClassificationResult; prismConfigured: boolean }> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();

  if (!apiKey) {
    return {
      prismConfigured: false,
      result: {
        category: "Other",
        workspaceType: "HOME",
        type: direction === "IN" ? "INCOME" : "EXPENSE",
        confidence: 0.4,
        classifiedBy: "FALLBACK",
        needsUserTag: true,
      },
    };
  }

  try {
    const response = await fetch(SARVAM_PRISM_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: SARVAM_PRISM_MODEL,
        state: `Indian bank/UPI statement row. Direction: ${direction}. Description: ${description}`,
        questions: {
          category: {
            type: "choice",
            instructions: "Classify this payee description into the single best money category.",
            criteria: {
              "Food & Delivery": "Restaurants, Swiggy, Zomato, tea stalls, bakeries, snacks",
              "Fuel & Transport": "Petrol pumps, fuel, auto, cab, metro, bus, train",
              Groceries: "Supermarkets, vegetables, milk, household provisions",
              "Shop Inventory": "Wholesale traders, kirana restock, suppliers, distributors",
              "Utilities & Bills": "Electricity, rent, mobile recharge, broadband, gas, water",
              "Own Transfer": "Self transfer between the user's own bank or savings accounts",
              "Udhaar / Personal": "Personal credit given, hand loans, or friend/customer repayments",
              Other: "Ambiguous, generic merchant, or unclassifiable description",
            },
          },
          workspace: {
            type: "choice",
            instructions: "Does this belong to Personal (HOME) or Shop/Business (BUSINESS)?",
            criteria: {
              HOME: "Household, family, personal food, groceries, commute, home bills",
              BUSINESS: "Kirana shop wholesale inventory, suppliers, commercial rent, store operations",
            },
          },
        },
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        prismConfigured: true,
        result: {
          category: "Other",
          workspaceType: "HOME",
          type: direction === "IN" ? "INCOME" : "EXPENSE",
          confidence: 0.45,
          classifiedBy: "FALLBACK",
          needsUserTag: true,
        },
      };
    }

    const data = (await response.json().catch(() => null)) as PrismResponse | null;
    const catAnswer = data?.answers?.category;
    const wsAnswer = data?.answers?.workspace;

    const rawCategory = catAnswer?.choice ?? "Other";
    const category: StatementCategory = STATEMENT_CATEGORIES.includes(
      rawCategory as StatementCategory
    )
      ? (rawCategory as StatementCategory)
      : "Other";

    const catProb = catAnswer?.probabilities?.[rawCategory] ?? 0.5;
    const rawWorkspace = wsAnswer?.choice === "BUSINESS" ? "BUSINESS" : "HOME";
    const wsProb = wsAnswer?.probabilities?.[rawWorkspace] ?? 0.5;

    // Conservative confidence: use the minimum of category & workspace confidence
    const confidence = Math.round(Math.min(catProb, wsProb) * 100) / 100;

    let type: TransactionType = direction === "IN" ? "INCOME" : "EXPENSE";
    if (category === "Own Transfer") {
      type = "OWN_TRANSFER";
    } else if (category === "Udhaar / Personal") {
      type = direction === "IN" ? "REPAYMENT" : "UDHAAR_GIVEN";
    }

    return {
      prismConfigured: true,
      result: {
        category,
        workspaceType: rawWorkspace,
        type,
        confidence,
        classifiedBy: "PRISM",
        needsUserTag: confidence < PRISM_CONFIDENCE_THRESHOLD,
      },
    };
  } catch {
    return {
      prismConfigured: true,
      result: {
        category: "Other",
        workspaceType: "HOME",
        type: direction === "IN" ? "INCOME" : "EXPENSE",
        confidence: 0.4,
        classifiedBy: "FALLBACK",
        needsUserTag: true,
      },
    };
  }
}
