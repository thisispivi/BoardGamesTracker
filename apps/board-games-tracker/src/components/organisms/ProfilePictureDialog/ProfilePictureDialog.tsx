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
import { pendingButtonProps } from "@/components/atoms/Button/pendingButton";
import { GameArtwork } from "@/components/atoms/GameArtwork/GameArtwork";
import { SearchField } from "@/components/atoms/SearchField/SearchField";
import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import { Modal } from "@/components/molecules/Modal/Modal";
import { PhotoCropper } from "@/components/molecules/PhotoCropper/PhotoCropper";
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

/** Photo waiting to be cropped and the address that shows it. */
type ChosenPhoto = {
  file: File;
  url: string;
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
  const [photo, setPhoto] = useState<ChosenPhoto | null>(null);
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const term = normalizeSearchText(query);
  const visible = covers
    .filter((cover) => normalizeSearchText(cover.name).includes(term))
    .slice(0, maxCovers);

  /**
   * Opens or closes the dialog, dropping an unfinished photo on the way out.
   *
   * @param next - Whether the dialog should be open.
   */
  function changeOpen(next: boolean): void {
    setIsOpen(next);
    if (!next) closePhoto();
  }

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
      changeOpen(false);
      router.refresh();
    });
  }

  /**
   * Opens the chosen photo for cropping.
   *
   * @param event - Change of the file field.
   */
  function pickPhoto(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) setPhoto({ file, url: URL.createObjectURL(file) });
  }

  /**
   * Leaves the crop step and frees the photo.
   */
  function closePhoto(): void {
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(null);
  }

  /**
   * Uploads the chosen part of the photo.
   *
   * @param area - Part of the photo to keep, in its own pixels.
   */
  function upload(area: Parameters<typeof shrinkImage>[1]): void {
    if (!photo) return;
    apply(async () => {
      const picture = await shrinkImage(photo.file, area).catch(() => null);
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
      onOpenChange={changeOpen}
      open={isOpen}
      title={t(photo ? "cropTitle" : "picture")}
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
      {photo ? (
        <PhotoCropper
          isPending={isPending}
          onCancel={closePhoto}
          onError={() => {
            closePhoto();
            toast.error(t("pictureUnsupported"));
          }}
          onSave={upload}
          photoUrl={photo.url}
        />
      ) : (
        <div aria-busy={isPending} className="space-y-5">
          <div className="flex items-center gap-4.5">
            <Avatar className="size-22 text-3xl" image={image} name={name} />
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => fileRef.current?.click()}
                pending={isPending}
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
                  onClick={() =>
                    apply(async () => {
                      await removeProfilePictureAction();
                      return null;
                    })
                  }
                  pending={isPending}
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
                onChange={pickPhoto}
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
                      className="aria-pressed:ring-accent rounded-full transition-transform hover:scale-106 aria-disabled:opacity-55 aria-pressed:ring-4"
                      {...pendingButtonProps(isPending, () =>
                        apply(async () => {
                          const formData = new FormData();
                          formData.set("itemId", cover.id);
                          return (await chooseCoverPictureAction(formData))
                            ? null
                            : t("pictureFailed");
                        }),
                      )}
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
      )}
    </Modal>
  );
}
