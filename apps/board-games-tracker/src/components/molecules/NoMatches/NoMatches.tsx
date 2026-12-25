"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Button } from "@/components/atoms/Button/Button";
import { EmptyState } from "@/components/molecules/EmptyState/EmptyState";

/** Handler that clears the search and every filter. */
type NoMatchesProps = {
  onReset: () => void;
};

/**
 * Tells that the filters leave no game and offers to clear them.
 */
export function NoMatches({ onReset }: NoMatchesProps): ReactNode {
  const t = useTranslations("libraryFilters");
  return (
    <EmptyState
      action={
        <Button onClick={onReset} type="button">
          {t("clearFilters")}
        </Button>
      }
      icon={Search}
      title={t("noMatches")}
    />
  );
}
