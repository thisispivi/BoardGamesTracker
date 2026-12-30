"use client";

import "react-easy-crop/react-easy-crop.css";

import { Check, ZoomIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import Cropper from "react-easy-crop";

import { AppSpinner } from "@/components/atoms/AppSpinner/AppSpinner";
import { Button } from "@/components/atoms/Button/Button";

/** Largest magnification of the photo. */
const maxZoom = 4;

/** Part of the photo inside the circle, in the photo's own pixels. */
type PhotoArea = {
  height: number;
  width: number;
  x: number;
  y: number;
};

/** Photo to cut, and what to do with the chosen part. */
type PhotoCropperProps = {
  isPending: boolean;
  onCancel: () => void;
  onError: () => void;
  onSave: (area: PhotoArea) => void;
  photoUrl: string;
};

/**
 * Lets the user move and zoom a photo behind a circle and keep what it shows.
 */
export function PhotoCropper({
  isPending,
  onCancel,
  onError,
  onSave,
  photoUrl,
}: PhotoCropperProps): ReactNode {
  const t = useTranslations("profile");
  const common = useTranslations("common");
  const [area, setArea] = useState<PhotoArea | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  return (
    <div aria-busy={isPending} className="grid gap-4">
      <p className="text-muted-foreground">{t("cropHelp")}</p>
      <div className="bg-side relative h-[min(20rem,45dvh)] overflow-hidden rounded-2xl">
        <Cropper
          aspect={1}
          crop={crop}
          cropperProps={{ "aria-label": t("cropTitle") }}
          cropShape="round"
          disableAutomaticStylesInjection
          image={photoUrl}
          maxZoom={maxZoom}
          mediaProps={{ onError }}
          objectFit="contain"
          onCropChange={setCrop}
          onCropComplete={(_, pixels) => setArea(pixels)}
          onZoomChange={setZoom}
          showGrid={false}
          zoom={zoom}
        />
      </div>
      <label className="flex items-center gap-3 font-semibold">
        <ZoomIn aria-hidden="true" className="text-primary size-5 shrink-0" />
        <span className="sr-only">{t("zoom")}</span>
        <input
          className="accent-primary h-9 w-full cursor-pointer"
          max={maxZoom}
          min={1}
          onChange={(event) => setZoom(Number(event.target.value))}
          step={0.01}
          type="range"
          value={zoom}
        />
      </label>
      <div className="flex flex-wrap justify-end gap-2 *:grow md:*:grow-0">
        <Button
          onClick={onCancel}
          pending={isPending}
          type="button"
          variant="secondary"
        >
          {common("cancel")}
        </Button>
        <Button
          disabled={area === null}
          onClick={() => {
            if (area) onSave(area);
          }}
          pending={isPending}
          type="button"
        >
          {isPending ? (
            <AppSpinner className="size-4.5" label={common("loading")} />
          ) : (
            <Check aria-hidden="true" />
          )}
          {t("savePhoto")}
        </Button>
      </div>
    </div>
  );
}
