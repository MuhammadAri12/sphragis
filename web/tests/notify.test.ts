import { describe, expect, it, vi } from "vitest";
import { recordedEmail, sendRecordedEmail } from "@/lib/notify";

const HASH = `0x${"a".repeat(64)}` as const;

describe("recordedEmail", () => {
  it("names the work, links to My works and the public record, and escapes HTML", () => {
    const m = recordedEmail({ title: "<b>Logo</b>", hash: HASH, blockTime: "2026-12-21T20:05:36Z", origin: "https://s.test" });
    expect(m.subject).toBe("Recorded: <b>Logo</b>");
    expect(m.html).toContain("&lt;b&gt;Logo&lt;/b&gt;");
    expect(m.html).not.toContain("<b>Logo</b>");
    expect(m.html).toContain(`https://s.test/w/${HASH}`);
    expect(m.html).toContain("https://s.test/dashboard");
    expect(m.text).toContain("21 Dec 2026");
  });
  it("uses a neutral subject for untitled works", () => {
    expect(recordedEmail({ title: null, hash: HASH, blockTime: "2026-12-21T20:05:36Z", origin: "https://s.test" }).subject).toBe(
      "Your work is recorded"
    );
  });
});

describe("sendRecordedEmail", () => {
  it("does nothing without a Resend key", async () => {
    const f = vi.fn();
    expect(await sendRecordedEmail({ to: "a@b.c", title: null, hash: HASH, blockTime: "2026-12-21T20:05:36Z" }, { fetch: f, env: {} })).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
  it("posts to Resend with the key and sender from the environment", async () => {
    const f = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    const env = { RESEND_API_KEY: "k", EMAIL_FROM: "Sphragis <n@s.test>", SITE_URL: "https://s.test" };
    expect(await sendRecordedEmail({ to: "a@b.c", title: "T", hash: HASH, blockTime: "2026-12-21T20:05:36Z" }, { fetch: f, env })).toBe(true);
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer k");
    expect(JSON.parse(init.body)).toMatchObject({ from: "Sphragis <n@s.test>", to: ["a@b.c"], subject: "Recorded: T" });
  });
});
