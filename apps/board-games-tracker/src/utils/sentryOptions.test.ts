import { describe, expect, it } from "vitest";

import { createSentryOptions } from "@/utils/sentryOptions";

describe("createSentryOptions", () => {
  it("keeps only Bugsink-supported error signalling enabled", () => {
    const options = createSentryOptions(
      "https://public@example.test/1",
      "staging",
      "release-123",
      "server",
    );

    expect(options).toMatchObject({
      dsn: "https://public@example.test/1",
      environment: "staging",
      release: "release-123",
      attachStacktrace: true,
      dataCollection: {
        cookies: false,
        httpBodies: [],
        httpHeaders: false,
        stackFrameVariables: false,
        urlQueryParams: false,
        userInfo: false,
      },
      ignoreErrors: expect.arrayContaining([
        "Failed to parse body as FormData.",
      ]),
      sendClientReports: false,
      tracesSampleRate: 0,
      initialScope: {
        tags: {
          application: "board-games-tracker",
          runtime: "server",
        },
      },
    });
    expect(options.beforeSend).toBeTypeOf("function");
    expect(options.enabled).toBe(true);
  });

  it.each(["development", "test"])("never reports from %s", (environment) => {
    const options = createSentryOptions(
      "https://public@example.test/1",
      environment,
      undefined,
      "browser",
    );

    expect(options.enabled).toBe(false);
  });
});
