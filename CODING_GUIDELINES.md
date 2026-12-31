# Coding guidelines

The rules a tool cannot check. TypeScript (`strict`, `noUncheckedIndexedAccess`,
`exactOptionalPropertyTypes`), ESLint with zero warnings, Prettier and Knip
enforce the rest through `pnpm check`. When they and this file disagree, fix
one of them in the same change. Existing code that breaks a rule is a bug to
fix when you are in the file, not a precedent.

Every path is relative to `apps/board-games-tracker/`; run commands from the
repository root. Before review:

```bash
pnpm check && pnpm test:coverage && pnpm build && pnpm audit --audit-level=moderate
```

## Principles

- Write the least code that works. No interface for one implementation, no
  option nobody sets, no abstraction until two call sites express the same
  rule.
- Platform first (`URL`, `AbortSignal.timeout`, `Intl`, `node:crypto`), then an
  installed package, then new code. A new dependency needs a reason in the
  pull request and must remove more code than it adds.
- Comments say why, never what. JSDoc goes on exports whose contract the
  signature does not show: what a boundary rejects, who may call it, units,
  what a failure leaves behind. No `//` prose comments, TODOs or narration.

## Layout

```text
src/app/          Routes, layouts, metadata, HTTP handlers
src/components/   UI, src/components/<layer>/<Name>/<Name>.tsx
src/client/       Browser-only auth and persistence adapters
src/core/         Framework-free types and Zod contracts, exported from src/core/index.ts
src/hooks/        Client hooks shared by more than one component
src/i18n/         Locale list, request configuration, taxonomy data
src/server/       Auth, persistence, actions, external services, security
src/utils/        Pure isomorphic helpers with one named job
messages/         English and Italian catalogs, structurally identical
drizzle/          Generated migrations; never edit by hand
```

- Dependencies point one way: `app → components → utils → core` and
  `app → server → core`. Lint enforces it.
- Security code (rate limits, origin checks, body caps, redaction, LIKE
  escaping) lives in `src/server/security/`, where review looks for it.
- Queries live in an area folder (`src/server/collection/library.ts`). Only
  cross-cutting singletons stay flat in `src/server/`: `auth.ts`,
  `session.ts`, `logger.ts`, `revalidate.ts`, `audit.ts`, `bootstrap.ts`,
  `health.ts` and `processState.ts`. A limit or cache that both pages and route
  handlers use goes through `processState`, because each loads its own copy of
  a module.
- `utils` holds pure helpers only. A file that needs the database, `env` or
  React is in the wrong place; `helpers.ts` and `misc.ts` do not exist.
- No barrels except `src/core/index.ts`. Import through `@/`, never `../`.
- One component per file, named after it. Before adding a component, check
  whether an existing one takes a prop instead. A small private render helper
  may stay beside its only user; once a second file needs it, it moves to its
  own file at the right layer.

| You are adding                      | It goes in                                         |
| ----------------------------------- | -------------------------------------------------- |
| A column, constraint or index       | `src/server/db/schema.ts`, then `pnpm db:generate` |
| A shared type or schema             | `src/core/<domain>/`, re-exported from `@/core`    |
| A query                             | `src/server/<area>/`                               |
| A form mutation                     | `src/server/actions/<domain>.ts`                   |
| A JSON endpoint, upload or download | `src/app/api/<name>/route.ts`                      |
| User-visible copy                   | `messages/en.json` and `messages/it.json`          |

## Naming

- Booleans read as facts (`isExpansion`, `hasSearched`); functions are verb
  phrases; fetchers return the thing (`getCollection`).
- Library means collection plus wishlist (`LibraryGame`, `getLibraryPage`);
  collection means owned games only; wishlist means wanted games. The
  `collection_items` table keeps its name and holds both.
- Module constants are `camelCase`; upper case only mirrors an external
  contract such as an env var. Named exports, except where a framework needs
  a default.

## React and Next.js

- This Next.js has breaking changes from public training data. Read the guide
  in `node_modules/next/dist/docs/` before routing, caching or data-fetching
  work.
