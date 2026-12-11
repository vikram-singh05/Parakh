import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * This is a coarse redirect, not the authorisation boundary. It only checks
 * whether a session cookie is present; the layout, DAL and Server Actions
 * re-check the session and the role against the database on every request.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const signIn = new URL("/sign-in", request.url);
    const { pathname, search } = request.nextUrl;
    signIn.searchParams.set("next", `${pathname}${search}`);

    return NextResponse.redirect(signIn);
  }

  return NextResponse.next();
}

export const config = {
  // Inspections are intentionally absent: a guest can open /inspect and a
  // shared report. Each page and action checks the owner or share token again.
  matcher: ["/account/:path*", "/console/:path*"],
};
