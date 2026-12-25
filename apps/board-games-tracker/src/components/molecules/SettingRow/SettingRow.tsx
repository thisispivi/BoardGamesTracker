import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Name and help text of one setting, and the control that changes it. */
type SettingRowProps = {
  children: ReactNode;
  description?: string;
  icon: LucideIcon;
  title: string;
};

/**
 * One setting with its control beside it, or under it on a phone.
 */
export function SettingRow({
  children,
  description,
  icon: Icon,
  title,
}: SettingRowProps): ReactNode {
  return (
    <div className="flex flex-col gap-3 py-2.5 md:flex-row md:items-center md:justify-between md:gap-5">
      <div className="flex min-w-0 gap-3">
        <Icon
          aria-hidden="true"
          className="text-primary mt-0.5 size-4.75 shrink-0"
        />
        <div className="min-w-0">
          <h3 className="text-[0.9375rem] font-semibold">{title}</h3>
          {description === undefined ? null : (
            <p className="text-muted-foreground max-w-[52ch]">{description}</p>
          )}
        </div>
      </div>
      <div className="grid shrink-0 md:min-w-62.5 md:justify-items-end md:*:w-full">
        {children}
      </div>
    </div>
  );
}
