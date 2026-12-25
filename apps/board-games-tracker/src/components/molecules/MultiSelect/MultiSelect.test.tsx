import messages from "@messages/en.json";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Puzzle } from "lucide-react";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { MultiSelect } from "@/components/molecules/MultiSelect/MultiSelect";

const options = [
  { count: 12, label: "Cooperative Game", value: "cooperative" },
  { count: 34, label: "Dice Rolling", value: "dice" },
  { count: 9, label: "Worker Placement", value: "workers" },
];

/**
 * Stateful fixture that exercises the controlled multi-select contract.
 *
 * @returns A controlled multi-select fixture for interaction tests.
 */
function MultiSelectFixture() {
  const [values, setValues] = useState<string[]>([]);
  return (
    <NextIntlClientProvider locale="en" messages={messages}>
      <MultiSelect
        emptyLabel="No matching options."
        icon={Puzzle}
        label="Mechanics"
        onValueChange={setValues}
        options={options}
        searchPlaceholder="Search mechanics…"
        values={values}
      />
    </NextIntlClientProvider>
  );
}

describe("MultiSelect", () => {
  it("searches and selects more than one option", async () => {
    const user = userEvent.setup();
    render(<MultiSelectFixture />);

    const trigger = screen.getByRole("button", { name: /^Mechanics/ });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const search = screen.getByRole("searchbox", { name: "Search mechanics…" });
    await user.type(search, "coop");
    expect(screen.queryByRole("button", { name: /Dice Rolling/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: /Cooperative Game/ }));

    await user.clear(search);
    await user.click(screen.getByRole("button", { name: /Dice Rolling/ }));
    expect(trigger).toHaveTextContent("Mechanics2");

    await user.click(screen.getByRole("button", { name: /Dice Rolling/ }));
    expect(trigger).toHaveTextContent("Mechanics1");
  });

  it("says when no option matches the search", async () => {
    const user = userEvent.setup();
    render(<MultiSelectFixture />);
    await user.click(screen.getByRole("button", { name: /^Mechanics/ }));
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText("No matching options.")).toBeInTheDocument();
  });
});
