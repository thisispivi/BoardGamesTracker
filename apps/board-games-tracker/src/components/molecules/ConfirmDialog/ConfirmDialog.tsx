"use client";

import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { type ReactNode, useRef } from "react";

import { Button } from "@/components/atoms/Button/Button";
import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import { LabeledField } from "@/components/molecules/LabeledField/LabeledField";

/** Properties that configure a destructive-action confirmation dialog. */
type ConfirmDialogProps = {
  action: (formData: FormData) => Promise<void>;
  cancelLabel: string;
  confirmLabel: string;
  description: string;
  fields: Record<string, string>;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  passwordLabel?: string;
  passwordPlaceholder?: string;
  title: string;
  tooltip?: string;
  trigger?: React.ReactNode;
};

/** Dialog trigger and the explanation shown when hovering it. */
type TriggerWithTooltipProps = {
  children: React.ReactElement;
  tooltip: string | undefined;
};

/**
 * Explains a trigger on hover, leaving one without an explanation untouched.
 *
 * The tooltip wraps the dialog trigger rather than the other way round, so the
 * trigger keeps control of the element it renders.
 *
 * @param root0 - Props.
 * @param root0.children - Dialog trigger rendered by the wrapper.
 * @param root0.tooltip - Localized explanation, when the caller supplies one.
 * @returns The trigger, explained on hover when a tooltip was given.
 */
function TriggerWithTooltip({
  children,
  tooltip,
}: TriggerWithTooltipProps): ReactNode {
  return tooltip ? <Tooltip content={tooltip}>{children}</Tooltip> : children;
}

/**
 * Animated in-app confirmation dialog for a server-side form action.
 *
 * @param root0 - Props.
 * @param root0.action - Server action invoked by the form.
 * @param root0.cancelLabel - Localized label for the cancel control.
 * @param root0.confirmLabel - Localized label for the confirmation control.
 * @param root0.description - Localized explanatory text shown to the user.
 * @param root0.fields - Additional form controls rendered in the dialog.
 * @param root0.onOpenChange - Callback invoked with the next open state when the caller owns it.
 * @param root0.open - Externally owned open state, for callers without a trigger element.
 * @param root0.passwordLabel - The optional deletion-password label.
 * @param root0.passwordPlaceholder - The optional deletion-password placeholder.
 * @param root0.title - Localized heading displayed by the component.
 * @param root0.tooltip - Localized explanation revealed on hovering the trigger.
 * @param root0.trigger - Interactive element that opens the dialog, when the dialog owns its own state.
 * @returns The rendered confirm dialog.
 */
export function ConfirmDialog({
  action,
  cancelLabel,
  confirmLabel,
  description,
  fields,
  onOpenChange = () => undefined,
  open,
  passwordLabel,
  passwordPlaceholder,
  title,
  tooltip,
  trigger,
}: ConfirmDialogProps): ReactNode {
  const opener = useRef<Element | null>(null);
  return (
    <AlertDialog.Root {...(open === undefined ? {} : { onOpenChange, open })}>
      {trigger ? (
        <TriggerWithTooltip tooltip={tooltip}>
          <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
        </TriggerWithTooltip>
      ) : null}
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="overlay fixed inset-0 z-90" />
        <AlertDialog.Content
          className="modal-content bg-card fixed inset-x-0 bottom-0 z-91 max-h-[90dvh] overflow-y-auto rounded-t-3xl p-5.5 focus:outline-none md:inset-0 md:m-auto md:h-fit md:max-w-md md:rounded-3xl"
          onCloseAutoFocus={(event) => {
            if (trigger) return;
            event.preventDefault();
            if (opener.current instanceof HTMLElement) opener.current.focus();
          }}
          onOpenAutoFocus={() => {
            opener.current = document.activeElement;
          }}
        >
          <AlertDialog.Title className="text-primary text-[1.375rem] leading-tight font-bold tracking-tight wrap-anywhere">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="text-muted-foreground mt-1.5">
            {description}
          </AlertDialog.Description>
          <form action={action} className="mt-5 space-y-5">
            {Object.entries(fields).map(([name, value]) => (
              <input key={name} name={name} type="hidden" value={value} />
            ))}
            {passwordLabel ? (
              <LabeledField label={passwordLabel}>
                <input
                  autoComplete="current-password"
                  className="field-input"
                  name="password"
                  placeholder={passwordPlaceholder}
                  required
                  type="password"
                />
              </LabeledField>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2 *:grow md:*:grow-0">
              <AlertDialog.Cancel asChild>
                <Button type="button" variant="secondary">
                  {cancelLabel}
                </Button>
              </AlertDialog.Cancel>
              <Button type="submit" variant="danger">
                {confirmLabel}
              </Button>
            </div>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
