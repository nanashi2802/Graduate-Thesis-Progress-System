// Can the domain of an email address receive email? (issue #91, FR-ACC-08, FR-NTF-08). Server only.
// It checks the domain only. It cannot tell if the mailbox exists.
import { resolveMx } from "node:dns/promises";

export const DEAD_DOMAIN = "This email domain does not exist or does not accept email. Check the address.";

const TIMEOUT_MS = 3000;

// It refuses only a domain that does not exist, or one with a "null MX" record (RFC 7505).
// Each other answer, and each lookup fault, passes: a network fault must block nobody.
export async function mailDomainProblem(email: string, lookup: typeof resolveMx = resolveMx): Promise<string | null> {
  const domain = email.trim().toLowerCase().split("@")[1];
  // `.test` is the reserved domain of the fake data (AGENTS.md §11). It never resolves.
  if (!domain || domain.endsWith(".test")) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const records = await Promise.race([
      lookup(domain),
      new Promise<null>((done) => {
        timer = setTimeout(done, TIMEOUT_MS, null);
      }),
    ]);
    const refusesAll = !!records?.length && records.every((r) => r.exchange === "" || r.exchange === ".");
    return refusesAll ? DEAD_DOMAIN : null;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "ENOTFOUND" ? DEAD_DOMAIN : null;
  } finally {
    clearTimeout(timer);
  }
}
