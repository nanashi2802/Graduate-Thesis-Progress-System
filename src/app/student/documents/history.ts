// D-3 (UX-P-07a, FR-DOC-07, FR-DOC-11, BR-13): the S3 History tab and the Return reason, from the events that
// `documentHistory` gives (existing function, its own access check). Plain data, no React and no server import.

export type DocEvent = { fromState: string; toState: string; reason: string | null; createdAt: Date };
export type HistoryLine = { at: string; text: string; reason: string | null };

const TEXT: Record<string, string> = {
  prepared: "Prepared.",
  scan_uploaded: "Scan uploaded.",
  locked_as_submitted: "Locked as submitted.",
  verified: "Verified by the Coordinator.",
  returned: "Returned by the Coordinator.",
};

/** One line for each event, oldest first. An upload and its lock show as one line. */
export function historyEvents(events: readonly DocEvent[], at: (d: Date) => string): HistoryLine[] {
  const out: HistoryLine[] = [];
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!;
    const next = events[i + 1];
    const text = TEXT[e.toState] ?? `Changed to ${e.toState.replaceAll("_", " ")}.`;
    if (e.toState === "scan_uploaded" && next?.toState === "locked_as_submitted") {
      out.push({ at: at(e.createdAt), text: `${text} ${TEXT.locked_as_submitted}`, reason: null });
      i++;
      continue;
    }
    out.push({ at: at(e.createdAt), text, reason: e.reason });
  }
  return out;
}

/** The Coordinator's last Return reason, word for word, while the record is Returned. Else null. */
export function lastReturnReason(state: string, events: readonly DocEvent[]): string | null {
  if (state !== "returned") return null;
  return events.findLast((e) => e.toState === "returned")?.reason ?? null;
}
