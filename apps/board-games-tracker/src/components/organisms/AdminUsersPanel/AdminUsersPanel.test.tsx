import messages from "@messages/en.json";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminUsersPanel } from "@/components/organisms/AdminUsersPanel/AdminUsersPanel";
import type { AdminUser } from "@/core";

const { getAdminUsersPageAction, toastError, updateUserRoleAction } =
  vi.hoisted(() => ({
    getAdminUsersPageAction: vi.fn(),
    toastError: vi.fn(),
    updateUserRoleAction: vi.fn(),
  }));

vi.mock("@/server/actions/admin", () => ({
  createPasswordResetLinkAction: vi.fn(),
  deleteUserAction: vi.fn(),
  getAdminUsersPageAction,
  toggleUserBanAction: vi.fn(),
  updateUserRoleAction,
}));
vi.mock("sonner", () => ({ toast: { error: toastError, success: vi.fn() } }));

const member: AdminUser = {
  banned: false,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  email: "alex@example.com",
  id: "member",
  name: "Alex",
  role: "user",
};

/**
 * Renders the panel with one member on the second of three pages.
 */
function renderPanel(): void {
  render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <AdminUsersPanel
        actorId="actor"
        initialPage={{ page: 2, pages: 3, users: [member] }}
      />
    </NextIntlClientProvider>,
  );
}

/**
 * Asks for the role change and accepts the question it raises.
 */
function confirmRoleChange(): void {
  fireEvent.click(screen.getByRole("button", { name: "Make administrator" }));
  expect(updateUserRoleAction).not.toHaveBeenCalled();
  fireEvent.click(
    within(screen.getByRole("alertdialog")).getByRole("button", {
      name: "Make administrator",
    }),
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AdminUsersPanel", () => {
  it("reloads the current page after an account changes", async () => {
    updateUserRoleAction.mockResolvedValue(undefined);
    getAdminUsersPageAction.mockResolvedValue({
      page: 2,
      pages: 3,
      users: [{ ...member, role: "admin" }],
    });
    renderPanel();

    confirmRoleChange();

    expect(await screen.findByText("Administrator")).toBeInTheDocument();
    expect(getAdminUsersPageAction).toHaveBeenCalledWith(2, "");
  });

  it("keeps the list and reports a change that fails", async () => {
    updateUserRoleAction.mockRejectedValue(new Error("offline"));
    renderPanel();

    confirmRoleChange();

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "The account could not be changed. Try again.",
      ),
    );
    expect(screen.getByText("alex@example.com")).toBeInTheDocument();
  });
});
