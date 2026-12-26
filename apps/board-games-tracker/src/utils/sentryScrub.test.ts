import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";

import { scrubSentryEvent } from "@/utils/sentryScrub";

describe("scrubSentryEvent", () => {
  it("removes user identity and sensitive request fields", () => {
    const event: ErrorEvent = {
      type: undefined,
      exception: { values: [{ type: "Error", value: "boom" }] },
      request: {
        url: "https://example.test/admin?token=secret#private",
        method: "POST",
        cookies: { session: "secret" },
        data: { password: "hunter2" },
        env: { REMOTE_ADDR: "192.0.2.1" },
        headers: { authorization: "Bearer secret", "user-agent": "test" },
        query_string: "token=secret",
      },
      user: { id: "1", email: "person@example.test" },
    };

    const scrubbed = scrubSentryEvent(event);

    expect(scrubbed.user).toBeUndefined();
    expect(scrubbed.request?.cookies).toBeUndefined();
    expect(scrubbed.request?.data).toBeUndefined();
    expect(scrubbed.request?.env).toBeUndefined();
    expect(scrubbed.request?.headers).toBeUndefined();
    expect(scrubbed.request?.query_string).toBeUndefined();
    expect(scrubbed.request?.url).toBe("https://example.test/admin");
    expect(scrubbed.exception).toEqual(event.exception);
  });

  it("leaves an event with no request untouched beyond the user field", () => {
    const event: ErrorEvent = {
      type: undefined,
      exception: { values: [{ type: "Error", value: "boom" }] },
    };

    const scrubbed = scrubSentryEvent(event);

    expect(scrubbed.user).toBeUndefined();
    expect(scrubbed.request).toBeUndefined();
    expect(scrubbed.exception).toEqual(event.exception);
  });

  it("strips secrets from relative request URLs", () => {
    const event: ErrorEvent = {
      type: undefined,
      request: { url: "/collection?invite=secret#dialog" },
    };

    expect(scrubSentryEvent(event).request?.url).toBe("/collection");
  });

  it("strips query data from navigation breadcrumbs", () => {
    const event: ErrorEvent = {
      type: undefined,
      breadcrumbs: [
        {
          category: "navigation",
          data: {
            from: "/login?token=secret",
            to: "https://example.test/reset-password?token=secret#form",
          },
        },
      ],
    };

    const breadcrumb = scrubSentryEvent(event).breadcrumbs?.[0];

    expect(breadcrumb?.data?.from).toBe("/login");
    expect(breadcrumb?.data?.to).toBe("https://example.test/reset-password");
  });

  it("removes bound query values, emails and tokens from text", () => {
    const event: ErrorEvent = {
      type: undefined,
      server_name: "my-laptop",
      transaction: "/share/share-token",
      message: "Could not open https://example.test/x?token=secret#form",
      exception: {
        values: [
          {
            type: "DrizzleQueryError",
            value:
              'Failed query: select "id" from "user" where "id" = $1\nparams: user-42,\nsecond line',
          },
          { type: "Error", value: "550 rejected <person@example.test>" },
        ],
      },
      contexts: {
        culture: { timezone: "Europe/Rome" },
        nextjs: { request_path: "/reset-password/reset-token?a=b" },
      },
      request: { url: "https://example.test/api/auth/reset-password/abc" },
    };

    const scrubbed = scrubSentryEvent(event);

    expect(scrubbed.server_name).toBeUndefined();
    expect(scrubbed.transaction).toBe("/share/[token]");
    expect(scrubbed.message).toBe("Could not open https://example.test/x");
    expect(scrubbed.exception?.values?.[0]?.value).toBe(
      'Failed query: select "id" from "user" where "id" = $1\nparams: [removed]',
    );
    expect(scrubbed.exception?.values?.[1]?.value).toBe(
      "550 rejected <[email]>",
    );
    expect(scrubbed.contexts?.culture).toBeUndefined();
    expect(scrubbed.contexts?.nextjs?.request_path).toBe(
      "/reset-password/[token]",
    );
    expect(scrubbed.request?.url).toBe(
      "https://example.test/api/auth/reset-password/[token]",
    );
  });

  it.each([
    [
      'invalid input syntax for type uuid: "Ann, "private" note"',
      "invalid input syntax for type uuid: [value]",
    ],
    [
      `Unexpected token 'A', ..."Ann's note"... is not valid JSON`,
      "Unexpected token 'A', [value]... is not valid JSON",
    ],
    [
      'violates unique constraint "user_email_unique"',
      'violates unique constraint "user_email_unique"',
    ],
  ])("removes the input an error quotes: %s", (value, reported) => {
    const event: ErrorEvent = {
      type: undefined,
      exception: { values: [{ type: "Error", value }] },
    };

    expect(scrubSentryEvent(event).exception?.values?.[0]?.value).toBe(
      reported,
    );
  });

  it("drops console breadcrumbs and what click breadcrumbs quote", () => {
    const event: ErrorEvent = {
      type: undefined,
      breadcrumbs: [
        { category: "console", message: '{"actorId":"user-42"}' },
        {
          category: "ui.click",
          message: 'div > button.card[aria-label="Private game"]',
        },
        {
          category: "http",
          data: { url: "https://example.test/s", "http.query": "?q=private" },
        },
      ],
    };

    expect(scrubSentryEvent(event).breadcrumbs).toEqual([
      { category: "ui.click", message: "div > button.card" },
      { category: "http", data: { url: "https://example.test/s" } },
    ]);
  });
});
