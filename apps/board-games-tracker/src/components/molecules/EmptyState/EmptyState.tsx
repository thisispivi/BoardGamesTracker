import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** Icon, wording, and next step of a region without records. */
type EmptyStateProps = {
  action?: ReactNode;
  className?: string;
  description?: string;
  icon: LucideIcon;
  title: string;
};

/**
 * Placeholder for a region that has no records to show.
 */
export function EmptyState({
  action,
  className,
  description,
  icon: Icon,
  title,
}: EmptyStateProps): ReactNode {
  return (
    <div
      className={cn(
        "animate-enter grid justify-items-center gap-3 px-5 py-16 text-center",
        className,
      )}
    >
      <Icon aria-hidden="true" className="text-primary size-10" />
      <h2 className="text-lg font-bold">{title}</h2>
      {description === undefined ? null : (
        <p className="text-muted-foreground max-w-[48ch]">{description}</p>
      )}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
