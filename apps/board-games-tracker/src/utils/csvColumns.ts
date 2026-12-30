/** Most columns an uploaded CSV may name; a BoardGameGeek export has about 60. */
const maxColumns = 200;

/**
 * Accepts the header row of an uploaded CSV, unless it names too many columns.
 *
 * Every row becomes an object with one property per column, so an unbounded
 * header would multiply the memory a small file takes.
 *
 * @param header - Column names read from the first row.
 * @returns The same names.
 * @throws {Error} When the header is too wide to be an export.
 */
export function boundedColumns(header: string[]): string[] {
  if (header.length > maxColumns) {
    throw new Error("The CSV has too many columns.");
  }
  return header;
}
