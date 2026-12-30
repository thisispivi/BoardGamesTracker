import "server-only";

import { z } from "zod";

import {
  bggIdSchema,
  bggImageUrlSchema,
  type BggMetadata,
  earliestPublicationYear,
  latestPublicationYear,
  maxTaxonomyLabelLength,
} from "@/core";
import { hasExpansionCategory } from "@/utils/gameTaxonomy";

/** Maximum public page size accepted by the metadata parser. */
const maxHtmlLength = 5_000_000;

const geekdoLinkSchema = z.object({
  name: z.string().min(1).max(160),
  objectid: z.coerce.number().pipe(bggIdSchema).optional(),
});

const geekdoItemResponseSchema = z.object({
  item: z.object({
    imageurl: z.string().max(2_000).nullable().optional(),
    links: z
      .object({
        boardgamecategory: z.array(geekdoLinkSchema).max(200).optional(),
        boardgameexpansion: z.array(geekdoLinkSchema).max(200).optional(),
        boardgamefamily: z.array(geekdoLinkSchema).max(200).optional(),
        boardgamemechanic: z.array(geekdoLinkSchema).max(200).optional(),
        expandsboardgame: z.array(geekdoLinkSchema).max(200).optional(),
      })
      .optional(),
    maxplayers: z.string().max(16).nullable().optional(),
    maxplaytime: z.string().max(16).nullable().optional(),
    minplayers: z.string().max(16).nullable().optional(),
    minplaytime: z.string().max(16).nullable().optional(),
    name: z.string().min(1).max(160),
    objectid: z.number().int().positive(),
    short_description: z.string().max(10_000).nullable().optional(),
    subtypes: z.array(z.string().max(64)).max(20).optional(),
    yearpublished: z.string().max(16).nullable().optional(),
  }),
});

const geekdoDynamicResponseSchema = z.object({
  item: z.object({
    stats: z
      .object({
        average: z.string().max(32).nullable().optional(),
        avgweight: z.string().max(32).nullable().optional(),
      })
      .optional(),
  }),
});

/**
 * Decodes the bounded HTML entity subset used in BGG metadata attributes.
 *
 * @param value - The encoded public-page value.
 * @returns The decoded text.
 */
function decodeHtml(value: string): string {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

/**
 * Returns the first bounded finite number found in embedded page data.
 *
 * @param html - The bounded BGG page markup.
 * @param keys - Alternate public field names to inspect.
 * @param minimum - The smallest accepted value.
 * @param maximum - The largest accepted value.
 * @returns The first valid number, or null.
 */
function pageNumber(
  html: string,
  keys: string[],
  minimum: number,
  maximum: number,
): number | null {
  for (const key of keys) {
    const match = html.match(
      new RegExp(
        `(?:"|&quot;)${key}(?:"|&quot;)\\s*:\\s*(?:\\{\\s*(?:"|&quot;)value(?:"|&quot;)\\s*:\\s*)?(?:"|&quot;)?([0-9.]+)`,
        "i",
      ),
    );
    const value = Number(match?.[1]);
    if (Number.isFinite(value) && value >= minimum && value <= maximum) {
      return value;
    }
  }
  return null;
}

/**
 * Normalizes a bounded numeric field from BGG's JSON response.
 *
 * @param value - The untrusted numeric string.
 * @param minimum - The smallest accepted value.
 * @param maximum - The largest accepted value.
 * @returns The bounded number, or null when absent or invalid.
 */
function jsonNumber(
  value: string | null | undefined,
  minimum: number,
  maximum: number,
): number | null {
  const parsed = Number(value);
  return value !== null &&
    value !== undefined &&
    Number.isFinite(parsed) &&
    parsed >= minimum &&
    parsed <= maximum
    ? parsed
    : null;
}

/**
 * Rounds a bounded value to the whole number its field actually holds.
 *
 * Player counts, durations, and years are integers everywhere they are stored,
 * but BGG's public sources are free-form text and occasionally carry a decimal.
 *
 * @param value - A bounded value read from a public BGG source.
 * @returns The value as a whole number, or null when it was absent.
 */
function wholeNumber(value: number | null): number | null {
  return value === null ? null : Math.round(value);
}

/**
 * Reads the quoted attributes of every tag with one name.
 *
 * A tag ends at the next `<` and at a fixed length, so the scan stays linear in
 * the page size however the markup is malformed.
 *
 * @param html - The bounded BGG page markup.
 * @param tag - The element name to look for.
 * @returns The attributes of each tag, keyed by lowercase name.
 */
function tagAttributes(
  html: string,
  tag: "link" | "meta",
): Map<string, string>[] {
  return [...html.matchAll(new RegExp(`<${tag}\\s[^<]{1,20000}`, "gi"))].map(
    ([source]) =>
      new Map(
        [...source.matchAll(/\s([a-z:-]{1,30})=(?:"([^"]*)"|'([^']*)')/gi)].map(
          (match) => [
            (match[1] ?? "").toLowerCase(),
            match[2] ?? match[3] ?? "",
          ],
        ),
      ),
  );
}

/**
 * Reads a content attribute from a standard metadata tag.
 *
 * @param html - The bounded BGG page markup.
 * @param property - The metadata property or name.
 * @returns The decoded attribute, or null.
 */
function metaContent(html: string, property: string): string | null {
  const value = tagAttributes(html, "meta")
    .find(
      (attributes) =>
        [attributes.get("property"), attributes.get("name")].some(
          (name) => name?.toLowerCase() === property,
        ) && attributes.get("content"),
    )
    ?.get("content");
  return value ? decodeHtml(value).trim() : null;
}

/**
 * Extracts unique taxonomy labels from embedded public page objects.
 *
 * @param html - The bounded BGG page markup.
 * @param type - The BGG taxonomy type to collect.
 * @returns At most fifty decoded labels.
 */
function taxonomy(html: string, type: string): string[] {
  const normalized = decodeHtml(html);
  const values = new Set<string>();
  for (const match of normalized.matchAll(/\{[^{}]{0,1000}\}/g)) {
    const fragment = match[0];
    if (!new RegExp(`"type"\\s*:\\s*"${type}"`, "i").test(fragment)) {
      continue;
    }
    const rawValue = fragment.match(/"value"\s*:\s*"((?:\\.|[^"\\])+)"/i)?.[1];
    if (!rawValue) continue;
    try {
      const value = JSON.parse(`"${rawValue}"`);
      if (typeof value === "string" && value.trim()) {
        values.add(value.trim().slice(0, maxTaxonomyLabelLength));
      }
    } catch {
      continue;
    }
  }
  return [...values].slice(0, 50);
}

