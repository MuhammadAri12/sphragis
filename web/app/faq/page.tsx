import Link from "next/link";
import type { Metadata } from "next";
import { ACCOUNT_QUOTA } from "@/lib/works";
import { T } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Questions and answers — Sphragis",
  description: "How Sphragis records proof of time for your work, what it proves, and what it does not.",
};

const GROUPS: { title: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    title: "The basics",
    items: [
      {
        q: "What does Sphragis do?",
        a: "It records the fingerprint of a file on a public blockchain, together with the time. Later, anyone can check that the exact same file already existed at that moment.",
      },
      {
        q: "What is a fingerprint?",
        a: "A SHA-256 hash: 64 characters calculated from every byte of your file. The same file always gives the same fingerprint, and even a tiny change gives a completely different one. You cannot rebuild the file from it.",
      },
      {
        q: "Is my file uploaded?",
        a: "No. The fingerprint is calculated in your browser, on your device. Only those 64 characters are sent. Titles, descriptions and tags stay private in your list and never go on the blockchain.",
      },
      {
        q: "How much does it cost?",
        a: (
          <T vars={{ n: ACCOUNT_QUOTA }}>
            {"It is free with an email account, up to {n} works. You do not need a wallet or any crypto: Sphragis pays the network fee. If you have your own wallet, you can also record with it and pay the fee yourself."}
          </T>
        ),
      },
    ],
  },
  {
    title: "Keeping your proof valid",
    items: [
      {
        q: "Why must I keep the original file?",
        a: "The record only matches the exact file you recorded. If you export it again, compress it, resize it or change one pixel, the fingerprint changes. Keep the original file somewhere safe, next to its certificate.",
      },
      {
        q: "I edited my work. What now?",
        a: "The edit is a new file with a new fingerprint. Record the final version too. The earlier record still proves the earlier version existed.",
      },
      {
        q: "Can I delete a record?",
        a: "Works that are still queued can be deleted, and you get the quota back. Once a work is on the blockchain it stays there forever; deleting it in My works only hides it from your list.",
      },
    ],
  },
  {
    title: "What it proves",
    items: [
      {
        q: "Does this prove I am the creator?",
        a: "Not by itself. It proves that this exact file existed at the recorded time. Together with your drafts, source files and history, it is strong supporting evidence that your work came first.",
      },
      {
        q: "Does this replace copyright registration?",
        a: "No. In Indonesia, copyright exists automatically when a work is made, and you can also register it with DJKI (Directorate General of Intellectual Property). A Sphragis record is supporting evidence of time, not an official registration or legal advice.",
      },
      {
        q: "Someone recorded my file before me. What happens?",
        a: "The first record of a fingerprint is the one on the blockchain. If someone copied your file, your drafts and earlier versions are what show you made it first; record early to avoid this.",
      },
    ],
  },
  {
    title: "Checking and sharing",
    items: [
      {
        q: "How does someone check my work?",
        a: (
          <>
            <T>{"They open the"}</T> <Link href="/verify"><T>{"Verify page"}</T></Link>{" "}
            <T>{"and choose the file, or scan the QR code on your certificate. The page reads the record straight from the blockchain, with no account needed."}</T>
          </>
        ),
      },
      {
        q: "Can I show it on my portfolio?",
        a: "Yes. In My works, open “Public link & badge” on a recorded work. You get a public page and a small badge you can paste into a website, blog or README. The public page shows only the fingerprint and the time, not your title or email.",
      },
      {
        q: "Which blockchain is used?",
        a: "Ethereum Sepolia, a public test network of Ethereum. Records are public and can be checked by anyone, but test networks are meant for testing and are not guaranteed to last forever. Keep your certificate and original file.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="container">
      <header className="page-head">
        <h1><T>{"Questions and answers"}</T></h1>
        <p className="lead"><T>{"What Sphragis records, what it proves, and how to keep your proof valid."}</T></p>
      </header>
      <div className="faq stack">
        {GROUPS.map((g) => (
          <section key={g.title} aria-labelledby={`faq-${g.title}`}>
            <h2 id={`faq-${g.title}`} className="faq-group"><T>{g.title}</T></h2>
            {g.items.map((it) => (
              <details key={it.q} className="faq-item">
                <summary><T>{it.q}</T></summary>
                <div className="faq-a">{typeof it.a === "string" ? <T>{it.a}</T> : it.a}</div>
              </details>
            ))}
          </section>
        ))}
      </div>
      <p style={{ marginTop: 32 }}>
        <Link href="/record" className="btn btn-seal"><T>{"Record a work"}</T></Link>
      </p>
    </div>
  );
}
