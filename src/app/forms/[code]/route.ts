// GET /forms/TDW-07 (issue #139, FR-DOC-01, NFR-01, NFR-12): the newest blank form that the Coordinator uploaded,
// as a short read link, or the original in public/forms. Sign-in is required. The originals stay public.
import { NextResponse } from "next/server";
import { originalFormHref } from "@/lib/forms";
import { context } from "@/app/_lib/run";
import { AccessDeniedError } from "@/server/data/access";
import { blankFormLink } from "@/server/data/blank-forms";
import { InputProblem } from "@/server/data/coordinator";
import { createReadLink } from "@/server/files/storage";

export async function GET(req: Request, { params }: RouteContext<"/forms/[code]">) {
  const code = (await params).code.replace("-", "_");
  const original = originalFormHref(code);
  if (!original) return new NextResponse("No such form.", { status: 404 });
  try {
    const url = await blankFormLink(await context(), code, { createReadLink });
    return NextResponse.redirect(url ?? new URL(original, req.url));
  } catch (e) {
    if (e instanceof AccessDeniedError) return NextResponse.redirect(new URL("/login", req.url));
    if (e instanceof InputProblem) return new NextResponse("No such form.", { status: 404 });
    throw e;
  }
}
