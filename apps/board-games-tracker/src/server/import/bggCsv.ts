import "server-only";

import { parse } from "csv-parse/sync";
import { z } from "zod";

import {
  type BggCsvImport,
  type ImportedBggGame,
  importedRowSchema,
  maxBggId,
  maxNotesLength,
  maxRating,
} from "@/core";
import { boundedColumns } from "@/utils/csvColumns";

/** Most rows one BoardGameGeek export may hold. */
const maxImportedRows = 2_000;

const requiredColumns = ["objectname", "objectid", "own", "rating"] as const;

/**
 * Parses a bounded integer field while rejecting malformed values.
 *
 * @param value - A digits-only CSV cell; anything else is treated as absent.
 * @param minimum - Smallest accepted numeric value.
 * @param maximum - Largest accepted numeric value.
 * @returns A bounded integer, or null when the source is absent or invalid.
 */
function integer(
  value: string,
  minimum: number,
  maximum: number,
): number | null {
  const normalized = value.trim();
  if (!/^\d+$/.test(normalized)) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) && parsed >= minimum && parsed <= maximum
    ? parsed
    : null;
}

/**
 * Reads the personal rating, which BGG writes as zero or blank when unrated.
 *
 * @param value - The rating cell.
 * @returns The rating, or null when it is absent or out of range.
 */
function rating(value: string): number | null {
  const parsed = Number(value.trim());
  return parsed > 0 && parsed <= maxRating ? parsed : null;
}

/**
 * Reads the personal fields of one owned row.
 *
 * Game details such as players or play time are never read from the file, so
 * an odd value there does not cost the user the game.
 *
 * @param row - Untrusted row read from the uploaded document.
 * @returns The owned game, or null when the row names no valid BGG id.
 */
function normalizeRow(
  row: z.infer<typeof importedRowSchema>,
): ImportedBggGame | null {
  const bggId = integer(row.objectid, 1, maxBggId);
  if (bggId === null) return null;
  const playCount = integer(row.numplays, 0, 1_000_000);
  return {
    bggId,
    hasPlayed: playCount !== null && playCount > 0,
    notes: [row.comment, row.privatecomment]
      .map((value) => value.trim())
      .filter(Boolean)
      .join("\n\n")
      .slice(0, maxNotesLength),
    personalRating: rating(row.rating),
  };
}

/**
 * Parses an official BGG CSV and returns only explicitly owned games.
 *
 * @param csv - BoardGameGeek CSV text uploaded by the user.
 * @returns The parsed bgg collection csv.
 */
export function parseBggCollectionCsv(csv: string): BggCsvImport {
  const records = z
    .array(z.unknown())
    .min(1)
    .max(maxImportedRows)
    .parse(
      parse(csv, {
        bom: true,
        columns: boundedColumns,
        to: maxImportedRows + 1,
        max_record_size: 20_000,
        relax_column_count: false,
        skip_empty_lines: true,
        trim: true,
      }),
    );

  const first = records[0];
  if (!first || typeof first !== "object") {
    throw new Error("The CSV has no readable header row.");
  }
  const headers = new Set(Object.keys(first));
  if (requiredColumns.some((column) => !headers.has(column))) {
    throw new Error("This is not a supported BoardGameGeek collection export.");
  }

  const games = new Map<number, ImportedBggGame>();
  let invalid = 0;
  let skipped = 0;
  for (const record of records) {
    const parsed = importedRowSchema.safeParse(record);
    if (!parsed.success) {
      invalid += 1;
      continue;
    }
    if (parsed.data.own.trim() !== "1") {
      skipped += 1;
      continue;
    }
    const game = normalizeRow(parsed.data);
    if (!game) {
      invalid += 1;
      continue;
    }
    games.set(game.bggId, game);
  }
  return { games: [...games.values()], invalid, skipped };
}
