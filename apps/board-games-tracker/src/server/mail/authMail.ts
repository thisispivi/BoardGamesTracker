import "server-only";

import type { TransactionalMailKind } from "@/core";
import { env } from "@/env";
import { log } from "@/server/logger";
import { sendTransactionalMail } from "@/server/mail/sender";
import { buildTransactionalMail, getMailLocale } from "@/server/mail/templates";
import { getDisplayPreferences } from "@/server/preferences/preferences";
import { consumeRateLimit } from "@/server/security/rateLimit";
import { rateLimits } from "@/server/security/rateLimitPolicies";
import { normalizeMailActionUrl } from "@/utils/mailActionUrl";

/** Values supplied by Better Auth for an account-action message. */
type AuthActionMailInput = {
  kind: TransactionalMailKind;
  name?: string;
  newEmail?: string;
  recipient: string;
  request?: Request;
  url: string;
  userId: string;
};

/**
 * Validates and delivers one Better Auth action message.
 *
 * The language and appearance saved on the account win; the request only decides
 * the language of an account that never picked one.
 *
 * @param input - Better Auth recipient and signed action details.
 * @returns A promise that resolves after the delivery attempt finishes.
 */
export async function sendAuthActionMail(
  input: AuthActionMailInput,
): Promise<void> {
  const actionUrl = normalizeMailActionUrl(
    input.url,
    env.NEXT_PUBLIC_APP_URL,
    env.BETTER_AUTH_URL,
  );
  if (!actionUrl) {
    log("error", "mail_action_url_rejected", { kind: input.kind });
    return;
  }

  if (
    !consumeRateLimit(
      `authMail:${input.recipient.toLowerCase()}`,
      rateLimits.authMail,
    )
  ) {
    log("warn", "auth_mail_rate_limited", { kind: input.kind });
    return;
  }

  const display = await getDisplayPreferences(input.userId);
  const mail = await buildTransactionalMail({
    actionUrl,
    appUrl: env.NEXT_PUBLIC_APP_URL,
    kind: input.kind,
    locale: display.locale ?? getMailLocale(input.request),
    theme: display.theme ?? "system",
    ...(input.name === undefined ? {} : { name: input.name }),
    ...(input.newEmail === undefined ? {} : { newEmail: input.newEmail }),
  });
  await sendTransactionalMail(input.recipient, mail);
}
