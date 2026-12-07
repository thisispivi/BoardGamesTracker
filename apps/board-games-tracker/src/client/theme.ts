"use client";

import type { AppTheme } from "@/core";
import { oneYearSeconds } from "@/utils/duration";

/**
 * Keeps the server-readable theme cookie aligned with next-themes storage.
 *
 * @param theme - Application theme persisted for future requests.
 * @returns Nothing.
 */
export function persistThemeCookie(theme: AppTheme): void {
  document.cookie = `theme=${theme}; Path=/; Max-Age=${oneYearSeconds}; SameSite=Lax`;
}
