"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  FileText,
  HelpCircle,
  Keyboard,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  Search,
  Settings,
  User,
  Users,
  X,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ContactSupportModal } from "./ContactSupportModal";
import { ProductTour } from "./ProductTour";
import { ThemeToggleButton } from "./ThemeToggle";

export interface NavItem {
  key: "dashboard" | "start" | "people" | "emails" | "tracker" | "explore";
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "start", label: "Start", href: "/start", icon: FileText, badge: "01" },
  { key: "people", label: "People", href: "/people", icon: Users, badge: "02" },
  { key: "emails", label: "Emails", href: "/email", icon: Mail, badge: "04" },
  {
    key: "tracker",
    label: "Tracker",
    href: "/tracker",
    icon: ListChecks,
    badge: "05",
  },
  { key: "explore", label: "Explore", href: "/explore", icon: Compass },
];

const COMMAND_PAGES = [
  { label: "Dashboard", href: "/dashboard", hint: "G then D" },
  { label: "Start (Add Background)", href: "/start", hint: "G then S" },
  { label: "People (Ranked Matches)", href: "/people", hint: "G then P" },
  { label: "Emails (Saved Drafts)", href: "/email", hint: "Step 4" },
  { label: "Tracker (Outreach)", href: "/tracker", hint: "G then T" },
  { label: "Explore Startups", href: "/explore", hint: "Directory" },
  { label: "Settings & Export", href: "/settings", hint: "Account" },
];

interface PaletteFounder {
  id: string;
  name: string;
  startupName: string;
  role: string;
}

interface AppShellProps {
  children: React.ReactNode;
  activeNav?: NavItem["key"];
  userEmail?: string | null;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  showSearch?: boolean;
}

let cachedUserEmail: string | null = null;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function getActiveNavFromPathname(
  pathname: string
): NavItem["key"] | undefined {
  if (pathname.startsWith("/dashboard")) return "dashboard";
  if (pathname.startsWith("/start")) return "start";
  if (pathname.startsWith("/people")) return "people";
  if (pathname.startsWith("/email")) return "emails";
  if (pathname.startsWith("/tracker")) return "tracker";
  if (pathname.startsWith("/explore")) return "explore";
  return undefined;
}

