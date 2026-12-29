import messages from "@messages/en.json";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AddGameDialog } from "@/components/organisms/AddGameDialog/AddGameDialog";

const { addGameAction } = vi.hoisted(() => ({ addGameAction: vi.fn() }));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/server/actions/collection", () => ({
  addGameAction,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("AddGameDialog", () => {
  it("starts a debounced search after three characters without a button", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(() => new Promise<Response>(() => undefined));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AddGameDialog currency="EUR" />
      </NextIntlClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Add a game" }));
    expect(screen.queryByRole("button", { name: "Search" })).toBeNull();
    const input = screen.getByPlaceholderText("Game title or BGG URL");

    fireEvent.change(input, { target: { value: "Wi" } });
    await act(async () => void vi.advanceTimersByTime(500));
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "Win" } });
    await act(async () => void vi.advanceTimersByTime(599));
    expect(fetchMock).not.toHaveBeenCalled();
    await act(async () => void vi.advanceTimersByTime(1));
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/games/search?q=Win",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("keeps the chosen game and price when the server cannot be reached", async () => {
    addGameAction.mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        Promise.resolve(
          Response.json(
            url.startsWith("/api/games/search")
              ? {
                  results: [
                    {
                      bggId: 266192,
                      bggUrl: "https://boardgamegeek.com/boardgame/266192",
                      imageUrl: null,
                      isExpansion: false,
                      name: "Wingspan",
                      selectionToken: "token",
                      yearPublished: 2019,
                    },
                  ],
                }
              : { metadata: null },
          ),
        ),
      ),
    );
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AddGameDialog currency="EUR" />
      </NextIntlClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Add a game" }));
    fireEvent.change(screen.getByPlaceholderText("Game title or BGG URL"), {
      target: { value: "Wingspan" },
    });
    fireEvent.click(
      await screen.findByRole(
        "button",
        { name: /Wingspan/ },
        { timeout: 3000 },
      ),
    );
    const price = await screen.findByRole("spinbutton");
    fireEvent.change(price, { target: { value: "45" } });
    fireEvent.click(screen.getByRole("button", { name: "Add to collection" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(messages.common.requestFailed),
    );
    expect(addGameAction).toHaveBeenCalledOnce();
    expect(price).toHaveValue(45);
  });
});
