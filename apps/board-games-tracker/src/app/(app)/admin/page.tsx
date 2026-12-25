import { count, desc } from "drizzle-orm";
import { Activity, BookOpen, Users } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Tile } from "@/components/atoms/Tile/Tile";
import { AdminGamesPanel } from "@/components/organisms/AdminGamesPanel/AdminGamesPanel";
import { AdminTabs } from "@/components/organisms/AdminTabs/AdminTabs";
import { AdminUserActions } from "@/components/organisms/AdminUserActions/AdminUserActions";
import { AuditLogPanel } from "@/components/organisms/AuditLogPanel/AuditLogPanel";
import { getAuditLogPage } from "@/server/admin/auditLogs";
import { getAdminGamesPage } from "@/server/admin/games";
import { db } from "@/server/db";
import { collectionItems, user } from "@/server/db/schema";
import { requireAdmin } from "@/server/session";
import { cn } from "@/utils/cn";

/**
 * Administrator page metadata.
 *
 * @returns Localized metadata for the page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("admin.metaTitle") };
}

/**
 * User management, service health, collection, and audit console.
 *
 * @returns The rendered admin page.
 */
export default async function AdminPage(): Promise<ReactNode> {
  const [actor, t, format] = await Promise.all([
    requireAdmin(),
    getTranslations(),
    getFormatter(),
  ]);
  const [usersList, userCount, gameCount, initialAuditPage, initialGamesPage] =
    await Promise.all([
      db
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          banned: user.banned,
          createdAt: user.createdAt,
        })
        .from(user)
        .orderBy(desc(user.createdAt))
        .limit(100),
      db.select({ value: count() }).from(user),
      db.select({ value: count() }).from(collectionItems),
      getAuditLogPage(1),
      getAdminGamesPage(1, ""),
    ]);

  const totals = [
    {
      icon: Users,
      label: t("admin.users"),
      value: format.number(userCount[0]?.value ?? 0),
    },
    {
      icon: BookOpen,
      label: t("admin.items"),
      value: format.number(gameCount[0]?.value ?? 0),
    },
    {
      icon: Activity,
      label: t("admin.service"),
      value: t("admin.healthy"),
    },
  ];

  return (
    <AdminTabs
      panels={{
        activity: (
          <Tile title={t("admin.recent")}>
            <AuditLogPanel initialPage={initialAuditPage} />
          </Tile>
        ),
        games: (
          <Tile>
            <AdminGamesPanel initialPage={initialGamesPage} />
          </Tile>
        ),
        users: (
          <>
            <dl className="grid gap-3 md:grid-cols-3">
              {totals.map(({ icon: Icon, label, value }) => (
                <div className="bg-card rounded-2xl px-5.5 py-4.5" key={label}>
                  <dt className="flex items-center gap-2 font-semibold">
                    <Icon
                      aria-hidden="true"
                      className="text-primary size-4.75"
                    />
                    {label}
                  </dt>
                  <dd className="text-primary mt-1 text-[1.75rem] leading-tight font-bold tracking-tight">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <Tile description={t("admin.accessBody")} title={t("admin.access")}>
              <ul>
                {usersList.map((record) => (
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
                        {t(
                          record.role === "admin"
                            ? "admin.roles.admin"
                            : "admin.roles.user",
                        )}
                      </span>
                      <span
                        className={cn(
                          "font-semibold",
                          record.banned ? "text-danger" : "text-primary",
                        )}
                      >
                        {record.banned ? t("admin.banned") : t("admin.active")}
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
                        isSelf={record.id === actor.user.id}
                        user={record}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Tile>
          </>
        ),
      }}
    />
  );
}
