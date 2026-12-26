-- ============================================================================
-- Undiyal (உண்டியல்) — 100% Synthetic 30-Day Demo Seed ("Ramesh Kirana")
-- Safe for public repositories. ZERO real financial data or phone numbers.
--
-- Fixed IDs make this seed idempotent (safe to re-run):
--   Demo user_id : 00000000-0000-4000-8000-000000000001
--   HOME ws      : 10000000-0000-4000-8000-000000000001
--   BUSINESS ws  : 10000000-0000-4000-8000-000000000002
-- ============================================================================

-- 1. Workspaces (Home + Ramesh Kirana Shop)
insert into public.workspaces (id, user_id, type, name, opening_balance_paise, buffer_days)
values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'HOME', 'Ramesh Home', 2200000, 7),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'BUSINESS', 'Ramesh Kirana', 3700000, 3)
on conflict (id) do nothing;

-- 2. Payees (3 udhaar customers + 1 own account + everyday merchants)
insert into public.payees (id, user_id, normalized_name, default_workspace_id, default_category, is_own_account, phone)
values
  ('20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'suresh', '10000000-0000-4000-8000-000000000002', 'udhaar', false, '+91-90000-00001'),
  ('20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'ramesh savings bank', '10000000-0000-4000-8000-000000000001', 'transfer', true, null),
  ('20000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'swiggy zomato delivery', '10000000-0000-4000-8000-000000000001', 'food_delivery', false, null),
  ('20000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'corner tea bakery', '10000000-0000-4000-8000-000000000001', 'tea_snacks', false, null),
  ('20000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', 'murugan landlord', '10000000-0000-4000-8000-000000000001', 'rent', false, '+91-90000-00002'),
  ('20000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', 'annamalai wholesale', '10000000-0000-4000-8000-000000000002', 'restock', false, '+91-90000-00003'),
  ('20000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000001', 'shop counter sales', '10000000-0000-4000-8000-000000000002', 'sales', false, null),
  ('20000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000001', 'fresh mart groceries', '10000000-0000-4000-8000-000000000001', 'groceries', false, null),
  ('20000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000001', 'karthik', '10000000-0000-4000-8000-000000000002', 'udhaar', false, '+91-90000-00004'),
  ('20000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000001', 'priya', '10000000-0000-4000-8000-000000000002', 'udhaar', false, '+91-90000-00005')
on conflict (id) do nothing;

-- 3. Realistic 30-Day Transactions (28 rows covering Home, Shop, Leaks, Own Transfer & 3 Udhaar entries)
insert into public.transactions (
  id, user_id, workspace_id, payee_id, type, amount_paise, category,
  payment_mode, dedup_hash, source, note, occurred_at, status
)
values
  -- Home: 30-day income, needs, wants, leaks, own transfer
  ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'INCOME', 1300000, 'salary_draw', 'BANK', 'seed-h-01', 'seed_demo', 'Monthly household draw', now() - interval '28 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005', 'EXPENSE', 950000, 'rent', 'BANK', 'seed-h-02', 'seed_demo', 'House rent', now() - interval '26 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'EXPENSE', 96000, 'food_delivery', 'UPI', 'seed-h-03', 'seed_demo', 'Swiggy family dinner', now() - interval '24 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null, 'EXPENSE', 60000, 'impulse_upi', 'UPI', 'seed-h-04', 'seed_demo', 'Impulse gadget accessory', now() - interval '21 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'EXPENSE', 163000, 'tea_snacks', 'CASH', 'seed-h-05', 'seed_demo', 'Evening snacks & tea', now() - interval '19 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'INCOME', 1300000, 'salary_draw', 'BANK', 'seed-h-06', 'seed_demo', 'Mid-month household draw', now() - interval '17 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000008', 'EXPENSE', 505000, 'groceries', 'UPI', 'seed-h-07', 'seed_demo', 'Monthly household groceries', now() - interval '15 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'EXPENSE', 105000, 'food_delivery', 'UPI', 'seed-h-08', 'seed_demo', 'Zomato biryani night', now() - interval '13 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null, 'EXPENSE', 180000, 'electricity', 'UPI', 'seed-h-09', 'seed_demo', 'TNEB electricity bill', now() - interval '11 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null, 'EXPENSE', 240000, 'shopping', 'UPI', 'seed-h-10', 'seed_demo', 'Weekend clothes shopping', now() - interval '9 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'EXPENSE', 89000, 'food_delivery', 'UPI', 'seed-h-11', 'seed_demo', 'Swiggy lunch combo', now() - interval '6 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null, 'EXPENSE', 64000, 'medical', 'CASH', 'seed-h-12', 'seed_demo', 'Pharmacy medicines', now() - interval '6 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null, 'EXPENSE', 85000, 'impulse_upi', 'UPI', 'seed-h-13', 'seed_demo', 'Impulse flash deal', now() - interval '5 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'OWN_TRANSFER', 500000, 'transfer', 'UPI', 'seed-h-14', 'seed_demo', 'Own-account transfer to savings', now() - interval '4 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'EXPENSE', 112000, 'food_delivery', 'UPI', 'seed-h-15', 'seed_demo', 'Zomato weekend order', now() - interval '3 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000016', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null, 'EXPENSE', 60000, 'fuel_transport', 'UPI', 'seed-h-16', 'seed_demo', 'HPCL petrol bunk', now() - interval '2 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000017', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'INCOME', 900000, 'salary_draw', 'UPI', 'seed-h-17', 'seed_demo', 'Weekly household draw', now() - interval '2 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000018', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000008', 'EXPENSE', 115000, 'groceries', 'UPI', 'seed-h-18', 'seed_demo', 'Fresh vegetables', now() - interval '1 day', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000019', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'EXPENSE', 32000, 'tea_snacks', 'CASH', 'seed-h-19', 'seed_demo', 'Corner tea & bakery', now() - interval '1 day', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'EXPENSE', 78000, 'food_delivery', 'UPI', 'seed-h-20', 'seed_demo', 'Swiggy late dinner', now(), 'APPROVED'),

  -- Prior-month baselines for leak detector
  ('30000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'EXPENSE', 260000, 'food_delivery', 'UPI', 'seed-h-prev-food', 'seed_demo', 'Prior 30d food delivery', now() - interval '45 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000022', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'EXPENSE', 120000, 'tea_snacks', 'CASH', 'seed-h-prev-tea', 'seed_demo', 'Prior 30d tea & snacks', now() - interval '42 days', 'APPROVED'),

  -- Shop: sales, restock, and 3 realistic udhaar entries
  ('30000000-0000-4000-8000-000000000023', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000007', 'INCOME', 4700000, 'sales', 'UPI', 'seed-b-01', 'seed_demo', 'Opening month counter sales', now() - interval '25 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000024', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000006', 'EXPENSE', 3600000, 'restock', 'BANK', 'seed-b-02', 'seed_demo', 'Sri Murugan wholesale restock', now() - interval '20 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000025', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'UDHAAR_GIVEN', 325000, 'udhaar', 'CASH', 'seed-u-suresh', 'seed_demo', 'Overdue kirana credit — Suresh', now() - interval '18 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000026', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000009', 'UDHAAR_GIVEN', 140000, 'udhaar', 'CASH', 'seed-u-karthik', 'seed_demo', 'Festival provision pack — Karthik (due soon)', now() - interval '5 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000027', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000010', 'UDHAAR_GIVEN', 120000, 'udhaar', 'CASH', 'seed-u-priya-given', 'seed_demo', 'Priya credit groceries', now() - interval '12 days', 'APPROVED'),
  ('30000000-0000-4000-8000-000000000028', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000010', 'REPAYMENT', 40000, 'udhaar', 'UPI', 'seed-u-priya-repay', 'seed_demo', 'Priya partial repayment (₹800 remaining)', now() - interval '2 days', 'APPROVED')
on conflict (id) do nothing;

-- 4. Committed Outflows (next 14 days)
insert into public.committed_outflows (id, user_id, workspace_id, title, amount_paise, due_date, is_paid)
values
  ('40000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'House Rent', 950000, current_date + 5, false),
  ('40000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Electricity Bill', 180000, current_date + 8, false),
  ('40000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Mobile & Fiber', 140000, current_date + 11, false),
  ('40000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Wholesale Restock Invoice', 2100000, current_date + 3, false),
  ('40000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Shop Rent', 600000, current_date + 6, false),
  ('40000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Shop Power & Cold Storage', 150000, current_date + 10, false)
on conflict (id) do nothing;

-- 5. Savings Goal (Emergency Fund: ₹18,000 / ₹50,000)
insert into public.savings_goals (id, user_id, workspace_id, title, target_paise, saved_paise, target_date)
values
  ('50000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Emergency Fund', 5000000, 1800000, current_date + 180)
on conflict (id) do nothing;
