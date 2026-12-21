import Link from "next/link";
import QRCode from "qrcode";
import { HashDemo } from "@/components/HashDemo";
import { Limitations } from "@/components/Limitations";
import { SphragisMark } from "@/components/SphragisMark";

const steps = [
  {
    title: "Pilih file",
    body: "Desain, tulisan, atau kode. Sidik digitalnya dihitung di perangkatmu. File-nya sendiri tidak pernah di-upload.",
  },
  {
    title: "Dicatat ke blockchain",
    body: "Sidik digital itu ditulis ke blockchain publik bersama waktunya. Biaya jaringan kami tanggung, kamu tidak perlu wallet.",
  },
  {
    title: "Periksa kapan saja",
    body: "Siapa pun bisa mencocokkan file aslimu dengan catatannya, bahkan kalau situs ini suatu hari tutup.",
  },
];

const people = [
  {
    who: "Desainer",
    file: "logo-kopi-senja-v3.ai",
    body: "Catat setiap draf sebelum dikirim ke klien. Kalau desain yang ditolak muncul di tempat lain, tanggalnya ada di tanganmu.",
  },
  {
    who: "Penulis",
    file: "naskah-bab-07.docx",
    body: "Catat naskah sebelum dikirim ke penerbit, lomba, atau pembaca awal.",
  },
  {
    who: "Ilustrator",
    file: "sketsa-sampul-final.png",
    body: "Sketsa, warna, final. Tiap tahap punya waktunya sendiri, jadi proses kerjamu ikut terekam.",
  },
  {
    who: "Programmer",
    file: "rilis-1.4.0.zip",
    body: "Catat kode sumber sebelum dibuka ke publik atau diserahkan ke klien.",
  },
];

const trail = [
  { date: "3 Mar", time: "09.12", what: "Sketsa pensil", note: "sampul-sketsa.jpg" },
  { date: "7 Mar", time: "21.40", what: "Versi warna", note: "sampul-warna.psd" },
  { date: "12 Mar", time: "16.05", what: "Final dikirim ke penerbit", note: "sampul-final.pdf" },
];

const faq = [
  {
    q: "Apakah file saya di-upload?",
    a: "Tidak. Sidik digitalnya dihitung di browsermu, dan hanya 64 karakter itu yang dikirim. File-nya tetap di perangkatmu.",
  },
  {
    q: "Bisakah orang lain melihat karyaku dari catatan ini?",
    a: "Tidak. Sidik digital tidak bisa diubah balik menjadi file. Orang hanya bisa memeriksa kecocokan kalau mereka sudah memegang file yang sama.",
  },
  {
    q: "Berapa biayanya?",
    a: "Gratis lewat akun email; biaya jaringan kami yang tanggung. Kalau kamu memakai wallet sendiri, kamu membayar biaya jaringannya sendiri.",
  },
  {
    q: "Bagaimana kalau Sphragis tutup?",
    a: "Catatannya ada di blockchain publik, bukan di server kami. Siapa pun bisa menghitung SHA-256 file aslimu dengan alat apa saja lalu mencarinya di blockchain.",
  },
  {
    q: "Apakah ini bukti yang sah di pengadilan?",
    a: "Ini bukti pendukung: kapan sebuah file sudah ada, dan bahwa isinya tidak berubah sejak itu. Seberapa besar bobotnya tergantung aturan di negaramu.",
  },
  {
    q: "Saya mengedit file sedikit. Apakah masih cocok?",
    a: "Tidak. Satu byte berubah, sidik digitalnya berubah total. Catat versi barunya juga; jejak versi justru memperkuat buktimu.",
  },
];

/** Contoh tetap (SHA-256 dari teks "abc"), hanya untuk memperlihatkan bentuk sertifikat. */
const SAMPLE_HASH = "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

