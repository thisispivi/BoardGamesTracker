import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { scrapeBggMetadata } from "@/server/bgg/scrape";

/**
 * Builds the smallest public page markup the HTML parser accepts for one game.
 *
 * @param bggId - Identifier the page's canonical URL and title describe.
 * @param name - Title shown in the page's Open Graph metadata.
 * @returns Markup carrying the canonical URL, title, and one player count.
 */
function gamePage(bggId: number, name: string): string {
  return `<html><head>
    <meta property="og:url" content="https://boardgamegeek.com/boardgame/${bggId}/slug">
    <meta property="og:title" content="${name} (2004) | BoardGameGeek">
  </head><body><script>{"minplayers":"2","maxplayers":"5"}</script></body></html>`;
}

/**
 * Answers one request the way BoardGameGeek's public page would.
 *
 * @param status - HTTP status of the reply.
 * @param body - HTML body, empty for a redirect.
 * @param location - Redirect target header, when the status is a redirect.
 * @returns A response the scraper can consume.
 */
function htmlResponse(status: number, body = "", location?: string): Response {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      ...(location ? { location } : {}),
    },
  });
}

/**
 * Installs a fetch stub that answers the JSON API with an outage and pages by URL.
 *
 * @param pages - Replies keyed by the exact page URL requested.
 * @returns The stub, so a test can inspect which URLs were requested.
 */
function stubBggFetch(
  pages: Record<string, Response>,
): ReturnType<typeof vi.fn> {
  const fetchStub = vi.fn(async (input: URL | RequestInfo) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.startsWith("https://api.geekdo.com/")) {
      return new Response(null, { status: 503 });
    }
    return pages[url] ?? new Response(null, { status: 404 });
  });
  vi.stubGlobal("fetch", fetchStub);
  return fetchStub;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("scrapeBggMetadata", () => {
  it("follows BoardGameGeek's canonical redirect to the slugged page", async () => {
    const fetchStub = stubBggFetch({
      "https://boardgamegeek.com/boardgame/9209": htmlResponse(
        301,
        "",
        "/boardgame/9209/ticket-to-ride",
      ),
      "https://boardgamegeek.com/boardgame/9209/ticket-to-ride": htmlResponse(
        200,
        gamePage(9209, "Ticket to Ride"),
      ),
    });

    const metadata = await scrapeBggMetadata([9209]);

    expect(metadata.get(9209)?.name).toBe("Ticket to Ride");
    expect(fetchStub.mock.calls.map((call) => String(call[0]))).toContain(
      "https://boardgamegeek.com/boardgame/9209/ticket-to-ride",
    );
  });

  it("never requests a redirect that leaves BoardGameGeek", async () => {
    const fetchStub = stubBggFetch({
      "https://boardgamegeek.com/boardgame/13": htmlResponse(
        302,
        "",
        "https://boardgamegeek.com.evil.test/boardgame/13/catan",
      ),
    });

    expect((await scrapeBggMetadata([13])).has(13)).toBe(false);
    expect(fetchStub.mock.calls.map((call) => String(call[0]))).not.toContain(
      "https://boardgamegeek.com.evil.test/boardgame/13/catan",
    );
  });

  it("refuses a page that keeps on redirecting", async () => {
    const fetchStub = stubBggFetch({
      "https://boardgamegeek.com/boardgame/822": htmlResponse(
        301,
        "",
        "https://boardgamegeek.com/boardgame/822/carcassonne",
      ),
      "https://boardgamegeek.com/boardgame/822/carcassonne": htmlResponse(
        301,
        "",
        "https://boardgamegeek.com/boardgame/822/carcassonne-2",
      ),
    });

    expect((await scrapeBggMetadata([822])).has(822)).toBe(false);
    expect(fetchStub.mock.calls.map((call) => String(call[0]))).not.toContain(
      "https://boardgamegeek.com/boardgame/822/carcassonne-2",
    );
  });

  it("rejects a page whose canonical identity is another game", async () => {
    stubBggFetch({
      "https://boardgamegeek.com/boardgame/30549": htmlResponse(
        200,
        gamePage(13, "Catan"),
      ),
    });

    expect((await scrapeBggMetadata([30549])).has(30549)).toBe(false);
  });
});

describe("scrapeBggMetadata restraint", () => {
  it("does not ask again for a game BoardGameGeek does not know", async () => {
    const fetchStub = stubBggFetch({});

    await scrapeBggMetadata([4_000_001]);
    const requests = fetchStub.mock.calls.length;
    await scrapeBggMetadata([4_000_001]);

    expect(fetchStub).toHaveBeenCalledTimes(requests);
  });

  it("stops asking for a while once BoardGameGeek throttles it", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const fetchStub = vi.fn(async () => new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", fetchStub);

    await scrapeBggMetadata(
      Array.from({ length: 40 }, (_, index) => 4_100_000 + index),
    );
    expect(fetchStub).toHaveBeenCalledTimes(8);

    vi.resetModules();
    const copy = await import("@/server/bgg/scrape");
    await copy.scrapeBggMetadata([4_100_000]);
    expect(fetchStub).toHaveBeenCalledTimes(8);

    vi.setSystemTime(Date.now() + 61_000);
    await scrapeBggMetadata([4_100_000]);
    expect(fetchStub.mock.calls.length).toBeGreaterThan(8);
    vi.useRealTimers();
  });
});

describe("scrapeBggMetadata time budget", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts no batch once the budget has run out", async () => {
    vi.useFakeTimers({
      now: Date.now() + 10 * 60_000,
      toFake: ["Date"],
    });
    const fetchStub = vi.fn(async () => {
      vi.setSystemTime(Date.now() + 61_000);
      return new Response(null, { status: 503 });
    });
    vi.stubGlobal("fetch", fetchStub);

    const metadata = await scrapeBggMetadata(
      [910_001, 910_002, 910_003, 910_004, 910_005],
      Date.now() + 60_000,
    );

    expect(metadata.size).toBe(0);
    const requestedIds = new Set(
      fetchStub.mock.calls.map(
        (call: unknown[]) =>
          String(call[0]).match(/(?:objectid=|boardgame\/)(\d+)/)?.[1],
      ),
    );
    expect(requestedIds).toEqual(
      new Set(["910001", "910002", "910003", "910004"]),
    );
  });
});
