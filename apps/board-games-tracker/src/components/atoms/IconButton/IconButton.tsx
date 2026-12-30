import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

import { pendingButtonProps } from "@/components/atoms/Button/pendingButton";
import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import { cn } from "@/utils/cn";

/** Native button attributes plus the wording and color of an icon-only button. */
type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  hint?: string;
  label: string;
  pending?: boolean;
  ref?: Ref<HTMLButtonElement>;
  tone?: "danger" | "default";
};

/**
 * Icon-only button with an accessible name and a tooltip.
 *
 * `hint` replaces the name in the tooltip when the name alone is too long, such
 * as when it repeats the title the button already sits beside.
 */
export function IconButton({
  children,
  className,
  hint,
  label,
  onClick,
  pending = false,
  tone = "default",
  type = "button",
  ...props
}: IconButtonProps): ReactNode {
  return (
    <Tooltip content={hint ?? label}>
      <button
        aria-label={label}
        className={cn(
          "text-muted-foreground grid h-10 w-9.5 shrink-0 place-items-center rounded-lg transition-colors disabled:opacity-55 aria-disabled:cursor-default aria-disabled:opacity-55 md:size-8.5 [&_svg]:size-4.75",
          tone === "danger"
            ? "hover:text-danger hover:bg-danger/12"
            : "hover:bg-muted hover:text-primary data-[state=open]:bg-muted data-[state=open]:text-primary",
          className,
        )}
        type={type}
        {...props}
        {...pendingButtonProps(pending, onClick)}
      >
        {children}
      </button>
    </Tooltip>
  );
}
