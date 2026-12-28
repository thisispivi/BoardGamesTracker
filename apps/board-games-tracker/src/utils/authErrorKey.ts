/** Refusal reported by the authentication client. */
type AuthError = { code?: string | undefined; status: number };

/** Message catalog keys that explain a refusal the user can act on. */
type AuthErrorKey =
  | "auth.banned"
  | "auth.passwordCompromised"
  | "auth.signUpDisabled"
  | "auth.tooManyAttempts"
  | "auth.tooManyRequests"
  | "reset.expired"
  | "settings.wrongPassword";

const errorKeys: Partial<Record<string, AuthErrorKey>> = {
  ACCOUNT_RATE_LIMITED: "auth.tooManyAttempts",
  BANNED_USER: "auth.banned",
  INVALID_PASSWORD: "settings.wrongPassword",
  INVALID_TOKEN: "reset.expired",
  PASSWORD_COMPROMISED: "auth.passwordCompromised",
  SIGN_UP_DISABLED: "auth.signUpDisabled",
};

/**
 * Maps a refused authentication request onto a translated message.
 *
 * Unrecognized refusals use the form's own text, so upstream wording never
 * reaches the account owner and no reason is guessed.
 *
 * @param error - Refusal reported by the authentication client.
 * @param fallback - Key describing the action that failed.
 * @returns The message catalog key describing the failure.
 */
export function authErrorKey<TKey extends string>(
  error: AuthError,
  fallback: TKey,
): AuthErrorKey | TKey {
  const known = errorKeys[error.code ?? ""];
  if (known) return known;
  return error.status === 429 ? "auth.tooManyRequests" : fallback;
}
