"use client";

import { useState, type KeyboardEvent } from "react";
import type { FactSourceHint } from "@/lib/cv-parser";

interface ChipInputProps {
  id: string;
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  helperText?: string;
  hints?: Record<string, FactSourceHint>;
  onHintChange?: (next: Record<string, FactSourceHint>) => void;
}

const HINT_LABEL: Record<FactSourceHint, string> = {
  cv: "Found in CV",
  keyword: "Guessed from keywords",
  manual: "Added manually",
};

export function ChipInput({
  id,
  label,
  items,
  onChange,
  placeholder,
  helperText,
  hints = {},
  onHintChange,
}: ChipInputProps) {
  const [draft, setDraft] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState("");

  function addItem(rawValue: string) {
    const parts = rawValue
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    if (parts.length === 0) return;

    const existingLower = new Set(items.map((item) => item.toLowerCase()));
    const next = [...items];
    const nextHints = { ...hints };
    for (const part of parts) {
      if (!existingLower.has(part.toLowerCase())) {
        existingLower.add(part.toLowerCase());
        next.push(part);
        nextHints[part] = "manual";
      }
    }
    onChange(next);
    onHintChange?.(nextHints);
    setDraft("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addItem(draft);
    } else if (event.key === "Backspace" && !draft && items.length > 0) {
      onChange(items.slice(0, -1));
    }
  }

  function removeItem(target: string) {
    onChange(items.filter((item) => item !== target));
  }

  function commitEdit(index: number) {
    const trimmed = editingValue.trim();
    const oldVal = items[index];
    setEditingIndex(null);
    if (!trimmed || trimmed === oldVal) return;

    const next = items.map((item, idx) => (idx === index ? trimmed : item));
    const nextHints = { ...hints };
    delete nextHints[oldVal];
    nextHints[trimmed] = "manual";
    onChange(next);
    onHintChange?.(nextHints);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
        >
          {label}
        </label>
        <span className="font-mono text-[11px] text-[var(--ds-text-subtle)]">
          {items.length} added
        </span>
      </div>

      <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-2.5 focus-within:border-[var(--ds-border-glow)] focus-within:ring-2 focus-within:ring-[var(--ds-ring)]">
        {items.length > 0 ? (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {items.map((item, index) => {
              const hint = hints[item];
              if (editingIndex === index) {
                return (
                  <input
                    key={`${item}-${index}`}
                    type="text"
                    autoFocus
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    onBlur={() => commitEdit(index)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitEdit(index);
                      } else if (e.key === "Escape") {
                        setEditingIndex(null);
                      }
                    }}
                    aria-label={`Edit ${item}`}
                    className="rounded-full border border-cyan-400/60 bg-[var(--ds-surface-2)] px-2.5 py-0.5 text-xs text-[var(--ds-text)] focus:outline-none"
                  />
                );
              }

              return (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-xs font-medium text-violet-200 [.ds-root[data-theme='light']_&]:text-violet-700"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setEditingIndex(index);
                      setEditingValue(item);
                    }}
                    title="Click to edit"
                    className="cursor-pointer text-left hover:underline focus:outline-none"
                  >
                    {item}
                  </button>
                  {hint && (
                    <span className="font-mono text-[9px] text-cyan-300/80 [.ds-root[data-theme='light']_&]:text-cyan-700">
                      · {HINT_LABEL[hint]}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeItem(item)}
                    aria-label={`Remove ${item}`}
                    className="ml-0.5 rounded-full px-1 text-violet-300 transition hover:bg-violet-500/30 hover:text-white [.ds-root[data-theme='light']_&]:text-violet-700"
                  >
                    ×
                  </button>
                </span>
              );
            })}
          </div>
        ) : (
          <p className="mb-2 text-xs text-[var(--ds-text-subtle)]">
            No {label.toLowerCase()} added yet.
          </p>
        )}

        <div className="flex items-center gap-2">
          <input
            id={id}
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full border-0 bg-transparent px-1 py-1 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-text-subtle)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => addItem(draft)}
            disabled={!draft.trim()}
            className="shrink-0 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--ds-text)] transition hover:border-[var(--ds-border-strong)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </div>

      {helperText && (
        <p className="text-xs text-[var(--ds-text-subtle)]">{helperText}</p>
      )}
    </div>
  );
}
