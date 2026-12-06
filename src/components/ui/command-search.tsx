"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface CommandSearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  value: string;
  onValueChange: (next: string) => void;
  shortcutLabel?: string;
  enableGlobalShortcut?: boolean;
}

export function CommandSearchInput({
  value,
  onValueChange,
  shortcutLabel = "⌘K",
  enableGlobalShortcut = false,
  placeholder = "Search founders, startups, sectors...",
  className,
  id,
  ...props
}: CommandSearchInputProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!enableGlobalShortcut) return;
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableGlobalShortcut]);

  return (
    <div
      className={cn(
        "group relative flex items-center rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] transition-all focus-within:border-[var(--ds-border-glow)] focus-within:ring-2 focus-within:ring-[var(--ds-ring)]",
        className
      )}
    >
      <Search
        className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-[var(--ds-text-subtle)] transition-colors group-focus-within:text-[var(--primary)]"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full bg-transparent px-3 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-text-subtle)] focus:outline-none"
        {...props}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onValueChange("")}
          aria-label="Clear search"
          className="mr-2 rounded-md p-1 text-[var(--ds-text-subtle)] transition hover:bg-[var(--ds-surface-2)] hover:text-[var(--ds-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : (
        <kbd className="mr-3 hidden shrink-0 rounded-md border border-[var(--ds-border)] bg-[var(--ds-surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ds-text-subtle)] sm:inline-block">
          {shortcutLabel}
        </kbd>
      )}
    </div>
  );
}
