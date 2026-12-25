import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { consumeRateLimit, getSession, saveProfilePicture } = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  getSession: vi.fn(),
  saveProfilePicture: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("@/server/logger", () => ({ log: vi.fn() }));
vi.mock("@/server/profile/picture", () => ({ saveProfilePicture }));
vi.mock("@/server/revalidate", () => ({ revalidateAllRoutes: vi.fn() }));
vi.mock("@/server/security/origin", () => ({
  hasTrustedOrigin: (request: Request) =>
    request.headers.get("origin") === "https://tracker.test",
}));
vi.mock("@/server/security/rateLimit", () => ({ consumeRateLimit }));
vi.mock("@/server/session", () => ({ getSession }));

import { POST } from "@/app/api/profile-picture/route";
import { maxProfilePictureBytes } from "@/core";

/**
 * Sends a picture to the route.
 *
 * @param body - Image bytes.
 * @param origin - Site the request claims to come from.
 * @returns The route's response.
 */
function upload(
  body: Uint8Array<ArrayBuffer> = new Uint8Array([1, 2, 3]),
  origin = "https://tracker.test",
): Promise<Response> {
  return POST(
    new NextRequest("https://tracker.test/api/profile-picture", {
      body,
      headers: { origin },
      method: "POST",
    }),
  );
}

describe("profile picture upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    consumeRateLimit.mockReturnValue(true);
    getSession.mockResolvedValue({ user: { id: "owner" } });
    saveProfilePicture.mockResolvedValue(true);
  });

  it("saves the bytes on the signed-in account", async () => {
    expect((await upload()).status).toBe(200);
    expect(saveProfilePicture).toHaveBeenCalledWith(
      "owner",
      Buffer.from([1, 2, 3]),
    );
  });

  it("refuses visitors, other sites, and too many uploads", async () => {
    getSession.mockResolvedValueOnce(null);
    expect((await upload()).status).toBe(401);
    expect((await upload(undefined, "https://evil.test")).status).toBe(403);
    consumeRateLimit.mockReturnValueOnce(false);
    expect((await upload()).status).toBe(429);
    expect(saveProfilePicture).not.toHaveBeenCalled();
  });

  it("refuses a body over the limit and one that is not an image", async () => {
    const large = await upload(new Uint8Array(maxProfilePictureBytes + 1));
    expect(large.status).toBe(413);
    expect(saveProfilePicture).not.toHaveBeenCalled();
    saveProfilePicture.mockResolvedValueOnce(false);
    expect((await upload()).status).toBe(400);
  });

  it("answers a failed save without its details", async () => {
    saveProfilePicture.mockRejectedValueOnce(new Error("secret detail"));
    const response = await upload();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "pictureFailed" });
  });
});
