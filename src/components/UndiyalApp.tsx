"use client";

import { useEffect, useState } from "react";
import { PiggyBank } from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { UndiyalWorkspace } from "@/components/UndiyalWorkspace";
import {
  createDemoRameshAccount,
  loadAuthSession,
  resolveAccountBySession,
  saveAuthSession,
  type UserAccount,
} from "@/lib/authStore";
import { loadUserPreferences } from "@/lib/chatStore";

export function UndiyalApp() {
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [checkedSession, setCheckedSession] = useState(false);

  useEffect(() => {
    const prefs = loadUserPreferences();
    document.documentElement.classList.toggle("dark", prefs.theme === "dark");

    const session = loadAuthSession();
    const resolved = resolveAccountBySession(session);
    setAccount(resolved);
    setCheckedSession(true);
  }, []);

  if (!checkedSession) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F4F5F7]">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#111827]">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#111827] text-white">
            <PiggyBank className="h-4 w-4 animate-pulse" />
          </div>
          Undiyal
        </div>
      </div>
    );
  }

  if (!account) {
    return <AuthGate onAuthenticated={setAccount} />;
  }

  return (
    <UndiyalWorkspace
      key={account.id}
      account={account}
      onSignOut={() => {
        saveAuthSession(null);
        setAccount(null);
      }}
      onSwitchToDemo={() => {
        const demo = createDemoRameshAccount();
        saveAuthSession({ accountId: demo.id, isDemo: true });
        setAccount(demo);
      }}
    />
  );
}
