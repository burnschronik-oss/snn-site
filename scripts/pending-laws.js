"use strict";
// Pending state cannabis laws (Dec. 23, 2026): the "Laws in your state" floating dock and the live tracker on /state-laws/.
// Data: content/pending-laws.json. Map shapes: scripts/data/us-states.json. State status: content/state-laws.json.
// No third-party map service, no tracking.

const fs = require("fs");
const path = require("path");

const DISCLAIMER = "A bill being filed doesn't mean it will pass. Statuses and dates come from the linked sources on the day we checked. Information only, not legal advice. 21+.";
const CATEGORIES = ["prefiled", "announced", "committee", "onechamber", "ballot", "rulemaking", "passed", "decided"];

function esc(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function shortDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
  return months[m - 1] + " " + d + ", " + y;
}

function loadPendingLaws(root) {
  const file = path.join(root, "content", "pending-laws.json");
  if (!fs.existsSync(file)) return null;
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  const geo = JSON.parse(fs.readFileSync(path.join(root, "scripts", "data", "us-states.json"), "utf8"));
  const laws = JSON.parse(fs.readFileSync(path.join(root, "content", "state-laws.json"), "utf8"));
  const status = {};
  for (const st of laws.states) status[st.code] = st.status;
  return { data, geo, status };
}

function pendingLawProblems(data, geo) {
  const problems = [];
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(String(data.checkedDate || ""))) problems.push("pending-laws.json: checkedDate must be YYYY-MM-DD");
  if (data.disclaimer !== DISCLAIMER) problems.push("pending-laws.json: disclaimer must be the standard tracker disclaimer");
  const cats = new Set((data.categories || []).map((c) => c.id));
  for (const c of CATEGORIES) if (!cats.has(c)) problems.push("pending-laws.json: missing category " + c);
  if (!Array.isArray(data.pending) || !data.pending.length) problems.push("pending-laws.json: pending must be a non-empty list");
  const seen = new Set();
  for (const [kind, list] of [["pending", data.pending || []], ["decided", data.decided || []]]) {
    for (const p of list) {
      const at = "pending-laws.json " + kind + " " + (p.code || "?");
      if (!geo.states[p.code]) problems.push(at + ": unknown state code");
      const uniq = kind + ":" + p.code;
      if (seen.has(uniq)) problems.push(at + ": duplicate state");
      seen.add(uniq);
      for (const k of ["state", "category", "statusLabel", "bills", "summary", "nextMilestone"]) if (!p[k] || typeof p[k] !== "string") problems.push(at + ": missing " + k);
      if (!cats.has(p.category)) problems.push(at + ": unknown category " + p.category);
      if ((kind === "decided") !== (p.category === "decided")) problems.push(at + ": decided items (and only those) use category decided");
      if (!Array.isArray(p.billNumbers)) problems.push(at + ": billNumbers must be a list (empty when no bill exists yet)");
      if (p.nextDate && !iso.test(p.nextDate)) problems.push(at + ": nextDate must be YYYY-MM-DD");
      if (kind === "pending" && !p.ticker) problems.push(at + ": missing ticker line");
      const s = p.source || {};
      if (!s.name || !/^https:\/\//.test(s.url || "") || !iso.test(s.date || "")) problems.push(at + ": source needs name, https url and YYYY-MM-DD date");
    }
  }
  return problems;
}

// One shared silhouette: adult-use states, states with a pending change, everything else.
function mapPaths(laws, pending) {
  const moving = new Set(pending.data.pending.map((p) => p.code));
  const legal = [], mv = [], other = [];
  for (const [code, s] of Object.entries(pending.geo.states)) {
    if (pending.status[code] === "adult") legal.push(s.d);
    else if (moving.has(code)) mv.push(s.d);
    else other.push(s.d);
  }
  return { legal: legal.join(""), mv: mv.join(""), other: other.join("") };
}

const THEMES = {
  dark: { on: "#b6ff3c", mv: "#ffc61a", off: "#4d5568" },
  light: { on: "#0a6b2e", mv: "#d98e00", off: "#cfc9b8" },
};

