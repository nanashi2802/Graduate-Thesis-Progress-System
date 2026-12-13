// The HTML body of an event email (DESIGN.md §11, FR-NTF-02, FR-NTF-03). It shows the same four facts as the text body.
// Email apps read no CSS file and no token. So the layout is tables with inline styles, and the colors are the values
// of `src/styles/tokens.css`.
import { formatPhtDate } from "@/lib/date";

export type EmailFacts = { event: string; nextAction: string; deadline: string | null; url: string };

/** A public address: an email app cannot load an image from localhost or from a preview behind a sign-in. */
export const LOGO_URL = "https://www.thesisko-pup.me/brand/email-logo.png";

const FONT = "font-family:Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const TITLE_FONT = "font-family:Poppins,Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MAROON = "#800000";
const INK = "#0F172A";
const SLATE = "#475569";
const LINE = "#E2E8F0";
const CANVAS = "#F8FAFC";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

/** "Tue 12 Jan 2027 (PHT)", or "None". */
export function deadlineText(deadline: string | null): string {
  return deadline ? `${formatPhtDate(new Date(`${deadline}T00:00:00+08:00`))} (PHT)` : "None";
}

export function emailHtml(f: EmailFacts): string {
  const event = esc(f.event);
  const nextAction = esc(f.nextAction);
  const url = esc(f.url);
  const fact = (label: string, value: string) => `
<tr><td style="padding:12px 0;border-top:1px solid ${LINE};${FONT};font-size:16px;line-height:24px;color:${INK}">
<span style="display:block;font-size:13px;line-height:20px;color:${SLATE}">${label}</span>${value}</td></tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${event}</title>
</head>
<body style="margin:0;padding:0;background-color:${CANVAS}">
<div style="display:none;max-height:0;overflow:hidden">${nextAction}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${CANVAS}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="max-width:560px;border:1px solid ${LINE};border-top:3px solid ${MAROON}">
<tr><td align="left" style="padding:24px 24px 20px;border-bottom:1px solid ${LINE}">
<img src="${LOGO_URL}" width="184" height="48" alt="ThesIsko, Graduate Thesis Progress" style="display:block;border:0;${TITLE_FONT};font-size:18px;line-height:24px;font-weight:600;color:${MAROON}">
</td></tr>
<tr><td align="left" style="padding:28px 24px 32px">
<h1 style="margin:0 0 20px;${TITLE_FONT};font-size:24px;line-height:32px;font-weight:600;color:${INK}">${event}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${fact("Next action", nextAction)}${fact("Deadline", deadlineText(f.deadline))}
</table>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:16px 0 20px">
<tr><td bgcolor="${MAROON}" style="border-radius:8px">
<a href="${url}" style="display:inline-block;padding:12px 24px;${FONT};font-size:16px;line-height:24px;font-weight:600;color:#FFFFFF;text-decoration:none">Open ThesIsko</a>
</td></tr>
</table>
<p style="margin:0;${FONT};font-size:13px;line-height:20px;color:${SLATE}">If the button does not work, open this link:<br>
<a href="${url}" style="color:${MAROON};text-decoration:underline;word-break:break-all">${url}</a></p>
</td></tr>
</table>
<p style="margin:16px 0 0;${FONT};font-size:13px;line-height:20px;color:${SLATE}">This is an automatic email. Do not reply to it.</p>
</td></tr>
</table>
</body>
</html>`;
}
