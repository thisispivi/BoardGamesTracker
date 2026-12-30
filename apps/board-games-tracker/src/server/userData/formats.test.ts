import ExcelJS from "exceljs";
import { describe, expect, it, vi } from "vitest";

import {
  maxPortableItems,
  maxUserDataBytes,
  type UserDataDocument,
  userDataDocumentSchema,
  userDataFormatSchema,
} from "@/core";
import { parseUserData, serializeUserData } from "@/server/userData/formats";

vi.mock("server-only", () => ({}));

const document: UserDataDocument = {
  formatVersion: 1,
  exportedAt: "2026-07-18T12:00:00.000Z",
  profile: {
    name: "Andrea Piras",
    email: "andrea@example.com",
    currency: "EUR",
  },
  items: [
    {
      location: "collection",
      bggId: 68448,
      name: "=7 Wonders",
      description: "Draft a civilization.",
      imageUrl: "https://cf.geekdo-images.com/example.jpg",
      yearPublished: 2010,
      minPlayers: 2,
      maxPlayers: 7,
      minPlaytime: 30,
      maxPlaytime: 30,
      weight: 2.32,
      bggRating: 7.7,
      isExpansion: false,
      expandsBggIds: [],
      expansionBggIds: [403_217],
      categories: ["Card Game", "Civilization"],
      mechanics: ["Drafting"],
      families: ["Ancient"],
      favorite: true,
      personalRating: 9,
      notes: "Sleeved",
      moneySpent: 29.99,
      gifted: false,
      hasPlayed: true,
    },
    {
      location: "wishlist",
      bggId: 224517,
      name: "Brass: Birmingham",
      description: "Build networks during the industrial revolution.",
      imageUrl: "https://cf.geekdo-images.com/wishlist-example.jpg",
      yearPublished: 2018,
      minPlayers: 2,
      maxPlayers: 4,
      minPlaytime: 60,
      maxPlaytime: 120,
      weight: 3.86,
      bggRating: 8.6,
      isExpansion: false,
      expandsBggIds: [],
      expansionBggIds: [],
      categories: ["Economic", "Industry / Manufacturing"],
      mechanics: ["Hand Management", "Network and Route Building"],
      families: ["Brass"],
      favorite: false,
      personalRating: null,
      notes: "Buy when it is back in stock",
      moneySpent: 0,
      gifted: false,
      hasPlayed: false,
    },
  ],
};

/** Game columns written by exports made before BGG relationships were stored. */
const legacyGameColumns = [
  "location",
  "bggId",
  "name",
  "description",
  "imageUrl",
  "yearPublished",
  "minPlayers",
  "maxPlayers",
  "minPlaytime",
  "maxPlaytime",
  "weight",
  "bggRating",
  "isExpansion",
  "categories",
  "mechanics",
  "families",
  "favorite",
  "personalRating",
  "notes",
  "moneySpent",
  "gifted",
];

/**
 * Builds a one-item JSON export whose complexity carries the given value.
 *
 * @param weight - Complexity written into the exported item.
 * @returns UTF-8 bytes of the resulting document.
 */
function documentWithWeight(weight: number): Uint8Array {
  const [item] = document.items;
  if (!item) {
    throw new Error("fixture document must contain an item");
  }
  return new TextEncoder().encode(
    JSON.stringify({ ...document, items: [{ ...item, weight }] }),
  );
}

/**
 * Writes a one-game CSV export in the older layout that had no BGG
 * relationship columns.
 *
 * @returns The serialized legacy CSV document.
 */
function legacyCsv(): string {
  const columns = [
    "recordType",
    "formatVersion",
    "exportedAt",
    "profileName",
    "profileEmail",
    "profileCurrency",
    ...legacyGameColumns,
  ];
  const profile = [
    "profile",
    "1",
    document.exportedAt,
    document.profile.name,
    document.profile.email,
    document.profile.currency,
    ...legacyGameColumns.map(() => ""),
  ];
  const game = [
    "game",
    "1",
    document.exportedAt,
    "",
    "",
    "",
    "collection",
    "68448",
    "7 Wonders",
    "Draft a civilization.",
    "https://cf.geekdo-images.com/example.jpg",
    "2010",
    "2",
    "7",
    "30",
    "30",
    "2.32",
    "7.7",
    "false",
    '["Card Game"]',
    '["Drafting"]',
    '["Ancient"]',
    "true",
    "9",
    "Sleeved",
    "29.99",
    "false",
  ];
  return [columns, profile, game]
    .map((row) =>
      row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","),
    )
    .join("\r\n");
}

