const { games, stats, version } = DATA;
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = () => innerWidth <= 700;
const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");
const ic = (n, c = "") =>
  `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const meeple = (c = "", k = 0) =>
  `<svg class="i meeple ${c}" style="--k:${k}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-meeple"/></svg>`;
const level = (n) =>
  `<svg class="i lv" viewBox="0 0 24 24" aria-hidden="true">${[0, 1, 2, 3].map((k) => `<rect x="${1 + k * 6}" y="${15 - k * 4}" width="4" height="${7 + k * 4}" rx="1.5" opacity="${k < n ? 1 : 0.28}"/>`).join("")}</svg>`;
const img = (g) => `<img src="${g.img}" alt="">`;
const eur = (n) =>
  new Intl.NumberFormat("en", { style: "currency", currency: "EUR" }).format(n);
const time = (m) =>
  m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}` : ""}`;
const byName = (a, b) => a.name.localeCompare(b.name);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

const stops = [0, 15, 30, 45, 60, 90, 120, 180, 240, 360];
const weights = ["Light", "Medium", "Heavy", "Very heavy"];
const band = (w) => (w <= 2 ? 0 : w <= 3 ? 1 : w <= 4 ? 2 : 3);
const sorts = {
  name: ["Name, A to Z", byName],
  nameZ: ["Name, Z to A", (a, b) => byName(b, a)],
  light: ["Lightest first", (a, b) => a.w - b.w],
  heavy: ["Heaviest first", (a, b) => b.w - a.w],
  quick: ["Shortest first", (a, b) => a.time - b.time],
  long: ["Longest first", (a, b) => b.time - a.time],
};
const fresh = () => ({
  q: "",
  sort: "name",
  players: null,
  time: [0, 9],
  weight: null,
  type: "all",
  cats: [],
  mechs: [],
  fav: "all",
  played: "all",
});
const state = {
  page: "home",
  shelf: "unplayed",
  picked: null,
  view: "games",
  kind: "cats",
  table: 4,
  tab: "general",
  ctx: "collection",
  theme: "light",
  lang: "en",
  currency: "Euro (€)",
  avatar: null,
  share: [true, false, false],
  f: { collection: fresh(), wishlist: fresh(), play: fresh() },
};

const owned = () => games.filter((g) => !g.wish && !g.gone);
const base = () => owned().filter((g) => !g.exp);
const wished = () => games.filter((g) => g.wish && !g.gone);
const pool = (c) => (c === "wishlist" ? wished() : base());
const matches = (g, f) =>
  (!f.q ||
    [g.name, ...g.cats, ...g.mechs]
      .join(" ")
      .toLowerCase()
      .includes(f.q.toLowerCase())) &&
  (!f.players ||
    (g.min <= f.players[1] &&
      (g.max >= f.players[0] || (f.players[0] === 8 && g.max >= 8)))) &&
  g.time >= stops[f.time[0]] &&
  (f.time[1] === 9 || g.time <= stops[f.time[1]]) &&
  (f.weight === null || band(g.w) === f.weight) &&
  f.cats.every((c) => g.cats.includes(c)) &&
  f.mechs.every((c) => g.mechs.includes(c)) &&
  (f.fav === "all" || g.fav === (f.fav === "yes")) &&
  (f.played === "all" || g.played === (f.played === "yes"));
const source = (c) =>
  c === "collection" && state.f[c].type === "exp"
    ? owned().filter((g) => g.exp)
    : pool(c);
const results = (c) =>
  source(c)
    .filter((g) => matches(g, state.f[c]))
    .sort(sorts[state.f[c].sort][1]);

const avatar = () =>
  `<span class="av">${state.avatar ? `<img src="${state.avatar}" alt="">` : "AM"}</span>`;
const factList = (g, cls = "facts") =>
  `<ul class="${cls}"><li aria-label="Players">${ic("users")}${g.min === g.max ? g.min : `${g.min}–${g.max}`}</li><li aria-label="Playtime">${ic("clock")}${time(g.time)}</li><li aria-label="Complexity">${ic("brain")}${g.w.toFixed(2)}</li><li class="star" aria-label="Rating">${ic("star")}${g.r.toFixed(1)}</li></ul>`;
const actions = (g) =>
  g.wish
    ? `<div class="act"><button data-buy="${g.id}" aria-label="Move ${esc(g.name)} to your collection" data-tip="Move to collection">${ic("bag-check")}</button><button class="rm" data-rm="${g.id}" aria-label="Remove ${esc(g.name)}" data-tip="Remove">${ic("trash")}</button></div>`
    : `<div class="act"><button class="fav" data-fav="${g.id}" aria-pressed="${g.fav}" aria-label="Favorite" data-tip="Favorite">${ic("heart")}</button><button class="pld" data-played="${g.id}" aria-pressed="${g.played}" aria-label="Played" data-tip="Played">${ic("played")}</button><div><button class="kebab" data-open aria-label="More actions for ${esc(g.name)}" aria-expanded="false">${ic("more")}</button><div class="pop"><button data-soon="Edit">${ic("edit")}Edit</button><button data-soon="BoardGameGeek">${ic("external")}Open on BoardGameGeek</button><button class="del" data-rm="${g.id}">${ic("trash")}Remove</button></div></div></div>`;
const meta = (g) =>
  `<p class="meta">${g.year}${g.gifted ? "<b>Gifted</b>" : g.price ? `<b>${eur(g.price)}</b>` : ""}</p>`;
const card = (g, k) => {
  const more = owned().filter((e) => e.exp && e.of.includes(g.id));
  return `<article class="card ${g.wish ? "wish" : ""}" data-id="${g.id}" style="animation-delay:${Math.min(k, 12) * 28}ms"><div class="top"><a class="art" href="https://boardgamegeek.com/boardgame/${g.id}" target="_blank" rel="noopener" aria-label="Open ${esc(g.name)} on BoardGameGeek">${img(g)}</a><div class="info"><h2>${esc(g.name)}</h2>${meta(g)}<div class="tags">${g.cats.map((c) => `<span class="c">${esc(c)}</span>`).join("")}${g.mechs.map((c) => `<span class="m">${esc(c)}</span>`).join("")}<i></i></div>${factList(g)}</div></div>${actions(g)}${more.length ? `<div><button class="exb" data-open aria-expanded="false">${ic("puzzle")}${plural(more.length, "expansion")}${ic("chevron", "chev")}</button><div class="fold"><div>${more.map((e) => `<div class="exr">${img(e)}<div><h3>${esc(e.name)}</h3>${meta(e)}</div>${actions(e)}</div>`).join("")}</div></div></div>` : ""}</article>`;
};
const seg = (key, options, value) =>
  `<div class="seg" role="radiogroup" data-seg="${key}"><i class="th"></i>${options.map(([v, l, i]) => `<button role="radio" aria-checked="${v === value}" data-v="${v}">${i ?? ""}${l}</button>`).join("")}</div>`;
const select = (key, options, value) => {
  const cur = options.find((o) => o[0] === value) ?? options[0];
  return `<div class="dd" data-dd="${key}"><button class="f" data-open aria-expanded="false">${cur[2] ?? ""}<span>${cur[1]}</span>${ic("chevron", "chev")}</button><div class="pop" role="listbox">${options.map(([v, l, i]) => `<button class="opt" role="option" data-v="${esc(v)}" aria-selected="${v === value}">${i ?? ""}<span>${l}</span>${ic("check", "ck")}</button>`).join("")}</div></div>`;
};

const activeFilters = (c) => {
  const f = state.f[c];
  return [
    f.players && ["players", playersText(f)],
    (f.time[0] > 0 || f.time[1] < 9) && ["time", timeText(f)],
    f.weight !== null && ["weight", weights[f.weight]],
    f.type !== "all" && [
      "type",
      f.type === "exp" ? "Expansions" : "Base games",
    ],
    f.fav !== "all" && ["fav", f.fav === "yes" ? "Favorites" : "Not favorites"],
    f.played !== "all" && [
      "played",
      f.played === "yes" ? "Played" : "Not played",
    ],
    ...f.cats.map((x) => ["cats", x]),
    ...f.mechs.map((x) => ["mechs", x]),
  ].filter(Boolean);
};
const num = (n) => (n === 8 ? "8+" : n);
const playersText = (f) =>
  !f.players
    ? "Any number"
    : f.players[0] === f.players[1]
      ? f.players[0] === 1
        ? "1 player"
        : `${num(f.players[0])} players`
      : `${f.players[0]} to ${num(f.players[1])} players`;
const timeText = (f) => {
  const [a, b] = f.time;
  return a === 0 && b === 9
    ? "Any length"
    : a === 0
      ? `Up to ${time(stops[b])}`
      : b === 9
        ? `Over ${time(stops[a])}`
        : `${time(stops[a])} to ${time(stops[b])}`;
};
const filterForm = (c) => {
  const list = pool(c);
  const atTable = [1, 2, 3, 4, 5, 6, 7, 8].map(
    (n) => list.filter((g) => g.min <= n && g.max >= n).length,
  );
  const lengths = stops
    .slice(1)
    .map(
      (s, i) =>
        list.filter((g) => g.time > stops[i] && (g.time <= s || i === 8))
          .length,
    );
  const top = (key) => {
    const m = {};
    list.forEach((g) => g[key].forEach((x) => (m[x] = (m[x] || 0) + 1)));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  };
  const f = state.f[c];
  const multi = (key, label, i) =>
    `<div class="dd" data-multi="${key}"><button class="f" data-open aria-expanded="false">${ic(i)}<span>${label}</span>${ic("chevron", "chev")}</button><div class="fold"><div class="pick"><label class="search">${ic("search")}<input type="search" placeholder="Search ${label.toLowerCase()}" aria-label="Search ${label.toLowerCase()}" data-find></label><div class="pk">${top(
      key,
    )
      .map(
        ([x, n]) =>
          `<button data-v="${esc(x)}" aria-pressed="${f[key].includes(x)}">${esc(x)}<small>${n}</small></button>`,
      )
      .join("")}</div></div></div></div>`;
  return `<div class="flt" data-ctx="${c}"><div><p class="row">${ic("users")}How many are playing?<span data-out="players"></span></p><div class="pl">${atTable.map((n, i) => `<button data-n="${i + 1}" aria-label="${num(i + 1)} players, ${plural(n, "game")}"><span class="bx"><i class="bar" style="height:${Math.max(4, (n / Math.max(...atTable)) * 36)}px"></i></span><b>${num(i + 1)}</b></button>`).join("")}</div></div>
