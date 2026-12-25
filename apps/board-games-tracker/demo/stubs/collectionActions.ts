/** Message raised if a read-only demo card ever reaches a library mutation. */
const readOnlyMessage = "The static demo cannot change the library.";

/**
 * Rejects every library mutation in the static demo.
 *
 * The demo bundles the product's collection components, which import the
 * collection server actions even when their controls are hidden. The demo's
 * Next.js configuration resolves that module here, because a static export
 * cannot contain server actions.
 *
 * @returns Never; the promise always rejects.
 */
async function rejectMutation(): Promise<never> {
  throw new Error(readOnlyMessage);
}

export {
  rejectMutation as addGameAction,
  rejectMutation as clearLibraryAction,
  rejectMutation as importBggCsvAction,
  rejectMutation as moveWishlistToCollectionAction,
  rejectMutation as removeGameAction,
  rejectMutation as restoreGameAction,
  rejectMutation as toggleFavoriteAction,
  rejectMutation as togglePlayedAction,
  rejectMutation as updateCollectionItemAction,
};
