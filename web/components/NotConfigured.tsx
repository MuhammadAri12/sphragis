export function NotConfigured() {
  return (
    <div className="result warn">
      <h3>Login belum aktif</h3>
      <p>
        Isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> di{" "}
        <code>web/.env.local</code>.
      </p>
    </div>
  );
}
