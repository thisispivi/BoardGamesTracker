# Deployment

For a first install, follow the [quick start](./README.md#quick-start). This
page covers what comes after. Run every command from the repository root.

## Before you go live

1. Put the app behind an HTTPS reverse proxy and set `APP_URL` to its public
   address. The app tells browsers to use only HTTPS on that host for two years.
   Subdomains are not affected; to include them, set your own
   `Strict-Transport-Security` header at the proxy.
2. Use a different random value for `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`,
   and `SEARXNG_SECRET`.
3. Expose only the app port. PostgreSQL and the backup job stay on an internal
   Compose network with no internet access, and SearXNG cannot reach the
   database.
4. Set up [email](#email) before you set `ALLOW_SIGN_UP=true`.
5. Copy your backups to another machine.
6. Set `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` once, before your first build, to
   the output of `openssl rand -base64 32`. Without it, every rebuild breaks the
   pages people already have open.

## Backups

The `backup` service writes a database dump to `backups/` once a week. It keeps the eight newest dumps, about two months. An old dump is
deleted only after a new one succeeds.

Back up right now:

```bash
docker compose exec backup sh /usr/local/bin/backup-database.sh --once
```

Check that backups still work:

```bash
docker compose ps backup
```

`unhealthy` means the newest dump is more than a day overdue. Read the reason
with `docker compose logs backup`, usually a full disk or a folder that cannot
be written, fix it, then back up right now with the command above. A new
install shows `starting` until its first check.

Dumps contain account emails and password hashes, so only their owner can read
them. A backup on the same disk does not survive losing that disk, so copy the
dumps elsewhere.

| Setting                | Default     | Meaning                 |
| ---------------------- | ----------- | ----------------------- |
| `BACKUP_INTERVAL_DAYS` | `7`         | Days between dumps      |
| `BACKUP_KEEP`          | `8`         | Dumps kept              |
| `BACKUP_DIRECTORY`     | `./backups` | Where dumps are written |

## Upgrade

1. Back up right now, with the command above.

2. Get the new version:

   ```bash
   git pull
   ```

3. Rebuild and restart:

   ```bash
   docker compose pull && docker compose up --build -d
   ```

The app applies database migrations when it starts.

### From version 2

Version 3 refuses to run with the example `BETTER_AUTH_SECRET` that the template
used before 2.2. If yours begins with `replace-with-`, set it to the output of
`openssl rand -hex 32` before you upgrade. Everyone has to sign in again, and
reset links already sent stop working.

A new installation also needs `ADMIN_EMAIL` to create its first account.
Installations that already have accounts need no change.

### From version 1

Version 2 moved `docker-compose.yml` and `.env` to the repository root. After
`git pull`, move your settings and dumps before you rebuild:

```bash
mv apps/board-games-tracker/.env .env
mv apps/board-games-tracker/backups backups
```

The database lives in a named volume and needs no change.

## Restore a backup

The current database is deleted first, so a backup from an older version
restores as well. Replace the file name with yours, and the user, database and
folder if you changed `POSTGRES_USER`, `POSTGRES_DB` or `BACKUP_DIRECTORY`.

1. Stop the app and save the current data:

   ```bash
   docker compose stop app
   docker compose exec -T database pg_dump --format=custom -U board_games_tracker board_games_tracker > backups/before-restore.dump
   ```

2. Replace the database with an empty one:

   ```bash
   docker compose exec -T database dropdb --force -U board_games_tracker --maintenance-db postgres board_games_tracker
   docker compose exec -T database createdb -U board_games_tracker --maintenance-db postgres board_games_tracker
   ```

3. Restore the backup. The command stops at the first error:

   ```bash
   docker compose exec -T database pg_restore --no-owner --exit-on-error -U board_games_tracker -d board_games_tracker < backups/board-games-tracker-20260911T020000Z.dump
   ```

4. Start the app, which also updates the database to its version:

   ```bash
   docker compose start app
   ```

## Settings

[`.env.example`](./.env.example) lists every setting with a
comment.

With Docker Compose you set the values from the quick start. Compose
builds the rest from them. `APP_PORT` changes the published port, and
`APP_BIND_ADDRESS` the host address it listens on. The default, `127.0.0.1`,
lets only a reverse proxy on the same machine reach the app. Keep the app
behind that proxy: reached directly, a client writes its own
`X-Forwarded-For`, so it can pick a new rate-limit bucket on every request,
including sign-in attempts.

Without Compose, these five are required:

| Variable              | Purpose                                    |
| --------------------- | ------------------------------------------ |
| `DATABASE_URL`        | PostgreSQL connection string               |
| `BETTER_AUTH_SECRET`  | Signing secret, at least 32 characters     |
| `BETTER_AUTH_URL`     | The app's address, as the server sees it   |
| `NEXT_PUBLIC_APP_URL` | The app's address, as the browser sees it  |
| `SEARXNG_URL`         | SearXNG address, reachable from the server |

An app address is a plain origin such as `https://games.example.com`, with no
path, query, or credentials.

### Access

| Variable               | Default | Purpose                                                                                                                                                                                                                                             |
| ---------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ALLOW_SIGN_UP`        | `false` | `true` lets anyone register                                                                                                                                                                                                                         |
| `ADMIN_EMAIL`          | unset   | Required to create the first account: only this address may, and it becomes the administrator. Later, an existing account with this address becomes administrator once it resets its password through the emailed link, which needs [email](#email) |
| `HEALTH_CHECK_TOKEN`   | unset   | Makes `/api/health` require this bearer token, 16+ characters                                                                                                                                                                                       |
| `LOG_LEVEL`            | `info`  | `debug`, `info`, `warn`, or `error`, in any case                                                                                                                                                                                                    |
| `AUDIT_RETENTION_DAYS` | `180`   | Days audit events are kept. Older ones, and expired sessions, are deleted at startup and once a day                                                                                                                                                 |
| `TRUSTED_PROXIES`      | unset   | Comma-separated proxy addresses or CIDR ranges to trust                                                                                                                                                                                             |

`/api/health` sits outside the app's rate limit so Docker's probe always
reaches it. Probes share one database answer for five seconds, so a flood of
anonymous requests costs at most one `select 1` per interval. If the reverse
proxy publishes the app on the internet, either set `HEALTH_CHECK_TOKEN` (the
Docker probe already sends it) or have the proxy refuse `/api/health` from
outside.

Every ten minutes, sign-in also allows 20 attempts per email address from one
network, and 200 from all networks together. Someone who knows an address and
uses many networks can use up the 200 and keep its owner out until the window
passes.

One account can hold 5,000 games, collection and wishlist together, which is
also the most an export can hold.

New and changed passwords are checked against Have I Been Pwned. The app sends
only the first five characters of the password's SHA-1 hash to
`api.pwnedpasswords.com`. If that service cannot be reached, sign-up, password
changes and resets fail until it is back.

Rotating `BETTER_AUTH_SECRET` signs everyone out and changes the address of
every stored cover, so browsers download the covers again.

Run one `app` container. Rate limits and the shared health answer live in the
app's memory, so a second copy would give every visitor a second budget.
Compose publishes a fixed host port, so `docker compose up --scale app=2`
refuses to start a second copy. Running several copies needs a shared
rate-limit store first.

The app reads the client address from `X-Forwarded-For`, walking it from the
right and skipping every hop listed in `TRUSTED_PROXIES`. Behind a single
reverse proxy that replaces the header, leave it empty. When a CDN such as
Cloudflare sits in front of your own reverse proxy, add the CDN's address
ranges ([Cloudflare publishes them](https://www.cloudflare.com/ips/)) and keep
them current. Otherwise every visitor arriving through the same Cloudflare data
centre shares one rate-limit bucket, and the audit log records Cloudflare's
address instead of the visitor's.

One client network may make 1,200 requests a minute across all its accounts, on
top of the limit each session has. A large office or school behind one address
shares that allowance.

### Email

Email is off by default. Set `SMTP_HOST` and `SMTP_FROM_EMAIL` together to turn
on address verification and password recovery.

| Variable           | Default               | Purpose                                        |
| ------------------ | --------------------- | ---------------------------------------------- |
| `SMTP_HOST`        | unset                 | Mail server                                    |
| `SMTP_PORT`        | `587`                 | Usually `465` or `587`                         |
| `SMTP_SECURE`      | `false`               | `true` for port `465`                          |
| `SMTP_REQUIRE_TLS` | `true`                | `true` for port `587`                          |
| `SMTP_USER`        | unset                 | Username. Set it together with `SMTP_PASSWORD` |
| `SMTP_PASSWORD`    | unset                 | Password or provider API key                   |
| `SMTP_FROM_EMAIL`  | unset                 | Sender address                                 |
| `SMTP_FROM_NAME`   | `Board Games Tracker` | Sender name                                    |
| `SMTP_REPLY_TO`    | unset                 | Address that receives replies                  |

Publish SPF, DKIM, and DMARC records for the sender domain, or your mail is
likely to land in spam. The app never logs recipient addresses or action links.

### Error monitoring

Monitoring is off by default. It works with Sentry and with compatible services
such as a self-hosted Bugsink. Runs whose environment name is `development` or
`test` never report, even with a DSN. Reports hold the error, its stack trace and
the page path, without accounts, request contents, query values, quoted input or
link tokens.

| Variable                         | Purpose                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------ |
| `SENTRY_DSN`                     | Reports server errors                                                                            |
| `NEXT_PUBLIC_SENTRY_DSN`         | Reports browser errors                                                                           |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | Environment name shown on each error. Compose defaults to `production`, other runs to `NODE_ENV` |
| `NEXT_PUBLIC_SENTRY_RELEASE`     | Overrides the release name, which is `v` plus the `package.json` version                         |

Source maps upload at build time only when a token, `SENTRY_PROJECT` and a
server address (`SENTRY_URL`, or the origin of `NEXT_PUBLIC_SENTRY_DSN`) are all
set.

| Variable                 | Purpose                                                                       |
| ------------------------ | ----------------------------------------------------------------------------- |
| `SENTRY_URL`             | Sentry or Bugsink address for uploads                                         |
| `SENTRY_PROJECT`         | Slug of the browser project, the one `NEXT_PUBLIC_SENTRY_DSN` points to       |
| `SENTRY_ORG`             | Organization slug, `bugsinkhasnoorgs` by default. Builds without Compose only |
| `SENTRY_AUTH_TOKEN_FILE` | Compose only: a file with the upload token                                    |
| `SENTRY_AUTH_TOKEN`      | Without Compose: the upload token itself                                      |

Server stack traces need no upload: the image starts Node with
`--enable-source-maps` and reads the maps the build leaves next to the server
code. If you start the server without Docker, pass the same flag.

Each error carries the release, such as `v0.3.1`. Check the connection with the
DSN in `.env` or exported in your shell:

```bash
pnpm bugsink:test
```

## Registry deployment

Follow the [GHCR installation and rollback instructions](./README.md#install-from-ghcr) for prebuilt images.

## Maintaining registry releases

Use Arcane's digest checks on `latest` and open release notes from the
GitHub source label.

After CI passes on main, Release publishes both architectures and attaches the
install files from the tagged commit. Actions needs write access to contents
and packages. Grant the repository write access to any existing package. For
anonymous pulls, make the package public in GitHub Package settings.

If publishing stops partway through, rerun **all jobs** on the original
Release run. The same tag must still point to that commit. The workflow skips
existing files and reuses a published commit image.
