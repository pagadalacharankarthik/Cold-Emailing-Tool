"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Compass,
  FileText,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  Moon,
  Sparkles,
  Sun,
  User,
  Users,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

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

interface AppShellProps {
  children: React.ReactNode;
  activeNav?: NavItem["key"];
  userEmail?: string | null;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  showSearch?: boolean;
}

export function AppShell({
  children,
  activeNav,
  userEmail = null,
  searchValue = "",
  onSearchChange,
  showSearch = true,
}: AppShellProps) {
  const router = useRouter();
  const [theme, setTheme] = React.useState<"dark" | "light">("dark");
  const [resolvedEmail, setResolvedEmail] = React.useState<string | null>(
    userEmail
  );
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (userEmail) return;
    let active = true;
    const supabase = createSupabaseBrowserClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active && data.user?.email) {
          setResolvedEmail(data.user.email);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userEmail]);

  React.useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    window.localStorage.setItem("fr_theme", next);
  }

  async function handleSignOut() {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore sign-out errors in preview shell
    }
    setMenuOpen(false);
    router.push("/login");
    router.refresh();
  }

  function isItemActive(item: NavItem): boolean {
    return activeNav === item.key;
  }

  void searchValue;
  void onSearchChange;
  void showSearch;

  return (
    <div
      data-theme={theme}
      className="ds-root relative flex min-h-screen flex-col md:flex-row"
    >
      {/* Subtle ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
        <div className="absolute top-1/3 right-1/6 h-80 w-80 rounded-full bg-cyan-500/8 blur-[120px]" />
      </div>

      {/* Desktop Left Sidebar (sticky so it stays fixed while scrolling) */}
      <aside
        aria-label="Primary navigation"
        className="relative z-20 hidden w-64 shrink-0 flex-col border-r border-[var(--ds-border)] bg-[var(--ds-bg-elevated)]/95 px-4 py-5 backdrop-blur-xl md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
        >
          <span className="ds-gradient-primary flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-[0_6px_20px_-4px_rgba(124,58,237,0.6)]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-[var(--ds-text)]">
              FounderReach
            </span>
            <span className="font-mono text-[10px] tracking-widest text-[var(--ds-text-subtle)] uppercase">
              India · Outreach
            </span>
          </div>
        </Link>

        <div className="mt-7">
          <p className="px-2.5 font-mono text-[10px] font-medium tracking-widest text-[var(--ds-text-subtle)] uppercase">
            Workspace
          </p>
          <nav className="mt-2 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]",
                    active
                      ? "border border-violet-500/35 bg-violet-500/12 text-[var(--ds-text)] shadow-[0_0_24px_-8px_rgba(124,58,237,0.45)]"
                      : "border border-transparent text-[var(--ds-text-muted)] hover:border-[var(--ds-border)] hover:bg-[var(--ds-surface-2)] hover:text-[var(--ds-text)]"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        "h-4 w-4 transition-colors",
                        active
                          ? "text-cyan-400"
                          : "text-[var(--ds-text-subtle)] group-hover:text-[var(--ds-text)]"
                      )}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="font-mono text-[10px] text-[var(--ds-text-subtle)]">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto space-y-3 pt-6">
          <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300 [.ds-root[data-theme='light']_&]:text-violet-700">
                <User className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase">
                  Profile
                </p>
                <p className="truncate text-xs font-medium text-[var(--ds-text)]">
                  {resolvedEmail ?? "Signed-in user"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface-2)] py-1.5 text-xs font-medium text-[var(--ds-text-muted)] transition hover:border-[var(--ds-border-strong)] hover:text-[var(--ds-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--ds-border)] bg-[var(--ds-bg)]/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3 md:hidden">
            <span className="ds-gradient-primary flex h-7 w-7 items-center justify-center rounded-lg text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--ds-text)]">
              FounderReach
            </span>
          </div>

          <div className="hidden flex-1 md:block" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] text-[var(--ds-text-muted)] transition hover:border-[var(--ds-border-strong)] hover:text-[var(--ds-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex h-9 items-center gap-2 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-2.5 text-xs font-medium text-[var(--ds-text)] transition hover:border-[var(--ds-border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300 [.ds-root[data-theme='light']_&]:text-violet-700">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="hidden max-w-[150px] truncate sm:inline">
                  {resolvedEmail ?? "Account"}
                </span>
                <ChevronDown
                  className="h-3.5 w-3.5 text-[var(--ds-text-subtle)]"
                  aria-hidden="true"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="ds-glass animate-scale-in absolute right-0 mt-2 w-56 rounded-xl p-1.5 shadow-xl"
                >
                  <div className="border-b border-[var(--ds-border)] px-3 py-2">
                    <p className="font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase">
                      Signed in as
                    </p>
                    <p className="mt-0.5 truncate text-xs font-medium text-[var(--ds-text)]">
                      {resolvedEmail ?? "Signed-in user"}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ds-text-muted)] transition hover:bg-[var(--ds-surface-2)] hover:text-[var(--ds-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Log out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--ds-border)] bg-[var(--ds-bg-elevated)]/95 px-2 py-2 backdrop-blur-xl md:hidden"
      >
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item);
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]",
                active
                  ? "text-cyan-400"
                  : "text-[var(--ds-text-subtle)] hover:text-[var(--ds-text)]"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
