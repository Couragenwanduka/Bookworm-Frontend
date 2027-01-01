import { NextResponse, type NextRequest } from "next/server";

// Reading, the shelf, the notebook, the reading room and settings need a
// library card. The landing page, the stacks and book pages stay open. This only
// checks that a session cookie exists; the API checks that it is valid.
export function proxy(request: NextRequest) {
  if (request.cookies.get("bw_session")?.value) return NextResponse.next();
  const url = new URL("/signin", request.url);
  url.searchParams.set(
    "next",
    request.nextUrl.pathname + request.nextUrl.search,
  );
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/room",
    "/shelf",
    "/notebook",
    "/settings",
    "/books/:id/read/:path*",
  ],
};
