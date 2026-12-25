-- ============================================================================
-- Undiyal (உண்டியல்) — Supabase Free-Tier Schema
-- Track: Save More Money (Sarvam AI Year-End Hackathon)
--
-- DESIGN RULES:
--   1. All monetary values are stored strictly as BIGINT integer paise
--      (e.g., ₹100.50 = 10050, ₹1,25,000 = 12500000). Never FLOAT/NUMERIC.
--   2. Row-Level Security (RLS) is enabled on every table with
--      `auth.uid() = user_id` policies.
--   3. One-click runnable in the Supabase SQL Editor.
--      Note: `user_id` intentionally avoids a hard FK to `auth.users` so that
--      synthetic demo seed (`supabase/seed_demo.sql`) can run in one click
--      during hackathon evaluation. Add `REFERENCES auth.users(id)` when
--      locking down to authenticated-only deployments.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. workspaces (strictly separated HOME vs BUSINESS finances)
-- ----------------------------------------------------------------------------
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  type text not null check (type in ('HOME', 'BUSINESS')),
  name text not null,
  opening_balance_paise bigint not null default 0,
  buffer_days int not null default 7 check (buffer_days >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_workspaces_user_id on public.workspaces (user_id);

-- ----------------------------------------------------------------------------
-- 2. payees (canonical payee memory + own-account recognition)
-- ----------------------------------------------------------------------------
create table if not exists public.payees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  normalized_name text not null,
  default_workspace_id uuid references public.workspaces(id) on delete set null,
  default_category text,
  is_own_account boolean not null default false,
  phone text
);

create index if not exists idx_payees_user_id on public.payees (user_id);
create unique index if not exists idx_payees_user_normalized_name
  on public.payees (user_id, normalized_name);

-- ----------------------------------------------------------------------------
-- 3. transactions (immutable ledger of integer-paise entries)
-- ----------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  payee_id uuid references public.payees(id) on delete set null,
  type text not null check (
    type in (
      'INCOME',
      'EXPENSE',
      'OWN_TRANSFER',
      'UDHAAR_GIVEN',
      'UDHAAR_TAKEN',
      'REPAYMENT'
    )
  ),
  amount_paise bigint not null check (amount_paise >= 0),
  category text not null,
  payment_mode text,
  dedup_hash text,
  source text,
  note text,
  occurred_at timestamptz not null default now(),
  status text not null default 'APPROVED'
);

create index if not exists idx_transactions_user_id on public.transactions (user_id);
create index if not exists idx_transactions_workspace_occurred
  on public.transactions (workspace_id, occurred_at desc);
create unique index if not exists idx_transactions_user_dedup_hash
  on public.transactions (user_id, dedup_hash)
  where dedup_hash is not null;

-- ----------------------------------------------------------------------------
-- 4. committed_outflows (upcoming bills, rent, restock invoices)
-- ----------------------------------------------------------------------------
create table if not exists public.committed_outflows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  amount_paise bigint not null check (amount_paise >= 0),
  due_date date not null,
  is_paid boolean not null default false
);

create index if not exists idx_committed_outflows_workspace_due
  on public.committed_outflows (workspace_id, due_date asc);

-- ----------------------------------------------------------------------------
-- 5. savings_goals (Emergency Fund, school fees, festival savings, etc.)
-- ----------------------------------------------------------------------------
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  target_paise bigint not null check (target_paise > 0),
  saved_paise bigint not null default 0 check (saved_paise >= 0),
  target_date date
);

create index if not exists idx_savings_goals_user_id on public.savings_goals (user_id);

-- ----------------------------------------------------------------------------
-- 6. proposals (human-in-the-loop staging queue for AI-proposed mutations)
-- ----------------------------------------------------------------------------
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  tool_name text not null,
  payload_json jsonb not null default '{}'::jsonb,
  proposal_hash text not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_proposals_user_status on public.proposals (user_id, status);
create unique index if not exists idx_proposals_user_hash
  on public.proposals (user_id, proposal_hash);

-- ============================================================================
-- Row-Level Security (RLS) — auth.uid() = user_id on every table
-- ============================================================================

alter table public.workspaces enable row level security;
alter table public.payees enable row level security;
alter table public.transactions enable row level security;
alter table public.committed_outflows enable row level security;
alter table public.savings_goals enable row level security;
alter table public.proposals enable row level security;

-- workspaces policies
drop policy if exists "workspaces_select_own" on public.workspaces;
create policy "workspaces_select_own" on public.workspaces
  for select using (auth.uid() = user_id);

drop policy if exists "workspaces_insert_own" on public.workspaces;
create policy "workspaces_insert_own" on public.workspaces
  for insert with check (auth.uid() = user_id);

drop policy if exists "workspaces_update_own" on public.workspaces;
create policy "workspaces_update_own" on public.workspaces
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workspaces_delete_own" on public.workspaces;
create policy "workspaces_delete_own" on public.workspaces
  for delete using (auth.uid() = user_id);

-- payees policies
drop policy if exists "payees_select_own" on public.payees;
create policy "payees_select_own" on public.payees
  for select using (auth.uid() = user_id);

drop policy if exists "payees_insert_own" on public.payees;
create policy "payees_insert_own" on public.payees
  for insert with check (auth.uid() = user_id);

drop policy if exists "payees_update_own" on public.payees;
create policy "payees_update_own" on public.payees
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "payees_delete_own" on public.payees;
create policy "payees_delete_own" on public.payees
  for delete using (auth.uid() = user_id);

-- transactions policies
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select using (auth.uid() = user_id);

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
  for insert with check (auth.uid() = user_id);

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
  for delete using (auth.uid() = user_id);

-- committed_outflows policies
drop policy if exists "committed_outflows_select_own" on public.committed_outflows;
create policy "committed_outflows_select_own" on public.committed_outflows
  for select using (auth.uid() = user_id);

drop policy if exists "committed_outflows_insert_own" on public.committed_outflows;
create policy "committed_outflows_insert_own" on public.committed_outflows
  for insert with check (auth.uid() = user_id);

drop policy if exists "committed_outflows_update_own" on public.committed_outflows;
create policy "committed_outflows_update_own" on public.committed_outflows
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "committed_outflows_delete_own" on public.committed_outflows;
create policy "committed_outflows_delete_own" on public.committed_outflows
  for delete using (auth.uid() = user_id);

-- savings_goals policies
drop policy if exists "savings_goals_select_own" on public.savings_goals;
create policy "savings_goals_select_own" on public.savings_goals
  for select using (auth.uid() = user_id);

drop policy if exists "savings_goals_insert_own" on public.savings_goals;
create policy "savings_goals_insert_own" on public.savings_goals
  for insert with check (auth.uid() = user_id);

drop policy if exists "savings_goals_update_own" on public.savings_goals;
create policy "savings_goals_update_own" on public.savings_goals
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "savings_goals_delete_own" on public.savings_goals;
create policy "savings_goals_delete_own" on public.savings_goals
  for delete using (auth.uid() = user_id);

-- proposals policies
drop policy if exists "proposals_select_own" on public.proposals;
create policy "proposals_select_own" on public.proposals
  for select using (auth.uid() = user_id);

drop policy if exists "proposals_insert_own" on public.proposals;
create policy "proposals_insert_own" on public.proposals
  for insert with check (auth.uid() = user_id);

drop policy if exists "proposals_update_own" on public.proposals;
create policy "proposals_update_own" on public.proposals
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "proposals_delete_own" on public.proposals;
create policy "proposals_delete_own" on public.proposals
  for delete using (auth.uid() = user_id);
