"use client";

import {
  AlertTriangle,
  Building2,
  Coins,
  Landmark,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { UIStrings } from "@/lib/i18n";

interface SafePathsViewProps {
  t: UIStrings;
}

export function SafePathsView({ t }: SafePathsViewProps) {
  const sp = t.safePaths;

  const cards = [
    {
      icon: Wallet,
      iconBg: "bg-[#EFF6FF] text-[#2563EB]",
      title: sp.savingsTitle,
      bestFor: sp.savingsBestFor,
      liquidity: sp.savingsLiquidity,
      risk: sp.savingsRisk,
    },
    {
      icon: Landmark,
      iconBg: "bg-[#EEF2FF] text-[#4F46E5]",
      title: sp.fdTitle,
      bestFor: sp.fdBestFor,
      liquidity: sp.fdLiquidity,
      risk: sp.fdRisk,
    },
    {
      icon: Building2,
      iconBg: "bg-[#F3F4F6] text-[#111827]",
      title: sp.postTitle,
      bestFor: sp.postBestFor,
      liquidity: sp.postLiquidity,
      risk: sp.postRisk,
    },
    {
      icon: Coins,
      iconBg: "bg-[#FFF7ED] text-[#C2410C]",
      title: sp.goldTitle,
      bestFor: sp.goldBestFor,
      liquidity: sp.goldLiquidity,
      risk: sp.goldRisk,
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-[#111827]">
          {sp.title}
        </h2>
        <p className="mt-1 text-xs text-[#667085]">{sp.subtitle}</p>
      </div>

      {/* SEBI Educational-Only Compliance Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[#4F46E5]/20 bg-[#EEF2FF]/70 px-4 py-3 text-xs text-[#312E81]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
        <span>{sp.sebiBanner}</span>
      </div>

      {/* 2x2 Savings Categories Comparison Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.title}
              className="rounded-2xl border border-[#E4E7EC] bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.04)]"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
                </div>
                <h3 className="text-sm font-semibold text-[#111827]">
                  {card.title}
                </h3>
              </div>

              <dl className="mt-3 space-y-2 text-xs">
                <div>
                  <dt className="font-semibold uppercase tracking-wider text-[10px] text-[#667085]">
                    {sp.bestForLabel}
                  </dt>
                  <dd className="mt-0.5 text-[#344054]">{card.bestFor}</dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-wider text-[10px] text-[#667085]">
                    {sp.liquidityLabel}
                  </dt>
                  <dd className="mt-0.5 text-[#344054]">{card.liquidity}</dd>
                </div>
                <div className="rounded-lg bg-[#FAFAFB] px-2.5 py-2">
                  <dt className="font-semibold uppercase tracking-wider text-[10px] text-[#DC2626]">
                    {sp.watchOutLabel}
                  </dt>
                  <dd className="mt-0.5 text-[#475467]">{card.risk}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>

      {/* Prominent Crimson Red-Flag Dangers Card */}
      <section className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white">
            <ShieldAlert className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#991B1B]">
              {sp.dangersTitle}
            </h3>
            <p className="text-xs text-[#B91C1C]">{sp.dangersSubtitle}</p>
          </div>
        </div>

        <ul className="mt-3.5 space-y-2 text-xs text-[#7F1D1D]">
          {sp.dangerItems.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
