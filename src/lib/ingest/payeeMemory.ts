/**
 * Payee memory store for remembering user-tagged Personal (HOME) vs Shop (BUSINESS) overrides.
 * Uses Supabase when configured; gracefully falls back to process-local memory for local testing.
 */

import { createClient } from "@supabase/supabase-js";
import type { StatementCategory } from "@/lib/ingest/types";
import type { WorkspaceType } from "@/lib/math";

export interface PayeeMemoryEntry {
  normalizedPayee: string;
  workspaceType: WorkspaceType;
  category: StatementCategory;
  isOwnAccount?: boolean;
}

const localPayeeMemory = new Map<string, PayeeMemoryEntry>();

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function lookupPayeeMemory(
  normalizedPayee: string
): Promise<PayeeMemoryEntry | null> {
  const local = localPayeeMemory.get(normalizedPayee);
  if (local) return local;

  const client = getSupabaseAdmin();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from("payees")
      .select("normalized_name, default_category, is_own_account, workspaces(type)")
      .eq("normalized_name", normalizedPayee)
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    const wsRel = data.workspaces as { type?: string } | { type?: string }[] | null;
    const wsTypeRaw = Array.isArray(wsRel) ? wsRel[0]?.type : wsRel?.type;
    const workspaceType: WorkspaceType = wsTypeRaw === "BUSINESS" ? "BUSINESS" : "HOME";

    const entry: PayeeMemoryEntry = {
      normalizedPayee,
      workspaceType,
      category: (data.default_category as StatementCategory) || "Other",
      isOwnAccount: Boolean(data.is_own_account),
    };
    localPayeeMemory.set(normalizedPayee, entry);
    return entry;
  } catch {
    return null;
  }
}

export function rememberPayeeLocal(entry: PayeeMemoryEntry): void {
  localPayeeMemory.set(entry.normalizedPayee, entry);
}

export function clearLocalPayeeMemory(): void {
  localPayeeMemory.clear();
}

export function getSupabaseClientIfConfigured() {
  return getSupabaseAdmin();
}
