import "server-only";

import { revalidatePath } from "next/cache";

/** Routes that render the signed-in user's games, counts, or statistics. */
const libraryRoutes = [
  "/collection",
  "/wishlist",
  "/dashboard",
  "/stats",
  "/play",
  "/profile",
] as const;

/**
 * Revalidates every route that renders a user's own library.
 *
 * Adding, editing, or removing one entry changes the collection and wishlist
 * grids, the dashboard counters, the statistics charts, and the picker pool at
 * once, so they are invalidated together rather than per call site.
 */
export function revalidateLibraryRoutes(): void {
  for (const route of libraryRoutes) {
    revalidatePath(route);
  }
}

/**
 * Revalidates the account settings page, such as after a sharing change.
 */
export function revalidateSettingsRoutes(): void {
  revalidatePath("/settings");
}

/**
 * Revalidates the administrator console after an account or catalog change.
 */
export function revalidateAdminRoutes(): void {
  revalidatePath("/admin");
}

/**
 * Revalidates every route below the root layout, such as after a locale change.
 */
export function revalidateAllRoutes(): void {
  revalidatePath("/", "layout");
}

/**
 * Revalidates the account settings page along with every library route.
 */
export function revalidateAccountRoutes(): void {
  revalidateSettingsRoutes();
  revalidateLibraryRoutes();
}

/**
 * Revalidates the administrator console along with every library route.
 *
 * Game metadata is shared, so one correction changes what every user sees.
 */
export function revalidateSharedGameRoutes(): void {
  revalidateAdminRoutes();
  revalidateLibraryRoutes();
}
