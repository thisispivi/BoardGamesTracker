import fs from "node:fs";
import { createRequire, registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "../../../apps/board-games-tracker");
const scratch = process.argv[2];
if (!scratch) throw new Error("Usage: node build.mjs <scratch-folder>");

registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context);
    const target = path.join(app, "src", specifier.slice(2));
    const file = [`${target}.ts`, path.join(target, "index.ts"), target].find(
      (candidate) =>
        fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
    );
    const resolved = next(pathToFileURL(file).href, context);
    return file.endsWith(".json")
      ? { ...resolved, importAttributes: { type: "json" } }
      : resolved;
  },
});

const require = createRequire(path.join(app, "package.json"));
const icons = path.join(
  path.dirname(require.resolve("lucide-react")),
  "../esm/icons",
);
const data = (file, type) =>
  `data:${type};base64,${fs.readFileSync(file).toString("base64")}`;

async function iconNodes(name) {
  const file = [".js", ".mjs"]
    .map((extension) => path.join(icons, name + extension))
    .find(fs.existsSync);
  const { __iconData: icon } = await import(pathToFileURL(file).href);
  const nodes = icon && (icon.node ?? icon);
  if (nodes) return nodes;
  const alias = fs
    .readFileSync(file, "utf8")
    .match(/from ['"]\.\/([\w-]+)\.m?js['"]/)[1];
  return iconNodes(alias);
}

const iconNames = {
  home: "house",
  book: "book-open",
  bag: "shopping-bag",
  "bag-check": "package-check",
  dices: "dices",
  chart: "chart-no-axes-combined",
  settings: "settings",
  users: "users",
  clock: "clock-3",
  brain: "brain",
  star: "star",
  heart: "heart",
  more: "ellipsis",
  edit: "pencil",
  external: "external-link",
  trash: "trash-2",
  search: "search",
  filters: "sliders-horizontal",
  plus: "plus",
  menu: "menu",
  sort: "arrow-down-up",
  chevron: "chevron-down",
  check: "check",
  layers: "layers",
  tags: "tags",
  shapes: "shapes",
  puzzle: "puzzle",
  logout: "log-out",
  refresh: "rotate-ccw",
  x: "x",
  arrow: "arrow-right",
  sparkles: "sparkles",
  wallet: "wallet",
  grid: "layout-grid",
  sliders: "settings-2",
  share: "share-2",
  swap: "arrow-left-right",
  info: "info",
  copy: "copy",
  download: "download",
  upload: "upload",
  globe: "globe",
  code: "code-xml",
  user: "user-round",
  "up-right": "arrow-up-right",
  camera: "camera",
};
const github = fs
  .readFileSync(
    path.join(app, "src/components/molecules/ProjectLinks/ProjectLinks.tsx"),
    "utf8",
  )
  .match(/ d="([^"]+)"/)?.[1];
const symbols = await Promise.all(
  Object.entries(iconNames).map(async ([id, name]) => {
    const nodes = await iconNodes(name);
    const shapes = nodes.map(
      ([tag, { key: _, ...attributes }]) =>
        `<${tag} ${Object.entries(attributes)
          .map(([k, v]) => `${k}="${v}"`)
          .join(" ")}/>`,
    );
    return `<symbol id="i-${id}" viewBox="0 0 24 24">${shapes.join("")}</symbol>`;
  }),
);
symbols.push(
  `<symbol id="i-played" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path style="stroke:var(--tk,currentColor)" d="m8.5 12.2 2.4 2.4 4.6-5"/></symbol>`,
  `<symbol id="i-meeple" viewBox="0 0 24 24"><path d="M12 2.2a3.7 3.7 0 0 0-3.5 4.9C5.6 7.9 2 9.6 2 11.6c0 1.3 1 1.9 2.3 1.9h2.9c-.6 2.2-2.4 4.6-3.3 6.6-.5 1.1.1 1.9 1.3 1.9h4.1c.7 0 1.1-.3 1.4-.9l1.3-2.5 1.3 2.5c.3.6.7.9 1.4.9h4.1c1.2 0 1.8-.8 1.3-1.9-.9-2-2.7-4.4-3.3-6.6h2.9c1.3 0 2.3-.6 2.3-1.9 0-2-3.6-3.7-6.5-4.5A3.7 3.7 0 0 0 12 2.2z"/></symbol>`,
  `<symbol id="i-github" viewBox="0 0 16 16">${github ? `<path fill="currentColor" stroke="none" d="${github}"/>` : ""}</symbol>`,
);

const library = JSON.parse(
  fs.readFileSync(path.join(app, "src/core/demo/library.json"), "utf8"),
);
const { calculateCollectionStats } = await import(
  pathToFileURL(path.join(app, "src/utils/collectionStats.ts")).href
);
const toGame = (wish) => (game) => ({
  id: game.bggId,
  name: game.name,
  year: game.yearPublished,
  price: game.moneySpent ?? 0,
  gifted: Boolean(game.gifted),
  fav: Boolean(game.favorite),
  played: Boolean(game.hasPlayed),
  min: game.minPlayers,
  max: game.maxPlayers,
  time: game.maxPlaytime,
  w: game.weight,
  r: game.bggRating,
  cats: game.categories,
  mechs: game.mechanics,
  exp: game.isExpansion,
  of: game.expandsBggIds,
  wish,
  img: data(
    path.join(app, `public/demo/games/${game.bggId}.jpg`),
    "image/jpeg",
  ),
});
const payload = {
  games: [
    ...library.collection.map(toGame(false)),
    ...library.wishlist.map(toGame(true)),
  ],
  stats: calculateCollectionStats(library.collection),
  version: JSON.parse(fs.readFileSync(path.join(app, "package.json"), "utf8"))
    .version,
  logo: data(path.join(app, "public/logo.svg"), "image/svg+xml"),
  author: data(path.join(app, "public/author.png"), "image/png"),
};

const fontFile = path.join(scratch, "font.css");
if (!fs.existsSync(fontFile)) {
  const url =
    "https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..800&display=swap";
  const agent =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36";
  const css = await (
    await fetch(url, { headers: { "User-Agent": agent } })
  ).text();
  let embedded = "";
  for (const block of css
    .split("/* ")
    .filter((part) => part.startsWith("latin */"))) {
    const source = block.match(/url\((.+?)\)/)[1];
    const bytes = Buffer.from(await (await fetch(source)).arrayBuffer());
    embedded += block
      .slice(8)
      .replace(source, `data:font/woff2;base64,${bytes.toString("base64")}`);
  }
  fs.writeFileSync(fontFile, embedded);
}

const flags = {
  en: `<svg class="flag" viewBox="0 0 24 24" aria-hidden="true"><clipPath id="c"><circle cx="12" cy="12" r="12"/></clipPath><g clip-path="url(#c)" fill="none"><path fill="#1f3a7a" d="M0 0h24v24H0z"/><path stroke="#fff" stroke-width="5" d="m0 0 24 24M24 0 0 24"/><path stroke="#c8303c" stroke-width="2" d="m0 0 24 24M24 0 0 24"/><path stroke="#fff" stroke-width="8" d="M12 0v24M0 12h24"/><path stroke="#c8303c" stroke-width="4.5" d="M12 0v24M0 12h24"/></g></svg>`,
  it: `<svg class="flag" viewBox="0 0 24 24" aria-hidden="true"><g clip-path="url(#c)"><path fill="#1c8a4b" d="M0 0h8v24H0z"/><path fill="#fff" d="M8 0h8v24H8z"/><path fill="#c8303c" d="M16 0h8v24h-8z"/></g></svg>`,
};
const icon = (name) =>
  `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Soft tiles</title>
<style>${fs.readFileSync(fontFile, "utf8")}
${fs.readFileSync(path.join(here, "style.css"), "utf8")}</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">${symbols.join("")}</svg>
<div class="mob"><img class="lg" src="${payload.logo}" alt=""><b>Board Games Tracker</b><button data-go="profile" aria-label="Profile"><span class="av"></span></button><button data-menu aria-label="Open menu">${icon("menu")}</button></div>
<div class="app"><div class="side"><div class="brand"><img src="${payload.logo}" alt=""><b>Board Games<br>Tracker</b><button class="ncl onlysm" data-menu aria-label="Close menu">${icon("x")}</button></div><nav class="nav" aria-label="Primary navigation"></nav><div class="foot"><button class="me" data-go="profile" aria-label="Alex Morgan, profile"><span class="av"></span><span>Alex Morgan<span>View profile</span></span></button></div></div><main id="main"></main></div>
<div class="scrim" id="scrim" data-close></div>
<section class="sheet" id="sheet" role="dialog" aria-modal="true" aria-label="Filters"><div class="sh"><h2>Filters</h2><button class="b" data-reset="">${icon("refresh")}Reset</button><button class="ib" data-close aria-label="Close">${icon("x")}</button></div><div class="sb" id="sheetb"></div><div class="sf"><button class="b p" id="show" data-close></button></div></section>
<div class="scrim m" id="mscrim" data-close></div>
<section class="modal" id="modal" role="dialog" aria-modal="true" aria-labelledby="modalh"><div class="sh"><h2 id="modalh"></h2><button class="ib" data-close aria-label="Close">${icon("x")}</button></div><div class="sb" id="modalb"></div></section>
<div class="toast" id="toast" role="status"></div><div class="tip" id="tip" role="tooltip"></div>
<script>const DATA=${JSON.stringify(payload).replace(/</g, "\\u003c")};const FLAGS=${JSON.stringify(flags).replace(/</g, "\\u003c")};
${fs.readFileSync(path.join(here, "app.js"), "utf8")}</script>
</body>
</html>
`;
fs.writeFileSync(path.join(here, "../soft-tiles.html"), html);
