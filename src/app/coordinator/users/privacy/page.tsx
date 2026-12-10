// `/coordinator/users/privacy` (C11, the Privacy tab of Users): block and unblock a person's data, and the request log (FR-PRV-01, FR-PRV-04, FR-PRV-06, BR-18).
// A refused role makes no data call (`pageContext`, issue #58). The data layer checks the role again (NFR-01).
import { accountRights } from "@/server/data/accounts";
import { listPrivacyPeople, listPrivacyRequests } from "@/server/data/privacy";
import { formatPhtDate } from "@/lib/date";
import { blockReason, deleteAllowedFrom, deleteOffer, deleteReason, unblockReason } from "@/server/domain/privacy";
import { pageContext } from "../../_lib/action";
import { blockAction, deleteAction, unblockAction } from "./actions";
import { PrivacyView } from "./view";

export default async function Page() {
  const ctx = await pageContext();
  if (!ctx) return null;
  const [people, log, rights] = await Promise.all([listPrivacyPeople(ctx), listPrivacyRequests(ctx), accountRights(ctx)]);
  const activeCoordinators = people.filter((p) => p.role === "coordinator" && p.isActive && !p.notInUseAt).length;
  const selfId = ctx.actor.userId;
  const now = new Date();
  return (
    <PrivacyView
      people={people.map((p) => ({
        id: p.id,
        fullName: p.fullName,
        email: p.email,
        role: p.role,
        state: p.anonymizedAt ? "deleted" : p.notInUseAt ? "blocked" : p.isActive ? "active" : "deactivated",
        blockedSince: p.notInUseAt?.toISOString() ?? null,
        deleteAllowedFrom: p.notInUseAt && p.notInUseReason === "privacy_block" ? deleteAllowedFrom(p.notInUseAt).toISOString() : null,
        // Neon Auth must let this Coordinator end sessions (BR-18). Unblock needs no Neon Auth call.
        blockReason: blockReason(p, selfId, activeCoordinators) ?? (rights.canManage ? null : rights.reason),
        unblockReason: unblockReason(p, selfId),
        deleteOffer: deleteOffer(p, p.deleteOutcome),
        // Removing the sign-in needs the Neon Auth account manager role (BR-18).
        deleteReason: deleteReason(p, selfId, activeCoordinators, now, formatPhtDate) ?? (rights.canManage ? null : rights.reason),
      }))}
      log={log.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))}
      onBlock={blockAction}
      onUnblock={unblockAction}
      onDelete={deleteAction}
    />
  );
}
