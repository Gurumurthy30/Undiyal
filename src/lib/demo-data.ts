/**
 * 100% synthetic "Ramesh Kirana" demo dataset mirroring `supabase/seed_demo.sql`.
 * Zero real financial data. All monetary amounts are strictly integer paise.
 */

import {
  CategorySpendSnapshot,
  TransactionType,
  WorkspaceType,
} from "@/lib/math";

export interface DemoGoal {
  id: string;
  title: string;
  savedPaise: number;
  targetPaise: number;
  targetDateLabel: string;
}

export interface DemoUdhaar {
  payeeName: string;
  amountPaise: number;
  daysOverdue: number;
  note: string;
}

export interface DemoOutflowItem {
  title: string;
  amountPaise: number;
  dueInDays: number;
}

export interface DemoDailyCashflow {
  day: string;
  inflowPaise: number;
  outflowPaise: number;
}

export interface DemoLedgerEntry {
  id: string;
  dateLabel: string;
  payee: string;
  category: string;
  type: TransactionType;
  amountPaise: number;
  mode: string;
}

export interface DemoRecentThread {
  id: string;
  title: string;
  prompt: string;
  timeAgo: string;
}

export interface DemoWorkspaceSnapshot {
  type: WorkspaceType;
  label: string;
  name: string;
  availableCashPaise: number;
  pendingUdhaarPaise: number;
  committedOutflows14dPaise: number;
  avgDailyEssentialPaise?: number;
  avgDailyRestockPaise?: number;
  monthlyIncomePaise: number;
  monthlyExpensePaise: number;
  outflows: DemoOutflowItem[];
  goal: DemoGoal;
  overdueUdhaar: DemoUdhaar | null;
  categorySpend: CategorySpendSnapshot[];
  dailyCashflow7d: DemoDailyCashflow[];
  recentLedger: DemoLedgerEntry[];
  recentThreads: DemoRecentThread[];
}

