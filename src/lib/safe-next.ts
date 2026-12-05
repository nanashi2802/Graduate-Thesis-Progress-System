// R7d.2 with issue #93 (FR-ACC-01, FR-ACC-02, NFR-01, D-23): the `next` link after a sign-in. It is accepted only
// when it is a path of this app inside the given portal (OWASP open redirect rules). Every other value gives null,
// and the caller then uses the home page of the role.

const MAX_LENGTH = 2048;
const CONTROL = /[\u0000-\u001f\u007f]/;
const BASE = "https://app.invalid";

/** The value when it is a safe path in `portal` (for example "/student"), else null. */
export function safeNext(value: unknown, portal: string): string | null {
  if (typeof value !== "string" || value === "" || value.length > MAX_LENGTH) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || CONTROL.test(value)) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  if (decoded.startsWith("//") || decoded.includes("\\") || CONTROL.test(decoded)) return null;
  const url = new URL(value, BASE);
  if (url.origin !== BASE) return null;
  if (url.pathname !== portal && !url.pathname.startsWith(`${portal}/`)) return null;
  // Refuse a value that the parser changed (dot segments, encodings): the link must be exactly a plain path.
  return url.pathname + url.search + url.hash === value ? value : null;
}
