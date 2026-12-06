# FounderReach India

A deterministic, zero-paid-API cold-emailing web application for job seekers targeting startups in India.

## Features

- **5-Step Guided Workflow** (`/start` → `/people` → `/people/[id]` → `/email/[id]` → `/tracker`) plus `/dashboard` and `/explore`
- **Client-Side PDF CV Extraction**: Parses PDFs locally in the browser with `pdfjs-dist` so CVs never leave the user's device; displays editable chips with provenance hints (`Found in CV`, `Guessed from keywords`, `Added manually`)
- **Deterministic Matching (`src/lib/match.ts`)**: Ranks founders by real overlaps (`+3` shared college, `+3` past company, `+2` interest/skill, `+1` city) with alias normalization and honest fallbacks
- **Fact-Locked Email Composer (`/email/[id]`)**: 3 tone variants under 120 words, "Facts used" panel, auto-saved drafts, Gmail/Outlook web/`mailto:`/Copy actions, and `"Did you send this email?"` tracking
- **Kanban & Table Outreach Tracker (`/tracker`)**: Drag-and-drop Kanban + Table view, `status_history` timeline, private notes, 5-day follow-up reminders, and CSV export
- **Multi-User Auth & Strict RLS**: `@supabase/ssr` cookie sessions with PostgreSQL Row-Level Security (`auth.uid() = user_id` on user tables; `authenticated` read-only on `startups` and `founders`)

---

## Local Setup

1. **Clone & install dependencies**
   ```bash
   git clone https://github.com/pagadalacharankarthik/Cold-Emailing-Tool.git
   cd Cold-Emailing-Tool
   npm install
   ```

2. **Configure Supabase database**
   - Create a free-tier project on [Supabase](https://supabase.com).
   - Run `supabase/schema.sql` in the **Supabase SQL Editor**.
   - Run `supabase/migrations/002_auth.sql` in the **Supabase SQL Editor**.

3. **Configure environment variables**
   Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```

4. **Seed Indian startups & founders data**
   ```bash
   npm run import
   ```

5. **Run locally**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

---

## Environment Variables

| Variable | Scope | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Your Supabase `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server / CLI only** | Used only by `scripts/*` and server-side global cap checks; never exposed to browser |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Public | `true` to show "Continue with Google" on `/login`, `false` to hide |
| `NEXT_PUBLIC_REQUIRE_EMAIL_CONFIRMATION` | Public | `false` for instant demo signup (match Supabase **Confirm email = OFF**); `true` for inbox confirmation + 60s resend cooldown |
| `DEMO_EMAIL` / `DEMO_PASSWORD` | **Server only** | Optional demo credentials for the `"Use demo account"` button on `/login` |
| `MAIL_PROVIDER` | Server | `smtp` (default) or `disabled` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Server | Free SMTP credentials (e.g. Gmail App Password) for test-only sends |
| `GLOBAL_DAILY_TEST_EMAIL_CAP` | Server | Global daily cap across all users for test sends (default `100`) |

---

## How Test Send & Real Outreach Work

- **Test Send (`POST /api/send-test`)**:
  - Recipient is **always** the logged-in user's own email read from the server session (`user.email`). Any client-supplied recipient, CC, or BCC is ignored.
  - Protected by `email_send_log` rate limits (**5 per 24 hours** and **1 per 30 seconds** per user, plus `GLOBAL_DAILY_TEST_EMAIL_CAP`).
  - Appends `"This is a test email from FounderReach India, sent only to you. No email was sent to the founder."`
- **Real Outreach**:
  - Real founders are **never** emailed from the server. Users click **Open in Gmail**, **Open in Outlook web**, **Open in mail app**, or **Copy email** to send from their own mailbox, then confirm `"Did you send this email?"`.

---

## Deployment on Vercel

1. Push your repository to GitHub and import it on [Vercel](https://vercel.com/new) (Framework: **Next.js**).
2. Add all required Environment Variables from the table above in **Vercel → Project Settings → Environment Variables**.
3. Deploy and copy your production URL (`https://<your-domain>.vercel.app`).
4. In **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL**: `https://<your-domain>.vercel.app`
   - **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/reset-password`
     - `https://<your-domain>.vercel.app/auth/callback`
     - `https://<your-domain>.vercel.app/reset-password`
5. *(Keep-alive)* In GitHub **Settings → Secrets and variables → Actions → Variables**, add `APP_URL = https://<your-domain>.vercel.app` so `.github/workflows/ping.yml` pings `/api/health` daily.

---

## Production Email Plan & Limitations

- **Production Email Plan**: For sending at scale in production, use a custom domain with **SPF, DKIM, and DMARC** records configured on a transactional email provider (e.g., Resend/Postmark/SES) or Gmail/Microsoft OAuth so emails send directly from each user's authenticated mailbox.
- **Current Limitations**:
  - Shared SMTP sender (`SMTP_USER`) has a strict daily cap (`5/user/day`, `100/day` global) to prevent abuse.
  - `NEXT_PUBLIC_REQUIRE_EMAIL_CONFIRMATION=false` is recommended for quick demos; enable custom SMTP in Supabase Auth before turning confirmation `true` in production.
  - `email_status` (`verified`, `risky`, `unknown`) reflects DNS MX + optional port-25 SMTP RCPT probing and is **not** a guarantee of inbox deliverability.
  - Supabase free-tier projects pause after 7 days of inactivity unless kept warm via `.github/workflows/ping.yml`.
