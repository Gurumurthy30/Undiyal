"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  Check,
  Copy,
  ShieldCheck,
  Square,
  Volume2,
} from "lucide-react";
import type { AudioPlaybackProgress } from "@/lib/audioPlayer";
import type { DemoWorkspaceSnapshot } from "@/lib/demo-data";
import type { UIStrings } from "@/lib/i18n";
import {
  formatINR,
  type GoalCompletionResult,
  type SafeToSaveResult,
  type SavingsRateResult,
  type SpendingLeak,
} from "@/lib/math";

interface RightSummaryRailProps {
  snapshot: DemoWorkspaceSnapshot;
  safeToSave: SafeToSaveResult;
  goalProgress: GoalCompletionResult;
  savingsRate: SavingsRateResult;
  topLeak: SpendingLeak | null;
  t: UIStrings;
  onRemindUdhaar: () => void;
  onInspectLeak: () => void;
  onExploreSafePaths: () => void;
  onReadAloud: () => void;
  isLoadingAudio?: boolean;
  isPlayingSummary?: boolean;
  audioProgress?: AudioPlaybackProgress | null;
  onCopySummary: () => void;
  copied: boolean;
  analyticsNode?: React.ReactNode;
}

function formatCategoryLabel(category: string): string {
  return category
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function RightSummaryRail({
  snapshot,
  safeToSave,
  goalProgress,
  savingsRate,
  topLeak,
  t,
  onRemindUdhaar,
  onInspectLeak,
  onExploreSafePaths,
  onReadAloud,
  isLoadingAudio = false,
  isPlayingSummary = false,
  audioProgress = null,
  onCopySummary,
  copied,
  analyticsNode,
}: RightSummaryRailProps) {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const isPersonal = snapshot.type === "HOME";

  // Segmented bar proportions strictly computed from integer paise
  const barDenominator = Math.max(
    1,
    safeToSave.committedOutflowsPaise +
      safeToSave.operatingBufferPaise +
      safeToSave.safeToSavePaise
  );
  const outflowsPct = Math.round(
    (safeToSave.committedOutflowsPaise * 100) / barDenominator
  );
  const bufferPct = Math.round(
    (safeToSave.operatingBufferPaise * 100) / barDenominator
  );
  const surplusPct = Math.max(0, 100 - outflowsPct - bufferPct);

  // 7-day cashflow chart scaling (integer paise max)
  const maxDayPaise = Math.max(
    1,
    ...snapshot.dailyCashflow7d.flatMap((d) => [d.inflowPaise, d.outflowPaise])
  );
  const activeDay = hoveredDay
    ? snapshot.dailyCashflow7d.find((d) => d.day === hoveredDay) ?? null
    : null;

  // Circular SVG progress ring geometry
  const ringSize = 68;
  const strokeWidth = 6.5;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (goalProgress.completionPercent / 100) * circumference;

  const ringStroke = isPersonal ? "#2563EB" : "#C2410C";
  const ringTrack = isPersonal ? "#EFF6FF" : "#FFF7ED";
  const goalTitle = isPersonal ? t.emergencyFund : t.restockReserve;

  return (
    <div className="flex flex-col gap-3">
      {/* Card 1: Safe to Save Today (Hero Visual Card) */}
      <section className="rounded-2xl border border-[#E4E7EC] bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.05)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
            {t.safeToSaveToday}
          </span>
          <div className="flex items-center gap-1">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/20 bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#059669]">
              <ShieldCheck className="h-3 w-3" strokeWidth={2.3} />
              {t.verified}
            </span>
          </div>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-[#111827] tabular-nums">
              {formatINR(safeToSave.safeToSavePaise)}
            </span>
            {safeToSave.shortfallPaise > 0 && (
              <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC2626] tabular-nums">
                {t.shortfallLabel} {formatINR(safeToSave.shortfallPaise)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onCopySummary}
              title={copied ? t.copied : t.copySummary}
              aria-label={copied ? t.copied : t.copySummary}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#E4E7EC] text-[#667085] transition hover:bg-[#F9FAFB] hover:text-[#111827]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#059669]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onReadAloud}
              title={isPlayingSummary || isLoadingAudio ? t.readAloudStop : t.readAloudNote}
              aria-label={isPlayingSummary || isLoadingAudio ? t.readAloudStop : t.readAloudNote}
              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition ${
                isPlayingSummary || isLoadingAudio
                  ? "border-[#4F46E5]/30 bg-[#EEF2FF] text-[#4F46E5]"
                  : "border-[#E4E7EC] text-[#667085] hover:bg-[#F9FAFB] hover:text-[#111827]"
              }`}
            >
              {isPlayingSummary || isLoadingAudio ? (
                <Square className="h-3 w-3 animate-pulse fill-current" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Audio Loading / Live Playback Progress Bar */}
        {(isLoadingAudio || isPlayingSummary) && (
          <div className="mt-2.5 rounded-xl border border-[#4F46E5]/20 bg-[#EEF2FF]/60 px-3 py-2">
            <div className="flex items-center justify-between text-[10px] font-semibold text-[#4F46E5] tabular-nums">
              <span>
                {isLoadingAudio
                  ? "Preparing audio…"
                  : `Playing ${audioProgress ? `(${audioProgress.chunkIndex}/${audioProgress.chunkCount}) · 0:${String(audioProgress.elapsedSec).padStart(2, "0")}` : "…"}`}
              </span>
              <button
                type="button"
                onClick={onReadAloud}
                className="cursor-pointer underline hover:text-[#312E81]"
              >
                Stop
              </button>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
              {isLoadingAudio ? (
                <div className="h-full w-2/5 animate-pulse rounded-full bg-[#4F46E5]" />
              ) : (
                <div
                  className="h-full rounded-full bg-[#4F46E5] transition-all duration-150"
                  style={{ width: `${audioProgress?.progressPct ?? 12}%` }}
                />
              )}
            </div>
          </div>
        )}

        {/* Segmented Formula Breakdown Bar */}
        <div className="mt-4">
          <div
            className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F2F4F7] p-0.5 gap-0.5"
            role="img"
            aria-label="Safe to save formula breakdown"
          >
            <div
              className="h-full rounded-l-full bg-[#94A3B8] transition-all duration-300"
              style={{ width: `${Math.max(outflowsPct, 4)}%` }}
            />
            <div
              className={`h-full bg-[#818CF8] transition-all duration-300 ${
                surplusPct === 0 ? "rounded-r-full" : ""
              }`}
              style={{ width: `${Math.max(bufferPct, 4)}%` }}
            />
            {surplusPct > 0 && (
              <div
                className="h-full rounded-r-full bg-[#111827] transition-all duration-300"
                style={{ width: `${Math.max(surplusPct, 4)}%` }}
              />
            )}
          </div>

          {/* Compact Legend */}
          <div className="mt-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[#475467]">
                <span className="h-2 w-2 rounded-full bg-[#94A3B8]" />
                {t.committedOutflows}
              </span>
              <span className="font-semibold text-[#111827] tabular-nums">
                {formatINR(safeToSave.committedOutflowsPaise)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[#475467]">
                <span className="h-2 w-2 rounded-full bg-[#818CF8]" />
                {t.operatingBuffer}
              </span>
              <span className="font-semibold text-[#111827] tabular-nums">
                {formatINR(safeToSave.operatingBufferPaise)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#F2F4F7] pt-1.5">
              <span className="flex items-center gap-2 font-medium text-[#111827]">
                <span className="h-2 w-2 rounded-full bg-[#111827]" />
                {t.safeSurplus}
              </span>
              <span className="font-bold text-[#111827] tabular-nums">
                {formatINR(safeToSave.safeToSavePaise)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExploreSafePaths}
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#4F46E5]/20 bg-[#EEF2FF]/70 px-3 py-2 text-[11px] font-semibold text-[#4F46E5] transition hover:bg-[#EEF2FF]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {t.exploreSafePaths}
          </button>
        </div>
      </section>

      {/* Card 2: Persona-Adaptive Analytics Plot (3D/7D/30D) or Default 7-Day Cashflow */}
      {analyticsNode ? (
        analyticsNode
      ) : (
        <section className="rounded-2xl border border-[#E4E7EC] bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.05)]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#111827]">
            {t.cashflowPulse}
          </h3>
          <span className="inline-flex items-center gap-0.5 rounded-full border border-[#059669]/20 bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#059669] tabular-nums">
            <ArrowUpRight className="h-2.5 w-2.5" strokeWidth={2.5} />+
            {savingsRate.savingsRatePercent}% {t.savingsRateSuffix}
          </span>
        </div>

        {/* Active day inline readout */}
        <div className="mt-2 flex h-4 items-center justify-between text-[11px] text-[#667085] tabular-nums">
          {activeDay ? (
            <>
              <span className="font-medium text-[#111827]">{activeDay.day}</span>
              <span>
                In{" "}
                <strong className="font-semibold text-[#111827]">
                  {formatINR(activeDay.inflowPaise)}
                </strong>{" "}
                · Out{" "}
                <strong className="font-semibold text-[#475467]">
                  {formatINR(activeDay.outflowPaise)}
                </strong>
              </span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-[#111827]" />
                  {t.inflow}
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-[#CBD5E1]" />
                  {t.outflow}
                </span>
              </span>
              <span className="text-[#98A2B3]">Mon–Sun</span>
            </>
          )}
        </div>

        {/* Custom 7-day mini bar chart */}
        <div className="mt-3 grid h-[88px] grid-cols-7 items-end gap-1.5 border-b border-[#F2F4F7] pb-2">
          {snapshot.dailyCashflow7d.map((item) => {
            const inflowH = Math.max(
              10,
              Math.round((item.inflowPaise * 100) / maxDayPaise)
            );
            const outflowH = Math.max(
              10,
              Math.round((item.outflowPaise * 100) / maxDayPaise)
            );
            const isHovered = hoveredDay === item.day;

            return (
              <div
                key={item.day}
                onMouseEnter={() => setHoveredDay(item.day)}
                onMouseLeave={() => setHoveredDay(null)}
                title={`${item.day}: In ${formatINR(item.inflowPaise)} / Out ${formatINR(item.outflowPaise)}`}
                className="flex h-full cursor-default flex-col items-center justify-end gap-1"
              >
                <div className="flex h-full w-full items-end justify-center gap-[3px]">
                  <div
                    className={`w-2 rounded-t-sm transition-all duration-200 ${
                      isHovered ? "bg-[#4F46E5]" : "bg-[#111827]"
                    }`}
                    style={{ height: `${inflowH}%` }}
                  />
                  <div
                    className={`w-2 rounded-t-sm transition-all duration-200 ${
                      isHovered ? "bg-[#94A3B8]" : "bg-[#CBD5E1]"
                    }`}
                    style={{ height: `${outflowH}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-1.5 grid grid-cols-7 gap-1.5 text-center text-[10px] font-medium text-[#667085]">
          {snapshot.dailyCashflow7d.map((item) => (
            <span
              key={item.day}
              className={
                hoveredDay === item.day ? "font-semibold text-[#111827]" : ""
              }
            >
              {item.day.slice(0, 1)}
            </span>
          ))}
        </div>
      </section>
      )}

      {/* Card 3: Actionable Savings & Udhaar Card */}
      <section className="rounded-2xl border border-[#E4E7EC] bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.05)]">
        <h3 className="text-xs font-semibold text-[#111827]">
          {t.actionableTitle}
        </h3>

        {/* Emergency Fund circular SVG progress ring */}
        <div className="mt-3 flex items-center gap-3.5 rounded-xl border border-[#F2F4F7] bg-[#FAFAFB] p-3">
          <div className="relative h-[68px] w-[68px] shrink-0">
            <svg
              width={ringSize}
              height={ringSize}
              viewBox={`0 0 ${ringSize} ${ringSize}`}
              className="-rotate-90"
              aria-label={`${goalTitle} ${goalProgress.completionPercent}% complete`}
            >
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={ringTrack}
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={ringStroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#111827] tabular-nums">
              {goalProgress.completionPercent}%
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#111827]">
              {goalTitle}
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#111827] tabular-nums">
              {formatINR(goalProgress.savedPaise)}{" "}
              <span className="text-xs font-normal text-[#667085]">
                / {formatINR(goalProgress.targetPaise)}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#667085] tabular-nums">
              {formatINR(goalProgress.remainingPaise)} {t.remainingLabel} ·{" "}
              {snapshot.goal.targetDateLabel}
            </p>
          </div>
        </div>

        {/* Compact Spending Leak Row */}
        {topLeak && (
          <button
            type="button"
            onClick={onInspectLeak}
            title="Ask AI about this spending leak"
            className="mt-2.5 flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2]/70 px-3 py-2.5 text-left transition hover:bg-[#FEF2F2]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle
                className="h-4 w-4 shrink-0 text-[#DC2626]"
                strokeWidth={2}
              />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-[#DC2626]">
                  {t.spendingLeak} · {formatCategoryLabel(topLeak.category)}
                </p>
                <p className="truncate text-[11px] text-[#7F1D1D] tabular-nums">
                  {formatINR(topLeak.annualizedSavingsIfHalvedPaise)}{" "}
                  {t.ifHalvedPerYear}
                </p>
              </div>
            </div>
            {topLeak.percentIncrease !== null && (
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#DC2626] shadow-[0_1px_2px_rgba(16,24,40,0.05)] tabular-nums">
                +{topLeak.percentIncrease}%
              </span>
            )}
          </button>
        )}

        {/* Compact Pending Udhaar Row */}
        {snapshot.overdueUdhaar && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#E4E7EC] bg-white px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[#667085]">
                {t.pendingUdhaar} ·{" "}
                <span className="font-semibold text-[#DC2626]">
                  {t.overdueDays(snapshot.overdueUdhaar.daysOverdue)}
                </span>
              </p>
              <p className="truncate text-xs font-semibold text-[#111827] tabular-nums">
                {snapshot.overdueUdhaar.payeeName} ·{" "}
                {formatINR(snapshot.overdueUdhaar.amountPaise)}
              </p>
            </div>
            <button
              type="button"
              onClick={onRemindUdhaar}
              title="Draft a polite udhaar reminder"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#1F2937]"
            >
              <Bell className="h-3 w-3" strokeWidth={2.2} />
              {t.remind}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
