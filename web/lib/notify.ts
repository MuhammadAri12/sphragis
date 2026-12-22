import { formatWaktu } from "@/lib/format";

/** Email "karya sudah tercatat". Dikirim lewat Resend, hanya kalau RESEND_API_KEY dan EMAIL_FROM diisi. */
type Input = { title: string | null; hash: string; blockTime: string };

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function recordedEmail(i: Input & { origin: string }) {
  const when = formatWaktu(Math.floor(new Date(i.blockTime).getTime() / 1000));
  const name = i.title?.trim() || null;
  const record = `${i.origin}/w/${i.hash}`;
  const mine = `${i.origin}/dashboard`;
  const subject = name ? `Recorded: ${name}` : "Your work is recorded";
  const text = [
    `${name ?? "Your work"} is now recorded on the blockchain.`,
    ``,
    `Recorded at: ${when.utc} (${when.wib})`,
    `Fingerprint: ${i.hash}`,
    ``,
    `Public record: ${record}`,
    `Download the certificate in My works: ${mine}`,
    ``,
    `Keep the exact original file. Only that file matches this fingerprint.`,
  ].join("\n");
  const html = `<div style="font-family:Georgia,serif;color:#16130f;max-width:520px">
<p style="color:#b3261e;font:600 12px/1 Arial,sans-serif;letter-spacing:.1em">SPHRAGIS</p>
<h1 style="font-size:24px;margin:8px 0 16px">${esc(name ?? "Your work")} is recorded.</h1>
<p style="font:15px/1.6 Arial,sans-serif">It is now on the blockchain, together with the time:<br><strong>${esc(when.utc)}</strong> (${esc(when.wib)})</p>
<p style="font:12px/1.5 monospace;word-break:break-all;background:#f4f0e6;padding:10px">${esc(i.hash)}</p>
<p style="font:15px/1.6 Arial,sans-serif"><a href="${esc(mine)}" style="color:#b3261e">Download the certificate in My works</a> · <a href="${esc(record)}" style="color:#b3261e">Public record</a></p>
<p style="font:13px/1.6 Arial,sans-serif;color:#5c5449">Keep the exact original file. Only that file matches this fingerprint.</p>
</div>`;
  return { subject, text, html };
}

type Env = Partial<Record<"RESEND_API_KEY" | "EMAIL_FROM" | "SITE_URL", string>>;

export async function sendRecordedEmail(
  i: Input & { to: string },
  deps: { fetch?: typeof fetch; env?: Env } = {}
): Promise<boolean> {
  const env = deps.env ?? (process.env as Env);
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return false;
  const m = recordedEmail({ ...i, origin: env.SITE_URL || "https://sphragis.ariwzz.site" });
  return sendMail({ to: i.to, ...m }, { fetch: deps.fetch, env });
}

/** Kirim satu email lewat Resend. false kalau belum diatur atau ditolak. */
export async function sendMail(
  m: { to: string; subject: string; text: string; html: string },
  deps: { fetch?: typeof fetch; env: Env }
): Promise<boolean> {
  const { env } = deps;
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return false;
  const res = await (deps.fetch ?? fetch)("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [m.to], subject: m.subject, text: m.text, html: m.html }),
  });
  return res.ok;
}
