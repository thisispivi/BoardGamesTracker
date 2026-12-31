import messages from "@messages/en.json";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { clearLibraryAction, refresh } = vi.hoisted(() => ({
  clearLibraryAction: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  unstable_rethrow: vi.fn(),
  useRouter: () => ({ refresh }),
}));
vi.mock("@/server/actions/collection", () => ({ clearLibraryAction }));

import { ClearLibraryCard } from "@/components/organisms/ClearLibraryCard/ClearLibraryCard";
import { clearCollectionConfirmation } from "@/core";

/**
 * Opens the confirmation of a card and types into it.
 *
 * @param library - Section the card clears.
 * @param opener - Name of the button that opens the confirmation.
 * @param text - Text typed as confirmation.
 * @returns The button that deletes everything.
 */
function openAndType(
  library: "collection" | "wishlist",
  opener: string,
  text: string,
): HTMLElement {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ClearLibraryCard library={library} />
    </NextIntlClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: opener }));
  fireEvent.change(screen.getByLabelText(messages.clear.confirmation), {
    target: { value: text },
  });
  return screen.getByRole("button", { name: messages.clear.deleteAll });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ClearLibraryCard", () => {
  it("stays locked until the exact confirmation is typed", () => {
    const remove = openAndType(
      "collection",
      messages.clear.title,
      clearCollectionConfirmation.slice(0, -1),
    );

    fireEvent.click(remove);

    expect(remove).toBeDisabled();
    expect(clearLibraryAction).not.toHaveBeenCalled();
  });

  it.each([
    ["collection", messages.clear.title],
    ["wishlist", messages.clear.wishlistTitle],
  ] as const)("clears only the %s and closes", async (library, opener) => {
    clearLibraryAction.mockResolvedValue({ message: "Done", success: true });

    fireEvent.click(openAndType(library, opener, clearCollectionConfirmation));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const sent: FormData = clearLibraryAction.mock.calls[0]?.[1];
    expect(Object.fromEntries(sent)).toEqual({
      confirmation: clearCollectionConfirmation,
      library,
    });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("stays open when nothing was deleted", async () => {
    clearLibraryAction.mockRejectedValue(new TypeError("offline"));

    fireEvent.click(
      openAndType(
        "collection",
        messages.clear.title,
        clearCollectionConfirmation,
      ),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: messages.clear.deleteAll }),
      ).toBeEnabled(),
    );
    expect(clearLibraryAction).toHaveBeenCalledOnce();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });
});