// Static SVG files for the dock (an <img> costs nothing on pages that never open the tracker).
function dockMapFiles(pending) {
  const p = mapPaths(null, pending);
  const out = {};
  for (const [theme, c] of Object.entries(THEMES)) {
    out["us-laws-map-" + theme + ".svg"] = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 960 500\"><path fill=\"" + c.off + "\" d=\"" + p.other + "\"/><path fill=\"" + c.mv + "\" d=\"" + p.mv + "\"/><path fill=\"" + c.on + "\" d=\"" + p.legal + "\"/></svg>\n";
  }
  return out;
}

// Inline sprite, used only on /state-laws/ (colors follow the page theme).
function sprite(pending) {
  const p = mapPaths(null, pending);
  return "<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\" focusable=\"false\"><symbol id=\"ms-usmap\" viewBox=\"0 0 960 500\"><path style=\"fill:var(--ms-off)\" d=\"" + p.other + "\"/><path style=\"fill:var(--ms-mv)\" d=\"" + p.mv + "\"/><path style=\"fill:var(--ms-on)\" d=\"" + p.legal + "\"/></symbol></svg>";
}
const MAP = (cls) => "<svg class=\"ms-map " + (cls || "") + "\" viewBox=\"0 0 960 500\" aria-hidden=\"true\" focusable=\"false\"><use href=\"#ms-usmap\"/></svg>";

function renderDock(pending, prefix) {
  const n = pending.data.pending.length;
  const base = (prefix || "") + "images/";
  return "<div class=\"ld\" id=\"ld\" role=\"complementary\" aria-label=\"State laws shortcut\"><a class=\"ld-link\" href=\"" + esc((prefix || "") + "state-laws/#pending") + "\">" +
    "<img class=\"ld-map ld-map-dark\" src=\"" + base + "us-laws-map-dark.svg\" width=\"58\" height=\"30\" alt=\"\">" +
    "<img class=\"ld-map ld-map-light\" src=\"" + base + "us-laws-map-light.svg\" width=\"58\" height=\"30\" alt=\"\">" +
    "<span class=\"ld-txt\"><span class=\"ld-title\">Laws in your state</span><span class=\"ld-sub\"><i class=\"ms-dot\" aria-hidden=\"true\"></i>" + n + " states moving</span></span></a>" +
    "<button class=\"ld-x\" type=\"button\" aria-label=\"Shrink the state laws shortcut\" data-ld-x>&times;</button></div>";
}

function renderJump(pending) {
  return "<a class=\"sl-jump\" href=\"#pending\">" + MAP() + "Pending laws tracker <b>" + pending.data.pending.length + " moving</b></a>";
}

function tickItems(pending, dup) {
  return pending.data.pending.map((p) => "<a class=\"tk-item\" href=\"#pending-" + p.code + "\"" + (dup ? " tabindex=\"-1\" aria-hidden=\"true\"" : "") + "><b class=\"tk-st\">" + p.code + "</b><span>" + esc(p.ticker) + "</span><em class=\"tk-pill tk-" + p.category + "\">" + esc(p.statusLabel) + "</em></a>").join("");
}

function card(p, decided, checkedDate) {
  const s = p.source;
  const dateText = s.dateKind === "read" ? "read " + shortDate(s.date) : shortDate(s.date);
  const bills = p.billNumbers.length ? p.billNumbers.join(", ") : p.bills;
  return "<article class=\"pt-card\" id=\"pending-" + (decided ? p.code + "-decided" : p.code) + "\"" + (decided ? " hidden" : "") + " data-g=\"" + p.category + "\" data-n=\"" + esc((p.state + " " + p.code + " " + p.bills).toLowerCase()) + "\"><header><span class=\"pt-code\">" + p.code + "</span><div class=\"pt-name\"><h3>" + esc(p.state) + "</h3><p class=\"pt-bills\">" + esc(p.billNumbers.length ? bills : p.bills) + "</p></div><span class=\"pt-pill pt-" + p.category + "\">" + esc(p.statusLabel) + "</span></header>" +
    "<p class=\"pt-text\">" + esc(p.summary) + "</p>" +
    "<p class=\"pt-next\"><b>" + (decided ? "Result:" : "Next:") + "</b> " + esc(p.nextMilestone) + "</p>" +
    "<p class=\"pt-src\"><a href=\"" + esc(s.url) + "\" rel=\"noopener\" target=\"_blank\">" + esc(s.name) + "</a>, " + esc(dateText) + "<span class=\"pt-chk\">Checked " + esc(shortDate(p.checkedDate || checkedDate)) + "</span></p></article>";
}

