export function NotConfigured() {
  return (
    <div className="result warn small">
      Login belum aktif: isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> di{" "}
      <code>web/.env.local</code>.
    </div>
  );
}
