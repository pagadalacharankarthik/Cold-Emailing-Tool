# Cold-Emailing Tool for Indian Startups — Specification (`SPEC.md`)

## 1. Goal
Build a deterministic, zero-paid-API cold-emailing web application for job seekers targeting startups in India, inspired by the workflow of `mpped.com` (without copying it).

A user provides their background (by uploading a CV or filling in a profile), gets matched and ranked against a curated database of Indian startups and their founders, inspects founder profiles and concrete overlaps, edits a strictly fact-based personalised cold email, sends a safe test email to themselves (never to real founders), and tracks outreach outcomes across a 5-step workflow.

---

## 2. The 5 Screens

Every screen shares a persistent **1-to-5 Step Indicator**, plus clean **loading**, **empty**, and **error** states.

1. **Screen 1 — Add Background (`/`)**
   - Upload a CV (`.pdf` / `.txt`) or fill in a structured profile form.
   - Deterministically extract and let the user review/edit: `name`, `education`, `companies` (past companies), `skills`, `interests`, and `city`.
   - Persist the profile to Supabase (`profiles`) scoped to the user's `session_id`.

2. **Screen 2 — Find the Right People (`/matches`)**
   - Display a ranked list of founders from the Indian startups database (`startups` + `founders`).
   - Each card/row shows: founder `name`, `role`, startup `name`, `city`, `sector`, `stage`, match score, and **deterministic relevance reasons** explaining the exact overlaps with this user.
   - Supports filtering (e.g., city, sector, stage) and navigating to a founder's profile or directly to email review.

3. **Screen 3 — Profile View (`/founders/[id]`)**
   - Full view of a single founder and their startup:
     - Founder: `role`, `education`, `past_companies`, `interests`, `public_profile_url`, `email_guess`, `email_status`, `source_url`.
     - Startup: `name`, `domain`, `sector`, `stage`, `city`, `description`, `website`, `why_work_here`, `source_url`.
   - Explicitly highlights the **verified overlaps** between the user's profile and this founder/startup.

4. **Screen 4 — Review & Send (`/outreach/[founderId]`)**
   - Generates a short, personalised cold email (`subject`, `body`) built deterministically from verified shared facts (no invented claims; missing fields are omitted cleanly).
   - Lets the user edit subject and body inline, save as `draft`, or trigger **"Send Test Email to Myself"**.
   - Server-side safeguard guarantees emails are **never** sent to real founders—only to `TEST_RECIPIENT_EMAIL` configured in `.env.local`.

5. **Screen 5 — Track Outreach (`/tracker`)**
   - Shows all drafted/contacted founders for the current `session_id` with timestamp, subject/body preview, and status controls.
   - Allows updating `status` (`draft | sent | replied | no_reply | meeting`) and viewing progress across the funnel.

---

## 3. Data Model

Backed by Supabase (PostgreSQL, free tier). Primary seed data lives in `data/startups.csv` and `data/founders.csv`.

### `startups`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `text` / `uuid` (PK) | Unique startup identifier |
| `name` | `text` | Startup name |
| `domain` | `text` | Company email/web domain (e.g., `example.in`) |
| `sector` | `text` | Primary sector (e.g., `Fintech`, `SaaS`, `AI`, `DevTools`) |
| `stage` | `text` | Funding/company stage (e.g., `Seed`, `Series A`, `Bootstrapped`) |
| `city` | `text` | Primary India hub (e.g., `Bengaluru`, `Mumbai`, `Delhi NCR`) |
| `description` | `text` | Factual summary of what the startup builds |
| `website` | `text` | Public website URL |
| `why_work_here` | `text` | Factual differentiators / engineering or product highlights |
| `source_url` | `text` | Public source URL where startup info was verified |

### `founders`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `text` / `uuid` (PK) | Unique founder identifier |
| `startup_id` | `text` / `uuid` (FK -> `startups.id`) | Associated startup |
| `name` | `text` | Founder full name |
| `role` | `text` | Title/role (e.g., `Co-founder & CTO`) |
| `education` | `text` | Education background / alma mater |
| `past_companies` | `text[]` | Array of previous companies |
| `interests` | `text[]` | Array of domains, themes, or technical interests |
| `public_profile_url` | `text` | Public LinkedIn/X/site profile URL |
| `email_guess` | `text` | Pattern-derived candidate email (never emailed in assignment) |
| `email_status` | `text` | Verification status (e.g., `pattern_only`, `mx_valid`, `unverified`) |
| `source_url` | `text` | Public source URL where founder info was verified |

### `profiles`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Profile row ID |
| `session_id` | `text` (indexed) | Client/browser session identifier |
| `name` | `text` | Job seeker's name |
| `education` | `text[]` | Extracted/edited education entries |
| `companies` | `text[]` | Extracted/edited past companies |
| `skills` | `text[]` | Extracted/edited skills |
| `interests` | `text[]` | Extracted/edited interests |
| `city` | `text` | Current or preferred city |

### `outreach`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Outreach record ID |
| `session_id` | `text` (indexed) | Session identifier matching `profiles.session_id` |
| `founder_id` | `text` / `uuid` (FK -> `founders.id`) | Target founder |
| `subject` | `text` | Email subject line |
| `body` | `text` | Email body |
| `status` | `text` | Enum: `draft` \| `sent` \| `replied` \| `no_reply` \| `meeting` |
| `created_at` | `timestamptz` | Creation timestamp |
| `updated_at` | `timestamptz` | Last update timestamp |

