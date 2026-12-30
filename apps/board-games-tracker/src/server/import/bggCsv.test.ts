import { describe, expect, it, vi } from "vitest";

import { parseBggCollectionCsv } from "@/server/import/bggCsv";

vi.mock("server-only", () => ({}));

const header = [
  "objectname",
  "objectid",
  "own",
  "minplayers",
  "maxplayers",
  "minplaytime",
  "maxplaytime",
  "yearpublished",
  "avgweight",
  "baverage",
  "rating",
  "numplays",
  "comment",
  "privatecomment",
  "itemtype",
].join(",");

describe("parseBggCollectionCsv", () => {
  it("normalizes an owned game", () => {
    const result = parseBggCollectionCsv(
      `${header}\n"Ticket to Ride",9209,1,2,5,30,60,2004,1.85,7.3,8,12,"Family favorite","Sleeved",standalone`,
    );
    expect(result).toEqual({
      games: [
        {
          bggId: 9209,
          hasPlayed: true,
          notes: "Family favorite\n\nSleeved",
          personalRating: 8,
        },
      ],
      invalid: 0,
      skipped: 0,
    });
  });

  it("keeps an owned game whose players, play time, and year are unknown", () => {
    const result = parseBggCollectionCsv(
      `${header}\nObscure,53383,1,0,0,,,-3000,0,0,0,0,,,standalone`,
    );

    expect(result).toEqual({
      games: [
        { bggId: 53383, hasPlayed: false, notes: "", personalRating: null },
      ],
      invalid: 0,
      skipped: 0,
    });
  });

  it("counts an owned row without a valid BGG id as invalid", () => {
    const result = parseBggCollectionCsv(
      `${header}\nBroken,abc,1,2,4,20,40,2020,2,7,0,0,,,standalone`,
    );
    expect(result).toEqual({ games: [], invalid: 1, skipped: 0 });
  });

  it("skips a game that is not owned", () => {
    const result = parseBggCollectionCsv(
      `${header}\nWanted Game,123,0,1,4,20,40,2020,2,7,0,0,,,standalone`,
    );
    expect(result).toEqual({ games: [], invalid: 0, skipped: 1 });
  });

  it("accepts 2,000 rows and rejects one more", () => {
    /**
     * Builds an export with the given number of owned games.
     *
     * @param rows - Rows below the header.
     * @returns The CSV text.
     */
    function csvOf(rows: number): string {
      return [
        "objectname,objectid,own,rating",
        ...Array.from({ length: rows }, (_, index) => `Game,${index + 1},1,0`),
      ].join("\n");
    }

    expect(parseBggCollectionCsv(csvOf(2_000)).games).toHaveLength(2_000);
    expect(() => parseBggCollectionCsv(csvOf(2_001))).toThrow();
  });

  it("rejects a header with more columns than any export has", () => {
    const names = Array.from({ length: 201 }, (_, index) => `c${index}`);
    expect(() =>
      parseBggCollectionCsv(`${names.join(",")}\n${names.join(",")}`),
    ).toThrow("too many columns");
  });

  it("rejects an unrelated CSV", () => {
    expect(() => parseBggCollectionCsv("name,id\nExample,1")).toThrow(
      "not a supported BoardGameGeek collection export",
    );
  });
});
