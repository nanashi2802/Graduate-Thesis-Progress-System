import { describe, expect, it } from "vitest";
import { assertDemoTarget, assertOnlyDemoUsers } from "../../demo/target";

const good = {
  SEED_TARGET: "prod",
  DATABASE_URL: "postgresql://u:p@ep-super-king-b3e9gms6-pooler.c-4.ap-southeast-1.aws.neon.tech/neondb",
  NEON_AUTH_BASE_URL: "https://ep-super-king-b3e9gms6.neonauth.c-4.ap-southeast-1.aws.neon.tech/neondb/auth",
  S3_ENDPOINT: "https://br-quiet-bonus-b3bgutfe.storage.c-4.ap-southeast-1.aws.neon.tech",
  FILE_KEY_PREFIX: "demo/",
  DEMO_SEED_PASSWORD: "x".repeat(12),
};

describe("assertDemoTarget", () => {
  it("accepts the demo target", () => expect(() => assertDemoTarget(good)).not.toThrow());
  it.each([
    ["no SEED_TARGET", { SEED_TARGET: undefined }],
    ["the database of main", { DATABASE_URL: good.DATABASE_URL.replace("ep-super-king-b3e9gms6", "ep-floral-violet-b3ftv724") }],
    ["the sign-in of another branch", { NEON_AUTH_BASE_URL: good.NEON_AUTH_BASE_URL.replace("ep-super-king-b3e9gms6", "ep-noisy-darkness-b3d02zgl") }],
    ["the files of another branch", { S3_ENDPOINT: good.S3_ENDPOINT.replace("br-quiet-bonus-b3bgutfe", "br-little-meadow-b31211ao") }],
    ["another file prefix", { FILE_KEY_PREFIX: "" }],
    ["no password", { DEMO_SEED_PASSWORD: "" }],
    ["an email key, so the seed would send emails", { RESEND_API_KEY: "re_x" }],
  ])("refuses %s", (_, change) => expect(() => assertDemoTarget({ ...good, ...change })).toThrow(/demo seed/));
});

describe("assertOnlyDemoUsers", () => {
  const demo = [
    { name: "Juan Dela Cruz", email: "juan.delacruz@demo.thesisko.test" },
    { name: "Engr. Liza Navarro, PECE", email: "liza.navarro@demo.thesisko.test" },
  ];
  it("accepts the cast, and Liza with the inbox address of any earlier reset", () => {
    expect(() => assertOnlyDemoUsers(demo)).not.toThrow();
    expect(() => assertOnlyDemoUsers([demo[0]!, { name: "Engr. Liza Navarro, PECE", email: "inbox@example.com" }])).not.toThrow();
  });
  it("refuses a database with a real account, and prints no address", () => {
    const real = [...demo, { name: "Real Person", email: "real.person@example.com" }];
    expect(() => assertOnlyDemoUsers(real)).toThrow(/1 account/);
    expect(() => assertOnlyDemoUsers(real)).toThrow(/^((?!real\.person).)*$/);
  });
  it("refuses an empty database, so a wrong target does not pass", () => expect(() => assertOnlyDemoUsers([])).toThrow(/no account/));
});
