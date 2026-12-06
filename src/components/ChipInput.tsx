"use client";

import { useState, type KeyboardEvent } from "react";

interface ChipInputProps {
  id: string;
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  helperText?: string;
}

export function ChipInput({
  id,
  label,
  items,
  onChange,
  placeholder,
  helperText,
}: ChipInputProps) {
  const [draft, setDraft] = useState("");

  function addItem(rawValue: string) {
    const parts = rawValue
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    if (parts.length === 0) return;

    const existingLower = new Set(items.map((item) => item.toLowerCase()));
    const next = [...items];
    for (const part of parts) {
      if (!existingLower.has(part.toLowerCase())) {
        existingLower.add(part.toLowerCase());
        next.push(part);
      }
    }
    onChange(next);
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

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800">
          {label}
        </label>
        <span className="text-xs text-slate-400">{items.length} added</span>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-2.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
        {items.length > 0 ? (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {items.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800 ring-1 ring-indigo-100"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => removeItem(item)}
                  aria-label={`Remove ${item}`}
                  className="ml-0.5 rounded px-1 text-indigo-500 transition hover:bg-indigo-100 hover:text-indigo-900"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="mb-2 text-xs text-slate-400">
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
            className="w-full border-0 bg-transparent px-1 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => addItem(draft)}
            disabled={!draft.trim()}
            className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </div>

      {helperText && <p className="text-xs text-slate-500">{helperText}</p>}
    </div>
  );
}
