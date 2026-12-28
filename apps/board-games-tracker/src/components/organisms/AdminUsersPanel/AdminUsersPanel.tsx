"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { SearchField } from "@/components/atoms/SearchField/SearchField";
import { PagedList } from "@/components/molecules/PagedList/PagedList";
import { AdminUserActions } from "@/components/organisms/AdminUserActions/AdminUserActions";
import type { AdminUsersPage } from "@/core";
import { usePagedSearch } from "@/hooks/usePagedSearch";
import { getAdminUsersPageAction } from "@/server/actions/admin";
import { cn } from "@/utils/cn";

/** Signed-in administrator and the first page of accounts. */
type AdminUsersPanelProps = {
  actorId: string;
  initialPage: AdminUsersPage;
};

/**
 * Searchable, paginated list of every account with its management controls.
 */
export function AdminUsersPanel({
  actorId,
  initialPage,
}: AdminUsersPanelProps): ReactNode {
  const format = useFormatter();
  const t = useTranslations("admin");
  const { loadPage, pending, query, result, setQuery } = usePagedSearch({
    initialPage,
    load: getAdminUsersPageAction,
    loadErrorMessage: t("usersLoadError"),
  });

  return (
    <>
      <SearchField
        className="mb-3"
        label={t("searchUsers")}
        onValueChange={setQuery}
        placeholder={t("searchUsersPlaceholder")}
        value={query}
      />
      <PagedList
        loadingLabel={t("loadingUsers")}
        navigationLabel={t("access")}
        onPageChange={loadPage}
        page={result.page}
        pages={result.pages}
        pending={pending}
      >
        {result.users.length === 0 ? (
          <p className="text-muted-foreground py-12 text-center">
            {t("noUsers")}
          </p>
        ) : (
          <ul>
            {result.users.map((record) => (
              <li
                className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1 py-2.5 lg:grid-cols-[auto_minmax(0,1fr)_7rem_7rem_8rem_10rem]"
                key={record.id}
              >
                <Avatar name={record.name} />
                <div className="min-w-0">
                  <p className="truncate font-bold">{record.name}</p>
                  <p className="text-muted-foreground truncate">
                    {record.email}
                  </p>
                </div>
                <div className="col-start-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 lg:contents">
                  <span>
                    {t(record.role === "admin" ? "roles.admin" : "roles.user")}
                  </span>
                  <span
                    className={cn(
                      "font-semibold",
                      record.banned ? "text-danger" : "text-primary",
                    )}
                  >
                    {t(record.banned ? "banned" : "active")}
                  </span>
                  <span className="text-muted-foreground">
                    {format.dateTime(record.createdAt, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div className="col-start-2 lg:col-start-auto lg:justify-self-end">
                  <AdminUserActions
                    isSelf={record.id === actorId}
                    onChanged={() => loadPage(result.page)}
                    user={record}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </PagedList>
    </>
  );
}
