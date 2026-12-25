import { useSyncExternalStore } from "react";

/**
 * Subscribes to changes of the address fragment.
 *
 * @param onChange - Called whenever the fragment changes.
 * @returns The function that ends the subscription.
 */
function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/**
 * Keeps the open tab in the address, so it survives a reload and can be linked.
 *
 * Switching replaces the current history entry, so Back leaves the page instead
 * of walking through its tabs. An unknown fragment opens the fallback.
 *
 * @param values - Known tab names.
 * @param fallback - Tab open without a known fragment.
 * @returns The open tab and the function that opens another one.
 */
export function useHashValue<Value extends string>(
  values: readonly Value[],
  fallback: Value,
): [Value, (value: Value) => void] {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => "",
  );

  return [
    values.find((value) => value === hash) ?? fallback,
    (value) => {
      window.history.replaceState(window.history.state, "", `#${value}`);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    },
  ];
}
