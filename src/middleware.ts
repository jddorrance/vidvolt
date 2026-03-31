import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { nextUrl, auth: session } = req;
  const isLoggedIn = !!session;
  const isAdmin = session?.user?.role === "admin";

  const isAuthPage = nextUrl.pathname.startsWith("/login") || nextUrl.pathname.startsWith("/reset-password");
  const isAdminPage = nextUrl.pathname.startsWith("/admin");
  const isApiAuth = nextUrl.pathname.startsWith("/api/auth");

  // Allow auth API routes through
  if (isApiAuth) return NextResponse.next();

  // Redirect logged-in users away from auth pages
  if (isLoggedIn && isAuthPage) {
    const redirect = isAdmin ? "/admin/dashboard" : "/dashboard";
    return NextResponse.redirect(new URL(redirect, nextUrl));
  }

  // Protect all non-auth pages
  if (!isLoggedIn && !isAuthPage) {
    const loginUrl = new URL("/login", nextUrl);
    loginUrl.searchParams.set("callbackUrl", nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Protect admin pages — clients cannot access /admin/*
  if (isLoggedIn && isAdminPage && !isAdmin) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
