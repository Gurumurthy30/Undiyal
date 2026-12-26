"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  PiggyBank,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PersonaIllustration } from "@/components/PersonaIllustrations";
import {
  buildWorkspacesForPersona,
  createDemoRameshAccount,
  hashPasswordLocal,
  loadAccounts,
  saveAccounts,
  saveAuthSession,
  type UserAccount,
  type WorkCategory,
} from "@/lib/authStore";
import type { LanguageCode } from "@/lib/i18n";
import { parseRupeesToPaise } from "@/lib/ingest/csv";

interface AuthGateProps {
  onAuthenticated: (account: UserAccount) => void;
}

const PERSONA_OPTIONS: Array<{
  id: WorkCategory;
  title: string;
  subtitle: string;
}> = [
  {
    id: "DAILY_WAGER",
    title: "Daily Wager",
    subtitle: "Flexible daily earnings & cash buffer tracking",
  },
  {
    id: "SALARIED",
    title: "Monthly Salaried",
    subtitle: "Salary runway, fixed bills & spending leaks",
  },
  {
    id: "BUSINESS",
    title: "Single Business",
    subtitle: "Separate Personal & Shop cashflow + udhaar",
  },
  {
    id: "MULTI_BUSINESS",
    title: "Multi-Business",
    subtitle: "Track 2–3 ventures & consolidated savings",
  },
];

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [signupStep, setSignupStep] = useState<"A" | "B">("A");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Signup Step A fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("EN");

  // Signup Step B fields
  const [workCategory, setWorkCategory] = useState<WorkCategory>("SALARIED");
  const [avgDailyRupees, setAvgDailyRupees] = useState("");
  const [workDaysPerWeek, setWorkDaysPerWeek] = useState("6");
  const [monthlySalaryRupees, setMonthlySalaryRupees] = useState("");
  const [salaryDay, setSalaryDay] = useState("1");
  const [businessName, setBusinessName] = useState("");
  const [avgMonthlyRevRupees, setAvgMonthlyRevRupees] = useState("");
  const [multiBusinesses, setMultiBusinesses] = useState<string[]>(["", ""]);
  const [combinedRevRupees, setCombinedRevRupees] = useState("");

  function handleQuickDemo() {
    const demo = createDemoRameshAccount();
    saveAuthSession({ accountId: demo.id, isDemo: true });
    onAuthenticated(demo);
  }

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      setErrorMsg("Please enter your email and password.");
      return;
    }

    const accounts = loadAccounts();
    const match = accounts.find((a) => a.email.toLowerCase() === cleanEmail);
    if (!match) {
      setErrorMsg("No account found for this email. Create an account or try Quick Demo.");
      return;
    }
    const candidateHash = hashPasswordLocal(cleanEmail, loginPassword);
    if (match.passwordHash !== candidateHash) {
      setErrorMsg("Incorrect password. Please try again.");
      return;
    }

    saveAuthSession({ accountId: match.id, isDemo: false });
    onAuthenticated(match);
  }

  function handleStepANext(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg("Please enter your name.");
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (password.length < 4) {
      setErrorMsg("Password must be at least 4 characters.");
      return;
    }
    const existing = loadAccounts().some((a) => a.email.toLowerCase() === cleanEmail);
    if (existing) {
      setErrorMsg("An account with this email already exists. Sign in instead.");
      return;
    }
    setSignupStep("B");
  }

  function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const cleanMulti = multiBusinesses.map((b) => b.trim()).filter(Boolean);

    if (workCategory === "BUSINESS" && !businessName.trim()) {
      setErrorMsg("Please enter your business or shop name.");
      return;
    }
    if (workCategory === "MULTI_BUSINESS" && cleanMulti.length < 2) {
      setErrorMsg("Please enter at least 2 business names.");
      return;
    }

    const account: UserAccount = {
      id: `acct-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPasswordLocal(cleanEmail, password),
      language,
      workCategory,
      isDemo: false,
      createdAt: new Date().toISOString(),
      workspaces: buildWorkspacesForPersona({
        name: cleanName,
        workCategory,
        businessName,
        businesses: cleanMulti,
      }),
      avgDailyEarningPaise:
        workCategory === "DAILY_WAGER"
          ? parseRupeesToPaise(avgDailyRupees) ?? 0
          : undefined,
      workDaysPerWeek:
        workCategory === "DAILY_WAGER"
          ? Math.min(7, Math.max(1, Number.parseInt(workDaysPerWeek, 10) || 6))
          : undefined,
      monthlySalaryPaise:
        workCategory === "SALARIED"
          ? parseRupeesToPaise(monthlySalaryRupees) ?? 0
          : undefined,
      salaryDayOfMonth:
        workCategory === "SALARIED"
          ? Math.min(31, Math.max(1, Number.parseInt(salaryDay, 10) || 1))
          : undefined,
      businessName:
        workCategory === "BUSINESS" ? businessName.trim() : undefined,
      avgMonthlyRevenuePaise:
        workCategory === "BUSINESS"
          ? parseRupeesToPaise(avgMonthlyRevRupees) ?? 0
          : undefined,
      businesses: workCategory === "MULTI_BUSINESS" ? cleanMulti : undefined,
      combinedMonthlyRevenuePaise:
        workCategory === "MULTI_BUSINESS"
          ? parseRupeesToPaise(combinedRevRupees) ?? 0
          : undefined,
    };

    const existing = loadAccounts();
    saveAccounts([...existing, account]);
    saveAuthSession({ accountId: account.id, isDemo: false });
    onAuthenticated(account);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F5F7] p-4">
      <div
        className={`w-full rounded-3xl border border-[#E4E7EC] bg-white p-6 shadow-[0_8px_32px_rgba(16,24,40,0.06)] sm:p-8 ${
          mode === "signup" && signupStep === "B" ? "max-w-2xl" : "max-w-md"
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111827] text-white">
              <PiggyBank className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="leading-tight">
              <span className="text-base font-bold tracking-tight text-[#111827]">
                Undiyal
              </span>{" "}
              <span className="text-xs font-medium text-[#667085]">உண்டியல்</span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[10px] font-semibold text-[#4F46E5]">
            <ShieldCheck className="h-3 w-3" />
            Verified Math
          </span>
        </div>

        <h1 className="mt-5 font-serif text-3xl font-normal tracking-tight text-[#111827]">
          {mode === "login"
            ? "Welcome back."
            : signupStep === "A"
              ? "Create your account."
              : "How do you earn?"}
        </h1>
        <p className="mt-1 text-xs text-[#667085]">
          {mode === "login"
            ? "Sign in to your private AI money & savings workspace."
            : signupStep === "A"
              ? "Step 1 of 2 — Starts clean with zero sample clutter."
              : "Step 2 of 2 — We adapt your workspaces & charts to match."}
        </p>

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
            {errorMsg}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Email
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#D0D5DD] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Password
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#D0D5DD] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
              />
            </div>

            <button
              type="submit"
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F2937]"
            >
              Sign In
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-[#667085]">New to Undiyal?</span>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setMode("signup");
                  setSignupStep("A");
                }}
                className="cursor-pointer font-semibold text-[#4F46E5] hover:underline"
              >
                Create Account
              </button>
            </div>

            <div className="border-t border-[#E4E7EC] pt-4">
              <button
                type="button"
                onClick={handleQuickDemo}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E4E7EC] bg-[#FAFAFB] px-4 py-2 text-xs font-semibold text-[#344054] transition hover:border-[#4F46E5]/40 hover:bg-[#EEF2FF]/60 hover:text-[#4F46E5]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Judge / Quick Demo (Ramesh Kirana)
              </button>
            </div>
          </form>
        ) : signupStep === "A" ? (
          <form onSubmit={handleStepANext} className="mt-5 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Priya Nair"
                className="w-full rounded-xl border border-[#D0D5DD] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#D0D5DD] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                className="w-full rounded-xl border border-[#D0D5DD] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#344054]">
                Preferred Language
              </label>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] p-1">
                {([
                  { code: "EN" as const, label: "English" },
                  { code: "TA" as const, label: "தமிழ்" },
                  { code: "HI" as const, label: "हिन्दी" },
                ]).map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLanguage(opt.code)}
                    className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
                      language === opt.code
                        ? "bg-[#EEF2FF] text-[#4F46E5]"
                        : "text-[#667085] hover:text-[#111827]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F2937]"
            >
              Continue to Step 2
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-[#667085]">Already have an account?</span>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setMode("login");
                }}
                className="cursor-pointer font-semibold text-[#4F46E5] hover:underline"
              >
                Sign In
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCreateAccount} className="mt-5 space-y-4">
            {/* 4 Illustrated Persona Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PERSONA_OPTIONS.map((opt) => {
                const selected = workCategory === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWorkCategory(opt.id)}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition ${
                      selected
                        ? "border-[#4F46E5] bg-[#EEF2FF]/50 ring-2 ring-[#4F46E5]/15"
                        : "border-[#E4E7EC] bg-white hover:border-[#4F46E5]/40"
                    }`}
                  >
                    <PersonaIllustration
                      category={opt.id}
                      className="h-14 w-14 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold text-[#111827]">
                          {opt.title}
                        </span>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#667085]">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Persona-specific follow-up baseline inputs */}
            <div className="rounded-2xl border border-[#E4E7EC] bg-[#FAFAFB] p-4">
              {workCategory === "DAILY_WAGER" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Avg Daily Earning (₹)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={avgDailyRupees}
                      onChange={(e) => setAvgDailyRupees(e.target.value)}
                      placeholder="e.g., 850"
                      className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Work Days / Week
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={7}
                      value={workDaysPerWeek}
                      onChange={(e) => setWorkDaysPerWeek(e.target.value)}
                      className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {workCategory === "SALARIED" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Monthly Salary (₹)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={monthlySalaryRupees}
                      onChange={(e) => setMonthlySalaryRupees(e.target.value)}
                      placeholder="e.g., 45000"
                      className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Salary Day of Month
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={salaryDay}
                      onChange={(e) => setSalaryDay(e.target.value)}
                      className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {workCategory === "BUSINESS" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Business / Shop Name
                    </label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g., Sri Lakshmi Traders"
                      className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Avg Monthly Revenue (₹)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={avgMonthlyRevRupees}
                      onChange={(e) => setAvgMonthlyRevRupees(e.target.value)}
                      placeholder="e.g., 120000"
                      className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {workCategory === "MULTI_BUSINESS" && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#344054]">
                      Business Names (2–3)
                    </label>
                    {multiBusinesses.map((biz, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={biz}
                          onChange={(e) =>
                            setMultiBusinesses((prev) =>
                              prev.map((item, i) => (i === idx ? e.target.value : item))
                            )
                          }
                          placeholder={`Business ${idx + 1} name`}
                          className="flex-1 rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
                        />
                        {multiBusinesses.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setMultiBusinesses((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            aria-label="Remove business"
                            className="cursor-pointer rounded-lg p-2 text-[#98A2B3] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    {multiBusinesses.length < 3 && (
                      <button
                        type="button"
                        onClick={() => setMultiBusinesses((prev) => [...prev, ""])}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add 3rd business
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#344054]">
                      Combined Monthly Revenue (₹)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={combinedRevRupees}
                      onChange={(e) => setCombinedRevRupees(e.target.value)}
                      placeholder="e.g., 250000"
                      className="w-full rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setSignupStep("A");
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D0D5DD] bg-white px-4 py-2.5 text-xs font-semibold text-[#344054] hover:bg-[#F9FAFB]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>

              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F2937]"
              >
                Launch Clean Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
