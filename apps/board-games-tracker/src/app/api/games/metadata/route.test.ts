import { beforeEach, describe, expect, it, vi } from "vitest";

const { consumeRateLimit, getSession, scrapeBggMetadata } = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  getSession: vi.fn(),
  scrapeBggMetadata: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/session", () => ({ getSession }));
vi.mock("@/server/security/rateLimit", () => ({ consumeRateLimit }));
vi.mock("@/server/bgg/scrape", () => ({ scrapeBggMetadata }));
vi.mock("@/server/logger", () => ({ log: vi.fn() }));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

import { GET } from "@/app/api/games/metadata/route";
import { rateLimits } from "@/server/security/rateLimitPolicies";

/**
 * Builds a metadata request for the given BGG id parameter.
 *
 * @param bggId - Raw `bggId` parameter.
 * @returns A request for the metadata endpoint.
 */
function metadataRequest(bggId: string): Request {
  return new Request(
    `https://tracker.test/api/games/metadata?bggId=${encodeURIComponent(bggId)}`,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getSession.mockResolvedValue({ user: { id: "owner" } });
  consumeRateLimit.mockReturnValue(true);
  scrapeBggMetadata.mockResolvedValue(new Map());
});

describe("GET /api/games/metadata", () => {
  it("rejects a request without a session before scraping", async () => {
    getSession.mockResolvedValue(null);

    const response = await GET(metadataRequest("13"));

    expect(response.status).toBe(401);
    expect(scrapeBggMetadata).not.toHaveBeenCalled();
  });

  it("answers 429 once the caller's metadata budget is spent", async () => {
    consumeRateLimit.mockReturnValue(false);

    const response = await GET(metadataRequest("13"));

    expect(response.status).toBe(429);
    expect(consumeRateLimit).toHaveBeenCalledWith(
      "metadata:owner",
      rateLimits.gameMetadata,
    );
    expect(scrapeBggMetadata).not.toHaveBeenCalled();
  });

  it("refuses an identifier outside the BGG range without scraping", async () => {
    const response = await GET(metadataRequest("0"));

    expect(response.status).toBe(400);
    expect(scrapeBggMetadata).not.toHaveBeenCalled();
  });
});
