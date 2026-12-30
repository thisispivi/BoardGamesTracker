"use client";

import { Check, Copy, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/atoms/Button/Button";
import { Fold } from "@/components/atoms/Fold/Fold";
import { Switch } from "@/components/atoms/Switch/Switch";
import { Tile } from "@/components/atoms/Tile/Tile";
import { ConfirmDialog } from "@/components/molecules/ConfirmDialog/ConfirmDialog";
import {
  getShareTokenAction,
  regenerateShareTokenAction,
  setSharingAction,
} from "@/server/actions/preferences";

/** Public-library settings currently persisted for the account. */
type SharingState = {
  collection: boolean;
  prices: boolean;
  wishlist: boolean;
};

/** Public URL and sharing settings displayed by the account card. */
type SharingCardProps = {
  appUrl: string;
  shareCollection: boolean;
  sharePrices: boolean;
  shareToken: string | null;
  shareWishlist: boolean;
};

/**
 * Opt-in controls for publishing a collection, a wishlist, and their prices.
 */
export function SharingCard({
  appUrl,
  shareCollection,
  sharePrices,
  shareToken,
  shareWishlist,
}: SharingCardProps): ReactNode {
  const [sharing, setSharing] = useState<SharingState>({
    collection: shareCollection,
    prices: sharePrices,
    wishlist: shareWishlist,
  });
  const [copied, setCopied] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [token, setToken] = useState(shareToken);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const t = useTranslations();
  const shareUrl = token ? `${appUrl}/share/${token}` : "";
  const sharesAnything = sharing.collection || sharing.wishlist;

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2_000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  /**
   * Saves every switch together so prices can never outlive what they describe.
   *
   * @param next - The switch positions to persist.
   */
  function save(next: SharingState): void {
    const prices = (next.collection || next.wishlist) && next.prices;
    setSharing({ ...next, prices });
    const formData = new FormData();
    if (next.collection) formData.set("shareCollection", "on");
    if (next.wishlist) formData.set("shareWishlist", "on");
    if (prices) formData.set("sharePrices", "on");
    startTransition(async () => {
      try {
        await setSharingAction(formData);
        setToken(await getShareTokenAction());
        router.refresh();
        toast.success(t("sharing.updated"));
      } catch {
        setSharing(sharing);
        toast.error(t("sharing.updateFailed"));
      }
    });
  }

  /**
   * Rotates the token, invalidating every link already handed out.
   */
  function regenerate(): void {
    startTransition(async () => {
      try {
        const updatedToken = await regenerateShareTokenAction();
        setToken(updatedToken);
        router.refresh();
        toast.success(t("sharing.regenerated"));
      } catch {
        toast.error(t("sharing.updateFailed"));
      }
    });
  }

  /**
   * Copies the sharing link, reporting a denied clipboard rather than failing.
   */
  function copyLink(): void {
    startTransition(async () => {
      try {
        const resolvedToken = await getShareTokenAction();
        if (!resolvedToken) {
          toast.error(t("sharing.copyFailed"));
          return;
        }
        await navigator.clipboard.writeText(`${appUrl}/share/${resolvedToken}`);
        setToken(resolvedToken);
        setCopied(true);
      } catch {
        toast.error(t("sharing.copyFailed"));
      }
    });
  }

  return (
    <Tile description={t("sharing.body")} title={t("sharing.title")}>
      <div aria-busy={pending}>
        <Switch
          checked={sharing.collection}
          description={t("sharing.shareCollectionHelp")}
          label={t("sharing.shareCollection")}
          onCheckedChange={(checked) =>
            save({ ...sharing, collection: checked })
          }
          pending={pending}
        />
        <Switch
          checked={sharing.wishlist}
          description={t("sharing.shareWishlistHelp")}
          label={t("sharing.shareWishlist")}
          onCheckedChange={(checked) => save({ ...sharing, wishlist: checked })}
          pending={pending}
        />
        <Switch
          checked={sharing.prices}
          description={t("sharing.sharePricesHelp")}
          disabled={!sharesAnything}
          label={t("sharing.sharePrices")}
          onCheckedChange={(checked) => save({ ...sharing, prices: checked })}
          pending={pending}
        />
        <Fold open={sharesAnything}>
          <div className="bg-muted mt-3 grid gap-3 rounded-xl px-4 py-3.5">
            {shareUrl ? (
              <code className="truncate font-sans font-semibold">
                {shareUrl}
              </code>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={copyLink}
                pending={pending}
                type="button"
                variant="surface"
              >
                {copied ? (
                  <Check aria-hidden="true" />
                ) : (
                  <Copy aria-hidden="true" />
                )}
                {copied ? t("sharing.copied") : t("sharing.copy")}
              </Button>
              <Button
                onClick={() => setIsConfirming(true)}
                pending={pending}
                type="button"
                variant="surface"
              >
                <RefreshCw aria-hidden="true" />
                {t("sharing.regenerate")}
              </Button>
              <ConfirmDialog
                action={async () => {
                  setIsConfirming(false);
                  regenerate();
                }}
                cancelLabel={t("common.cancel")}
                confirmLabel={t("sharing.regenerate")}
                description={t("sharing.regenerateBody")}
                fields={{}}
                onOpenChange={setIsConfirming}
                open={isConfirming}
                title={t("sharing.regenerateTitle")}
              />
            </div>
            <p className="text-muted-foreground text-[0.8125rem]">
              {t("sharing.linkWarning")}
            </p>
          </div>
        </Fold>
      </div>
    </Tile>
  );
}
