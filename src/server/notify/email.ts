// Event emails (FR-NTF-02). An email holds the event, the next action, the deadline
// and a link only. It holds no manuscript text, comments, scores or verdicts (AGENTS.md §10).
// It calls the Resend REST API with fetch, so it needs no SDK (AD-B-002).
import { randomUUID } from "node:crypto";
import { deadlineText, emailHtml } from "./email-html";

export type EventEmail = {
  /** What happened, for example "Gate 1b passed". */
  event: string;
  /** What the person must do next. */
  nextAction: string;
  /** The deadline as a PST date (`YYYY-MM-DD`), or null when there is none. */
  deadline: string | null;
  /** A link into the app. The details stay behind sign-in. */
  link: string;
};

/** `text` is for email apps that show no HTML. Both bodies hold the same facts. */
export type EmailMessage = { subject: string; text: string; html: string };

/** Builds the email. It accepts only the four allowed fields, so no other content can enter. */
export function buildEventEmail(e: EventEmail): EmailMessage {
  const url = new URL(e.link);
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new Error("Email links must use https");
  }
  const event = oneLine(e.event);
  const nextAction = oneLine(e.nextAction);
  const lines = [
    `Event: ${event}`,
    `Next action: ${nextAction}`,
    `Deadline: ${deadlineText(e.deadline)}`,
    `Open the system: ${url.toString()}`,
  ];
  return {
    subject: `Thesis progress: ${event}`,
    text: lines.join("\n"),
    html: emailHtml({ event, nextAction, deadline: e.deadline, url: url.toString() }),
  };
}

function oneLine(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

export type SendConfig = {
  apiKey: string;
  from: string;
  fetch?: typeof fetch;
};

/** Sends one email through Resend. Returns the Resend email ID. */
export async function sendEmail(to: string, msg: EmailMessage, cfg: SendConfig): Promise<string> {
  // The demo people (demo/cast.json) have no mailbox. A real send would bounce and hurt the sender domain.
  if (to.endsWith("@demo.thesisko.test")) return "demo-not-sent";
  const doFetch = cfg.fetch ?? fetch;
  const res = await doFetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: cfg.from,
      to: [to],
      subject: msg.subject,
      text: msg.text,
      html: msg.html,
      // A new ID for each email. Without it, Gmail puts equal notices in one thread and hides the repeated body.
      headers: { "X-Entity-Ref-ID": randomUUID() },
    }),
  });
  if (!res.ok) {
    // Log the status only. The body can echo the address.
    throw new Error(`Resend returned HTTP ${res.status}`);
  }
  const body = (await res.json()) as { id?: string };
  return body.id ?? "";
}
