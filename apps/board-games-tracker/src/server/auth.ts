import "server-only";

import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import { betterAuth } from "better-auth/minimal";
import { nextCookies } from "better-auth/next-js";
import { admin, haveIBeenPwned } from "better-auth/plugins";
import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";

import {
  accountNameLengthRange,
  passwordLengthRange,
  profileImageSchema,
} from "@/core";
import { env } from "@/env";
import { clearAuditAddresses, writeAuditEvent } from "@/server/audit";
import {
  isSupersededEmailChange,
  replaceShareLink,
  revokeEmailedLinks,
} from "@/server/auth/resetLinks";
import { isBootstrapRequired } from "@/server/bootstrap";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { sendAuthActionMail } from "@/server/mail/authMail";
import { isMailConfigured } from "@/server/mail/config";
import { isCurrentlyBanned } from "@/server/security/ban";
import { clientIpHeader, rateLimitNetwork } from "@/server/security/clientIp";
import { consumeRateLimit } from "@/server/security/rateLimit";
import { rateLimits } from "@/server/security/rateLimitPolicies";

const bannedUserMessage = "This account has been suspended.";
const mailEnabled = isMailConfigured();
const credentialsBodySchema = z.object({
  email: z.string().max(320).trim().pipe(z.email()),
});
const profileFieldsSchema = z.object({
  image: profileImageSchema.nullish(),
  name: z
    .string()
    .trim()
    .min(accountNameLengthRange.min)
    .max(accountNameLengthRange.max)
    .optional(),
});

/**
 * Refuses a display name or picture address the account may not hold.
 *
 * Better Auth stores any string for both, and every session lookup reads them
 * back, so an unbounded value would slow the whole installation down.
 *
 * @param fields - Account fields about to be written.
 */
function requireValidProfile(fields: unknown): void {
  if (!profileFieldsSchema.safeParse(fields).success) {
    throw APIError.from("BAD_REQUEST", {
      code: "INVALID_PROFILE",
      message: "The name or picture is not valid.",
    });
  }
}

/**
 * Reports whether an address is the configured `ADMIN_EMAIL`.
 *
 * @param email - The account's email address.
 * @returns Whether it matches, ignoring case; false when none is configured.
 */
function isConfiguredAdmin(email: string): boolean {
  return (
    env.ADMIN_EMAIL !== undefined &&
    email.toLowerCase() === env.ADMIN_EMAIL.toLowerCase()
  );
}

/**
 * Refuses an account this installation does not accept.
 *
 * The first account must use `ADMIN_EMAIL`; later ones need open sign-up.
 *
 * @param email - Address asking for an account.
 * @returns Whether the account would be the first administrator.
 */
async function requireOpenRegistration(email: string): Promise<boolean> {
  const bootstrapRequired = await isBootstrapRequired();
  if (bootstrapRequired ? !isConfiguredAdmin(email) : !env.ALLOW_SIGN_UP) {
    throw APIError.from("FORBIDDEN", {
      code: "SIGN_UP_DISABLED",
      message: "Registration is closed.",
    });
  }
  return bootstrapRequired;
}

/**
 * Better Auth server with hardened email/password sessions and RBAC.
 *
 * The first account becomes the administrator, and only `ADMIN_EMAIL` may
 * create it: without that setting, registration stays closed. A later account
 * matching `ADMIN_EMAIL` is promoted only when it resets its password through
 * the emailed link: the password chosen at sign-up may be a stranger's, and
 * only the reset proves one person holds both the mailbox and the password.
 */
