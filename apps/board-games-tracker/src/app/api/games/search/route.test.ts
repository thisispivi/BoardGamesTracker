import { beforeEach, describe, expect, it, vi } from "vitest";

const { consumeRateLimit, getSession, searchBoardGames } = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  getSession: vi.fn(),
  searchBoardGames: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/session", () => ({ getSession }));
vi.mock("@/server/security/rateLimit", () => ({ consumeRateLimit }));
vi.mock("@/server/discovery/search", () => ({ searchBoardGames }));
vi.mock("@/server/discovery/bggUrl", () => ({
  discoverBoardGameByUrl: vi.fn(),
}));
vi.mock("@/server/logger", () => ({ log: vi.fn() }));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

import { GET } from "@/app/api/games/search/route";
import { rateLimits } from "@/server/security/rateLimitPolicies";

/**
 * Builds a search request for the given query.
 *
 * @param query - Raw `q` parameter.
 * @returns A request for the search endpoint.
 */
function searchRequest(query: string): Request {
  return new Request(
    `https://tracker.test/api/games/search?q=${encodeURIComponent(query)}`,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getSession.mockResolvedValue({ user: { id: "owner" } });
  consumeRateLimit.mockReturnValue(true);
  searchBoardGames.mockResolvedValue([]);
});

describe("GET /api/games/search", () => {
  it("rejects a request without a session before searching", async () => {
    getSession.mockResolvedValue(null);

    const response = await GET(searchRequest("Catan"));

    expect(response.status).toBe(401);
    expect(consumeRateLimit).not.toHaveBeenCalled();
    expect(searchBoardGames).not.toHaveBeenCalled();
  });

  it("answers 429 once the caller's search budget is spent", async () => {
    consumeRateLimit.mockReturnValue(false);

    const response = await GET(searchRequest("Catan"));

    expect(response.status).toBe(429);
    expect(consumeRateLimit).toHaveBeenCalledWith(
      "search:owner",
      rateLimits.gameSearch,
    );
    expect(searchBoardGames).not.toHaveBeenCalled();
  });

  it("searches for a signed-in caller within budget", async () => {
    const response = await GET(searchRequest("Catan"));

    expect(response.status).toBe(200);
    expect(searchBoardGames).toHaveBeenCalledWith("Catan");
  });
});
