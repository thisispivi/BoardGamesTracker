import { render, screen } from "@testing-library/react";
import { Search } from "lucide-react";
import { describe, expect, it } from "vitest";

import { EmptyState } from "@/components/molecules/EmptyState/EmptyState";

describe("EmptyState", () => {
  it("exposes the title as a heading above its description", () => {
    render(
      <EmptyState description="Add one." icon={Search} title="No games" />,
    );
    expect(
      screen.getByRole("heading", { name: "No games" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Add one.")).toBeInTheDocument();
  });

  it("offers the next step it is given", () => {
    render(
      <EmptyState
        action={<button type="button">Clear</button>}
        icon={Search}
        title="Nothing matched"
      />,
    );
    expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument();
  });
});
