// Runs before every request. It only does a quick ("optimistic") check
// of the session cookie – the real check against the database
// happens in lib/dal.ts on each page.
import { NextResponse, type NextRequest } from "next/server";
import { decrypt } from "@/lib/session";

const protectedRoutes = ["/dashboard", "/admin", "/bookings", "/profile", "/membership"];

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isProtected = protectedRoutes.some((route) => path === route || path.startsWith(`${route}/`));
  if (!isProtected) return NextResponse.next();

  const session = await decrypt(req.cookies.get("session")?.value);

  if (!session?.userId) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  if (path.startsWith("/admin") && session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico)$).*)"],
};
