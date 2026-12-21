const BASE = "https://internal.invalid";

/** Path internal yang aman untuk redirect setelah login; selain itu kembalikan fallback. */
export function safeNextPath(next: string | null | undefined, fallback = "/record"): string {
  if (!next || !next.startsWith("/") || /[\\\s\u0000-\u001f]/.test(next)) return fallback;
  try {
    const u = new URL(next, BASE);
    if (u.origin !== BASE) return fallback;
    return u.pathname + u.search;
  } catch {
    return fallback;
  }
}
