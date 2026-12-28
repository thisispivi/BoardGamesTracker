import { z } from "zod";

/** Validates one raw row from an official BoardGameGeek collection export. */
export const importedRowSchema = z.object({
  comment: z.string().optional().default(""),
  numplays: z.string().optional().default("0"),
  objectid: z.string(),
  own: z.string(),
  privatecomment: z.string().optional().default(""),
  rating: z.string(),
});
