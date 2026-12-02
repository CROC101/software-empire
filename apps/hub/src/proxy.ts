import { createServerSupabase, expireHostOnlyAuthCookies } from "@empire/core/supabase";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { readGate } from "@empire/core/launch";
import { openBeforeLaunch } from "@/lib/launch";
import { ADMIN_SEEN_COOKIE, adminIdle, lastSignIn } from "@/lib/admin-idle";
import { contentSecurityPolicy } from "@/lib/csp";

// signed-in only; /admin also checks cms.is_admin() itself, page and every action
const PROTECTED_PREFIXES = ["/dashboard", "/admin", "/profile"];
// rendered per request, so they can carry a script nonce; static pages keep next.config's header
const NONCE_PREFIXES = [...PROTECTED_PREFIXES, "/login", "/mfa"];

/** Refreshes the Supabase session on every request and gates protected pages. */
export async function proxy(request: NextRequest) {
  const csp = scriptPolicy(request);
  const response = dropStaleTwins(request, await gate(request));
  if (csp) response.headers.set("Content-Security-Policy", csp);
  return response;
}

/** A fresh nonce on the request header, where Next picks it up for its inline scripts. */
function scriptPolicy(request: NextRequest) {
  if (!NONCE_PREFIXES.some((prefix) => request.nextUrl.pathname.startsWith(prefix))) return;
  const policy = contentSecurityPolicy(env.url, btoa(crypto.randomUUID()));
  request.headers.set("Content-Security-Policy", policy);
  return policy;
}

async function gate(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerSupabase(env, {
    getAll: () => request.cookies.getAll(),
    setAll(cookiesToSet, headers) {
      for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of cookiesToSet) {
        response.cookies.set(name, value, options);
      }
      // stops CDNs from caching a response that carries someone's session
      for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
    },
  });

  // verifies the JWT and refreshes it when close to expiry — must run before any return
  const { data } = await supabase.auth.getClaims();

  const { pathname } = request.nextUrl;

  // the admins' switches (hub /admin/system): countdown, maintenance, or the TOTP step
  if (!openBeforeLaunch(pathname)) {
    const { verdict } = await readGate(supabase, "hub");
    if (verdict === "soon")
      return carry(response, NextResponse.rewrite(new URL("/soon", request.url), { request }));
    if (verdict === "closed")
      return carry(
        response,
        NextResponse.rewrite(new URL("/closed?app=hub", request.url), { request }),
      );
    if (verdict === "mfa") return carry(response, NextResponse.redirect(mfaUrl(request)));
  }

  if (pathname.startsWith("/admin") && data) {
    // an admin session 30 minutes without an /admin request: sign this device out, back through password + TOTP
    const now = Date.now();
    const seen = request.cookies.get(ADMIN_SEEN_COOKIE)?.value;
    if (data.claims.aal === "aal2" && adminIdle(seen, now, lastSignIn(data.claims.amr))) {
      await supabase.auth.signOut({ scope: "local" });
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname);
      const out = carry(response, NextResponse.redirect(login));
      out.cookies.delete({ name: ADMIN_SEEN_COOKIE, path: "/admin" });
      return out;
    }
    response.cookies.set(ADMIN_SEEN_COOKIE, String(now), {
      path: "/admin",
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      maxAge: 86_400,
    });
    // an admin's password alone is not enough for /admin: the session must have passed the TOTP code.
    // admin_role, not is_admin: is_admin() is false until the session is aal2
    if (data.claims.aal !== "aal2") {
      const role = (await supabase.schema("cms").rpc("admin_role")).data;
      if (role) return carry(response, NextResponse.redirect(mfaUrl(request)));
    }
  }

  if (!data && PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return carry(response, NextResponse.redirect(login));
  }

  return response;
}

function mfaUrl(request: NextRequest) {
  const mfa = new URL("/mfa", request.url);
  mfa.searchParams.set("next", request.nextUrl.pathname);
  return mfa;
}

/** Expires host-only auth cookies left from before COOKIE_DOMAIN; they shadowed real logins. */
function dropStaleTwins(request: NextRequest, response: NextResponse) {
  const names = request.cookies.getAll().map((cookie) => cookie.name);
  for (const line of expireHostOnlyAuthCookies(names, env))
    response.headers.append("set-cookie", line);
  return response;
}

/** Keeps cookies Supabase just cleared or refreshed, and their no-cache headers. */
function carry(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) to.cookies.set(cookie);
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) to.headers.set(header, value);
  }
  return to;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|fonts/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2)$).*)",
  ],
};
