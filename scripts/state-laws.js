"use strict";
// State cannabis laws map (Dec. 17, 2026). Data: content/state-laws.json. Shapes: scripts/data/us-states.json
// (U.S. Census Bureau cartographic boundaries, public domain). No third-party map service, no tracking.

const fs = require("fs");
const path = require("path");

const STATUS = {
  adult: { label: "Legal for adults 21+", short: "Adult-use legal", legend: "Legal for adults 21+ (solid)" },
  medical: { label: "Medical only", short: "Medical only", legend: "Medical only (stripes)" },
  lowthc: { label: "Low-THC or CBD only", short: "Low-THC / CBD only", legend: "Low-THC or CBD only (dots)" },
  none: { label: "No program", short: "No program", legend: "No program at all (crosshatch)" },
};
const ORDER = ["adult", "medical", "lowthc", "none"];
// Small states get a tappable callout box on the right edge of the map.
const CALLOUTS = ["VT", "NH", "MA", "RI", "CT", "NJ", "DE", "MD", "DC"];

function esc(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function shortDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
  return months[m - 1] + " " + d + ", " + y;
}

function loadStateLaws(root) {
  const file = path.join(root, "content", "state-laws.json");
  if (!fs.existsSync(file)) return null;
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  const geo = JSON.parse(fs.readFileSync(path.join(root, "scripts", "data", "us-states.json"), "utf8"));
  return { data, geo };
}

// Returns a list of problems. Pure, so the self-test can feed it bad data.
function stateLawProblems(data, geo) {
  const problems = [];
  const https = (href) => typeof href === "string" && /^https:\/\/[^\s]+$/.test(href);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.checked || ""))) problems.push("state-laws.json: checked must be YYYY-MM-DD");
  if (!data.legal || !/not legal advice/i.test(data.legal)) problems.push("state-laws.json: legal must say it is not legal advice");
  const codes = new Set();
  for (const st of data.states || []) {
    const at = "state-laws.json " + (st.code || "?");
    if (codes.has(st.code)) problems.push(at + ": duplicate state");
    codes.add(st.code);
    if (!geo.states[st.code]) problems.push(at + ": no map shape");
    if (!STATUS[st.status]) problems.push(at + ": unknown status " + st.status);
    if (st.decrim && st.status === "adult") problems.push(at + ": an adult-use state can't also be marked decriminalized");
    if (!Array.isArray(st.sources) || !st.sources.length) problems.push(at + ": needs at least one source");
    for (const s of st.sources || []) if (!https(s.href) || !s.label) problems.push(at + ": bad source " + JSON.stringify(s));
    if (st.hemp) {
      if (!["keeps", "split"].includes(st.hemp.stance)) problems.push(at + ": hemp stance must be keeps or split");
      if (!st.hemp.what) problems.push(at + ": hemp entry needs what");
      if (!Array.isArray(st.hemp.sources) || !st.hemp.sources.length) problems.push(at + ": hemp entry needs a dated source");
      for (const s of st.hemp.sources || []) if (!https(s.href) || !s.label || !/^\d{4}-\d{2}-\d{2}$/.test(String(s.date || ""))) problems.push(at + ": hemp source needs https href, label and date");
    }
  }
  for (const code of Object.keys(geo.states)) if (!codes.has(code)) problems.push("state-laws.json: missing " + code);
  if (codes.size !== 51) problems.push("state-laws.json: expected 50 states plus D.C., found " + codes.size);
  return problems;
}

function counts(data) {
  const c = { adult: 0, medical: 0, lowthc: 0, none: 0, decrim: 0, hemp: 0 };
  for (const st of data.states) {
    c[st.status] += 1;
    if (st.decrim) c.decrim += 1;
    if (st.hemp) c.hemp += 1;
  }
  return c;
}

function sourceItem(s, checked) {
  const when = s.date ? shortDate(s.date) : "";
  return "<li><a href=\"" + esc(s.href) + "\" rel=\"noopener\" target=\"_blank\">" + esc(s.label) + "</a>" + (when ? " <span class=\"sl-date\">(" + esc(when) + ")</span>" : "") + "</li>";
}

function yesNo(st) {
  const adult = st.status === "adult" ? "Yes" : "No";
  const medical = st.status === "adult" || st.status === "medical" ? "Yes" : st.status === "lowthc" ? "Low-THC or CBD only" : "No";
  let decrim;
  if (st.status === "adult") decrim = "Goes further. It's legal";
  else if (st.decrim) decrim = "Yes";
  else decrim = "No";
  return { adult, medical, decrim };
}

