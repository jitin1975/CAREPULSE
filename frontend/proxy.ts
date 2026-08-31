import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const res = await fetch(`${process.env.BACKEND_URL}/api/auth/me`, {
    headers: { cookie: request.headers.get("cookie") ?? "" },
  });

  if (!res.ok) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
