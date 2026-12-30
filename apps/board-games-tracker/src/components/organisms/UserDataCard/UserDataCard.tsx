"use client";

import { DatabaseBackup, Download, LibraryBig, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button } from "@/components/atoms/Button/Button";
import { Tile } from "@/components/atoms/Tile/Tile";
import { SettingRow } from "@/components/molecules/SettingRow/SettingRow";
import { ImportCollectionDialog } from "@/components/organisms/ImportCollectionDialog/ImportCollectionDialog";
import {
  maxPortableItems,
  type UserDataFormat,
  userDataImportResponseSchema,
} from "@/core";

const formats = ["json", "csv", "xlsx", "sql"] as const;

/** Longest wait for a transfer; an import reads BoardGameGeek for about a minute, in milliseconds. */
const transferTimeoutMs = 180_000;

/**
 * Export and restore controls for the current user's portable app data.
 */
export function UserDataCard(): ReactNode {
  const [exporting, setExporting] = useState<UserDataFormat | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const t = useTranslations("data");

  /**
   * Downloads the library, or says why it cannot be exported.
   *
   * @param format - File format picked by the user.
   * @returns A promise that resolves once the download starts or fails.
   */
  async function exportData(format: UserDataFormat): Promise<void> {
    setExporting(format);
    try {
      const response = await fetch(`/api/user-data?format=${format}`, {
        signal: AbortSignal.timeout(transferTimeoutMs),
      });
      if (!response.ok) {
        toast.error(
          response.status === 413
            ? t("exportTooLarge", { count: maxPortableItems })
            : response.status === 429
              ? t("tooMany")
              : t("exportFailed"),
        );
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download =
        /filename="([^"]+)"/.exec(
          response.headers.get("content-disposition") ?? "",
        )?.[1] ?? `board-games-tracker.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      toast.error(t("exportFailed"));
    } finally {
      setExporting(null);
    }
  }

  /**
   * Uploads a bounded portable export to the authenticated import endpoint.
   *
   * @param file - Export chosen on the device.
   * @returns A promise that resolves after the selected import is processed.
   */
  async function importData(file: File): Promise<void> {
    const body = new FormData();
    body.set("file", file);
    setImporting(true);
    try {
      const response = await fetch("/api/user-data", {
        method: "POST",
        body,
        signal: AbortSignal.timeout(transferTimeoutMs),
      });
      const payload = userDataImportResponseSchema.safeParse(
        await response.json(),
      );
      if (!response.ok || !payload.success || !payload.data.success) {
        const error = payload.success ? payload.data.error : undefined;
        toast.error(
          error === "too_large"
            ? t("tooLarge")
            : error === "library_full"
              ? t("libraryFull", { count: maxPortableItems })
              : error === "too_many_requests"
                ? t("tooMany")
                : error === "unsupported_format"
                  ? t("unsupported")
                  : error === "import_failed" || response.status >= 500
                    ? t("serverError")
                    : t("invalid"),
        );
        return;
      }
      const { imported, skipped, submitted } = payload.data;
      if (skipped > 0) {
        toast.warning(t("importedPartially", { imported, skipped, submitted }));
      } else {
        toast.success(t("imported", { count: imported }));
      }
      router.refresh();
    } catch {
      toast.error(t("serverError"));
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <Tile description={t("exportBody")} title={t("exportTitle")}>
        <div className="flex flex-wrap gap-2">
          {formats.map((format) => (
            <Button
              key={format}
              onClick={() => void exportData(format)}
              pending={exporting !== null}
              type="button"
              variant="secondary"
            >
              {exporting === format ? (
                <AppSpinner className="size-4.5" label={t("exporting")} />
              ) : (
                <Download aria-hidden="true" />
              )}
              {format.toUpperCase()}
            </Button>
          ))}
        </div>
      </Tile>
      <Tile title={t("importTitle")}>
        <SettingRow
          description={t("importBody")}
          icon={DatabaseBackup}
          title={t("backupTitle")}
        >
          <Button
            onClick={() => fileRef.current?.click()}
            pending={importing}
            type="button"
            variant="secondary"
          >
            {importing ? (
              <AppSpinner className="size-4.5" label={t("importing")} />
            ) : (
              <Upload aria-hidden="true" />
            )}
            {importing ? t("importing") : t("import")}
          </Button>
          <input
            accept=".json,.csv,.xlsx,.sql,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/sql"
            aria-label={t("file")}
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void importData(file);
            }}
            ref={fileRef}
            type="file"
          />
        </SettingRow>
        <SettingRow
          description={t("bggBody")}
          icon={LibraryBig}
          title={t("bggTitle")}
        >
          <ImportCollectionDialog />
        </SettingRow>
      </Tile>
    </>
  );
}
