import { type RefCallback, useCallback, useState } from "react";

/**
 * Follows the width of an element as the layout changes.
 *
 * The first width is read while the element is attached, so what is sized from
 * it is never painted at the wrong height first.
 *
 * @returns The ref to attach and the width in pixels, zero until measured.
 */
export function useElementWidth(): [RefCallback<HTMLDivElement>, number] {
  const [width, setWidth] = useState(0);

  const ref = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}