---

## 4. Deterministic Scoring & Email Rules

All matching, ranking, and email generation must be **100% deterministic** (no LLM/paid APIs, no invented facts).

### Matching Score (0–100 scale, capped at 100)
1. **Education Overlap (+25 pts)**: Normalized token/institution match between user `education[]` and founder `education` (e.g., shared university/college or degree program).
2. **Past Company Overlap (+25 pts)**: Normalized match between user `companies[]` and founder `past_companies[]`.
3. **Interests & Sector Alignment (+25 pts max)**:
   - Up to 15 pts for direct overlap between user `interests[]` and founder `interests[]` (normalized keyword/synonym table).
   - Up to 10 pts for overlap between user `interests[]` / `skills[]` and startup `sector` + `description` keywords.
4. **Skills Relevance (+15 pts max)**: Keyword match of user `skills[]` against startup `description`, `why_work_here`, and founder `role` (e.g., engineering/product/growth alignment).
5. **City Match (+10 pts)**: Exact/canonical city match (e.g., `Bengaluru` / `Bangalore`, `Delhi NCR` / `Gurgaon` / `Noida`) between user `city` and startup `city`.
6. **Tie-Breaker**: Deterministic alphabetical sort by `founder.name`, then `startup.name`.

### Relevance Reason Generation
- Build human-readable reasons **exclusively** from the rules that actually fired (e.g., `"Shared alma mater: IIT Delhi"`, `"Both worked at Razorpay"`, `"Overlapping interest in Developer Tools"`, `"Located in Bengaluru"`).
- If zero hard overlaps fire, fall back to factual startup context only (e.g., `"Matches your target startup pool in Fintech (Seed, Bengaluru)"`) without fabricating commonality.

### Fact-Locked Email Generation
- Templates assemble short (~90–140 word) emails using only:
  - Verified user fields (`name`, top matched `skills`/`companies`/`education`).
  - Verified founder/startup fields (`founder.name`, `founder.role`, `startup.name`, `startup.description` / `why_work_here`).
  - Only the specific overlap clauses that actually matched.
- Any empty/missing field causes its clause to be omitted rather than filled with assumptions.

---

## 5. Tech Stack

- **Framework**: Next.js (App Router) + TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL free tier) via `@supabase/supabase-js`
- **CV Parsing**: Free/open-source Node.js parsing (`pdf-parse` or `pdfjs-dist` + deterministic regex/keyword extraction)
- **Email Test Send**: Free SMTP via `nodemailer` (e.g., Gmail App Password in `.env.local`), locked to `TEST_RECIPIENT_EMAIL`
- **Hosting**: Vercel (free Hobby tier)

---

## 6. Folder Structure

```text
.
├── data/
│   ├── startups.csv          # Curated Indian startups dataset
│   └── founders.csv          # Curated founders linked to startups
├── supabase/
│   └── schema.sql            # Tables, constraints, and indexes
├── scripts/
│   └── seed.ts               # Idempotent CSV -> Supabase seed script
├── src/
│   ├── app/
│   │   ├── layout.tsx        # App shell + 1-to-5 Step Indicator
│   │   ├── page.tsx          # Screen 1: Add background
│   │   ├── matches/
│   │   │   └── page.tsx      # Screen 2: Find the right people
│   │   ├── founders/
│   │   │   └── [id]/page.tsx # Screen 3: Founder profile view
│   │   ├── outreach/
│   │   │   └── [founderId]/page.tsx # Screen 4: Review & send
│   │   ├── tracker/
│   │   │   └── page.tsx      # Screen 5: Track outreach
│   │   └── api/
│   │       ├── profile/      # GET/POST profile & CV extraction
│   │       ├── matches/      # GET ranked founders
│   │       ├── outreach/     # GET/POST/PATCH drafts & status
│   │       └── send-test/    # POST test email (strictly to self)
│   ├── components/           # StepIndicator, FounderCard, StateViews, etc.
│   └── lib/
│       ├── supabase.ts       # Supabase client helpers
│       ├── parser.ts         # Deterministic CV & text extraction
│       ├── matching.ts       # Deterministic scoring & relevance reasons
│       ├── email-template.ts # Fact-locked email generator
│       └── types.ts          # Shared TypeScript interfaces
├── .env.example              # Safe template of required env vars
├── .env.local                # Local secrets (gitignored, never committed)
├── .gitignore
└── SPEC.md                   # This specification
```

---

## 7. Hard Rules

1. **No paid APIs and no API keys in code or repo**: Free and open-source libraries/tools only.
2. **Deterministic core logic**: Extraction, scoring, ranking, and email drafting use rules, keyword lists, and scoring—never invented facts.
3. **Secrets discipline**: Secrets live only in `.env.local`, which is strictly listed in `.gitignore`. Maintain `.env.example` with placeholders only.
4. **Never email real founders**: Test send goes **only** to `TEST_RECIPIENT_EMAIL` (your own address), enforced server-side.
5. **Respect site terms**: Source `data/startups.csv` and `data/founders.csv` ethically from public sources; no scraping against site rules.
6. **Stack & UX quality**: Next.js (App Router) + TypeScript + Tailwind, Supabase free tier, Vercel deploy; clean modern outreach UI with a 1–5 step indicator and loading, empty, and error states on every screen.
