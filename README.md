# Undiyal (உண்டியல்)

**An AI-first money and savings companion for India — from daily-wage and salaried earners to shopkeepers and multi-business owners.**  
*Built for the Sarvam AI Year-End Hackathon · Track: Save More Money*

---

## What Undiyal Does

Most finance apps are form-heavy ledgers or dashboards with a chatbot bolted on. **Undiyal** (Tamil for *piggy bank*) is **AI-first from the ground up**: speak, type, or upload a bank/UPI statement, and Undiyal turns everyday money into a clear savings plan.

- **Adapts to How You Earn:** Tailored workspaces and `3D | 7D | 30D` analytics for **Daily Wagers**, **Monthly Salaried**, **Single Business**, and **Multi-Business** owners—keeping Personal and Business money strictly separate.
- **Must Spend vs. Can Reduce vs. Can Skip:** Automatically separates essential bills from avoidable spending leaks and calculates **Safe to Save Today** in deterministic code.
- **Realistic Debt & Udhaar Tracker:** Tracks irregular Indian loans (monthly or yearly interest, skipped months, interest-only vs. principal payments) alongside polite *udhaar* reminders with payer-initiated UPI QR codes (`wa.me`).
- **Zero AI Math & Approval-First Trust:** AI handles voice, language, and document reading—**never arithmetic**. Every rupee total is computed in integer-paise TypeScript, and nothing is saved or shared until you click **Approve**.
- **Multilingual & Themeable:** Full **English, Tamil (தமிழ்), and Hindi (हिन्दी)** support plus **Light & Dark Mode** in Settings.

---

## Powered Exclusively by Sarvam AI

Undiyal runs 100% on Sarvam's first-party REST APIs (no third-party AI SDKs):

| Sarvam Product | Model | Role in Undiyal |
| :--- | :--- | :--- |
| **Sarvam 105B** | `sarvam-105b-conversations` | Core AI workspace chat, multilingual Q&A, and structured tool-calling for Approval Cards |
| **Document AI** | `sarvam-vision-v1` | Extracting transaction tables from bank & UPI PDF statements (deleted immediately after parsing) |
| **Sarvam Prism** | `sarvam-prism` | Auto-categorizing unknown payees, flagging spending leaks, and enforcing non-advisory guardrails |
| **Saaras** | `saaras:v4` | Code-mixed Tamil, Hindi, and English voice capture for instant cash and *udhaar* logging |
| **Bulbul** | `bulbul:v4-flash` | On-demand chunked audio read-aloud for Safe-to-Save summaries and AI replies |

---

## Quick Setup (2 Minutes · Free Tier)

### 1. Clone & Install
```bash
git clone https://github.com/Gurumurthy30/Undiyal.git
cd Undiyal
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and add your keys:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SARVAM_API_KEY=
```

### 3. Set up Supabase (optional for Day 1 preview)

1. Create a free project at [supabase.com](https://supabase.com/).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
3. Optionally run [`supabase/seed_demo.sql`](supabase/seed_demo.sql) to load the synthetic "Ramesh Kirana" demo data.

### 4. Test & run

```bash
npm test      # Runs Vitest golden math tests
npm run dev   # Starts Undiyal at http://localhost:3000
```

---

## Tech Stack & Privacy

- **Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, `lucide-react`, Supabase (PostgreSQL + RLS), Vitest, Sarvam AI.
- **Privacy:** All repository data is 100% synthetic. PDF passwords are used only in server memory and never stored. Never commit `.env*` files or real bank statements.
