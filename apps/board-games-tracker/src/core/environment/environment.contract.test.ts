import { describe, expect, it } from "vitest";

import {
  appOriginSchema,
  authSecretSchema,
  databaseUrlSchema,
  httpEndpointSchema,
} from "@/core";

describe("authentication secret", () => {
  it.each(["replace-with-at-least-32-random-characters", "a".repeat(31), ""])(
    "rejects a public or short value: %j",
    (value) => {
      expect(authSecretSchema.safeParse(value).success).toBe(false);
    },
  );
  it("accepts a generated value", () => {
    expect(
      authSecretSchema.safeParse("0123456789abcdef".repeat(4)).success,
    ).toBe(true);
  });
});

describe("environment URLs", () => {
  it("normalizes trailing slashes and default ports before links are built", () => {
    expect(appOriginSchema.parse("https://example.com:443/")).toBe(
      "https://example.com",
    );
    expect(appOriginSchema.parse("http://localhost:12500/")).toBe(
      "http://localhost:12500",
    );
  });
  it.each([
    "ftp://example.com",
    "https://user:secret@example.com",
    "https://example.com/app",
    "https://example.com/?token=secret",
    "https://example.com/#fragment",
  ])("rejects an unusable application origin: %s", (url) => {
    expect(appOriginSchema.safeParse(url).success).toBe(false);
  });
  it.each(["localhost:12500", "", "not a url"])(
    "rejects text that is not a URL without throwing: %j",
    (value) => {
      expect(appOriginSchema.safeParse(value).success).toBe(false);
      expect(httpEndpointSchema.safeParse(value).success).toBe(false);
    },
  );
  it("rejects a database setting that is not a URL without throwing", () => {
    expect(databaseUrlSchema.safeParse("board_games_tracker").success).toBe(
      false,
    );
  });
  it("accepts private HTTP services but requires PostgreSQL for persistence", () => {
    expect(httpEndpointSchema.safeParse("http://searxng:8080").success).toBe(
      true,
    );
    expect(
      databaseUrlSchema.safeParse(
        "postgresql://user:password@database:5432/app",
      ).success,
    ).toBe(true);
    expect(
      databaseUrlSchema.safeParse("https://database.example.com").success,
    ).toBe(false);
  });
});
