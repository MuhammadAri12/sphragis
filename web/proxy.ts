import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Menyegarkan sesi Supabase dan melindungi /dashboard. */
export async function proxy(request: NextRequest) {
  // Supabase jatuh ke Site URL (beranda) bila redirect tidak cocok; teruskan kodenya ke callback.
  const code = request.nextUrl.searchParams.get("code");
  if (code && request.nextUrl.pathname === "/") {
    const callback = new URL("/auth/callback", request.url);
    callback.searchParams.set("code", code);
    callback.searchParams.set("next", "/dashboard");
    return NextResponse.redirect(callback);
  }

  let response = NextResponse.next({ request });
  if (!URL_ || !KEY) return response;

  const supabase = createServerClient(URL_, KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  if (!data.user && request.nextUrl.pathname.startsWith("/dashboard")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", "/dashboard");
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/record/:path*", "/login"],
};
