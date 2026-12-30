// Option D Wide Poster Stack for the Menu drawer (Layout 2, Dec. 20, 2026).
// SVG motifs, duotone palettes, and crop positions come from the approved mockup sources.
"use strict";

const INK = "#0d0d12";
const RED = "#d9072d";
const LIME = "#b6ff3c";
const CREAM = "#fbf9f3";
const GOLD = "#ffc61a";
const NAVY = "#242a36";
const GREEN = "#1d3b2a";

const PATH_KEYS = {
  "": "front",
  "news/": "news",
  "around-the-world/": "world",
  "state-laws/": "state-laws",
  "deals/": "deals",
  "munchies/": "munchies",
  "local-vibe/": "local-vibe",
  "culture/": "lifestyle",
  "pop-culture/": "pop-culture",
  "grow/": "grow",
  "reviews/": "reviews",
  "gear/": "gear",
  "strains/": "strains",
  "recipes/": "recipes",
  "photos/": "photos",
  "about/": "about",
  "archive/": "archive",
  "shop/": "shop",
};

const SCHEMES = {
  front: { bg: LIME, fg: INK, motif: INK, op: 0.22 },
  news: { bg: RED, fg: CREAM, motif: INK, op: 0.36 },
  world: { bg: NAVY, fg: CREAM, motif: CREAM, op: 0.3 },
  "state-laws": { bg: CREAM, fg: INK, motif: RED, op: 0.42 },
  deals: { bg: GOLD, fg: INK, motif: INK, op: 0.26 },
  munchies: { bg: INK, fg: CREAM, motif: GOLD, op: 0.36 },
  "local-vibe": { bg: GREEN, fg: CREAM, motif: LIME, op: 0.36 },
  lifestyle: { bg: RED, fg: CREAM, motif: CREAM, op: 0.42 },
  "pop-culture": { bg: NAVY, fg: CREAM, motif: LIME, op: 0.32 },
  grow: { bg: LIME, fg: INK, motif: INK, op: 0.22 },
  reviews: { bg: CREAM, fg: INK, motif: RED, op: 0.42 },
  gear: { bg: INK, fg: CREAM, motif: LIME, op: 0.4 },
  strains: { bg: NAVY, fg: CREAM, motif: LIME, op: 0.34 },
  recipes: { bg: GOLD, fg: INK, motif: INK, op: 0.26 },
  photos: { bg: RED, fg: CREAM, motif: INK, op: 0.36 },
  about: { bg: INK, fg: CREAM, motif: CREAM, op: 0.3 },
  archive: { bg: CREAM, fg: INK, motif: NAVY, op: 0.34 },
  shop: { bg: LIME, fg: INK, motif: INK, op: 0.22 },
  fallback: { bg: NAVY, fg: CREAM, motif: LIME, op: 0.32 },
};

const WIDE_SCALE = { lifestyle: 1.5, world: 1.55 };
const WIDE_CENTER = {};

function g(parts) {
  return "<g>" + parts.join("") + "</g>";
}

function leafletPath(L, W, teeth = 6, depth = 0.24) {
  function prof(t) {
    return W * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t, 0.72))), 0.75);
  }
  const side = [];
  const tStart = 0.1;
  const tEnd = 0.93;
  for (let i = 0; i < teeth; i++) {
    const ta = tStart + ((tEnd - tStart) * i) / teeth;
    const tb = tStart + ((tEnd - tStart) * (i + 0.62)) / teeth;
    side.push([prof(ta) * (1 - depth), -L * ta]);
    side.push([prof(tb) * (1 + depth * 0.9), -L * tb]);
  }
  const right = [[W * 0.12, 0], ...side, [prof(0.97) * 0.5, -L * 0.975], [0, -L]];
  const pts = right.concat(right.slice(0, -1).reverse().map(([x, y]) => [-x, y]));
  return "M" + pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" L") + " Z";
}

