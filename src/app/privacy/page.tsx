// `/privacy`: the draft privacy notice (NFR-07, RA 10173 §16). Public and static: no data call, no session.
// Keep it equal to docs/privacy/DATA_PRIVACY.md. Remove the draft line only after PUP approves the text.
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Privacy notice · ThesIsko" };

const link = "text-link underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-serif text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export default function PrivacyPage() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12 text-base leading-7 sm:px-8">
      <header className="flex flex-col gap-3">
        <h1 className="font-serif text-3xl font-semibold">Privacy notice</h1>
        <p className="rounded-md border border-border bg-card p-3 font-medium">Draft. PUP has not approved this notice. Last change: 6 December 2026.</p>
        <p>
          ThesIsko tracks the progress of graduate theses in the PUP Department of Computer Engineering. This notice follows the Data Privacy Act of 2012
          (Republic Act 10173).
        </p>
      </header>

      <Section title="Data that we collect">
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

      <Section title="Why we use it">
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

      <Section title="Who can see it">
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

      <Section title="Services that process it">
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

      <Section title="Cookies and browser storage">
        <p>The system uses cookies to keep you signed in. Your browser also stores your light or dark theme choice. The system uses no advertising or analytics cookies.</p>
      </Section>

      <Section title="How long we keep it">
        <p>PUP has not set the retention period yet. Data that the process no longer uses is to be marked as not in use. You can ask for the deletion of your data.</p>
        <p>PUP may have to keep official academic records when a law or a university rule requires it. If so, you will get the reason.</p>
      </Section>

      <Section title="Your rights">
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

      <Section title="Contact">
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

      <p>
        <Link className={link} href="/login">
          Back to sign in
        </Link>
      </p>
    </main>
  );
}
