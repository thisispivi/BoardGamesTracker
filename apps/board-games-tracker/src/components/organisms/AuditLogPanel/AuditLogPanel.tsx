"use client";

import { useFormatter, useTranslations } from "next-intl";
import { type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";

import { PagedList } from "@/components/molecules/PagedList/PagedList";
import type { AuditLogPage } from "@/core";
import { getAuditLogPageAction } from "@/server/actions/admin";

/** Initial paginated audit records displayed by the administration panel. */
type AuditLogPanelProps = { initialPage: AuditLogPage };

/**
 * Paginated audit log that updates only its own scrollable result region.
 *
 * @param root0 - Props.
 * @param root0.initialPage - First server-rendered page of paginated records.
 * @returns The rendered audit log panel.
 */
export function AuditLogPanel({ initialPage }: AuditLogPanelProps): ReactNode {
  const format = useFormatter();
  const t = useTranslations();
  const [result, setResult] = useState(initialPage);
  const [pending, startTransition] = useTransition();

  /**
   * Loads one audit page while preserving the currently rendered results.
   *
   * @param page - One-based audit page number to request.
   */
  function loadPage(page: number): void {
    if (pending || page < 1 || page > result.pages) return;
    startTransition(async () => {
      try {
        setResult(await getAuditLogPageAction(page));
      } catch {
        toast.error(t("admin.loadError"));
      }
    });
  }

  return (
    <PagedList
      loadingLabel={t("admin.loading")}
      navigationLabel={t("admin.trail")}
      onPageChange={loadPage}
      page={result.page}
      pages={result.pages}
      pending={pending}
    >
      <ul>
        {result.events.map((event) => (
          <li
            className="flex flex-wrap items-baseline justify-between gap-x-4 py-2"
            key={event.id}
          >
            <span className="min-w-0 wrap-anywhere">
              <strong className="font-semibold">{event.action}</strong>{" "}
              <span className="text-muted-foreground">
                {event.actorName ?? t("admin.system")}, {event.targetType}
              </span>
            </span>
            <time className="text-muted-foreground">
              {format.dateTime(new Date(event.createdAt), {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </time>
          </li>
        ))}
      </ul>
      {result.events.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center">
          {t("admin.noEvents")}
        </p>
      ) : null}
    </PagedList>
  );
}
