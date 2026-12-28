import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  chooseCoverPicture,
  removeProfilePicture,
  requireUser,
  revalidateAllRoutes,
} = vi.hoisted(() => ({
  chooseCoverPicture: vi.fn(),
  removeProfilePicture: vi.fn(),
  requireUser: vi.fn(),
  revalidateAllRoutes: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/profile/picture", () => ({
  chooseCoverPicture,
  removeProfilePicture,
}));
vi.mock("@/server/revalidate", () => ({ revalidateAllRoutes }));
vi.mock("@/server/session", () => ({ requireUser }));

import {
  chooseCoverPictureAction,
  removeProfilePictureAction,
} from "@/server/actions/profile";

const itemId = "6f9f3a52-6a57-4c5e-9f0b-0f2b7f0f8a11";

/**
 * Builds the submitted choice of one collection entry.
 *
 * @param value - Identifier sent by the browser.
 * @returns The form data read by the action.
 */
function coverForm(value: string): FormData {
  const form = new FormData();
  form.set("itemId", value);
  return form;
}

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue({ user: { id: "owner" } });
});

describe("profile picture actions", () => {
  it("shows a cover chosen from the signed-in user's library", async () => {
    chooseCoverPicture.mockResolvedValue(true);

    await expect(chooseCoverPictureAction(coverForm(itemId))).resolves.toBe(
      true,
    );
    expect(chooseCoverPicture).toHaveBeenCalledWith("owner", itemId);
    expect(revalidateAllRoutes).toHaveBeenCalledOnce();
  });

  it("reports a cover that cannot be used without refreshing pages", async () => {
    chooseCoverPicture.mockResolvedValue(false);

    await expect(chooseCoverPictureAction(coverForm(itemId))).resolves.toBe(
      false,
    );
    expect(revalidateAllRoutes).not.toHaveBeenCalled();
  });

  it("refuses a malformed identifier before touching the picture", async () => {
    await expect(
      chooseCoverPictureAction(coverForm("someone-else")),
    ).rejects.toThrow();
    expect(chooseCoverPicture).not.toHaveBeenCalled();
  });

  it("refuses a visitor who is not signed in", async () => {
    requireUser.mockRejectedValue(new Error("signed out"));

    await expect(removeProfilePictureAction()).rejects.toThrow("signed out");
    expect(removeProfilePicture).not.toHaveBeenCalled();
  });

  it("removes the signed-in user's picture", async () => {
    await removeProfilePictureAction();

    expect(removeProfilePicture).toHaveBeenCalledWith("owner");
    expect(revalidateAllRoutes).toHaveBeenCalledOnce();
  });
});
