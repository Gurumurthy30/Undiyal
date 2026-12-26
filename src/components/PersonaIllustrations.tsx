"use client";

import type { WorkCategory } from "@/lib/authStore";

interface IllustrationProps {
  className?: string;
}

export function DailyWagerIllustration({ className = "h-16 w-16" }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="6" y="10" width="68" height="60" rx="14" fill="#EFF6FF" />
      <rect x="18" y="24" width="44" height="32" rx="6" fill="#FFFFFF" stroke="#111827" strokeWidth="2" />
      <line x1="18" y1="34" x2="62" y2="34" stroke="#E4E7EC" strokeWidth="2" />
      <rect x="26" y="19" width="4" height="9" rx="2" fill="#111827" />
      <rect x="50" y="19" width="4" height="9" rx="2" fill="#111827" />
      <circle cx="30" cy="44" r="4" fill="#4F46E5" />
      <circle cx="42" cy="44" r="4" fill="#2563EB" fillOpacity="0.35" />
      <circle cx="54" cy="44" r="4" fill="#2563EB" fillOpacity="0.2" />
      <circle cx="57" cy="54" r="10" fill="#111827" />
      <text
        x="57"
        y="58"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        ₹
      </text>
    </svg>
  );
}

export function SalariedIllustration({ className = "h-16 w-16" }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="6" y="10" width="68" height="60" rx="14" fill="#EEF2FF" />
      <rect x="16" y="22" width="48" height="34" rx="7" fill="#FFFFFF" stroke="#111827" strokeWidth="2" />
      <rect x="16" y="30" width="48" height="8" fill="#111827" />
      <rect x="22" y="45" width="16" height="4" rx="2" fill="#4F46E5" />
      <circle cx="54" cy="47" r="4" fill="#4F46E5" fillOpacity="0.25" />
      <circle cx="58" cy="24" r="10" fill="#4F46E5" />
      <path
        d="M54 24.5L56.8 27.2L62.2 21.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BusinessIllustration({ className = "h-16 w-16" }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="6" y="10" width="68" height="60" rx="14" fill="#FFF7ED" />
      <path
        d="M20 34H60V56C60 58.2 58.2 60 56 60H24C21.8 60 20 58.2 20 56V34Z"
        fill="#FFFFFF"
        stroke="#111827"
        strokeWidth="2"
      />
      <path
        d="M17 33L21 22H59L63 33C63 35.8 60.8 38 58 38C55.2 38 53 35.8 53 33C53 35.8 50.8 38 48 38C45.2 38 43 35.8 43 33C43 35.8 40.8 38 38 38C35.2 38 33 35.8 33 33C33 35.8 30.8 38 28 38C25.2 38 23 35.8 23 33C23 35.8 20.8 38 18 38"
        fill="#C2410C"
        stroke="#111827"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="33" y="45" width="14" height="15" rx="2" fill="#FFF7ED" stroke="#111827" strokeWidth="1.8" />
      <circle cx="43" cy="53" r="1.5" fill="#111827" />
    </svg>
  );
}

export function MultiBusinessIllustration({ className = "h-16 w-16" }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="6" y="10" width="68" height="60" rx="14" fill="#F4F5F7" />
      <rect x="16" y="34" width="16" height="24" rx="3" fill="#FFFFFF" stroke="#111827" strokeWidth="2" />
      <rect x="32" y="22" width="18" height="36" rx="3" fill="#111827" />
      <rect x="50" y="30" width="14" height="28" rx="3" fill="#C2410C" stroke="#111827" strokeWidth="1.8" />
      <rect x="20" y="40" width="3" height="3" rx="0.5" fill="#4F46E5" />
      <rect x="25" y="40" width="3" height="3" rx="0.5" fill="#4F46E5" />
      <rect x="20" y="47" width="3" height="3" rx="0.5" fill="#CBD5E1" />
      <rect x="37" y="28" width="3" height="3" rx="0.5" fill="#EEF2FF" />
      <rect x="42" y="28" width="3" height="3" rx="0.5" fill="#EEF2FF" />
      <rect x="37" y="35" width="3" height="3" rx="0.5" fill="#818CF8" />
      <rect x="42" y="35" width="3" height="3" rx="0.5" fill="#818CF8" />
      <rect x="37" y="42" width="3" height="3" rx="0.5" fill="#EEF2FF" />
      <rect x="55" y="36" width="4" height="3" rx="0.5" fill="#FFF7ED" />
      <rect x="55" y="43" width="4" height="3" rx="0.5" fill="#FFF7ED" />
      <circle cx="58" cy="22" r="7" fill="#4F46E5" />
      <path d="M55 22H61M58 19V25" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function PersonaIllustration({
  category,
  className,
}: {
  category: WorkCategory;
  className?: string;
}) {
  switch (category) {
    case "DAILY_WAGER":
      return <DailyWagerIllustration className={className} />;
    case "SALARIED":
      return <SalariedIllustration className={className} />;
    case "BUSINESS":
      return <BusinessIllustration className={className} />;
    case "MULTI_BUSINESS":
      return <MultiBusinessIllustration className={className} />;
  }
}
