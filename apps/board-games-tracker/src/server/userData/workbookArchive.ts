import "server-only";

import { fromBufferPromise } from "yauzl";

const maxExpandedBytes = 64 * 1024 * 1024;
const maxEntries = 256;

/**
 * Most XML tags a workbook may hold, about twice what a full export needs.
 *
 * ExcelJS builds objects for every cell, so a small, well-compressed file could
 * otherwise take far more memory than its expanded size.
 */
const maxTags = 2_000_000;
const tagStart = "<".charCodeAt(0);

/**
 * Bounds XLSX decompression and cell count before ExcelJS constructs an in-memory workbook.
 *
 * Every entry is read with size verification, including entries ExcelJS ignores.
 * No archive content is written to disk or interpreted as a filesystem path.
 *
 * @param bytes - Uploaded ZIP bytes awaiting workbook parsing.
 * @returns Completion when the archive fits the expanded-byte, tag and entry limits.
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
  let tags = 0;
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
      const stream = await archive.openReadStreamPromise(entry);
      for await (const chunk of stream) {
        if (!Buffer.isBuffer(chunk)) throw new Error("Invalid workbook bytes.");
        expandedBytes += chunk.byteLength;
        if (expandedBytes > maxExpandedBytes) {
          throw new Error("The expanded workbook is too large.");
        }
        for (const byte of chunk) if (byte === tagStart) tags += 1;
        if (tags > maxTags) throw new Error("Too many workbook cells.");
      }
    }
  } finally {
    archive.close();
  }
}