- Server Components by default; push `"use client"` as far down as it goes.
- Derive values during render; never `setState` synchronously in an effect.
  Effects clean up their timers and fetches.
- Every interactive element has an accessible name; icon-only controls have
  `aria-label`; decorative elements are `aria-hidden`.
- No user-visible literal: `useTranslations` / `getTranslations`, and
  `useFormatter` for numbers, money and dates.
- If the static demo renders what you changed, run `pnpm demo:build`.

## Data and validation

- Anything from outside the process is `unknown` until Zod parses it, once, at
  the boundary: query, body, `FormData`, uploads, every third-party response,
  and this app's own responses read in the browser. Never `as` external data.
- A Zod schema owns its type (`z.infer`); do not restate it by hand. Shared
  bounds live once in `src/core/shared/shared.contract.ts`.
- Bound everything that crosses a boundary: string `.max()`, ranges, array
  slices, response size caps, `AbortSignal.timeout` on every `fetch`. A
  `.refine` callback must not throw on malformed input.
- Drizzle only; the `sql` template never interpolates user input.
- Authorization lives in the query that mutates:
  `where(and(eq(table.id, id), eq(table.userId, userId)))`. Never
  fetch-then-check. Multi-account operations lock rows and recheck inside the
  transaction.
- Invariants are also database constraints.
- Imports may create catalog games only from BoardGameGeek metadata, never
  from the uploaded file; only administrators change existing metadata.

## Server and security

- Every module under `src/server/` starts with `import "server-only";`, except
  `db/schema.ts`, `images/bggImage.ts` and the `security/readBoundedBody.ts` it
  imports, which drizzle-kit and `scripts/` load outside Next.js. Tests of a
  server-only module add `vi.mock("server-only", () => ({}))`.
- Server actions: `"use server"`, `requireUser()` or `requireAdmin()` first,
  validate second, act third. Public actions are rate-limited instead.
- Rate-limit every unauthenticated or cheap-to-repeat path with
  `consumeRateLimit` and a policy from
  `src/server/security/rateLimitPolicies.ts`, never inline numbers. Callers
  are keyed by session, or by client address with IPv6 reduced to its `/64`.
- Route handlers return 401 without a session; state-changing requests also
  check `hasTrustedOrigin`. Read uploads with `readBoundedBody` and a cap.
- Redact at the source. Shared libraries are built field by field from an
  allowlist (`shareRedaction.ts`); never spread a private record.
- Treat external URLs as hostile: parse, allowlist protocol and host, rebuild.
- Never log or return secrets, tokens, hashes or another user's data. Errors
  are generic to the client; details go to `log()`.
- Write an audit event for administrative and privacy-affecting changes.
- A new browser host goes into the CSP in `src/proxy.ts`; a new authenticated
  prefix into `protectedPrefixes`.
- Read configuration through `src/env.ts`. `next.config.ts`,
  `src/instrumentation.ts`, `scripts/` and the demo base path are the only
  readers of `process.env`.
- After a mutation, revalidate with the helpers in `@/server/revalidate`.

## Errors and logging

- Catch narrowly; no empty catch. Optional enrichment fails soft; what the
  user asked for fails loud with a translated message.
- Log with `log(level, event, context)`; scripts use `console.info/error`.
- Network handlers clear pending state in `finally`, and are attached through
  a synchronous wrapper (`onSubmit={(event) => void submit(event)}`).

## Tests

- Vitest, colocated as `<source>.test.ts(x)`, named for behaviour.
- Parsers, validators, money and security paths get tests, including the
  abuse cases. Trivial one-liners do not.
- Components are queried by role or label. No network; stub the boundary.
- Persistence tests run the real migrations on PGlite through
  `src/test/database.ts` (pattern: `src/server/actions/preferences.test.ts`),
  never on `DATABASE_URL`.

## Dependencies

- Pin to the newest release the Node, Next.js, ESLint and TypeScript stack
  supports; record why when a newer major is held.
- Review lockfile changes; pnpm only. An `audit.ignore` entry needs the
  advisory, why the tree is safe, and when to remove it.
