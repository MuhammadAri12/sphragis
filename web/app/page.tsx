import Link from "next/link";
import QRCode from "qrcode";
import { HashDemo } from "@/components/HashDemo";
import { Limitations } from "@/components/Limitations";
import { SphragisMark } from "@/components/SphragisMark";
import { Labeled, T } from "@/lib/i18n";

const steps = [
  {
    title: "Choose a file",
    body: "A design, a manuscript, or code. Its fingerprint is calculated on your device. The file itself is never uploaded.",
  },
  {
    title: "Recorded on a blockchain",
    body: "The fingerprint is written to a public blockchain together with the time. We cover the network fee, so you don't need a wallet.",
  },
  {
    title: "Check it any time",
    body: "Anyone can match your original file against its record, even if this site shuts down one day.",
  },
];

const people = [
  {
    who: "Designers",
    file: "harbour-coffee-logo-v3.ai",
    body: "Record every draft before sending it to a client. If a rejected design turns up somewhere else, you hold the date.",
  },
  {
    who: "Writers",
    file: "manuscript-chapter-07.docx",
    body: "Record a manuscript before sending it to a publisher, a contest, or early readers.",
  },
  {
    who: "Illustrators",
    file: "cover-sketch-final.png",
    body: "Sketch, colour, final. Each stage gets its own timestamp, so your process is on record too.",
  },
  {
    who: "Developers",
    file: "release-1.4.0.zip",
    body: "Record your source code before making it public or handing it over to a client.",
  },
];

const trail = [
  { date: "3 Mar", time: "02:12", what: "Pencil sketch", note: "cover-sketch.jpg" },
  { date: "7 Mar", time: "14:40", what: "Colour version", note: "cover-colour.psd" },
  { date: "12 Mar", time: "09:05", what: "Final sent to the publisher", note: "cover-final.pdf" },
];

const faq = [
  {
    q: "Is my file uploaded?",
    a: "No. The fingerprint is calculated in your browser, and only those 64 characters are sent. The file stays on your device.",
  },
  {
    q: "Can other people see my work from the record?",
    a: "No. A fingerprint cannot be turned back into a file. People can only check for a match if they already hold the same file.",
  },
  {
    q: "How much does it cost?",
    a: "It is free with an email account, for up to 2 works per account; we pay the network fee. If you use your own wallet, there is no limit and you pay the network fee yourself.",
  },
  {
    q: "What happens if Sphragis shuts down?",
    a: "The records live on a public blockchain, not on our servers. Anyone can compute the SHA-256 of your original file with any tool and look it up on the blockchain.",
  },
  {
    q: "Will this hold up in court?",
    a: "It is supporting evidence: when a file existed, and that its contents have not changed since. How much weight it carries depends on the rules where you live.",
  },
  {
    q: "I edited my file slightly. Does it still match?",
    a: "No. Change one byte and the fingerprint changes completely. Record the new version too; a trail of versions makes your proof stronger.",
  },
];

/** Contoh tetap (SHA-256 dari teks "abc"), hanya untuk memperlihatkan bentuk sertifikat. */
const SAMPLE_HASH = "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

