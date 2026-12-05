// Issue #97: the role shell and the page read the same dashboard in one request. React `cache()` makes that one read.
// The key is the arguments, so pass the shared `getDb()` and the actor of `getSessionState`, not a new context object.
// Each data function still checks access first (NFR-01).
import "server-only";
import { cache } from "react";
import type { Actor } from "@/server/data/access";
import type { Db } from "@/server/data/db";
import { submissionFor } from "@/server/data/manuscript";
import { adviserDashboard, panelDashboard } from "@/server/data/queues";
import { studentTracker } from "@/server/data/tracker";

export const loadStudentTracker = cache((db: Db, actor: Actor) => studentTracker({ db, actor }));
export const loadSubmission = cache((db: Db, actor: Actor, milestoneId: string) => submissionFor({ db, actor }, milestoneId));
export const loadAdviserDashboard = cache((db: Db, actor: Actor) => adviserDashboard({ db, actor }));
export const loadPanelDashboard = cache((db: Db, actor: Actor) => panelDashboard({ db, actor }));