<div><p class="row">${ic("clock")}How long?<span data-out="time"></span></p><div class="hist">${lengths.map((n) => `<i style="height:${Math.max(4, (n / Math.max(...lengths)) * 46)}px"></i>`).join("")}</div><div class="rng"><i class="tr"></i><i class="fl"></i><input type="range" min="0" max="9" value="${f.time[0]}" aria-label="Shortest playtime" data-end="0"><input type="range" min="0" max="9" value="${f.time[1]}" aria-label="Longest playtime" data-end="1"></div><div class="ends"><span>0 min</span><span class="hr">1h</span><span>6h+</span></div></div>
<div><p class="row">${ic("brain")}How complex?<span data-out="weight"></span></p><div class="cx">${weights.map((w, i) => `<button data-w="${i}" aria-pressed="false">${level(i + 1)}${w}</button>`).join("")}</div></div>
${
  c === "wishlist"
    ? ""
    : `<div><p class="row">${ic("played")}Played</p>${seg(
        "played",
        [
          ["all", "All"],
          ["yes", "Played"],
          ["no", "Not yet"],
        ],
        f.played,
      )}</div><div><p class="row">${ic("heart")}Favorites</p>${seg(
        "fav",
        [
          ["all", "All"],
          ["yes", "Favorites"],
          ["no", "Others"],
        ],
        f.fav,
      )}</div>`
}
${
  c === "collection"
    ? `<div><p class="row">${ic("layers")}Show</p>${seg(
        "type",
        [
          ["all", "All"],
          ["base", "Base games"],
          ["exp", "Expansions"],
        ],
        f.type,
      )}</div>`
    : ""
}
<div style="display:grid;gap:8px"><p class="row" style="margin:0">${ic("tags")}Theme and style</p>${multi("cats", "Categories", "tags")}${multi("mechs", "Mechanics", "shapes")}</div>${
    c === "play"
      ? ""
      : `<div><p class="row">${ic("sort")}Sort by</p>${select(
          "sort",
          Object.entries(sorts).map(([k, v]) => [k, v[0]]),
          f.sort,
        )}</div>`
  }</div>`;
};
const paintFilters = (c) => {
  const f = state.f[c];
  $$(`.flt[data-ctx=${c}]`).forEach((el) => {
    $$(".pl button", el).forEach((b) => {
      const on =
        f.players &&
        +b.dataset.n >= f.players[0] &&
        +b.dataset.n <= f.players[1];
      b.classList.toggle("in", !!on);
      b.setAttribute("aria-pressed", !!on);
    });
    $$(".hist i", el).forEach((b, i) =>
      b.classList.toggle("in", i >= f.time[0] && i < f.time[1]),
    );
    const fill = $(".rng .fl", el);
    const x = (v) => `calc(13px + (100% - 26px) * ${v / 9})`;
    fill.style.left = x(f.time[0]);
    fill.style.right = x(9 - f.time[1]);
    $$(".rng input", el).forEach((r, i) => {
      r.value = f.time[i];
      r.style.zIndex = i === 0 && f.time[0] > 5 ? 2 : 1;
      r.setAttribute("aria-valuetext", time(stops[f.time[i]]));
    });
    $$(".cx button", el).forEach((b, i) =>
      b.setAttribute("aria-pressed", f.weight === i),
    );
    const out = {
      players: [playersText(f), !!f.players],
      time: [timeText(f), f.time[0] > 0 || f.time[1] < 9],
      weight: [
        f.weight === null ? "Any" : weights[f.weight],
        f.weight !== null,
      ],
    };
    Object.entries(out).forEach(([k, [t, on]]) => {
      const o = $(`[data-out=${k}]`, el);
      o.textContent = t;
      o.classList.toggle("on", on);
    });
    $$("[data-multi]", el).forEach((m) => {
      const v = f[m.dataset.multi];
      const label = m.dataset.multi === "cats" ? "Categories" : "Mechanics";
      $(".f span", m).textContent = v.length ? `${label}: ${v.length}` : label;
      $$(".pk button", m).forEach((b) =>
        b.setAttribute("aria-pressed", v.includes(b.dataset.v)),
      );
    });
    ["played", "fav", "type"].forEach((k) => {
      const s = $(`[data-seg=${k}]`, el);
      if (s) setSeg(s, f[k]);
    });
  });
};
const refresh = (c) => {
  paintFilters(c);
  const n = results(c).length;
  const act = activeFilters(c);
  $$(`[data-count=${c}]`).forEach((e) => {
    e.textContent = act.length || "";
    e.hidden = !act.length;
  });
  if (state.ctx === c)
    $("#show").textContent = n ? `Show ${plural(n, "game")}` : "No games match";
  if (c === "play") {
    idle();
    return;
  }
  const g = $(`[data-list=${c}]`);
  if (!g) return;
  $(`[data-chips=${c}]`).innerHTML =
    act
      .map(
        ([k, t]) =>
          `<button data-off="${k}" data-v="${esc(t)}">${esc(t)}${ic("x")}</button>`,
      )
      .join("") +
    (act.length > 1 ? `<button data-off="all">Clear all</button>` : "");
  $(`[data-chips=${c}]`).hidden = !act.length;
  g.innerHTML = results(c).map(card).join("");
  paintTotals();
  $(`[data-none=${c}]`).hidden = n > 0;
  fitTags();
};

const library = (c, title, add) =>
  `<header><h1>${title}<em data-total="${c}">${pool(c).length}</em></h1><label class="search">${ic("search")}<input type="search" placeholder="Search" aria-label="Search ${title.toLowerCase()}" data-q="${c}" value="${esc(state.f[c].q)}"></label><button class="b" data-sheet="${c}">${ic("filters")}Filters<em data-count="${c}" hidden></em></button><button class="b p" data-soon="Add game">${ic("plus")}<span>Add<span> ${add}</span></span></button></header><div class="chips" data-chips="${c}" hidden></div><div class="grid" data-list="${c}"></div><div class="none" data-none="${c}" hidden>${ic("search")}<h2>No games match</h2><button class="b p" data-reset="${c}">Clear filters</button></div>`;

const shelves = {
  unplayed: ["Not played", () => base().filter((g) => !g.played)],
  recent: ["New", () => owned().slice(0, 7)],
  fav: ["Favorites", () => owned().filter((g) => g.fav)],
  wish: ["Wishlist", wished],
};
const shelfRows = () => {
  const list = shelves[state.shelf][1]().slice(0, 7);
  const size = phone() ? 4 : 7;
  const rows = [];
  for (let i = 0; i < list.length; i += size)
    rows.push(list.slice(i, i + size));
  return (
    rows
      .map(
        (r, y) =>
          `<div class="rowx">${r.map((g, i) => `<button class="box" style="--k:${y * size + i}" data-box="${g.id}" aria-pressed="${state.picked === g.id}" aria-label="${esc(g.name)}">${img(g)}</button>`).join("")}</div>`,
      )
      .join("") ||
    `<div class="rowx"><p style="align-self:center">Every game has been played.</p></div>`
  );
};
const detail = () => {
  const g = games.find((x) => x.id === state.picked);
  return g
    ? `<div><h2>${esc(g.name)}</h2></div>${factList(g, "fx")}<div class="bt">${g.wish ? `<button class="b" data-buy="${g.id}">${ic("bag-check")}Move to collection</button>` : `<button class="b fv" data-fav="${g.id}" aria-pressed="${g.fav}">${ic("heart")}Favorite</button><button class="b" data-played="${g.id}" aria-pressed="${g.played}">${ic("played")}Played</button>`}</div>`
    : "";
};
const pickFirst = () => {
  state.picked = shelves[state.shelf][1]()[0]?.id ?? null;
};
const home = () => {
  if (state.picked === null) pickFirst();
  const b = base();
  const done = b.filter((g) => g.played).length;
  const heavy = [...b].sort((x, y) => y.w - x.w)[0];
  const tokens = Math.min(b.length, 24);
  return `<div class="hm"><h1>What are we playing tonight, Alex?</h1><button class="b p" data-go="play">${ic("dices")}Pick tonight’s game</button></div>
