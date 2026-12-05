// The draft privacy notice (NFR-07, RA 10173 §16): what it must say, and the links to it.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LoginView } from "@/app/(auth)/login/view";
import PrivacyPage from "@/app/privacy/page";

const idle = async () => ({});
const page = () => renderToStaticMarkup(createElement(PrivacyPage));

describe("privacy notice", () => {
  it("says that it is a draft that PUP has not approved", () => {
    expect(page()).toContain("Draft. PUP has not approved this notice.");
  });

  it("names the data, the purpose, the recipients, the retention and the rights (RA 10173 §16)", () => {
    const html = page();
    for (const heading of ["Data that we collect", "Why we use it", "Who can see it", "Services that process it", "How long we keep it", "Your rights"]) {
      expect(html).toContain(`>${heading}</h2>`);
    }
    for (const name of ["Vercel", "Neon", "Resend", "Google", "National Privacy Commission", "dataprivacy@pup.edu.ph"]) expect(html).toContain(name);
  });

  it("names the stored data that is easy to miss (NFR-07)", () => {
    const html = page();
    for (const item of ["publication proofs", "ethics, IPMO, RPO and copyright", "your email choices", "IP address and browser type"]) expect(html).toContain(item);
  });

  it("is linked from the sign-in page", () => {
    const html = renderToStaticMarkup(createElement(LoginView, { urlError: null, signIn: idle, requestReset: idle, onGoogle: () => {} }));
    expect(html).toContain('href="/privacy"');
  });
});
