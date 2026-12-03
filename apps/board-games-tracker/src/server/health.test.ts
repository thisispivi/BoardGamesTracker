import { beforeEach, describe, expect, it, vi } from "vitest";

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: { execute } }));

import { databaseReachable } from "@/server/health";

/** Test time, moved a minute on before each test so no cached answer carries over. */
let clock = 1_000_000;

beforeEach(() => {
  execute.mockReset();
  execute.mockResolvedValue([]);
  clock += 60_000;
});

describe("databaseReachable", () => {
  it("answers a burst of probes with one database query", async () => {
    const answers = await Promise.all(
      Array.from({ length: 100 }, () => databaseReachable(clock)),
    );

    expect(answers.every(Boolean)).toBe(true);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("asks the database again once the answer is five seconds old", async () => {
    await databaseReachable(clock);
    await databaseReachable(clock + 4_999);
    expect(execute).toHaveBeenCalledTimes(1);

    await databaseReachable(clock + 5_000);
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("reports an outage on the next check", async () => {
    await databaseReachable(clock);
    execute.mockRejectedValue(new Error("connect ECONNREFUSED"));

    expect(await databaseReachable(clock + 5_000)).toBe(false);
  });
});
