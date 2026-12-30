import { createHmac } from "node:crypto";

import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { env } = vi.hoisted(() => ({
  env: {
    BETTER_AUTH_SECRET: "test-secret-with-enough-length-0000000000",
    NEXT_PUBLIC_APP_URL: "https://board-games.example",
    NODE_ENV: "test",
  },
}));
vi.mock("@/env", () => ({ env }));

import { config, proxy } from "@/proxy";

const appOrigin = "https://board-games.example";

/**
 * Builds a POST to the application with the given headers.
 *
 * @param path - Application path the request targets.
 * @param headers - Headers sent with the request.
 * @returns A request as the proxy receives it.
 */
function post(path: string, headers: Record<string, string>): NextRequest {
  return new NextRequest(`${appOrigin}${path}`, {
    body: "0=%5B%5D",
    headers,
    method: "POST",
  });
}

describe("proxy", () => {
  it("refuses a Server Action post that carries no Origin header", async () => {
    const response = await proxy(
      post("/", {
        "content-type": "multipart/form-data; boundary=probe",
        "next-action": "7f00000000000000000000000000000000000000",
      }),
    );

    expect(response.status).toBe(403);
  });

  it("refuses a form post sent from another origin", async () => {
    const response = await proxy(
      post("/login", {
        "content-type": "application/x-www-form-urlencoded",
        origin: "https://attacker.example",
      }),
    );

    expect(response.status).toBe(403);
  });

  it("refuses a same-origin multipart post without a boundary", async () => {
    const response = await proxy(
      post("/", {
        "content-type": "multipart/form-data",
        origin: appOrigin,
      }),
    );

    expect(response.status).toBe(400);
  });

  it("refuses a multipart post with an empty boundary", async () => {
    const response = await proxy(
      post("/", {
        "content-type": "multipart/form-data; boundary=",
        origin: appOrigin,
      }),
    );

    expect(response.status).toBe(400);
  });

  it("lets a same-origin multipart post with a boundary through", async () => {
    const response = await proxy(
      post("/", {
        "content-type": 'multipart/form-data; boundary="----probe"',
        origin: appOrigin,
      }),
    );

    expect(response.status).toBe(200);
  });

  it("lets a Server Action from the application's own origin through", async () => {
    const response = await proxy(
      post("/login", {
        "content-type": "text/plain;charset=UTF-8",
        "next-action": "7f00000000000000000000000000000000000000",
        origin: appOrigin,
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "form-action 'self'",
    );
  });

  it("leaves API route posts to the origin checks in their handlers", async () => {
    const response = await proxy(
      post("/api/library", { "content-type": "application/json" }),
    );

    expect(response.status).toBe(200);
  });

  it("asks for HTTPS on its own host only, and only in production", async () => {
    const request = (): NextRequest => new NextRequest(`${appOrigin}/login`);
    expect(
      (await proxy(request())).headers.has("Strict-Transport-Security"),
    ).toBe(false);

    env.NODE_ENV = "production";
    const response = await proxy(request());
    env.NODE_ENV = "test";

    expect(response.headers.get("Strict-Transport-Security")).toBe(
      "max-age=63072000",
    );
  });

  it("does not change ordinary page requests", async () => {
    const response = await proxy(new NextRequest(`${appOrigin}/login`));

    expect(response.status).toBe(200);
  });

  it.each(["/play", "/admin/users"])(
    "sends an anonymous visitor on %s to the login page",
    async (path) => {
      const response = await proxy(new NextRequest(`${appOrigin}${path}`));

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(`${appOrigin}/login`);
    },
  );

  it.each(["/playground", "/administrator"])(
    "does not treat %s as a protected route",
    async (path) => {
      const response = await proxy(new NextRequest(`${appOrigin}${path}`));

      expect(response.status).toBe(200);
    },
  );

  it("rate-limits forged session cookies by client address", async () => {
    /**
     * Sends one page request carrying a fresh, unsigned session cookie.
     *
     * @returns The proxy's response.
     */
    function sendForgedCookie(): Promise<Response> {
      return proxy(
        new NextRequest(`${appOrigin}/login`, {
          headers: {
            cookie: `board_games_tracker.session_token=${crypto.randomUUID()}.forged`,
            "x-forwarded-for": "203.0.113.9",
          },
        }),
      );
    }

    for (let attempt = 0; attempt < 300; attempt += 1) {
      expect((await sendForgedCookie()).status).toBe(200);
    }
    expect((await sendForgedCookie()).status).toBe(429);
  });

  it("gives every spelling of one signed cookie the same bucket", async () => {
    const token = crypto.randomUUID();
    const signature = createHmac(
      "sha256",
      "test-secret-with-enough-length-0000000000",
    )
      .update(token)
      .digest("base64");

    for (let attempt = 0; attempt < 300; attempt += 1) {
      const response = await proxy(
        new NextRequest(`${appOrigin}/login`, {
          headers: {
            cookie: `board_games_tracker.session_token=${token}.${signature}`,
            "x-forwarded-for": `198.51.100.${attempt % 250}`,
          },
        }),
      );
      expect(response.status).toBe(200);
    }
    const variant = await proxy(
      new NextRequest(`${appOrigin}/login`, {
        headers: {
          cookie: `board_games_tracker.session_token=${token}.${signature}!`,
          "x-forwarded-for": "198.51.100.251",
        },
      }),
    );
    const exhausted = await proxy(
      new NextRequest(`${appOrigin}/login`, {
        headers: {
          cookie: `board_games_tracker.session_token=${token}.${signature}`,
          "x-forwarded-for": "198.51.100.252",
        },
      }),
    );

    expect(variant.status).toBe(200);
    expect(exhausted.status).toBe(429);
  });

  it.each([{ "next-router-prefetch": "1" }, { purpose: "prefetch" }])(
    "still rate-limits requests that claim to be prefetches: %o",
    (headers) => {
      expect(
        unstable_doesMiddlewareMatch({ config, headers, url: "/collection" }),
      ).toBe(true);
    },
  );

  it("limits the image optimizer per visitor", async () => {
    let status = 200;
    for (let attempt = 0; attempt <= 900; attempt += 1) {
      const response = await proxy(
        new NextRequest(`${appOrigin}/_next/image?url=x&n=${attempt}`, {
          headers: { "x-forwarded-for": "192.0.2.10" },
        }),
      );
      status = response.status;
    }
    expect(status).toBe(429);
  });

  it("does not count the optimizer's own cover reads against anyone", async () => {
    for (let attempt = 0; attempt <= 300; attempt += 1) {
      const response = await proxy(
        new NextRequest(`${appOrigin}/api/game-images/cover`, {
          headers: { "x-forwarded-for": "192.0.2.20" },
        }),
      );
      expect(response.status).toBe(200);
    }
  });

  it("limits one address however many signed cookies it holds", async () => {
    const statuses = new Set<number>();
    for (let attempt = 0; attempt <= 1_200; attempt += 1) {
      const token = `session${attempt}`;
      const signature = createHmac("sha256", env.BETTER_AUTH_SECRET)
        .update(token)
        .digest("base64");
      const response = await proxy(
        new NextRequest(`${appOrigin}/login`, {
          headers: {
            cookie: `board_games_tracker.session_token=${token}.${signature}`,
            "x-forwarded-for": "192.0.2.30",
          },
        }),
      );
      statuses.add(response.status);
    }
    expect([...statuses]).toEqual([200, 429]);
  });

  it("replaces a client address the visitor wrote", async () => {
    const response = await proxy(
      new NextRequest(`${appOrigin}/login`, {
        headers: {
          "x-client-ip": "1.1.1.1",
          "x-forwarded-for": "1.1.1.1, 192.0.2.40",
        },
      }),
    );
    expect(response.headers.get("x-middleware-request-x-client-ip")).toBe(
      "192.0.2.40",
    );
  });

  it("limits shared libraries more tightly than other pages", async () => {
    let status = 200;
    for (let attempt = 0; attempt <= 60; attempt += 1) {
      const response = await proxy(
        new NextRequest(`${appOrigin}/share/token`, {
          headers: { "x-forwarded-for": "192.0.2.50" },
        }),
      );
      status = response.status;
    }
    expect(status).toBe(429);
  });

  it("skips static assets and the health check", () => {
    for (const url of [
      "/_next/static/chunk.js",
      "/favicon.ico",
      "/api/health",
      "/api/user-data",
    ]) {
      expect(unstable_doesMiddlewareMatch({ config, url }), url).toBe(false);
    }
  });

  it.each([
    "/reset-password/token.png",
    "/share/token.svg",
    "/collection.webp",
    "/favicon.icon",
    "/api/healthy",
    "/api/user-data/other",
    "/_next/image?url=%2Fcover&w=64&q=75",
  ])("guards %s although it resembles an exempt path", (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
  });

  it("lets the browser contact only the application itself", async () => {
    const response = await proxy(
      new NextRequest("https://games.example.com/login"),
    );
    const policy = response.headers.get("Content-Security-Policy") ?? "";
    expect(policy).toContain("connect-src 'self';");
    expect(policy).not.toContain("geekdo");
  });
});
