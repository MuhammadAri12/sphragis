import { describe, expect, it, vi } from "vitest";
import { handleDeleteWork, type DeleteWorkDeps } from "@/lib/works";

function deps(over: Partial<DeleteWorkDeps> = {}): DeleteWorkDeps {
  return {
    getUserId: async () => "user-1",
    getOwnWork: async () => ({ status: "pending" }),
    removeWork: vi.fn(async () => {}),
    hideWork: vi.fn(async () => {}),
    ...over,
  };
}

describe("DELETE /api/works/[id]", () => {
  it("tanpa sesi → 401", async () => {
    const res = await handleDeleteWork("w1", deps({ getUserId: async () => null }));
    expect(res.status).toBe(401);
  });

  it("karya milik orang lain atau tidak ada → 404", async () => {
    const d = deps({ getOwnWork: async () => null });
    const res = await handleDeleteWork("w1", d);
    expect(res.status).toBe(404);
    expect(d.removeWork).not.toHaveBeenCalled();
  });

  it("karya dalam antrean dihapus sungguhan dan jatah kembali", async () => {
    const d = deps();
    const res = await handleDeleteWork("w1", d);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: true, quotaRestored: true });
    expect(d.removeWork).toHaveBeenCalledWith("w1", "user-1");
  });

  it("karya gagal juga dihapus sungguhan", async () => {
    const d = deps({ getOwnWork: async () => ({ status: "failed" }) });
    expect(await (await handleDeleteWork("w1", d)).json()).toEqual({ deleted: true, quotaRestored: true });
  });

  it("karya yang sedang dikirim ke blockchain tidak bisa dihapus → 409", async () => {
    const d = deps({ getOwnWork: async () => ({ status: "submitting" }) });
    const res = await handleDeleteWork("w1", d);
    expect(res.status).toBe(409);
    expect(d.removeWork).not.toHaveBeenCalled();
    expect(d.hideWork).not.toHaveBeenCalled();
  });

  it("karya yang sudah tercatat hanya disembunyikan; jatah tidak kembali", async () => {
    const d = deps({ getOwnWork: async () => ({ status: "anchored" }) });
    const res = await handleDeleteWork("w1", d);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: true, quotaRestored: false });
    expect(d.hideWork).toHaveBeenCalledWith("w1", "user-1");
    expect(d.removeWork).not.toHaveBeenCalled();
  });
});
