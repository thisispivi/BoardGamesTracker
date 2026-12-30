import { File } from "node:buffer";

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  consumeRateLimit,
  getSession,
  getUserDataDocument,
  importUserDataDocument,
  parseUserData,
  serializeUserData,
} = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(() => true),
  getSession: vi.fn(),
  getUserDataDocument: vi.fn(),
  importUserDataDocument: vi.fn(),
  parseUserData: vi.fn(),
  serializeUserData: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env: {} }));
vi.mock("@/server/db", () => ({ db: {} }));
vi.mock("@/server/session", () => ({ getSession }));
vi.mock("@/server/userData/data", () => ({
  getUserDataDocument,
  importUserDataDocument,
}));
vi.mock("@/server/userData/formats", () => ({
  getExportMetadata: vi.fn(),
  parseUserData,
  serializeUserData,
}));
vi.mock("@/server/audit", () => ({ writeAuditEvent: vi.fn() }));
vi.mock("@/server/logger", () => ({ log: vi.fn() }));
vi.mock("@/server/security/origin", () => ({
  hasTrustedOrigin: (request: Request) =>
    request.headers.get("origin") === "https://tracker.test",
}));
vi.mock("@/server/security/rateLimit", () => ({ consumeRateLimit }));
vi.mock("@/server/revalidate", () => ({ revalidateAccountRoutes: vi.fn() }));

import { GET, POST } from "@/app/api/user-data/route";
import { maxPortableItems, maxUserDataBytes } from "@/core";
import { LibraryFullError } from "@/server/collection/capacity";
import { rateLimits } from "@/server/security/rateLimitPolicies";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("File", File);
  getSession.mockResolvedValue({ user: { id: "owner" } });
  parseUserData.mockResolvedValue({ items: [] });
  importUserDataDocument.mockResolvedValue({
    imported: 0,
    skipped: 0,
    submitted: 0,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Builds multipart bytes without requiring browser-specific FormData classes.
 *
 * @returns An authenticated same-origin portable-data upload.
 */
function upload(): NextRequest {
  return new NextRequest("https://tracker.test/api/user-data", {
    method: "POST",
    headers: {
      origin: "https://tracker.test",
      "content-type": "multipart/form-data; boundary=export",
    },
    body: '--export\r\nContent-Disposition: form-data; name="file"; filename="backup.json"\r\nContent-Type: application/json\r\n\r\n{}\r\n--export--\r\n',
  });
}

describe("user-data upload boundary", () => {
  it("requires a session before parsing any upload", async () => {
    getSession.mockResolvedValue(null);
    expect((await POST(upload())).status).toBe(401);
    expect(parseUserData).not.toHaveBeenCalled();
  });
  it("rejects a cross-origin upload", async () => {
    const request = upload();
    request.headers.set("origin", "https://attacker.test");
    expect((await POST(request)).status).toBe(403);
    expect(importUserDataDocument).not.toHaveBeenCalled();
  });
  it("stops an oversized stream despite a forged Content-Length", async () => {
    const cancel = vi.fn();
    const request = new NextRequest("https://tracker.test/api/user-data", {
      method: "POST",
      headers: { origin: "https://tracker.test", "content-length": "1" },
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(21 * 1024 * 1024));
        },
        cancel,
      }),
    });
    expect((await POST(request)).status).toBe(413);
    expect(cancel).toHaveBeenCalledOnce();
    expect(parseUserData).not.toHaveBeenCalled();
  });
  it("returns a deliberate client error for malformed multipart bytes", async () => {
    const request = upload();
    request.headers.set("content-type", "multipart/form-data");
    expect((await POST(request)).status).toBe(400);
  });
  it("allows two imports per account every ten minutes", async () => {
    await POST(upload());

    expect(consumeRateLimit).toHaveBeenCalledWith(
      "collectionImport:owner",
      rateLimits.collectionImport,
    );
  });
  it("refuses an import once the account's allowance is spent", async () => {
    consumeRateLimit.mockReturnValueOnce(false);

    expect((await POST(upload())).status).toBe(429);
    expect(importUserDataDocument).not.toHaveBeenCalled();
  });
  it("imports only into the authenticated account", async () => {
    expect((await POST(upload())).status).toBe(200);
    expect(importUserDataDocument).toHaveBeenCalledWith("owner", { items: [] });
  });
  it("reports a partial import with its submitted and skipped counts", async () => {
    importUserDataDocument.mockResolvedValueOnce({
      imported: 1,
      skipped: 1,
      submitted: 2,
    });

    const response = await POST(upload());

    expect(await response.json()).toEqual({
      imported: 1,
      skipped: 1,
      submitted: 2,
      success: true,
    });
  });
  it("distinguishes an unreadable export from a persistence failure", async () => {
    parseUserData.mockRejectedValueOnce(new Error("bad data"));
    expect((await POST(upload())).status).toBe(400);
    importUserDataDocument.mockRejectedValueOnce(new Error("database offline"));
    const failed = await POST(upload());
    expect(failed.status).toBe(500);
    expect(await failed.json()).toEqual({ error: "import_failed" });
  });
});

describe("user-data import into a full library", () => {
  it("says the library is full", async () => {
    importUserDataDocument.mockRejectedValueOnce(new LibraryFullError());
    const response = await POST(upload());
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "library_full" });
  });
});

describe("user-data export boundary", () => {
  it("refuses an export that could not be imported again", async () => {
    const request = () =>
      new NextRequest("https://tracker.test/api/user-data?format=json", {
        headers: { origin: "https://tracker.test" },
      });
    const exportedAt = "2026-07-18T12:00:00.000Z";

    getUserDataDocument.mockResolvedValueOnce({
      exportedAt,
      items: Array.from({ length: maxPortableItems + 1 }),
    });
    expect((await GET(request())).status).toBe(413);
    expect(serializeUserData).not.toHaveBeenCalled();

    getUserDataDocument.mockResolvedValueOnce({ exportedAt, items: [] });
    serializeUserData.mockResolvedValueOnce(
      new Uint8Array(maxUserDataBytes + 1),
    );
    expect((await GET(request())).status).toBe(413);
  });

  it("refuses an export started from another site", async () => {
    const request = new NextRequest(
      "https://tracker.test/api/user-data?format=json",
      { headers: { "sec-fetch-site": "cross-site" } },
    );
    expect((await GET(request)).status).toBe(403);
    expect(consumeRateLimit).not.toHaveBeenCalledWith(
      "userDataExport:owner",
      expect.anything(),
    );
    expect(getUserDataDocument).not.toHaveBeenCalled();
  });
});
