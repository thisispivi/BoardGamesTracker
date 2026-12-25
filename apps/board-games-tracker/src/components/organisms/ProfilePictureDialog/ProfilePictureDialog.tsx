"use client";

import { Camera, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  type ChangeEvent,
  type ReactNode,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";

import { shrinkImage } from "@/client/shrinkImage";
import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Button } from "@/components/atoms/Button/Button";
import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import { SearchField } from "@/components/atoms/SearchField/SearchField";
import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import { Modal } from "@/components/molecules/Modal/Modal";
import { profilePictureResponseSchema } from "@/core";
import {
  chooseCoverPictureAction,
  removeProfilePictureAction,
} from "@/server/actions/profile";
import { normalizeSearchText } from "@/utils/search";

/** Covers offered at once; the search box reaches the others. */
const maxCovers = 40;

/** Game whose stored cover can become the picture. */
type CoverChoice = {
  id: string;
  imageUrl: string;
  name: string;
};

/** Current picture, the account's name, and the covers to choose from. */
type ProfilePictureDialogProps = {
  covers: CoverChoice[];
  image: string | null;
  name: string;
};

/**
 * Changes the profile picture: a photo, a cover from the shelf, or initials.
 */
export function ProfilePictureDialog({
  covers,
  image,
  name,
}: ProfilePictureDialogProps): ReactNode {
  const t = useTranslations("profile");
  const common = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const term = normalizeSearchText(query);
  const visible = covers
    .filter((cover) => normalizeSearchText(cover.name).includes(term))
    .slice(0, maxCovers);

  /**
   * Runs one change, then closes the dialog and shows the new picture.
   *
   * @param change - Saves the change and returns a message when it failed.
   */
  function apply(change: () => Promise<string | null>): void {
    startTransition(async () => {
      const error = await change().catch(() => t("pictureFailed"));
      if (error) {
        toast.error(error);
        return;
      }
      toast.success(t("pictureSaved"));
      setIsOpen(false);
      router.refresh();
    });
  }

  /**
   * Shrinks the chosen photo and uploads it.
   *
   * @param event - Change of the file field.
   */
  function upload(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    apply(async () => {
      const picture = await shrinkImage(file).catch(() => null);
      if (!picture) return t("pictureUnsupported");
      const response = await fetch("/api/profile-picture", {
        body: picture,
        method: "POST",
        signal: AbortSignal.timeout(30_000),
      });
      if (response.ok) return null;
      const payload = profilePictureResponseSchema.safeParse(
        await response.json(),
      );
      return payload.data?.error ?? t("pictureFailed");
    });
  }

  return (
    <Modal
      onOpenChange={setIsOpen}
      open={isOpen}
      title={t("picture")}
      trigger={
        <button
          aria-label={t("changePicture")}
          className="bg-background text-primary dark:bg-primary dark:text-primary-foreground absolute right-0 bottom-0.5 grid size-10.5 place-items-center rounded-full shadow-[0_0_0_5px_var(--side)] transition-transform hover:scale-108"
          type="button"
        >
          <Camera aria-hidden="true" className="size-5" />
        </button>
      }
    >
      <div aria-busy={isPending} className="space-y-5">
        <div className="flex items-center gap-4.5">
          <Avatar className="size-22 text-3xl" image={image} name={name} />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={isPending}
              onClick={() => fileRef.current?.click()}
              type="button"
            >
              {isPending ? (
                <AppSpinner className="size-4.5" label={common("loading")} />
              ) : (
                <Upload aria-hidden="true" />
              )}
              {t("uploadPhoto")}
            </Button>
            {image ? (
              <Button
                disabled={isPending}
                onClick={() =>
                  apply(async () => {
                    await removeProfilePictureAction();
                    return null;
                  })
                }
                type="button"
                variant="secondary"
              >
                <Trash2 aria-hidden="true" />
                {t("useInitials")}
              </Button>
            ) : null}
            <input
              accept="image/*"
              aria-label={t("uploadPhoto")}
              className="hidden"
              onChange={upload}
              ref={fileRef}
              type="file"
            />
          </div>
        </div>
        {covers.length > 0 ? (
          <section className="space-y-3">
            <h3 className="text-base font-bold">{t("useCover")}</h3>
            {covers.length > maxCovers ? (
              <SearchField
                label={t("searchCovers")}
                onValueChange={setQuery}
                placeholder={t("searchCovers")}
                value={query}
              />
            ) : null}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))] gap-2.5">
              {visible.map((cover) => (
                <Tooltip content={cover.name} key={cover.id}>
                  <button
                    aria-label={cover.name}
                    aria-pressed={cover.imageUrl === image}
                    className="aria-pressed:ring-accent rounded-full transition-transform hover:scale-106 disabled:opacity-55 aria-pressed:ring-4"
                    disabled={isPending}
                    onClick={() =>
                      apply(async () => {
                        const formData = new FormData();
                        formData.set("itemId", cover.id);
                        return (await chooseCoverPictureAction(formData))
                          ? null
                          : t("pictureFailed");
                      })
                    }
                    type="button"
                  >
                    <GameArtwork
                      className="rounded-full"
                      decorative
                      imageUrl={cover.imageUrl}
                      name={cover.name}
                      sizes="80px"
                    />
                  </button>
                </Tooltip>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </Modal>
  );
}
