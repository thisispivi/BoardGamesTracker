import { describe, expect, it } from "vitest";

import {
  editCollectionItemSchema,
  newEntryPurchaseSchema,
  purchaseCollectionItemSchema,
} from "@/core";

describe("purchase submitted from the add form", () => {
  it("coerces the price and reads a missing gift box as not gifted", () => {
    expect(
      newEntryPurchaseSchema.parse({ gifted: null, moneySpent: "39.90" }),
    ).toEqual({ gifted: false, moneySpent: 39.9 });
  });

  it("records no price for a gift", () => {
    expect(
      newEntryPurchaseSchema.parse({ gifted: "true", moneySpent: "25" })
        .moneySpent,
    ).toBe(0);
  });

  it("drops game metadata the form does not own", () => {
    expect(
      newEntryPurchaseSchema.parse({
        description: "Planted text",
        gifted: "false",
        moneySpent: "1",
      }),
    ).toEqual({ gifted: false, moneySpent: 1 });
  });

  it.each([{ moneySpent: "-1" }, { moneySpent: "abc" }, { gifted: "yes" }])(
    "rejects an impossible value: %j",
    (changes) => {
      expect(
        newEntryPurchaseSchema.safeParse({
          gifted: "false",
          moneySpent: "5",
          ...changes,
        }).success,
      ).toBe(false);
    },
  );
});

describe("purchases recorded on an existing entry", () => {
  const itemId = "00000000-0000-4000-8000-000000000001";

  it("clears the price of a gift when a wishlist game is bought", () => {
    expect(
      purchaseCollectionItemSchema.parse({
        gifted: "true",
        itemId,
        moneySpent: "25",
      }),
    ).toEqual({ gifted: true, itemId, moneySpent: 0 });
  });

  it("keeps a paid price and an empty rating on an edit", () => {
    expect(
      editCollectionItemSchema.parse({
        gifted: null,
        itemId,
        moneySpent: "25",
        notes: "  Birthday game  ",
        personalRating: "",
      }),
    ).toEqual({
      gifted: false,
      itemId,
      moneySpent: 25,
      notes: "Birthday game",
      personalRating: null,
    });
  });

  it("rejects an item identifier that is not a UUID", () => {
    expect(
      purchaseCollectionItemSchema.safeParse({
        gifted: null,
        itemId: "1 or 1=1",
        moneySpent: "25",
      }).success,
    ).toBe(false);
  });
});
