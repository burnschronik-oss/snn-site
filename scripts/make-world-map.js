#!/usr/bin/env node
// Builds scripts/data/world-geo.json for the Cannabis Around the World page.
// Source: Natural Earth 1:50m Admin 0 countries and Admin 1 states/provinces (public domain,
// https://www.naturalearthdata.com/about/terms-of-use/), from github.com/nvkelso/natural-earth-vector.
// Usage: node scripts/make-world-map.js <ne_50m_admin_0_countries.geojson> <ne_50m_admin_1_states_provinces.geojson>
// Australia drops far-flung islands (Macquarie, Lord Howe) and Jervis Bay Territory so the mainland states stay readable.
// Projection: Equal Earth. Shapes are simplified (Douglas-Peucker) so the page stays light on phones.
"use strict";
const fs = require("fs");
const path = require("path");
const [admin0File, admin1File] = process.argv.slice(2);
if (!admin0File || !admin1File) { console.error("usage: make-world-map.js admin0.geojson admin1.geojson"); process.exit(1); }
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
function equalEarth(lon, lat, lon0) {
  let l = (lon - lon0); if (l > 180) l -= 360; if (l < -180) l += 360;
  const lam = l * Math.PI / 180, phi = lat * Math.PI / 180;
  const t = Math.asin(M * Math.sin(phi)), t2 = t * t, t6 = t2 * t2 * t2;
  const x = lam * Math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
  const y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
  return [x, -y];
}
function dp(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let max = 0, idx = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b]; const dx = bx - ax, dy = by - ay; const len = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len; if (d > max) { max = d; idx = i; } }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
// Rings are closed (first point = last point), so simplify each half separately.
function dpRing(pts, tol) {
  const open = pts.slice(0, -1);
  if (open.length < 4) return open;
  const mid = Math.floor(open.length / 2);
  return dp(open.slice(0, mid + 1), tol).slice(0, -1).concat(dp(open.slice(mid).concat([open[0]]), tol).slice(0, -1));
}
function area(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; s += x1 * y2 - x2 * y1; } return Math.abs(s / 2); }
function polys(geom) { return geom.type === "Polygon" ? [geom.coordinates] : geom.type === "MultiPolygon" ? geom.coordinates : []; }
// Country insets use a plain equirectangular projection with a standard parallel, which keeps regional shapes honest.
function localProj(lat0) { const k = Math.cos(lat0 * Math.PI / 180); return (lon, lat, lon0) => [((lon - lon0) * Math.PI / 180) * k, -lat * Math.PI / 180]; }
function build(features, { lon0, width, tol, minArea, idOf, nameOf, labelOf, keepRing, proj = equalEarth }) {
  const equalEarth = proj;
  const raw = features.map((f) => ({ id: idOf(f), name: nameOf(f), label: labelOf ? labelOf(f) : null, rings: polys(f.geometry).flatMap((poly) => poly.filter((ring) => !keepRing || keepRing(ring)).map((ring) => ring.map(([lo, la]) => equalEarth(lo, la, lon0)))) })).filter((f) => f.rings.length);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of raw) for (const r of f.rings) for (const [x, y] of r) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const s = width / (maxX - minX), pad = 4;
  const P = ([x, y]) => [(x - minX) * s + pad, (y - minY) * s + pad];
  const height = Math.round((maxY - minY) * s + pad * 2);
  const out = [];
  for (const f of raw) {
    let rings = f.rings.map((r) => dpRing(r.map(P), tol)).filter((r) => r.length >= 3);
    if (!rings.length) continue;
    const biggest = rings.reduce((a, b) => (area(a) >= area(b) ? a : b));
    rings = rings.filter((r) => r === biggest || area(r) >= minArea);
    let d = "";
    for (const r of rings) {
      const q = r.map(([x, y]) => [Math.round(x * 10), Math.round(y * 10)]);
      const dedup = q.filter((p, i) => i === 0 || p[0] !== q[i - 1][0] || p[1] !== q[i - 1][1]);
      if (dedup.length < 3) { if (r !== biggest) continue; }
      d += "M" + (dedup[0][0] / 10) + " " + (dedup[0][1] / 10);
      for (let i = 1; i < dedup.length; i++) d += "l" + ((dedup[i][0] - dedup[i - 1][0]) / 10) + " " + ((dedup[i][1] - dedup[i - 1][1]) / 10);
      d += "z";
    }
    const item = { id: f.id, name: f.name, d: d.replace(/ -/g, "-") };
    if (f.label) { const [lx, ly] = P(equalEarth(f.label[0], f.label[1], lon0)); item.lx = Math.round(lx * 10) / 10; item.ly = Math.round(ly * 10) / 10; }
    out.push(item);
  }
  return { viewBox: "0 0 " + Math.round(width + pad * 2) + " " + height, items: out };
}
const a0 = JSON.parse(fs.readFileSync(admin0File, "utf8"));
const a1 = JSON.parse(fs.readFileSync(admin1File, "utf8"));
const world = build(a0.features.filter((f) => f.properties.ADM0_A3 !== "ATA"), {
  lon0: 0, width: 1000, tol: 0.35, minArea: 0.6,
  idOf: (f) => f.properties.ADM0_A3, nameOf: (f) => f.properties.NAME_EN || f.properties.NAME,
  labelOf: (f) => [f.properties.LABEL_X, f.properties.LABEL_Y],
});
const prov = (a3, lon0, lat0, keepRing) => build(a1.features.filter((f) => f.properties.adm0_a3 === a3 && !/Jervis Bay/.test(f.properties.name || "")), {
  lon0, keepRing, proj: localProj(lat0), width: 560, tol: 0.4, minArea: 2,
  idOf: (f) => f.properties.iso_3166_2, nameOf: (f) => f.properties.name_en || f.properties.name,
  labelOf: (f) => [f.properties.longitude, f.properties.latitude],
});
const out = {
  source: "Natural Earth 1:50m Admin 0 countries and Admin 1 states/provinces, public domain (naturalearthdata.com/about/terms-of-use). Equal Earth projection for the world, equirectangular insets for Canada and Australia, simplified.",
  world,
  regions: { CAN: prov("CAN", -96, 58), AUS: prov("AUS", 134, -27, (ring) => ring.every(([lo, la]) => la > -45 && lo < 155)) },
};
const dest = path.join(__dirname, "data", "world-geo.json");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out));
console.log("wrote", dest, fs.statSync(dest).size, "bytes;", world.items.length, "countries;", "CAN", out.regions.CAN.items.map((i) => i.id + ":" + i.name).join(", "), "| AUS", out.regions.AUS.items.map((i) => i.id + ":" + i.name).join(", "));
