"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Button } from "@/components/atoms/Button/Button";
import { cn } from "@/utils/cn";

/** Results of one page, its position, and the loader for its neighbours. */
type PagedListProps = {
  children: ReactNode;
  loadingLabel: string;
  navigationLabel: string;
  onPageChange: (page: number) => void;
  page: number;
  pages: number;
  pending: boolean;
};

/**
 * One page of results with previous and next controls.
 *
 * The current results stay visible, dimmed, while the next page loads, and both
 * controls are disabled until it arrives.
 */
export function PagedList({
  children,
  loadingLabel,
  navigationLabel,
  onPageChange,
  page,
  pages,
  pending,
}: PagedListProps): ReactNode {
  const t = useTranslations();

  return (
    <>
      <div aria-busy={pending} className="min-h-32">
        <div
          className={cn(
            "transition-opacity",
            pending ? "opacity-35" : "opacity-100",
          )}
        >
          {children}
        </div>
        {pending ? (
          <span className="sr-only" role="status">
            {loadingLabel}
          </span>
        ) : null}
      </div>
      <nav
        aria-label={navigationLabel}
        className="mt-4 flex items-center justify-between gap-3"
      >
        <Button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          pending={pending}
          size="sm"
          type="button"
          variant="secondary"
        >
          <ChevronLeft aria-hidden="true" /> {t("common.previous")}
        </Button>
        <p className="font-semibold">{t("common.page", { page, pages })}</p>
        <Button
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          pending={pending}
          size="sm"
          type="button"
          variant="secondary"
        >
          {t("common.next")} <ChevronRight aria-hidden="true" />
        </Button>
      </nav>
    </>
  );
}
