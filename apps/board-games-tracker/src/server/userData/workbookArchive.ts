import "server-only";

import { fromBufferPromise } from "yauzl";

const maxExpandedBytes = 64 * 1024 * 1024;
const maxEntries = 256;
const maxNamedCells = 200_000;

/**
 * Refuses defined names that cover more cells than a real export needs.
 *
 * ExcelJS creates one entry for every cell a name covers, so a few bytes of
 * XML could otherwise keep the server busy for minutes.
 *
 * @param xml - Contents of the workbook part.
 */
function requireSmallNamedRanges(xml: string): void {
  if (!xml.includes("<definedName")) return;
  if (xml.includes("&#")) throw new Error("Encoded workbook names.");
  let cells = 0;
  const ranges = xml
    .replaceAll("$", "")
    .matchAll(/([a-z]{1,3})(\d+):([a-z]{1,3})(\d+)/gi);
  for (const [, left = "", top, right = "", bottom] of ranges) {
    const width = Math.abs(columnNumber(right) - columnNumber(left)) + 1;
    cells += width * (Math.abs(Number(bottom) - Number(top)) + 1);
    if (cells > maxNamedCells) throw new Error("Workbook names are too large.");
  }
}

function columnNumber(letters: string): number {
  return [...letters.toUpperCase()].reduce(
    (total, letter) => total * 26 + letter.charCodeAt(0) - 64,
    0,
  );
}

/**
 * Bounds XLSX decompression before ExcelJS constructs an in-memory workbook.
 *
 * Every entry is read with size verification, including entries ExcelJS ignores.
 * No archive content is written to disk or interpreted as a filesystem path.
 *
 * @param bytes - Uploaded ZIP bytes awaiting workbook parsing.
 * @returns Completion when the archive fits the expanded-byte and entry limits.
 */
export async function validateWorkbookArchive(
  bytes: Uint8Array,
): Promise<void> {
  const archive = await fromBufferPromise(Buffer.from(bytes), {
    lazyEntries: true,
    validateEntrySizes: true,
    strictFileNames: true,
  });
  let expandedBytes = 0;
  const names = new Set<string>();
  try {
    if (archive.entryCount > maxEntries)
      throw new Error("Too many workbook entries.");
    for await (const entry of archive.eachEntry()) {
      if (names.has(entry.fileName) || entry.isEncrypted()) {
        throw new Error("Ambiguous or encrypted workbook archive.");
      }
      names.add(entry.fileName);
      if (entry.uncompressedSize > maxExpandedBytes - expandedBytes) {
        throw new Error("The expanded workbook is too large.");
      }
      const isWorkbookPart = /^\/?xl\/workbook\.xml$/i.test(entry.fileName);
      const workbookPart: Buffer[] = [];
      const stream = await archive.openReadStreamPromise(entry);
      for await (const chunk of stream) {
        if (!Buffer.isBuffer(chunk)) throw new Error("Invalid workbook bytes.");
        expandedBytes += chunk.byteLength;
        if (expandedBytes > maxExpandedBytes) {
          throw new Error("The expanded workbook is too large.");
        }
        if (isWorkbookPart) workbookPart.push(chunk);
      }
      requireSmallNamedRanges(Buffer.concat(workbookPart).toString("utf8"));
    }
  } finally {
    archive.close();
  }
}
