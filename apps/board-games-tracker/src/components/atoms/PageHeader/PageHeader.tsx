import type { ReactNode } from "react";

/** Title of a page or section, its count, and its controls. */
type PageHeaderProps = {
  as?: "h1" | "h2";
  children?: ReactNode;
  count?: string;
  title: string;
};

/**
 * Title row of a page: the title, an optional count beside it, and controls
 * that wrap under both when space runs out.
 */
export function PageHeader({
  as: Heading = "h1",
  children,
  count,
  title,
}: PageHeaderProps): ReactNode {
  return (
    <header className="mb-4 flex flex-wrap items-center gap-2 md:mb-5 md:gap-2.5">
      <Heading className="text-primary mr-auto flex w-full items-center gap-2.5 text-[1.625rem] leading-tight font-bold tracking-tight md:w-auto md:text-3xl">
        {title}
        {count === undefined ? null : (
          <span className="bg-muted-strong rounded-md px-2.5 py-0.5 text-base tracking-normal">
            {count}
          </span>
        )}
      </Heading>
      {children}
    </header>
  );
}