export default async function Home() {
  const qr = await QRCode.toString(`/verifikasi?hash=${SAMPLE_HASH}`, {
    type: "svg",
    margin: 0,
    color: { dark: "#16130f", light: "#0000" },
  });

  return (
    <>
      <div className="container">
        <section className="hero">
          <div>
            <p className="eyebrow">Segel untuk karyamu</p>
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
          <HashDemo />
        </section>

        <section className="section" aria-labelledby="cara-kerja">
          <div className="section-head">
            <h2 id="cara-kerja">Tiga langkah, satu bukti.</h2>
            <p>Tidak ada yang perlu dipasang. Cukup file aslimu dan satu menit.</p>
          </div>
          <ol className="steps">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="step-num">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="section" aria-labelledby="untuk-siapa">
          <div className="section-head">
            <h2 id="untuk-siapa">Untuk siapa pun yang membuat sesuatu.</h2>
            <p>Apa pun bentuk filenya, yang dicatat sama: sidik digital dan waktunya.</p>
          </div>
          <ul className="people">
            {people.map((p) => (
              <li key={p.who}>
                <span className="file-tag">{p.file}</span>
                <h3>{p.who}</h3>
                <p>{p.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="section" aria-labelledby="jejak">
          <div className="section-head">
            <h2 id="jejak">Jejak versi menceritakan prosesnya.</h2>
            <p>
              Satu catatan membuktikan tanggal. Beberapa catatan berurutan menunjukkan bahwa karya itu tumbuh di
              tanganmu.
            </p>
          </div>
          <ol className="trail" aria-label="Contoh jejak versi sebuah sampul buku">
            {trail.map((t) => (
              <li key={t.what}>
                <time>
                  <strong>{t.date}</strong> {t.time}
                </time>
                <h3>{t.what}</h3>
                <span className="file-tag">{t.note}</span>
              </li>
            ))}
            <li className="trail-dispute">
              <time>
                <strong>15 Apr</strong>
              </time>
              <h3>Sampul mirip muncul di toko daring</h3>
              <p>Kamu tunjukkan tiga catatan di atas. Siapa yang lebih dulu, jelas.</p>
            </li>
          </ol>
        </section>

        <section className="section cert-section" aria-labelledby="sertifikat">
          <div className="cert-copy">
            <h2 id="sertifikat">Sertifikat yang bisa diperiksa siapa saja.</h2>
            <p>
              Setiap karya yang tercatat bisa diunduh sebagai sertifikat PDF. Kode QR-nya membuka halaman verifikasi,
              jadi penerima tidak perlu memercayai kamu ataupun kami: mereka memeriksa langsung ke blockchain.
            </p>
            <ul className="marks">
              <li>Judul, nama, dan waktu tercatat dalam WIB dan UTC</li>
              <li>Sidik digital, alamat kontrak, dan nomor transaksi</li>
              <li>Bisa dicetak atau dilampirkan ke email</li>
            </ul>
          </div>
          <figure className="cert" aria-label="Contoh sertifikat">
            <div className="cert-top">
              <span className="cert-brand">Sphragis</span>
              <SphragisMark size={52} className="cert-mark" />
            </div>
            <p className="cert-title">Sertifikat Bukti Waktu</p>
            <dl className="cert-fields">
              <div>
                <dt>Judul karya</dt>
                <dd className="cert-work">Sampul buku “Senja di Braga”</dd>
              </div>
              <div>
                <dt>Waktu tercatat</dt>
                <dd>12 Mar 2026 16.05 WIB</dd>
              </div>
              <div>
                <dt>Sidik digital</dt>
                <dd className="mono">{SAMPLE_HASH}</dd>
              </div>
            </dl>
            <div className="cert-foot">
              <span className="cert-qr" aria-hidden dangerouslySetInnerHTML={{ __html: qr }} />
              <span>Pindai untuk memeriksa catatan ini di blockchain.</span>
            </div>
            <figcaption className="cert-sample">Contoh</figcaption>
          </figure>
        </section>

        <section className="section" aria-labelledby="faq">
          <div className="faq-grid">
            <div>
              <h2 id="faq">Yang sering ditanyakan.</h2>
              <p className="muted">Belum terjawab? Coba catat satu file dulu. Semuanya terlihat dalam satu menit.</p>
            </div>
            <div className="faq">
              {faq.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="honest" aria-labelledby="batasan">
          <div>
            <h2 id="batasan">Pelengkap, bukan pengganti pendaftaran resmi.</h2>
            <p>
              Di sebagian besar negara, hak cipta lahir otomatis begitu karya diwujudkan. Sphragis memberimu bukti waktu
              yang cepat, murah, dan bisa diperiksa siapa saja, dari negara mana pun. Kalau negaramu punya kantor
              pendaftaran hak cipta, mendaftar di sana tetap memberi perlindungan terkuat.
            </p>
          </div>
          <Limitations />
        </section>
      </div>

      <section className="closing" aria-labelledby="penutup">
        <div className="container closing-inner">
          <SphragisMark size={88} className="closing-mark" />
          <div>
            <h2 id="penutup">Karya berikutnya, catat sebelum dibagikan.</h2>
            <p>Satu menit sekarang bisa menghemat perdebatan panjang nanti.</p>
          </div>
          <Link href="/catat" className="btn btn-wax">
            Catat karya
          </Link>
        </div>
      </section>
    </>
  );
}
