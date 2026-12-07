"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Heart,
  ListChecks,
  Mail,
  Menu,
  Pause,
  Play,
  Send,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  FREE_DRAFT_LIMIT,
  PRO_MONTHLY_PRICE_INR,
  type WaitlistPlanId,
} from "@/lib/plans";
import {
  ContactSupportModal,
  ProPlanContactModal,
} from "./ContactSupportModal";
import { ScoreBreakdown } from "./ScoreBreakdown";
import { ThemeToggleButton } from "./ThemeToggle";

interface LandingStats {
  startupCount: number;
  founderCount: number;
  sectors: string[];
  cities: string[];
}

const HERO_WORDS = ["Reach", "Indian", "startup", "founders", "with"];
const SAMPLE_REASON =
  "Shared IIT Bombay (+3), worked at Razorpay (+3), Fintech (+2).";

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: "Add your background",
    description:
      "Upload your CV PDF (parsed locally in your browser) or fill in your colleges, past companies, skills, and city.",
    snippetTitle: "Step 01 · Background Extracted Locally",
    snippetLines: [
      "Education: IIT Bombay · Found in CV",
      "Past Company: Razorpay · Found in CV",
      "Skills: TypeScript, Node.js · Found in CV",
    ],
  },
  {
    step: 2,
    title: "Find the right people",
    description:
      "Rank founders deterministically (+3 college, +3 company, +2 interest/skill, +1 city) with clear overlap explanations.",
    snippetTitle: "Step 02 · Ranked Founder Matches",
    snippetLines: [
      "Aarav Mehta · Co-founder & CTO at PayGrid — Score 8/10",
      "Shared IIT Bombay (+3), Razorpay (+3), Fintech (+2)",
    ],
  },
  {
    step: 3,
    title: "Read their story",
    description:
      "Inspect the founder's education, career timeline, startup stage, why it is a good place to work, and public sources.",
    snippetTitle: "Step 03 · Founder & Startup Context",
    snippetLines: [
      "PayGrid · Series A · Bengaluru · Developer Tools",
      "What you have in common: IIT Bombay · Razorpay",
    ],
  },
  {
    step: 4,
    title: "Write and review",
    description:
      "Pick from three concise (<120 word) tone variants built only from your real facts, then open directly in Gmail, Outlook, or your mail app.",
    snippetTitle: "Step 04 · Fact-Locked Composer",
    snippetLines: [
      "Facts used: Your name, IIT Bombay, Razorpay, Fintech",
      "Action: Open in Gmail / Outlook / Copy email",
    ],
  },
  {
    step: 5,
    title: "Track outreach",
    description:
      "Organize every outreach in Table or Kanban view, keep private notes, and get automatic 5-day follow-up reminders.",
    snippetTitle: "Step 05 · Kanban & Follow-up Tracker",
    snippetLines: [
      "Draft → Sent → Replied → Meeting",
      "Reminder: Follow up with Aarav Mehta (sent 6 days ago)",
    ],
  },
];

const FAQ_ITEMS = [
  {
    q: "Is it free?",
    a: "Yes. FounderReach India is completely free to use, built on open-source tools and Supabase's free tier with no paid AI APIs required.",
  },
  {
    q: "Do you send emails for me?",
    a: "No. Real outreach emails are always sent from your own Gmail, Outlook, or default mail app so replies land directly in your inbox and founders are never spammed.",
  },
  {
    q: "Where does the data come from?",
    a: "Startup and founder details come from a curated dataset compiled from public sources, with attribution links shown on every profile.",
  },
  {
    q: "How are matches ranked?",
    a: "Matches use a transparent, deterministic score: +3 for a shared college, +3 for a shared past company, +2 for overlapping skills or sector interests, and +1 for matching city.",
  },
  {
    q: "Is my CV stored?",
    a: "No. Your PDF CV is parsed inside your browser using pdfjs-dist and never leaves your device. Only the confirmed background facts you save are stored in your account.",
  },
  {
    q: "Who can see my data?",
    a: "Only you. Every profile, shortlist, draft, and outreach record is isolated to your signed-in account using PostgreSQL Row-Level Security.",
  },
  {
    q: "Is it free to start?",
    a: `Yes. You can start on the Free plan at ₹0 with CV parsing, ranked matches with reasons, up to ${FREE_DRAFT_LIMIT} email drafts, and the outreach tracker. Paid plans are not live yet.`,
  },
  {
    q: "Can I cancel?",
    a: "Paid plans are not live yet and no billing or subscriptions are active today. Once Pro launches, you will be able to cancel anytime.",
  },
  {
    q: "Do you store my card?",
    a: "No. Paid plans are not live yet, there is no checkout, and we do not collect or store any payment card details.",
  },
];

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
}

