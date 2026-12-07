# FounderReach India

A deterministic, zero-paid-API cold-emailing web application built for job seekers targeting startups in India.

Upload your CV PDF (parsed privately in your browser), rank Indian startup founders by verified background overlaps, draft concise fact-locked emails, send from your own mailbox, and track every outreach in Kanban or Table view.

**Live App:** [cold-emailing-tool-01.vercel.app](https://cold-emailing-tool-01.vercel.app)

---

## Features

- **5-Step Guided Workflow** (`/start` → `/people` → `/people/[id]` → `/email/[id]` → `/tracker`) with a persistent workflow progress bar:
  1. **Add Background (`/start`)**: Client-side PDF CV extraction via `pdfjs-dist` (your CV file never leaves your device), manual chip entry with source hints (`Found in CV`, `Guessed from keywords`, `Added manually`), or **"Try a sample profile"** (fictional student background saved only to your own account).
  2. **Find the Right People (`/people`)**: Deterministic ranking (`+3` shared college, `+3` shared past company, `+2` skill/sector overlap, `+1` matching city) with alias normalization, search, sector/stage/city filters, minimum score slider, and shortlist toggling.
  3. **Founder Profile (`/people/[id]`)**: Career timeline, startup story, why it's a good place to work, email verification badge (`verified` / `risky` / `unknown`), and public source links.
  4. **Fact-Locked Email Composer (`/email/[id]`)**: Three concise (`< 120` words) tone variants (**Overlap-led**, **Question-led**, **Project-led**), **Claims Check** mapping each sentence to **Facts Used**, **Facts Used** panel, auto-saved drafts, and one-click **Open in Gmail**, **Open in Outlook**, **Open in mail app (`mailto:`)**, or **Copy**—followed by a `"Did you send this email?"` confirmation prompt.
  5. **Outreach Tracker (`/tracker`)**: Default drag-and-drop **Kanban board** with optimistic instant updates + **Table view**, private notes, `status_history` timeline, automatic 5-day follow-up reminders, and CSV export.
- **Score Breakdown & Data Transparency (`/data`)**: Visual per-category score breakdown bars (`College`, `Company`, `Skill/Sector`, `City`) on People cards & profiles, plus a public `/data` page showing live DB counts of startups, founders, email verification statuses, and sources.
- **Dashboard & Directory (`/dashboard`, `/explore`)**: Workspace overview with KPI cards, next suggested action, getting-started checklist, top 3 matches, recent activity timeline, and a searchable startup/founder directory.
- **Command Palette & Shortcuts**: Press `Cmd/Ctrl + K` to jump to any page or founder; `G` then `D/S/P/T` for navigation; `?` for the shortcut modal.
- **First-Run Interactive Product Tour**: Spotlight-anchored 7-step tour that runs once on first login and can be replayed anytime via **Take a tour** in the top bar.
- **Account & Privacy Controls (`/settings`, `/privacy`, `/terms`)**: Edit profile facts, change password, toggle light/dark editorial theme, export all account data as JSON/CSV, or permanently delete your account and data.
- **Multi-User Auth & Row-Level Security**: `@supabase/ssr` cookie sessions with PostgreSQL RLS (`auth.uid() = user_id` on user tables; `authenticated` read-only on `startups` and `founders`).

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling**: Tailwind CSS v4 with light-first editorial tokens (`#FAF7F2`, `#0F7B6C`, `#FF6B4A`) and AA-contrast dark mode
- **Fonts**: `Fraunces` (display), `Inter` (UI), `JetBrains Mono` (labels/metrics)
- **Database & Auth**: Supabase (PostgreSQL + Row-Level Security + `@supabase/ssr`)
- **PDF Parsing**: `pdfjs-dist` (100% browser-side, zero file uploads)
- **Validation**: `zod`
- **Hosting**: Vercel

---

## Step-by-Step Local Setup

### 1. Clone & install dependencies

```bash
git clone https://github.com/pagadalacharankarthik/Cold-Emailing-Tool.git
cd Cold-Emailing-Tool
npm install
```

### 2. Create and configure Supabase

1. Create a free-tier project at [supabase.com](https://supabase.com).
2. Open the **Supabase SQL Editor** and run these three files **in order**:
   1. `supabase/schema.sql` (creates `startups`, `founders`, `profiles`, `outreach`, `status_history`, `shortlist`, `email_send_logs`)
   2. `supabase/migrations/002_auth.sql` (enables per-user `auth.uid()` RLS policies)
   3. `supabase/migrations/003_tour.sql` (adds `tour_completed` and `tour_step` columns to `profiles`)
   4. `supabase/migrations/004_plans.sql` (creates `plan_waitlist` table with per-user RLS policies)
   5. `supabase/migrations/005_pro_plan_and_public_fact.sql` (adds `profiles.plan`, `founders.public_fact`, and `startups.short_summary`)
3. In **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` (for local dev) or your production Vercel URL
   - **Redirect URLs**:
     - `http://localhost:3000/**`
     - `https://<your-domain>.vercel.app/**`

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase keys (never commit `.env.local`):

```bash
cp .env.example .env.local
```

| Variable | Scope | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Your Supabase `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server / CLI only** | Used by `scripts/import.ts`, `scripts/email_check.ts`, and `DELETE /api/account` (`auth.admin.deleteUser`); never exposed to browser |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Public | `true` to show "Continue with Google" on `/login`, `false` to hide |
| `NEXT_PUBLIC_REQUIRE_EMAIL_CONFIRMATION` | Public | `false` for instant signup (match Supabase **Confirm email = OFF**); `true` for inbox confirmation |
| `NEXT_PUBLIC_SITE_URL` | Public *(optional)* | Canonical site URL for metadata, `sitemap.xml`, and `robots.txt` |

### 4. Seed Indian startups & founders dataset

Seed the curated dataset (`data/startups.csv` — 30 Indian startups, `data/founders.csv` — 66 founders):

```bash
npm run import
```

*(Optional)* Run the free DNS MX + SMTP RCPT email-pattern check script:

```bash
npm run email-check
```

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Production build (`next build`) |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint across the codebase |
| `npm test` | Run unit tests (`match`, `email-template`, `email-check-helpers`, `outreach-helpers`) |
| `npm run import` | Import `data/startups.csv` & `data/founders.csv` into Supabase |
| `npm run email-check` | Run DNS MX / SMTP pattern verification on founder emails |
| `npm run test-rls` | Verify Row-Level Security isolation across users |
| `npm run verify-e2e` | Run end-to-end verification script |

---

## Deployment on Vercel

1. Push your repository to GitHub and import it on [Vercel](https://vercel.com/new) (Framework preset: **Next.js**).
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`, `NEXT_PUBLIC_REQUIRE_EMAIL_CONFIRMATION`, and `NEXT_PUBLIC_SITE_URL` under **Vercel → Project Settings → Environment Variables**.
3. Deploy and set your Vercel URL as **Site URL** and `<vercel-url>/**` in **Supabase → Authentication → URL Configuration**.
4. *(Optional keep-alive)* Add `APP_URL = https://<your-domain>.vercel.app` in GitHub **Settings → Secrets and variables → Actions → Variables** so `.github/workflows/ping.yml` pings `/api/health` daily.

---

## Pricing & Real Limits

No payment provider, checkout, or card storage is active. Paid plans are not live yet.

| Plan | Price | Real Limits & Features |
| --- | --- | --- |
| **Free** | `₹0` | Browser-local CV parsing, ranked matches with reasons, **up to 5 email drafts per user** (enforced on the server via `POST /api/outreach`), and the Kanban/Table tracker |
| **Pro** *(Waitlist)* | `₹299 / month` *(introductory)* | Unlimited matches & drafts, score breakdown, weight controls, follow-up reminders, and CSV export (`plan_waitlist` opt-in only) |
| **Startup hiring plan** | `Coming soon` | Founders opt in and receive well-matched outreach (`plan_waitlist` opt-in only) |

---

## Author & Contact

**Pagadala Charan Karthik**  
Email: [charankarthik366@gmail.com](mailto:charankarthik366@gmail.com)

---

<p align="center">
  Built with ❤️ for Indian startups.
</p>

