// `/privacy`: the draft privacy notice (NFR-07, RA 10173 §16). Public and static: no data call, no session.
// Keep it equal to docs/privacy/DATA_PRIVACY.md. Remove the draft line only after PUP approves the text.
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/patterns/brand-mark";
import { ThemeToggle } from "@/components/patterns/theme-toggle";

export const metadata: Metadata = { title: "Privacy notice · ThesIsko" };

const link = "text-link underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

// One list for the section headings and the "On this page" links, so the two stay equal.
const HEADINGS = {
  data: "Data that we collect",
  why: "Why we use it",
  access: "Who can see it",
  services: "Services that process it",
  cookies: "Cookies and browser storage",
  retention: "How long we keep it",
  rights: "Your rights",
  contact: "Contact",
};

function Section({ id, children }: { id: keyof typeof HEADINGS; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-6 flex-col gap-3 border-t border-border py-8 first:border-t-0 first:pt-0 last:pb-0">
      <h2 className="font-serif text-xl font-semibold">{HEADINGS[id]}</h2>
      {children}
    </section>
  );
}

// A "Label: text" item shows its label in bold, so a reader can scan the list.
function List({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-muted-foreground">
      {items.map((item) => {
        const colon = item.indexOf(": ");
        return (
          <li key={item}>
            {colon < 0 ? (
              item
            ) : (
              <>
                <strong className="font-semibold">{item.slice(0, colon + 1)}</strong>
                {item.slice(colon + 1)}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function PrivacyPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <BrandMark variant="text" />
          </Link>
          <div className="flex items-center gap-4">
            <Link className={link} href="/login">
              Sign in
            </Link>
            <ThemeToggle compact />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 text-base leading-7 sm:px-6">
        <div className="flex max-w-[70ch] flex-col gap-4">
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">Privacy notice</h1>
          <p className="text-muted-foreground">
            ThesIsko tracks the progress of graduate theses in the PUP Department of Computer Engineering. This notice follows the Data Privacy Act of 2012
            (Republic Act 10173).
          </p>
          <p className="rounded-md border border-l-4 border-border border-l-gold-400 bg-card px-4 py-3 font-medium">
            Draft. PUP has not approved this notice. Last change: 6 December 2026.
          </p>
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="On this page" className="sticky top-6 hidden text-sm lg:block">
            <p className="mb-2 font-semibold">On this page</p>
            <ul className="border-l border-border">
              {Object.entries(HEADINGS).map(([id, title]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="block py-1 pl-3 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="rounded-xl border border-border bg-card p-5 sm:p-8">
            <div className="max-w-[70ch]">
              <Section id="data">
                <List
                  items={[
                    "Account: name, email address, role and account status. A password, or your Google account identifier, name and email address.",
                    "Study record: degree level, program start term, comprehensive exam date, research writing course, thesis title and Adviser.",
                    "Files: manuscript versions, scans of signed forms, evaluation sheets, the official receipt, and conference and journal publication proofs.",
                    "Work on the thesis: comments, replies, consultation notes, schedules, meeting links, minutes, evaluation entries and verdicts.",
                    "Statuses from other offices that the Coordinator records: ethics, IPMO, RPO and copyright.",
                    "Records of use: actions in the system, notices, your email choices, email delivery results and a coded count of sign-in attempts.",
                    "Technical records that the hosting and sign-in services can keep, such as your IP address and browser type.",
                  ]}
                />
                <p>The system shows no subject grade. A scanned evaluation sheet can show the scores and the grade that are written on the paper. We ask only for data that the thesis process needs.</p>
              </Section>

              <Section id="why">
                <List
                  items={[
                    "To run the thesis process from the proposal to clearance.",
                    "To give each user the status, the next step and the deadline.",
                    "To keep a record of who did each action.",
                    "To protect accounts and the system.",
                  ]}
                />
                <p>We do not sell your data, and we do not use it for advertising.</p>
              </Section>

              <Section id="access">
                <List
                  items={[
                    "You see your own records.",
                    "Your Adviser sees the records of their own advisees.",
                    "A Panel Member sees only assigned Students. The manuscript opens only after the appointment and the confidentiality agreement are recorded.",
                    "The Coordinator sees the records of the program.",
                  ]}
                />
                <p>The system maintainers can reach the database and the files to keep the system running.</p>
              </Section>

              <Section id="services">
                <p>These companies store or send data for the system. Some of them are outside the Philippines.</p>
                <List
                  items={[
                    "Vercel (United States) runs the website. Its server functions for this system are in Singapore.",
                    "Neon, a Databricks company, holds the database, the sign-in accounts and the files in Singapore.",
                    "Resend (United States) sends notice emails. A notice email holds the event, the next step, the deadline and a link only.",
                    "Google handles sign-in, if you choose it.",
                  ]}
                />
              </Section>

              <Section id="cookies">
                <p>The system uses cookies to keep you signed in. Your browser also stores your light or dark theme choice. The system uses no advertising or analytics cookies.</p>
              </Section>

              <Section id="retention">
                <p>PUP has not set the retention period yet. Data that the process no longer uses is to be marked as not in use. You can ask for the deletion of your data.</p>
                <p>PUP may have to keep official academic records when a law or a university rule requires it. If so, you will get the reason.</p>
              </Section>

              <Section id="rights">
                <List
                  items={[
                    "Be told how your data is processed.",
                    "Ask for access to your data.",
                    "Ask for the correction of wrong data.",
                    "Ask to block or delete data that is incomplete, outdated, false, unlawfully obtained or no longer needed.",
                    "Claim damages that the law allows.",
                    "Complain to the National Privacy Commission.",
                  ]}
                />
              </Section>

              <Section id="contact">
                <p>
                  Write to the PUP privacy office at{" "}
                  <a className={link} href="mailto:dataprivacy@pup.edu.ph">
                    dataprivacy@pup.edu.ph
                  </a>
                  . You can also speak to the CpE Thesis Coordinator. Read also the{" "}
                  <a className={link} href="https://www.pup.edu.ph/privacy/">
                    PUP privacy statement
                  </a>
                  .
                </p>
              </Section>
            </div>
          </article>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
          <Link className={link} href="/login">
            Back to sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}