function CountUpNumber({
  target,
  active,
}: {
  target: number;
  active: boolean;
}) {
  const reduced = useReducedMotion();
  const [val, setVal] = React.useState(0);

  React.useEffect(() => {
    if (!active) return;
    let start: number | null = null;
    let raf = 0;
    const duration = reduced || target === 0 ? 0 : 650;
    const step = (ts: number) => {
      if (duration === 0) {
        setVal(target);
        return;
      }
      if (start === null) start = ts;
      const progress = Math.min(1, (ts - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(eased * target));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, active, reduced]);

  return <span>{val}</span>;
}

export function LandingPageClient({ stats }: { stats: LandingStats }) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [waitlistLoading, setWaitlistLoading] =
    React.useState<WaitlistPlanId | null>(null);
  const [waitlistToast, setWaitlistToast] = React.useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);
  const [proContactOpen, setProContactOpen] = React.useState(false);
  const [samplePreviewOpen, setSamplePreviewOpen] = React.useState(false);

  async function handleJoinWaitlist(plan: WaitlistPlanId) {
    setWaitlistToast(null);
    setWaitlistLoading(plan);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (res.status === 401) {
        router.push("/login?next=/#pricing");
        return;
      }
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setWaitlistToast({
          variant: "error",
          text: json.error ?? "Could not join waitlist right now.",
        });
        return;
      }
      setWaitlistToast({
        variant: "success",
        text:
          plan === "pro"
            ? "You're on the Pro waitlist! Payments are being worked on—use the email option to activate Pro right now."
            : "You're on the Startup hiring waitlist! We'll reach out when it opens.",
      });
      if (plan === "pro") {
        setProContactOpen(true);
      }
    } catch {
      setWaitlistToast({
        variant: "error",
        text: "Network error while joining waitlist.",
      });
    } finally {
      setWaitlistLoading(null);
    }
  }

  React.useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) {
      window.location.replace(`/reset-password${window.location.hash}`);
    }
  }, []);

  // 1. Mobile nav drawer with focus trap
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const mobileDrawerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const drawer = mobileDrawerRef.current;
    const focusables = drawer?.querySelectorAll<HTMLElement>(
      "a[href], button:not([disabled])"
    );
    focusables?.[0]?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        return;
      }
      if (e.key === "Tab" && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  // 2. Hero sample score ring & reason typewriter
  const [heroScore, setHeroScore] = React.useState(0);
  const [typedReason, setTypedReason] = React.useState("");

  React.useEffect(() => {
    if (reducedMotion) {
      const t = window.setTimeout(() => {
        setHeroScore(8);
        setTypedReason(SAMPLE_REASON);
      }, 0);
      return () => window.clearTimeout(t);
    }
    const scoreTimer = window.setTimeout(() => setHeroScore(8), 280);
    let idx = 0;
    const typeInterval = window.setInterval(() => {
      idx += 2;
      setTypedReason(SAMPLE_REASON.slice(0, idx));
      if (idx >= SAMPLE_REASON.length) {
        window.clearInterval(typeInterval);
      }
    }, 24);
    return () => {
      window.clearTimeout(scoreTimer);
      window.clearInterval(typeInterval);
    };
  }, [reducedMotion]);

  // 3. Proof strip pause toggle & seamless loop list
  const [marqueePaused, setMarqueePaused] = React.useState(false);
  const proofChips = React.useMemo(() => {
    const base = [
      ...stats.sectors.map((s) => ({ kind: "Sector", label: s })),
      ...stats.cities.map((c) => ({ kind: "Hub", label: c })),
    ];
    const source =
      base.length > 0
        ? base
        : [
            { kind: "Sector", label: "Fintech" },
            { kind: "Hub", label: "Bengaluru" },
            { kind: "Sector", label: "Developer Tools" },
            { kind: "Hub", label: "Mumbai" },
            { kind: "Sector", label: "SaaS" },
            { kind: "Hub", label: "Delhi NCR" },
            { kind: "Sector", label: "AI & ML" },
            { kind: "Hub", label: "Hyderabad" },
          ];
    // Repeat enough times so a single half always exceeds viewport width
    const repeated = [...source];
    while (repeated.length < 14) {
      repeated.push(...source);
    }
    return repeated;
  }, [stats.sectors, stats.cities]);

  // 4. Stats IntersectionObserver (once, with immediate viewport check)
  const statsRef = React.useRef<HTMLElement>(null);
  const [statsVisible, setStatsVisible] = React.useState(false);
  React.useEffect(() => {
    const el = statsRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setStatsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 5. Scroll playhead for "How it works"
  const howRef = React.useRef<HTMLElement>(null);
  const [activeHowStep, setActiveHowStep] = React.useState(0);
  const [howProgress, setHowProgress] = React.useState(0);

  React.useEffect(() => {
    function updatePlayhead() {
      const el = howRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.65);
      const scrolled = Math.min(
        total,
        Math.max(0, window.innerHeight * 0.25 - rect.top)
      );
      const ratio = scrolled / total;
      setHowProgress(ratio);
      const idx = Math.min(
        HOW_IT_WORKS_STEPS.length - 1,
        Math.floor(ratio * HOW_IT_WORKS_STEPS.length)
      );
      setActiveHowStep(idx);
    }
    updatePlayhead();
    window.addEventListener("scroll", updatePlayhead, { passive: true });
    return () => window.removeEventListener("scroll", updatePlayhead);
  }, []);

  // 6. Honest by design reveal
  const honestRef = React.useRef<HTMLElement>(null);
  const [honestVisible, setHonestVisible] = React.useState(false);
  React.useEffect(() => {
    const el = honestRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setHonestVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 7. FAQ Accordion
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);
  const [contactOpen, setContactOpen] = React.useState(false);

  // 8. Magnetic CTA
  const [ctaOffset, setCtaOffset] = React.useState({ x: 0, y: 0 });
  function handleMagneticMove(e: React.MouseEvent<HTMLAnchorElement>) {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
    setCtaOffset({ x: dx, y: dy });
  }

  function scrollToSection(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
    e.preventDefault();
    setMobileMenuOpen(false);
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
    window.history.replaceState(null, "", `#${id}`);
  }

  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - heroScore / 10);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[var(--bg)] text-[var(--ink)]">
      {/* Subtle warm editorial ambient highlights (emerald & coral) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/4 h-[26rem] w-[26rem] rounded-full bg-[#0F7B6C]/10 blur-[120px]" />
        <div className="absolute top-1/3 right-1/6 h-[22rem] w-[22rem] rounded-full bg-[#FF6B4A]/10 blur-[120px]" />
      </div>
      {/* 1. STICKY GLASSY NAV */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex h-14 items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--ds-surface-glass)] px-4 shadow-[var(--shadow-card)] backdrop-blur-xl sm:h-16 sm:px-5">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-xl px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary)] text-xs font-bold tracking-tight text-[var(--primary-ink)]">
                FR
              </span>
              <span className="text-sm font-semibold tracking-tight">
                FounderReach India
              </span>
            </Link>

            <nav
              aria-label="Primary"
              className="hidden items-center gap-6 text-sm font-medium text-[var(--muted)] md:flex"
            >
              <a
                href="#how-it-works"
                onClick={(e) => scrollToSection(e, "how-it-works")}
                className="transition hover:text-[var(--ink)]"
              >
                How it works
              </a>
              <a
                href="#features"
                onClick={(e) => scrollToSection(e, "features")}
                className="transition hover:text-[var(--ink)]"
              >
                Features
              </a>
              <a
                href="#pricing"
                onClick={(e) => scrollToSection(e, "pricing")}
                className="transition hover:text-[var(--ink)]"
              >
                Pricing
              </a>
              <a
                href="#faq"
                onClick={(e) => scrollToSection(e, "faq")}
                className="transition hover:text-[var(--ink)]"
              >
                FAQ
              </a>
            </nav>

            <div className="hidden items-center gap-2.5 md:flex">
              <ThemeToggleButton />
              <Link
                href="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-[var(--muted)] transition hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                Log in
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-ink)] transition hover:bg-[var(--primary-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                Get started
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <ThemeToggleButton />
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)]/80 text-[var(--ink)] transition hover:border-[var(--primary)]"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Menu className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Glassy Dropdown Menu (Focus-trapped, anchored cleanly under navbar) */}
          {mobileMenuOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              ref={mobileDrawerRef}
              className="animate-scale-in mt-2 rounded-2xl border border-[var(--border)] bg-[var(--ds-surface-glass)] p-4 shadow-xl backdrop-blur-xl md:hidden"
            >
              <nav className="flex flex-col gap-1 text-sm font-medium">
                <a
                  href="#how-it-works"
                  onClick={(e) => scrollToSection(e, "how-it-works")}
                  className="rounded-xl px-3 py-2.5 text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
                >
                  How it works
                </a>
                <a
                  href="#features"
                  onClick={(e) => scrollToSection(e, "features")}
                  className="rounded-xl px-3 py-2.5 text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
                >
                  Features
                </a>
                <a
                  href="#pricing"
                  onClick={(e) => scrollToSection(e, "pricing")}
                  className="rounded-xl px-3 py-2.5 text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
                >
                  Pricing
                </a>
                <a
                  href="#faq"
                  onClick={(e) => scrollToSection(e, "faq")}
                  className="rounded-xl px-3 py-2.5 text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
                >
                  FAQ
                </a>
              </nav>
              <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[var(--border)] pt-3">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--card)] py-2.5 text-center text-sm font-semibold text-[var(--ink)]"
                >
                  Log in
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl bg-[var(--primary)] py-2.5 text-center text-sm font-semibold text-[var(--primary-ink)]"
                >
                  Get started
                </Link>
              </div>
            </div>
          )}
        </div>
      </header>

      <main>
        {/* 2. HERO WITH SAMPLE MATCH CARD */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--muted)] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                Cold Outreach for Indian Startups
              </span>

              <h1 className="font-display mt-5 text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
                {HERO_WORDS.map((word, idx) => (
                  <span
                    key={word}
                    className="mr-[0.26em] inline-block overflow-hidden align-bottom"
                  >
                    <span
                      className="animate-word-reveal inline-block"
                      style={{ animationDelay: `${idx * 60}ms` }}
                    >
                      {word}
                    </span>
                  </span>
                ))}
                <span className="inline-block overflow-hidden align-bottom">
                  <em
                    className="animate-word-reveal inline-block font-normal italic text-[var(--primary)]"
                    style={{ animationDelay: `${HERO_WORDS.length * 60}ms` }}
                  >
                    real overlaps.
                  </em>
                </span>
              </h1>

              <p className="animate-fade-up-delay-1 mt-5 max-w-xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                Parse your CV locally in your browser, rank founders by shared
                colleges, past companies, skills, and city, and write short
                fact-grounded emails you send from your own inbox.
              </p>

              <div className="animate-fade-up-delay-2 mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-[var(--primary-ink)] shadow-sm transition hover:bg-[var(--primary-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSamplePreviewOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--primary)]/40 bg-[var(--primary)]/10 px-5 py-3 text-sm font-semibold text-[var(--primary)] transition hover:bg-[var(--primary)]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  Try a sample profile
                </button>
                <a
                  href="#how-it-works"
                  onClick={(e) => scrollToSection(e, "how-it-works")}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 py-3 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  See how it works
                </a>
              </div>
            </div>

            {/* Sample Match Card Visual */}
            <div className="animate-fade-up-delay-3 lg:col-span-5">
              <div className="editorial-card p-6">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
                  <span className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--accent)] uppercase">
                    Sample Match Card
                  </span>
                  <span className="font-mono text-[11px] text-[var(--muted)]">
                    Bengaluru · Series A
                  </span>
                </div>

                <div className="mt-5 flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">
                      Aarav Mehta
                    </h2>
                    <p className="mt-0.5 text-sm text-[var(--muted)]">
                      Co-founder &amp; CTO at{" "}
                      <span className="font-medium text-[var(--ink)]">
                        PayGrid
                      </span>
                    </p>
                  </div>

                  {/* Animated Score Ring */}
                  <div
                    className="relative flex h-14 w-14 shrink-0 items-center justify-center"
                    aria-label="Sample match score 8 out of 10"
                  >
                    <svg width="56" height="56" className="-rotate-90">
                      <circle
                        cx="28"
                        cy="28"
                        r={ringRadius}
                        fill="none"
                        stroke="var(--border)"
                        strokeWidth="4.5"
                      />
                      <circle
                        cx="28"
                        cy="28"
                        r={ringRadius}
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        className="transition-[stroke-dashoffset] duration-700 ease-out"
                      />
                    </svg>
                    <span className="absolute font-mono text-sm font-semibold">
                      {heroScore}
                    </span>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5">
                  <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                    Why you match
                  </p>
                  <p className="mt-1 min-h-[2.5rem] text-xs leading-relaxed text-[var(--ink)]">
                    {typedReason}
                    <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-[var(--primary)] align-middle" />
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink)]">
                    IIT Bombay +3
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink)]">
                    Razorpay +3
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink)]">
                    Fintech +2
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. PROOF STRIP MARQUEE (REAL SECTORS & CITIES) */}
        <section
          aria-label="Sectors and startup hubs covered"
          className="border-y border-[var(--border)] bg-[var(--card)] py-4"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <span className="shrink-0 font-mono text-[11px] font-medium tracking-wider text-[var(--muted)] uppercase">
              Active coverage
            </span>
            <div className="marquee-group min-w-0 flex-1 overflow-hidden">
              <div
                className="marquee-track"
                style={{
                  animationPlayState: marqueePaused ? "paused" : undefined,
                }}
              >
                {[0, 1].map((copyIdx) => (
                  <div
                    key={copyIdx}
                    aria-hidden={copyIdx === 1}
                    className="flex shrink-0 items-center gap-3 pr-3"
                  >
                    {proofChips.map((chip, idx) => (
                      <span
                        key={`${copyIdx}-${chip.label}-${idx}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--ink)]"
                      >
                        <span className="font-mono text-[10px] text-[var(--muted)] uppercase">
                          {chip.kind}
                        </span>
                        <span>{chip.label}</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMarqueePaused((p) => !p)}
              aria-label={marqueePaused ? "Resume marquee" : "Pause marquee"}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] transition hover:text-[var(--ink)]"
            >
              {marqueePaused ? (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </section>

        {/* 4. STATS ROW (REAL COUNTS FROM DATABASE) */}
        <section ref={statsRef} className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Indian Startups", value: stats.startupCount },
              { label: "Verified Founders", value: stats.founderCount },
              { label: "Sectors", value: stats.sectors.length },
              { label: "Startup Cities", value: stats.cities.length },
            ].map((stat) => (
              <div key={stat.label} className="editorial-card p-5 text-center">
                <p className="font-display text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
                  <CountUpNumber target={stat.value} active={statsVisible} />
                </p>
                <p className="mt-1 font-mono text-[11px] tracking-wider text-[var(--muted)] uppercase">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. HOW IT WORKS (STICKY SCROLL PLAYHEAD) */}
        <section
          id="how-it-works"
          ref={howRef}
          className="scroll-mt-24 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-medium tracking-wider text-[var(--primary)] uppercase">
              How it works
            </span>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Five steps from CV to{" "}
              <em className="font-normal italic text-[var(--primary)]">
                thoughtful reply
              </em>
              .
            </h2>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-12">
            {/* Left: 5 Steps + Vertical Progress Line */}
            <div className="relative space-y-4 lg:col-span-6">
              <div
                aria-hidden="true"
                className="absolute bottom-6 left-4 top-6 hidden w-0.5 bg-[var(--border)] lg:block"
              >
                <div
                  className="w-full bg-[var(--primary)] transition-[height] duration-150"
                  style={{ height: `${Math.round(howProgress * 100)}%` }}
                />
              </div>

              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const active = idx === activeHowStep;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => {
                      setActiveHowStep(idx);
                      setHowProgress((idx + 1) / HOW_IT_WORKS_STEPS.length);
                    }}
                    className={`relative flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-300 lg:pl-10 ${
                      active
                        ? "translate-x-1 border-[var(--primary)] bg-[var(--card)] shadow-md ring-1 ring-[var(--primary)]/25"
                        : "border-[var(--border)] bg-[var(--card)]/60 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold transition-all duration-300 ${
                        active
                          ? "scale-110 bg-[var(--primary)] text-[var(--primary-ink)] shadow-sm"
                          : "bg-[var(--surface-subtle)] text-[var(--muted)]"
                      }`}
                    >
                      {item.step}
                    </span>
                    <div>
                      <h3 className="font-display text-lg font-semibold tracking-tight text-[var(--ink)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Sticky Matching UI Snippet */}
            <div className="lg:col-span-6">
              <div className="editorial-card sticky top-24 overflow-hidden p-6 sm:p-8">
                {/* Animated step progress bar */}
                <div className="mb-5 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-300 ease-out"
                    style={{
                      width: `${((activeHowStep + 1) / HOW_IT_WORKS_STEPS.length) * 100}%`,
                    }}
                  />
                </div>

                <div key={activeHowStep} className="animate-scale-in">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--primary)] uppercase">
                      {HOW_IT_WORKS_STEPS[activeHowStep]?.snippetTitle}
                    </span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                      {activeHowStep + 1} / {HOW_IT_WORKS_STEPS.length}
                    </span>
                  </div>

                  <h4 className="font-display mt-2 text-xl font-semibold text-[var(--ink)]">
                    {HOW_IT_WORKS_STEPS[activeHowStep]?.title}
                  </h4>

                  <div className="mt-4 space-y-3">
                    {HOW_IT_WORKS_STEPS[activeHowStep]?.snippetLines.map(
                      (line, lineIdx) => (
                        <div
                          key={line}
                          style={{ animationDelay: `${lineIdx * 70}ms` }}
                          className="animate-fade-up flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-sm text-[var(--ink)]"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--success)]/15 text-[var(--success)]">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="leading-snug">{line}</span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. HONEST BY DESIGN (BEFORE / AFTER) */}
        <section
          ref={honestRef}
          className="border-y border-[var(--border)] bg-[var(--surface-subtle)]/60 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="font-mono text-xs font-medium tracking-wider text-[var(--accent)] uppercase">
                Honest by design
              </span>
              <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Facts only —{" "}
                <em className="font-normal italic text-[var(--primary)]">
                  never invented claims
                </em>
                .
              </h2>
              <p className="mt-2 text-sm text-[var(--muted)] sm:text-base">
                Generic AI templates make up praise you never meant. Our
                deterministic templates state only verified overlaps from your
                background.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {/* Before */}
              <div className="editorial-card p-6">
                <span className="inline-block rounded-full border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--danger)] uppercase">
                  Before · Generic Template
                </span>
                <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                  Hi Aarav,{" "}
                  <span
                    className={`transition-all duration-500 ${
                      honestVisible
                        ? "text-[var(--danger)] line-through"
                        : ""
                    }`}
                  >
                    I&apos;ve been following PayGrid since day one and loved
                    your recent keynote on scaling fintech
                  </span>{" "}
                  . I would love to{" "}
                  <span
                    className={`transition-all duration-500 ${
                      honestVisible
                        ? "text-[var(--danger)] line-through"
                        : ""
                    }`}
                  >
                    leverage my 10x AI synergy
                  </span>{" "}
                  to help your team grow.
                </p>
              </div>

              {/* After */}
              <div className="editorial-card border-[var(--primary)]/40 p-6">
                <span className="inline-block rounded-full border border-[var(--success)]/30 bg-[var(--success)]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--success)] uppercase">
                  After · Fact-Locked Draft
                </span>
                <p className="mt-4 text-sm leading-relaxed text-[var(--ink)]">
                  Hi Aarav, fellow{" "}
                  <mark
                    className={`rounded px-1 transition-colors duration-500 ${
                      honestVisible
                        ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                        : "bg-transparent"
                    }`}
                  >
                    IIT Bombay
                  </mark>{" "}
                  alum here. I previously worked at{" "}
                  <mark
                    className={`rounded px-1 transition-colors duration-500 ${
                      honestVisible
                        ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                        : "bg-transparent"
                    }`}
                  >
                    Razorpay
                  </mark>{" "}
                  building TypeScript services in{" "}
                  <mark
                    className={`rounded px-1 transition-colors duration-500 ${
                      honestVisible
                        ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                        : "bg-transparent"
                    }`}
                  >
                    Fintech
                  </mark>{" "}
                  and would love to contribute to PayGrid&apos;s engineering
                  team.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FEATURE GRID (NO MENTION OF TEST EMAIL FEATURE) */}
        <section id="features" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-medium tracking-wider text-[var(--primary)] uppercase">
              Features
            </span>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything you need to run{" "}
              <em className="font-normal italic text-[var(--primary)]">
                focused outreach
              </em>
              .
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {[
              {
                icon: Users,
                title: "Ranked matches with clear reasons",
                desc: "Every founder card explains the exact shared college, company, skill, or city behind your score.",
              },
              {
                icon: FileText,
                title: "Editable emails with a facts-used panel",
                desc: "Inspect every fact included in your draft before sending—zero hidden assumptions.",
              },
              {
                icon: Send,
                title: "Send from your own Gmail, Outlook or mail app",
                desc: "Open pre-filled drafts directly in your preferred mailbox so replies stay in your thread.",
              },
              {
                icon: ListChecks,
                title: "Tracker with follow-up reminders",
                desc: "Manage drafts, sent notes, replies, and meetings in Table or Kanban view with 5-day follow-up prompts.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="editorial-card editorial-card-hover p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display mt-4 text-xl font-semibold tracking-tight text-[var(--ink)]">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 7.5 PRICING SECTION */}
        <section
          id="pricing"
          className="scroll-mt-24 border-t border-[var(--border)] bg-[var(--surface-subtle)]/40 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="font-mono text-xs font-medium tracking-wider text-[var(--primary)] uppercase">
                Pricing
              </span>
              <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Simple plans,{" "}
                <em className="font-normal italic text-[var(--primary)]">
                  built for focus
                </em>
                .
              </h2>
              <p className="mt-2 text-sm text-[var(--muted)] sm:text-base">
                Start free today. Paid plans are not live yet—join a waitlist
                with zero card details required.
              </p>
            </div>

            {waitlistToast && (
              <div
                role="status"
                className={`mt-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
                  waitlistToast.variant === "success"
                    ? "border-[var(--success)]/40 bg-[var(--success)]/10 text-[var(--ink)]"
                    : "border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger)]"
                }`}
              >
                <span>{waitlistToast.text}</span>
                <button
                  type="button"
                  onClick={() => setWaitlistToast(null)}
                  className="text-[var(--muted)] hover:text-[var(--ink)]"
                  aria-label="Dismiss notice"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {/* Free Plan */}
              <div className="editorial-card flex flex-col justify-between p-6">
                <div>
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                    Free
                  </span>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-semibold text-[var(--ink)]">
                      ₹0
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Everything you need to test focused founder outreach.
                  </p>

                  <ul className="mt-6 space-y-2.5 text-sm text-[var(--ink)]">
                    {[
                      "Browser-local CV parsing",
                      "Ranked matches with reasons",
                      `${FREE_DRAFT_LIMIT} email drafts`,
                      "Outreach tracker",
                    ].map((feat) => (
                      <li key={feat} className="flex items-center gap-2.5">
                        <Check
                          className="h-4 w-4 shrink-0 text-[var(--success)]"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/login"
                  className="mt-8 inline-flex w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--primary)]"
                >
                  Get started free
                </Link>
              </div>

              {/* Pro Plan (Highlighted) */}
              <div className="editorial-card relative flex flex-col justify-between border-2 border-[var(--primary)] p-6 shadow-lg">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--primary)] uppercase">
                      Pro
                    </span>
                    <span className="rounded-full bg-[var(--primary)]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary)] uppercase">
                      Most popular
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-semibold text-[var(--ink)]">
                      ₹{PRO_MONTHLY_PRICE_INR}
                    </span>
                    <span className="text-xs text-[var(--muted)]">
                      / month
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    For active job seekers running full outreach campaigns.
                  </p>

                  <ul className="mt-6 space-y-2.5 text-sm text-[var(--ink)]">
                    {[
                      "Unlimited matches and drafts",
                      "Full score breakdown",
                      "Custom matching weight controls",
                      "Automated follow-up reminders",
                      "CSV export",
                    ].map((feat) => (
                      <li key={feat} className="flex items-center gap-2.5">
                        <Check
                          className="h-4 w-4 shrink-0 text-[var(--primary)]"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={waitlistLoading === "pro"}
                  onClick={() => void handleJoinWaitlist("pro")}
                  className="mt-8 inline-flex w-full items-center justify-center rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-[var(--primary-ink)] shadow-sm transition hover:bg-[var(--primary-hover)] disabled:opacity-60"
                >
                  {waitlistLoading === "pro"
                    ? "Joining..."
                    : "Join Pro waitlist"}
                </button>
              </div>

              {/* Startup Hiring Plan */}
              <div className="editorial-card flex flex-col justify-between p-6">
                <div>
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase">
                    Startup hiring plan
                  </span>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="font-display text-3xl font-semibold text-[var(--ink)]">
                      Coming soon
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    For Indian startup founders looking to connect with
                    high-fit builders.
                  </p>

                  <ul className="mt-6 space-y-2.5 text-sm text-[var(--ink)]">
                    {[
                      "Founders opt in to receive outreach",
                      "Receive well-matched candidate notes",
                      "Verified overlap signals upfront",
                    ].map((feat) => (
                      <li key={feat} className="flex items-center gap-2.5">
                        <Check
                          className="h-4 w-4 shrink-0 text-[var(--accent)]"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={waitlistLoading === "startup"}
                  onClick={() => void handleJoinWaitlist("startup")}
                  className="mt-8 inline-flex w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] disabled:opacity-60"
                >
                  {waitlistLoading === "startup"
                    ? "Joining..."
                    : "Join Startup waitlist"}
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-[var(--muted)]">
              Prices are introductory and may change.
            </p>
          </div>
        </section>

        {/* 8. FAQ ACCORDION */}
        <section
          id="faq"
          className="scroll-mt-24 border-t border-[var(--border)] bg-[var(--card)]/50 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <span className="font-mono text-xs font-medium tracking-wider text-[var(--primary)] uppercase">
              FAQ
            </span>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Common{" "}
              <em className="font-normal italic text-[var(--primary)]">
                questions
              </em>
            </h2>

            <div className="mt-8 space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="editorial-card overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--ink)] sm:text-base"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <div
                      className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                        isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="border-t border-[var(--border)] px-5 py-4 text-sm leading-relaxed text-[var(--muted)]">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 9. FINAL CTA & FOOTER */}
        <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <div className="editorial-card p-8 sm:p-12">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--primary)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="font-display mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
              Start reaching founders with{" "}
              <em className="font-normal italic text-[var(--primary)]">
                real context
              </em>
              .
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-[var(--muted)] sm:text-base">
              Upload your CV locally, see your top matches in seconds, and track
              every outreach in one calm workspace.
            </p>
            <div className="mt-7 flex justify-center">
              <Link
                href="/login"
                onMouseMove={handleMagneticMove}
                onMouseLeave={() => setCtaOffset({ x: 0, y: 0 })}
                style={{
                  transform: `translate3d(${ctaOffset.x}px, ${ctaOffset.y}px, 0)`,
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-7 py-3.5 text-sm font-semibold text-[var(--primary-ink)] shadow-sm transition-[transform,background-color] duration-150 hover:bg-[var(--primary-hover)]"
              >
                Get started free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--card)] py-12 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand column */}
            <div className="lg:col-span-5">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary)] text-xs font-bold text-[var(--primary-ink)]">
                  FR
                </span>
                <span className="font-display text-base font-semibold text-[var(--ink)]">
                  FounderReach India
                </span>
              </Link>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[var(--muted)]">
                Match with Indian startup founders on verified background
                overlaps, write short fact-grounded emails, and track outreach
                from your own inbox.
              </p>
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink)]">
                <span>Built with</span>
                <Heart
                  className="h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]"
                  aria-hidden="true"
                />
                <span>for Indian startups</span>
              </p>
            </div>

            {/* Product column */}
            <div className="lg:col-span-2">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                Product
              </p>
              <ul className="mt-3 space-y-2.5 text-xs text-[var(--muted)]">
                <li>
                  <a href="#how-it-works" className="transition hover:text-[var(--ink)]">
                    How it works
                  </a>
                </li>
                <li>
                  <a href="#features" className="transition hover:text-[var(--ink)]">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#faq" className="transition hover:text-[var(--ink)]">
                    FAQ
                  </a>
                </li>
                <li>
                  <Link href="/login" className="transition hover:text-[var(--ink)]">
                    Get started
                  </Link>
                </li>
                <li>
                  <Link href="/data" className="transition hover:text-[var(--ink)]">
                    Data transparency
                  </Link>
                </li>
              </ul>
            </div>

            {/* Legal column */}
            <div className="lg:col-span-2">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                Legal
              </p>
              <ul className="mt-3 space-y-2.5 text-xs text-[var(--muted)]">
                <li>
                  <Link href="/privacy" className="transition hover:text-[var(--ink)]">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="transition hover:text-[var(--ink)]">
                    Terms of Use
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact column */}
            <div className="lg:col-span-3">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                Contact
              </p>
              <div className="mt-3 space-y-2 text-xs text-[var(--muted)]">
                <p className="font-medium text-[var(--ink)]">
                  Pagadala Charan Karthik
                </p>
                <p>
                  <button
                    type="button"
                    onClick={() => setContactOpen(true)}
                    className="font-mono text-[11px] text-[var(--primary)] hover:underline"
                  >
                    pagadalakarthik251@gmail.com
                  </button>
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setContactOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--primary)]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                    Contact support
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)]">
            <p>© 2026 FounderReach India. All rights reserved.</p>
            <p className="inline-flex items-center gap-1.5">
              <span>Made with</span>
              <Heart
                className="h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]"
                aria-hidden="true"
              />
              <span>in India</span>
            </p>
          </div>
        </div>
      </footer>
      <ContactSupportModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
      />
      <ProPlanContactModal
        open={proContactOpen}
        onClose={() => setProContactOpen(false)}
      />

      {samplePreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sample profile preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-xs"
          onClick={() => setSamplePreviewOpen(false)}
        >
          <div
            className="animate-scale-in max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <span className="rounded-full border border-[var(--primary)]/35 bg-[var(--primary)]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary)] uppercase">
                  Sample Profile Preview · No Login Required
                </span>
                <h2 className="font-display mt-2 text-xl font-semibold text-[var(--ink)]">
                  Rohan Verma (Fictional Student)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  IIT Bombay · Ex-Razorpay · TypeScript, Node.js, PostgreSQL ·
                  Fintech · Bengaluru
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSamplePreviewOpen(false)}
                aria-label="Close sample preview"
                className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      Pratyush Kumar · Co-founder at Sarvam AI
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      Shared IIT Bombay (+3), Bengaluru (+1)
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--primary)]/15 px-2.5 py-1 font-mono text-xs font-semibold text-[var(--primary)]">
                    Score 4 / 10
                  </span>
                </div>
                <div className="mt-3">
                  <ScoreBreakdown
                    overlaps={[
                      {
                        kind: "college",
                        label: "IIT Bombay",
                        points: 3,
                        clause: "studied at IIT Bombay",
                      },
                      {
                        kind: "city",
                        label: "Bengaluru",
                        points: 1,
                        clause: "based in Bengaluru",
                      },
                    ]}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
                <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--primary)] uppercase">
                  Sample Fact-Locked Draft (Overlap-led)
                </p>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[var(--ink)]">
                  {`Subject: IIT Bombay -> Sarvam AI\n\nHi Pratyush,\n\nWe both studied at IIT Bombay, which is how I came across your work at Sarvam AI.\n\nI'm Rohan Verma, from IIT Bombay, previously at Razorpay. My work focuses on TypeScript, Node.js, PostgreSQL.\n\nWould you be open to a 10-minute intro call next week if Sarvam AI is hiring?\n\nBest,\nRohan Verma`}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                onClick={() => setSamplePreviewOpen(false)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2 text-xs font-medium text-[var(--ink)]"
              >
                Close
              </button>
              <Link
                href="/login?next=%2Fstart%3Fsample%3D1"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-ink)] hover:bg-[var(--primary-hover)]"
              >
                Save sample to my account
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
