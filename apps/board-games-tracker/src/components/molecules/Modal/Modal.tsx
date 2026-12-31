"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode, RefObject } from "react";

import { cn } from "@/utils/cn";

/** Content, wording, and visibility of a dialog. */
type ModalProps = {
  children: ReactNode;
  description?: string;
  headerAction?: ReactNode;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  returnFocusRef?: RefObject<HTMLElement | null>;
  size?: "sm" | "lg";
  title: string;
  trigger?: ReactNode;
  variant?: "modal" | "sheet";
};

/**
 * Dialog shared by every form and picker.
 *
 * It rises from the bottom edge on phones. On wider screens a `modal` opens in
 * the middle and a `sheet` slides in from the side. The header stays put while
 * the content scrolls; a trailing `ModalFooter` stays put as well.
 */
export function Modal({
  children,
  description,
  headerAction,
  onOpenChange = () => undefined,
  open,
  returnFocusRef,
  size = "sm",
  title,
  trigger,
  variant = "modal",
}: ModalProps): ReactNode {
  const t = useTranslations("common");
  return (
    <Dialog.Root {...(open === undefined ? {} : { onOpenChange, open })}>
      {trigger ? <Dialog.Trigger asChild>{trigger}</Dialog.Trigger> : null}
      <Dialog.Portal>
        <Dialog.Overlay className="overlay fixed inset-0 z-80" />
        <Dialog.Content
          {...(description === undefined
            ? { "aria-describedby": undefined }
            : {})}
          className={cn(
            "bg-card fixed inset-x-0 bottom-0 z-81 flex max-h-[90dvh] flex-col rounded-t-3xl focus:outline-none",
            variant === "sheet"
              ? "sheet-content md:inset-y-3.5 md:right-3.5 md:left-auto md:max-h-none md:w-120 md:rounded-3xl"
              : "modal-content md:inset-0 md:m-auto md:h-fit md:max-h-[86dvh] md:w-[calc(100%-2rem)] md:rounded-3xl",
            variant === "modal" &&
              (size === "lg" ? "md:max-w-3xl" : "md:max-w-lg"),
          )}
          onCloseAutoFocus={(event) => {
            if (!returnFocusRef) return;
            event.preventDefault();
            returnFocusRef.current?.focus();
          }}
        >
          <div className="flex shrink-0 items-start gap-1.5 pt-4.5 pr-4 pb-3 pl-5.5">
            <div className="mr-auto min-w-0 pt-0.5">
              <Dialog.Title className="text-primary text-[1.375rem] leading-tight font-bold tracking-tight wrap-anywhere">
                {title}
              </Dialog.Title>
              {description === undefined ? null : (
                <Dialog.Description className="text-muted-foreground mt-1.5 max-w-[60ch]">
                  {description}
                </Dialog.Description>
              )}
            </div>
            {headerAction}
            <Dialog.Close asChild>
              <button
                aria-label={t("close")}
                className="text-muted-foreground hover:bg-muted hover:text-primary grid size-9 shrink-0 place-items-center rounded-lg transition-colors"
                type="button"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5.5 pt-1 pb-5.5">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Buttons closing or confirming a dialog. */
type ModalFooterProps = {
  children: ReactNode;
};

/**
 * Keeps a dialog's buttons in view at the bottom while its content scrolls.
 */
export function ModalFooter({ children }: ModalFooterProps): ReactNode {
  return (
    <div className="bg-card sticky -bottom-5.5 z-10 -mx-1 -mb-5.5 flex flex-wrap justify-end gap-2 px-1 pt-4 pb-5.5 *:grow md:*:grow-0">
      {children}
    </div>
  );
}
