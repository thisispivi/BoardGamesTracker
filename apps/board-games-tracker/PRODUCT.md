# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who own a board-game shelf and run the app on their own server. The
moment that matters most is managing the library: adding games, finding and
filtering them, and tracking prices and plays. They do it on a computer and on
a phone.

## Product Purpose

One private place for the games a person owns and wants, with what each cost,
whether it was played, and what they thought of it. It also picks a game for a
player count and a time limit.

## Positioning

Self-hosted: the library, prices and notes stay in the owner's own database and
leave it only through a share link or an export they create.

## Operating Context

Games arrive by title search, by a BoardGameGeek link, or from a BoardGameGeek
CSV export. Expansions belong to a base game. A wishlist game moves into the
collection when it is bought.

## Capabilities and Constraints

- Pages: home, collection, wishlist, pick a game, stats, settings, admin, sign
  in, and the public share page. A static read-only demo renders the same UI.
- "Library" means collection plus wishlist; "collection" means owned games only.
- English and Italian; light and dark themes.
- The redesign may change type, shapes, cards and page layouts. Pages, features
  and navigation entries stay.

## Brand Commitments

- The name Board Games Tracker and its cube logo.
- The current colour palette, light and dark, as defined by the theme tokens in
  `src/app/globals.css`.
- The current interface must not be the model for new work: the owner finds it
  generic, wasteful of space, and weak on phones.

## Evidence on Hand

The demo's fictional library and box art, in `demo/` and `public/`. Box art is
square-cropped and small; do not plan on large, high-resolution covers.

## Product Principles

- Managing comes first: show many games at once and keep common actions close.
- A phone is a full way to use the app, not a reduced one.
- Facts a player compares (players, time, weight, price, played) are always
  readable without opening a game.
- It should be recognisable as a board-game app without the logo.
