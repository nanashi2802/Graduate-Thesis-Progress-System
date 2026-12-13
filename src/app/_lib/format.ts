// Philippine Standard Time text for dates (NFR-11).
export const pst = (d: Date) => d.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
export const SLOT_STATUS = { available: "Open", pending: "Requested", confirmed: "Confirmed" } as const;
export const MODE = { in_person: "In person", online: "Online" } as const;
