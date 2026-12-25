import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useHashValue } from "@/hooks/useHashValue";

const tabs = ["games", "money"] as const;

describe("useHashValue", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/stats");
  });

  it("opens the tab named in the address", () => {
    window.history.replaceState(null, "", "/stats#money");
    const { result } = renderHook(() => useHashValue(tabs, "games"));
    expect(result.current[0]).toBe("money");
  });

  it("falls back for an unknown fragment", () => {
    window.history.replaceState(null, "", "/stats#nope");
    const { result } = renderHook(() => useHashValue(tabs, "games"));
    expect(result.current[0]).toBe("games");
  });

  it("writes the picked tab without adding a history entry", () => {
    const { result } = renderHook(() => useHashValue(tabs, "games"));
    const entries = window.history.length;
    act(() => result.current[1]("money"));
    expect(result.current[0]).toBe("money");
    expect(window.location.hash).toBe("#money");
    expect(window.history.length).toBe(entries);
  });

  it("passes no history state, so Next.js keeps the tab when the page refreshes", () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    const { result } = renderHook(() => useHashValue(tabs, "games"));

    act(() => result.current[1]("money"));

    expect(replaceState).toHaveBeenLastCalledWith(null, "", "#money");
    replaceState.mockRestore();
  });
});
