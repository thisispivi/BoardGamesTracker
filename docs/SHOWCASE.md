# Showcase

The [public demo](https://demo.boardgames.pivi.dev/) is an isolated
static Next.js export built from the application's UI components. Alex Morgan
is a fictional account with 18 base games, two expansions, and six wishlist
games. Purchase prices, favorites, ratings, played status, and dates are all
example data.

Visitors can browse the home page, collection, wishlist, picker, statistics, and
settings, search, filter, sort, and switch languages and themes. Sign-in, the
profile and administration pages, sharing, imports, adding games, and changes to
the library require the self-hosted application and are omitted from the demo.
There is no database, public password, API service, or production authentication
bypass in the export.

## Build and preview

Run from the repository root:

```bash
pnpm demo:dev
```

Open <http://localhost:12501>. To build for GitHub Pages:

```bash
pnpm demo:build
```

The demo is served from the root of its custom domain, so no base path is
needed. To host it under a subpath instead, set `DEMO_BASE_PATH` (for example
`/BoardGamesTracker`) before building. Static files are written to `apps/board-games-tracker/demo/out/`.
Only that directory is uploaded by the deployment job. The Release workflow
deploys it when a new version is released; pull requests build the demo without
publishing it.
GitHub Pages must use **GitHub Actions** as its publishing source, with
`demo.boardgames.pivi.dev` as its custom domain (a DNS `CNAME` record pointing to
`thisispivi.github.io`). No `gh-pages` branch is needed.

## Run the app with the example library

To run the full, authenticated application with the same fictional library, use a new, empty local PostgreSQL database named `board_games_tracker_demo`.
The seed command rejects remote hosts and other database names, applies the
production migrations, and never reads `.env.local`.

```powershell
$env:DEMO_DATABASE_URL = 'postgresql://showcase:local-only-password@127.0.0.1:15432/board_games_tracker_demo'
$env:DEMO_PASSWORD = 'choose-a-local-only-demo-password'
pnpm demo:seed

$env:DATABASE_URL = $env:DEMO_DATABASE_URL
$env:BETTER_AUTH_SECRET = 'choose-a-local-secret-with-at-least-32-characters'
$env:BETTER_AUTH_URL = 'http://localhost:12502'
$env:NEXT_PUBLIC_APP_URL = 'http://localhost:12502'
$env:SEARXNG_URL = 'http://localhost:18080'
$env:NEXT_PUBLIC_SENTRY_DSN = ''
$env:SENTRY_DSN = ''
$env:SMTP_HOST = ''
pnpm exec next dev --port 12502
```

Sign in as `alex@example.invalid` using the password set above. Keep every real
account and private library out of anything you share.

## Example game artwork

`apps/board-games-tracker/src/core/demo/library.json` contains public game metadata
retrieved from BoardGameGeek on 6 October 2026. The bundled JPEGs under
`apps/board-games-tracker/public/demo/games/` are the corresponding box-cover
thumbnails, used only to illustrate the collection. Original artwork and
trademarks remain the property of their respective owners; the repository's MIT
license does not grant rights to those images. Each demo cover links to its
BoardGameGeek entry. The project is independent of BoardGameGeek and the game
publishers.
