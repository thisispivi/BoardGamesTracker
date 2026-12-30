import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import { pendingButtonProps } from "@/components/atoms/Button/pendingButton";
import { cn } from "@/utils/cn";

/** Shared button looks, also applied to links that act as buttons. */
export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-lg font-semibold whitespace-nowrap transition active:scale-97 disabled:pointer-events-none disabled:opacity-55 aria-disabled:cursor-default aria-disabled:opacity-55 [&_svg]:size-4.75 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary)_88%,var(--foreground))]",
        secondary:
          "bg-muted text-foreground hover:bg-muted-strong [&_svg]:text-primary",
        surface:
          "bg-card text-foreground hover:bg-muted-strong [&_svg]:text-primary",
        side: "bg-white/12 hover:bg-white/22",
        danger:
          "text-danger hover:bg-danger hover:text-card bg-[color-mix(in_srgb,var(--danger)_12%,var(--card))]",
      },
      size: {
        sm: "h-9.5 px-3.5",
        md: "h-11 px-4",
        lg: "h-13.5 px-6 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

/** Native button attributes with the product's look and size. */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { pending?: boolean };

/**
 * Reusable button primitive with product variants.
 */
export function Button({
  className,
  onClick,
  pending = false,
  variant,
  size,
  ...props
}: ButtonProps): ReactNode {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
      {...pendingButtonProps(pending, onClick)}
    />
  );
}
