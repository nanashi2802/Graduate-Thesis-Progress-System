import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/support/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    // Each worker runs its own PGlite database (~0.4–1.2 GB). Cap the workers so
    // up to 3 parallel agent runs fit in RAM.
    maxWorkers: 4,
    // The PGlite flow tests run past the 5 s default when two agent runs share the CPU.
    testTimeout: 30_000,
    // The same for hooks: the first `makeTestDb` of a file runs every migration (about 3 s alone, past 10 s on a busy CPU).
    hookTimeout: 30_000,
    // Closes each `makeTestDb` database after its test, or at the end of its file (memory).
    setupFiles: ["tests/support/close-test-dbs.ts"],
    // "stack" (the Vitest default, stated on purpose): after-hooks run in reverse order, so the setup file closes the
    // databases after a test file's own afterEach and afterAll have used them.
    sequence: { hooks: "stack" },
    // The SDK imports `next/headers` with no file extension. Vite must load it, so a test can run the
    // real SDK with a fake `next/headers` (tests/unit/auth-sdk-errors.test.ts, issue #91).
    server: { deps: { inline: ["@neon/auth"] } },
  },
});
