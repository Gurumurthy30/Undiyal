# Undiyal (உண்டியல்)

AI-first money and savings manager for India, built for the **Sarvam AI Year-End Hackathon (Track: Save More Money)**.

Undiyal helps households and small shopkeepers separate **Personal** and **Shop** money, spot spending leaks, and see **exactly how much is safe to save today** — with deterministic code-verified math and human approval before anything is saved or shared.

## Core Principles

- **Sarvam AI Only:** Built exclusively with Sarvam REST APIs (no third-party AI SDKs).
- **Zero AI Math:** All balances, reconciliation, spending leaks, and Safe-to-Save figures use deterministic TypeScript in integer paise.
- **Approval-First:** Nothing is saved to the ledger or shared without explicit user approval.
- **Multilingual:** UI and AI support for **English, Tamil (தமிழ்), and Hindi (हिन्दी)**.

## Roadmap

- [x] **Day 1:** Floating desktop AI workspace, EN/TA/HI switcher, Supabase schema & synthetic demo seed, integer-paise math engine with Vitest golden tests, and `sarvam-105b-conversations` chat route.
- [ ] **Day 2:** CSV / PDF statement upload (`Document AI`), reconciliation check, deduplication, and spending leak categorization (`Sarvam Prism`).
- [ ] **Day 3:** Voice entry (`Saaras`) with inline approval cards and Vercel deployment.
- [ ] **Day 4:** Read aloud (`Bulbul`), savings paths explorer, and polite *udhaar* reminders.
- [ ] **Day 5:** 1-click demo mode, demo video, and final submission.

## Quick Setup

### 1. Clone & install

```bash
git clone https://github.com/Gurumurthy30/Undiyal.git
cd Undiyal
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in your keys:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SARVAM_API_KEY=
```

### 3. Set up Supabase (optional for Day 1 preview)

1. Create a free project at [supabase.com](https://supabase.com/).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
3. Optionally run [`supabase/seed_demo.sql`](supabase/seed_demo.sql) to load the synthetic "Ramesh Kirana" demo dataset.

### 4. Test & run

```bash
npm test      # Runs Vitest golden math tests
npm run dev   # Starts app at http://localhost:3000
```

## Notes

- All demo data in the repo is 100% synthetic. Never commit `.env*` files or real financial statements.
- Built with Next.js 15, TypeScript, Tailwind CSS, Supabase, Vitest, and Sarvam AI.