<section class="shelf" aria-label="Your shelf"><div class="sht">${seg(
    "shelf",
    [
      ["unplayed", "Not played", ic("sparkles")],
      ["recent", "New", ic("clock")],
      ["fav", "Favorites", ic("heart")],
      ["wish", "Wishlist", ic("bag")],
    ],
    state.shelf,
  )}<button class="b" data-go="collection">Open collection${ic("arrow")}</button></div><div id="rows">${shelfRows()}</div><div class="det" id="det">${detail()}</div></section>
<div class="und"><section class="tile"><h2><b data-up="${done}">${done}</b>of ${b.length} games played</h2><div class="mee">${Array.from({ length: tokens }, (_, k) => meeple(k < Math.round((done / b.length) * tokens) ? "y" : "", k)).join("")}</div></section><section class="tile hv">${img(heavy)}<div><p>Heaviest game</p><h2>${esc(heavy.name)}</h2><div class="lvl">${[1, 2, 3, 4, 5].map((n) => `<i style="--f:${Math.max(0, Math.min(1, heavy.w - n + 1)) * 100}%"></i>`).join("")}<span>${heavy.w.toFixed(2)}</span></div></div></section><section class="tile kv"><p class="or">${ic("wallet")}Spent<b data-up="${stats.totalSpent}" data-eur>${eur(stats.totalSpent)}</b></p><p>${ic("puzzle")}Expansions<b>${stats.expansions}</b></p><p>${ic("heart")}Favorites<b>${owned().filter((g) => g.fav).length}</b></p></section></div>`;
};

const nums = (l) =>
  `<div class="nums">${l.map(([t, v, o = {}]) => `<p><b><span data-up="${v}" ${o.eur ? "data-eur" : ""} data-d="${o.d ?? 0}">${o.eur ? eur(v) : v.toFixed(o.d ?? 0)}</span>${o.of ? `<small> ${o.of}</small>` : ""}</b>${t}</p>`).join("")}</div>`;
const columns = (l) => {
  const m = Math.max(...l.map((x) => x[1]));
  return `<div class="cols">${l.map(([t, v], k) => `<div data-tip="${t}: ${plural(v, "game")}"><b>${v}</b>${v ? `<i style="--v:${v / m};--k:${k}"></i>` : ""}<span>${t}</span></div>`).join("")}</div>`;
};
const swarm = () => {
  const list = [...owned()].sort((a, b) => a.w - b.w);
  const W = Math.min(
    innerWidth - (phone() ? 56 : innerWidth <= 980 ? 156 : 316),
    1384,
  );
  const bins = phone() ? 8 : 16;
  const cell = W / bins;
  const size = Math.min(cell - 6, 62);
  const at = {};
  const spots = list.map((g) => {
    const b = Math.min(bins - 1, Math.floor(((g.w - 1) / 4) * bins));
    at[b] = (at[b] ?? 0) + 1;
    return [g, b, at[b] - 1];
  });
  const H = Math.max(...Object.values(at)) * (size + 5) + 12;
  const share = [0, 1, 2, 3].map(
    (b) => owned().filter((g) => band(g.w) === b).length,
  );
  return `<div class="swarm" style="height:${H}px">${spots.map(([g, b, y], k) => `<button style="--k:${k};width:${size}px;height:${size}px;left:calc(${((b + 0.5) / bins) * 100}% - ${size / 2}px);bottom:${y * (size + 5)}px" data-tip="${esc(g.name)}, ${g.w.toFixed(2)}" aria-label="${esc(g.name)}, ${g.w.toFixed(2)}">${img(g)}</button>`).join("")}</div><div class="bnd">${weights.map((w, i) => `<span class="${i > 1 ? "dk" : ""}" style="--s:${[16, 34, 76, 100][i]}%">${w}<b>${share[i]}</b></span>`).join("")}</div><div class="avg"><span style="left:${((stats.averageWeight - 1) / 4) * 100}%">Average ${stats.averageWeight.toFixed(2)}</span></div>`;
};
const bubbles = (fit = 1) => {
  const list = (state.kind === "cats" ? stats.categories : stats.mechanics).map(
    (x) => [x.name ?? x.label ?? x.key, x.value ?? x.count],
  );
  const W = $("#bub")?.clientWidth || 600;
  const H = 330;
  const total = list.reduce((s, x) => s + x[1], 0);
  const scale = Math.sqrt((W * H * 0.56) / (Math.PI * total));
  const placed = [];
  list.forEach(([t, v], k) => {
    const r =
      fit * Math.max(phone() ? 36 : 42, Math.min(scale * Math.sqrt(v), 88));
    let best = null;
    for (let d = 0; d < W && !best; d += 3)
      for (let a = 0; a < 6.28 && !best; a += 0.16) {
        const x = W / 2 + Math.cos(a) * d * Math.max(1, W / H / 1.2);
        const y = H / 2 + Math.sin(a) * d;
        if (
          x - r >= 0 &&
          x + r <= W &&
          y - r >= 0 &&
          y + r <= H &&
          placed.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r + 4)
        )
          best = { x, y, r };
      }
    if (best) placed.push({ ...best, t, v, k });
  });
  if (placed.length < list.length && fit > 0.6) return bubbles(fit - 0.04);
  return placed
    .map(
      (p) =>
        `<button style="--k:${p.k};left:${p.x - p.r}px;top:${p.y - p.r}px;width:${p.r * 2}px;height:${p.r * 2}px" data-tip="${esc(p.t)}: ${plural(p.v, "game")}"><b>${p.v}</b>${esc(p.t)}</button>`,
    )
    .join("");
};
const donut = () => {
  const l = stats.playtime.map((x, i) => [
    ["Under 30 min", "30 to 60 min", "1 to 2 hours", "Over 2 hours"][i],
    x.value,
  ]);
  const all = l.reduce((s, x) => s + x[1], 0);
  const C = 2 * Math.PI * 40;
  const shade = [18, 42, 70, 100];
  let from = 0;
  const arcs = l.map(([t, v], i) => {
    const len = (v / all) * C;
    const a = v
      ? `<circle cx="50" cy="50" r="40" data-tip="${t}: ${plural(v, "game")}" stroke="color-mix(in srgb,var(--pri) ${shade[i]}%,var(--card))" stroke-dasharray="${Math.max(len - 1.6, 0)} ${C}" stroke-dashoffset="${calm ? -from : len}" data-to="${-from}"/>`
      : "";
    from += len;
    return a;
  });
  return `<div class="don"><div class="c"><svg viewBox="0 0 100 100" role="img" aria-label="Session length">${arcs.join("")}</svg><p><b>${Math.round(stats.averagePlaytime)} min</b>on average</p></div><ul class="leg">${l.map(([t, v], i) => `<li><i style="background:color-mix(in srgb,var(--pri) ${shade[i]}%,var(--card))"></i>${t}<b>${v}</b></li>`).join("")}</ul></div>`;
};
const fits = () => {
  const n = state.table;
  const l = base().filter((g) => g.min <= n && g.max >= n);
  return l
    .map(
      (g, k) =>
        `<img src="${g.img}" alt="${esc(g.name)}" style="--k:${k}" data-tip="${esc(g.name)}">`,
    )
    .join("");
};
const views = {
  games: () =>
    `${nums([
      ["games tracked", stats.totalItems],
      ["base games", stats.baseGames],
      ["expansions", stats.expansions],
      [
        "base games played",
        stats.playedBaseGames,
        { of: `of ${stats.baseGames}` },
      ],
    ])}<div class="cht"><section class="tile w3"><div class="hd"><h2>From easiest to hardest</h2></div>${swarm()}</section><section class="tile w2"><div class="hd"><h2>What you own most</h2>${seg(
      "kind",
      [
        ["cats", "Categories"],
        ["mechs", "Mechanics"],
      ],
      state.kind,
    )}</div><div class="bub" id="bub"></div></section><section class="tile"><div class="hd"><h2>Published by decade</h2></div>${columns(stats.decades.map((x) => [`${x.decade}s`, x.value]))}</section></div>`,
  money: () =>
    `<div class="money">${nums([
      ["total spent", stats.totalSpent, { eur: 1 }],
      ["average paid", stats.averageSpent, { eur: 1 }],
      ["median paid", stats.medianSpent, { eur: 1 }],
      ["prices recorded", stats.pricedItems, { of: `of ${stats.totalItems}` }],
    ])}<div class="cht"><section class="tile w2"><div class="hd"><h2>Most expensive purchases</h2></div><ol class="pr">${stats.mostExpensive
      .map((x, k) => {
        const g = games.find((y) => y.name === x.name);
        return `<li style="--v:${x.value / stats.mostExpensive[0].value};--k:${k}"><b>${eur(x.value)}</b>${img(g)}<i></i><span>${esc(x.name)}</span></li>`;
      })
      .join(
        "",
      )}</ol></section><section class="tile"><div class="hd"><h2>Spend per game</h2></div>${columns(stats.prices.map((x, i) => [["Up to €25", "€25–50", "€50–100", "Over €100"][i], x.value]))}</section></div></div>`,
  table: () =>
    `<div class="cht"><section class="tile w2"><div class="hd"><h2 id="fith"></h2></div><div class="cols tbl">${stats.playerCounts
      .map((x, k) => {
        const m = Math.max(...stats.playerCounts.map((y) => y.value));
        return `<button data-table="${x.players}" aria-pressed="${x.players === state.table}" aria-label="${num(x.players)} players, ${plural(x.value, "game")}"><b>${x.value}</b><i style="--v:${x.value / m};--k:${k}"></i><span>${num(x.players)}${meeple()}</span></button>`;
      })
      .join(
        "",
      )}</div><div class="fit" id="fit"></div></section><section class="tile"><div class="hd"><h2>Session length</h2></div>${donut()}</section></div>`,
};
const statsPage = () =>
  `<header><h1>Stats</h1>${seg(
    "view",
    [
      ["games", "Games", ic("dices")],
      ["money", "Money", ic("wallet")],
      ["table", "Players", ic("users")],
    ],
    state.view,
  )}</header><div id="stv"></div>`;
const paintStats = () => {
  $("#stv").innerHTML = `<div class="view">${views[state.view]()}</div>`;
  if (state.view === "games") $("#bub").innerHTML = bubbles();
  if (state.view === "table") paintTable();
  count($("#stv"));
  segs();
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      $$("#stv [data-to]").forEach((c) =>
        c.setAttribute("stroke-dashoffset", c.dataset.to),
      ),
    ),
  );
};
const paintTable = () => {
  const n = stats.playerCounts.find((x) => x.players === state.table).value;
  $("#fith").textContent =
    `${plural(n, "game")} for ${num(state.table)} ${state.table === 1 ? "player" : "players"}`;
  $("#fit").innerHTML = fits();
  $$("[data-table]").forEach((b) =>
    b.setAttribute("aria-pressed", +b.dataset.table === state.table),
  );
};

const play = () =>
  `<header><h1>Pick a game</h1><button class="b onlysm" data-sheet="play">${ic("filters")}Filters<em data-count="play" hidden></em></button></header><div class="pick2"><section class="tile">${filterForm("play")}</section><section class="stage"><button class="b" data-modal="covers" id="poss"></button><div class="reel" id="reel"><div class="track" id="track"></div></div><div class="res" id="res" hidden></div><button class="b go" id="spin">${ic("dices")}<span>Start the reel</span></button></section></div>`;
const step = 182;
let at = 0;
let back = null;
let timer = 0;
const slide = (n, ms) => {
  const t = $("#track");
  t.children[at]?.classList.remove("mid");
  at = n;
  t.style.transition = ms
    ? `transform ${ms}ms cubic-bezier(.12,.7,.1,1)`
    : "none";
  t.style.transform = `translateX(${-(n * step + 74)}px)`;
  if (!ms) t.children[n]?.classList.add("mid");
};
const lane = (l, times) =>
  Array.from({ length: times }, () => l)
    .flat()
    .map((g) => `<div data-id="${g.id}">${img(g)}</div>`)
    .join("");
const idle = () => {
  if (!$("#track")) return;
  clearTimeout(timer);
  const l = results("play");
  $("#poss").innerHTML =
    `${ic("grid")}${plural(l.length, "possible game")}${ic("arrow")}`;
  $("#poss").disabled = $("#spin").disabled = !l.length;
  $("#res").hidden = true;
  $("#reel").hidden = false;
  $("#spin span").textContent = l.length ? "Start the reel" : "No game fits";
  $("#track").innerHTML = l.length ? lane(l, l.length < 6 ? 3 : 1) : "";
  if (l.length) slide(Math.min(2, $("#track").children.length - 1), 0);
};
const reveal = (g) => {
  clearTimeout(timer);
  $("#reel").hidden = true;
  $("#res").hidden = false;
  $("#res").innerHTML = `${img(g)}<h2>${esc(g.name)}</h2>${factList(g, "fx")}`;
  $("#spin span").textContent = "Choose again";
  $("#spin").disabled = false;
};
const spin = () => {
  const l = results("play");
  if (!l.length) return;
  $("#res").hidden = true;
  $("#reel").hidden = false;
  const times = Math.max(3, Math.ceil(30 / l.length));
  $("#track").innerHTML = lane(l, times);
  slide(2, 0);
  $("#track").getBoundingClientRect();
  const win = Math.floor(Math.random() * l.length);
  const n = (times - 2) * l.length + win;
  const ms = calm ? 10 : 2600;
  $("#spin").disabled = true;
  $("#spin span").textContent = "Choosing…";
  slide(n, ms);
  timer = setTimeout(() => {
    $("#track").children[n]?.classList.add("mid");
    timer = setTimeout(() => reveal(l[win]), calm ? 0 : 480);
  }, ms + 40);
};

const tabs = [
  ["general", "General", "sliders"],
  ["sharing", "Sharing", "share"],
  ["data", "Data", "swap"],
  ["clear", "Clear", "trash"],
  ["about", "About", "info"],
];
const line = (h, d, c, cls = "") =>
  `<div class="line ${cls}"><div><h3>${h}</h3>${d ? `<p>${d}</p>` : ""}</div>${c}</div>`;
const toggle = (i, h, d) =>
  `<button class="sw" role="switch" aria-checked="${state.share[i]}" data-share="${i}"><span><b>${h}</b>${d}</span><i></i></button>`;
const panes = {
  general: () =>
    `<section class="tile"><h2>Theme</h2><div class="themes" role="radiogroup" aria-label="Theme">${[
      ["light", "Light", "l"],
      ["dark", "Dark", "k"],
      ["system", "System", "y"],
    ]
      .map(
        ([v, t, c]) =>
          `<button role="radio" aria-checked="${state.theme === v}" data-theme="${v}"><span class="prev ${c}"><i></i></span>${t}</button>`,
      )
      .join("")}</div></section><section class="tile">${line(
      "Language",
      "",
      seg(
        "lang",
        [
          ["en", "English", FLAGS.en],
          ["it", "Italiano", FLAGS.it],
        ],
        state.lang,
      ),
    )}${line(
      "Currency",
      "Used for prices and totals.",
      select(
        "currency",
        [
          "Euro (€)",
          "US dollar ($)",
          "British pound (£)",
          "Swiss franc (CHF)",
        ].map((x) => [x, x]),
        state.currency,
      ),
    )}</section>`,
  sharing: () =>
    `<section class="tile"><h2>Share your library</h2><p class="d">Anyone with the link can view it, no account needed.</p>${toggle(0, "My collection", "The games you own.")}${toggle(1, "My wishlist", "The games you are hoping for.")}${toggle(2, "Prices and gifts", "What you paid, and what you were given.")}<div class="fold ${state.share[0] || state.share[1] ? "open" : ""}" id="lnk"><div><div class="link" style="margin-top:12px"><div><code>boardgames.example/share/k7Qm2xR9</code><div class="btns"><button class="b" data-done="Link copied">${ic("copy")}Copy link</button><button class="b" data-done="New link made. The old one no longer works.">${ic("refresh")}New link</button></div><p style="color:var(--mf);font-size:13px">Treat it like a password. A new link switches off the old one.</p></div></div></div></div></section>`,
  data: () =>
    `<section class="tile"><h2>Export</h2><p class="d">Your collection, wishlist, prices, notes, ratings and preferences. Passwords are never included.</p><div class="btns">${["JSON", "CSV", "XLSX", "SQL"].map((x) => `<button class="b t" data-done="${x} export ready">${ic("download")}${x}</button>`).join("")}</div></section><section class="tile"><h2>Import</h2>${line("From a backup", "A JSON, CSV, XLSX or SQL file exported from here.", `<button class="b t" data-soon="File picker">${ic("upload")}Choose file</button>`)}${line("From BoardGameGeek", "The CSV export of your BGG collection.", `<button class="b t" data-soon="File picker">${ic("upload")}Choose CSV</button>`)}</section>`,
  clear: () =>
    `<section class="tile"><h2>Clear your library</h2><p class="d">This cannot be undone. Export a backup first if you might want it again.</p>${line("Collection", `Removes all ${owned().length} games with their prices, notes and ratings.`, `<button class="b rd" data-soon="Confirmation">${ic("trash")}Clear collection</button>`, "dl")}${line("Wishlist", `Removes all ${wished().length} saved games.`, `<button class="b rd" data-soon="Confirmation">${ic("trash")}Clear wishlist</button>`, "dl")}</section>`,
  about: () =>
    `<div class="hero"><img src="${DATA.logo}" alt=""><div><h2>Board Games Tracker<a href="https://github.com/thisispivi/BoardGamesTracker/releases" target="_blank" rel="noopener">v${version}</a></h2><p><img src="${DATA.author}" alt="">Made by Andrea Piras (Pivi)</p></div></div><section class="tile"><div class="btns lk">${[
      ["globe", "Live demo", "https://demo.boardgames.pivi.dev/"],
      [
        "code",
        "Source code",
        "https://github.com/thisispivi/BoardGamesTracker",
      ],
      ["github", "GitHub profile", "https://github.com/thisispivi"],
      ["user", "Author", "https://linktree.pivi.dev/"],
    ]
      .map(
        ([i, t, h]) =>
          `<a class="b t" href="${h}" target="_blank" rel="noopener">${ic(i)}${t}</a>`,
      )
      .join(
        "",
      )}</div><h2 style="margin-top:22px">Credits</h2><div class="crd">${[
      ["Lucide", "Icons, ISC License", "https://lucide.dev/license"],
      [
        "circle-flags",
        "Language flags, MIT License",
        "https://github.com/HatScripts/circle-flags",
      ],
      [
        "BoardGameGeek",
        "Game details and artwork",
        "https://boardgamegeek.com/",
      ],
    ]
      .map(
        ([a, d, h]) =>
          `<a href="${h}" target="_blank" rel="noopener"><span><b>${a}</b>${d}</span>${ic("up-right")}</a>`,
      )
      .join("")}</div></section>`,
};
const settings = () =>
  `<header><h1>Settings</h1></header><div class="set"><div class="tabs" role="tablist">${tabs.map(([v, t, i]) => `<button role="tab" aria-selected="${state.tab === v}" data-tab="${v}">${ic(i)}${t}</button>`).join("")}</div><div id="pane" class="pane view">${panes[state.tab]()}</div></div>`;
const field = (l, v, t) =>
  `<label class="in">${l}<input type="${t}" value="${v}" autocomplete="off"></label>`;
const profile = () =>
  `<header><h1>Profile</h1></header><div class="prof"><section class="idc"><div class="pic">${avatar()}<button class="cam" data-modal="avatar" aria-label="Change profile picture" data-tip="Change picture">${ic("camera")}</button></div><h2>Alex Morgan</h2><p>alex@example.invalid</p><div class="tri"><p><b>${owned().length}</b>games</p><p><b>${owned().filter((g) => g.fav).length}</b>favorites</p><p><b>${owned().filter((g) => g.gifted).length}</b>gifts</p></div><button class="b" data-soon="Sign out">${ic("logout")}Sign out</button></section><div class="pane"><section class="tile"><h2>Email</h2><p class="d">The address you sign in with.</p><div class="eml">${field("Email", "alex@example.invalid", "email")}<button class="b t" data-done="Check your inbox to confirm">Save email</button></div></section><section class="tile"><h2>Password</h2><p class="d">At least 12 characters. Your other sessions will be signed out.</p><div class="two">${field("Current password", "", "password")}${field("New password", "", "password")}</div><button class="b t" data-done="Password changed">Change password</button></section><section class="tile">${line("Delete account", "Removes your account and all of its data for good.", `<button class="b rd" data-soon="Confirmation">Delete account</button>`, "dl")}</section></div></div>`;

const pages = {
  home,
  collection: () => library("collection", "Collection", "game"),
  wishlist: () => library("wishlist", "Wishlist", "to wishlist"),
  play,
  stats: statsPage,
  settings,
  profile,
};
const names = [
  ["home", "Home", "home"],
  ["collection", "Collection", "book"],
  ["wishlist", "Wishlist", "bag"],
  ["play", "Pick a game", "dices"],
  ["stats", "Stats", "chart"],
  ["settings", "Settings", "settings"],
];
const go = (p) => {
  clearTimeout(timer);
  state.page = p;
  closeAll();
  $("#main").innerHTML =
    `<div class="view" data-page="${p}">${pages[p]()}</div>`;
  $$(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.go === p));
  $(".me").classList.toggle("on", p === "profile");
  pill();
  root.classList.remove("no");
  scrollTo(0, 0);
  if (
    pool(p === "wishlist" ? p : "collection") &&
    ["collection", "wishlist", "play"].includes(p)
  )
    refresh(p);
  if (p === "stats") paintStats();
  segs();
  count($("#main"));
  hideTip();
};
const pill = () => {
  const a = $(".nav a.on");
  const p = $(".pill");
  p.style.opacity = a ? 1 : 0;
  if (a) p.style.transform = `translateY(${a.offsetTop}px)`;
};
const setSeg = (s, v) => {
  $$("button", s).forEach((b) =>
    b.setAttribute("aria-checked", b.dataset.v === v),
  );
  thumb(s);
};
const thumb = (s, now) => {
  const b = $("[aria-checked=true]", s);
  const t = $(".th", s);
  if (!b || !b.offsetWidth) return;
  if (now) t.style.transition = "none";
  t.style.width = `${b.offsetWidth}px`;
  t.style.transform = `translateX(${b.offsetLeft}px)`;
  if (now) {
    t.getBoundingClientRect();
    t.style.transition = "";
  }
};
const segs = () => $$(".seg").forEach((s) => thumb(s, true));
const count = (el) => {
  if (calm) return;
  $$("[data-up]", el).forEach((e) => {
    const to = +e.dataset.up;
    const t0 = performance.now();
    const d = +(e.dataset.d ?? 0);
    const f = (t) => {
      const k = Math.min(1, (t - t0) / 800);
      const v = to * (1 - (1 - k) ** 4);
      e.textContent = "eur" in e.dataset ? eur(k === 1 ? to : v) : v.toFixed(d);
      if (k < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
};
const fitTags = () =>
  $$(".tags").forEach((r) => {
    const t = $$("span", r);
    const more = $("i", r);
    t.forEach((x) => (x.hidden = false));
    more.textContent = "";
    let n = 0;
    while (r.scrollWidth > r.clientWidth && n < t.length - 1) {
      n++;
      t[t.length - n].hidden = true;
      more.textContent = `+${n}`;
    }
  });
const paintTotals = () => {
  $$("[data-total]").forEach((e) => {
    const c = e.dataset.total;
    const all = source(c).length;
    const n = results(c).length;
    e.textContent = n === all ? all : `${n} of ${all}`;
  });
  $("[data-nc=collection]").textContent = pool("collection").length;
  $("[data-nc=wishlist]").textContent = pool("wishlist").length;
};
const paintAvatar = () => $$(".av").forEach((a) => (a.outerHTML = avatar()));
const applyTheme = () =>
  root.classList.toggle(
    "dark",
    state.theme === "dark" ||
      (state.theme === "system" &&
        matchMedia("(prefers-color-scheme: dark)").matches),
  );

const openSheet = (c) => {
  state.ctx = c;
  back = document.activeElement;
  $("#sheetb").innerHTML = filterForm(c);
  $("#sheet").classList.add("show");
  $("#scrim").classList.add("show");
  refresh(c);
  segs();
  $("#sheet .ib").focus({ preventScroll: true });
};
const openModal = (kind) => {
  back = document.activeElement;
  const pic = kind === "avatar";
  $("#modalh").textContent = pic ? "Profile picture" : "Possible games";
  $("#modalb").innerHTML = pic
    ? `<div class="btns" style="margin-bottom:18px"><label class="b p">${ic("upload")}Upload a photo<input type="file" accept="image/png,image/jpeg,image/webp" id="file" hidden></label>${state.avatar ? `<button class="b t" data-av="">Use my initials</button>` : ""}</div><h3 style="margin-bottom:10px">Or use a game from your shelf</h3><div class="covers">${base()
        .map(
          (g) => `<button data-av="${g.id}">${img(g)}${esc(g.name)}</button>`,
        )
        .join("")}</div>`
    : `<div class="covers">${results("play")
        .map(
          (g) =>
            `<button data-choose="${g.id}">${img(g)}${esc(g.name)}</button>`,
        )
        .join("")}</div>`;
  $("#modal").classList.add("show");
  $("#mscrim").classList.add("show");
  $("#modal .ib").focus({ preventScroll: true });
};
const closeAll = () => {
  $$(".show:not(.toast):not(.tip)").forEach((e) => e.classList.remove("show"));
  back?.focus?.({ preventScroll: true });
  back = null;
};
const closePops = (keep) =>
  $$(".open").forEach((o) => {
    if (!o.contains(keep) && $(":scope>.pop", o)) {
      o.classList.remove("open");
      $("[data-open]", o)?.setAttribute("aria-expanded", false);
    }
  });
let toastTimer = 0;
const toast = (text, undo) => {
  const t = $("#toast");
  t.innerHTML = `<span>${esc(text)}</span>${undo ? "<button>Undo</button>" : ""}`;
  if (undo)
    $("button", t).onclick = () => {
      undo();
      t.classList.remove("show");
    };
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), undo ? 6000 : 2600);
};
const tip = $("#tip");
const hideTip = () => tip.classList.remove("show");
const showTip = (e) => {
  tip.textContent = e.dataset.tip;
  const r = e.getBoundingClientRect();
  const w = tip.offsetWidth;
  const h = tip.offsetHeight;
  tip.style.left = `${Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
  tip.style.top = `${r.top - h - 8 < 4 ? r.bottom + 8 : r.top - h - 8}px`;
  tip.classList.add("show");
};
const repaintShelf = () => {
  $("#rows").innerHTML = shelfRows();
  $("#det").innerHTML = detail();
};
const leave = (g, text, back2) => {
  const el = $(`.card[data-id="${g.id}"]`);
  el?.classList.add("gone");
  setTimeout(
    () => {
      paintTotals();
      if (state.page === "home") {
        pickFirst();
        repaintShelf();
      } else if (["collection", "wishlist"].includes(state.page))
        refresh(state.page);
    },
    el ? 190 : 0,
  );
  toast(text, () => {
    back2();
    paintTotals();
    if (state.page === "home") {
      state.picked = g.id;
      repaintShelf();
    } else if (["collection", "wishlist"].includes(state.page))
      refresh(state.page);
  });
};

