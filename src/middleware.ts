import { NextResponse, type NextRequest } from "next/server";

/**
 * Demo auth gate. The mock sign-in sets an `rt_session` cookie; replace this
 * check with your real session validation when wiring a backend.
 */
export function middleware(req: NextRequest) {
  const signedIn = req.cookies.get("rt_session")?.value === "1";
  const { pathname } = req.nextUrl;
  const isLogin = pathname === "/login";

  if (!signedIn && !isLogin) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (signedIn && (isLogin || pathname === "/")) {
    const url = req.nextUrl.clone();
    url.pathname = "/overview";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
