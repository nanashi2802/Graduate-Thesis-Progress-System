// Issue #130 (FR-PRV-05, BR-19, INV-09, AGENTS.md §10): the one stored-file delete is server only, and no link carries it.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
process.env.S3_ENDPOINT = "https://storage.example.test";
process.env.S3_ACCESS_KEY_ID = "fake";
process.env.S3_SECRET_ACCESS_KEY = "fake";
process.env.S3_BUCKET = "thesis-files";
const { createReadLink, createUploadLink, deleteStoredFile } = await import("@/server/files/storage");

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

describe("deleteStoredFile", () => {
  it("sends one DeleteObject for the bucket and key", async () => {
    const send = vi.fn(async () => ({}));
    await deleteStoredFile("agent/manuscript/k1.pdf", { send } as never);
    expect(send).toHaveBeenCalledTimes(1);
    const cmd = (send.mock.calls[0] as unknown[])[0] as DeleteObjectCommand;
    expect(cmd).toBeInstanceOf(DeleteObjectCommand);
    expect(cmd.input).toEqual({ Bucket: "thesis-files", Key: "agent/manuscript/k1.pdf" });
  });

  it("passes a storage failure on, so the caller keeps the step open", async () => {
    await expect(deleteStoredFile("k", { send: async () => Promise.reject(new Error("boom")) } as never)).rejects.toThrow("boom");
  });
});

describe("the signed links carry no delete right", () => {
  it("the upload link is a PutObject and the read link a GetObject", async () => {
    const up = await createUploadLink({ kind: "scan", sha256: "a".repeat(64), size: 10, contentType: "application/pdf" });
    const read = await createReadLink("some/key.pdf");
    expect(new URL(up.url).searchParams.get("x-id")).toBe("PutObject");
    expect(new URL(read).searchParams.get("x-id")).toBe("GetObject");
    expect(`${up.url} ${read}`).not.toMatch(/DeleteObject/i);
  });
});

describe("no route and no link returns a delete", () => {
  it("the CORS script keeps GET, HEAD and PUT only", () => {
    const src = readFileSync("scripts/set-storage-cors.mjs", "utf8");
    expect(src).toContain('AllowedMethods: ["GET", "HEAD", "PUT"]');
    const methods = src.match(/AllowedMethods:\s*\[([^\]]*)\]/)?.[1] ?? "";
    expect(methods).not.toMatch(/DELETE/);
  });

  it("only the privacy delete code imports deleteStoredFile", () => {
    const users = walk("src")
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .filter((f) => /import[^;]*deleteStoredFile/.test(readFileSync(f, "utf8")))
      .map((f) => f.replaceAll("\\", "/"));
    expect(users).toEqual(["src/app/coordinator/users/privacy/actions.ts"]);
  });

  it("storage.ts imports server-only and signs no DeleteObject", () => {
    const src = readFileSync("src/server/files/storage.ts", "utf8");
    expect(src).toContain('import "server-only"');
    const signed = [...src.matchAll(/getSignedUrl\(([\s\S]*?)\)\s*;?\s*\n/g)].map((m) => m[1]).join("\n");
    expect(signed).not.toContain("DeleteObjectCommand");
  });
});