export const DEMO_WORKSPACES: Record<WorkspaceType, DemoWorkspaceSnapshot> = {
  HOME: {
    type: "HOME",
    label: "Personal",
    name: "Ramesh Home",
    availableCashPaise: 2200000, // ₹22,000 (excludes pending udhaar)
    pendingUdhaarPaise: 325000, // ₹3,250 overdue from Suresh (excluded from cash)
    committedOutflows14dPaise: 1270000, // ₹12,700
    avgDailyEssentialPaise: 60000, // ₹600/day * 7 = ₹4,200 buffer
    monthlyIncomePaise: 3500000, // ₹35,000
    monthlyExpensePaise: 2475000, // ₹24,750 (29.3% savings rate)
    outflows: [
      { title: "House Rent", amountPaise: 950000, dueInDays: 5 },
      { title: "Electricity Bill", amountPaise: 180000, dueInDays: 8 },
      { title: "Mobile & Fiber", amountPaise: 140000, dueInDays: 11 },
    ],
    goal: {
      id: "goal-emergency",
      title: "Emergency Fund",
      savedPaise: 1800000, // ₹18,000
      targetPaise: 5000000, // ₹50,000
      targetDateLabel: "6 mo target",
    },
    overdueUdhaar: {
      payeeName: "Suresh",
      amountPaise: 325000, // ₹3,250
      daysOverdue: 8,
      note: "Promised settlement last week",
    },
    categorySpend: [
      {
        category: "food_delivery",
        current30dPaise: 480000, // ₹4,800
        prior30dPaise: 260000, // ₹2,600
      },
      {
        category: "tea_snacks",
        current30dPaise: 195000, // ₹1,950
        prior30dPaise: 120000, // ₹1,200
      },
      {
        category: "groceries",
        current30dPaise: 1800000, // essential — ignored by leak detector
        prior30dPaise: 1500000,
      },
    ],
    dailyCashflow7d: [
      { day: "Mon", inflowPaise: 180000, outflowPaise: 95000 },
      { day: "Tue", inflowPaise: 120000, outflowPaise: 110000 },
      { day: "Wed", inflowPaise: 165000, outflowPaise: 72000 },
      { day: "Thu", inflowPaise: 110000, outflowPaise: 148000 },
      { day: "Fri", inflowPaise: 220000, outflowPaise: 105000 },
      { day: "Sat", inflowPaise: 190000, outflowPaise: 132000 },
      { day: "Sun", inflowPaise: 140000, outflowPaise: 64000 },
    ],
    recentLedger: [
      {
        id: "tx-h-1",
        dateLabel: "21 Dec",
        payee: "QuickBite Delivery",
        category: "food_delivery",
        type: "EXPENSE",
        amountPaise: 190000,
        mode: "UPI",
      },
      {
        id: "tx-h-2",
        dateLabel: "20 Dec",
        payee: "Corner Tea Stall",
        category: "tea_snacks",
        type: "EXPENSE",
        amountPaise: 195000,
        mode: "UPI",
      },
      {
        id: "tx-h-3",
        dateLabel: "18 Dec",
        payee: "Ramesh Savings Bank",
        category: "transfer",
        type: "OWN_TRANSFER",
        amountPaise: 500000,
        mode: "UPI",
      },
      {
        id: "tx-h-4",
        dateLabel: "15 Dec",
        payee: "Fresh Mart Groceries",
        category: "groceries",
        type: "EXPENSE",
        amountPaise: 1800000,
        mode: "UPI",
      },
      {
        id: "tx-h-5",
        dateLabel: "05 Dec",
        payee: "Monthly Household Draw",
        category: "salary_draw",
        type: "INCOME",
        amountPaise: 3500000,
        mode: "Bank",
      },
    ],
    recentThreads: [
      {
        id: "th-1",
        title: "December Safe-to-Save check",
        prompt: "Break down my Safe to Save Today and explain the buffer clearly.",
        timeAgo: "2h ago",
      },
      {
        id: "th-2",
        title: "Food delivery spike audit",
        prompt: "Which non-essential categories are leaking money this month?",
        timeAgo: "Yesterday",
      },
      {
        id: "th-3",
        title: "Rent & electricity prep",
        prompt: "Summarize my upcoming 14-day committed outflows.",
        timeAgo: "3d ago",
      },
    ],
  },
  BUSINESS: {
    type: "BUSINESS",
    label: "Shop",
    name: "Ramesh Kirana",
    availableCashPaise: 3700000, // ₹37,000
    pendingUdhaarPaise: 325000, // ₹3,250 overdue from Suresh
    committedOutflows14dPaise: 2850000, // ₹28,500
    avgDailyRestockPaise: 400000, // ₹4,000/day * 3 = ₹12,000 buffer
    monthlyIncomePaise: 14200000, // ₹1,42,000
    monthlyExpensePaise: 12000000, // ₹1,20,000 (15.5% margin)
    outflows: [
      { title: "Wholesale Restock Invoice", amountPaise: 2100000, dueInDays: 3 },
      { title: "Shop Rent", amountPaise: 600000, dueInDays: 6 },
      { title: "Power & Cold Storage", amountPaise: 150000, dueInDays: 10 },
    ],
    goal: {
      id: "goal-restock-buffer",
      title: "Restock Reserve",
      savedPaise: 1800000, // ₹18,000
      targetPaise: 5000000, // ₹50,000
      targetDateLabel: "Festival buffer",
    },
    overdueUdhaar: {
      payeeName: "Suresh",
      amountPaise: 325000, // ₹3,250
      daysOverdue: 8,
      note: "Credit groceries bill — Kirana counter",
    },
    categorySpend: [
      {
        category: "food_delivery",
        current30dPaise: 480000,
        prior30dPaise: 260000,
      },
      {
        category: "tea_snacks",
        current30dPaise: 195000,
        prior30dPaise: 120000,
      },
    ],
    dailyCashflow7d: [
      { day: "Mon", inflowPaise: 620000, outflowPaise: 480000 },
      { day: "Tue", inflowPaise: 540000, outflowPaise: 610000 },
      { day: "Wed", inflowPaise: 710000, outflowPaise: 495000 },
      { day: "Thu", inflowPaise: 650000, outflowPaise: 580000 },
      { day: "Fri", inflowPaise: 820000, outflowPaise: 690000 },
      { day: "Sat", inflowPaise: 940000, outflowPaise: 720000 },
      { day: "Sun", inflowPaise: 760000, outflowPaise: 510000 },
    ],
    recentLedger: [
      {
        id: "tx-b-1",
        dateLabel: "22 Dec",
        payee: "Shop Counter Sales",
        category: "sales",
        type: "INCOME",
        amountPaise: 14200000,
        mode: "UPI",
      },
      {
        id: "tx-b-2",
        dateLabel: "19 Dec",
        payee: "Annamalai Wholesale",
        category: "restock",
        type: "EXPENSE",
        amountPaise: 12000000,
        mode: "Bank",
      },
      {
        id: "tx-b-3",
        dateLabel: "07 Dec",
        payee: "Suresh",
        category: "udhaar",
        type: "UDHAAR_GIVEN",
        amountPaise: 325000,
        mode: "Cash",
      },
    ],
    recentThreads: [
      {
        id: "th-b-1",
        title: "Restock shortfall analysis",
        prompt: "Why is my Shop Safe to Save ₹0 and how do I close the ₹3,500 shortfall?",
        timeAgo: "1h ago",
      },
      {
        id: "th-b-2",
        title: "Suresh udhaar follow-up",
        prompt: "Draft a polite, respectful reminder message to Suresh for his overdue ₹3,250 udhaar.",
        timeAgo: "Yesterday",
      },
    ],
  },
};
