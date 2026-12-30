import type { ButtonHTMLAttributes, MouseEvent } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

/**
 * Makes a busy button ignore clicks and form submits while it keeps the
 * keyboard focus, which `disabled` would drop.
 *
 * @param pending - Whether the action it started is still running.
 * @param onClick - Handler used while nothing is running.
 * @returns Properties to spread on the button.
 */
export function pendingButtonProps(
  pending: boolean,
  onClick: ButtonProps["onClick"],
): Pick<ButtonProps, "aria-disabled" | "onClick"> {
  if (!pending) return onClick ? { onClick } : {};
  return {
    "aria-disabled": true,
    onClick: (event: MouseEvent) => event.preventDefault(),
  };
}
