import Link from "next/link";
import { Limitations } from "@/components/Limitations";

const steps = [
  {
    n: "1",
    title: "Catat",
    body: "Seret file desain, tulisan, atau kode. Sidik digitalnya (SHA-256) dihitung di perangkatmu. File-nya sendiri tidak pernah di-upload.",
  },
  {
    n: "2",
    title: "Tercatat di blockchain",
    body: "Sidik digital itu ditulis ke blockchain publik bersama waktunya. Biaya jaringan kami tanggung, dan kamu tidak perlu wallet.",
  },
  {
    n: "3",
    title: "Verifikasi kapan saja",
    body: "Kalau karyamu dijiplak, siapa pun bisa mencocokkan file aslimu dengan catatan di blockchain, bahkan kalau situs ini suatu hari tutup.",
  },
];

export default function Home() {
  return (
    <div className="container">
      <section style={{ padding: "24px 0 56px", maxWidth: 760 }}>
        <p className="small" style={{ color: "var(--seal)", fontWeight: 600, letterSpacing: "0.06em", marginBottom: 12 }}>
          SPHRAGIS · SEGEL PENGARANG
        </p>
        <h1>Bukti bahwa karyamu ada lebih dulu.</h1>
        <p className="muted" style={{ fontSize: "1.15rem", maxWidth: 620 }}>
          Catat sidik digital desain, tulisan, atau kodemu ke blockchain beserta waktunya. Kalau suatu hari karyamu dijiplak,
          kamu punya bukti yang tidak bisa diubah siapa pun, termasuk kami.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
          <Link href="/catat" className="btn btn-seal">
            Catat karya
          </Link>
          <Link href="/verifikasi" className="btn btn-ghost">
            Verifikasi file
          </Link>
        </div>
      </section>

      <section style={{ borderTop: "1px solid var(--line)", paddingTop: 40 }}>
        <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 32 }}>
          {steps.map((s) => (
            <li key={s.n}>
              <span className="mono" style={{ color: "var(--seal)" }}>
                0{s.n}
              </span>
              <h3 style={{ marginTop: 8 }}>{s.title}</h3>
              <p className="muted small">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid-2" style={{ marginTop: 56 }}>
        <div>
          <h2>Jujur soal batasannya</h2>
          <p className="muted">
            Sphragis adalah <strong>pelengkap</strong>, bukan pengganti, pencatatan ciptaan di DJKI. Hak cipta di
            Indonesia lahir otomatis saat karya diwujudkan (UU No. 28 Tahun 2014). Yang kami berikan adalah bukti waktu yang
            cepat, murah, dan bisa diperiksa siapa saja.
          </p>
        </div>
        <Limitations />
      </section>
    </div>
  );
}
