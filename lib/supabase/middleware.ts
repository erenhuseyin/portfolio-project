import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const SUPABASE_TIMEOUT_MS = 5000;

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // Every Supabase call made here (JWKS fetch, token refresh, getUser fallback) runs
      // inside the proxy. Without a cap, one slow/hanging Supabase response keeps the proxy
      // waiting until Vercel kills it with 504 MIDDLEWARE_INVOCATION_TIMEOUT. Abort early
      // instead: getClaims then returns an error and we fall through to the login redirect.
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            signal: init?.signal
              ? AbortSignal.any([init.signal, AbortSignal.timeout(SUPABASE_TIMEOUT_MS)])
              : AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
          }),
      },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getClaims() refreshes an expired session (via getSession) and then verifies the JWT.
  // With asymmetric JWT signing keys it verifies locally against the cached JWKS, so no
  // Auth server round-trip per request; with a legacy HS256 secret it falls back to getUser().
  let user: { sub: string } | null = null;
  try {
    // getClaims reports network failures (incl. our timeout aborts) as `error`, not throws.
    // A visitor with no session gets error === null, so this only logs real failures.
    const { data, error } = await supabase.auth.getClaims();
    if (error) console.error("[proxy] Supabase auth check failed:", error.name, error.message);
    user = data?.claims?.sub ? data.claims : null;
  } catch (err) {
    // Aborted/failed network call: treat as signed out rather than hanging the request.
    console.error("[proxy] Supabase auth check failed:", err);
    user = null;
  }

  const { pathname } = request.nextUrl;
  const isLoginRoute = pathname === "/motun/login";

  if (!isLoginRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/motun/login";
    return NextResponse.redirect(url);
  }

  if (isLoginRoute && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/motun";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
