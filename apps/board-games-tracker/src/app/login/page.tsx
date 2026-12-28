import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { AuthForm } from "@/components/organisms/AuthForm/AuthForm";
import { AuthShell } from "@/components/templates/AuthShell/AuthShell";
import { env } from "@/env";
import { isBootstrapRequired } from "@/server/bootstrap";
import { isMailConfigured } from "@/server/mail/config";
import { getSession } from "@/server/session";

/**
 * Authentication page metadata.
 *
 * @returns Localized metadata for the page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("metaTitle") };
}

/** Query parameters that choose between sign-in and registration. */
type LoginPageProps = {
  searchParams: Promise<{ mode?: string | string[] }>;
};

/**
 * Direct login and registration page.
 *
 * Rendering waits for a real request, because whether the form offers the
 * first-administrator setup depends on the live database and must never be
 * decided, or attempted, while the application is being built.
 *
 * @param root0 - Props.
 * @param root0.searchParams - URL query parameters supplied by Next.js.
 * @returns The rendered login page.
 */
export default async function LoginPage({
  searchParams,
}: LoginPageProps): Promise<ReactNode> {
  await connection();
  const [session, bootstrapRequired] = await Promise.all([
    getSession(),
    isBootstrapRequired(),
  ]);
  if (session) {
    redirect("/dashboard");
  }

  if (bootstrapRequired && !env.ADMIN_EMAIL) {
    const t = await getTranslations("auth");
    return (
      <AuthShell>
        <h1 className="text-primary text-[1.625rem] leading-tight font-bold tracking-tight">
          {t("bootstrapTitle")}
        </h1>
        <p className="text-muted-foreground mt-2">
          {t("bootstrapUnavailable")}
        </p>
      </AuthShell>
    );
  }

  const allowSignUp = bootstrapRequired || env.ALLOW_SIGN_UP;
  const mode =
    bootstrapRequired || (allowSignUp && (await searchParams).mode === "signup")
      ? "signup"
      : "login";

  return (
    <AuthShell>
      <AuthForm
        allowSignUp={allowSignUp}
        bootstrapRequired={bootstrapRequired}
        initialMode={mode}
        mailEnabled={isMailConfigured()}
      />
    </AuthShell>
  );
}