describe("legacy complexity values", () => {
  it("imports an export whose unrated complexity was written as zero", async () => {
    const restored = await parseUserData(documentWithWeight(0), "json");
    expect(restored.items[0]?.weight).toBeNull();
  });

  it("still rejects a complexity below BGG's scale", async () => {
    await expect(
      parseUserData(documentWithWeight(0.5), "json"),
    ).rejects.toThrow();
  });
});

describe("portable user data formats", () => {
  for (const format of userDataFormatSchema.options) {
    it(`round-trips ${format.toUpperCase()}`, async () => {
      const output = await serializeUserData(document, format);
      const restored = await parseUserData(output, format);
      expect(restored).toEqual(document);
    });
  }

  it("imports legacy JSON backups without BGG relationship fields", async () => {
    const legacy = JSON.stringify(document, (key, value: unknown) =>
      ["expandsBggIds", "expansionBggIds", "hasPlayed"].includes(key)
        ? undefined
        : value,
    );

    const restored = await parseUserData(
      new TextEncoder().encode(legacy),
      "json",
    );

    expect(restored.items).toEqual(
      document.items.map((item) => ({
        ...item,
        expandsBggIds: [],
        expansionBggIds: [],
        hasPlayed: false,
      })),
    );
  });

  it("imports a legacy export without the BGG relationship columns", async () => {
    const legacy = legacyCsv();

    const restored = await parseUserData(
      new TextEncoder().encode(legacy),
      "csv",
    );

    expect(restored.items).toEqual([
      expect.objectContaining({
        bggId: 68448,
        expandsBggIds: [],
        expansionBggIds: [],
        hasPlayed: false,
        name: "7 Wonders",
      }),
    ]);
  });

  it("rejects a CSV whose header row is missing required columns", async () => {
    const csv = [
      "recordType,formatVersion,exportedAt,profileName,profileEmail,profileCurrency,location,bggId",
      `profile,1,${document.exportedAt},Andrea Piras,andrea@example.com,EUR,,`,
      "game,1,,,,,collection,68448",
    ].join("\n");

    await expect(
      parseUserData(new TextEncoder().encode(csv), "csv"),
    ).rejects.toThrow("missing a required column");
  });

  it("rejects a CSV over the item limit instead of dropping the rest", async () => {
    const [item] = document.items;
    if (!item) throw new Error("The fixture has no items.");
    const csv = await serializeUserData(
      {
        ...document,
        items: Array.from({ length: maxPortableItems + 5 }, (_, index) => ({
          ...item,
          bggId: index + 1,
        })),
      },
      "csv",
    );

    await expect(parseUserData(csv, "csv")).rejects.toThrow("too_big");
  });

  it.each(["json", "csv", "xlsx", "sql"] as const)(
    "restores a library at the item limit from %s",
    async (format) => {
      const [item] = document.items;
      if (!item) throw new Error("The fixture has no items.");
      const portable = {
        ...document,
        items: Array.from({ length: maxPortableItems }, (_, index) => ({
          ...item,
          bggId: index + 1,
          description: "It's a long description. ".repeat(80),
        })),
      };
      const bytes = await serializeUserData(portable, format);
      expect(bytes.byteLength).toBeLessThanOrEqual(maxUserDataBytes);
      expect((await parseUserData(bytes, format)).items).toHaveLength(
        maxPortableItems,
      );
    },
    60_000,
  );

  it.each(["'{}", "'{}'');", "'{}' || 'x');"])(
    "rejects an SQL statement with a broken literal: %s",
    async (literal) => {
      const sql = `INSERT INTO board_games_tracker_user_export (payload_json) VALUES (${literal}`;
      await expect(
        parseUserData(new TextEncoder().encode(sql), "sql"),
      ).rejects.toThrow("Invalid Board Games Tracker SQL export");
    },
  );

  it("never executes arbitrary SQL uploads", async () => {
    await expect(
      parseUserData(
        new TextEncoder().encode("DROP TABLE collection_items;"),
        "sql",
      ),
    ).rejects.toThrow("Invalid Board Games Tracker SQL export");
  });

  it.each(["csv", "xlsx"] as const)(
    "preserves leading apostrophes and formula text through %s",
    async (format) => {
      const portable = {
        ...document,
        profile: { ...document.profile, name: "'=Profile" },
        items: document.items.map((item) => ({
          ...item,
          name: "'=Literal",
          description: "''quoted",
          notes: "\n=SUM(A1:A2)",
        })),
      };
      expect(
        await parseUserData(await serializeUserData(portable, format), format),
      ).toEqual(portable);
    },
  );

  it.each(["json", "csv", "xlsx", "sql"] as const)(
    "restores unknown playtime and full BGG notes from %s",
    async (format) => {
      const portable = {
        ...document,
        items: document.items.map((item) => ({
          ...item,
          minPlaytime: 0,
          maxPlaytime: 0,
          notes: "n".repeat(4_000),
        })),
      };
      expect(
        await parseUserData(await serializeUserData(portable, format), format),
      ).toEqual(portable);
    },
  );

  it("rejects malformed Boolean cells instead of silently clearing personal flags", async () => {
    const csv = legacyCsv().replace('"true"', '"perhaps"');
    await expect(
      parseUserData(new TextEncoder().encode(csv), "csv"),
    ).rejects.toThrow();
  });

  it("rejects an empty required purchase price instead of importing zero", async () => {
    const csv = legacyCsv().replace('"29.99"', '""');
    await expect(
      parseUserData(new TextEncoder().encode(csv), "csv"),
    ).rejects.toThrow("required numeric value");
  });

  it("rejects duplicate profile rows instead of silently choosing one", async () => {
    const csv = legacyCsv();
    const profile = csv.split("\r\n")[1];
    await expect(
      parseUserData(new TextEncoder().encode(`${csv}\r\n${profile}`), "csv"),
    ).rejects.toThrow("Invalid CSV export");
  });
});

