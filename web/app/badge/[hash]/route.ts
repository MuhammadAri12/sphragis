import { badgeSvg } from "@/lib/badge";
import { lookupHash } from "@/lib/chain";
import { normalizeHash } from "@/lib/hash";

/** GET /badge/<hash> → badge SVG untuk dipasang di portofolio. Dibaca langsung dari kontrak. */
export async function GET(_req: Request, ctx: RouteContext<"/badge/[hash]">) {
  const { hash } = await ctx.params;
  let svg: string;
  try {
    const rec = await lookupHash(normalizeHash(hash.replace(/\.svg$/i, "")));
    svg = rec ? badgeSvg({ recorded: true, timestamp: rec.timestamp }) : badgeSvg({ recorded: false });
  } catch {
    svg = badgeSvg({ recorded: false });
  }
  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=300, s-maxage=3600",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
