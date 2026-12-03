import { beforeEach, describe, expect, it, vi } from "vitest";

const { getAuthSession, deleteSessions } = vi.hoisted(() => ({
  deleteSessions: vi.fn(),
  getAuthSession: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@/server/auth", () => ({
  auth: { api: { getSession: getAuthSession } },
}));
vi.mock("@/server/db", () => ({
  db: { delete: () => ({ where: deleteSessions }) },
}));
vi.mock("@/server/logger", () => ({ log: vi.fn() }));

import { getSession, requireUser } from "@/server/session";

/**
 * Builds the session Better Auth would resolve for one account.
 *
 * @param userId - Account the session belongs to.
 * @param banned - Whether the account is banned without an expiry.
 * @returns A session shaped like Better Auth's answer.
 */
function activeSession(userId: string, banned = false): object {
  return {
    session: { id: `session-${userId}` },
    user: { banExpires: null, banned, id: userId, role: "user" },
  };
}

beforeEach(() => {
  getAuthSession.mockReset();
  deleteSessions.mockReset();
});

describe("getSession", () => {
  it("treats an account past 600 requests a minute as signed out", async () => {
    getAuthSession.mockResolvedValue(activeSession("busy"));

    for (let request = 0; request < 600; request += 1) {
      expect(await getSession()).not.toBeNull();
    }

    expect(await getSession()).toBeNull();
    await expect(requireUser()).rejects.toThrow("redirect:/login");
  });

  it("keeps each account's allowance separate", async () => {
    getAuthSession.mockResolvedValue(activeSession("calm"));

    expect(await getSession()).not.toBeNull();
  });

  it("signs out a banned account and deletes its sessions", async () => {
    getAuthSession.mockResolvedValue(activeSession("banned", true));

    expect(await getSession()).toBeNull();
    expect(deleteSessions).toHaveBeenCalledOnce();
  });
});
