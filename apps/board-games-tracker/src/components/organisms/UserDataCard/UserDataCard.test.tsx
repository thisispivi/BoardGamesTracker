import messages from "@messages/en.json";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { refresh, toast } = vi.hoisted(() => ({
  refresh: vi.fn(),
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/server/actions/collection", () => ({ importBggCsvAction: vi.fn() }));

import { UserDataCard } from "@/components/organisms/UserDataCard/UserDataCard";

/**
 * Renders the card with a server that gives one answer.
 *
 * @param answer - Response of the data endpoint, or the error of a lost connection.
 * @returns The network stub.
 */
function renderCard(answer: Error | Response): ReturnType<typeof vi.fn> {
  const request = vi.fn(async () => {
    if (answer instanceof Error) throw answer;
    return answer;
  });
  vi.stubGlobal("fetch", request);
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <UserDataCard />
    </NextIntlClientProvider>,
  );
  return request;
}

/**
 * Chooses a backup file.
 */
function chooseBackup(): void {
  fireEvent.change(screen.getByLabelText(messages.data.file), {
    target: { files: [new File(["{}"], "backup.json")] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("UserDataCard export", () => {
  it("downloads the file under the name the server gave it", async () => {
    URL.createObjectURL = vi.fn(() => "blob:export");
    URL.revokeObjectURL = vi.fn();
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download);
    });
    const request = renderCard(
      new Response("{}", {
        headers: { "content-disposition": 'attachment; filename="games.csv"' },
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "CSV" }));

    await waitFor(() => expect(downloads).toEqual(["games.csv"]));
    expect(request).toHaveBeenCalledWith(
      "/api/user-data?format=csv",
      expect.anything(),
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  it.each([
    [new Response(null, { status: 413 }), "This library is too large"],
    [new Response(null, { status: 429 }), messages.data.tooMany],
    [new Response(null, { status: 500 }), messages.data.exportFailed],
    [new TypeError("offline"), messages.data.exportFailed],
  ])("gives the reason an export failed: %s", async (answer, reason) => {
    renderCard(answer);

    fireEvent.click(screen.getByRole("button", { name: "JSON" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining(reason)),
    );
  });
});

describe("UserDataCard import", () => {
  it("sends the file and reports a complete import", async () => {
    const request = renderCard(
      Response.json({ imported: 3, submitted: 3, success: true }),
    );

    chooseBackup();

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Imported 3 library items."),
    );
    expect(request.mock.calls[0]?.[1].body.get("file").name).toBe(
      "backup.json",
    );
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("warns when some games were skipped", async () => {
    renderCard(
      Response.json({ imported: 2, skipped: 1, submitted: 3, success: true }),
    );

    chooseBackup();

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith(
        expect.stringContaining("Imported 2 of 3 library items. 1 could not"),
      ),
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it.each([
    [413, "too_large", messages.data.tooLarge],
    [409, "library_full", "A library can hold"],
    [429, "too_many_requests", messages.data.tooMany],
    [400, "unsupported_format", messages.data.unsupported],
    [400, "import_failed", messages.data.serverError],
    [500, undefined, messages.data.serverError],
    [400, undefined, messages.data.invalid],
  ])("explains a refused import: %i %s", async (status, error, reason) => {
    renderCard(Response.json({ error }, { status }));

    chooseBackup();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining(reason)),
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it("can be tried again after the connection is lost", async () => {
    renderCard(new TypeError("offline"));

    chooseBackup();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(messages.data.serverError),
    );
    expect(
      await screen.findByRole("button", { name: messages.data.import }),
    ).not.toHaveAttribute("aria-disabled", "true");
  });
});
