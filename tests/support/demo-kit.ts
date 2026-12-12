// The files of one demo Student, for the story runner. It reads demo/files/ and fails on a missing file.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import type { FilePort } from "@/server/data/documents";
import type { MilestoneCode } from "@/server/domain/milestone";

export type FileMeta = { sha256: string; size: number; contentType: string };
export type Kit = { meta(code: MilestoneCode, slot: string): FileMeta; files: FilePort };

/** `send` puts the bytes in the store, as the browser does. The tests leave it out. */
export function kitFor(slug: string, store: FilePort, send?: (link: { url: string; headers: Record<string, string> }, bytes: Uint8Array<ArrayBuffer>) => Promise<void>): Kit {
  const bySha = new Map<string, Uint8Array<ArrayBuffer>>();
  return {
    meta(code, slot) {
      const pdf = slot.startsWith("manuscript-");
      const path = `demo/files/${slug}/${code}/${slot}.${pdf ? "pdf" : "jpg"}`;
      if (!existsSync(path)) throw new Error(`missing demo file ${path}`);
      const bytes = new Uint8Array(readFileSync(path));
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      bySha.set(sha256, bytes);
      return { sha256, size: bytes.length, contentType: pdf ? "application/pdf" : "image/jpeg" };
    },
    files: {
      checkStoredFile: store.checkStoredFile,
      async createUploadLink(req) {
        const link = await store.createUploadLink(req);
        const bytes = bySha.get(req.sha256);
        if (!bytes) throw new Error("this file is not from the demo kit");
        await send?.(link, bytes);
        return link;
      },
    },
  };
}
