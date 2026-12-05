"use server";
// The notification center actions (FR-NTF-01). A user marks only their own rows (ERD §8, NFR-01).
import { field, run } from "./run";
import { openNotification } from "@/server/data/notification-target";
import { markAllNotificationsRead, markNotificationRead } from "@/server/data/notifications";
import { OPTIONAL_EVENTS } from "@/server/notify/events";
import { setMyPreference } from "@/server/data/preferences";

export async function markReadAction(form: FormData): Promise<void> {
  await run((ctx) => markNotificationRead(ctx, field(form, "notificationId")));
}

/** Issue #82: marks the row read and gives its page. `null`: no page, or a refusal. */
export async function openNotificationAction(form: FormData): Promise<string | null> {
  const res = await run<{ href: string | null }>(async (ctx) => ({ href: await openNotification(ctx, field(form, "notificationId")) }));
  return res.href ?? null;
}

export async function markAllReadAction(): Promise<void> {
  await run((ctx) => markAllNotificationsRead(ctx).then(() => undefined));
}

// One form saves every switch. A box that is not checked means "off".
export async function savePreferencesAction(form: FormData): Promise<void> {
  await run(async (ctx) => {
    for (const code of OPTIONAL_EVENTS) await setMyPreference(ctx, code, form.has(`on_${code}`));
  });
}
