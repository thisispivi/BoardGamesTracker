import { crc32, deflateRawSync } from "node:zlib";

import ExcelJS from "exceljs";
import { describe, expect, it, vi } from "vitest";

import { validateWorkbookArchive } from "@/server/userData/workbookArchive";

vi.mock("server-only", () => ({}));

/**
 * Builds a ZIP archive holding one compressed file.
 *
 * @param name - File name inside the archive.
 * @param content - File text.
 * @returns The archive bytes.
 */
function zipOf(name: string, content: string): Buffer {
  const data = deflateRawSync(content);
  const fields = Buffer.alloc(26);
  fields.writeUInt16LE(20, 0);
  fields.writeUInt16LE(8, 4);
  fields.writeUInt32LE(crc32(content), 10);
  fields.writeUInt32LE(data.length, 14);
  fields.writeUInt32LE(content.length, 18);
  fields.writeUInt16LE(name.length, 22);
  const local = Buffer.concat([
    Buffer.from("PK\x03\x04"),
    fields,
    Buffer.from(name),
    data,
  ]);
  const central = Buffer.concat([
    Buffer.from("PK\x01\x02\x14\x00"),
    fields,
    Buffer.alloc(14),
    Buffer.from(name),
  ]);
  const end = Buffer.alloc(18);
  end.writeUInt16LE(1, 4);
  end.writeUInt16LE(1, 6);
  end.writeUInt32LE(central.length, 8);
  end.writeUInt32LE(local.length, 12);
  return Buffer.concat([local, central, Buffer.from("PK\x05\x06"), end]);
}

describe("workbook archive limits", () => {
  it("accepts a normal compressed workbook", async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.addWorksheet("Games").addRow(["Catan"]);
    await expect(
      validateWorkbookArchive(
        new Uint8Array(await workbook.xlsx.writeBuffer()),
      ),
    ).resolves.toBeUndefined();
  });

  it("rejects malformed archive bytes", async () => {
    await expect(
      validateWorkbookArchive(new TextEncoder().encode("not a ZIP")),
    ).rejects.toThrow();
  });

  it("rejects an oversized expanded entry before allocating its content", async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.addWorksheet("Games").addRow(["Catan"]);
    const bytes = Buffer.from(await workbook.xlsx.writeBuffer());
    const signature = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
    let offset = bytes.indexOf(signature);
    while (offset >= 0 && bytes.readUInt16LE(offset + 10) !== 8) {
      offset = bytes.indexOf(signature, offset + 4);
    }
    expect(offset).toBeGreaterThanOrEqual(0);
    bytes.writeUInt32LE(65 * 1024 * 1024, offset + 24);
    await expect(validateWorkbookArchive(bytes)).rejects.toThrow(
      "expanded workbook is too large",
    );
  });

  it("rejects far more cells than an export holds", async () => {
    const sheet = "xl/worksheets/sheet1.xml";
    await expect(
      validateWorkbookArchive(zipOf(sheet, "<c/>".repeat(1_000))),
    ).resolves.toBeUndefined();
    await expect(
      validateWorkbookArchive(zipOf(sheet, "<c/>".repeat(2_000_001))),
    ).rejects.toThrow("Too many workbook cells");
  });
});