function hempLeaf(cx, cy, scale = 1.0, fill = LIME, vein = null, stem = true) {
  const angles = [0, -27, 27, -55, 55, -86, 86];
  const lens = [1.0, 0.9, 0.9, 0.72, 0.72, 0.48, 0.48];
  const widths = [5.0, 4.6, 4.6, 4.2, 4.2, 3.6, 3.6];
  const oy = 12;
  const parts = [];
  for (let i = 0; i < angles.length; i++) {
    const d = leafletPath(50 * lens[i], widths[i], lens[i] > 0.6 ? 6 : 4);
    parts.push(`<path d="${d}" transform="translate(0,${oy}) rotate(${angles[i]})" fill="${fill}"/>`);
  }
  if (vein) {
    for (let i = 0; i < angles.length; i++) {
      parts.push(`<line x1="0" y1="${oy}" x2="0" y2="${(oy - 50 * lens[i] * 0.86).toFixed(2)}" transform="rotate(${angles[i]} 0 ${oy})" stroke="${vein}" stroke-width="0.9" opacity=".8"/>`);
    }
  }
  if (stem) parts.push(`<path d="M-1.5,${oy - 1} L1.5,${oy - 1} L2.1,${oy + 15} L-2.1,${oy + 15} Z" fill="${fill}"/>`);
  return `<g transform="translate(${cx},${cy}) scale(${scale})">` + parts.join("") + "</g>";
}

function statehouse(main, shade, line) {
  const s = [];
  s.push(`<rect x="6" y="31" width="52" height="25" fill="${main}"/>`);
  s.push(`<path d="M3,31 L32,17 L61,31 Z" fill="${main}"/>`);
  s.push(`<path d="M9,29.6 L32,19.4 L55,29.6" fill="none" stroke="${line}" stroke-width="0.9" opacity=".6"/>`);
  s.push(`<circle cx="32" cy="26" r="2" fill="${line}" opacity=".7"/>`);
  for (const x of [12, 20, 28, 36, 44, 52]) {
    s.push(`<rect x="${x - 1.8}" y="34" width="3.6" height="19" fill="${line}"/>`);
    s.push(`<rect x="${x - 2.6}" y="33" width="5.2" height="1.6" fill="${line}"/>`);
  }
  s.push(`<rect x="28" y="11.5" width="8" height="6" fill="${shade}"/>`);
  s.push(`<path d="M27,11.8 C27,7.5 29.2,6 32,6 C34.8,6 37,7.5 37,11.8 Z" fill="${shade}"/>`);
  s.push(`<path d="M32,6 L32,2.5" stroke="${shade}" stroke-width="1.2"/>`);
  s.push(`<rect x="3" y="56" width="58" height="2.4" fill="${main}"/>`);
  s.push(`<rect x="0" y="58.4" width="64" height="2.4" fill="${shade}"/>`);
  return g(s);
}

function popculture(main, shade, line, accent) {
  const s = [];
  s.push(`<circle cx="26" cy="36" r="23" fill="${shade}"/>`);
  for (const rr of [19, 15.5, 12]) {
    s.push(`<circle cx="26" cy="36" r="${rr}" fill="none" stroke="${line}" stroke-width="0.7" opacity=".45"/>`);
  }
  s.push(`<circle cx="26" cy="36" r="7.5" fill="${accent}"/>`);
  s.push(`<circle cx="26" cy="36" r="1.6" fill="${shade}"/>`);
  s.push(`<g transform="rotate(18 46 30)"><rect x="38" y="4" width="16" height="54" rx="1" fill="${main}"/>`);
  for (let y = 6; y < 56; y += 6) {
    s.push(`<rect x="39.6" y="${y}" width="2.6" height="3.4" rx="0.5" fill="${shade}"/>`);
    s.push(`<rect x="49.8" y="${y}" width="2.6" height="3.4" rx="0.5" fill="${shade}"/>`);
  }
  for (const y of [8, 22, 36]) {
    s.push(`<rect x="43.4" y="${y}" width="5.2" height="11" fill="${shade}" opacity=".85"/>`);
  }
  s.push("</g>");
  return g(s);
}

