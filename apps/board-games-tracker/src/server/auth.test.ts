import { createHash, createHmac } from "node:crypto";

import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const { clearAuditAddresses, consumeRateLimit, writeAuditEvent } = vi.hoisted(
  () => ({
    clearAuditAddresses: vi.fn(),
    consumeRateLimit: vi.fn<(key: string) => boolean>(() => true),
    writeAuditEvent: vi.fn(),
  }),
);

vi.mock("server-only", () => ({}));
vi.mock("@/server/security/rateLimit", () => ({ consumeRateLimit }));
vi.mock("@/server/audit", () => ({ clearAuditAddresses, writeAuditEvent }));
vi.mock("@/server/mail/authMail", () => ({ sendAuthActionMail: vi.fn() }));
vi.mock("@/server/db", async () => ({
  db: (await import("@/test/database")).testDb,
}));
vi.mock("@/server/logger", () => ({ log: vi.fn() }));
vi.mock("@/env", () => ({
  env: {
    ADMIN_EMAIL: "admin@example.com",
    BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters",
    BETTER_AUTH_URL: "http://localhost:3000",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NODE_ENV: "test",
    ALLOW_SIGN_UP: false,
  },
}));

import { eq } from "drizzle-orm";

import { auth } from "@/server/auth";
import { user, verification } from "@/server/db/schema";
import { rateLimits } from "@/server/security/rateLimitPolicies";
import { setupTestDatabase, testDb } from "@/test/database";

const breachedPassword = "breached-password-long";
const breachedHash = createHash("sha1")
  .update(breachedPassword)
  .digest("hex")
  .toUpperCase();
const realFetch = globalThis.fetch;
/**
 * Answers Have I Been Pwned range queries locally, listing only the test's
 * breached password, and passes every other request through.
 *
 * @param input - The requested resource.
 * @param init - The request options.
 * @returns The stubbed range response or the real fetch result.
 */
function pwnedFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname !== "api.pwnedpasswords.com") return realFetch(input, init);
  const isBreachedRange = url.pathname.endsWith(breachedHash.slice(0, 5));
  return Promise.resolve(
    new Response(isBreachedRange ? `${breachedHash.slice(5)}:42\r\n` : "", {
      headers: { "content-type": "text/plain" },
    }),
  );
}

setupTestDatabase();
beforeEach(() => {
  vi.stubGlobal("fetch", pwnedFetch);
});

let cookie = "";
beforeAll(async () => {
  vi.stubGlobal("fetch", pwnedFetch);
  const response = await auth.handler(
    authRequest("sign-up/email", {
      name: "Administrator",
      email: "admin@example.com",
      password: "test-password-long-enough",
    }),
  );
  if (!response.ok) throw new Error(`Sign-up failed: ${response.status}`);
  cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
});

/**
 * Builds a same-origin Better Auth request with the bootstrap session if present.
 *
 * @param path - Authentication endpoint under the standard application base path.
 * @param body - JSON request fields supplied by the test visitor.
 * @returns A request handled by the installed Better Auth implementation.
 */
