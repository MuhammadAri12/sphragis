"""Membangun master logo Sphragis: simbol, wordmark (Fraunces 700 → path), lockup.
Jalankan: python brand/src/build_logo.py  (dari root repo)"""
import math, os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "logo")
os.makedirs(OUT, exist_ok=True)
INK, SEAL, PAPER = "#16130f", "#b3261e", "#f6f3ec"
f2 = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")

# ---------- simbol: cincin stempel tebal + permata wajik (geometri 256, pusat 128) ----------
def symbol_paths(R=100, r=56, d=46, G=12):
    c = 128; mid = (R + r) / 2; gx = c + mid
    D = d + G * math.sqrt(2)
    k = gx + c - D - 2 * c
    def pt(rad):
        u = (k + math.sqrt(2 * rad * rad - k * k)) / 2
        return u, k - u
    uo, vo = pt(R); ui, vi = pt(r)
    P = lambda u, v: f"{f2(c + u)} {f2(c + v)}"
    ring = (f"M{P(uo, vo)}A{R} {R} 0 1 0 {P(uo, -vo)}"
            f"L{P(ui, -vi)}A{r} {r} 0 1 1 {P(ui, vi)}Z")
    gem = f"M{f2(gx)} {c - d}L{f2(gx + d)} {c}L{f2(gx)} {c + d}L{f2(gx - d)} {c}Z"
    bbox = (c - R, c - R, gx + d, c + R)  # x0,y0,x1,y1
    return ring, gem, bbox

RING, GEM, SB = symbol_paths()
# versi kecil (≤24 px): celah lebih lebar, lubang lebih besar agar tidak menutup
RING_S, GEM_S, SB_S = symbol_paths(R=100, r=60, d=44, G=18)

# ---------- wordmark ----------
font = TTFont(os.path.join(HERE, "fraunces-latin.woff2"))
font = instancer.instantiateVariableFont(font, {"wght": 700})
gs = font.getGlyphSet(); cmap = font.getBestCmap(); hmtx = font["hmtx"]
UPM = font["head"].unitsPerEm
def word_path(text, size, tracking=0.0):
    """Path SVG teks, baseline y=0, mulai x=0. Kembalikan (d, lebar, capTop, descBottom)."""
    s = size / UPM; x = 0; parts = []; bp = BoundsPen(gs)
    for i, ch in enumerate(text):
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
        parts.append(pen.getCommands())
        gs[g].draw(TransformPen(bp, (s, 0, 0, -s, x, 0)))
        x += hmtx[g][0] * s + (tracking * size if i < len(text) - 1 else 0)
    x0, y0, x1, y1 = bp.bounds
    return "".join(parts), x1, y0, y1
cap_h = font["OS/2"].sCapHeight

def svg(viewbox, body, title="Sphragis"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewbox}">'
            f'<title>{title}</title>{body}</svg>\n')

def sym_body(color, small=False, tx=0, ty=0, scale=1):
    ring, gem = (RING_S, GEM_S) if small else (RING, GEM)
    t = f' transform="translate({f2(tx)} {f2(ty)}) scale({f2(scale)})"' if (tx or ty or scale != 1) else ""
    return f'<g fill="{color}"{t}><path d="{ring}"/><path d="{gem}"/></g>'

def write(name, content):
    open(os.path.join(OUT, name), "w", encoding="utf-8").write(content)

# simbol: kanvas persegi, margin 1/8
x0, y0, x1, y1 = SB; w = x1 - x0; h = y1 - y0
side = max(w, h) * 1.2; cx = (x0 + x1) / 2; cy = (y0 + y1) / 2
vb = f"{f2(cx - side/2)} {f2(cy - side/2)} {f2(side)} {f2(side)}"
for suffix, col in (("", INK), ("-seal", SEAL), ("-white", "#fff")):
    write(f"sphragis-symbol{suffix}.svg", svg(vb, sym_body(col)))
x0s, y0s, x1s, y1s = SB_S; cxs = (x0s + x1s) / 2
write("sphragis-symbol-small.svg", svg(f"{f2(cxs - side/2)} {f2(cy - side/2)} {f2(side)} {f2(side)}", sym_body(SEAL, small=True)))

# wordmark: tinggi huruf kapital = 0.62 × tinggi simbol
sym_h = h
size = sym_h * 0.62 * UPM / cap_h
wd, ww, wtop, wbot = word_path("Sphragis", size, tracking=-0.01)
write("sphragis-wordmark.svg", svg(f"{f2(-4)} {f2(wtop - 4)} {f2(ww + 8)} {f2(wbot - wtop + 8)}",
                                   f'<path fill="{INK}" d="{wd}"/>'))

# lockup horizontal: simbol | jarak = 0.42h | wordmark, baseline sejajar dasar simbol secara optis
gap = sym_h * 0.26
base_y = y1 - sym_h * 0.19  # baseline sedikit di atas dasar cincin, cap center ≈ pusat cincin
cap_top = base_y - cap_h * size / UPM
shift = (cy - (cap_top + base_y) / 2)
base_y += shift
wx = x1 + gap - 0  # wordmark mulai setelah simbol
def horiz(sym_col, word_col):
    body = sym_body(sym_col) + f'<path fill="{word_col}" transform="translate({f2(wx)} {f2(base_y)})" d="{wd}"/>'
    m = sym_h * 0.2
    top = min(y0, base_y + wtop); bot = max(y1, base_y + wbot)
    return svg(f"{f2(x0 - m)} {f2(top - m)} {f2(wx + ww - x0 + 2*m)} {f2(bot - top + 2*m)}", body)
write("sphragis-horizontal.svg", horiz(SEAL, INK))
write("sphragis-horizontal-black.svg", horiz(INK, INK))
write("sphragis-horizontal-white.svg", horiz("#fff", "#fff"))

# lockup bertumpuk: simbol di atas, wordmark di bawah, terpusat
def stacked(sym_col, word_col):
    ks = 0.72                       # nama dikecilkan agar simbol tetap jadi pusat perhatian
    wy = y1 + sym_h * 0.24 - wtop * ks
    wxs = cx - ww * ks / 2
    body = sym_body(sym_col) + f'<path fill="{word_col}" transform="translate({f2(wxs)} {f2(wy)}) scale({ks})" d="{wd}"/>'
    m = sym_h * 0.2
    left = min(x0, wxs); right = max(x1, wxs + ww * ks); bot = wy + wbot * ks
    return svg(f"{f2(left - m)} {f2(y0 - m)} {f2(right - left + 2*m)} {f2(bot - y0 + 2*m)}", body)
write("sphragis-stacked.svg", stacked(SEAL, INK))
write("sphragis-stacked-white.svg", stacked("#fff", "#fff"))
print("ditulis ke", os.path.normpath(OUT))