function homegrow(main, shade, line, leaf, pot) {
  const s = [];
  s.push(`<path d="M32,1 L32,5" stroke="${line}" stroke-width="1"/>`);
  s.push(`<rect x="14" y="5" width="36" height="5" rx="1.5" fill="${shade}"/>`);
  for (const x of [20, 26, 32, 38, 44]) s.push(`<circle cx="${x}" cy="7.5" r="1.2" fill="${main}"/>`);
  s.push(`<path d="M16,10 L8,30 L56,30 L48,10 Z" fill="${main}" opacity=".13"/>`);
  s.push(`<path d="M32,47 L32,28" stroke="${leaf}" stroke-width="2.2" stroke-linecap="round"/>`);
  s.push(`<path d="M32,36 C26,36 20,32 19,25 C26,25 31,29 32,36 Z" fill="${leaf}"/>`);
  s.push(`<path d="M32,33 C38,33 44,29 45,22 C38,22 33,26 32,33 Z" fill="${leaf}"/>`);
  s.push(`<path d="M32,28 C29,24 29,18 32,14 C35,18 35,24 32,28 Z" fill="${leaf}"/>`);
  s.push(`<path d="M19,44 L45,44 L45,47.5 L19,47.5 Z" fill="${pot}"/>`);
  s.push(`<path d="M21,47.5 L43,47.5 L40.5,60 L23.5,60 Z" fill="${pot}"/>`);
  s.push(`<path d="M21,47.5 L43,47.5 L42.4,51 L21.6,51 Z" fill="${shade}" opacity=".35"/>`);
  return g(s);
}

function front(main, shade) {
  // Dec. 25, 2026 (Sean): house icon for the Home menu tile, same flat geometric style as the other motifs.
  // Drawn inside the tile's visible crop (about y 14-50 of the motif) so the roof and chimney are not cut off.
  const s = [];
  s.push(`<rect x="42.5" y="16" width="6.5" height="12" fill="${main}"/>`);
  s.push(`<path d="M32,13.5 L58,32 L53.2,32 L32,17.6 L10.8,32 L6,32 Z" fill="${main}"/>`);
  s.push(`<path d="M13,30.5 L51,30.5 L51,50.5 L13,50.5 Z" fill="${main}"/>`);
  s.push(`<rect x="17.5" y="34.5" width="8" height="7.5" rx="0.8" fill="${shade}" opacity=".85"/>`);
  s.push(`<rect x="38.5" y="34.5" width="8" height="7.5" rx="0.8" fill="${shade}" opacity=".85"/>`);
  s.push(`<path d="M28.2,50.5 L28.2,43.2 C28.2,41 29.9,39.6 32,39.6 C34.1,39.6 35.8,41 35.8,43.2 L35.8,50.5 Z" fill="${shade}" opacity=".9"/>`);
  return g(s);
}

function news(main, shade) {
  const s = [];
  s.push(`<path d="M6,8 L58,8 L58,57 L6,57 Z" fill="${main}"/>`);
  s.push(`<path d="M6,57 L58,57 L55,60 L3,60 Z" fill="${shade}" opacity=".6"/>`);
  s.push(`<rect x="10" y="12" width="30" height="5" fill="${shade}"/>`);
  s.push(`<rect x="44" y="12.5" width="10" height="4" fill="${shade}" opacity=".7"/>`);
  s.push(`<rect x="10" y="19" width="44" height="1.1" fill="${shade}"/>`);
  s.push(`<rect x="10" y="22.5" width="27" height="16" fill="${shade}" opacity=".8"/>`);
  s.push(`<path d="M12,36 L19,28 L24,33 L28,29.5 L35,36 Z" fill="${main}" opacity=".9"/>`);
  for (const y of [23, 27.5, 32, 36.5]) s.push(`<rect x="40" y="${y}" width="14" height="2" fill="${shade}" opacity=".85"/>`);
  for (const y of [42, 46, 50]) {
    s.push(`<rect x="10" y="${y}" width="20" height="1.8" fill="${shade}" opacity=".85"/>`);
    s.push(`<rect x="34" y="${y}" width="20" height="1.8" fill="${shade}" opacity=".85"/>`);
  }
  return g(s);
}

