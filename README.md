# FounderReach India

A deterministic cold-emailing tool for job seekers targeting startups in India.

## Features (5-Step Workflow)

1. **Add Background (`/start`)** — Upload a CV PDF (parsed 100% locally in the browser using `pdfjs-dist`) or enter details manually. Extracts education, past companies, skills, interests, and city using deterministic regex and keyword matching, shown as editable chips.
2. **Find the Right People (`/people`)** — Ranks Indian startup founders from `data/startups.csv` and `data/founders.csv` using normalized overlap scoring (`+3` shared college, `+3` shared past company, `+2` shared skill/interest, `+1` same city) with sector and city filters and strictly factual relevance reasons.
3. **Profile View (`/people/[id]`)** — Shows the founder's education, past companies, interests, startup details, `why_work_here`, verified public source links, and exact overlaps with your profile.
4. **Review & Send (`/email/[id]`)** — Generates concise (<120 words) emails across 3 fact-locked templates (`Overlap-led`, `Company-led`, `Curiosity-led`). Supports inline editing, clipboard copy, `mailto:`, draft saving, and a strictly guarded **Send test to myself** preview via Gmail SMTP (real founders are never emailed). Includes an optional, off-by-default local wording polish.
5. **Track Outreach (`/tracker`)** — Tracks drafted and sent outreach with status counts, status filters, inline status updates (`draft | sent | replied | no_reply | meeting`), draft removal, and >5-day follow-up reminders.

## Tech Stack

- **Framework**: Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **Database**: Supabase (PostgreSQL free tier, RLS-protected)
- **PDF Parsing**: `pdfjs-dist` (browser-side, zero upload)
- **Test Email Preview**: `nodemailer` (Gmail SMTP, locked to your own address)
- **Hosting**: Vercel

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
   Required for database & import:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

   Optional (only for "Send test to myself" previews):
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `TEST_RECIPIENT_EMAIL`

3. **Create database tables**
   Paste and run `supabase/schema.sql` in your Supabase SQL Editor.

4. **Import the startup & founder dataset**
   ```bash
   npm run import
   ```
   Loads 30 Indian startups and 66 founders from `data/startups.csv` and `data/founders.csv`.

5. **Run the app**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run lint` — ESLint check
- `npm test` — Run unit tests (`match.ts`, `email-template.ts`, `email-check-helpers.ts`, `outreach-helpers.ts`)
- `npm run import` — Import `data/startups.csv` and `data/founders.csv` into Supabase
- `npm run email-check` — Run the 10-founder DNS MX / read-only SMTP catch-all check (`docs/email_sample.md`)
