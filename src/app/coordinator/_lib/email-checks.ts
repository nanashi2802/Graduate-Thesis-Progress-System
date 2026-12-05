// The email checks of the account forms on C2 and C9 (issue #91, FR-ACC-08, BR-18). Server only.
import "server-only";
import { InputProblem } from "@/server/data/coordinator";
import { mailDomainProblem } from "@/server/notify/mail-domain";

export const LINK_FAILED = "Account made. The system could not send the sign-in link. Tell the user to use Forgot password.";

export async function requireLiveDomain(email: string): Promise<void> {
  const problem = await mailDomainProblem(email);
  if (problem) throw new InputProblem(problem);
}

// Account creation keeps the account when the set-link email fails (INV-30). This tells the action about it.
export function watchSetLink(send: (email: string) => Promise<void>) {
  let failed = false;
  return {
    send: async (email: string) => {
      try {
        await send(email);
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    failed: () => failed,
  };
}
