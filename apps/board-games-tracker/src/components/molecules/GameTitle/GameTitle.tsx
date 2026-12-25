"use client";

import { type ReactNode, useCallback, useState } from "react";

import { Tooltip } from "@/components/atoms/Tooltip/Tooltip";
import { cn } from "@/utils/cn";

/** Game name, its typography, and the element that carries it. */
type GameTitleProps = {
  as?: "h2" | "h3";
  className?: string;
  name: string;
};

/**
 * Shows a game name on up to two lines, revealing the whole of it when it is clipped.
 *
 * Clipping is a layout decision only: the element always holds the
 * complete name, so assistive technology reads it whether or not it fits.
 *
 * @param root0 - Props.
 * @param root0.as - Element to render, so a secondary name is not a heading.
 * @param root0.className - Optional classes merged with the element styles.
 * @param root0.name - Game name displayed by the element.
 * @returns The name, wrapped in a tooltip only while it is clipped.
 */
export function GameTitle({
  as: Element = "h2",
  className,
  name,
}: GameTitleProps): ReactNode {
  const [clipped, setClipped] = useState(false);

  const measureName = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setClipped(element.scrollHeight > element.clientHeight + 1),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const title = (
    <Element
      className={cn("line-clamp-2 min-w-0 wrap-anywhere", className)}
      ref={measureName}
    >
      {name}
    </Element>
  );

  return clipped ? <Tooltip content={name}>{title}</Tooltip> : title;
}
