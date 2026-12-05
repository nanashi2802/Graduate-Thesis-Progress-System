// The Google sign-in returns here (D-23). See `afterSignInPath` for the rules.
import { NextResponse, type NextRequest } from "next/server";
import { afterSignInPath } from "@/server/auth/session";

export async function GET(request: NextRequest) {
  // Issue #93: `next` is the link the user opened; `afterSignInPath` checks it.
  return NextResponse.redirect(new URL(await afterSignInPath(undefined, request.nextUrl.searchParams.get("next")), request.url));
}
