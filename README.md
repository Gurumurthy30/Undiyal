# Undiyal (உண்டியல்)

**An AI-first money and savings workspace for India — from daily-wage and salaried earners to shopkeepers and business owners.**

*Built for the Sarvam AI Year-End Hackathon · Track: Save More Money*

---

## What We're Building & Why It's Different

Most finance apps are either form-heavy ledgers or dashboards with a chatbot bolted on. **Undiyal** (Tamil for *piggy bank*) is **AI-first from the ground up**: speak, type, or drop a bank/UPI statement, and turn messy money records into verified clarity.

- **Built for Everyone:** Works for a salaried employee tracking monthly leaks or a shopkeeper separating **Personal** and **Shop** money in one place.
- **Zero Hallucinated Rupees:** AI handles language, voice, and document reading — **never math**. Every balance, check, spending leak, and **Safe to Save Today** figure is computed in deterministic TypeScript (integer paise).
- **Approval-First Trust:** Nothing is saved to your ledger or shared with anyone until you explicitly tap **Approve**.
- **Native Multilingual UX:** Full interface and AI support in **English, Tamil (தமிழ்), and Hindi (हिन्दी)**.

---

## Powered Exclusively by Sarvam AI

Undiyal runs 100% on Sarvam's first-party REST APIs (no third-party AI SDKs):

| Sarvam Product | Model | Where It's Used in Undiyal |
| :--- | :--- | :--- |
| **Sarvam 105B** | `sarvam-105b-conversations` | Core AI chat, multilingual Q&A, and structured approval cards |
| **Document AI** | `sarvam-vision-v1` | Reading tables from bank & UPI PDF statements (including password-protected PDFs in server RAM) |
| **Sarvam Prism** | `sarvam-prism` | Categorizing unknown payees, flagging spending leaks, and safety guardrails |
| **Saaras** | `saaras:v4` | Tamil, Hindi, and English voice capture for quick cash and *udhaar* entries |
| **Bulbul** | `bulbul:v4-flash` | Natural read-aloud audio for Safe-to-Save summaries and answers |

---

## 5-Day Build Plan (Dec 25–29, 2026)

- [x] **Day 1 — Setup & Workspace:** Built the app layout, EN/TA/HI language switcher, database schema with sample data, exact math engine with tests, and live Sarvam AI chat.
- [ ] **Day 2 — Statement Upload:** Upload CSV or PDF bank statements, remove duplicates, check totals, group spending, and spot money leaks.
- [ ] **Day 3 — Voice Entry:** Speak in Tamil, Hindi, or English to log cash and *udhaar* with simple approve-to-save cards, and deploy live.
- [ ] **Day 4 — Voice Readout & Reminders:** Listen to summaries aloud, explore safe saving options, and send polite *udhaar* reminders with UPI QR.
- [ ] **Day 5 — Polish & Demo:** Add 1-click demo mode, test the full flow, record a 3-minute demo video, and submit.

---

## Quick Setup (2 Minutes · Free Tier)

### 1. Clone & install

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
