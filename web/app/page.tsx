import Link from "next/link";
import { Limitations } from "@/components/Limitations";
import { SphragisMark } from "@/components/SphragisMark";
import { formatWaktu } from "@/lib/format";

const steps = [
  {
    title: "Pilih file",
    body: "Desain, tulisan, atau kode. Sidik digitalnya (SHA-256) dihitung di perangkatmu. File-nya sendiri tidak pernah di-upload.",
  },
  {
    title: "Dicatat ke blockchain",
    body: "Sidik digital itu ditulis ke blockchain publik bersama waktunya. Biaya jaringan kami tanggung, kamu tidak perlu wallet.",
  },
  {
    title: "Periksa kapan saja",
    body: "Kalau karyamu dijiplak, siapa pun bisa mencocokkan file aslimu dengan catatannya, bahkan kalau situs ini suatu hari tutup.",
  },
];

/** Contoh tetap (hash dari teks "abc"), hanya untuk memperlihatkan bentuk catatan. */
const SAMPLE_HASH = "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const sampleTime = formatWaktu(1766300000);

export default function Home() {
  return (
    <div className="container">
      <section className="hero">
        <div>
          <p className="eyebrow">Segel pengarang</p>
          <h1>Bukti bahwa karyamu ada lebih dulu.</h1>
          <p className="lead">
            Catat sidik digital desain, tulisan, atau kodemu ke blockchain beserta waktunya. Kalau suatu hari karyamu
            dijiplak, kamu punya bukti yang tidak bisa diubah siapa pun, termasuk kami.
          </p>
          <div className="actions">
            <Link href="/catat" className="btn btn-seal">
              Catat karya
            </Link>
            <Link href="/verifikasi" className="btn btn-ghost">
              Verifikasi file
            </Link>
          </div>
          <p className="hero-note">Gratis lewat akun email. Tanpa wallet, tanpa kripto.</p>
        </div>

        <figure className="specimen" aria-label="Contoh catatan karya">
          <div className="specimen-head">
            <div>
              <p className="sheet-title" style={{ marginBottom: 6 }}>
                Contoh catatan
              </p>
              <p className="specimen-title">Sampul buku “Senja di Braga”</p>
              <span className="chip anchored">Tercatat</span>
            </div>
            <SphragisMark size={44} className="specimen-stamp" />
          </div>
          <dl className="facts">
            <div>
              <dt>Waktu</dt>
              <dd>{sampleTime.wib}</dd>
            </div>
            <div>
              <dt>Sidik digital</dt>
              <dd className="mono">{SAMPLE_HASH}</dd>
            </div>
            <div>
              <dt>Jaringan</dt>
              <dd>Base</dd>
            </div>
          </dl>
          <figcaption className="specimen-foot">Bisa diperiksa siapa saja, langsung dari blockchain.</figcaption>
        </figure>
      </section>

      <section className="section" aria-labelledby="cara-kerja">
        <div className="section-head">
          <h2 id="cara-kerja">Tiga langkah, satu bukti.</h2>
          <p>Tidak ada yang perlu dipasang. Cukup file aslimu dan satu menit.</p>
        </div>
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={s.title}>
              <span className="step-num">0{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="honest" aria-labelledby="batasan">
        <div>
          <p className="eyebrow">Jujur soal batasannya</p>
          <h2 id="batasan">Pelengkap, bukan pengganti pendaftaran resmi.</h2>
          <p>
            Di sebagian besar negara, hak cipta lahir otomatis begitu karya diwujudkan. Sphragis memberimu bukti waktu yang
            cepat, murah, dan bisa diperiksa siapa saja, dari negara mana pun. Kalau negaramu punya kantor pendaftaran hak
            cipta, mendaftar di sana tetap memberi perlindungan terkuat.
          </p>
        </div>
        <Limitations />
      </section>
    </div>
  );
}