function world(main) {
  const s = [];
  s.push(`<circle cx="32" cy="32" r="26" fill="none" stroke="${main}" stroke-width="3"/>`);
  s.push(`<ellipse cx="32" cy="32" rx="12" ry="26" fill="none" stroke="${main}" stroke-width="2.2"/>`);
  s.push(`<line x1="32" y1="6" x2="32" y2="58" stroke="${main}" stroke-width="2.2"/>`);
  s.push(`<line x1="6" y1="32" x2="58" y2="32" stroke="${main}" stroke-width="2.2"/>`);
  s.push(`<path d="M10.5,19 Q32,27 53.5,19" fill="none" stroke="${main}" stroke-width="2"/>`);
  s.push(`<path d="M10.5,45 Q32,37 53.5,45" fill="none" stroke="${main}" stroke-width="2"/>`);
  return g(s);
}

function deals(main, shade, line) {
  const s = [];
  s.push(`<g transform="rotate(-38 32 32)">`);
  s.push(`<path d="M32,3 L52,23 L52,60 L12,60 L12,23 Z" fill="${main}"/>`);
  s.push(`<circle cx="32" cy="17" r="4" fill="${line}"/>`);
  s.push(`<circle cx="32" cy="17" r="4" fill="none" stroke="${shade}" stroke-width="1.4" opacity=".7"/>`);
  s.push(`<circle cx="25" cy="33" r="4.2" fill="${shade}"/>`);
  s.push(`<circle cx="39" cy="47" r="4.2" fill="${shade}"/>`);
  s.push(`<line x1="40" y1="30" x2="24" y2="50" stroke="${shade}" stroke-width="3.2" stroke-linecap="round"/>`);
  s.push("</g>");
  return g(s);
}

function munchies(main, line) {
  const s = [];
  for (const [cx, cy, r] of [[20, 29, 6], [30, 24.5, 6.8], [40.5, 28.5, 6.2], [25, 33, 5], [36, 33.5, 5], [14.5, 34, 4.2], [47, 34, 4.2]]) {
    s.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${main}"/>`);
    s.push(`<circle cx="${cx - 1.5}" cy="${cy - 1.5}" r="${(r * 0.28).toFixed(1)}" fill="${line}" opacity=".35"/>`);
  }
  s.push(`<rect x="4" y="34" width="56" height="4.2" rx="2.1" fill="${main}"/>`);
  s.push(`<path d="M6.5,38.2 L57.5,38.2 C57.5,51 47,59 32,59 C17,59 6.5,51 6.5,38.2 Z" fill="${main}"/>`);
  s.push(`<path d="M13,42 C15.5,49 21,53.5 28,55" fill="none" stroke="${line}" stroke-width="1.6" opacity=".4" stroke-linecap="round"/>`);
  s.push(`<rect x="24" y="59" width="16" height="3" rx="1.2" fill="${main}"/>`);
  s.push(`<path d="M27,17 C24,13.5 30,10.5 27,6" fill="none" stroke="${main}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`);
  s.push(`<path d="M37,17 C34,13.5 40,10.5 37,6" fill="none" stroke="${main}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`);
  return g(s);
}

function local(main, line) {
  const s = [];
  s.push(`<circle cx="50" cy="14" r="6" fill="${main}" opacity=".8"/>`);
  s.push(`<path d="M2,52 L18,36 L28,45 L42,32 L62,52 Z" fill="${main}" opacity=".55"/>`);
  s.push(`<path d="M2,58 L14,48 L30,56 L46,46 L62,58 L62,61 L2,61 Z" fill="${main}"/>`);
  s.push(`<path d="M27,4 C18,4 12,10.5 12,18.5 C12,29 27,44 27,44 C27,44 42,29 42,18.5 C42,10.5 36,4 27,4 Z" fill="${main}"/>`);
  s.push(`<circle cx="27" cy="18.5" r="5.6" fill="${line}"/>`);
  return g(s);
}

function lifestyle(main, line) {
  const s = [];
  s.push(`<path d="M5,19 L59,19 L59,22.6 L5,22.6 Z" fill="${main}"/>`);
  s.push(`<path d="M7,22 L30,22 C30,33 27,42 19.5,43.5 C12,42 7.5,34 7,22 Z" fill="${main}"/>`);
  s.push(`<path d="M57,22 L34,22 C34,33 37,42 44.5,43.5 C52,42 56.5,34 57,22 Z" fill="${main}"/>`);
  s.push(`<path d="M29.5,24 C31,22.8 33,22.8 34.5,24 L34.5,27 C33,26 31,26 29.5,27 Z" fill="${main}"/>`);
  s.push(`<path d="M11,26 L16,26 L13,34 L10.5,32 Z" fill="${line}" opacity=".45"/>`);
  s.push(`<path d="M40,26 L45,26 L44,33 L41.5,34 Z" fill="${line}" opacity=".45"/>`);
  s.push(`<path d="M5,20.5 L1,16 M59,20.5 L63,16" stroke="${main}" stroke-width="2.2" stroke-linecap="round"/>`);
  return g(s);
}

