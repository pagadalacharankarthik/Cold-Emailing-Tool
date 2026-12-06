"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Compass, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CommandSearchInput } from "@/components/ui/command-search";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastBanner } from "@/components/ui/toast";
import type { FounderMatch } from "@/lib/match";
import { cn } from "@/lib/utils";

interface PeopleResponse {
  matches: FounderMatch[];
  sectors: string[];
  cities: string[];
  error?: string;
}

interface StartupGroup {
  startupId: string;
  name: string;
  domain: string;
  sector: string;
  stage: string;
  city: string;
  description: string;
  website: string;
  founders: Array<{
    id: string;
    name: string;
    role: string;
  }>;
}

export default function ExplorePage() {
  const [matches, setMatches] = useState<FounderMatch[]>([]);
  const [sectors, setSectors] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [search, setSearch] = useState("");
  const [selectedSector, setSelectedSector] = useState("ALL");
  const [selectedCity, setSelectedCity] = useState("ALL");

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchDirectory = useCallback(async () => {
    const res = await fetch("/api/people");
    const json = (await res.json()) as PeopleResponse;
    if (!res.ok) {
      throw new Error(json.error ?? "Could not load startups directory.");
    }
    return json;
  }, []);

  const loadDirectory = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const json = await fetchDirectory();
      setMatches(json.matches ?? []);
      setSectors(json.sectors ?? []);
      setCities(json.cities ?? []);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error while loading startups."
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchDirectory]);

  useEffect(() => {
    let cancelled = false;
    fetchDirectory()
      .then((json) => {
        if (cancelled) return;
        setMatches(json.matches ?? []);
        setSectors(json.sectors ?? []);
        setCities(json.cities ?? []);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while loading startups."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchDirectory]);

  const startups = useMemo<StartupGroup[]>(() => {
    const map = new Map<string, StartupGroup>();
    for (const item of matches) {
      const s = item.startup;
      const existing = map.get(s.id);
      if (existing) {
        if (!existing.founders.some((f) => f.id === item.founder.id)) {
          existing.founders.push({
            id: item.founder.id,
            name: item.founder.name,
            role: item.founder.role,
          });
        }
      } else {
        map.set(s.id, {
          startupId: s.id,
          name: s.name,
          domain: s.domain,
          sector: s.sector,
          stage: s.stage,
          city: s.city,
          description: s.description,
          website: s.website,
          founders: [
            {
              id: item.founder.id,
              name: item.founder.name,
              role: item.founder.role,
            },
          ],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [matches]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return startups.filter((s) => {
      if (selectedSector !== "ALL" && s.sector !== selectedSector) return false;
      if (selectedCity !== "ALL" && s.city !== selectedCity) return false;
      if (!q) return true;
      const founderMatch = s.founders.some(
        (f) =>
          f.name.toLowerCase().includes(q) || f.role.toLowerCase().includes(q)
      );
      return (
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        founderMatch
      );
    });
  }, [startups, search, selectedSector, selectedCity]);

  return (
    <AppShell
      activeNav="explore"
      searchValue={search}
      onSearchChange={setSearch}
    >
      <div className="space-y-6">
        <div className="animate-fade-up flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="mono">Directory · Indian Startups</Badge>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--ds-text)]">
              Explore Startups &amp; Founders
            </h1>
            <p className="mt-1 text-sm text-[var(--ds-text-muted)]">
              Browse startups by sector and city, then open any founder profile
              to inspect overlaps and draft outreach.
            </p>
          </div>
          <Link
            href="/people"
            className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            My Ranked Matches
          </Link>
        </div>

        <Card className="animate-fade-up-delay-1">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="explore-search"
                className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
              >
                Search
              </label>
              <CommandSearchInput
                id="explore-search"
                value={search}
                onValueChange={setSearch}
                placeholder="Startup, founder, sector..."
              />
            </div>

            <div>
              <label
                htmlFor="explore-sector"
                className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
              >
                Sector
              </label>
              <select
                id="explore-sector"
                value={selectedSector}
                onChange={(e) => setSelectedSector(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-3 text-sm text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none"
              >
                <option value="ALL" className="bg-[#121420]">
                  All Sectors
                </option>
                {sectors.map((sector) => (
                  <option key={sector} value={sector} className="bg-[#121420]">
                    {sector}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="explore-city"
                className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
              >
                City
              </label>
              <select
                id="explore-city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-3 text-sm text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none"
              >
                <option value="ALL" className="bg-[#121420]">
                  All Cities
                </option>
                {cities.map((city) => (
                  <option key={city} value={city} className="bg-[#121420]">
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {isLoading && (
          <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-48 rounded-2xl" />
            ))}
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="space-y-3">
            <ToastBanner
              variant="error"
              title="Could not load startups"
              description={errorMessage}
            />
            <button
              type="button"
              onClick={() => void loadDirectory()}
              className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && !errorMessage && filtered.length === 0 && (
          <EmptyState
            icon={Compass}
            title="No startups match these filters"
            description="Clear your search or choose a different sector or city to browse more Indian startups."
            actionLabel="Clear Filters"
            onAction={() => {
              setSearch("");
              setSelectedSector("ALL");
              setSelectedCity("ALL");
            }}
          />
        )}

        {!isLoading && !errorMessage && filtered.length > 0 && (
          <div className="animate-fade-up-delay-2 grid gap-4 sm:grid-cols-2">
            {filtered.map((s) => (
              <Card
                key={s.startupId}
                interactive
                className="flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-semibold tracking-tight text-[var(--ds-text)]">
                      {s.name}
                    </h2>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="cyan">{s.sector}</Badge>
                      <Badge variant="mono">{s.stage}</Badge>
                      <Badge variant="default">{s.city}</Badge>
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--ds-text-muted)]">
                    {s.description}
                  </p>
                </div>

                <div className="mt-4 space-y-2 border-t border-[var(--ds-border)] pt-3">
                  <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                    Founders
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {s.founders.map((f) => (
                      <Link
                        key={f.id}
                        href={`/people/${f.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-3 py-1.5 text-xs font-medium text-[var(--ds-text)] transition hover:border-[var(--ds-border-glow)] hover:bg-[var(--ds-surface-2)]"
                      >
                        <span>
                          {f.name} · {f.role || "Founder"}
                        </span>
                        <ArrowRight className="h-3 w-3 text-[var(--primary)]" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
