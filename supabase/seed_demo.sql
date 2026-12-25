-- ============================================================================
-- Undiyal (உண்டியல்) — 100% Synthetic Demo Seed ("Ramesh Kirana")
-- Safe for public repositories. ZERO real financial data or phone numbers.
--
-- Fixed IDs make this seed idempotent (safe to re-run):
--   Demo user_id : 00000000-0000-4000-8000-000000000001
--   HOME ws      : 10000000-0000-4000-8000-000000000001
--   BUSINESS ws  : 10000000-0000-4000-8000-000000000002
--
-- To bind this demo data to a real Supabase Auth user, replace
-- '00000000-0000-4000-8000-000000000001' with your user's UUID from auth.users.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Workspaces (Home + Ramesh Kirana Shop)
-- ----------------------------------------------------------------------------
insert into public.workspaces (id, user_id, type, name, opening_balance_paise, buffer_days)
values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'HOME', 'Ramesh Home', 2200000, 7),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'BUSINESS', 'Ramesh Kirana', 3700000, 3)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 2. Payees (includes 1 overdue udhaar customer "Suresh" + 1 own account)
-- ----------------------------------------------------------------------------
insert into public.payees (id, user_id, normalized_name, default_workspace_id, default_category, is_own_account, phone)
values
  ('20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'suresh', '10000000-0000-4000-8000-000000000002', 'udhaar', false, '+91-90000-00001'),
  ('20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'ramesh savings bank', '10000000-0000-4000-8000-000000000001', 'transfer', true, null),
  ('20000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'quickbite delivery', '10000000-0000-4000-8000-000000000001', 'food_delivery', false, null),
  ('20000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'corner tea stall', '10000000-0000-4000-8000-000000000001', 'tea_snacks', false, null),
  ('20000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', 'murugan landlord', '10000000-0000-4000-8000-000000000001', 'rent', false, '+91-90000-00002'),
  ('20000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', 'annamalai wholesale', '10000000-0000-4000-8000-000000000002', 'restock', false, '+91-90000-00003'),
  ('20000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000001', 'shop counter sales', '10000000-0000-4000-8000-000000000002', 'sales', false, null),
  ('20000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000001', 'fresh mart groceries', '10000000-0000-4000-8000-000000000001', 'groceries', false, null)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 3. Transactions
--    - 1 overdue udhaar from Suresh: ₹3,250 (325000 paise)
--    - 2 Home spending leaks (current 30d vs prior 30d):
--        * food_delivery: ₹4,800 (current) vs ₹2,600 (prior) -> +84.6%
--        * tea_snacks   : ₹1,950 (current) vs ₹1,200 (prior) -> +62.5%
--    - 1 OWN_TRANSFER excluded from income/expense totals
-- ----------------------------------------------------------------------------
insert into public.transactions (
  id, user_id, workspace_id, payee_id, type, amount_paise, category,
  payment_mode, dedup_hash, source, note, occurred_at, status
)
values
  -- Home income (monthly owner draw from kirana shop)
  ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'INCOME', 3500000, 'salary_draw', 'UPI', 'demo-home-inc-curr-01', 'seed_demo', 'Monthly household draw', now() - interval '20 days', 'APPROVED'),

  -- Home essential groceries (supports avg daily essential ₹600 -> 7d buffer ₹4,200)
  ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000008', 'EXPENSE', 1800000, 'groceries', 'UPI', 'demo-home-groc-curr-01', 'seed_demo', 'Monthly household essentials & vegetables', now() - interval '10 days', 'APPROVED'),

  -- Leak 1: food_delivery (current 30d = ₹4,800 vs prior 30d = ₹2,600)
  ('30000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'EXPENSE', 260000, 'food_delivery', 'UPI', 'demo-home-food-prev-01', 'seed_demo', 'Prior month food delivery orders', now() - interval '45 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'EXPENSE', 290000, 'food_delivery', 'UPI', 'demo-home-food-curr-01', 'seed_demo', 'Late-night dinner orders', now() - interval '12 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'EXPENSE', 190000, 'food_delivery', 'UPI', 'demo-home-food-curr-02', 'seed_demo', 'Weekend lunch delivery', now() - interval '4 days', 'APPROVED'),

  -- Leak 2: tea_snacks (current 30d = ₹1,950 vs prior 30d = ₹1,200)
  ('30000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'EXPENSE', 120000, 'tea_snacks', 'CASH', 'demo-home-tea-prev-01', 'seed_demo', 'Prior month evening tea & snacks', now() - interval '42 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'EXPENSE', 195000, 'tea_snacks', 'UPI', 'demo-home-tea-curr-01', 'seed_demo', 'Daily tea & bakery snacks', now() - interval '5 days', 'APPROVED'),

  -- Own-account transfer (MUST be excluded from spending & income totals)
  ('30000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'OWN_TRANSFER', 500000, 'transfer', 'UPI', 'demo-own-transfer-01', 'seed_demo', 'Self-transfer to savings account', now() - interval '7 days', 'APPROVED'),

  -- Shop counter sales (INCOME)
  ('30000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000007', 'INCOME', 14200000, 'sales', 'UPI', 'demo-shop-sales-01', 'seed_demo', 'Weekly kirana counter sales', now() - interval '3 days', 'APPROVED'),

  -- Shop wholesale restock (supports avg daily restock ₹4,000 -> 3d buffer ₹12,000)
  ('30000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000006', 'EXPENSE', 12000000, 'restock', 'BANK', 'demo-shop-restock-01', 'seed_demo', 'Rice, dal, oil wholesale restock', now() - interval '6 days', 'APPROVED'),

  -- Overdue Udhaar given to Suresh: ₹3,250 (325000 paise) — excluded from availableCashPaise
  ('30000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'UDHAAR_GIVEN', 325000, 'udhaar', 'CASH', 'demo-udhaar-suresh-01', 'seed_demo', 'Overdue kirana credit — Suresh (promised 10 days ago)', now() - interval '18 days', 'APPROVED')
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. Committed Outflows (next 14 days)
--    Home total: ₹12,700 (1270000 paise) -> Safe to Save = ₹5,100
--    Shop total: ₹28,500 (2850000 paise) -> Safe to Save = ₹0 (shortfall ₹3,500)
-- ----------------------------------------------------------------------------
insert into public.committed_outflows (id, user_id, workspace_id, title, amount_paise, due_date, is_paid)
values
  -- Home outflows = ₹12,700
  ('40000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'House Rent', 950000, current_date + 5, false),
  ('40000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Electricity Bill', 180000, current_date + 8, false),
  ('40000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Mobile & Fiber', 140000, current_date + 11, false),

  -- Shop outflows = ₹28,500
  ('40000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Wholesale Restock Invoice', 2100000, current_date + 3, false),
  ('40000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Shop Rent', 600000, current_date + 6, false),
  ('40000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Shop Power & Cold Storage', 150000, current_date + 10, false)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 5. Savings Goal (Emergency Fund: ₹18,000 / ₹50,000)
-- ----------------------------------------------------------------------------
insert into public.savings_goals (id, user_id, workspace_id, title, target_paise, saved_paise, target_date)
values
  ('50000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Emergency Fund', 5000000, 1800000, current_date + 180)
on conflict (id) do nothing;
