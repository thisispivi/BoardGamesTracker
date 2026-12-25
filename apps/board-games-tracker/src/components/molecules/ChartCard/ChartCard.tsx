import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** Title, content, and optional controls of a chart tile. */
type ChartCardProps = {
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  title: string;
};

/**
 * Tile holding one chart under its title.
 */
export function ChartCard({
  action,
  children,
  className,
  title,
}: ChartCardProps): ReactNode {
  return (
    <section
      className={cn(
        "bg-card flex min-w-0 flex-col rounded-2xl p-4 md:p-4.5",
        className,
      )}
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg leading-tight font-bold tracking-tight">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
