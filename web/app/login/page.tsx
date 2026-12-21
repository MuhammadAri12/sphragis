import Link from "next/link";
import type { Metadata } from "next";
import { supabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./LoginForm";
import { NotConfigured } from "@/components/NotConfigured";
import { SphragisMark } from "@/components/SphragisMark";

export const metadata: Metadata = { title: "Sign in — Sphragis" };

const flow = [
  { title: "Enter your email", body: "No password to create or remember." },
  { title: "Open the link we send", body: "On this device. Each link works only once." },
  { title: "Start recording", body: "You land on the page you came from, signed in." },
];

// Form dirender langsung di shell statis; parameter URL dibaca di browser agar kotaknya tidak kosong saat dimuat.
export default function LoginPage() {
  return (
    <div className="container">
      <header className="page-head">
        <h1>Sign in without a password.</h1>
        <p className="lead">We send a sign-in link to your email. Open the link on this device.</p>
      </header>

      <div className="split">
        <section aria-label="Sign-in form" className="login-main">
          <div className="sheet">{supabaseConfigured() ? <LoginForm /> : <NotConfigured />}</div>

          <ul className="assurances">
            <li>
              <strong>Your email stays off the chain.</strong> Records carry only a scrambled reference to your account.
            </li>
            <li>
              <strong>Your files stay on your device.</strong> Only their 64-character fingerprint is ever sent.
            </li>
          </ul>

          <p className="login-alt">
            <span>Rather not make an account?</span> <Link href="/record">Record with your own wallet</Link>
          </p>
        </section>

        <aside className="stack">
          <figure className="mail-card" aria-label="Example of the sign-in email">
            <span className="mail-example">Example email</span>
            <div className="mail-head">
              <SphragisMark size={28} className="mail-mark" />
              <div>
                <span className="mail-from">Supabase Auth</span>
                <span className="mail-subject">Your Magic Link</span>
              </div>
            </div>
            <p className="mail-body">Follow this link to login:</p>
            <span className="mail-button" aria-hidden>
              Log In
            </span>
            <figcaption className="mail-note">This is only a preview. Open the real email in your inbox and press Log In there. Check your spam folder if it hasn&apos;t arrived in a minute.</figcaption>
          </figure>

          <ol className="flow" aria-label="How signing in works">
            {flow.map((f, i) => (
              <li key={f.title}>
                <span className="flow-num" aria-hidden>
                  {i + 1}
                </span>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}
