const SESSION_STORAGE_KEY = "cold_outreach_session_id";

/**
 * Returns the persistent browser session_id stored in localStorage,
 * generating a fresh UUID on first visit.
 */
export function getOrCreateClientSessionId(): string {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (existing && existing.trim().length > 0) {
    return existing;
  }
  const generated =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(SESSION_STORAGE_KEY, generated);
  return generated;
}