function reviews(main, shade) {
  const s = [];
  function star(cx, cy, R, fill) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? R : R * 0.45;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return `<path d="M` + pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" L") + ` Z" fill="${fill}"/>`;
  }
  for (const cx of [11, 21.5, 32, 42.5, 53]) s.push(star(cx, 14, 5.2, main));
  s.push(`<rect x="6" y="25" width="52" height="35" rx="2" fill="${main}"/>`);
  s.push(`<rect x="11" y="31" width="26" height="4" fill="${shade}"/>`);
  for (const [y, w] of [[39, 42], [44, 38], [49, 42], [54, 24]]) {
    s.push(`<rect x="11" y="${y}" width="${w}" height="2" fill="${shade}" opacity=".85"/>`);
  }
  return g(s);
}

function strains(main, shade, line) {
  const s = [];
  s.push(`<rect x="17" y="3" width="30" height="8" rx="1.6" fill="${main}"/>`);
  for (let x = 20; x < 46; x += 4) {
    s.push(`<line x1="${x}" y1="4.5" x2="${x}" y2="9.5" stroke="${line}" stroke-width="0.8" opacity=".45"/>`);
  }
  s.push(`<path d="M19,11 L45,11 L45,15 C50,17 52,21 52,26 L52,55 C52,58.5 49.5,60.5 46,60.5 L18,60.5 C14.5,60.5 12,58.5 12,55 L12,26 C12,21 14,17 19,15 Z" fill="${main}"/>`);
  for (const [cx, cy, r] of [[20, 22, 4.5], [27, 19.5, 5], [35, 20, 5], [43, 22.5, 4.2], [24, 25, 4], [39, 25.5, 4]]) {
    s.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${shade}" opacity=".85"/>`);
  }
  s.push(`<rect x="16" y="30" width="32" height="24" rx="1.5" fill="${line}"/>`);
  s.push(hempLeaf(32, 41, 0.36, shade, null, true));
  s.push(`<path d="M17,15 L17,52" stroke="${line}" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>`);
  return g(s);
}

function recipes(main, shade, line) {
  const s = [];
  s.push(`<path d="M25,17 C22,13 28,10 25,5" fill="none" stroke="${main}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`);
  s.push(`<path d="M35,17 C32,13 38,10 35,5" fill="none" stroke="${main}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`);
  s.push(`<g transform="rotate(32 46 22)"><rect x="44" y="8" width="3.4" height="26" rx="1.6" fill="${main}"/><ellipse cx="45.7" cy="6" rx="4.6" ry="6" fill="${shade}"/></g>`);
  s.push(`<rect x="8" y="22" width="44" height="5" rx="1.5" fill="${main}"/>`);
  s.push(`<path d="M10,27 L50,27 L48,52 C47.6,56 45,58 41,58 L19,58 C15,58 12.4,56 12,52 Z" fill="${main}"/>`);
  s.push(`<rect x="50" y="30" width="13" height="4" rx="2" fill="${main}"/>`);
  s.push(`<path d="M17,33 L18.5,50" stroke="${line}" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>`);
  return g(s);
}

function photos(main, shade, line) {
  const s = [];
  s.push(`<path d="M22,12 L42,12 L45,18 L19,18 Z" fill="${main}"/>`);
  s.push(`<rect x="4" y="18" width="56" height="38" rx="4" fill="${main}"/>`);
  s.push(`<circle cx="32" cy="37" r="13" fill="${shade}"/>`);
  s.push(`<circle cx="32" cy="37" r="9" fill="${main}"/>`);
  s.push(`<circle cx="32" cy="37" r="5" fill="${shade}"/>`);
  s.push(`<circle cx="29.5" cy="34.5" r="1.8" fill="${line}" opacity=".7"/>`);
  s.push(`<rect x="49" y="22" width="7" height="4" rx="1" fill="${shade}"/>`);
  s.push(`<circle cx="11" cy="24" r="2" fill="${shade}"/>`);
  return g(s);
}

