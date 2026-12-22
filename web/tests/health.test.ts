import { describe, expect, it, vi } from "vitest";
import { alertEmail, checkHealth, sendAlert, STALE_HOURS, type HealthDeps } from "@/lib/health";

const NOW = new Date("2026-12-23T02:00:00Z");
const ok = (over: Partial<HealthDeps> = {}): HealthDeps => ({
  queue: async () => ({ oldestWaiting: null, failed: 0 }),
  auth: async () => true,
  balance: async () => 10n ** 18n,
  minBalance: 10n ** 16n,
  now: NOW,
  timeoutMs: 50,
  ...over,
});
const codes = async (over: Partial<HealthDeps>) => (await checkHealth(ok(over))).map((p) => p.code);

describe("checkHealth", () => {
  it("reports nothing when everything works", async () => {
    expect(await codes({})).toEqual([]);
  });
  it("reports a database that cannot be read", async () => {
    expect(await codes({ queue: async () => { throw new Error("paused"); } })).toEqual(["DATABASE"]);
  });
  it("reports a check that never answers instead of hanging", async () => {
    expect(await codes({ queue: () => new Promise(() => {}) })).toEqual(["DATABASE"]);
  });
  it("reports sign-in when auth is unhealthy or unreachable", async () => {
    expect(await codes({ auth: async () => false })).toEqual(["AUTH"]);
    expect(await codes({ auth: async () => { throw new Error("x"); } })).toEqual(["AUTH"]);
  });
  it("reports a low balance, but not one exactly at the limit", async () => {
    expect(await codes({ balance: async () => 10n ** 16n - 1n })).toEqual(["LOW_BALANCE"]);
    expect(await codes({ balance: async () => 10n ** 16n })).toEqual([]);
  });
  it("tells an unreachable network apart from a low balance", async () => {
    expect(await codes({ balance: async () => { throw new Error("rpc"); } })).toEqual(["NETWORK"]);
  });
  it("reports works that missed a daily run, not ones queued today", async () => {
    const ago = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();
    expect(await codes({ queue: async () => ({ oldestWaiting: ago(STALE_HOURS + 1), failed: 0 }) })).toEqual(["STUCK_QUEUE"]);
    expect(await codes({ queue: async () => ({ oldestWaiting: ago(STALE_HOURS - 1), failed: 0 }) })).toEqual([]);
  });
  it("reports failed works", async () => {
    expect(await codes({ queue: async () => ({ oldestWaiting: null, failed: 2 }) })).toEqual(["FAILED_WORKS"]);
  });
  it("reports every problem at once and never leaks raw error text", async () => {
    const boom = async () => { throw new Error("https://rpc.test/SECRET-KEY"); };
    const out = await checkHealth(ok({ queue: boom, auth: boom, balance: boom }));
    expect(out.map((p) => p.code)).toEqual(["DATABASE", "AUTH", "NETWORK"]);
    expect(JSON.stringify(out)).not.toContain("SECRET-KEY");
  });
});

describe("sendAlert", () => {
  const problems = [{ code: "AUTH" as const, message: "Login mati." }];
  const env = { RESEND_API_KEY: "k", EMAIL_FROM: "Sphragis <n@s.test>", ALERT_EMAIL: "o@s.test" };
  it("writes the number of problems in the subject and each message in the body", () => {
    const m = alertEmail(problems);
    expect(m.subject).toBe("Sphragis: 1 masalah perlu dicek");
    expect(m.text).toContain("Login mati.");
    expect(m.html).toContain("Login mati.");
  });
  it("sends to ALERT_EMAIL", async () => {
    const f = vi.fn().mockResolvedValue(new Response("{}"));
    expect(await sendAlert(problems, { fetch: f, env })).toBe(true);
    expect(JSON.parse(f.mock.calls[0][1].body)).toMatchObject({ to: ["o@s.test"], from: env.EMAIL_FROM });
  });
  it("sends nothing without problems or without settings, and reports a rejected send", async () => {
    const f = vi.fn().mockResolvedValue(new Response("{}", { status: 422 }));
    expect(await sendAlert([], { fetch: f, env })).toBe(false);
    expect(await sendAlert(problems, { fetch: f, env: { ...env, ALERT_EMAIL: undefined } })).toBe(false);
    expect(f).not.toHaveBeenCalled();
    expect(await sendAlert(problems, { fetch: f, env })).toBe(false);
  });
});
