import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";

const touch = { pointerType: "touch" };

/**
 * Renders one trigger with the text "Explains it".
 *
 * @param trigger - Element that carries the tooltip.
 */
function renderTooltip(trigger: ReactElement): void {
  render(<Tooltip content="Explains it">{trigger}</Tooltip>);
}

describe("Tooltip on touch screens", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("opens while a button is held and swallows the click that follows", () => {
    const press = vi.fn();
    renderTooltip(
      <button onClick={press} type="button">
        Edit
      </button>,
    );
    const button = screen.getByRole("button", { name: "Edit" });

    fireEvent.pointerDown(button, touch);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    fireEvent.pointerUp(button, touch);
    fireEvent.click(button);

    expect(screen.getByRole("tooltip")).toHaveTextContent("Explains it");
    expect(press).not.toHaveBeenCalled();
  });

  it("leaves a quick tap on a button to the button", () => {
    const press = vi.fn();
    renderTooltip(
      <button onClick={press} type="button">
        Edit
      </button>,
    );
    const button = screen.getByRole("button", { name: "Edit" });

    fireEvent.pointerDown(button, touch);
    fireEvent.pointerUp(button, touch);
    fireEvent.click(button);
    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(press).toHaveBeenCalledOnce();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("opens on a tap when the element does nothing else", () => {
    renderTooltip(<span>Brass</span>);
    const label = screen.getByText("Brass");

    fireEvent.pointerDown(label, touch);
    fireEvent.pointerUp(label, touch);
    fireEvent.click(label);

    expect(screen.getByRole("tooltip")).toHaveTextContent("Explains it");
  });
});
