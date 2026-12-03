/** Splits text into user-perceived characters, so an accent stays on its letter. */
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/**
 * Builds display initials from the first and last part of a person's name.
 *
 * The avatar has room for two characters, so the result is at most two
 * user-perceived characters: middle names are ignored, the name is split on any
 * whitespace run, and a letter that grows when uppercased ("ß" becomes "SS")
 * keeps only its first uppercase character.
 *
 * @param name - The full name as the account stores it.
 * @returns The uppercased initials, or an empty string when the name has none.
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (first === undefined) return "";
  const last = parts.length > 1 ? parts.at(-1) : undefined;
  return [first, last]
    .filter((part): part is string => part !== undefined)
    .map((part) => firstGrapheme(firstGrapheme(part).toUpperCase()))
    .join("");
}

/**
 * Returns the first user-perceived character of a text.
 *
 * @param text - Non-empty text such as one part of a name.
 * @returns The first grapheme, or an empty string for empty text.
 */
function firstGrapheme(text: string): string {
  for (const { segment } of graphemes.segment(text)) {
    return segment;
  }
  return "";
}
