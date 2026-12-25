import type { ReactNode } from "react";

/** Optional title and introduction above a tile's content. */
type TileProps = {
  children: ReactNode;
  description?: string;
  title?: string;
};

/**
 * Plain card used by the settings and profile pages.
 */
export function Tile({ children, description, title }: TileProps): ReactNode {
  return (
    <section className="bg-card min-w-0 rounded-2xl p-4.5 md:px-6 md:py-5.5">
      {title === undefined ? null : (
        <h2 className="mb-1 text-lg font-bold tracking-tight">{title}</h2>
      )}
      {description === undefined ? null : (
        <p className="text-muted-foreground mb-3.5 max-w-[62ch]">
          {description}
        </p>
      )}
      {children}
    </section>
  );
}