export function AppShell({
  children,
  activeNav,
  userEmail = null,
  searchValue,
  onSearchChange,
  showSearch,
}: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const resolvedActiveNav = activeNav ?? getActiveNavFromPathname(pathname);
  const [pinnedOpen, setPinnedOpen] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const collapsed = !(pinnedOpen || hovered);
  const [resolvedEmail, setResolvedEmail] = React.useState<string | null>(
    userEmail ?? cachedUserEmail
  );
  const [accountPlan, setAccountPlan] = React.useState<"Free" | "Pro">("Free");

  React.useEffect(() => {
    let active = true;
    fetch("/api/waitlist")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { currentPlan?: string } | null) => {
        if (active && data?.currentPlan === "Pro") {
          setAccountPlan("Pro");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const [helpOpen, setHelpOpen] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [contactOpen, setContactOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [paletteQuery, setPaletteQuery] = React.useState("");
  const [paletteFounders, setPaletteFounders] = React.useState<
    PaletteFounder[]
  >([]);

  const helpRef = React.useRef<HTMLDivElement>(null);
  const paletteInputRef = React.useRef<HTMLInputElement>(null);
  const pendingGRef = React.useRef<number | null>(null);

  void searchValue;
  void onSearchChange;
  void showSearch;

  React.useEffect(() => {
    if (userEmail) {
      cachedUserEmail = userEmail;
      return;
    }
    let active = true;
    const supabase = createSupabaseBrowserClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active && data.user?.email) {
          cachedUserEmail = data.user.email;
          setResolvedEmail(data.user.email);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userEmail]);

  // Close Help dropdown on outside click
  React.useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) {
        setHelpOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Lazily fetch founders when Command Palette opens
  React.useEffect(() => {
    if (!paletteOpen) return;
    const t = window.setTimeout(() => paletteInputRef.current?.focus(), 30);
    if (paletteFounders.length === 0) {
      fetch("/api/people")
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json?.matches && Array.isArray(json.matches)) {
            setPaletteFounders(
              json.matches.slice(0, 40).map(
                (m: {
                  founder: { id: string; name: string; role: string };
                  startup: { name: string };
                }) => ({
                  id: m.founder.id,
                  name: m.founder.name,
                  role: m.founder.role,
                  startupName: m.startup.name,
                })
              )
            );
          }
        })
        .catch(() => {});
    }
    return () => window.clearTimeout(t);
  }, [paletteOpen, paletteFounders.length]);

  // Global keyboard shortcuts (Cmd/Ctrl+K, ?, G then D/S/P/T)
  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (e.key === "Escape") {
        setPaletteOpen(false);
        setShortcutsOpen(false);
        setHelpOpen(false);
        return;
      }

      if (isTypingTarget(e.target)) return;

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === "g" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (pendingGRef.current) window.clearTimeout(pendingGRef.current);
        pendingGRef.current = window.setTimeout(() => {
          pendingGRef.current = null;
        }, 900);
        return;
      }

      if (pendingGRef.current) {
        window.clearTimeout(pendingGRef.current);
        pendingGRef.current = null;
        if (key === "d") router.push("/dashboard");
        else if (key === "s") router.push("/start");
        else if (key === "p") router.push("/people");
        else if (key === "t") router.push("/tracker");
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  async function handleSignOut() {
    cachedUserEmail = null;
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore sign-out errors
    }
    router.push("/login");
    router.refresh();
  }

  function handleReplayTour() {
    setHelpOpen(false);
    window.dispatchEvent(new Event("fr-replay-tour"));
  }

  const filteredPages = React.useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return COMMAND_PAGES;
    return COMMAND_PAGES.filter((p) => p.label.toLowerCase().includes(q));
  }, [paletteQuery]);

  const filteredFounders = React.useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return paletteFounders.slice(0, 5);
    return paletteFounders
      .filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.startupName.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [paletteQuery, paletteFounders]);

  return (
    <div className="ds-root relative flex min-h-screen flex-col md:flex-row">
      {/* Desktop Left Sidebar (Hover-to-Expand + Collapsible + Sticky) */}
      <aside
        data-tour="sidebar"
        aria-label="Primary navigation"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cn(
          "relative z-20 hidden shrink-0 flex-col overflow-x-hidden border-r border-[var(--border)] bg-[var(--card)] py-5 transition-[width,padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto",
          collapsed ? "w-20 px-2.5" : "w-64 px-4"
        )}
      >
        <div className="flex items-center justify-between gap-2 px-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-xs font-bold tracking-tight text-[var(--primary-ink)]">
              FR
            </span>
            <div
              className={cn(
                "flex flex-col overflow-hidden whitespace-nowrap transition-all duration-200",
                collapsed ? "w-0 opacity-0" : "w-auto opacity-100"
              )}
            >
              <span className="text-sm font-semibold tracking-tight text-[var(--ink)]">
                FounderReach
              </span>
              <span className="font-mono text-[10px] tracking-widest text-[var(--muted)] uppercase">
                India
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setPinnedOpen((prev) => !prev)}
            aria-label={pinnedOpen ? "Unpin sidebar" : "Pin sidebar open"}
            title={pinnedOpen ? "Unpin sidebar" : "Pin sidebar open"}
            className={cn(
              "hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] transition-all duration-200 hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] md:inline-flex",
              collapsed ? "pointer-events-none w-0 opacity-0" : "opacity-100"
            )}
          >
            {pinnedOpen ? (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="mt-7">
          <p
            className={cn(
              "overflow-hidden px-2.5 font-mono text-[10px] font-medium tracking-widest whitespace-nowrap text-[var(--muted)] uppercase transition-all duration-200",
              collapsed ? "h-0 opacity-0" : "h-4 opacity-100"
            )}
          >
            Workspace
          </p>
          <nav className="mt-2 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = resolvedActiveNav === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center rounded-xl py-2.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
                    collapsed
                      ? "mx-auto h-10 w-10 justify-center px-0"
                      : "justify-between px-3",
                    active
                      ? "border border-[var(--primary)]/45 bg-[var(--primary)]/15 text-[var(--primary)] shadow-xs"
                      : "border border-transparent text-[var(--muted)] hover:border-[var(--border)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                  )}
                >
                  <span
                    className={cn(
                      "flex items-center",
                      collapsed ? "justify-center gap-0" : "gap-2.5"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-transform duration-200",
                        active ? "scale-105 text-[var(--primary)]" : "group-hover:scale-105"
                      )}
                      aria-hidden="true"
                    />
                    <span
                      className={cn(
                        "overflow-hidden whitespace-nowrap transition-all duration-200",
                        collapsed ? "w-0 opacity-0" : "w-auto opacity-100"
                      )}
                    >
                      {item.label}
                    </span>
                  </span>
                  {item.badge && (
                    <span
                      className={cn(
                        "overflow-hidden rounded-md px-1.5 py-0.5 font-mono text-[10px] transition-all duration-200",
                        active
                          ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                          : "text-[var(--muted)]",
                        collapsed ? "hidden w-0 opacity-0" : "opacity-100"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile & Settings */}
        <div className="mt-auto space-y-2 pt-6">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5">
            <div className={cn("flex items-center", collapsed ? "justify-center" : "gap-2.5")}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/15 text-[var(--primary)]">
                <User className="h-4 w-4" aria-hidden="true" />
              </span>
              <div
                className={cn(
                  "min-w-0 overflow-hidden transition-all duration-200",
                  collapsed ? "w-0 flex-none opacity-0" : "flex-1 opacity-100"
                )}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <p className="font-mono text-[10px] tracking-wider text-[var(--muted)] uppercase">
                    Account
                  </p>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase",
                      accountPlan === "Pro"
                        ? "bg-[var(--primary)]/15 text-[var(--primary)]"
                        : "bg-[var(--border)]/70 text-[var(--muted)]"
                    )}
                  >
                    {accountPlan}
                  </span>
                </div>
                <p className="truncate text-xs font-medium text-[var(--ink)]">
                  {resolvedEmail ?? "\u00A0"}
                </p>
              </div>
            </div>

            <div
              className={cn(
                "grid grid-cols-2 gap-1.5 overflow-hidden transition-all duration-200",
                collapsed ? "mt-0 max-h-0 opacity-0" : "mt-2.5 max-h-12 opacity-100"
              )}
            >
              <Link
                href="/settings"
                tabIndex={collapsed ? -1 : undefined}
                className="flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] py-1.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--border-strong)]"
              >
                <Settings className="h-3 w-3" aria-hidden="true" />
                Settings
              </Link>
              <button
                type="button"
                tabIndex={collapsed ? -1 : undefined}
                onClick={handleSignOut}
                className="flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] py-1.5 text-xs font-medium text-[var(--muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                Log out
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2.5 md:hidden">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--primary)] text-[11px] font-bold text-[var(--primary-ink)]">
              FR
            </span>
            <span className="text-sm font-semibold tracking-tight">
              FounderReach
            </span>
          </div>

          <button
            type="button"
            data-tour="command-palette"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-9 w-full max-w-sm items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-xs text-[var(--muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] md:inline-flex"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              Jump to pages or founders...
            </span>
            <kbd className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open quick search"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] md:hidden"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <ThemeToggleButton />

            {/* Help Menu */}
            <div className="relative" ref={helpRef}>
              <button
                type="button"
                onClick={() => setHelpOpen((prev) => !prev)}
                aria-expanded={helpOpen}
                aria-haspopup="menu"
                aria-label="Help menu"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 text-xs font-medium text-[var(--muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Help</span>
              </button>

              {helpOpen && (
                <div
                  role="menu"
                  className="animate-scale-in absolute right-0 mt-2 w-52 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-lg"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleReplayTour}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
                  >
                    <PlayCircle className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                    Replay product tour
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setHelpOpen(false);
                      setShortcutsOpen(true);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Keyboard className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
                      Keyboard shortcuts
                    </span>
                    <kbd className="font-mono text-[10px] text-[var(--muted)]">?</kbd>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setHelpOpen(false);
                      setContactOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
                    Contact support
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleReplayTour}
              aria-label="Take a tour"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              <PlayCircle className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              <span className="hidden sm:inline">Take a tour</span>
            </button>

            <Link
              href="/settings"
              aria-label="Settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] md:hidden"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </header>

        {/* Page Content with smooth route transition */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div key={pathname} className="animate-fade-up">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--border)] bg-[var(--card)]/95 px-2 py-2 backdrop-blur-md md:hidden"
      >
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = resolvedActiveNav === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium transition",
                active
                  ? "text-[var(--primary)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Command Palette Modal (Cmd/Ctrl+K) */}
      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-xs"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="animate-scale-in w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
              <input
                ref={paletteInputRef}
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Type a page or founder name..."
                className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                aria-label="Close command palette"
                className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              <p className="px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                Pages
              </p>
              {filteredPages.map((p) => (
                <button
                  key={p.href}
                  type="button"
                  onClick={() => {
                    setPaletteOpen(false);
                    setPaletteQuery("");
                    router.push(p.href);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
                >
                  <span>{p.label}</span>
                  <span className="font-mono text-[11px] text-[var(--muted)]">
                    {p.hint}
                  </span>
                </button>
              ))}

              {filteredFounders.length > 0 && (
                <>
                  <p className="mt-2 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                    Founders
                  </p>
                  {filteredFounders.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setPaletteOpen(false);
                        setPaletteQuery("");
                        router.push(`/people/${f.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
                    >
                      <span>
                        {f.name}{" "}
                        <span className="text-xs text-[var(--muted)]">
                          · {f.startupName}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] text-[var(--primary)]">
                        Profile
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleReplayTour}
              aria-label="Take a tour"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              <PlayCircle className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              <span className="hidden sm:inline">Take a tour</span>
            </button>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal (?) */}
      {shortcutsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-xs"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="animate-scale-in w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Keyboard Shortcuts
              </h2>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Close shortcuts"
                className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              {[
                ["Cmd / Ctrl + K", "Open Command Palette"],
                ["G then D", "Go to Dashboard"],
                ["G then S", "Go to Start (Background)"],
                ["G then P", "Go to People (Matches)"],
                ["G then T", "Go to Outreach Tracker"],
                ["?", "Show / hide this shortcut list"],
                ["Esc", "Close active modal"],
              ].map(([keys, desc]) => (
                <div
                  key={keys}
                  className="flex items-center justify-between gap-4"
                >
                  <span className="text-[var(--muted)]">{desc}</span>
                  <kbd className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink)]">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <ContactSupportModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
      />
      <ProductTour />
    </div>
  );
}
