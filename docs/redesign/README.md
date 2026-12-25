# Redesign: Soft tiles

Status on 2026-12-25: approved, built, and released as version 1.0. This folder
keeps the proposal it was built from; [Changes after the first
build](#changes-after-the-first-build) lists where the app moved on.

Open [soft-tiles.html](./soft-tiles.html) in a browser to try it. Navigation,
search, filters, sorting, favourites, played, remove with undo, themes, the reel
and the picture picker work; nothing is saved. Add game, Edit, file import,
Sign out and the confirmations are placeholders, and the language switch does
not translate. Pictures are in [pictures/](./pictures/).

## What was asked for

Look:

- Keep the colour palette and use more of it. Minimal, no thin lines.
- Icons in the menu, filters, Add game and cards, without a background behind or
  inside them. Dropdowns in the theme.
- Cards keep all their information and buttons. Players and time as plain icons
  and numbers, well spaced, with no bar.

Whole refactor:

- **Home:** a completely new layout and design.
- **Stats:** more modern, clean, playful and animated, with charts and other
  visuals, on every device. Any library is allowed.
- **Settings:** reorganise everything, plus language, theme and sign out. These
  may leave the left bar, and new entries or a profile page are allowed.
- **About:** like QuickSlate's, in this theme.
- **Profile picture.**
- **Filters:** better, above all the range selectors.
- **Everywhere:** good hover states, nothing overlapping or tight, no sideways
  scrolling, smooth and consistent transitions, easier to use.
- Show counts ("Wishlist 6"), not sentences ("6 games you want to buy").

## Decisions

| Part       | Design                                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Surfaces   | Solid tiles on the cream background, no borders or dividers                                                                   |
| Type       | Hanken Grotesk                                                                                                                |
| Icons      | lucide outlines; solid only for an active heart or played tick, and the rating star                                           |
| Navigation | Pages with counts, profile at the bottom; icons only on tablets; top bar and full-screen menu on phones                       |
| Home       | A shelf of covers with four tabs (Not played, New, Favorites, Wishlist); pressing a cover shows its details and actions       |
| Stats      | Three views: Games, Money, Players. Covers stacked by complexity, bubbles, bars topped with covers, a ring for session length |
| Settings   | General (theme, language, currency), Sharing, Data, Clear, About                                                              |
| Profile    | Picture (upload, a game cover, or initials), totals, sign out, email, password, delete account                                |
| Players    | One button per number; press one, then another to make a range. A bar above each shows how many games fit                     |
| Playtime   | One slider with two handles over a small chart of the library                                                                 |
| Complexity | Four levels instead of a number range                                                                                         |
| Active     | Applied filters stay above the list and can be removed one by one                                                             |
| Motion     | Shared speeds and easing; off when the device asks for reduced motion                                                         |

Not carried over yet, to decide when building: the separate easiest and hardest
lists (merged into the complexity chart), and exact typed values in filters.

Colours are the tokens in `apps/board-games-tracker/src/app/globals.css`; tints
are mixed from them.

## Changes after the first build

- **Home:** the selected cover is framed while the others dim, and an arrow ties
  it to a light details panel. The row below holds games played, number of games
  and expansions, and money spent.
- **Stats:** a library too large for readable covers is packed into one block per
  difficulty, each as wide as its share of the games.
- **Collection:** an account setting opens every expansion list; a list shows up
  to three expansions and scrolls.
- **Filters:** every filter explains itself and has its own Clear.
- **Settings:** an icon on every row, and an orange ring and tick on the chosen
  theme.
- **Administration:** three tabs: Users, Board games, Activity.
- **Profile picture:** an uploaded photo is moved and zoomed inside a circle
  before it is saved.
- **Tooltips:** they wait 0.6 seconds; on touch screens, hold a control or tap an
  information icon.
- **Loading:** every page shows its own outline instead of a spinner.
- **Emails:** same colours as the app, in the account's language and theme.

## Earlier rounds

The first concepts, the rejected card styles (thin lines) and the first six-page
mockup are kept outside the repository because of their size.

## Rebuilding the mockup

The source is in [mockup/](./mockup/). The scratch folder caches the font, which
the first run downloads.

```bash
node docs/redesign/mockup/build.mjs <scratch-folder>
pnpm --filter board-games-tracker exec prettier --write ../../docs/redesign
```