export default async function Home() {
  const qr = await QRCode.toString(`/verify?hash=${SAMPLE_HASH}`, {
    type: "svg",
    margin: 0,
    color: { dark: "#16130f", light: "#0000" },
  });

  return (
    <>
      <div className="container">
        <section className="hero">
          <div>
            <p className="eyebrow"><T>{"A seal for your work"}</T></p>
            <h1><T>{"Proof that your work came first."}</T></h1>
            <p className="lead"><T>{"Record the fingerprint of your designs, writing, or code on a blockchain, together with the time. If your work is ever copied, you have proof that nobody can alter, not even us."}</T></p>
            <div className="actions">
              <Link href="/record" className="btn btn-seal"><T>{"Record a work"}</T></Link>
              <Link href="/verify" className="btn btn-ghost"><T>{"Verify a file"}</T></Link>
            </div>
            <p className="hero-note"><T>{"Free with an email account, up to 2 works. No wallet, no crypto."}</T></p>
          </div>
          <HashDemo />
        </section>

        <section className="section" aria-labelledby="how-it-works">
          <div className="section-head">
            <h2 id="how-it-works"><T>{"Three steps, one proof."}</T></h2>
            <p><T>{"Nothing to install. All you need is your original file and a minute."}</T></p>
          </div>
          <ol className="steps">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="step-num">{i + 1}</span>
                <h3><T>{s.title}</T></h3>
                <p><T>{s.body}</T></p>
              </li>
            ))}
          </ol>
        </section>

        <section className="section" aria-labelledby="who">
          <div className="section-head">
            <h2 id="who"><T>{"For anyone who makes things."}</T></h2>
            <p><T>{"Whatever the file, what gets recorded is the same: its fingerprint and the time."}</T></p>
          </div>
          <ul className="people">
            {people.map((p) => (
              <li key={p.who}>
                <span className="file-tag">{p.file}</span>
                <h3><T>{p.who}</T></h3>
                <p><T>{p.body}</T></p>
              </li>
            ))}
          </ul>
        </section>

        <section className="section" aria-labelledby="trail">
          <div className="section-head">
            <h2 id="trail"><T>{"A trail of versions tells the story."}</T></h2>
            <p><T>{"One record proves a date. Several records in a row show that the work grew in your hands."}</T></p>
          </div>
          <Labeled as="ol" className="trail" label="Example version trail for a book cover">
            {trail.map((t) => (
              <li key={t.what}>
                <time>
                  <strong><T>{t.date}</T></strong> {t.time} UTC
                </time>
                <h3><T>{t.what}</T></h3>
                <span className="file-tag">{t.note}</span>
              </li>
            ))}
            <li className="trail-dispute">
              <time>
                <strong><T>{"15 Apr"}</T></strong>
              </time>
              <h3><T>{"A similar cover shows up in an online shop"}</T></h3>
              <p><T>{"You show the three records above. Who came first is clear."}</T></p>
            </li>
          </Labeled>
        </section>

        <section className="section cert-section" aria-labelledby="certificate">
          <div className="cert-copy">
            <h2 id="certificate"><T>{"A certificate anyone can check."}</T></h2>
            <p><T>{"Every recorded work can be downloaded as a PDF certificate. Its QR code opens the verification page, so the recipient doesn't have to trust you or us: they check the blockchain directly."}</T></p>
            <ul className="marks">
              <li><T>{"Title, name, and recording time in UTC"}</T></li>
              <li><T>{"Fingerprint, contract address, and transaction number"}</T></li>
              <li><T>{"Ready to print or attach to an email"}</T></li>
            </ul>
          </div>
          <Labeled as="figure" className="cert" label="Sample certificate">
            <div className="cert-top">
              <span className="cert-brand">Sphragis</span>
              <SphragisMark size={52} className="cert-mark" />
            </div>
            <p className="cert-title"><T>{"Proof of Time Certificate"}</T></p>
            <dl className="cert-fields">
              <div>
                <dt><T>{"Title"}</T></dt>
                <dd className="cert-work"><T>{"Book cover “Harbour at Dusk”"}</T></dd>
              </div>
              <div>
                <dt><T>{"Recorded at"}</T></dt>
                <dd>12 Mar 2026, 09:05 UTC</dd>
              </div>
              <div>
                <dt><T>{"Fingerprint"}</T></dt>
                <dd className="mono">{SAMPLE_HASH}</dd>
              </div>
            </dl>
            <div className="cert-foot">
              <span className="cert-qr" aria-hidden dangerouslySetInnerHTML={{ __html: qr }} />
              <span><T>{"Scan to check this record on the blockchain."}</T></span>
            </div>
            <figcaption className="cert-sample"><T>{"Sample"}</T></figcaption>
          </Labeled>
        </section>

        <section className="section" aria-labelledby="faq">
          <div className="faq-grid">
            <div>
              <h2 id="faq"><T>{"Common questions."}</T></h2>
              <p className="muted"><T>{"Still unsure? Record one file. You will see how it all works in a minute."}</T></p>
            </div>
            <div className="faq">
              {faq.map((f) => (
                <details key={f.q}>
                  <summary><T>{f.q}</T></summary>
                  <p><T>{f.a}</T></p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="honest" aria-labelledby="limits">
          <div>
            <h2 id="limits"><T>{"A complement to official registration, not a replacement."}</T></h2>
            <p><T>{"In most countries, copyright exists automatically as soon as a work is created. Sphragis gives you proof of time that is fast, cheap, and checkable by anyone, from anywhere. If your country has a copyright registration office, registering there still gives you the strongest protection."}</T></p>
          </div>
          <Limitations />
        </section>
      </div>

      <section className="closing" aria-labelledby="closing">
        <div className="container closing-inner">
          <SphragisMark size={88} className="closing-mark" />
          <div>
            <h2 id="closing"><T>{"Your next piece: record it before you share it."}</T></h2>
            <p><T>{"One minute now can save a long argument later."}</T></p>
          </div>
          <Link href="/record" className="btn btn-wax"><T>{"Record a work"}</T></Link>
        </div>
      </section>
    </>
  );
}