export const auth = betterAuth({
  appName: "Board Games Tracker",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.NEXT_PUBLIC_APP_URL],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    usePlural: false,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: false,
    minPasswordLength: passwordLengthRange.min,
    maxPasswordLength: passwordLengthRange.max,
    autoSignIn: !mailEnabled,
    revokeSessionsOnPasswordReset: true,
    requireEmailVerification: mailEnabled,
    ...(mailEnabled
      ? {
          onPasswordReset: async ({
            user,
          }: {
            user: { email: string; id: string };
          }) => {
            await revokeEmailedLinks(user.id);
            await replaceShareLink(user.id);
            await writeAuditEvent({
              actorId: user.id,
              action: "auth.password_reset_completed",
              targetType: "user",
              targetId: user.id,
            });
            if (!isConfiguredAdmin(user.email)) return;
            const [promoted] = await db
              .update(schema.user)
              .set({ role: "admin", updatedAt: new Date() })
              .where(
                and(eq(schema.user.id, user.id), eq(schema.user.role, "user")),
              )
              .returning({ id: schema.user.id });
            if (promoted) {
              await writeAuditEvent({
                actorId: user.id,
                action: "auth.admin_email_promoted",
                targetType: "user",
                targetId: user.id,
              });
            }
          },
          resetPasswordTokenExpiresIn: 60 * 60,
          sendResetPassword: async (
            {
              user,
              url,
            }: {
              user: { email: string; id: string; name: string };
              url: string;
            },
            request?: Request,
          ) =>
            sendAuthActionMail({
              kind: "passwordReset",
              name: user.name,
              recipient: user.email,
              userId: user.id,
              url,
              ...(request === undefined ? {} : { request }),
            }),
        }
      : {}),
  },
  ...(mailEnabled
    ? {
        emailVerification: {
          autoSignInAfterVerification: false,
          expiresIn: 60 * 60,
          sendOnSignIn: true,
          sendOnSignUp: true,
          sendVerificationEmail: async (
            {
              user,
              url,
            }: {
              user: { email: string; id: string; name: string };
              url: string;
            },
            request?: Request,
          ) => {
            await sendAuthActionMail({
              kind: "verification",
              recipient: user.email,
              userId: user.id,
              url,
              ...(request === undefined ? {} : { request }),
            });
          },
        },
      }
    : {}),
  user: {
    changeEmail: {
      enabled: mailEnabled,
      ...(mailEnabled
        ? {
            sendChangeEmailConfirmation: async (
              {
                user,
                newEmail,
                url,
              }: {
                user: { email: string; id: string; name: string };
                newEmail: string;
                url: string;
              },
              request?: Request,
            ) =>
              sendAuthActionMail({
                kind: "emailChange",
                name: user.name,
                newEmail,
                recipient: user.email,
                userId: user.id,
                url,
                ...(request === undefined ? {} : { request }),
              }),
          }
        : {}),
    },
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        const [stored] = await db
          .select({ role: schema.user.role })
          .from(schema.user)
          .where(eq(schema.user.id, user.id))
          .limit(1);
        if (stored?.role === "admin") {
          throw APIError.from("FORBIDDEN", {
            code: "ADMIN_DELETION_REQUIRES_DEMOTION",
            message:
              "Another administrator must change this account's role before deletion.",
          });
        }
        await clearAuditAddresses(user.id);
      },
      ...(mailEnabled
        ? {
            deleteTokenExpiresIn: 60 * 60,
            sendDeleteAccountVerification: async (
              {
                user,
                url,
              }: {
                user: { email: string; id: string; name: string };
                url: string;
              },
              request?: Request,
            ) =>
              sendAuthActionMail({
                kind: "accountDeletion",
                name: user.name,
                recipient: user.email,
                userId: user.id,
                url,
                ...(request === undefined ? {} : { request }),
              }),
          }
        : {}),
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: false,
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 8 },
      "/sign-up/email": { window: 300, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
      "/send-verification-email": { window: 300, max: 3 },
      "/change-email": { window: 300, max: 3 },
      "/delete-user": { window: 300, max: 3 },
    },
  },
  advanced: {
    backgroundTasks: {
      handler: (promise) => after(() => promise),
    },
    cookiePrefix: "board_games_tracker",
    ipAddress: { ipAddressHeaders: [clientIpHeader] },
    useSecureCookies: env.NODE_ENV === "production",
    defaultCookieAttributes: {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path.startsWith("/admin/")) {
        throw APIError.from("FORBIDDEN", {
          code: "USE_ADMIN_CONSOLE",
          message: "Administrative operations require the application console.",
        });
      }
      if (ctx.path === "/sign-up/email") {
        const body = credentialsBodySchema.safeParse(ctx.body);
        await requireOpenRegistration(body.success ? body.data.email : "");
      }
      if (ctx.path === "/sign-up/email" || ctx.path === "/update-user") {
        requireValidProfile(ctx.body);
      }
      if (ctx.path === "/sign-in/email") {
        const body = credentialsBodySchema.safeParse(ctx.body);
        const address = ctx.headers?.get(clientIpHeader);
        const network = address ? rateLimitNetwork(address) : "unknown";
        const email = body.success ? body.data.email.toLowerCase() : "";
        if (
          email &&
          (!consumeRateLimit(
            `signInAccount:${email}:${network}`,
            rateLimits.signInAccount,
          ) ||
            !consumeRateLimit(
              `signInAccountTotal:${email}`,
              rateLimits.signInAccountTotal,
            ))
        ) {
          throw APIError.from("TOO_MANY_REQUESTS", {
            code: "ACCOUNT_RATE_LIMITED",
            message: "Too many sign-in attempts for this account.",
          });
        }
      }
      if (
        ctx.path === "/verify-email" &&
        (await isSupersededEmailChange(ctx.query?.token))
      ) {
        throw ctx.redirect("/login?error=INVALID_TOKEN");
      }
      const active = await getSessionFromCtx(ctx, {
        disableCookieCache: true,
      }).catch(() => null);
      if (!active?.user) return;
      if (!isCurrentlyBanned(active.user)) {
        if (ctx.path === "/change-email" && !active.user.emailVerified) {
          throw APIError.from("FORBIDDEN", {
            code: "EMAIL_NOT_VERIFIED",
            message: "Verify the current address before changing it.",
          });
        }
        if (ctx.path === "/change-password") {
          await revokeEmailedLinks(active.user.id);
        }
        return;
      }

      await db
        .delete(schema.session)
        .where(eq(schema.session.userId, active.user.id));
      throw APIError.from("FORBIDDEN", {
        code: "BANNED_USER",
        message: bannedUserMessage,
      });
    }),
    after: createAuthMiddleware(async (ctx) => {
      const failed = ctx.context.returned instanceof APIError;
      if (ctx.path === "/sign-in/email" && failed) {
        await writeAuditEvent({
          action: "auth.sign_in_failed",
          targetType: "session",
        });
      }
      if (ctx.path === "/change-password" && !failed) {
        const actorId = ctx.context.session?.user.id;
        await writeAuditEvent({
          ...(actorId === undefined ? {} : { actorId, targetId: actorId }),
          action: "auth.password_changed",
          targetType: "user",
        });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser) => {
          const bootstrapRequired = await requireOpenRegistration(
            newUser.email,
          );
          return {
            data: {
              ...newUser,
              role: bootstrapRequired ? "admin" : "user",
            },
          };
        },
      },
      update: {
        after: async (updated) => {
          await revokeEmailedLinks(updated.id);
        },
      },
    },
    session: {
      create: {
        after: async (newSession) => {
          await db.insert(schema.auditLogs).values({
            actorId: newSession.userId,
            action: "auth.session_created",
            targetType: "session",
            targetId: newSession.id,
            ipAddress: newSession.ipAddress,
            metadata: {},
          });
        },
      },
    },
  },
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
      bannedUserMessage,
    }),
    haveIBeenPwned({
      customPasswordCompromisedMessage:
        "This password appears in known data breaches.",
    }),
    nextCookies(),
  ],
});
