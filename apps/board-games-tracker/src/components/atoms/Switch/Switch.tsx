import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** State and wording of one on/off setting. */
type SwitchProps = {
  checked: boolean;
  description?: string;
  disabled?: boolean;
  icon?: LucideIcon;
  label: string;
  name?: string;
  onCheckedChange: (checked: boolean) => void;
  pending?: boolean;
};

/**
 * Full-width on/off setting whose whole row is the touch target.
 */
export function Switch({
  checked,
  description,
  disabled = false,
  icon: Icon,
  label,
  name,
  onCheckedChange,
  pending = false,
}: SwitchProps): ReactNode {
  return (
    <label
      className={cn(
        "group has-focus-visible:outline-accent relative flex items-center justify-between gap-5 rounded-lg py-2.5 has-focus-visible:outline-3 has-focus-visible:outline-offset-4",
        (disabled || pending) && "opacity-55",
      )}
    >
      <span className="flex min-w-0 gap-3">
        {Icon ? (
          <Icon
            aria-hidden="true"
            className="text-primary mt-0.5 size-4.75 shrink-0"
          />
        ) : null}
        <span className="min-w-0">
          <span className="block text-[0.9375rem] font-semibold">{label}</span>
          {description === undefined ? null : (
            <span className="text-muted-foreground block">{description}</span>
          )}
        </span>
      </span>
      <input
        aria-disabled={pending || undefined}
        aria-label={label}
        checked={checked}
        className="peer sr-only"
        disabled={disabled}
        name={name}
        onChange={(event) => {
          if (!pending) onCheckedChange(event.target.checked);
        }}
        role="switch"
        type="checkbox"
        value="true"
      />
      <span
        aria-hidden="true"
        className="peer-checked:bg-primary after:bg-card after:ease-spring relative h-7.5 w-12.5 shrink-0 rounded-full bg-[color-mix(in_srgb,var(--muted-foreground)_45%,var(--card))] transition-colors duration-280 after:absolute after:top-1 after:left-1 after:size-5.5 after:rounded-full after:transition-transform after:duration-280 peer-checked:after:translate-x-5"
      />
    </label>
  );
}
