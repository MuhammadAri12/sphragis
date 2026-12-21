export function NotConfigured() {
  return (
    <div className="result warn">
      <h3>Sign-in is not set up yet</h3>
      <p>
        Fill in <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in{" "}
        <code>web/.env.local</code>.
      </p>
    </div>
  );
}