function renderTracker(pending) {
  const d = pending.data;
  const n = d.pending.length;
  const checked = shortDate(d.checkedDate);
  const count = (g) => d.pending.filter((p) => p.category === g).length;
  const groups = d.categories.map((c) => c.id === "decided" ? [c.id, c.label, d.decided.length] : [c.id, c.label, count(c.id)]);
  groups.unshift(["all", "All", n]);
  const pills = groups.map((g) => "<button type=\"button\" data-f=\"" + g[0] + "\" aria-pressed=\"" + (g[0] === "all") + "\"" + (g[2] === 0 ? " disabled title=\"None verified yet. Most legislatures open in January.\"" : "") + ">" + esc(g[1]) + " <b>" + g[2] + "</b></button>").join("");
  const ticker = "<div class=\"tk\" id=\"tk\" role=\"region\" aria-label=\"Pending state cannabis laws, live ticker\"><div class=\"tk-in\"><a class=\"tk-label\" href=\"#pending-list\"><i class=\"ms-dot\" aria-hidden=\"true\"></i>State laws<span class=\"lbl-long\">&nbsp;live</span></a><div class=\"tk-view\"><div class=\"tk-track\"><div class=\"tk-set\">" + tickItems(pending, false) + "</div><div class=\"tk-set\" aria-hidden=\"true\">" + tickItems(pending, true) + "</div></div></div><div class=\"tk-ctl\"><button class=\"tk-pause\" type=\"button\" aria-label=\"Pause ticker\" data-tk-pause>&#10074;&#10074;</button></div></div></div>";
  return "<section class=\"pt\" id=\"pending\" aria-labelledby=\"pt-h\"><div class=\"pt-head\"><div><p class=\"pt-kick\"><i class=\"ms-dot\" aria-hidden=\"true\"></i>Live tracker</p><h2 id=\"pt-h\">Where states are moving</h2><p class=\"pt-dek\">Bills, ballot measures and agency rules that could change the law next. None of this is law yet unless it says so. Every source is linked and dated.</p><div class=\"pt-meta\"><span class=\"pt-live\"><i class=\"ms-dot\" aria-hidden=\"true\"></i>Last checked " + esc(checked) + ", Pacific</span><span>" + n + " states moving</span></div></div>" +
    "<div class=\"pt-mapbox\">" + MAP() + "<ul class=\"pt-key\"><li><i class=\"a\"></i>Legal for adults</li><li><i class=\"b\"></i>Pending change</li><li><i class=\"c\"></i>Everything else</li></ul></div></div>" +
    "<div class=\"pt-band\">" + ticker + "</div>" +
    "<div class=\"pt-tools\" id=\"pending-list\"><div class=\"pt-pills\" role=\"group\" aria-label=\"Filter by status\">" + pills + "</div><input class=\"pt-find\" type=\"search\" placeholder=\"Find a state\" aria-label=\"Find a state\" data-pt-find autocomplete=\"off\"></div>" +
    "<p class=\"pt-note0\">Dashed filters have nothing verified yet. Most legislatures don&rsquo;t open until January.</p>" +
    "<div class=\"pt-grid\" data-pt-grid>" + d.pending.map((p) => card(p, false, d.checkedDate)).join("") + d.decided.map((p) => card(p, true, d.checkedDate)).join("") + "</div>" +
    "<p class=\"pt-flag\">" + esc(d.disclaimer) + "</p></section>";
}

module.exports = { DISCLAIMER, loadPendingLaws, pendingLawProblems, dockMapFiles, sprite, renderDock, renderJump, renderTracker };
