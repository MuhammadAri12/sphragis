/** Profil publik opsional: /u/<handle> menampilkan karya yang dipilih pemiliknya. */
export type Profile = { handle: string; display_name: string | null; bio: string | null };

const RESERVED = new Set(["admin", "api", "sphragis", "support", "help", "login", "record", "verify", "dashboard", "faq", "settings"]);

export function parseProfile(body: {
  handle?: unknown;
  displayName?: unknown;
  bio?: unknown;
}): { ok: true; profile: Profile } | { ok: false; error: string } {
  const handle = typeof body.handle === "string" ? body.handle.trim().toLowerCase() : "";
  if (!/^[a-z0-9_-]{3,30}$/.test(handle)) {
    return { ok: false, error: "Use 3 to 30 letters, numbers, - or _ for your profile address." };
  }
  if (RESERVED.has(handle)) return { ok: false, error: "This profile address is not available." };
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "") || null;
  return { ok: true, profile: { handle, display_name: text(body.displayName, 60), bio: text(body.bio, 280) } };
}
