"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Stepper } from "@/components/Stepper";
import {
  buildFollowUpSuggestion,
  needsFollowUp,
  OUTREACH_STATUSES,
  summarizeOutreachByStatus,
} from "@/lib/outreach-helpers";
import type { OutreachStatus } from "@/lib/types";

interface OutreachRow {
  id: string;
  session_id: string;
  founder_id: string;
  subject: string;
  body: string;
  status: OutreachStatus;
  created_at: string;
  updated_at: string;
  founders: {
    id: string;
    name: string;
    role: string;
    startup_id: string;
    startups: {
      id: string;
      name: string;
      sector: string;
      city: string;
    } | null;
  } | null;
}

const STATUS_BADGE_CLASSES: Record<OutreachStatus, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
  sent: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  replied: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  no_reply: "bg-amber-50 text-amber-800 ring-amber-200",
  meeting: "bg-teal-50 text-teal-800 ring-teal-200",
};

function formatDisplayDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function TrackerPage() {
  const [records, setRecords] = useState<OutreachRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | OutreachStatus>("ALL");

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const fetchOutreach = useCallback(async () => {
    const res = await fetch("/api/outreach");
    const json = (await res.json()) as {
      outreach?: OutreachRow[];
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
      const rows = await fetchOutreach();
      setRecords(rows);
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
      .then((rows) => {
        if (cancelled) return;
        setRecords(rows);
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

  const followUpCount = useMemo(
    () =>
      records.filter((row) => needsFollowUp(row.status, row.updated_at)).length,
    [records]
  );

  const filteredRecords = useMemo(() => {
    if (statusFilter === "ALL") return records;
    return records.filter((row) => row.status === statusFilter);
  }, [records, statusFilter]);

  async function handleStatusChange(
    recordId: string,
    nextStatus: OutreachStatus
  ) {
    const previous = records;
    setUpdateError(null);
    setUpdatingId(recordId);

    setRecords((curr) =>
      curr.map((row) =>
        row.id === recordId ? { ...row, status: nextStatus } : row
      )
    );

    try {
      const res = await fetch("/api/outreach", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: recordId,
          status: nextStatus,
        }),
      });
      const json = (await res.json()) as {
        outreach?: { id: string; status: OutreachStatus; updated_at: string };
        error?: string;
      };
      if (!res.ok) {
        setRecords(previous);
        setUpdateError(json.error ?? "Failed to update outreach status.");
        return;
      }
      if (json.outreach) {
        const updated = json.outreach;
        setRecords((curr) =>
          curr.map((row) =>
            row.id === recordId
              ? {
                  ...row,
                  status: updated.status,
                  updated_at: updated.updated_at,
                }
              : row
          )
        );
        setSavedId(recordId);
        window.setTimeout(() => {
          setSavedId((curr) => (curr === recordId ? null : curr));
        }, 2000);
      }
    } catch (err) {
      setRecords(previous);
      setUpdateError(
        err instanceof Error
          ? err.message
          : "Network error while updating status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(recordId: string) {
    const previous = records;
    setUpdateError(null);
    setDeletingId(recordId);
    setRecords((curr) => curr.filter((row) => row.id !== recordId));

    try {
      const res = await fetch(
        `/api/outreach?id=${encodeURIComponent(recordId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        setRecords(previous);
        setUpdateError(json.error ?? "Failed to remove outreach item.");
      }
    } catch (err) {
      setRecords(previous);
      setUpdateError(
        err instanceof Error
          ? err.message
          : "Network error while removing outreach item."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const activeFilterLabel =
    statusFilter === "ALL"
      ? "All"
      : OUTREACH_STATUSES.find((s) => s.value === statusFilter)?.label ??
        statusFilter;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="space-y-6">
        <Stepper currentStep={5} />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Step 5 of 5 · Track Outreach
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Outreach Tracker
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monitor drafted and sent emails, update reply outcomes, and spot
              founders due for a follow-up.
            </p>
          </div>
          <Link
            href="/people"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            Find More Founders →
          </Link>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white"
                />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        )}

        {/* Error state */}
        {!isLoading && errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-950"
          >
            <h2 className="text-base font-semibold">
              Could not load outreach tracker
            </h2>
            <p className="mt-1 text-sm text-red-800">{errorMessage}</p>
            <button
              type="button"
              onClick={() => void handleRetry()}
              className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !errorMessage && records.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
            <h2 className="text-lg font-semibold text-slate-900">
              No outreach tracked yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Pick a founder from your ranked matches, review or customize their
              personalised draft, and save or test-send it to start tracking.
            </p>
            <Link
              href="/people"
              className="mt-5 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Go to Step 2: Find Founders →
            </Link>
          </div>
        )}

        {/* Populated tracker */}
        {!isLoading && !errorMessage && records.length > 0 && (
          <>
            {/* Summary count cards (click to filter) */}
            <section
              aria-label="Outreach status summary"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
            >
              <button
                type="button"
                onClick={() => setStatusFilter("ALL")}
                className={`rounded-xl border p-4 text-left transition ${
                  statusFilter === "ALL"
                    ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-100"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <p className="text-xs font-medium text-slate-500">All</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {records.length}
                </p>
              </button>

              {OUTREACH_STATUSES.map((item) => {
                const active = statusFilter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setStatusFilter(item.value)}
                    className={`rounded-xl border p-4 text-left transition ${
                      active
                        ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-100"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className="text-xs font-medium text-slate-500">
                      {item.label}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {counts[item.value]}
                    </p>
                  </button>
                );
              })}
            </section>

            {followUpCount > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                <strong>{followUpCount}</strong>{" "}
                {followUpCount === 1 ? "email has" : "emails have"} been marked{" "}
                <strong>sent</strong> for more than 5 days — see the follow-up
                suggestions highlighted below.
              </div>
            )}

            {/* Filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <p className="text-xs text-slate-600">
                Showing <strong>{filteredRecords.length}</strong> of{" "}
                <strong>{records.length}</strong> outreach items
              </p>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="status-filter"
                  className="text-xs font-medium text-slate-600"
                >
                  Filter by status:
                </label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value as "ALL" | OutreachStatus
                    )
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="ALL">All statuses</option>
                  {OUTREACH_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label} ({counts[s.value]})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {updateError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
              >
                {updateError}
              </div>
            )}

            {filteredRecords.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                <h2 className="text-base font-semibold text-slate-900">
                  No outreach items with status &ldquo;{activeFilterLabel}&rdquo;
                </h2>
                <button
                  type="button"
                  onClick={() => setStatusFilter("ALL")}
                  className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Show All Items
                </button>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      <tr>
                        <th className="px-4 py-3">Founder</th>
                        <th className="px-4 py-3">Company</th>
                        <th className="px-4 py-3">Draft / Follow-up</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRecords.map((row) => {
                        const founderName =
                          row.founders?.name ?? "Unknown founder";
                        const founderRole = row.founders?.role ?? "";
                        const startup = row.founders?.startups;
                        const startupName = startup?.name ?? "Unknown company";
                        const showFollowUp = needsFollowUp(
                          row.status,
                          row.updated_at
                        );

                        return (
                          <tr key={row.id} className="align-top hover:bg-slate-50/70">
                            <td className="px-4 py-4">
                              <Link
                                href={`/people/${row.founder_id}`}
                                className="font-semibold text-slate-900 hover:text-indigo-600 hover:underline"
                              >
                                {founderName}
                              </Link>
                              {founderRole && (
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {founderRole}
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <p className="font-medium text-slate-900">
                                {startupName}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {[startup?.sector, startup?.city]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            </td>

                            <td className="max-w-sm px-4 py-4">
                              <p className="font-medium text-slate-800">
                                {row.subject}
                              </p>
                              {showFollowUp && (
                                <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                                  <p className="font-semibold">
                                    Follow-up suggested
                                  </p>
                                  <p className="mt-0.5 leading-relaxed text-amber-900">
                                    {buildFollowUpSuggestion(
                                      founderName,
                                      startupName,
                                      row.updated_at
                                    )}
                                  </p>
                                </div>
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">
                              {formatDisplayDate(row.updated_at)}
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex flex-col gap-1">
                                <select
                                  aria-label={`Status for ${founderName}`}
                                  value={row.status}
                                  disabled={updatingId === row.id}
                                  onChange={(event) =>
                                    void handleStatusChange(
                                      row.id,
                                      event.target.value as OutreachStatus
                                    )
                                  }
                                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 focus:outline-none ${
                                    STATUS_BADGE_CLASSES[row.status]
                                  }`}
                                >
                                  {OUTREACH_STATUSES.map((option) => (
                                    <option
                                      key={option.value}
                                      value={option.value}
                                    >
                                      {option.label}
                                    </option>
                                  ))}
                                </select>
                                {updatingId === row.id && (
                                  <span className="text-[11px] text-slate-400">
                                    Saving...
                                  </span>
                                )}
                                {savedId === row.id && updatingId !== row.id && (
                                  <span className="text-[11px] font-medium text-emerald-700">
                                    Saved
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Link
                                  href={`/email/${row.founder_id}`}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                                >
                                  Edit / Send →
                                </Link>
                                <button
                                  type="button"
                                  disabled={deletingId === row.id}
                                  onClick={() => void handleDelete(row.id)}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                                >
                                  Remove
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
