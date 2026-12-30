# Security policy

## Supported versions

Only the latest [release](https://github.com/thisispivi/BoardGamesTracker/releases)
gets security fixes. Update before you report a problem.

## Report a vulnerability

Do not open a public issue. Use
[private vulnerability reporting](https://github.com/thisispivi/BoardGamesTracker/security/advisories/new)
and include:

- the version you run
- the steps that show the problem
- what someone could do with it

Test only on your own installation, with your own data.

## Decisions

The app is made for one person or a small group on their own server.

- **First account:** it must use `ADMIN_EMAIL`. Without email configured nothing
  proves who owns that address, so create the account before you put the site
  online.
- **Open sign-up without email:** the form shows whether an address already has
  an account. Set up email first if that matters to you.
- **After a password reset:** all sessions end, emailed links stop working, and
  a shared library gets a new link.
- **Sessions** end after 14 days without use, and after 90 days in any case.
- **Uploads** are limited, but every request body up to about 5 MB is held in
  memory. A reverse proxy can set a lower limit.
- There is no second sign-in factor.
