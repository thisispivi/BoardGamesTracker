import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { consumeRateLimit } from "@/server/security/rateLimit";

describe("consumeRateLimit", () => {
  it("rejects requests after a fixed-window allowance is exhausted", () => {
    const key = `test:${crypto.randomUUID()}`;

    expect(consumeRateLimit(key, { limit: 2, windowMs: 60_000 })).toBe(true);
    expect(consumeRateLimit(key, { limit: 2, windowMs: 60_000 })).toBe(true);
    expect(consumeRateLimit(key, { limit: 2, windowMs: 60_000 })).toBe(false);
  });

  it("shares one allowance between copies of the module", async () => {
    const key = `copies:${crypto.randomUUID()}`;
    expect(consumeRateLimit(key, { limit: 1, windowMs: 60_000 })).toBe(true);

    vi.resetModules();
    const copy = await import("@/server/security/rateLimit");

    expect(copy.consumeRateLimit(key, { limit: 1, windowMs: 60_000 })).toBe(
      false,
    );
  });

  it("keeps an exhausted counter when another namespace floods the limiter", () => {
    const victim = `victim:${crypto.randomUUID()}`;
    expect(consumeRateLimit(victim, { limit: 1, windowMs: 60_000 })).toBe(true);
    expect(consumeRateLimit(victim, { limit: 1, windowMs: 60_000 })).toBe(
      false,
    );

    for (let index = 0; index < 10_001; index += 1) {
      consumeRateLimit(`flood:${index}`, { limit: 1, windowMs: 60_000 });
    }

    expect(consumeRateLimit(victim, { limit: 1, windowMs: 60_000 })).toBe(
      false,
    );
  });

  it("keeps a used counter when its own namespace is flooded with new keys", () => {
    const victim = "crowded:victim";
    expect(consumeRateLimit(victim, { limit: 1, windowMs: 60_000 })).toBe(true);
    expect(consumeRateLimit(victim, { limit: 1, windowMs: 60_000 })).toBe(
      false,
    );

    for (let index = 0; index < 10_000; index += 1) {
      consumeRateLimit(`crowded:${index}`, { limit: 1, windowMs: 60_000 });
    }

    expect(consumeRateLimit(victim, { limit: 1, windowMs: 60_000 })).toBe(
      false,
    );
    expect(consumeRateLimit("crowded:0", { limit: 1, windowMs: 60_000 })).toBe(
      true,
    );
  });
});
