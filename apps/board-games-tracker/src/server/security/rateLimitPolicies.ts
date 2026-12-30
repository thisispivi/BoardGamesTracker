import "server-only";

/** How many operations one caller may make inside a fixed window. */
export type RateLimitPolicy = {
  limit: number;
  windowMs: number;
};

const minuteMs = 60_000;
const tenMinutesMs = 10 * minuteMs;

/**
 * Every rate limit the application enforces, named by the operation it guards.
 *
 * Kept in one place so review can see each allowance next to the others; the
 * key passed to `consumeRateLimit` still names the caller.
 */
export const rateLimits = {
  /** Requests one caller identity may send through the proxy. */
  proxyRequests: { limit: 300, windowMs: minuteMs },
  /**
   * Requests from one client network, whichever sessions they carry. It leaves
   * room for a household behind one address, yet stops one machine from adding
   * a budget per saved session cookie.
   */
  networkRequests: { limit: 1_200, windowMs: minuteMs },
  /**
   * Covers one client may have resized. Above `proxyRequests` because a fast
   * scroll through a large library asks for hundreds the first time.
   */
  imageRequests: { limit: 900, windowMs: minuteMs },
  /** Shared-library pages, the most expensive ones a visitor can open. */
  sharePage: { limit: 60, windowMs: minuteMs },
  /**
   * Backstop once a session is resolved. It sits above `proxyRequests` so the
   * proxy answers an ordinary flood with 429 first; tripping this one reads to
   * the user as being signed out, so it only catches requests the proxy never
   * sees, such as router prefetches.
   */
  userRequests: { limit: 600, windowMs: minuteMs },
  /** Library windows; fast scrolling needs a few per second. */
  libraryPage: { limit: 120, windowMs: minuteMs },
  /** BoardGameGeek searches from the add dialog. */
  gameSearch: { limit: 20, windowMs: minuteMs },
  /** BoardGameGeek metadata reads for the game a user selected. */
  gameMetadata: { limit: 30, windowMs: minuteMs },
  /** Games added from the add dialog. */
  addGame: { limit: 10, windowMs: minuteMs },
  /** Removed games put back with the undo button. */
  restoreGame: { limit: 60, windowMs: minuteMs },
  /** Profile pictures uploaded or replaced by one account. */
  profilePicture: { limit: 10, windowMs: minuteMs },
  /**
   * Imports, from a BoardGameGeek CSV or an application export. Each may fetch
   * metadata for up to 2,000 unknown games, so a looser limit would let one
   * account make the server hammer BoardGameGeek and get its address blocked
   * for every user. Both kinds share one allowance.
   */
  collectionImport: { limit: 2, windowMs: tenMinutesMs },
  /**
   * Whole-account exports. A workbook is the most expensive response the
   * application produces, so this is well below what an interactive user needs.
   */
  userDataExport: { limit: 10, windowMs: tenMinutesMs },
  /**
   * Changes to what an account shares. Each writes an audit event, so a looser
   * limit would let one account bury everyone else's.
   */
  sharingChange: { limit: 40, windowMs: tenMinutesMs },
  /** Verification messages sent to one address, which its owner may not have asked for. */
  authMail: { limit: 5, windowMs: tenMinutesMs },
  /** Account import and export requests from one client network. */
  userDataRequests: { limit: 60, windowMs: minuteMs },
  /** Locale changes from one client address. */
  localeChange: { limit: 30, windowMs: minuteMs },
  /**
   * Sign-in attempts against one email address, from any client address.
   * Better Auth's own limit is per client address only, so without this a
   * caller spreading guesses over many addresses is never slowed. A stranger
   * can use it to hold one account's sign-in for ten minutes; that is the
   * price of capping guesses at two per minute.
   */
  signInAccount: { limit: 20, windowMs: tenMinutesMs },
  signInAccountTotal: { limit: 200, windowMs: tenMinutesMs },
  /** Password-reset completions one account may attempt. */
  passwordResetAccount: { limit: 5, windowMs: tenMinutesMs },
  /**
   * Password-reset completions across every account. It only sheds load, and
   * only a verified link spends it, so a stranger cannot lock the form for
   * legitimate recipients.
   */
  passwordResetGlobal: { limit: 600, windowMs: tenMinutesMs },
} as const satisfies Record<string, RateLimitPolicy>;
