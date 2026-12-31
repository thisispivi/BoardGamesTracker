import "server-only";

/**
 * Returns state that exists once per server process.
 *
 * Next.js loads a module separately for pages and for route handlers, so a
 * module variable exists twice in one process and a limit kept in it counts
 * twice. Several application instances still each hold their own state.
 *
 * @param name - Unique name of the state, always read with the same type.
 * @param create - Builds the state on first use.
 * @returns The state shared by every copy of the calling module.
 */
export function processState<TState extends object>(
  name: string,
  create: () => TState,
): TState {
  const slots = globalThis as unknown as Record<symbol, TState | undefined>;
  return (slots[Symbol.for(`board-games-tracker.${name}`)] ??= create());
}