function about(main, shade) {
  const s = [];
  s.push(`<path d="M4,12 C14,9 24,10 32,15 C40,10 50,9 60,12 L60,54 C50,51 40,52 32,57 C24,52 14,51 4,54 Z" fill="${main}"/>`);
  s.push(`<line x1="32" y1="15" x2="32" y2="57" stroke="${shade}" stroke-width="1.6"/>`);
  s.push(`<circle cx="18" cy="24" r="5" fill="${shade}"/>`);
  s.push(`<rect x="16.6" y="22" width="2.8" height="5.5" fill="${main}"/>`);
  s.push(`<circle cx="18" cy="20" r="1.5" fill="${main}"/>`);
  for (const [y, w] of [[33, 18], [38, 16], [43, 18]]) s.push(`<rect x="9" y="${y}" width="${w}" height="2" fill="${shade}" opacity=".85"/>`);
  for (const [y, w] of [[21, 18], [26, 16], [31, 18], [36, 15], [41, 18]]) s.push(`<rect x="37" y="${y}" width="${w}" height="2" fill="${shade}" opacity=".85"/>`);
  return g(s);
}

function shop(main, shade) {
  const s = [];
  s.push(`<path d="M21,23 C21,12 27,7.5 32,7.5 C37,7.5 43,12 43,23" fill="none" stroke="${main}" stroke-width="3.2" stroke-linecap="round"/>`);
  s.push(`<path d="M11,23 L53,23 L49.2,58.5 C48.8,61.2 46.4,62.6 43.6,62.6 L20.4,62.6 C17.6,62.6 15.2,61.2 14.8,58.5 Z" fill="${main}"/>`);
  s.push(`<path d="M11,23 L53,23 L51.6,29.4 L12.4,29.4 Z" fill="${shade}" opacity=".5"/>`);
  s.push(`<rect x="23.5" y="36" width="17" height="13" rx="1.6" fill="${shade}"/>`);
  s.push(`<circle cx="32" cy="39.4" r="1.5" fill="${main}"/>`);
  s.push(`<path d="M16.2,32 L17.4,56" stroke="${shade}" stroke-width="1.5" opacity=".4" stroke-linecap="round"/>`);
  return g(s);
}

function archive(main, shade) {
  const s = [];
  s.push(`<rect x="12" y="6" width="40" height="7" rx="1" fill="${shade}" opacity=".75"/>`);
  s.push(`<rect x="9" y="14" width="46" height="7" rx="1" fill="${shade}"/>`);
  s.push(`<path d="M4,24 L60,24 L60,31 L4,31 Z" fill="${main}"/>`);
  s.push(`<path d="M7,31 L57,31 L57,59 L7,59 Z" fill="${main}"/>`);
  s.push(`<rect x="22" y="38" width="20" height="8" rx="1.5" fill="${shade}"/>`);
  s.push(`<rect x="26" y="41" width="12" height="2" fill="${main}"/>`);
  return g(s);
}

function fallbackMotif(main, shade) {
  const s = [];
  s.push(`<rect x="10" y="8" width="44" height="48" rx="3" fill="${main}"/>`);
  s.push(`<rect x="16" y="14" width="22" height="6" fill="${shade}"/>`);
  s.push(`<rect x="16" y="26" width="32" height="2.4" fill="${shade}" opacity=".85"/>`);
  s.push(`<rect x="16" y="32" width="28" height="2.4" fill="${shade}" opacity=".85"/>`);
  s.push(`<rect x="16" y="38" width="30" height="2.4" fill="${shade}" opacity=".85"/>`);
  s.push(`<rect x="16" y="44" width="20" height="2.4" fill="${shade}" opacity=".85"/>`);
  return g(s);
}

