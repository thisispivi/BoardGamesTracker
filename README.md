<div align="center">
  <img alt="Board Games Tracker banner" src="./apps/board-games-tracker/public/board-games-tracker-banner.png" width="100%">
</div>

# [Board Games Tracker](https://demo.boardgames.pivi.dev/)

A self-hosted app for a board-game shelf: collection, wishlist, prices, ratings,
and a picker for game night. It is built with Next.js, React, TypeScript, and
PostgreSQL, and you run it on your own server with Docker Compose.

![Next.js](https://img.shields.io/badge/next.js-000000.svg?style=for-the-badge&logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB) ![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/tailwind_css-06B6D4.svg?style=for-the-badge&logo=tailwindcss&logoColor=white) ![Radix UI](https://img.shields.io/badge/radix_ui-161618.svg?style=for-the-badge&logo=radixui&logoColor=white) ![Motion](https://img.shields.io/badge/motion-FFF312.svg?style=for-the-badge&logo=framer&logoColor=black) ![Lucide](https://img.shields.io/badge/lucide-F56565.svg?style=for-the-badge&logo=lucide&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/postgresql-4169E1.svg?style=for-the-badge&logo=postgresql&logoColor=white) ![Drizzle](https://img.shields.io/badge/drizzle-C5F74F.svg?style=for-the-badge&logo=drizzle&logoColor=black) ![Better Auth](https://img.shields.io/badge/better_auth-000000.svg?style=for-the-badge&logo=betterauth&logoColor=white) ![Zod](https://img.shields.io/badge/zod-3E67B1.svg?style=for-the-badge&logo=zod&logoColor=white) ![SearXNG](https://img.shields.io/badge/searxng-3050FF.svg?style=for-the-badge&logo=searxng&logoColor=white) ![Sentry](https://img.shields.io/badge/sentry-362D59.svg?style=for-the-badge&logo=sentry&logoColor=white) ![Vitest](https://img.shields.io/badge/vitest-6E9F18.svg?style=for-the-badge&logo=vitest&logoColor=white) ![ESLint](https://img.shields.io/badge/eslint-4B3263.svg?style=for-the-badge&logo=eslint&logoColor=white) ![Prettier](https://img.shields.io/badge/prettier-F7B93E.svg?style=for-the-badge&logo=prettier&logoColor=black) ![Knip](https://img.shields.io/badge/knip-F56E0F.svg?style=for-the-badge) ![Husky](https://img.shields.io/badge/husky-42B983.svg?style=for-the-badge) ![pnpm](https://img.shields.io/badge/pnpm-%23F69220.svg?style=for-the-badge&logo=pnpm&logoColor=white) ![Node.js](https://img.shields.io/badge/node.js-6DA55F.svg?style=for-the-badge&logo=node.js&logoColor=white) ![Docker](https://img.shields.io/badge/docker-2496ED.svg?style=for-the-badge&logo=docker&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/github_actions-2088FF.svg?style=for-the-badge&logo=githubactions&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/github_pages-222222.svg?style=for-the-badge&logo=github&logoColor=white) ![AI-generated](https://img.shields.io/badge/ai--generated-FF69B4.svg?style=for-the-badge)

The [live demo](https://demo.boardgames.pivi.dev/) shows Alex Morgan's fictional
collection, wishlist, game-night picker, and statistics. It needs no account and
is read-only; search, filters, the picker, and theme controls run in your
browser. [DEPLOYMENT.md](./DEPLOYMENT.md) covers running your own copy, and
[docs/SHOWCASE.md](./docs/SHOWCASE.md) covers the demo itself.

## Screenshots

Taken from the live demo, with its fictional collection.

![Home page with a shelf of unplayed games and the library at a glance](./docs/screenshots/home.jpg)

![Collection with search and game cards](./docs/screenshots/collection.jpg)

![Statistics with every game placed by complexity](./docs/screenshots/stats.jpg)

## Tech Stack

- **App**: Next.js 16 (App Router), React 19, TypeScript 6.
- **Interface**: Tailwind CSS 4, Radix UI, Motion, Lucide icons,
  `next-intl`.
- **Data**: PostgreSQL 17, Drizzle ORM, Zod.
- **Accounts**: Better Auth.
- **Search**: SearXNG.
- **Monitoring**: optional error reporting through the Sentry SDK.
- **Delivery**: Docker Compose, GitHub Actions, and GitHub Pages for the demo.
- **Quality**: Vitest, ESLint, Prettier, Knip, Husky.

## Features

### Library

- A home page with a shelf of unplayed, recent, favorite, and wanted games.
- A collection and a wishlist, with favorites, played status, and gifts.
- Your own rating, notes, and price for every game.
- Search and filters for players, duration, complexity, categories, and
  mechanics.
- Expansions grouped under their base game.
- A wishlist game moves into the collection when you buy it.

### Adding games

- Search by title, or paste a BoardGameGeek link.
- The app fills in details and artwork, and you add what you paid.
- Import the games you own from a BoardGameGeek CSV export.
- Export or restore your library as JSON, CSV, XLSX, or SQL.

### Game night and statistics

- A picker that chooses a game for your player count and the time you have.
- Charts for spending, complexity, player counts, play time, and publication
  decade.
- Your most-owned categories and mechanics, with total, average, and median
  spend.

### Accounts and sharing

- An administrator manages users and reads the audit log.
- A share link for your collection, your wishlist, or both. Prices stay hidden
  unless you choose to show them.
- Optional email for address verification and password recovery.
- A profile page with your own picture, uploaded or taken from a game cover.
- English and Italian, light and dark themes, and a layout that works on
  phones.

> BoardGameGeek is a trademark of BoardGameGeek, LLC. This project is
> independent and is not affiliated with or endorsed by BoardGameGeek.

## How it works

```mermaid
flowchart LR
    Browser["Browser"] --> App["Next.js application"]
    App --> Database[("PostgreSQL")]
    App --> Search["Private SearXNG"]
    App --> Sources["BoardGameGeek pages and artwork"]
```

1. The browser talks only to the application, plus your error-monitoring server
   if you set one.
2. Your own PostgreSQL database holds accounts, libraries, cached game
   details, and the audit log.
3. Game search goes through a private SearXNG container. The server downloads
   artwork and serves it itself.

PostgreSQL and SearXNG are never exposed. Your library leaves the server only
through a share link you create or an export you download. Searching for a game
contacts BoardGameGeek and the search engines listed in
`apps/board-games-tracker/searxng/settings.yml`. Setting a password sends the
first five characters of its SHA-1 hash to Have I Been Pwned.

## Getting Started

**[Install Board Games Tracker from GHCR](#install-from-ghcr)** with Docker Compose.
The [published image](https://github.com/thisispivi/BoardGamesTracker/pkgs/container/boardgamestracker)
reads your site address at startup. The steps below build from source.

```bash
git clone https://github.com/thisispivi/BoardGamesTracker.git
cd BoardGamesTracker
```

### Quick start

You need Docker with Compose.

1. Copy the settings template:

   ```bash
   cp .env.example .env
   ```

2. Open `.env` and set these four values:

   ```dotenv
   POSTGRES_PASSWORD=replace-with-a-strong-password
   BETTER_AUTH_SECRET=replace-with-at-least-32-random-characters
   APP_URL=http://localhost:12500
   SEARXNG_SECRET=replace-with-another-random-secret
   ```

3. Start everything:

   ```bash
   docker compose up --build -d
   ```

4. Open <http://localhost:12500> and create an account. The first account
   becomes the administrator. When `ADMIN_EMAIL` is set, only that address can
   create it.

Registration closes after that first account. Set `ALLOW_SIGN_UP=true` in
`.env` to let other people register.

`.env.example` lists every setting. The `.env` in the repository root is the only
settings file, for Docker and for development.

### Development

You need Node.js 26.14 or newer, pnpm 12.26 or newer, a PostgreSQL database,
and a SearXNG instance you can reach.

1. Install and copy the settings template:

   ```bash
   pnpm install
   cp .env.example .env
   ```

2. In `.env`, point `DATABASE_URL`, `BETTER_AUTH_URL`,
   `NEXT_PUBLIC_APP_URL`, and `SEARXNG_URL` at your local services.

3. Create the tables and start the app:

   ```bash
   pnpm db:migrate
   pnpm dev
   ```

The app runs at <http://localhost:12500>.

### Commands

Run them from the repository root.

| Command              | What it does                                       |
| -------------------- | -------------------------------------------------- |
| `pnpm dev`           | Starts the development server                      |
| `pnpm check`         | Types, lint, formatting, tests, and unused code    |
| `pnpm test:coverage` | Tests, failing below the coverage floor            |
| `pnpm build`         | Production build                                   |
| `pnpm db:generate`   | Writes a migration after you change the schema     |
| `pnpm db:migrate`    | Applies migrations                                 |
| `pnpm images:cache`  | Downloads artwork for games that lack a local copy |
| `pnpm lint:fix`      | Fixes lint errors                                  |
| `pnpm format`        | Fixes formatting                                   |

## Development checks

`pnpm install` sets up Git hooks: a commit formats and lints the staged files,
and a push runs `pnpm check`. The full gate and the rules for a change are in
[AGENTS.md](./AGENTS.md).

Tests need no database. They run the real migrations against an in-process
PostgreSQL.

## Deployment

The app ships as the Docker Compose project from the [quick start](#quick-start).
[DEPLOYMENT.md](./DEPLOYMENT.md) covers going live, backups, upgrades, and the
main settings.

## Security

- Sessions stay on the server, in `HttpOnly` cookies.
- Every change checks the signed-in user and ownership in the same query.
- All input is validated at the boundary with Zod.
- The server fetches only from allowlisted hosts, with timeouts and size
  limits.
- Administrative and privacy changes are written to an audit log.

[SECURITY.md](./SECURITY.md) says how to report a vulnerability.

## Troubleshooting

### Windows: `ERR_SWC_NATIVE_CACHE` on `pnpm dev` or `pnpm build`

SWC refuses its default cache folder when another app has write access to it.
Give it a short folder of your own, then open a new terminal:

```powershell
mkdir "$env:USERPROFILE\.swc-cache"
setx SWC_NATIVE_BINDING_CACHE "$env:USERPROFILE\.swc-cache"
```

Keep the path short. SWC creates long file names inside it, and Windows stops
at 260 characters.

## Versioning and releases

Releases are automatic and follow [Semantic Versioning](https://semver.org/).
Every pull request that changes code bumps the version in
`apps/board-games-tracker/package.json` (major, minor, or patch, as
[AGENTS.md](./AGENTS.md#versioning-and-releases) describes). When CI passes on
`main`, the Release workflow tags the new version, publishes the
[GitHub release](https://github.com/thisispivi/BoardGamesTracker/releases), and
redeploys the [demo](https://demo.boardgames.pivi.dev/).

Dependabot alerts and security updates are on; the `fix-vulnerabilities` skill
triages them.

## Documentation

| Document                                       | Covers                                               |
| ---------------------------------------------- | ---------------------------------------------------- |
| [DEPLOYMENT.md](./DEPLOYMENT.md)               | Going live, backups, upgrades, settings              |
| [AGENTS.md](./AGENTS.md)                       | Workflow, quality gate, and versioning               |
| [CODING_GUIDELINES.md](./CODING_GUIDELINES.md) | Code, test, and architecture rules                   |
| [SHOWCASE.md](./docs/SHOWCASE.md)              | Demo deployment and example data                     |
| [`.claude/skills/`](./.claude/skills)          | Step-by-step checklists for AI assistants and people |

## Project Structure

```text
.
├── apps/
│   └── board-games-tracker/   The application
│       ├── src/               Code, laid out in CODING_GUIDELINES.md
│       ├── messages/          English and Italian copy
│       ├── drizzle/           Generated migrations
│       ├── demo/              Static read-only demo
│       ├── scripts/           Migrations, backups, demo seeding, image cache
│       └── searxng/           Private search engine settings
├── docs/                      Demo notes and screenshots
├── .claude/                   Claude Code settings and project skills
└── .github/                   CI and release workflows, Dependabot, Copilot
```

## Credits

Made by [Andrea Piras (Pivi)](https://linktree.pivi.dev/) · [GitHub](https://github.com/thisispivi)

- Icons are from [Lucide](https://lucide.dev/), licensed under the
  [ISC License](https://lucide.dev/license).
- Language flags are from [circle-flags](https://github.com/HatScripts/circle-flags),
  licensed under the [MIT License](https://github.com/HatScripts/circle-flags/blob/gh-pages/LICENSE.md).
- Game details and artwork come from [BoardGameGeek](https://boardgamegeek.com/)
  and belong to their owners.

## License

[MIT](./LICENSE)

## Install from GHCR

Use Docker Compose in an empty directory on AMD64 or ARM64. The image is
`ghcr.io/thisispivi/boardgamestracker:latest`. Download the deployment files
from the same release. Review them before starting the services.

```sh
base=https://raw.githubusercontent.com/thisispivi/BoardGamesTracker/v2.1.0
mkdir -p apps/board-games-tracker/scripts apps/board-games-tracker/searxng
curl -fsSLo compose.yaml "$base/compose.ghcr.yml"
curl -fsSLo .env.example "$base/.env.example"
curl -fsSLo apps/board-games-tracker/scripts/backup-database.sh "$base/apps/board-games-tracker/scripts/backup-database.sh"
curl -fsSLo apps/board-games-tracker/searxng/settings.yml "$base/apps/board-games-tracker/searxng/settings.yml"
cp -n .env.example .env
```

Set APP_URL to your public origin. Generate independent values for
POSTGRES_PASSWORD, SEARXNG_SECRET and BETTER_AUTH_SECRET with
`openssl rand -hex 32`. Follow the first account instructions in Quick start. Keep the
two downloaded files in their original paths for search and backups. The
published app reads its origin at startup. Use the source build for browser
Sentry settings, source map uploads or a custom Server Actions key. Refresh
open tabs after upgrading because the release build generates a new key.

Run `docker compose pull` and `docker compose up -d`. Check
`docker compose ps` and the logs. When switching from a checkout, use the
same project directory, project name, settings and storage paths. Use
`docker compose -f compose.ghcr.yml` there to select the registry stack.
Keep the original Compose file for source builds.

### Updates and rollback

Use Arcane's digest checks on `latest` and open release notes from the
GitHub source label. Review migrations and back up persistent data before
upgrading. Compare the new release's deployment files with yours, then run
`docker compose pull` and `docker compose up -d` again. Keep your .env and
volumes. To pin a release set `IMAGE_TAG=v2.1.0` in `.env` or use
`sha-<full commit SHA>`. To roll back, select the previous published tag,
restore a compatible backup if migrations require it, and repeat both
commands.

After CI passes on main, Release publishes both architectures with the
built-in token. Allow Actions to write packages and grant the repository
write access to any pre-existing package. After the first push, set the
GHCR package visibility to Public for anonymous pulls. Re-run the failed
Release jobs for the original commit to retry a partial publication.