function authRequest(
  path: string,
  body: Partial<Record<string, string>>,
): Request {
  return new Request(`http://localhost:3000/api/auth/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      cookie,
    },
    body: JSON.stringify(body),
  });
}

describe("authentication policy", () => {
  it("bootstraps one administrator and closes further registration", async () => {
    expect(await testDb.select({ role: user.role }).from(user)).toEqual([
      { role: "admin" },
    ]);
    const response = await auth.handler(
      authRequest("sign-up/email", {
        name: "Other",
        email: "other@example.com",
        password: "another-long-password",
      }),
    );
    expect(response.ok).toBe(false);
    expect(await testDb.select().from(user)).toHaveLength(1);
  });
  it("answers every address alike while registration is closed", async () => {
    for (const email of ["admin@example.com", "other@example.com"]) {
      await expect(
        auth.api.signUpEmail({
          body: { name: "Other", email, password: "another-long-password" },
        }),
      ).rejects.toMatchObject({
        body: { code: "SIGN_UP_DISABLED" },
        statusCode: 403,
      });
    }
  });
  it("blocks the alternate admin API even for an authenticated administrator", async () => {
    const response = await auth.handler(
      authRequest("admin/set-role", { userId: "another-user", role: "admin" }),
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "USE_ADMIN_CONSOLE" });
  });
  it("prevents the bootstrap administrator from deleting its own account", async () => {
    const response = await auth.handler(
      authRequest("delete-user", { password: "test-password-long-enough" }),
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      code: "ADMIN_DELETION_REQUIRES_DEMOTION",
    });
    expect(await testDb.select().from(user)).toHaveLength(1);
  });
  it("clears a member's audit addresses when they delete their account", async () => {
    const [leaving] = await testDb
      .insert(user)
      .values({ email: "leaving@example.com", id: "leaving", name: "Leaving" })
      .returning();
    if (!leaving) throw new Error("The account was not stored.");

    await auth.options.user.deleteUser.beforeDelete(leaving);

    expect(clearAuditAddresses).toHaveBeenCalledExactlyOnceWith("leaving");
    await testDb.delete(user).where(eq(user.id, "leaving"));
  });
  it("refuses an email change while mail delivery is not configured", async () => {
    const response = await auth.handler(
      authRequest("change-email", { newEmail: "someone-else@example.com" }),
    );

    expect(response.ok).toBe(false);
    expect(
      await testDb
        .select({ email: user.email })
        .from(user)
        .where(eq(user.name, "Administrator")),
    ).toEqual([{ email: "admin@example.com" }]);
  });

  it("does not promote an unverified ADMIN_EMAIL sign-up when mail is off", async () => {
    vi.resetModules();
    vi.doMock("@/server/db", () => ({ db: testDb }));
    vi.doMock("@/env", () => ({
      env: {
        ADMIN_EMAIL: "owner@example.com",
        ALLOW_SIGN_UP: true,
        BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters",
        BETTER_AUTH_URL: "http://localhost:3000",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        NODE_ENV: "test",
      },
    }));
    const { auth: openAuth } = await import("@/server/auth");

    const response = await openAuth.handler(
      authRequest("sign-up/email", {
        name: "Impostor",
        email: "OWNER@example.com",
        password: "impostor-password-long",
      }),
    );

    expect(response.status).toBe(200);
    expect(
      await testDb
        .select({ role: user.role })
        .from(user)
        .where(eq(user.email, "owner@example.com")),
    ).toEqual([{ role: "user" }]);
  });

  it("refuses a password found in known breaches", async () => {
    const response = await auth.handler(
      authRequest("change-password", {
        currentPassword: "test-password-long-enough",
        newPassword: breachedPassword,
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "PASSWORD_COMPROMISED",
    });
  });

  it("limits sign-in attempts per account, whatever address they come from", async () => {
    consumeRateLimit.mockImplementationOnce(
      (key: string) => !key.startsWith("signInAccount:"),
    );

    const response = await auth.handler(
      authRequest("sign-in/email", {
        email: " Admin@Example.com ",
        password: "test-password-long-enough",
      }),
    );

    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({
      code: "ACCOUNT_RATE_LIMITED",
    });
    expect(consumeRateLimit).toHaveBeenCalledWith(
      expect.stringMatching(/^signInAccount:admin@example\.com:/),
      rateLimits.signInAccount,
    );
  });

  it("promotes ADMIN_EMAIL only after a reset through the emailed link", async () => {
    vi.resetModules();
    vi.doMock("@/server/db", () => ({ db: testDb }));
    vi.doMock("@/env", () => ({
      env: {
        ADMIN_EMAIL: "keeper@example.com",
        ALLOW_SIGN_UP: false,
        BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters",
        BETTER_AUTH_URL: "http://localhost:3000",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        NODE_ENV: "test",
        SMTP_FROM_EMAIL: "mail@example.com",
        SMTP_HOST: "smtp.example.com",
      },
    }));
    const { auth: mailAuth } = await import("@/server/auth");
    await testDb.insert(user).values([
      { id: "keeper", name: "Keeper", email: "keeper@example.com" },
      { id: "stranger", name: "Stranger", email: "stranger@example.com" },
    ]);
    const onPasswordReset = mailAuth.options.emailAndPassword.onPasswordReset;

    await onPasswordReset?.({
      user: { id: "stranger", email: "stranger@example.com" },
    });
    await onPasswordReset?.({
      user: { id: "keeper", email: "Keeper@example.com" },
    });

    expect(
      await testDb
        .select({ id: user.id, role: user.role })
        .from(user)
        .where(eq(user.name, "Keeper")),
    ).toEqual([{ id: "keeper", role: "admin" }]);
    expect(
      await testDb
        .select({ role: user.role })
        .from(user)
        .where(eq(user.id, "stranger")),
    ).toEqual([{ role: "user" }]);
    expect(
      writeAuditEvent.mock.calls.map(([event]) => [
        event.action,
        event.targetId,
      ]),
    ).toEqual([
      ["auth.password_reset_completed", "stranger"],
      ["auth.password_reset_completed", "keeper"],
      ["auth.admin_email_promoted", "keeper"],
    ]);

    await testDb.insert(verification).values({
      expiresAt: new Date(Date.now() + 60_000),
      id: "old-link",
      identifier: "reset-password:old-link",
      value: "stranger",
    });
    const { internalAdapter } = await mailAuth.$context;
    await internalAdapter.updateUser("stranger", {
      email: "moved@example.com",
    });
    expect(await testDb.select().from(verification)).toEqual([]);

    const squatter = await internalAdapter.createSession("stranger");
    const signature = createHmac(
      "sha256",
      "test-only-secret-with-at-least-32-characters",
    )
      .update(squatter.token)
      .digest("base64");
    const request = authRequest("change-email", {
      newEmail: "elsewhere@example.com",
    });
    request.headers.set(
      "cookie",
      `board_games_tracker.session_token=${encodeURIComponent(`${squatter.token}.${signature}`)}`,
    );
    const response = await mailAuth.handler(request);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "EMAIL_NOT_VERIFIED" });
  });

  it.each([
    { name: "x".repeat(81) },
    { image: "https://attacker.example/pixel.png" },
  ])(
    "refuses a profile the application could not have written",
    async (body) => {
      const response = await auth.handler(authRequest("update-user", body));
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: "INVALID_PROFILE" });
    },
  );

  it("saves a valid new name", async () => {
    const response = await auth.handler(
      authRequest("update-user", { name: "Renamed" }),
    );
    expect(response.status).toBe(200);
  });

  it("refuses a first account while ADMIN_EMAIL is unset", async () => {
    await testDb.delete(user);
    vi.resetModules();
    vi.doMock("@/server/db", () => ({ db: testDb }));
    vi.doMock("@/env", () => ({
      env: {
        ALLOW_SIGN_UP: true,
        BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters",
        BETTER_AUTH_URL: "http://localhost:3000",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        NODE_ENV: "test",
      },
    }));
    const { auth: unclaimedAuth } = await import("@/server/auth");

    await expect(
      unclaimedAuth.api.signUpEmail({
        body: {
          name: "Visitor",
          email: "visitor@example.com",
          password: "visitor-password-long",
        },
      }),
    ).rejects.toMatchObject({ body: { code: "SIGN_UP_DISABLED" } });
    expect(await testDb.select().from(user)).toHaveLength(0);
  });

  it("lets only ADMIN_EMAIL create the first account", async () => {
    await testDb.delete(user);
    vi.resetModules();
    vi.doMock("@/server/db", () => ({ db: testDb }));
    vi.doMock("@/env", () => ({
      env: {
        ADMIN_EMAIL: "owner@example.com",
        ALLOW_SIGN_UP: false,
        BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters",
        BETTER_AUTH_URL: "http://localhost:3000",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        NODE_ENV: "test",
      },
    }));
    const { auth: freshAuth } = await import("@/server/auth");

    const squatter = await freshAuth.handler(
      authRequest("sign-up/email", {
        name: "Squatter",
        email: "squatter@example.com",
        password: "squatter-password-long",
      }),
    );
    const owner = await freshAuth.handler(
      authRequest("sign-up/email", {
        name: "Owner",
        email: "Owner@example.com",
        password: "owner-password-long-enough",
      }),
    );

    expect(squatter.ok).toBe(false);
    expect(owner.status).toBe(200);
    expect(await testDb.select({ role: user.role }).from(user)).toEqual([
      { role: "admin" },
    ]);
  });
});