function gear(main, shade) {
  return g([
    '<rect x="22" y="3" width="15" height="7" rx="2" fill="' + main + '"/>',
    '<path d="M25 10h9v19l17 24q4 8-5 8H14q-9 0-5-8l16-24z" fill="' + main + '"/>',
    '<path d="M27 23h5v19l-8 12h7l7-10v-21z" fill="' + shade + '"/>',
    '<path d="M33 37l18-17 5 5-18 17z" fill="' + main + '"/>',
    '<rect x="16" y="52" width="30" height="3" rx="1.5" fill="' + shade + '" opacity=".7"/>',
  ]);
}

function motif(key, scheme) {
  const mo = scheme.motif;
  const bg = scheme.bg;
  const sh = bg;
  if (key === "front") return front(mo, sh);
  if (key === "news") return news(mo, sh);
  if (key === "world") return world(mo);
  if (key === "state-laws") return statehouse(mo, sh, bg);
  if (key === "deals") return deals(mo, sh, bg);
  if (key === "munchies") return munchies(mo, bg);
  if (key === "local-vibe") return local(mo, bg);
  if (key === "lifestyle") return lifestyle(mo, bg);
  if (key === "pop-culture") return popculture(mo, mo, bg, bg);
  if (key === "grow") return homegrow(mo, sh, bg, mo, mo);
  if (key === "reviews") return reviews(mo, sh);
  if (key === "gear") return gear(mo, sh);
  if (key === "strains") return strains(mo, sh, bg);
  if (key === "recipes") return recipes(mo, sh, bg);
  if (key === "photos") return photos(mo, sh, bg);
  if (key === "about") return about(mo, sh);
  if (key === "archive") return archive(mo, sh);
  if (key === "shop") return shop(mo, sh);
  return fallbackMotif(mo, sh);
}

function keyForPath(sectionPath) {
  if (Object.prototype.hasOwnProperty.call(PATH_KEYS, sectionPath)) return PATH_KEYS[sectionPath];
  return "fallback";
}

function schemeFor(key) {
  return SCHEMES[key] || SCHEMES.fallback;
}

let clipSeq = 0;

function posterArt(key, clipId) {
  const scheme = schemeFor(key);
  const W = 358;
  const H = 64;
  const sc = WIDE_SCALE[key] || 1.7;
  const [cx, cy] = WIDE_CENTER[key] || [300, 32];
  const pos = `translate(${(cx - 32 * sc).toFixed(1)},${(cy - 32 * sc).toFixed(1)}) scale(${sc})`;
  return `<svg class="mt-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false"><defs><clipPath id="${clipId}"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${clipId})" opacity="${scheme.op}" transform="${pos}">${motif(key, scheme)}</g></svg>`;
}

function moreIcon(key) {
  const scheme = { motif: "#f3f0e6", bg: "#14161c" };
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${motif(key, scheme)}</svg>`;
}

function renderPosterLink({ href, label, sectionPath, current, extraClass = "", extraHtml = "", extraAttr = "" }) {
  const key = extraClass.includes("nav-pin") ? "fallback" : keyForPath(sectionPath);
  const scheme = schemeFor(key);
  clipSeq += 1;
  const clipId = `mp-${key}-${clipSeq}`;
  const currentAttr = current ? ' aria-current="page"' : "";
  const cls = ["menu-poster", `k-${key}`, extraClass].filter(Boolean).join(" ");
  return `<a class="${cls}" href="${href}"${currentAttr}${extraAttr} style="--mp-bg:${scheme.bg};--mp-fg:${scheme.fg}">${posterArt(key, clipId)}${extraHtml}<span class="mt-lb">${label}</span><span class="mt-bar" aria-hidden="true"></span></a>`;
}

function renderMoreLink({ href, label, sectionPath, current, extraAttr = "" }) {
  const key = keyForPath(sectionPath);
  const currentAttr = current ? ' aria-current="page"' : "";
  return `<a class="menu-more" href="${href}"${currentAttr}${extraAttr}>${moreIcon(key)}${label}</a>`;
}

function resetClipSeq() {
  clipSeq = 0;
}

module.exports = {
  PATH_KEYS,
  SCHEMES,
  keyForPath,
  schemeFor,
  renderPosterLink,
  renderMoreLink,
  resetClipSeq,
};
