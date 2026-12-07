"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock,
  Columns3,
  Download,
  History,
  Inbox,
  Mail,
  Table as TableIcon,
  Trash2,
} from "lucide-react";
import { StepProgress } from "@/components/StepProgress";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CommandSearchInput } from "@/components/ui/command-search";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastBanner } from "@/components/ui/toast";
import {
  buildFollowUpSuggestion,
  needsFollowUp,
  OUTREACH_STATUSES,
  summarizeOutreachByStatus,
} from "@/lib/outreach-helpers";
import type { OutreachStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StatusHistoryEntry {
  id: string;
  from_status: string | null;
  to_status: string;
  changed_at: string;
}

interface TrackerRecord {
  id: string;
  founder_id: string;
  subject: string;
  body: string;
  notes?: string;
  status: OutreachStatus;
  created_at: string;
  updated_at: string;
  history?: StatusHistoryEntry[];
  founders?: {
    id: string;
    name: string;
    role: string;
    startups?: {
      id: string;
      name: string;
      sector: string;
      city: string;
    } | null;
  } | null;
}

function statusBadgeVariant(
  status: OutreachStatus
): "default" | "accent" | "cyan" | "success" | "warning" {
  switch (status) {
    case "sent":
      return "cyan";
    case "replied":
      return "success";
    case "meeting":
      return "accent";
    case "no_reply":
      return "warning";
    default:
      return "default";
  }
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export default function TrackerPage() {
  const [records, setRecords] = useState<TrackerRecord[]>([]);
  const [viewMode, setViewMode] = useState<"table" | "kanban">("kanban");
  const [dragOverCol, setDragOverCol] = useState<OutreachStatus | null>(null);
  const [recentlyMovedId, setRecentlyMovedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | OutreachStatus>("ALL");
  const [expandedTimelineId, setExpandedTimelineId] = useState<string | null>(
    null
  );
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchOutreach = useCallback(async () => {
    const res = await fetch("/api/outreach");
    const json = (await res.json()) as {
      outreach?: TrackerRecord[];
      error?: string;
    };
    if (!res.ok) {
      throw new Error(json.error ?? "Failed to load outreach tracker.");
    }
    return json.outreach ?? [];
  }, []);

  const handleRetry = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const list = await fetchOutreach();
      setRecords(list);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error while loading outreach records."
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchOutreach]);

  useEffect(() => {
    let cancelled = false;
    fetchOutreach()
      .then((list) => {
        if (cancelled) return;
        setRecords(list);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while loading outreach records."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchOutreach]);

  const counts = useMemo(() => summarizeOutreachByStatus(records), [records]);

  const replyRate = useMemo(() => {
    const sentDenominator =
      counts.sent + counts.replied + counts.no_reply + counts.meeting;
    if (sentDenominator === 0) return 0;
    return Math.round(
      ((counts.replied + counts.meeting) / sentDenominator) * 100
    );
  }, [counts]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (r.founders?.name ?? "").toLowerCase().includes(q) ||
        (r.founders?.startups?.name ?? "").toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q) ||
        (r.notes ?? "").toLowerCase().includes(q)
      );
    });
  }, [records, statusFilter, search]);

  async function handleStatusChange(id: string, nextStatus: OutreachStatus) {
    const previousRecord = records.find((item) => item.id === id);
    if (!previousRecord || previousRecord.status === nextStatus) return;

    setActionMessage(null);
    setErrorMessage(null);
    setUpdatingId(id);

    const optimisticTimestamp = new Date().toISOString();
    setRecords((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: nextStatus,
              updated_at: optimisticTimestamp,
            }
          : item
      )
    );
    setRecentlyMovedId(id);
    window.setTimeout(() => {
      setRecentlyMovedId((curr) => (curr === id ? null : curr));
    }, 450);

    try {
      const res = await fetch("/api/outreach", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const json = (await res.json()) as {
        outreach?: TrackerRecord;
        error?: string;
      };
      if (!res.ok) {
        setRecords((prev) =>
          prev.map((item) => (item.id === id ? previousRecord : item))
        );
        setErrorMessage(json.error ?? "Failed to update status.");
        return;
      }

      setRecords((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: nextStatus,
                updated_at: json.outreach?.updated_at ?? optimisticTimestamp,
                history: json.outreach?.history ?? item.history,
              }
            : item
        )
      );
      setActionMessage(`Moved to "${nextStatus.replace("_", " ")}".`);
    } catch {
      setRecords((prev) =>
        prev.map((item) => (item.id === id ? previousRecord : item))
      );
      setErrorMessage("Network error while updating status.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSaveNotes(id: string) {
    const noteText = notesDraft[id];
    if (noteText === undefined) return;
    setUpdatingId(id);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/outreach", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, notes: noteText }),
      });
      const json = (await res.json()) as {
        outreach?: TrackerRecord;
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(json.error ?? "Failed to save note.");
        return;
      }
      setRecords((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, notes: noteText } : item
        )
      );
      setActionMessage("Note saved.");
    } catch {
      setErrorMessage("Network error while saving note.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(id: string, founderName: string) {
    setActionMessage(null);
    setErrorMessage(null);
    setDeletingId(id);
    try {
      const res = await fetch(
        `/api/outreach?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(json.error ?? "Failed to delete outreach record.");
        return;
      }
      setRecords((prev) => prev.filter((item) => item.id !== id));
      setActionMessage(`Removed outreach to ${founderName}.`);
    } catch {
      setErrorMessage("Network error while removing outreach record.");
    } finally {
      setDeletingId(null);
    }
  }

  function handleExportCsv() {
    const header = [
      "Founder",
      "Role",
      "Startup",
      "Sector",
      "City",
      "Status",
      "Subject",
      "Notes",
      "Updated",
    ];
    const rows = filteredRecords.map((r) => [
      r.founders?.name ?? "",
      r.founders?.role ?? "",
      r.founders?.startups?.name ?? "",
      r.founders?.startups?.sector ?? "",
      r.founders?.startups?.city ?? "",
      r.status,
      r.subject,
      r.notes ?? "",
      r.updated_at,
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => escapeCsvCell(String(cell))).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "outreach-tracker.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
      <div className="mx-auto max-w-6xl space-y-6">
        <StepProgress currentStep={5} />

        <div
          data-tour="tracker-header"
          className="animate-fade-up flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <Badge variant="mono">Step 5 of 5 · Track Outreach</Badge>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--ds-text)]">
              Outreach Tracker
            </h1>
            <p className="mt-1 text-sm text-[var(--ds-text-muted)]">
              Track drafts, sent emails, replies, notes, status timelines, and
              5-day follow-ups.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {records.length > 0 && (
              <>
                <div className="flex rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition",
                      viewMode === "table"
                        ? "bg-[var(--ds-surface-2)] text-[var(--ds-text)]"
                        : "text-[var(--ds-text-muted)] hover:text-[var(--ds-text)]"
                    )}
                  >
                    <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("kanban")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition",
                      viewMode === "kanban"
                        ? "bg-[var(--ds-surface-2)] text-[var(--ds-text)]"
                        : "text-[var(--ds-text-muted)] hover:text-[var(--ds-text)]"
                    )}
                  >
                    <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Kanban
                  </button>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleExportCsv}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export CSV
                </Button>
              </>
            )}

            <Link
              href="/people"
              className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
            >
              Find More People
            </Link>
          </div>
        </div>

        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Skeleton key={n} className="h-20 rounded-2xl" />
              ))}
            </div>
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="space-y-3">
            <ToastBanner
              variant="error"
              title="Could not load tracker"
              description={errorMessage}
              onClose={() => setErrorMessage(null)}
            />
            <Button variant="secondary" size="sm" onClick={handleRetry}>
              Retry
            </Button>
          </div>
        )}

        {!isLoading && !errorMessage && records.length === 0 && (
          <EmptyState
            icon={Inbox}
            title="No outreach tracked yet"
            description="Pick a founder from your ranked matches, customize their personalised draft, and save or send it to start tracking."
            actionLabel="Go to Step 2: Find Founders"
            actionHref="/people"
          />
        )}

        {!isLoading && !errorMessage && records.length > 0 && (
          <>
            {/* Summary Cards */}
            <section
              aria-label="Outreach metrics"
              className="animate-fade-up-delay-1 grid grid-cols-2 gap-3 sm:grid-cols-5"
            >
              <Card className="p-4">
                <p className="font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase">
                  Total
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-[var(--ds-text)]">
                  {records.length}
                </p>
              </Card>
              <Card className="p-4">
                <p className="font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase">
                  Sent
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-[var(--primary)]">
                  {counts.sent}
                </p>
              </Card>
              <Card className="p-4">
                <p className="font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase">
                  Replies
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
                  {counts.replied}
                </p>
              </Card>
              <Card className="p-4">
                <p className="font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase">
                  Reply Rate
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-[var(--ds-text)]">
                  {replyRate}%
                </p>
              </Card>
              <Card className="p-4">
                <p className="font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase">
                  Meetings
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-[var(--accent)]">
                  {counts.meeting}
                </p>
              </Card>
            </section>

            {/* Search & Status Filter */}
            <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-[220px] flex-1">
                <CommandSearchInput
                  id="tracker-search"
                  value={search}
                  onValueChange={setSearch}
                  placeholder="Search founder, startup, subject, or notes..."
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setStatusFilter("ALL")}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                    statusFilter === "ALL"
                      ? "border-[var(--primary)]/45 bg-[var(--primary)]/12 text-[var(--ds-text)]"
                      : "border-[var(--ds-border)] text-[var(--ds-text-muted)] hover:text-[var(--ds-text)]"
                  )}
                >
                  All
                </button>
                {OUTREACH_STATUSES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setStatusFilter(s.value)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                      statusFilter === s.value
                        ? "border-[var(--primary)]/45 bg-[var(--primary)]/12 text-[var(--ds-text)]"
                        : "border-[var(--ds-border)] text-[var(--ds-text-muted)] hover:text-[var(--ds-text)]"
                    )}
                  >
                    {s.label} ({counts[s.value]})
                  </button>
                ))}
              </div>
            </Card>

            {actionMessage && (
              <ToastBanner
                variant="success"
                title={actionMessage}
                onClose={() => setActionMessage(null)}
              />
            )}

            {/* KANBAN VIEW */}
            {viewMode === "kanban" ? (
              <div className="animate-fade-up-delay-2 grid gap-4 md:grid-cols-5">
                {OUTREACH_STATUSES.map((col) => {
                  const colItems = filteredRecords.filter(
                    (r) => r.status === col.value
                  );
                  const isDropTarget = dragOverCol === col.value;
                  return (
                    <div
                      key={col.value}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverCol !== col.value) {
                          setDragOverCol(col.value);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverCol === col.value) {
                          setDragOverCol(null);
                        }
                      }}
                      onDrop={() => {
                        setDragOverCol(null);
                        if (draggedId) {
                          void handleStatusChange(draggedId, col.value);
                          setDraggedId(null);
                        }
                      }}
                      className={cn(
                        "flex min-h-[280px] flex-col rounded-2xl border p-3 transition-all duration-200",
                        isDropTarget
                          ? "border-[var(--primary)] bg-[var(--primary)]/10 ring-2 ring-[var(--primary)]/30"
                          : "border-[var(--ds-border)] bg-[var(--ds-surface-1)]"
                      )}
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--ds-text-muted)] uppercase">
                          {col.label}
                        </span>
                        <Badge variant="mono">{colItems.length}</Badge>
                      </div>

                      <div className="space-y-2.5">
                        {colItems.map((record) => {
                          const followUpDue = needsFollowUp(
                            record.status,
                            record.updated_at
                          );
                          const isDragging = draggedId === record.id;
                          const isSettling = recentlyMovedId === record.id;
                          return (
                            <div
                              key={record.id}
                              draggable
                              onDragStart={() => setDraggedId(record.id)}
                              onDragEnd={() => {
                                setDraggedId(null);
                                setDragOverCol(null);
                              }}
                              className={cn(
                                "cursor-grab rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-2)] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)]/50 hover:shadow-sm active:cursor-grabbing",
                                isDragging && "scale-[0.98] opacity-50",
                                isSettling && "animate-scale-in ring-1 ring-[var(--primary)]/40"
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <Link
                                    href={`/people/${record.founder_id}`}
                                    className="block truncate text-xs font-semibold text-[var(--ds-text)] hover:text-[var(--primary)] hover:underline"
                                  >
                                    {record.founders?.name ?? "Founder"}
                                  </Link>
                                  <p className="truncate text-[11px] text-[var(--ds-text-muted)]">
                                    {record.founders?.startups?.name ?? ""}
                                  </p>
                                </div>
                              </div>
                              <p className="mt-1.5 line-clamp-2 text-[11px] text-[var(--ds-text-subtle)]">
                                {record.subject}
                              </p>

                              {followUpDue && (
                                <Link
                                  href={`/email/${record.founder_id}?followup=1`}
                                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--warning)] hover:underline"
                                >
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  Write follow-up
                                </Link>
                              )}

                              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--ds-border)] pt-2">
                                <div className="flex items-center gap-2.5">
                                  <Link
                                    href={`/people/${record.founder_id}`}
                                    className="text-[11px] font-medium text-[var(--primary)] hover:underline"
                                  >
                                    Profile
                                  </Link>
                                  <Link
                                    href={`/email/${record.founder_id}`}
                                    className="text-[11px] font-medium text-[var(--ds-text-muted)] hover:text-[var(--ink)] hover:underline"
                                  >
                                    Email
                                  </Link>
                                </div>
                                <select
                                  aria-label={`Status for ${record.founders?.name ?? "founder"}`}
                                  value={record.status}
                                  onChange={(e) =>
                                    void handleStatusChange(
                                      record.id,
                                      e.target.value as OutreachStatus
                                    )
                                  }
                                  className="rounded-lg border border-[var(--ds-border)] bg-[var(--card)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ds-text)] focus:border-[var(--primary)] focus:outline-none"
                                >
                                  {OUTREACH_STATUSES.map((s) => (
                                    <option key={s.value} value={s.value}>
                                      {s.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* TABLE / LIST VIEW */
              <div className="animate-fade-up-delay-2 space-y-3">
                {filteredRecords.map((record) => {
                  const founderName = record.founders?.name ?? "Founder";
                  const startupName =
                    record.founders?.startups?.name ?? "Startup";
                  const followUpDue = needsFollowUp(
                    record.status,
                    record.updated_at
                  );
                  const noteValue =
                    notesDraft[record.id] !== undefined
                      ? notesDraft[record.id]
                      : record.notes ?? "";
                  const showTimeline = expandedTimelineId === record.id;

                  return (
                    <Card key={record.id} interactive className="space-y-3">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/people/${record.founder_id}`}
                              className="text-base font-semibold text-[var(--ds-text)] hover:text-[var(--primary)]"
                            >
                              {founderName}
                            </Link>
                            <span className="text-xs text-[var(--ds-text-muted)]">
                              · {startupName}
                            </span>
                            <Badge
                              variant={statusBadgeVariant(record.status)}
                              className="capitalize"
                            >
                              {record.status.replace("_", " ")}
                            </Badge>
                            {followUpDue && (
                              <Badge variant="warning">Follow-up Due</Badge>
                            )}
                          </div>

                          <p className="text-xs text-[var(--ds-text-muted)]">
                            <span className="font-semibold text-[var(--ds-text)]">
                              Subject:{" "}
                            </span>
                            {record.subject}
                          </p>

                          {followUpDue && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                              <span>
                                {buildFollowUpSuggestion(
                                  founderName,
                                  startupName,
                                  record.updated_at
                                )}
                              </span>
                              <Link
                                href={`/email/${record.founder_id}?followup=1`}
                                className={cn(
                                  buttonVariants({
                                    variant: "primary",
                                    size: "sm",
                                  })
                                )}
                              >
                                <Clock
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Write follow-up
                              </Link>
                            </div>
                          )}

                          {/* Notes Editor */}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <input
                              type="text"
                              aria-label={`Notes for ${founderName}`}
                              value={noteValue}
                              onChange={(e) =>
                                setNotesDraft((prev) => ({
                                  ...prev,
                                  [record.id]: e.target.value,
                                }))
                              }
                              placeholder="Add private notes (e.g., referral, interview date)..."
                              className="min-w-[200px] flex-1 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-3 py-1.5 text-xs text-[var(--ds-text)] placeholder:text-[var(--ds-text-subtle)] focus:border-[var(--ds-border-glow)] focus:outline-none"
                            />
                            {notesDraft[record.id] !== undefined &&
                              notesDraft[record.id] !== (record.notes ?? "") && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  disabled={updatingId === record.id}
                                  onClick={() => void handleSaveNotes(record.id)}
                                >
                                  Save Note
                                </Button>
                              )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-[var(--ds-text-subtle)]">
                            {formatDate(record.updated_at)}
                          </span>

                          <select
                            aria-label={`Status for ${founderName}`}
                            disabled={updatingId === record.id}
                            value={record.status}
                            onChange={(e) =>
                              void handleStatusChange(
                                record.id,
                                e.target.value as OutreachStatus
                              )
                            }
                            className="h-8 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-2.5 text-xs text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:outline-none"
                          >
                            {OUTREACH_STATUSES.map((s) => (
                              <option
                                key={s.value}
                                value={s.value}
                                className="bg-[#121420]"
                              >
                                {s.label}
                              </option>
                            ))}
                          </select>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setExpandedTimelineId((prev) =>
                                prev === record.id ? null : record.id
                              )
                            }
                          >
                            <History className="h-3.5 w-3.5" aria-hidden="true" />
                            Timeline
                          </Button>

                          <Link
                            href={`/email/${record.founder_id}`}
                            className={cn(
                              buttonVariants({ variant: "secondary", size: "sm" })
                            )}
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            Composer
                          </Link>

                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={deletingId === record.id}
                            onClick={() =>
                              void handleDelete(record.id, founderName)
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>

                      {showTimeline && (
                        <div className="border-t border-[var(--ds-border)] pt-3">
                          <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                            Status Timeline
                          </p>
                          {record.history && record.history.length > 0 ? (
                            <ul className="mt-2 space-y-1.5 text-xs text-[var(--ds-text-muted)]">
                              {record.history.map((h) => (
                                <li
                                  key={h.id}
                                  className="flex items-center justify-between gap-2"
                                >
                                  <span>
                                    {h.from_status
                                      ? `${h.from_status.replace("_", " ")} → ${h.to_status.replace("_", " ")}`
                                      : `Created as ${h.to_status.replace("_", " ")}`}
                                  </span>
                                  <span className="font-mono text-[10px] text-[var(--ds-text-subtle)]">
                                    {formatDate(h.changed_at)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-xs text-[var(--ds-text-subtle)]">
                              No status changes recorded yet.
                            </p>
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
  );
}
