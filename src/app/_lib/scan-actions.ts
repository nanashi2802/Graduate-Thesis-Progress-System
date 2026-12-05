"use server";
// D-18 (C4, C6, C7; FR-DOC-06, NFR-01): the signed read link of one scan. The data layer checks the role first.
import { createReadLink } from "@/server/files/storage";
import { AccessDeniedError } from "@/server/data/access";
import { InputProblem } from "@/server/data/coordinator";
import { scanUrl, type ScanTarget } from "@/server/data/documents";
import { context } from "./run";

export type ScanLink = { url?: string; mimeType?: string; error?: string };

export async function scanUrlAction(target: ScanTarget): Promise<ScanLink> {
  try {
    return await scanUrl(await context(), target, { createReadLink });
  } catch (e) {
    if (e instanceof InputProblem) return { error: e.message };
    if (e instanceof AccessDeniedError) return { error: "You cannot open this scan." };
    console.error(e);
    return { error: "The system could not open the file." };
  }
}
