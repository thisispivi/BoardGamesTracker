"use server";

import "server-only";

import { isPasswordCompromised } from "better-auth/plugins";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { type CollectionActionState, newPasswordSchema } from "@/core";
import { writeAuditEvent } from "@/server/audit";
import {
  applyPasswordReset,
  verifyPasswordResetToken,
} from "@/server/auth/passwordReset";
import { isUserCurrentlyBanned } from "@/server/security/ban";
import { consumeRateLimit } from "@/server/security/rateLimit";
import { rateLimits } from "@/server/security/rateLimitPolicies";

/**
 * Completes an administrator-issued password reset for an anonymous visitor.
 *
 * The signed token is the only authorization, so it is verified before the
 * password is read, and every failure returns the same message so the form
 * cannot be used to discover which links or accounts exist. The per-account
 * allowance is spent only by a token that already verified, so an unauthorized
 * visitor cannot exhaust another account's attempts.
 *
 * @param _previous - The previous server-action state.
 * @param formData - The submitted form data.
 * @returns The outcome of the authorized server action.
 */
export async function resetPasswordAction(
  _previous: CollectionActionState,
  formData: FormData,
): Promise<CollectionActionState> {
  const t = await getTranslations();
  const parsedToken = z
    .string()
    .min(1)
    .max(4_000)
    .safeParse(formData.get("token"));
  if (!parsedToken.success)
    return { success: false, message: t("reset.invalid") };
  const token = parsedToken.data;
  if (
    !consumeRateLimit("passwordResetAttempts", rateLimits.passwordResetGlobal)
  ) {
    return { success: false, message: t("reset.tooMany") };
  }

  const userId = await verifyPasswordResetToken(token);
  const password = newPasswordSchema.safeParse(formData.get("password"));
  if (!userId || !password.success || (await isUserCurrentlyBanned(userId))) {
    return { success: false, message: t("reset.invalid") };
  }
  if (
    !consumeRateLimit(
      `passwordReset:${userId}`,
      rateLimits.passwordResetAccount,
    )
  ) {
    return { success: false, message: t("reset.tooMany") };
  }

  const compromised = await isPasswordCompromised(password.data).catch(
    () => null,
  );
  if (compromised === null) {
    return { success: false, message: t("reset.unavailable") };
  }
  if (compromised) {
    return { success: false, message: t("reset.compromised") };
  }

  if (!(await applyPasswordReset(userId, password.data, token))) {
    return { success: false, message: t("reset.invalid") };
  }
  await writeAuditEvent({
    actorId: userId,
    action: "auth.password_reset_completed",
    targetType: "user",
    targetId: userId,
  });
  return { success: true, message: t("reset.done") };
}