describe("workbooks written to keep the server busy", () => {
  async function parseWith(
    change: (workbook: ExcelJS.Workbook) => void,
  ): Promise<number> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(
      Uint8Array.from(await serializeUserData(document, "xlsx")).buffer,
    );
    change(workbook);
    const bytes = new Uint8Array(await workbook.xlsx.writeBuffer());
    const startedAt = performance.now();
    await parseUserData(bytes, "xlsx").catch(() => null);
    return performance.now() - startedAt;
  }

  it("ignores a name that covers a whole sheet", async () => {
    const elapsed = await parseWith((workbook) => {
      Object.defineProperty(workbook.definedNames, "model", {
        get: () => [{ name: "all", ranges: ["Games!$A$1:$XFD$1048576"] }],
      });
    });
    expect(elapsed).toBeLessThan(2_000);
  });

  it("accepts a workbook that holds as many games as an export", async () => {
    const items = Array.from({ length: maxPortableItems }, (_, index) => ({
      ...document.items[0],
      bggId: index + 1,
      name: `Game ${index}`,
      notes: `Note ${index}`,
    }));
    const full = userDataDocumentSchema.parse({ ...document, items });
    const parsed = await parseUserData(
      await serializeUserData(full, "xlsx"),
      "xlsx",
    );
    expect(parsed.items).toHaveLength(maxPortableItems);
  }, 30_000);

  it("ignores validations and columns that cover a whole sheet", async () => {
    const elapsed = await parseWith((workbook) => {
      const sheet = workbook.getWorksheet("Games");
      Object.assign(sheet ?? {}, {
        dataValidations: {
          model: {
            "A1:XFD1048576": { type: "list", formulae: ['"a"'] },
          },
        },
      });
    });
    expect(elapsed).toBeLessThan(2_000);
  });
});