function stateBody(st, checked) {
  const yn = yesNo(st);
  const rows = [
    ["Adult use (21+)", yn.adult],
    ["Medical program", yn.medical],
    ["Decriminalized", yn.decrim],
  ];
  if (st.possession) rows.push(["How much", st.possession]);
  if (st.homeGrow) rows.push(["Home grow", st.homeGrow]);
  let html = "<p class=\"sl-status sl-chip-" + esc(st.status) + "\"><span class=\"sl-swatch sl-fill-" + esc(st.status) + "\" aria-hidden=\"true\"></span>" + esc(STATUS[st.status].label) + (st.decrim ? " · decriminalized" : "") + "</p>";
  html += "<p class=\"sl-summary\">" + esc(st.summary) + "</p>";
  html += "<dl class=\"sl-facts\">" + rows.map(([k, v]) => "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>").join("") + "</dl>";
  if (st.note) html += "<p class=\"sl-note\">" + esc(st.note) + "</p>";
  if (st.hemp) {
    html += "<div class=\"sl-hemp\"><p class=\"sl-hemp-h\"><span class=\"sl-badge\" aria-hidden=\"true\">" + (st.hemp.stance === "split" ? "S" : "H") + "</span>" + (st.hemp.stance === "split" ? "Split on the federal hemp ban" : "Keeping its own hemp rules") + "</p><p>" + esc(st.hemp.what) + "</p><ul class=\"sl-src\">" + st.hemp.sources.map((s) => sourceItem(s)).join("") + "</ul></div>";
  }
  html += "<p class=\"sl-checked\">Sources, checked " + esc(shortDate(checked)) + "</p><ul class=\"sl-src\">" + st.sources.map((s) => sourceItem(s)).join("") + "</ul>";
  return html;
}

// Pattern fills go on the shape as an attribute (the build's CSS check reads url() as a file path). CSS still wins in hemp view.
function fillAttr(status) {
  return status === "adult" ? "" : " fill=\"url(#sl-p-" + status + ")\"";
}

function renderMap(data, geo) {
  const byCode = Object.fromEntries(data.states.map((st) => [st.code, st]));
  const defs = "<defs>" +
    "<pattern id=\"sl-p-medical\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"6\" height=\"6\" fill=\"#8fb3ff\"/><rect width=\"2.2\" height=\"6\" fill=\"#2b4c9a\"/></pattern>" +
    "<pattern id=\"sl-p-lowthc\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\"><rect width=\"7\" height=\"7\" fill=\"#f5d36b\"/><circle cx=\"3.5\" cy=\"3.5\" r=\"1.6\" fill=\"#7a5a00\"/></pattern>" +
    "<pattern id=\"sl-p-none\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\"><rect width=\"7\" height=\"7\" fill=\"#b9bcc4\"/><path d=\"M0 0L7 7M7 0L0 7\" stroke=\"#4a4e57\" stroke-width=\"1.2\"/></pattern>" +
    "<pattern id=\"sl-p-split\" width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(-45)\"><rect width=\"8\" height=\"8\" fill=\"#ffc61a\"/><rect width=\"3\" height=\"8\" fill=\"#8a5a00\"/></pattern>" +
    "</defs>";
  const codes = Object.keys(geo.states).sort((a, b) => geo.states[b].area - geo.states[a].area);
  const paths = codes.map((code) => {
    const g = geo.states[code];
    const st = byCode[code];
    const hemp = st.hemp ? " sl-h-" + st.hemp.stance : "";
    const aria = st.name + ": " + STATUS[st.status].label + (st.decrim ? ", decriminalized" : "") + (st.hemp ? (st.hemp.stance === "split" ? ", split on the hemp ban" : ", keeping its own hemp rules") : "");
    return "<path class=\"sl-st sl-s-" + st.status + hemp + "\"" + fillAttr(st.status) + " data-code=\"" + code + "\" d=\"" + g.d + "\" role=\"button\" tabindex=\"0\" aria-label=\"" + esc(aria) + "\"><title>" + esc(st.name) + "</title></path>";
  }).join("") + codes.filter((code) => byCode[code].hemp && byCode[code].hemp.stance === "split").map((code) => "<path class=\"sl-split-ov\" d=\"" + geo.states[code].d + "\" fill=\"url(#sl-p-split)\" aria-hidden=\"true\"/>").join("");
  const labels = codes.filter((c) => !CALLOUTS.includes(c)).map((code) => {
    const g = geo.states[code];
    const st = byCode[code];
    const dot = st.decrim ? "<circle class=\"sl-dot\" cx=\"" + (g.cx + 13) + "\" cy=\"" + (g.cy - 8) + "\" r=\"4\"/>" : "";
    const badge = st.hemp ? "<g class=\"sl-hb\"><circle cx=\"" + (g.cx) + "\" cy=\"" + (g.cy + 13) + "\" r=\"7.5\"/><text x=\"" + g.cx + "\" y=\"" + (g.cy + 16.5) + "\">" + (st.hemp.stance === "split" ? "S" : "H") + "</text></g>" : "";
    const lab = code === "MI" ? { x: g.cx + 8, y: g.cy + 14 } : code === "FL" ? { x: g.cx + 14, y: g.cy } : code === "LA" ? { x: g.cx - 8, y: g.cy } : { x: g.cx, y: g.cy };
    return "<text class=\"sl-lab" + (st.hemp ? " sl-lab-hemp" : "") + "\" x=\"" + lab.x + "\" y=\"" + (lab.y + 4) + "\">" + code + "</text>" + dot + badge;
  }).join("");
  const callouts = CALLOUTS.map((code, i) => {
    const g = geo.states[code];
    const st = byCode[code];
    const x = 892, y = 150 + i * 34;
    const hemp = st.hemp ? " sl-h-" + st.hemp.stance : "";
    return "<line class=\"sl-lead\" x1=\"" + g.cx + "\" y1=\"" + g.cy + "\" x2=\"" + x + "\" y2=\"" + (y + 13) + "\"/>" +
      "<g class=\"sl-co\"><rect class=\"sl-st sl-s-" + st.status + hemp + "\"" + fillAttr(st.status) + " data-code=\"" + code + "\" x=\"" + x + "\" y=\"" + y + "\" width=\"58\" height=\"26\" rx=\"5\" role=\"button\" tabindex=\"0\" aria-label=\"" + esc(st.name + ": " + STATUS[st.status].label) + "\"/><text class=\"sl-lab" + (st.hemp ? " sl-lab-hemp" : "") + "\" x=\"" + (x + 22) + "\" y=\"" + (y + 18) + "\">" + code + "</text>" +
      (st.decrim ? "<circle class=\"sl-dot\" cx=\"" + (x + 46) + "\" cy=\"" + (y + 13) + "\" r=\"4\"/>" : "") + "</g>";
  }).join("");
  return "<svg class=\"sl-svg\" viewBox=\"0 0 960 500\" xmlns=\"http://www.w3.org/2000/svg\" aria-labelledby=\"sl-map-t\" role=\"group\"><title id=\"sl-map-t\">Map of U.S. state cannabis laws. Select a state to see its rules.</title>" + defs + "<g class=\"sl-shapes\">" + paths + "</g><g class=\"sl-labels\" aria-hidden=\"true\">" + labels + "</g><g class=\"sl-callouts\">" + callouts + "</g></svg>";
}

