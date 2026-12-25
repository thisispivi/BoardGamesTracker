import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/atoms/Button/Button";
import { AuthShell } from "@/components/templates/AuthShell/AuthShell";
import { cn } from "@/utils/cn";

/**
 * Friendly application-wide 404 response.
 *
 * @returns The rendered not found.
 */
export default async function NotFound(): Promise<ReactNode> {
  const t = await getTranslations("notFound");
  return (
    <AuthShell>
      <h1 className="text-primary text-[1.625rem] leading-tight font-bold tracking-tight">
        {t("title")}
      </h1>
      <p className="text-muted-foreground mt-2">{t("body")}</p>
      <Link
        className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full")}
        href="/"
      >
        {t("home")}
      </Link>
    </AuthShell>
  );
}
