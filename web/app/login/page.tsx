import Link from "next/link";
import type { Metadata } from "next";
import { supabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./LoginForm";
import { NotConfigured } from "@/components/NotConfigured";
import { SphragisMark } from "@/components/SphragisMark";
import { Labeled, T } from "@/lib/i18n";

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
        <h1><T>{"Sign in without a password."}</T></h1>
        <p className="lead"><T>{"We send a sign-in link to your email. Open the link on this device."}</T></p>
      </header>

      <div className="split">
        <Labeled as="section" label="Sign-in form" className="login-main">
          <div className="sheet">{supabaseConfigured() ? <LoginForm /> : <NotConfigured />}</div>

          <ul className="assurances">
            <li>
              <strong><T>{"Your email stays off the chain."}</T></strong>{" "}<T>{"Records carry only a scrambled reference to your account."}</T>
            </li>
            <li>
              <strong><T>{"Your files stay on your device."}</T></strong>{" "}<T>{"Only their 64-character fingerprint is ever sent."}</T>
            </li>
          </ul>

          <p className="login-alt">
            <span><T>{"Rather not make an account?"}</T></span> <Link href="/record"><T>{"Record with your own wallet"}</T></Link>
          </p>
        </Labeled>

        <aside className="stack">
          <Labeled as="figure" className="mail-card" label="Example of the sign-in email">
            <span className="mail-example"><T>{"Example email"}</T></span>
            <div className="mail-head">
              <SphragisMark size={28} className="mail-mark" />
              <div>
                <span className="mail-from">Supabase Auth</span>
                <span className="mail-subject">Your sign-in link</span>
              </div>
            </div>
            <p className="mail-body">Follow the link below to sign in. This link expires shortly and can only be used once.</p>
            <span className="mail-button" aria-hidden>
              Sign in
            </span>
            <figcaption className="mail-note"><T>{"This is only a preview. Open the real email in your inbox and press Sign in there. The first time, its subject is “Confirm your email address” and the link says Confirm email address. Check your spam folder if it hasn't arrived in a minute."}</T></figcaption>
          </Labeled>

          <Labeled as="ol" className="flow" label="How signing in works">
            {flow.map((f, i) => (
              <li key={f.title}>
                <span className="flow-num" aria-hidden>
                  {i + 1}
                </span>
                <h3><T>{f.title}</T></h3>
                <p><T>{f.body}</T></p>
              </li>
            ))}
          </Labeled>
        </aside>
      </div>
    </div>
  );
}
