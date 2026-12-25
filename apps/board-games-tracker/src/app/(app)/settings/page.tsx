import { Coins, Languages, Palette } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Tile } from "@/components/atoms/Tile/Tile";
import { AboutProject } from "@/components/molecules/AboutProject/AboutProject";
import { CurrencySelect } from "@/components/molecules/CurrencySelect/CurrencySelect";
import { ExpansionsSwitch } from "@/components/molecules/ExpansionsSwitch/ExpansionsSwitch";
import { LocaleSelect } from "@/components/molecules/LocaleSelect/LocaleSelect";
import { SettingRow } from "@/components/molecules/SettingRow/SettingRow";
import { ThemePicker } from "@/components/molecules/ThemePicker/ThemePicker";
import { ClearLibraryCard } from "@/components/organisms/ClearLibraryCard/ClearLibraryCard";
import { SettingsTabs } from "@/components/organisms/SettingsTabs/SettingsTabs";
import { SharingCard } from "@/components/organisms/SharingCard/SharingCard";
import { UserDataCard } from "@/components/organisms/UserDataCard/UserDataCard";
import { env } from "@/env";
import { setThemeAction } from "@/server/actions/preferences";
import { getUserPreferences } from "@/server/preferences/preferences";
import { requireUser } from "@/server/session";

/**
 * Settings page metadata.
 *
 * @returns Localized metadata for the page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("settings.title") };
}

/**
 * Preferences, sharing, and data of the signed-in account, one topic at a time.
 *
 * @returns The rendered settings page.
 */
export default async function SettingsPage(): Promise<ReactNode> {
  const session = await requireUser();
  const [preferences, t] = await Promise.all([
    getUserPreferences(session.user.id),
    getTranslations(),
  ]);

  return (
    <SettingsTabs
      panels={{
        about: <AboutProject />,
        clear: (
          <Tile description={t("clear.intro")} title={t("clear.sectionTitle")}>
            <ClearLibraryCard library="collection" />
            <ClearLibraryCard library="wishlist" />
          </Tile>
        ),
        data: <UserDataCard />,
        general: (
          <>
            <Tile icon={Palette} title={t("theme.label")}>
              <ThemePicker onSave={setThemeAction} />
            </Tile>
            <Tile>
              <SettingRow icon={Languages} title={t("locale.language")}>
                <LocaleSelect />
              </SettingRow>
              <SettingRow
                description={t("settings.currencyBody")}
                icon={Coins}
                title={t("settings.currency")}
              >
                <CurrencySelect initialCurrency={preferences.currency} />
              </SettingRow>
              <ExpansionsSwitch initialOpen={preferences.expansionsOpen} />
            </Tile>
          </>
        ),
        sharing: (
          <SharingCard
            appUrl={env.NEXT_PUBLIC_APP_URL}
            shareCollection={preferences.shareCollection}
            sharePrices={preferences.sharePrices}
            shareToken={preferences.shareToken}
            shareWishlist={preferences.shareWishlist}
          />
        ),
      }}
    />
  );
}
