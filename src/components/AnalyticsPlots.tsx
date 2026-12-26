"use client";

import { useMemo, useState } from "react";
import { BarChart3, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import type { UserAccount } from "@/lib/authStore";
import type { DemoLedgerEntry } from "@/lib/demo-data";
import { analyzeSpendingPlan, formatINR, type SpendingBucket } from "@/lib/math";

export type TimeframeWindow = "3D" | "7D" | "30D";

export interface WorkspaceMetricInput {
  id: string;
  name: string;
  type: "HOME" | "BUSINESS";
  inflowPaise: number;
  outflowPaise: number;
  safeToSavePaise: number;
  pendingUdhaarPaise: number;
  committedOutflowsPaise: number;
  ledger: DemoLedgerEntry[];
}

interface AnalyticsPlotsProps {
  account: UserAccount;
  workspaces: WorkspaceMetricInput[];
  activeWorkspace: WorkspaceMetricInput;
  variant?: "rail" | "full";
}

function daysForWindow(windowKey: TimeframeWindow): number {
  if (windowKey === "3D") return 3;
  if (windowKey === "7D") return 7;
  return 30;
}

function formatCategoryLabel(category: string): string {
  return category
    .split("_")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

function parseEntryDaysAgo(entry: DemoLedgerEntry): number | null {
  const iso = entry.isoDate ?? entry.dateLabel;
  const clean = iso.trim();
  if (/^today$/i.test(clean)) return 0;
  if (/^yesterday$/i.test(clean)) return 1;

  const now = new Date();
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    const dt = new Date(`${clean.slice(0, 10)}T12:00:00Z`);
    const diff = Math.round((now.getTime() - dt.getTime()) / 86_400_000);
    return Number.isFinite(diff) ? Math.max(0, diff) : null;
  }
  if (/^\d{2}-\d{2}$/.test(clean)) {
    const dt = new Date(`${now.getUTCFullYear()}-${clean}T12:00:00Z`);
    const diff = Math.round((now.getTime() - dt.getTime()) / 86_400_000);
    return Number.isFinite(diff) ? Math.max(0, diff) : null;
  }
  return null;
}

const BUCKET_BADGE: Record<SpendingBucket, { label: string; cls: string }> = {
  NEED: { label: "Need", cls: "bg-[#EFF6FF] text-[#2563EB]" },
  WANT: { label: "Want", cls: "bg-[#FFF7ED] text-[#C2410C]" },
  SKIP: { label: "Skip", cls: "bg-[#FEF2F2] text-[#DC2626]" },
};

export function AnalyticsPlots({
  account,
  workspaces,
  activeWorkspace,
  variant = "full",
}: AnalyticsPlotsProps) {
  const [timeframe, setTimeframe] = useState<TimeframeWindow>("7D");
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const windowDays = daysForWindow(timeframe);

  const filteredEntries = useMemo(() => {
    return activeWorkspace.ledger.filter((tx) => {
      if (tx.type === "OWN_TRANSFER") return false;
      const daysAgo = parseEntryDaysAgo(tx);
      if (daysAgo === null) return true;
      return daysAgo < windowDays;
    });
  }, [activeWorkspace.ledger, windowDays]);

  const spendingPlan = useMemo(
    () =>
      analyzeSpendingPlan(
        filteredEntries.map((e) => ({
          category: e.category,
          amountPaise: e.amountPaise,
          type: e.type,
        })),
        5
      ),
    [filteredEntries]
  );

  const moneyInPaise = filteredEntries
    .filter((tx) => tx.type === "INCOME" || tx.type === "REPAYMENT")
    .reduce((acc, tx) => acc + tx.amountPaise, 0);

  const moneyOutPaise = filteredEntries
    .filter((tx) => tx.type === "EXPENSE" || tx.type === "UDHAAR_GIVEN")
    .reduce((acc, tx) => acc + tx.amountPaise, 0);

  const netPaise = moneyInPaise - moneyOutPaise;

  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const bucketData = useMemo(() => {
    const numBuckets = timeframe === "3D" ? 3 : timeframe === "7D" ? 7 : 6;
    const stepDays = timeframe === "30D" ? 5 : 1;

    const buckets = Array.from({ length: numBuckets }, (_, idx) => {
      const daysBack = (numBuckets - 1 - idx) * stepDays;
      const d = new Date(Date.now() - daysBack * 86_400_000);
      const label =
        timeframe === "30D"
          ? `D${idx * 5 + 1}-${(idx + 1) * 5}`
          : weekdayNames[d.getDay()] ?? "Mon";
      return { key: `${idx}-${label}`, label, inPaise: 0, outPaise: 0 };
    });

    for (const tx of filteredEntries) {
      const daysAgo = Math.min(windowDays - 1, Math.max(0, parseEntryDaysAgo(tx) ?? 0));
      const fromEnd = Math.floor(daysAgo / stepDays);
      const idx = Math.max(0, numBuckets - 1 - fromEnd);
      if (tx.type === "INCOME" || tx.type === "REPAYMENT") {
        buckets[idx].inPaise += tx.amountPaise;
      } else if (tx.type === "EXPENSE" || tx.type === "UDHAAR_GIVEN") {
        buckets[idx].outPaise += tx.amountPaise;
      }
    }
    return buckets;
  }, [filteredEntries, timeframe, windowDays]);

  const maxBucketPaise = Math.max(
    1,
    ...bucketData.flatMap((b) => [b.inPaise, b.outPaise])
  );

  const isEmpty =
    account.workCategory === "MULTI_BUSINESS"
      ? workspaces.every((w) => w.ledger.length === 0)
      : filteredEntries.length === 0;

  const activeHoverBucket = hoveredLabel
    ? bucketData.find((b) => b.key === hoveredLabel) ?? null
    : null;

  const timeframeToggle = (
    <div
      className="inline-flex rounded-full border border-[#E4E7EC] bg-[#F9FAFB] p-0.5"
      role="group"
      aria-label="Timeframe switcher"
    >
      {(["3D", "7D", "30D"] as const).map((tf) => (
        <button
          key={tf}
          type="button"
          onClick={() => setTimeframe(tf)}
          className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
            timeframe === tf
              ? "bg-[#111827] text-white"
              : "text-[#667085] hover:text-[#111827]"
          }`}
        >
          {tf}
        </button>
      ))}
    </div>
  );

  // Compact Right Summary Rail mode: clean, readable 7-day Money In vs Money Out
  if (variant === "rail") {
    return (
      <section className="rounded-2xl border border-[#E4E7EC] bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.05)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-[#4F46E5]" />
            <h3 className="text-xs font-semibold text-[#111827]">
              Money In vs Out
            </h3>
          </div>
          {timeframeToggle}
        </div>

        {/* Simple 2-dot legend + hover readout */}
        <div className="mt-2 flex h-4 items-center justify-between text-[11px] text-[#667085] tabular-nums">
          {activeHoverBucket ? (
            <>
              <span className="font-semibold text-[#111827]">
                {activeHoverBucket.label}
              </span>
              <span>
                In <strong className="text-[#111827]">{formatINR(activeHoverBucket.inPaise)}</strong> · Out{" "}
                <strong className="text-[#475467]">{formatINR(activeHoverBucket.outPaise)}</strong>
              </span>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#111827]" />
                Money In
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#CBD5E1]" />
                Money Out
              </span>
            </div>
          )}
        </div>

        {isEmpty ? (
          <div className="mt-3 rounded-xl border border-dashed border-[#D0D5DD] bg-[#FAFAFB] px-3 py-5 text-center">
            <p className="text-[11px] font-medium text-[#475467]">
              Log your first entry to see your {timeframe} Money In vs Out
            </p>
          </div>
        ) : (
          <>
            <div
              className="mt-3 grid h-24 items-end gap-1.5 border-b border-[#E4E7EC] pb-1.5"
              style={{
                gridTemplateColumns: `repeat(${bucketData.length}, minmax(0, 1fr))`,
              }}
            >
              {bucketData.map((item) => {
                const inH = item.inPaise > 0 ? Math.max(10, Math.round((item.inPaise * 100) / maxBucketPaise)) : 3;
                const outH = item.outPaise > 0 ? Math.max(10, Math.round((item.outPaise * 100) / maxBucketPaise)) : 3;
                const hovered = hoveredLabel === item.key;

                return (
                  <div
                    key={item.key}
                    onMouseEnter={() => setHoveredLabel(item.key)}
                    onMouseLeave={() => setHoveredLabel(null)}
                    title={`${item.label}: Money In ${formatINR(item.inPaise)} | Money Out ${formatINR(item.outPaise)}`}
                    className="flex h-full cursor-default items-end justify-center gap-1"
                  >
                    <div
                      className={`w-2.5 rounded-t-sm transition-all ${
                        hovered ? "bg-[#4F46E5]" : "bg-[#111827]"
                      }`}
                      style={{ height: `${inH}%` }}
                    />
                    <div
                      className={`w-2.5 rounded-t-sm transition-all ${
                        hovered ? "bg-[#94A3B8]" : "bg-[#CBD5E1]"
                      }`}
                      style={{ height: `${outH}%` }}
                    />
                  </div>
                );
              })}
            </div>

            <div
              className="mt-1.5 grid gap-1 text-center text-[10px] font-medium text-[#667085]"
              style={{
                gridTemplateColumns: `repeat(${bucketData.length}, minmax(0, 1fr))`,
              }}
            >
              {bucketData.map((item) => (
                <span
                  key={item.key}
                  className={`truncate ${
                    hoveredLabel === item.key ? "font-semibold text-[#111827]" : ""
                  }`}
                >
                  {item.label}
                </span>
              ))}
            </div>
          </>
        )}
      </section>
    );
  }

  // Full Save-Money Companion Analysis Arena
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
              netPaise >= 0
                ? "bg-[#ECFDF5] text-[#059669]"
                : "bg-[#FEF2F2] text-[#DC2626]"
            }`}
          >
            {netPaise >= 0 ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" />
            )}
            {netPaise >= 0 ? "Net Saved" : "Deficit"}: {formatINR(Math.abs(netPaise))}
          </span>
        </div>
        {timeframeToggle}
      </div>

      {isEmpty ? (
        <div className="rounded-2xl border border-dashed border-[#D0D5DD] bg-[#FAFAFB] px-6 py-12 text-center">
          <BarChart3 className="mx-auto h-8 w-8 text-[#98A2B3]" />
          <p className="mt-3 text-sm font-semibold text-[#111827]">
            Log your first entry or upload a statement to see your {timeframe} trend
          </p>
        </div>
      ) : (
        <>
          {/* Card 1: Needs vs. Can Reduce vs. Can Skip (Savings Companion) */}
          <section className="rounded-2xl border border-[#E4E7EC] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#111827]">
                Where Your Money Goes ({timeframe})
              </h3>
              <span className="text-xs text-[#667085] tabular-nums">
                Total Spent:{" "}
                <strong className="font-semibold text-[#111827]">
                  {formatINR(spendingPlan.totalSpentPaise)}
                </strong>
              </span>
            </div>

            {/* 3-Segment Horizontal Bar */}
            <div className="mt-3 flex h-3.5 w-full gap-0.5 overflow-hidden rounded-full bg-[#F2F4F7] p-0.5">
              {spendingPlan.needsPercent > 0 && (
                <div
                  className="h-full rounded-l-full bg-[#2563EB] transition-all"
                  style={{ width: `${spendingPlan.needsPercent}%` }}
                  title={`Must Spend (Needs): ${spendingPlan.needsPercent}%`}
                />
              )}
              {spendingPlan.wantsPercent > 0 && (
                <div
                  className="h-full bg-[#C2410C] transition-all"
                  style={{ width: `${spendingPlan.wantsPercent}%` }}
                  title={`Can Reduce (Wants): ${spendingPlan.wantsPercent}%`}
                />
              )}
              {spendingPlan.skipsPercent > 0 && (
                <div
                  className="h-full rounded-r-full bg-[#DC2626] transition-all"
                  style={{ width: `${spendingPlan.skipsPercent}%` }}
                  title={`Can Skip (Leaks): ${spendingPlan.skipsPercent}%`}
                />
              )}
            </div>

            {/* 3 Breakdown Cards */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#E4E7EC] bg-[#EFF6FF]/40 p-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#2563EB]">
                  <span>Must Spend (Needs)</span>
                  <span className="tabular-nums">{spendingPlan.needsPercent}%</span>
                </div>
                <p className="mt-1 text-lg font-bold text-[#111827] tabular-nums">
                  {formatINR(spendingPlan.needsPaise)}
                </p>
                <p className="mt-0.5 text-[10px] text-[#667085]">
                  Rent, bills, groceries, medical, stock
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E7EC] bg-[#FFF7ED]/50 p-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#C2410C]">
                  <span>Can Reduce (Wants)</span>
                  <span className="tabular-nums">{spendingPlan.wantsPercent}%</span>
                </div>
                <p className="mt-1 text-lg font-bold text-[#111827] tabular-nums">
                  {formatINR(spendingPlan.wantsPaise)}
                </p>
                <p className="mt-0.5 text-[10px] text-[#667085]">
                  Shopping, travel extras, outings
                </p>
              </div>

              <div className="rounded-xl border border-[#FEE2E2] bg-[#FEF2F2]/60 p-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#DC2626]">
                  <span>Can Skip (Leaks)</span>
                  <span className="tabular-nums">{spendingPlan.skipsPercent}%</span>
                </div>
                <p className="mt-1 text-lg font-bold text-[#111827] tabular-nums">
                  {formatINR(spendingPlan.skipsPaise)}
                </p>
                <p className="mt-0.5 text-[10px] text-[#667085]">
                  Food delivery, impulse UPI, snacks
                </p>
              </div>
            </div>

            {/* Concrete Companion Savings Callout */}
            {spendingPlan.potentialMonthlySavingsPaise > 0 && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#4F46E5]/20 bg-[#EEF2FF]/70 px-4 py-3 text-xs text-[#312E81]">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
                <span>
                  Skipping leaks + trimming Wants by 20% saves you{" "}
                  <strong className="font-bold text-[#111827] tabular-nums">
                    {formatINR(spendingPlan.potentialMonthlySavingsPaise)}/month
                  </strong>{" "}
                  (
                  <strong className="font-bold text-[#4F46E5] tabular-nums">
                    {formatINR(spendingPlan.potentialAnnualSavingsPaise)}/year
                  </strong>
                  ).
                </span>
              </div>
            )}
          </section>

          {/* Card 2: Money In vs Money Out Grouped Bar Chart */}
          <section className="rounded-2xl border border-[#E4E7EC] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#111827]">
                Money In vs. Money Out ({timeframe})
              </h3>
              <div className="flex items-center gap-4 text-[11px] text-[#475467]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#111827]" />
                  Money In ({formatINR(moneyInPaise)})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#CBD5E1]" />
                  Money Out ({formatINR(moneyOutPaise)})
                </span>
              </div>
            </div>

            <div className="relative mt-4 flex gap-3">
              {/* Y-axis reference labels */}
              <div className="flex h-40 w-14 shrink-0 flex-col justify-between pb-6 text-right text-[10px] text-[#98A2B3] tabular-nums">
                <span>{formatINR(maxBucketPaise)}</span>
                <span>{formatINR(Math.round(maxBucketPaise / 2))}</span>
                <span>₹0</span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="relative h-36 border-b border-[#E4E7EC]">
                  {/* Horizontal reference grid lines */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-[#E4E7EC]" />
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[#E4E7EC]" />

                  <div
                    className="relative z-10 grid h-full items-end gap-2 px-1"
                    style={{
                      gridTemplateColumns: `repeat(${bucketData.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {bucketData.map((b) => {
                      const inH =
                        b.inPaise > 0
                          ? Math.max(6, Math.round((b.inPaise * 100) / maxBucketPaise))
                          : 2;
                      const outH =
                        b.outPaise > 0
                          ? Math.max(6, Math.round((b.outPaise * 100) / maxBucketPaise))
                          : 2;
                      const hovered = hoveredLabel === b.key;

                      return (
                        <div
                          key={b.key}
                          onMouseEnter={() => setHoveredLabel(b.key)}
                          onMouseLeave={() => setHoveredLabel(null)}
                          title={`${b.label} — Money In: ${formatINR(b.inPaise)}, Money Out: ${formatINR(b.outPaise)}`}
                          className="flex h-full cursor-default items-end justify-center gap-1"
                        >
                          <div
                            className={`w-3.5 rounded-t-md transition-all sm:w-5 ${
                              hovered ? "bg-[#4F46E5]" : "bg-[#111827]"
                            }`}
                            style={{ height: `${inH}%` }}
                          />
                          <div
                            className={`w-3.5 rounded-t-md transition-all sm:w-5 ${
                              hovered ? "bg-[#94A3B8]" : "bg-[#CBD5E1]"
                            }`}
                            style={{ height: `${outH}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div
                  className="mt-2 grid gap-2 text-center text-[11px] font-medium text-[#667085]"
                  style={{
                    gridTemplateColumns: `repeat(${bucketData.length}, minmax(0, 1fr))`,
                  }}
                >
                  {bucketData.map((b) => (
                    <span
                      key={b.key}
                      className={
                        hoveredLabel === b.key ? "font-semibold text-[#111827]" : ""
                      }
                    >
                      {b.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Card 3: Top Spending Categories (Ranked Horizontal Bars) */}
          <section className="rounded-2xl border border-[#E4E7EC] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
            <h3 className="text-sm font-semibold text-[#111827]">
              Top Spending Categories ({timeframe})
            </h3>

            {spendingPlan.topCategories.length === 0 ? (
              <p className="mt-3 text-xs text-[#667085]">
                No expenses recorded in this window.
              </p>
            ) : (
              <div className="mt-3.5 space-y-3">
                {spendingPlan.topCategories.map((cat) => {
                  const badge = BUCKET_BADGE[cat.bucket];
                  const barColor =
                    cat.bucket === "NEED"
                      ? "bg-[#2563EB]"
                      : cat.bucket === "SKIP"
                        ? "bg-[#DC2626]"
                        : "bg-[#C2410C]";

                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-semibold text-[#111827]">
                            {formatCategoryLabel(cat.category)}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <span className="shrink-0 font-semibold text-[#111827] tabular-nums">
                          {formatINR(cat.amountPaise)}{" "}
                          <span className="font-normal text-[#667085]">
                            ({cat.sharePercent}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                        <div
                          className={`h-full rounded-full ${barColor} transition-all`}
                          style={{ width: `${Math.max(4, cat.sharePercent)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Multi-Business comparison when applicable */}
          {workspaces.length > 1 && (
            <section className="rounded-2xl border border-[#E4E7EC] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
              <h3 className="text-sm font-semibold text-[#111827]">
                Workspace-by-Workspace Net Cashflow
              </h3>
              <div className="mt-3 space-y-2.5">
                {workspaces.map((ws) => {
                  const net = ws.inflowPaise - ws.outflowPaise;
                  const maxAbs = Math.max(
                    1,
                    ...workspaces.map((w) => Math.abs(w.inflowPaise - w.outflowPaise))
                  );
                  return (
                    <div key={ws.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#344054]">{ws.name}</span>
                        <span className={`font-semibold tabular-nums ${net >= 0 ? "text-[#111827]" : "text-[#DC2626]"}`}>
                          {formatINR(net)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                        <div
                          className={`h-full rounded-full ${ws.type === "BUSINESS" ? "bg-[#C2410C]" : "bg-[#2563EB]"}`}
                          style={{ width: `${Math.max(6, Math.round((Math.abs(net) * 100) / maxAbs))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
