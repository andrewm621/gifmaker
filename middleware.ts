import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const COOP = "same-origin";
const COEP = "require-corp";

export function middleware(_request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set("Cross-Origin-Opener-Policy", COOP);
  response.headers.set("Cross-Origin-Embedder-Policy", COEP);
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all pathnames except Next internals and static assets (faster, same-origin assets are fine without COEP on the response for the document only — but we set globally for simplicity).
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:ico|png|jpg|jpeg|gif|webp|svg|json)$).*)",
  ],
};
