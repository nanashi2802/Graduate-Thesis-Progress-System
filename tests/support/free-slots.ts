// Test and demo support: the defense slots that a proposal needs (FR-DEF-01, FR-SCH-08). `proposeDefenseDate` takes only
// a day when every required member is free. A direct insert, because `publishSlots` refuses a slot in the past.
import type { Db } from "@/server/data/db";
import { slot } from "@/server/data/schema";

/** One open in-person defense slot for each user on the PHT day `day`, from `from` to 12:00. */
export async function freeOn(db: Db, userIds: readonly string[], day: string, from = "09:00"): Promise<void> {
  await db.insert(slot).values(
    userIds.map((ownerUserId) => ({
      ownerUserId,
      slotType: "defense" as const,
      mode: "in_person" as const,
      startsAt: new Date(`${day}T${from}:00+08:00`),
      endsAt: new Date(`${day}T12:00:00+08:00`),
    })),
  );
}
