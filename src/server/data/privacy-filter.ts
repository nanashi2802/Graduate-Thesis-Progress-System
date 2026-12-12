// The only filters that hide blocked data (FR-PRV-04, BR-18, issue #129). Server only.
// Apply one of these at each read that returns a person, a thesis or content that a person wrote.
// `tests/unit/data/privacy-hiding.test.ts` fails when a read path is not classified.
import "server-only";
import { isNull, sql, type AnyColumn, type SQL } from "drizzle-orm";
import { appUser, thesisInstance } from "./schema";

// `app_user` or an alias of it.
type UserTable = { notInUseAt: AnyColumn };

// A user who is in use: not blocked, and not out of use for another reason.
export const notBlocked = (user: UserTable = appUser): SQL => isNull(user.notInUseAt);

// A thesis whose Student is in use. A blocked Student's thesis leaves every list except the C11 reader.
export const studentNotBlocked = (): SQL =>
  sql`not exists (select 1 from ${appUser} blocked_student where blocked_student.id = ${thesisInstance.studentUserId} and blocked_student.not_in_use_at is not null)`;