document.addEventListener("click", (e) => {
  const hit = (s) => e.target.closest(s);
  let b;
  if (!hit("[data-multi]") || hit("[data-open]")) closePops(e.target);
  if ((b = hit("[data-open]"))) {
    const p = b.parentElement;
    const on = p.classList.toggle("open");
    b.setAttribute("aria-expanded", on);
    hideTip();
    return;
  }
  if ((b = hit("[data-go]"))) {
    e.preventDefault();
    location.hash = b.dataset.go;
    return;
  }
  if ((b = hit("[data-sheet]"))) return openSheet(b.dataset.sheet);
  if ((b = hit("[data-modal]"))) return openModal(b.dataset.modal);
  if (hit("[data-close]")) return closeAll();
  if ((b = hit("[data-seg] button"))) {
    const s = b.closest(".seg");
    const k = s.dataset.seg;
    const v = b.dataset.v;
    setSeg(s, v);
    if (["played", "fav", "type"].includes(k)) {
      const c = b.closest(".flt").dataset.ctx;
      state.f[c][k] = v;
      return refresh(c);
    }
    if (k === "shelf") {
      state.shelf = v;
      pickFirst();
      return repaintShelf();
    }
    if (k === "view") {
      state.view = v;
      history.replaceState(null, "", `#stats/${v}`);
      return (paintStats(), segs());
    }
    if (k === "kind") {
      state.kind = v;
      $("#bub").innerHTML = bubbles();
      return;
    }
    if (k === "lang") {
      state.lang = v;
      return toast(v === "it" ? "Lingua: italiano" : "Language: English");
    }
  }
  if ((b = hit(".opt"))) {
    const d = b.closest(".dd");
    $$(".opt", d).forEach((o) => o.setAttribute("aria-selected", o === b));
    $(".f span", d).textContent = $("span", b).textContent;
    d.classList.remove("open");
    if (d.dataset.dd === "sort") {
      const c = b.closest(".flt").dataset.ctx;
      state.f[c].sort = b.dataset.v;
      refresh(c);
    } else state.currency = b.dataset.v;
    return;
  }
  if ((b = hit(".flt"))) {
    const c = b.dataset.ctx;
    const f = state.f[c];
    let x;
    if ((x = hit(".pl button"))) {
      const n = +x.dataset.n;
      const p = f.players;
      f.players =
        !p || p[0] !== p[1]
          ? [n, n]
          : p[0] === n
            ? null
            : [Math.min(p[0], n), Math.max(p[0], n)];
      return refresh(c);
    }
    if ((x = hit(".cx button"))) {
      f.weight = f.weight === +x.dataset.w ? null : +x.dataset.w;
      return refresh(c);
    }
    if ((x = hit(".pk button"))) {
      const k = x.closest("[data-multi]").dataset.multi;
      f[k] = f[k].includes(x.dataset.v)
        ? f[k].filter((y) => y !== x.dataset.v)
        : [...f[k], x.dataset.v];
      return refresh(c);
    }
    return;
  }
  if ((b = hit("[data-off]"))) {
    const c = b.closest("[data-chips]").dataset.chips;
    const f = state.f[c];
    const k = b.dataset.off;
    if (k === "all") state.f[c] = { ...fresh(), q: f.q, sort: f.sort };
    else if (k === "cats" || k === "mechs")
      f[k] = f[k].filter((x) => x !== b.dataset.v);
    else f[k] = fresh()[k];
    return refresh(c);
  }
  if ((b = hit("[data-reset]"))) {
    const c = b.dataset.reset || state.ctx;
    state.f[c] = fresh();
    $$(`[data-q=${c}]`).forEach((q) => (q.value = ""));
    return refresh(c);
  }
  if ((b = hit("[data-fav],[data-played]"))) {
    const k = b.dataset.fav ? "fav" : "played";
    const id = +(b.dataset.fav || b.dataset.played);
    const g = games.find((x) => x.id === id);
    g[k] = !g[k];
    $$(`[data-${k}="${id}"]`).forEach((x) =>
      x.setAttribute("aria-pressed", g[k]),
    );
    return;
  }
  if ((b = hit("[data-rm]"))) {
    const g = games.find((x) => x.id === +b.dataset.rm);
    g.gone = true;
    return leave(g, `${g.name} removed`, () => (g.gone = false));
  }
  if ((b = hit("[data-buy]"))) {
    const g = games.find((x) => x.id === +b.dataset.buy);
    g.wish = false;
    return leave(g, `${g.name} is in your collection`, () => (g.wish = true));
  }
  if ((b = hit("[data-box]"))) {
    state.picked = +b.dataset.box;
    $$(".box").forEach((x) => x.setAttribute("aria-pressed", x === b));
    $("#det").innerHTML = detail();
    return;
  }
  if ((b = hit("[data-table]"))) {
    state.table = +b.dataset.table;
    return paintTable();
  }
  if (hit("#spin")) return spin();
  if ((b = hit("[data-choose]"))) {
    closeAll();
    return reveal(games.find((g) => g.id === +b.dataset.choose));
  }
  if ((b = hit("[data-av]"))) {
    state.avatar = b.dataset.av
      ? games.find((g) => g.id === +b.dataset.av).img
      : null;
    paintAvatar();
    closeAll();
    return toast("Profile picture updated");
  }
  if ((b = hit("[data-theme]"))) {
    state.theme = b.dataset.theme;
    $$("[data-theme]").forEach((x) => x.setAttribute("aria-checked", x === b));
    return applyTheme();
  }
  if ((b = hit("[data-tab]"))) {
    state.tab = b.dataset.tab;
    history.replaceState(null, "", `#settings/${state.tab}`);
    $$("[data-tab]").forEach((x) => x.setAttribute("aria-selected", x === b));
    const p = $("#pane");
    p.outerHTML = `<div id="pane" class="pane view">${panes[state.tab]()}</div>`;
    return segs();
  }
  if ((b = hit("[data-share]"))) {
    const i = +b.dataset.share;
    state.share[i] = !state.share[i];
    b.setAttribute("aria-checked", state.share[i]);
    $("#lnk").classList.toggle("open", state.share[0] || state.share[1]);
    return;
  }
  if ((b = hit("[data-done]"))) return toast(b.dataset.done);
  if ((b = hit("[data-soon]")))
    return toast(`${b.dataset.soon} is not part of this mockup`);
  if (hit("[data-menu]")) {
    root.classList.toggle("no");
    pill();
  }
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.matches("[data-q]")) {
    state.f[t.dataset.q].q = t.value;
    refresh(t.dataset.q);
  }
  if (t.matches("[data-end]")) {
    const c = t.closest(".flt").dataset.ctx;
    const f = state.f[c];
    const i = +t.dataset.end;
    f.time = i
      ? [f.time[0], Math.max(+t.value, f.time[0] + 1)]
      : [Math.min(+t.value, f.time[1] - 1), f.time[1]];
    refresh(c);
  }
  if (t.matches("[data-find]"))
    $$(".pk button", t.closest("[data-multi]")).forEach(
      (b) =>
        (b.hidden = !b.dataset.v.toLowerCase().includes(t.value.toLowerCase())),
    );
  if (t.id === "file" && t.files[0]) {
    state.avatar = URL.createObjectURL(t.files[0]);
    paintAvatar();
    closeAll();
    toast("Profile picture updated");
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if ($(".open>.pop")) closePops(null);
    else if ($(".sheet.show,.modal.show")) closeAll();
    else root.classList.remove("no");
  }
  if (e.key === "/" && !e.target.closest("input") && $("[data-q]")) {
    e.preventDefault();
    $("[data-q]").focus();
  }
  if (e.key === "Tab") {
    const box = $(".modal.show,.sheet.show");
    if (!box) return;
    const l = $$("button,input,a", box).filter(
      (x) => x.offsetParent && !x.disabled,
    );
    const edge = e.shiftKey ? l[0] : l.at(-1);
    if (
      document.activeElement === edge ||
      !box.contains(document.activeElement)
    ) {
      e.preventDefault();
      (e.shiftKey ? l.at(-1) : l[0]).focus();
    }
  }
});
document.addEventListener("pointerover", (e) => {
  if (e.pointerType === "touch") return;
  const t = e.target.closest?.("[data-tip]");
  if (t) showTip(t);
  else hideTip();
});
document.addEventListener("focusin", (e) => {
  if (e.target.matches("[data-tip]:focus-visible")) showTip(e.target);
});
document.addEventListener("focusout", hideTip);
addEventListener("scroll", hideTip, { passive: true });
const route = () => {
  const [p, s] = location.hash.slice(1).split("/");
  if (p === "stats" && views[s]) state.view = s;
  if (p === "settings" && panes[s]) state.tab = s;
  go(pages[p] ? p : "home");
};
addEventListener("hashchange", route);
let wide = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === wide) return;
  wide = innerWidth;
  pill();
  segs();
  fitTags();
  if (state.page === "stats") paintStats();
  if (state.page === "home") $("#rows").innerHTML = shelfRows();
});
$(".nav").innerHTML =
  `<i class="pill"></i>${names.map(([p, t, i]) => `<a href="#${p}" data-go="${p}" aria-label="${t}">${ic(i)}<span>${t}</span>${["collection", "wishlist"].includes(p) ? `<b class="n" data-nc="${p}"></b>` : ""}</a>`).join("")}`;
paintAvatar();
paintTotals();
route();
document.fonts.ready.then(() => {
  fitTags();
  segs();
});
