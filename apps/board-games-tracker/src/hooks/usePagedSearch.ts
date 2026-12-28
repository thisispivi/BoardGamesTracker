"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

/** First page, its loader, and the message shown when a page cannot be loaded. */
type PagedSearchOptions<TPage> = {
  initialPage: TPage;
  load: (page: number, search: string) => Promise<TPage>;
  loadErrorMessage: string;
};

/** Current page and search text, with the controls that change them. */
type PagedSearch<TPage> = {
  loadPage: (page: number) => void;
  pending: boolean;
  query: string;
  result: TPage;
  setQuery: (query: string) => void;
};

/**
 * Pages through a searchable server list, waiting for a pause in typing.
 *
 * The current page stays in place while another loads or fails to load.
 *
 * @param options - List to page through.
 * @param options.initialPage - First server-rendered page.
 * @param options.load - Page loader, which must keep its identity between renders.
 * @param options.loadErrorMessage - Translated message shown when loading fails.
 * @returns The page to show and the controls that change it.
 */
export function usePagedSearch<TPage extends { page: number; pages: number }>({
  initialPage,
  load,
  loadErrorMessage,
}: PagedSearchOptions<TPage>): PagedSearch<TPage> {
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [result, setResult] = useState(initialPage);
  const [pending, startTransition] = useTransition();

  /**
   * Loads one page of the search the list currently shows.
   *
   * @param page - One-based page number to request.
   */
  function loadPage(page: number): void {
    if (pending || page < 1 || page > result.pages) return;
    startTransition(async () => {
      try {
        setResult(await load(page, appliedQuery));
      } catch {
        toast.error(loadErrorMessage);
      }
    });
  }

  useEffect(() => {
    if (query === appliedQuery) return;
    const timeout = window.setTimeout(() => {
      startTransition(async () => {
        try {
          setResult(await load(1, query));
          setAppliedQuery(query);
        } catch {
          toast.error(loadErrorMessage);
        }
      });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [appliedQuery, load, loadErrorMessage, query]);

  return { loadPage, pending, query, result, setQuery };
}
