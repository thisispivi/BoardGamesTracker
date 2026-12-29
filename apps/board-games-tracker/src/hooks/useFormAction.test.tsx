import messages from "@messages/en.json";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { redirect } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { Component, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useFormAction } from "@/hooks/useFormAction";

const action = vi.fn();

/**
 * Shows the error a form lets through, where Next would follow a redirect.
 */
class EscapedError extends Component<{ children: ReactNode }> {
  override state = { message: "" };

  static getDerivedStateFromError(error: Error): { message: string } {
    return { message: error.message };
  }

  override render(): ReactNode {
    const { message } = this.state;
    const { children } = this.props;
    return message || children;
  }
}

/**
 * Smallest form using the hook, with one field left to the browser.
 */
function NotesForm(): ReactNode {
  const [state, submit, pending] = useFormAction(action);
  return (
    <form onSubmit={submit}>
      <input aria-label="Notes" defaultValue="saved" name="notes" />
      <button disabled={pending} type="submit">
        Save
      </button>
      <p role="status">{state.message}</p>
    </form>
  );
}

/**
 * Types new notes into the form and submits it.
 */
async function submitNotes(): Promise<void> {
  const user = userEvent.setup();
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <EscapedError>
        <NotesForm />
      </EscapedError>
    </NextIntlClientProvider>,
  );
  await user.clear(screen.getByLabelText("Notes"));
  await user.type(screen.getByLabelText("Notes"), "typed");
  await user.click(screen.getByRole("button"));
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  action.mockReset();
});

describe("useFormAction", () => {
  it.each([
    [
      "the server cannot be reached",
      () => Promise.reject(new TypeError("Failed to fetch")),
      messages.common.requestFailed,
    ],
    [
      "the action refuses the form",
      () => Promise.resolve({ success: false, message: "Not valid" }),
      "Not valid",
    ],
  ])("keeps typed values when %s", async (_name, outcome, message) => {
    action.mockImplementation(outcome);
    await submitNotes();

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(message),
    );
    expect(action.mock.calls[0]?.[1].get("notes")).toBe("typed");
    expect(screen.getByLabelText("Notes")).toHaveValue("typed");
    expect(screen.getByRole("button")).toBeEnabled();
  });

  it("lets a redirect to sign-in through instead of reporting it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    action.mockImplementation(async () => redirect("/login"));

    await submitNotes();

    expect(await screen.findByText("NEXT_REDIRECT")).toBeInTheDocument();
  });
});