function renderStateLawsPage({ data, geo }, { prefix, shareHtml, pendingHtml, jumpHtml, heroHtml, disclosureHtml, creditFootHtml }) {
  const c = counts(data);
  const checked = shortDate(data.checked);
  const sorted = data.states.slice().sort((a, b) => a.name.localeCompare(b.name));
  const legend = "<ul class=\"sl-legend sl-legend-laws\">" + ORDER.map((k) => "<li><span class=\"sl-swatch sl-fill-" + k + "\" aria-hidden=\"true\"></span>" + esc(STATUS[k].legend) + " <b>" + c[k] + (k === "adult" ? " incl. D.C." : "") + "</b></li>").join("") +
    "<li><span class=\"sl-dotkey\" aria-hidden=\"true\"></span>Dot = decriminalized, not legal <b>" + c.decrim + "</b></li></ul>" +
    "<ul class=\"sl-legend sl-legend-hemp\"><li><span class=\"sl-swatch sl-fill-keeps\" aria-hidden=\"true\">H</span>Keeping its own hemp rules (solid gold, H)</li><li><span class=\"sl-swatch sl-fill-split\" aria-hidden=\"true\">S</span>Split inside the state (gold stripes, S)</li><li><span class=\"sl-swatch sl-fill-off\" aria-hidden=\"true\"></span>No pushback found</li></ul>";
  const options = sorted.map((st) => "<option value=\"" + st.code + "\">" + esc(st.name) + "</option>").join("");
  const hempStates = sorted.filter((st) => st.hemp);
  const hempList = hempStates.map((st) => "<li id=\"hemp-" + st.code + "\"><h3><button type=\"button\" class=\"sl-link\" data-pick=\"" + st.code + "\">" + esc(st.name) + "</button>" + (st.hemp.stance === "split" ? " <span class=\"sl-tag\">Split</span>" : "") + "</h3><p>" + esc(st.hemp.what) + "</p><ul class=\"sl-src\">" + st.hemp.sources.map((s) => sourceItem(s)).join("") + "</ul></li>").join("");
  const groups = ORDER.map((k) => {
    const list = sorted.filter((st) => st.status === k);
    return "<h3 class=\"sl-group-h\"><span class=\"sl-swatch sl-fill-" + k + "\" aria-hidden=\"true\"></span>" + esc(STATUS[k].label) + " (" + list.length + ")</h3><div class=\"sl-all\">" + list.map((st) =>
      "<details class=\"sl-state\" id=\"st-" + st.code + "\"><summary><span>" + esc(st.name) + "</span>" + (st.decrim ? "<span class=\"sl-tag\">Decriminalized</span>" : "") + (st.hemp ? "<span class=\"sl-tag sl-tag-hemp\">" + (st.hemp.stance === "split" ? "Hemp: split" : "Hemp: own rules") + "</span>" : "") + "</summary><div class=\"sl-body\">" + stateBody(st, data.checked) + "</div></details>").join("") + "</div>";
  }).join("");
  const quick = data.quick.map((p) => "<p>" + esc(p) + "</p>").join("");
  const headBlock = heroHtml
    ? (heroHtml + (disclosureHtml || "") + "<div class=\"wrap wb-sub-body\"><article class=\"column state-laws\">" + (jumpHtml || "") + "<div class=\"sl-quick\">" + quick + "</div>")
    : ("<article class=\"column state-laws\">" +
      "<p class=\"week\">News · State law · <time datetime=\"" + esc(data.checked) + "\">Laws checked " + esc(checked) + "</time></p>" +
      "<h1>" + esc(data.title) + "</h1>" +
      "<p class=\"dek\">" + esc(data.dek) + "</p>" +
      "<p class=\"byline\">By " + esc(data.byline) + "</p>" +
      (shareHtml || "") +
      (jumpHtml || "") +
      "<div class=\"sl-quick\">" + quick + "</div>" +
      "<p class=\"sl-legal\" role=\"note\">" + esc(data.legal) + " Adults 21+ only.</p>");
  return (heroHtml ? "<main id=\"top\" class=\"wb\">" : "<main id=\"top\" class=\"wrap\">") + headBlock +
    "<section class=\"sl-tool\" aria-label=\"State laws map\">" +
      "<div class=\"sl-mapcol\">" +
        "<div class=\"sl-modes\" id=\"sl-map-top\" role=\"group\" aria-label=\"Map view\"><button type=\"button\" data-mode=\"laws\" aria-pressed=\"true\">Weed laws</button><button type=\"button\" data-mode=\"hemp\" aria-pressed=\"false\">Hemp ban pushback</button></div>" +
        "<div class=\"sl-map\" data-mode=\"laws\">" + renderMap(data, geo) + "</div>" +
        legend +
        "<p class=\"sl-hint\">Tap a state, use the menu, or tab to a state and press Enter. <a href=\"#sl-all\">Skip to the A to Z list</a>.</p>" +
      "</div>" +
      "<div class=\"sl-side\">" +
        "<label class=\"sl-pick-l\" for=\"sl-pick\">Pick your state</label><select id=\"sl-pick\"><option value=\"\">Choose a state</option>" + options + "</select>" +
        "<div id=\"sl-panel\" class=\"sl-panel\" tabindex=\"-1\" aria-live=\"polite\"><h2 id=\"sl-panel-h\">Pick a state</h2><div id=\"sl-panel-b\"><p>Tap the map or use the menu above. The rules for that state show up right here.</p></div><p class=\"sl-back\"><a href=\"#sl-map-top\">Back to the map</a></p></div>" +
      "</div>" +
    "</section>" +
    "<section class=\"sl-hempsec\" id=\"hemp\"><h2>The states keeping their own hemp rules</h2><p>" + esc(data.hempIntro) + "</p><ol class=\"sl-hemplist\">" + hempList + "</ol>" +
      "<p class=\"sl-note\">" + esc(data.hempWatch) + " <a href=\"" + esc(data.hempWatchSource.href) + "\" rel=\"noopener\" target=\"_blank\">" + esc(data.hempWatchSource.label) + "</a> (" + esc(shortDate(data.hempWatchSource.date)) + ")</p></section>" +
    (pendingHtml || "") +
    "<section id=\"sl-all\"><h2>Every state, A to Z</h2>" + groups + "<p class=\"sl-back\"><a href=\"#sl-map-top\">Back to the map</a></p></section>" +
    "<section class=\"sl-method\"><h2>How we checked</h2><p>Adult-use, medical and low-THC status for every state comes from the National Conference of State Legislatures tables. Possession and home-grow limits come from each state's own law or regulator where we could open it, and from the Marijuana Policy Project where we say so. Decriminalization comes from the Marijuana Policy Project's penalty table. Everything was checked " + esc(checked) + ". Spot something out of date? Email <a href=\"mailto:tips@thestonerpost.com\">tips@thestonerpost.com</a>.</p><p class=\"sl-credit\">Map shapes: U.S. Census Bureau cartographic boundary files (public domain), drawn by The Stoner Post. No outside map service, no tracking.</p></section>" +
  "</article>" + (heroHtml ? "</div>" + (creditFootHtml || "") : "") + "</main>";
}

module.exports = { loadStateLaws, stateLawProblems, renderStateLawsPage, counts, STATUS };
