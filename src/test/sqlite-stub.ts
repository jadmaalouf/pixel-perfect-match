/**
 * Test-only stand-in for `node:sqlite`, which the jsdom test environment cannot
 * bundle. Route-level tests only match routes, so the database is never opened.
 */
export class DatabaseSync {
  constructor(_path: string) {
    throw new Error("node:sqlite is not available in the jsdom test environment");
  }
  exec(): void {
    throw new Error("node:sqlite is not available in the jsdom test environment");
  }
  prepare(): never {
    throw new Error("node:sqlite is not available in the jsdom test environment");
  }
}
