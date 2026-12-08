import { NextResponse } from "next/server";
import type { NextMiddleware, NextRequest } from "next/server";

// Middleware qui protège les routes commençant par /admin
// Vérifie la présence d'un cookie de session neon_auth_session
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    const cookie = request.cookies.get("neon_auth_session");

    if (!cookie) {
      const loginUrl = new URL("/connexion", request.url);
      loginUrl.searchParams.set("redirectTo", request.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Cookie présent -> session valide -> autoriser l'accès
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};