import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

/** Só um atalho: sem cookie, nem adianta abrir a conta. Quem autoriza de fato é a página. */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request, { cookiePrefix: "forneria" })) return NextResponse.next();
  const login = new URL("/entrar", request.url);
  login.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/conta/:path*", "/admin/:path*"] };
