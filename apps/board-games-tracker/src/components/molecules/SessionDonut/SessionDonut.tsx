"use client";

import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { PlaytimeDatum } from "@/core";

/** Shade of each session band, shortest first. */
const bandColors = [18, 42, 70, 100].map(
  (share) => `color-mix(in srgb, var(--primary) ${share}%, var(--card))`,
);

/** Gap between two arcs, in percent of the ring. */
const arcGap = 0.7;

/** Games per session length and the average in minutes. */
type SessionDonutProps = {
  average: number;
  bands: PlaytimeDatum[];
};

/**
 * Ring of session lengths with the average in the middle and a counted legend.
 */
export function SessionDonut({ average, bands }: SessionDonutProps): ReactNode {
  const t = useTranslations("stats");
  const reduceMotion = useReducedMotion();
  const total = bands.reduce((sum, { value }) => sum + value, 0);
  const arcs = bands.map(({ key, value }, index) => ({
    color: bandColors[index],
    key,
    length: (value / total) * 100,
    start:
      (bands.slice(0, index).reduce((sum, band) => sum + band.value, 0) /
        total) *
      100,
    value,
  }));

  return (
    <div className="grid flex-1 content-center justify-items-center gap-4.5">
      <div className="relative">
        <svg
          aria-hidden="true"
          className="size-50 -rotate-90"
          viewBox="0 0 100 100"
        >
          {arcs.map((arc) =>
            arc.value > 0 ? (
              <motion.circle
                animate={{ strokeDashoffset: -arc.start }}
                cx="50"
                cy="50"
                fill="none"
                initial={
                  reduceMotion ? false : { strokeDashoffset: arc.length }
                }
                key={arc.key}
                pathLength={100}
                r="40"
                stroke={arc.color}
                strokeDasharray={`${Math.max(arc.length - arcGap, 0.1)} 200`}
                strokeWidth="17"
                transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
              />
            ) : null,
          )}
        </svg>
        <p className="text-muted-foreground absolute inset-0 grid place-content-center text-center">
          <strong className="text-foreground text-[1.75rem] leading-tight font-bold tracking-tight">
            {t("minutes", { minutes: Math.round(average) })}
          </strong>
          {t("onAverage")}
        </p>
      </div>
      <ul className="grid w-full gap-2">
        {arcs.map((arc) => (
          <li className="flex items-center gap-2.25" key={arc.key}>
            <span
              aria-hidden="true"
              className="size-3.25 rounded-[0.25rem]"
              style={{ background: arc.color }}
            />
            {t(`playtime.${arc.key}`)}
            <strong className="ml-auto font-bold">{arc.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