/**
 * Bounds the taxonomy labels read from one BGG link collection.
 *
 * @param links - Untrusted link objects from the public JSON response.
 * @returns At most fifty trimmed, bounded labels.
 */
function linkLabels(links: readonly { name: string }[] | undefined): string[] {
  return (links ?? [])
    .map((link) => link.name.trim().slice(0, maxTaxonomyLabelLength))
    .filter(Boolean)
    .slice(0, 50);
}

/**
 * Accepts only artwork from BGG's public HTTPS image CDN.
 *
 * @param value - The untrusted metadata image URL.
 * @returns The trusted URL, or null.
 */
function trustedImage(value: string | null): string | null {
  const parsed = bggImageUrlSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/**
 * Parses BGG's public JSON item and statistics responses.
 *
 * Both payloads are untrusted and validated independently because statistics
 * are optional enrichment while the stable item record is required.
 *
 * @param itemResponse - The parsed public item response.
 * @param dynamicResponse - The parsed public statistics response, when available.
 * @param expectedBggId - The requested BoardGameGeek identifier.
 * @returns Normalized metadata, or null for malformed or unrelated data.
 */
export function parseBggJsonResponses(
  itemResponse: unknown,
  dynamicResponse: unknown,
  expectedBggId: number,
): BggMetadata | null {
  const parsedItem = geekdoItemResponseSchema.safeParse(itemResponse);
  if (!parsedItem.success || parsedItem.data.item.objectid !== expectedBggId) {
    return null;
  }

  const item = parsedItem.data.item;
  const parsedDynamic = geekdoDynamicResponseSchema.safeParse(dynamicResponse);
  const stats = parsedDynamic.success
    ? parsedDynamic.data.item.stats
    : undefined;
  const categories = linkLabels(item.links?.boardgamecategory);
  const minPlayers = wholeNumber(jsonNumber(item.minplayers, 1, 99)) ?? 1;
  const minPlaytime = wholeNumber(jsonNumber(item.minplaytime, 0, 10_000)) ?? 0;

  return {
    bggId: expectedBggId,
    bggRating: jsonNumber(stats?.average, 0, 10),
    categories,
    description: decodeHtml(item.short_description ?? "")
      .replaceAll(/\s+/g, " ")
      .trim()
      .slice(0, 10_000),
    expandsBggIds: [
      ...new Set(
        (item.links?.expandsboardgame ?? []).flatMap((link) =>
          link.objectid === undefined ? [] : [link.objectid],
        ),
      ),
    ],
    expansionBggIds: [
      ...new Set(
        (item.links?.boardgameexpansion ?? []).flatMap((link) =>
          link.objectid === undefined ? [] : [link.objectid],
        ),
      ),
    ],
    families: linkLabels(item.links?.boardgamefamily),
    imageUrl: trustedImage(item.imageurl ?? null),
    isExpansion:
      (item.subtypes ?? []).some((subtype) =>
        ["boardgameaccessory", "boardgameexpansion"].includes(subtype),
      ) || hasExpansionCategory(categories),
    maxPlayers:
      wholeNumber(jsonNumber(item.maxplayers, minPlayers, 99)) ?? minPlayers,
    maxPlaytime:
      wholeNumber(jsonNumber(item.maxplaytime, minPlaytime, 10_000)) ??
      minPlaytime,
    mechanics: linkLabels(item.links?.boardgamemechanic),
    minPlayers,
    minPlaytime,
    name: item.name.trim(),
    weight: jsonNumber(stats?.avgweight, 1, 5),
    yearPublished: wholeNumber(
      jsonNumber(
        item.yearpublished,
        earliestPublicationYear,
        latestPublicationYear,
      ),
    ),
  };
}

/**
 * Verifies that optional canonical metadata belongs to the requested game.
 *
 * @param html - The bounded BGG page markup.
 * @param expectedBggId - The requested BoardGameGeek identifier.
 * @returns Whether the page identity is absent or matches the request.
 */
function hasExpectedIdentity(html: string, expectedBggId: number): boolean {
  const canonical =
    metaContent(html, "og:url") ??
    tagAttributes(html, "link")
      .find(
        (attributes) => attributes.get("rel")?.toLowerCase() === "canonical",
      )
      ?.get("href");
  if (!canonical) return true;
  try {
    const url = new URL(decodeHtml(canonical));
    const identity = url.pathname.match(
      /^\/(?:boardgame|boardgameexpansion|boardgameaccessory|boardgameintegration)\/(\d+)/i,
    );
    return Number(identity?.[1]) === expectedBggId;
  } catch {
    return false;
  }
}

/**
 * Parses metadata embedded in one public BoardGameGeek HTML page.
 *
 * The parser consumes only public markup and never calls a BGG API. Every
 * extracted field remains bounded because the page is an untrusted boundary.
 *
 * @param html - The public game-page HTML.
 * @param expectedBggId - The requested BoardGameGeek identifier.
 * @returns Normalized metadata, or null for blocked or unrelated markup.
 */
export function parseBggHtmlPage(
  html: string,
  expectedBggId: number,
): BggMetadata | null {
  if (
    html.length === 0 ||
    html.length > maxHtmlLength ||
    /cf-chl-|Just a moment|Enable JavaScript and cookies/i.test(html) ||
    !hasExpectedIdentity(html, expectedBggId)
  ) {
    return null;
  }

  const rawTitle = metaContent(html, "og:title")?.slice(0, 500);
  const name = rawTitle
    ?.replace(/\s*\((?:18|19|20)\d{2}\).*$/, "")
    .replace(/\s*\|\s*BoardGameGeek.*$/i, "")
    .trim();
  if (!name) return null;

  const titleYear = rawTitle?.match(/\(((?:18|19|20)\d{2})\)/)?.[1];
  const description =
    metaContent(html, "og:description") ??
    metaContent(html, "description") ??
    "";
  const categories = taxonomy(html, "boardgamecategory");
  const canonical = metaContent(html, "og:url") ?? "";
  const minPlayers =
    wholeNumber(pageNumber(html, ["minplayers", "minPlayers"], 1, 99)) ?? 1;
  const minPlaytime =
    wholeNumber(pageNumber(html, ["minplaytime", "minPlaytime"], 0, 10_000)) ??
    0;
  return {
    bggId: expectedBggId,
    bggRating: pageNumber(html, ["average", "averageRating"], 0, 10),
    categories,
    description: description.replaceAll(/\s+/g, " ").slice(0, 10_000),
    expandsBggIds: [],
    expansionBggIds: [],
    families: taxonomy(html, "boardgamefamily"),
    imageUrl: trustedImage(metaContent(html, "og:image")),
    isExpansion:
      /\/boardgame(?:expansion|accessory)\//i.test(canonical) ||
      /"subtype"\s*:\s*"boardgameexpansion"/i.test(decodeHtml(html)) ||
      hasExpansionCategory(categories),
    maxPlayers: Math.max(
      minPlayers,
      wholeNumber(pageNumber(html, ["maxplayers", "maxPlayers"], 1, 99)) ?? 1,
    ),
    maxPlaytime: Math.max(
      minPlaytime,
      wholeNumber(
        pageNumber(html, ["maxplaytime", "maxPlaytime"], 0, 10_000),
      ) ?? 0,
    ),
    mechanics: taxonomy(html, "boardgamemechanic"),
    minPlayers,
    minPlaytime,
    name: name.slice(0, 160),
    weight: pageNumber(html, ["averageweight", "averageWeight"], 1, 5),
    yearPublished:
      wholeNumber(
        pageNumber(
          html,
          ["yearpublished", "yearPublished"],
          earliestPublicationYear,
          latestPublicationYear,
        ),
      ) ?? (titleYear ? Number(titleYear) : null),
  };
}
