// The demo cast and its text, typed. The data is in `demo/cast.json` and `demo/content.json` (fake people only).
import { readFileSync } from "node:fs";
import type { Tdw10Section } from "@/server/domain/evaluation";
import type { MilestoneCode, Verdict } from "@/server/domain/milestone";

export type Person = { fullName: string; email: string; rank: string };
/** The point where the seed stops for a Student, in process order. */
export const STORIES = ["m1_gate1b", "m2_review", "m3_clearance"] as const;
export type Story = (typeof STORIES)[number];

export type DemoStudent = Person & {
  slug: string;
  /** Index into `advisers`. */
  adviser: number;
  /** Indexes into `panelMembers`. `members[0]` holds the Panel Chair seat in Milestones 1 and 2. */
  committee: { lead: number; members: number[] };
  finalPanel?: { chair: number; lead: number; members: number[] };
  degreeLevel: "masters" | "doctoral";
  programStartTerm: string;
  title: string;
  story: Story;
  /** Files for the live part of the demo, in `demo/files/<slug>/live/`. The seed does not upload them. */
  liveFiles: string[];
};
export type Cast = { coordinator: Person; advisers: Person[]; panelMembers: Person[]; students: DemoStudent[] };

type Thread = { page: number; body: string; reply: string };
export type MilestoneContent = {
  adviserThreads: Thread[];
  consultations: { topic: string; recommendations: string }[];
  returnReason?: string;
  changeNote?: string;
  panelThreads?: Thread[];
  verdict?: Verdict;
  /** One for each sheet, in the order of the evaluators. `section` is for TDW 10 only. */
  sheetComments?: { section?: Tdw10Section; body: string }[];
  revisionItems?: { page: number; body: string; fix: string }[];
  revisionNote?: string;
  minutes?: string;
};
export type StudentContent = Partial<Record<MilestoneCode, MilestoneContent>>;

const read = (name: string) => JSON.parse(readFileSync(`demo/${name}`, "utf8"));
export const cast = read("cast.json") as Cast;
export const content = read("content.json") as Record<string, StudentContent>;

export function milestonesOf(story: Story): MilestoneCode[] {
  if (story.startsWith("m1_")) return ["proposal"];
  return story.startsWith("m2_") ? ["proposal", "pre_final"] : ["proposal", "pre_final", "final"];
}

/** The score of evaluator `e` on rubric line `i`. `scripts/demo/make_demo_files.py` prints the same numbers on the sheet. */
export const demoScore = (weight: number, e: number, i: number) => weight - ((e + i) % 3);
