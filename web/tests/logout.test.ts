import { describe, expect, it, vi } from "vitest";
import { handleLogout } from "@/lib/logout";

const post = (origin = "http://localhost:3000") =>
  new Request("http://localhost:3000/auth/logout", { method: "POST", headers: { origin } });

describe("POST /auth/logout", () => {
  it("menghapus sesi lalu kembali ke beranda", async () => {
    const signOut = vi.fn(async () => ({ error: null }));
    const res = await handleLogout(post(), signOut);
    expect(signOut).toHaveBeenCalledOnce();
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost:3000/");
  });

  it("menolak permintaan dari situs lain tanpa menghapus sesi", async () => {
    const signOut = vi.fn(async () => ({ error: null }));
    const res = await handleLogout(post("https://jahat.example"), signOut);
    expect(signOut).not.toHaveBeenCalled();
    expect(res.status).toBe(403);
  });
});
