// Vitest setup file: close each PGlite database of `makeTestDb` when it is no longer used, to save memory.
// Setup-file hooks run first before a test and last after it, so a test file's own hooks still have their database.
import { afterAll, afterEach, beforeEach } from "vitest";
import { testDbLifecycle } from "./test-db";

beforeEach(testDbLifecycle.startTest);
afterEach(testDbLifecycle.endTest);
afterAll(testDbLifecycle.endFile);
