# Methodology Document — FounderReach India

> **Note for Submission:** Copy the contents of this document into a Google Doc, set sharing to **"Anyone with the link can view"**, and submit that Google Doc link in the Tally form. The headings below match the exact order requested in the assignment brief.

---

## 1. Approach

### The Problem
Cold emailing Indian startup founders usually fails for two opposite reasons:
1. **Spray-and-pray generic templates** that founders ignore immediately.
2. **AI-generated "personalized" emails** that hallucinate false compliments (*"I loved your recent keynote"* or *"I've followed your company since day one"*)—which destroys trust with technical founders.

### What I Built
I built **FounderReach India**, a full-stack cold-outreach web application modeled on the 5-step workflow of Mapped (`mpped.com`), adapted specifically for **job seekers targeting startups in India**, using **zero paid AI APIs**:
1. **Add your background (`/start`)**: Browser-side PDF CV parsing (`pdfjs-dist`), editable background chips with provenance labels (`Found in CV`, `Guessed from keywords`, `Added manually`), and a **"Try a sample profile"** option (fictional student saved only to the user's own account).
2. **Find the right people (`/people`)**: Deterministic ranking (`+3` shared college, `+3` past company, `+2` skill/sector overlap, `+1` city) with transparent overlap explanations and visual **Score Breakdown** bars.
3. **Read their story (`/people/[id]`)**: Founder career timeline, score breakdown bars, startup context, why it's a great place to work, email verification status, and source links.
4. **Write and review (`/email/[id]`)**: Three structurally distinct, concise (`< 120` words) tone variants (**Overlap-led**, **Question-led**, **Project-led**) locked strictly to verified overlaps and optional `founders.public_fact`, a **Claims Check** verifying each sentence against the **Facts Used** audit panel (with employer confirmation & cross-draft similarity warnings), auto-saved drafts, and direct handoff to the user's own Gmail, Outlook, or default mail client.
5. **Track outreach (`/tracker`)**: Default drag-and-drop Kanban board + Table view, `status_history` timeline, private notes, 5-day follow-up reminders, and CSV export.
6. **Free Plan, Waitlist & Data Transparency (`/data`, `004_plans.sql`, `005_pro_plan_and_public_fact.sql`)**: Server-enforced 5-draft limit on the Free plan (`₹0`) with a blurred upgrade preview overlay, private `plan_waitlist` opt-in (`auth.uid() = user_id`), `profiles.plan` (`free` / `pro`), and a live public `/data` transparency page showing dataset counts, email verification breakdown, and attributed sources.

### From Minimal Brief to Product
I started by mapping the core user loop (Background → Match → Story → Draft → Track), designing the PostgreSQL schema with strict Row-Level Security (`auth.uid() = user_id`), implementing and unit-testing the deterministic matching and fact-locked template engines first, and then building an editorial, accessible Next.js interface with an interactive first-run product tour, command palette (`Cmd/Ctrl + K`), and full data export/deletion controls.

---

## 2. Data Sourcing

### Sourcing Indian Startups & Founders
I curated an initial dataset of **30 Indian startups** (`data/startups.csv`) and **66 founders** (`data/founders.csv`) from public, terms-compliant sources:
- Company official websites (`/about`, `/team`, `/careers` pages)
- Public YC / TechCrunch / Inc42 / YourStory launch announcements and startup directories
- Publicly listed founder bios (education, prior employers, role, city, and startup stage)

### Selection Criteria
Rather than scraping thousands of low-signal rows, I selected high-conviction Indian startups across key hubs (**Bengaluru, Mumbai, Delhi NCR, Gurugram, Hyderabad, Pune, Chennai**) and sectors (**Fintech, SaaS, Developer Tools, AI & ML, HealthTech, EdTech, ClimateTech, Logistics, D2C, AgriTech**) that:
- Have clear public founder backgrounds (colleges like IITs, BITS, NITs, IIMs; prior companies like Flipkart, Razorpay, Swiggy, Zoho, Postman, Freshworks, CRED) so overlap matching can surface genuine common ground.
- Represent stages where cold outreach to founders actually works (Seed to Series B/C).
- Include verifiable public source URLs on every founder record (`source_url`) for attribution.

---

## 3. Email-Finding Method

### Pattern Generation & Verification Pipeline
In `src/lib/email-check-helpers.ts` and `scripts/email_check.ts`, founder emails are derived and checked in three frugal steps:
1. **Domain & Pattern Generation**: From the startup's official domain (e.g., `company.in` or `company.com`) and the founder's normalized name (`first@`, `first.last@`, `flast@`, `first.l@`), generate standard corporate email candidates.
2. **DNS MX Lookup**: Query DNS MX records (`node:dns/promises`) to confirm the domain accepts mail and identify the mail host (e.g., Google Workspace, Microsoft 365).
3. **Optional Port-25 SMTP `RCPT TO` Probe**: Where outbound TCP port 25 is unblocked, perform a non-intrusive `HELO` → `MAIL FROM` → `RCPT TO` handshake (never sending `DATA`) to classify addresses conservatively as `verified`, `risky` (catch-all / throttled), or `unknown`. Without direct SMTP confirmation, addresses are never falsely marked `verified`.

### Cost per 1,000 Founders
- **Free approach (implemented here — DNS MX + pattern matching + manual check on public pages)**: **$0** per 1,000 founders.
- **Paid bulk email verification at scale (e.g., MillionVerifier / ZeroBounce)**: **~$2–$8 per 1,000 checks** (solves residential/cloud port-25 blocks, rotates clean IP/rDNS pools, and disambiguates catch-all Google Workspace/M365 domains).
- **Full paid enrichment + verification (e.g., Hunter / Apollo / Prospeo)**: **~$25–$50 per 1,000 founders**.

---

## 4. Matching and Personalisation

### Deterministic Ranking (`src/lib/match.ts`)
Every founder is scored transparently against the user's confirmed profile facts with alias normalization (e.g., `Bangalore` ↔ `Bengaluru`, `IITB` ↔ `IIT Bombay`, `Delhi` ↔ `Delhi NCR`):
- **`+3` points** per shared college / university
- **`+3` points** per shared past company
- **`+2` points** per overlapping skill or sector interest
- **`+1` point** for matching city

Each match returns an explicit human-readable `reason` string listing the exact overlaps (e.g., `"Shared IIT Bombay (+3), worked at Razorpay (+3), Fintech (+2)"`). When there are zero overlaps, the score is `0` with an honest fallback rather than invented reasons.

### Keeping Emails True and Personal (`src/lib/email-template.ts`)
- **Zero-Hallucination Templates**: Instead of calling an LLM that might invent compliments, three structurally distinct tone variants (*Overlap-led*, *Question-led*, *Project-led*, each **< 120 words**, with zero self-praise phrases and Title Case names) are constructed solely from the user's saved facts, verified founder overlaps, and optional `founders.public_fact`.
- **Facts-Used Audit & Safeguards**: Beside the editor, the user sees the exact list of facts injected into the draft, a confirmation reminder next to any claimed past employer, and a cross-draft similarity warning (`>= 65%` Jaccard bigram overlap) if two drafts for different founders are too similar.
- **No Duplicate Outreach**: Once a founder is marked as emailed (`status !== 'draft'`), they are automatically filtered out of `/people` matches (and remain accessible via the Kanban **Profile** link).
- **User-Owned Sending**: Real outreach is never sent from the app server. Drafts open in the user's own Gmail, Outlook, or default mail client (`mailto:`), keeping replies in their real inbox and protecting deliverability.

---

## 5. Tools and AI Used

- **AI Coding Assistant**: Used Antigravity (agentic coding assistant) to scaffold the Next.js App Router pages, design system tokens, PostgreSQL RLS migrations, deterministic matching/template unit tests, and iterate quickly from user feedback.
- **Open-Source / Free Libraries**:
  - `pdfjs-dist` for 100% browser-side PDF text extraction (no server upload, no LLM token cost).
  - `zod` for strict request/response schema validation.
  - `lucide-react` for crisp, consistent UI icons.
  - `@supabase/ssr` & `@supabase/supabase-js` for cookie-based auth and PostgreSQL access.
- **Zero Paid AI APIs**: No OpenAI, Anthropic, or Gemini API keys are required at runtime—matching, CV keyword extraction, and email drafting all run deterministically at `$0` marginal cost.

---

## 6. Tech Stack and Architecture

- **Frontend**: Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4.
  - Uses a persistent `(app)` Route Group layout (`src/app/(app)/layout.tsx`) so the hover-expandable sidebar and top command bar stay static across page transitions.
  - Custom CSS variable token system (`#FAF7F2` warm paper, `#0F7B6C` emerald primary, `#FF6B4A` coral accent) with persisted light/dark mode and `prefers-reduced-motion` support.
- **Backend & Database**: Next.js Route Handlers (`/api/profile`, `/api/people`, `/api/outreach`, `/api/shortlist`, `/api/account`, `/api/health`) backed by **Supabase PostgreSQL**.
- **Security**:
  - Server-side `proxy.ts` route guard redirecting unauthenticated requests to `/login`.
  - PostgreSQL **Row-Level Security** (`auth.uid() = user_id`) isolating every user's profile, outreach drafts, status history, and shortlist.
  - CV PDFs are parsed locally in the browser; only confirmed structured facts are saved.

---

## 7. Costs

### Current Running Cost: **$0 / month**
- **Hosting**: Vercel Hobby tier (`$0`)
- **Database & Auth**: Supabase Free tier (`$0`, up to 500 MB database & 50,000 MAUs)
- **CV Parsing, Matching & Email Drafting**: `$0` (runs client-side / deterministically on existing compute)
- **Keep-Alive**: GitHub Actions daily ping to `/api/health` (`$0`)

### Estimated Cost at Scale (e.g., 10,000+ active users / 100k+ founders)
- **Vercel Pro**: ~$20/month
- **Supabase Pro**: ~$25/month (for higher DB storage, connections, and automated backups)
- **Custom Transactional SMTP (Resend / Postmark)**: ~$15–$20/month for auth emails beyond Supabase's 2/hour built-in limit
- **Bulk Email Verification (MillionVerifier / ZeroBounce)**: ~$20–$80 one-time per 10,000 founders refreshed quarterly
- **Total at early scale**: **~$65–$100/month**

---

## 8. Limitations and Trade-offs

- **Curated Sample vs. Massive Database**: Prioritized a clean, verified sample of 30 startups and 66 founders over scraping thousands of stale or unverified rows, so every match and source link can be inspected reliably.
- **No Built-in Bulk Sending**: Intentionally avoided server-side cold email blasting to prevent spam abuse, domain blacklisting, and OAuth token complexity—sending happens through the user's own Gmail/Outlook/mail app.
- **Deterministic Extraction vs. LLM Parsing**: Browser-side regex + dictionary CV extraction (`src/lib/cv-parser.ts`) is free and private, but may miss unusual resume formatting; users can review and edit chips directly before saving.
- **SMTP Port-25 Restrictions**: Cloud hosts (Vercel/AWS/residential ISPs) block outbound port 25, so `scripts/email_check.ts` is designed to run from an unblocked environment and conservatively marks unconfirmed emails as `unknown` or `risky`.
- **Supabase Free-Tier Built-in Mailer**: Limited to 2 auth emails/hour unless a custom SMTP provider is connected in Supabase Auth settings.

---

## 9. Beyond the Product (Brownie Points)

If I were taking **FounderReach India** forward as the product owner:
1. **Gmail & Microsoft Graph OAuth Sync**: Optional 1-click inbox connection so replies are automatically detected and Kanban cards move from **Sent → Replied → Meeting** without manual confirmation.
2. **Continuous Data Pipeline**: Automated weekly enrichment from YC directories, MCA filings, and startup job boards, paired with quarterly MillionVerifier/ZeroBounce re-verification to keep bounce rates `< 2%`.
3. **Warm-Intro Path Finder**: Beyond direct cold outreach, surface 2nd-degree alumni or ex-coworker paths when a direct overlap isn't present.
4. **Hybrid Local/Edge AI Polish**: Offer optional opt-in tone rewriting (using small open-weights models or user-provided keys) that still enforces a strict post-generation **fact-diff guard** so no unverified claim can ever slip into an email.
5. **Candidate-Side Analytics**: Track which overlap types (`+3` college vs `+3` company) and subject-line patterns convert best into replies across sectors and stages.
