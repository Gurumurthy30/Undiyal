/**
 * 100% synthetic 30-day "Ramesh Kirana" demo dataset mirroring `supabase/seed_demo.sql`.
 * Zero real financial data. All monetary amounts are strictly integer paise.
 * Dates are computed dynamically relative to today so 3D / 7D / 30D plots stay rich.
 */

import type {
  CategorySpendSnapshot,
  DebtRecord,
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
  id?: string;
  payeeName: string;
  amountPaise: number;
  daysOverdue: number;
  status?: "OVERDUE" | "DUE_SOON" | "PARTIAL";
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
  isoDate?: string;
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
  udhaarList?: DemoUdhaar[];
  categorySpend: CategorySpendSnapshot[];
  dailyCashflow7d: DemoDailyCashflow[];
  recentLedger: DemoLedgerEntry[];
  recentThreads: DemoRecentThread[];
}

function daysAgoIso(days: number): string {
  const d = new Date(Date.now() - days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function daysAgoLabel(days: number): string {
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return daysAgoIso(days);
}

export const DEMO_UDHAAR_ENTRIES: DemoUdhaar[] = [
  {
    id: "ud-suresh",
    payeeName: "Suresh",
    amountPaise: 325000, // ₹3,250 overdue
    daysOverdue: 8,
    status: "OVERDUE",
    note: "Monthly kirana credit — promised settlement last week",
  },
  {
    id: "ud-karthik",
    payeeName: "Karthik",
    amountPaise: 140000, // ₹1,400 due soon
    daysOverdue: 0,
    status: "DUE_SOON",
    note: "Festival provision pack — due in 2 days",
  },
  {
    id: "ud-priya",
    payeeName: "Priya",
    amountPaise: 80000, // ₹800 remaining (₹400 paid of ₹1,200)
    daysOverdue: 2,
    status: "PARTIAL",
    note: "Partial paid (₹400 received of ₹1,200)",
  },
];

export const DEMO_DEBTS: DebtRecord[] = [
  {
    id: "demo-debt-local",
    direction: "BORROWED",
    lenderOrBorrowerName: "Kaveri Finance (Local Lender)",
    principalPaise: 4000000, // ₹40,000
    annualInterestRatePct: 24, // 2% per month
    interestRateUnit: "MONTH",
    displayInterestRatePct: 2,
    totalTermsMonths: 12,
    termsAlreadyPaid: 1,
    startDate: daysAgoIso(95),
    notes: "Shop deep-freezer repair · 1 skipped month + 1 interest-only payment",
    payments: [
      {
        id: "demo-pay-1",
        date: daysAgoIso(62),
        amountPaise: 80000, // ₹800 interest-only
        paymentType: "INTEREST_ONLY",
        note: "Interest paid for Month 1",
      },
      // Skipped Month 2 intentionally so UI shows pending interest warning!
    ],
  },
  {
    id: "demo-debt-gold",
    direction: "BORROWED",
    lenderOrBorrowerName: "Indian Bank Gold Loan",
    principalPaise: 7500000, // ₹75,000
    annualInterestRatePct: 11,
    interestRateUnit: "YEAR",
    displayInterestRatePct: 11,
    totalTermsMonths: 18,
    termsAlreadyPaid: 2,
    startDate: daysAgoIso(120),
    notes: "Irregular lump-sum repayments from festival sales",
    payments: [
      {
        id: "demo-pay-g1",
        date: daysAgoIso(85),
        amountPaise: 1200000, // ₹12,000 mixed
        paymentType: "MIXED",
        note: "Lump sum after festival week",
      },
      {
        id: "demo-pay-g2",
        date: daysAgoIso(32),
        amountPaise: 950000, // ₹9,500 mixed
        paymentType: "MIXED",
        note: "Irregular surplus payment",
      },
    ],
  },
];

export const DEMO_WORKSPACES: Record<WorkspaceType, DemoWorkspaceSnapshot> = {
  HOME: {
    type: "HOME",
    label: "Personal",
    name: "Ramesh Home",
    availableCashPaise: 2200000, // ₹22,000 (excludes pending udhaar)
    pendingUdhaarPaise: 545000, // ₹3,250 + ₹1,400 + ₹800 = ₹5,450
    committedOutflows14dPaise: 1270000, // ₹12,700
    avgDailyEssentialPaise: 60000, // ₹600/day * 7 = ₹4,200 buffer
    monthlyIncomePaise: 3500000, // ₹35,000
    monthlyExpensePaise: 2475000, // ₹24,750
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
    overdueUdhaar: DEMO_UDHAAR_ENTRIES[0],
    udhaarList: DEMO_UDHAAR_ENTRIES,
    categorySpend: [
      { category: "food_delivery", current30dPaise: 480000, prior30dPaise: 260000 },
      { category: "tea_snacks", current30dPaise: 195000, prior30dPaise: 120000 },
      { category: "impulse_upi", current30dPaise: 145000, prior30dPaise: 60000 },
      { category: "groceries", current30dPaise: 620000, prior30dPaise: 590000 },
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
      // Last 3 days (3D rich view)
      { id: "tx-h-01", dateLabel: daysAgoLabel(0), isoDate: daysAgoIso(0), payee: "Swiggy Late Dinner", category: "food_delivery", type: "EXPENSE", amountPaise: 78000, mode: "UPI" },
      { id: "tx-h-02", dateLabel: daysAgoLabel(1), isoDate: daysAgoIso(1), payee: "Corner Tea & Bakery", category: "tea_snacks", type: "EXPENSE", amountPaise: 32000, mode: "CASH" },
      { id: "tx-h-03", dateLabel: daysAgoLabel(1), isoDate: daysAgoIso(1), payee: "Fresh Mart Vegetables", category: "groceries", type: "EXPENSE", amountPaise: 115000, mode: "UPI" },
      { id: "tx-h-04", dateLabel: daysAgoLabel(2), isoDate: daysAgoIso(2), payee: "Weekly Household Draw", category: "salary_draw", type: "INCOME", amountPaise: 900000, mode: "UPI" },
      { id: "tx-h-05", dateLabel: daysAgoLabel(2), isoDate: daysAgoIso(2), payee: "HPCL Petrol Bunk", category: "fuel_transport", type: "EXPENSE", amountPaise: 60000, mode: "UPI" },
      // 4–7 days ago (7D rich view)
      { id: "tx-h-06", dateLabel: daysAgoLabel(3), isoDate: daysAgoIso(3), payee: "Zomato Weekend Order", category: "food_delivery", type: "EXPENSE", amountPaise: 112000, mode: "UPI" },
      { id: "tx-h-07", dateLabel: daysAgoLabel(4), isoDate: daysAgoIso(4), payee: "Ramesh Savings Bank", category: "transfer", type: "OWN_TRANSFER", amountPaise: 500000, mode: "UPI" },
      { id: "tx-h-08", dateLabel: daysAgoLabel(5), isoDate: daysAgoIso(5), payee: "Impulse Flash Deal", category: "impulse_upi", type: "EXPENSE", amountPaise: 85000, mode: "UPI" },
      { id: "tx-h-09", dateLabel: daysAgoLabel(6), isoDate: daysAgoIso(6), payee: "Pharmacy Medicines", category: "medical", type: "EXPENSE", amountPaise: 64000, mode: "CASH" },
      { id: "tx-h-10", dateLabel: daysAgoLabel(6), isoDate: daysAgoIso(6), payee: "Swiggy Lunch Combo", category: "food_delivery", type: "EXPENSE", amountPaise: 89000, mode: "UPI" },
      // 8–30 days ago (30D rich view)
      { id: "tx-h-11", dateLabel: daysAgoLabel(9), isoDate: daysAgoIso(9), payee: "Weekend Clothes Shopping", category: "shopping", type: "EXPENSE", amountPaise: 240000, mode: "UPI" },
      { id: "tx-h-12", dateLabel: daysAgoLabel(11), isoDate: daysAgoIso(11), payee: "TNEB Electricity Bill", category: "electricity", type: "EXPENSE", amountPaise: 180000, mode: "UPI" },
      { id: "tx-h-13", dateLabel: daysAgoLabel(13), isoDate: daysAgoIso(13), payee: "Zomato Biryani Night", category: "food_delivery", type: "EXPENSE", amountPaise: 105000, mode: "UPI" },
      { id: "tx-h-14", dateLabel: daysAgoLabel(15), isoDate: daysAgoIso(15), payee: "Fresh Mart Monthly Stock", category: "groceries", type: "EXPENSE", amountPaise: 505000, mode: "UPI" },
      { id: "tx-h-15", dateLabel: daysAgoLabel(17), isoDate: daysAgoIso(17), payee: "Household Draw", category: "salary_draw", type: "INCOME", amountPaise: 1300000, mode: "BANK" },
      { id: "tx-h-16", dateLabel: daysAgoLabel(19), isoDate: daysAgoIso(19), payee: "Evening Snacks & Tea", category: "tea_snacks", type: "EXPENSE", amountPaise: 163000, mode: "CASH" },
      { id: "tx-h-17", dateLabel: daysAgoLabel(21), isoDate: daysAgoIso(21), payee: "Impulse Gadget Accessory", category: "impulse_upi", type: "EXPENSE", amountPaise: 60000, mode: "UPI" },
      { id: "tx-h-18", dateLabel: daysAgoLabel(24), isoDate: daysAgoIso(24), payee: "Swiggy Family Dinner", category: "food_delivery", type: "EXPENSE", amountPaise: 96000, mode: "UPI" },
      { id: "tx-h-19", dateLabel: daysAgoLabel(26), isoDate: daysAgoIso(26), payee: "House Rent", category: "rent", type: "EXPENSE", amountPaise: 950000, mode: "BANK" },
      { id: "tx-h-20", dateLabel: daysAgoLabel(28), isoDate: daysAgoIso(28), payee: "Monthly Household Draw", category: "salary_draw", type: "INCOME", amountPaise: 1300000, mode: "BANK" },
    ],
    recentThreads: [],
  },
  BUSINESS: {
    type: "BUSINESS",
    label: "Shop",
    name: "Ramesh Kirana",
    availableCashPaise: 3700000, // ₹37,000
    pendingUdhaarPaise: 545000, // ₹5,450 total udhaar
    committedOutflows14dPaise: 2850000, // ₹28,500
    avgDailyRestockPaise: 400000, // ₹4,000/day * 3 = ₹12,000 buffer
    monthlyIncomePaise: 14200000, // ₹1,42,000
    monthlyExpensePaise: 12000000, // ₹1,20,000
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
    overdueUdhaar: DEMO_UDHAAR_ENTRIES[0],
    udhaarList: DEMO_UDHAAR_ENTRIES,
    categorySpend: [
      { category: "restock", current30dPaise: 9600000, prior30dPaise: 9200000 },
      { category: "utilities", current30dPaise: 150000, prior30dPaise: 145000 },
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
      { id: "tx-b-01", dateLabel: daysAgoLabel(0), isoDate: daysAgoIso(0), payee: "Shop Counter Sales", category: "sales", type: "INCOME", amountPaise: 1850000, mode: "UPI" },
      { id: "tx-b-02", dateLabel: daysAgoLabel(1), isoDate: daysAgoIso(1), payee: "Dairy & Cold Drinks Restock", category: "restock", type: "EXPENSE", amountPaise: 920000, mode: "CASH" },
      { id: "tx-b-03", dateLabel: daysAgoLabel(2), isoDate: daysAgoIso(2), payee: "Priya Partial Repayment", category: "udhaar", type: "REPAYMENT", amountPaise: 40000, mode: "UPI" },
      { id: "tx-b-04", dateLabel: daysAgoLabel(4), isoDate: daysAgoIso(4), payee: "Weekend Shop Sales", category: "sales", type: "INCOME", amountPaise: 3250000, mode: "UPI" },
      { id: "tx-b-05", dateLabel: daysAgoLabel(6), isoDate: daysAgoIso(6), payee: "Annamalai Wholesale", category: "restock", type: "EXPENSE", amountPaise: 2450000, mode: "BANK" },
      { id: "tx-b-06", dateLabel: daysAgoLabel(8), isoDate: daysAgoIso(8), payee: "Suresh Credit Bill", category: "udhaar", type: "UDHAAR_GIVEN", amountPaise: 325000, mode: "CASH" },
      { id: "tx-b-07", dateLabel: daysAgoLabel(12), isoDate: daysAgoIso(12), payee: "Karthik Credit Pack", category: "udhaar", type: "UDHAAR_GIVEN", amountPaise: 140000, mode: "CASH" },
      { id: "tx-b-08", dateLabel: daysAgoLabel(16), isoDate: daysAgoIso(16), payee: "Mid-Month Counter Sales", category: "sales", type: "INCOME", amountPaise: 4400000, mode: "UPI" },
      { id: "tx-b-09", dateLabel: daysAgoLabel(20), isoDate: daysAgoIso(20), payee: "Sri Murugan Traders", category: "restock", type: "EXPENSE", amountPaise: 3600000, mode: "BANK" },
      { id: "tx-b-10", dateLabel: daysAgoLabel(25), isoDate: daysAgoIso(25), payee: "Opening Month Counter Sales", category: "sales", type: "INCOME", amountPaise: 4700000, mode: "UPI" },
    ],
    recentThreads: [],
  },
};
