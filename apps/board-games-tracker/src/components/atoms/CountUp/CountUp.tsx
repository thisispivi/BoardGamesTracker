"use client";

import { animate, useReducedMotion } from "motion/react";
import { type ReactNode, useEffectEvent, useLayoutEffect, useRef } from "react";

/** Final figure and the way each step of the count is written. */
type CountUpProps = {
  format: (value: number) => string;
  value: number;
};

/**
 * Counts a figure up from zero when it appears.
 *
 * The final figure is what React renders, so it is correct without scripts and
 * for assistive technology; the count only rewrites the text while it runs. It
 * starts before the browser paints, so the final figure never flashes first.
 */
export function CountUp({ format, value }: CountUpProps): ReactNode {
  const ref = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();
  const write = useEffectEvent((current: number) => {
    if (ref.current) ref.current.textContent = format(current);
  });

  useLayoutEffect(() => {
    if (reduceMotion) return;
    write(0);
    const controls = animate(0, value, {
      duration: 0.8,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (current) => write(current),
    });
    return () => {
      controls.stop();
      write(value);
    };
  }, [reduceMotion, value]);

  return <span ref={ref}>{format(value)}</span>;
}
