// The domain check of an email address (issue #91, FR-ACC-08, FR-NTF-08).
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEAD_DOMAIN, mailDomainProblem } from "@/server/notify/mail-domain";

type Lookup = NonNullable<Parameters<typeof mailDomainProblem>[1]>;
const answers = (records: { exchange: string; priority: number }[]) => vi.fn(async () => records) as unknown as Lookup;
const fails = (code: string) =>
  vi.fn(async () => {
    throw Object.assign(new Error(code), { code });
  }) as unknown as Lookup;

describe("mailDomainProblem", () => {
  afterEach(() => vi.useRealTimers());

  it("accepts a domain with a mail server", async () => {
    const lookup = answers([{ exchange: "mx.example.org", priority: 10 }]);
    await expect(mailDomainProblem(" A@Example.ORG ", lookup)).resolves.toBeNull();
    expect(lookup).toHaveBeenCalledWith("example.org");
  });

  it("refuses a domain that does not exist", async () => {
    await expect(mailDomainProblem("a@no-such.example", fails("ENOTFOUND"))).resolves.toBe(DEAD_DOMAIN);
  });

  it("refuses a domain that refuses all email (null MX)", async () => {
    await expect(mailDomainProblem("a@example.com", answers([{ exchange: "", priority: 0 }]))).resolves.toBe(DEAD_DOMAIN);
  });

  it.each(["ENODATA", "ETIMEOUT", "ESERVFAIL"])("accepts the address when the lookup gives %s", async (code) => {
    await expect(mailDomainProblem("a@example.org", fails(code))).resolves.toBeNull();
  });

  it("accepts the address when the lookup gives no answer in 3 seconds", async () => {
    vi.useFakeTimers();
    const silent = (() => new Promise(() => {})) as unknown as Lookup;
    const result = mailDomainProblem("a@example.org", silent);
    await vi.advanceTimersByTimeAsync(3000);
    await expect(result).resolves.toBeNull();
  });

  it.each(["student@example.test", "no-at-sign", "a@"])("does no lookup for %s", async (email) => {
    const lookup = fails("ENOTFOUND");
    await expect(mailDomainProblem(email, lookup)).resolves.toBeNull();
    expect(lookup).not.toHaveBeenCalled();
  });
});
