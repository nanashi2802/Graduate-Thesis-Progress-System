// The Google sign-in returns here (D-23). See `afterSignInPath` and `returnTo` for the rules.
import { NextResponse, type NextRequest } from "next/server";
import { returnTo } from "@/server/auth/return-to";
import { afterSignInPath } from "@/server/auth/session";

export async function GET(request: NextRequest) {
  return NextResponse.redirect(new URL(await returnTo(await afterSignInPath()), request.url));
}
