import { beforeEach, describe, expect, it, vi } from "vitest";

import { toSourceFrame } from "@/utils/sourceFrame";

const findSourceMap = vi.hoisted(() => vi.fn());

vi.mock("node:module", () => ({ default: { findSourceMap }, findSourceMap }));

describe("toSourceFrame", () => {
  const frame = { filename: "/app/.next/chunk.js", lineno: 1, colno: 76 };

  beforeEach(() => {
    findSourceMap.mockReset();
  });

  it("points a compiled frame at its source line", () => {
    findSourceMap.mockReturnValue({
      findOrigin: () => ({
        fileName: "../../../apps/board-games-tracker/src/app/page.tsx",
        lineNumber: 3,
        columnNumber: 8,
      }),
    });

    expect(toSourceFrame(frame)).toEqual({
      filename: "apps/board-games-tracker/src/app/page.tsx",
      in_app: true,
      lineno: 3,
      colno: 8,
    });
  });

  it("keeps a frame that has no source map", () => {
    findSourceMap.mockReturnValue(undefined);

    expect(toSourceFrame(frame)).toEqual(frame);
  });
});
