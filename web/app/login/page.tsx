import type { Metadata } from "next";
import { supabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./LoginForm";
import { NotConfigured } from "@/components/NotConfigured";

export const metadata: Metadata = { title: "Sign in — Sphragis" };

// Form dirender langsung di shell statis; parameter URL dibaca di browser agar kotaknya tidak kosong saat dimuat.
export default function LoginPage() {
  return (
    <div className="container">
      <div className="narrow" style={{ marginInline: "auto" }}>
        <h1 style={{ fontSize: "clamp(2rem, 1.4rem + 2.6vw, 3rem)" }}>Sign in without a password.</h1>
        <p className="lead" style={{ marginBottom: 32 }}>
          We send a sign-in link to your email. Open the link on this device.
        </p>
        <div className="sheet">
          {supabaseConfigured() ? (
            <LoginForm />
          ) : (
            <NotConfigured />
          )}
        </div>
      </div>
    </div>
  );
}
