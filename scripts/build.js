#!/usr/bin/env node
"use strict";

/*
 * The Stoner Post static-site generator. Node built-ins only, so the GitHub Action
 * does not install packages or call a paid service.
 *
 *   node scripts/build.js            write ./dist
 *   node scripts/build.js --self-test
 */

const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const ORIGIN = "https://thestonerpost.com";
const DEFAULT_OG = "images/og-2026-12.png";
const DEFAULT_OG_ALT = "The Stoner Post, a daily 21+ cannabis magazine";
const TIPS_EMAIL = "tips@thestonerpost.com";
const INDEXNOW_KEY = "45287135bbe3ad724112e96c57324ee1";
const BUSINESS_EMAIL = "sean@thestonerpost.com";
const VISIT_NOTE = "We count visits with Cloudflare Web Analytics, which uses no cookies and doesn't track you across sites.";
const BEACON = "<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{\"token\": \"74684c2eb9364857877c68a96a18c7e2\"}'></script><!-- End Cloudflare Web Analytics -->";
const KIT_SIGNUP = `<script async data-uid="c23446c882" src="https://thestonerpost.kit.com/c23446c882/index.js"></script>`;
const GIVEAWAY_KIT_SIGNUP = `<script async data-uid="f1bf8a9143" src="https://thestonerpost.kit.com/f1bf8a9143/index.js"></script>`;
const ALLOWED_SCRIPTS = new Set([
  "https://static.cloudflareinsights.com/beacon.min.js",
  "https://thestonerpost.kit.com/c23446c882/index.js",
  "https://thestonerpost.kit.com/f1bf8a9143/index.js",
]);
const SHOP_GUIDE_URL = "https://thestonerpost.kit.com/fade8d8d9a";

// Manual subscriber count for the 1,000 Club giveaway progress line.
// Keep countKnown false and the numeric counter hidden until there is a real
// confirmed-subscriber figure to show. Do not publish "0 of 1,000." No live
// counter or tracking scripts. The dedicated giveaway Kit form is GIVEAWAY_KIT_SIGNUP
// (uid f1bf8a9143, form 10287349). The site footer keeps KIT_SIGNUP.
const GIVEAWAY = {
  countKnown: false,
  confirmedCount: 0,
  goal: 1000,
  winners: 3,
  arvCapUsd: 99,
  startDateDisplay: "[DATE] at [TIME] a.m./p.m. Pacific Time",
  closeDeadlineDisplay: "March 31, 2027, 11:59 p.m. Pacific Time",
  drawingDeadlineDisplay: "April 7, 2027",
  amoeEmail: "tips@thestonerpost.com",
  amoeSubject: "The Stoner Post 1,000 Club Giveaway Entry",
};

const GIVEAWAY_ART = {
  hero1280: "images/articles/giveaway-1000-hero-1280.webp",
  hero640: "images/articles/giveaway-1000-hero-640.webp",
  og: "images/articles/giveaway-1000-og.jpg",
  alt: "The 1,000 Club: three prize packs, free to enter. A starter pack of rolling papers, filter tips and a roller, shown with two Stoner Post stickers. Adults 21+.",
};

const SCHEDULES = {
  daily: {
    taglineHtml: "A new edition every day by 8 AM Pacific. <em>Mellow delivery.</em>",
    meta: "The Stoner Post: a cannabis magazine for adults 21+. A new edition every day by 8 AM Pacific. Top stories, SoCal deals, munchies and picks.",
    aboutHtml: "The Stoner Post is an online cannabis magazine for adults 21+, with a new edition every day by 8 AM Pacific, published by <strong>BurnsChronik Studios</strong>, Temecula, CA.",
    archive: "Past editions of The Stoner Post, a cannabis magazine for adults 21+ from BurnsChronik Studios. A new edition every day by 8 AM Pacific.",
  },
  mwf: {
    taglineHtml: "New editions every Monday, Wednesday &amp; Friday. <em>Mellow delivery.</em>",
    meta: "The Stoner Post: a cannabis magazine for adults 21+. New editions every Monday, Wednesday, and Friday. Top stories, SoCal deals, munchies and picks.",
    aboutHtml: "The Stoner Post is an online cannabis magazine for adults 21+, with new editions every Monday, Wednesday, and Friday, published by <strong>BurnsChronik Studios</strong>, Temecula, CA.",
    archive: "Past editions of The Stoner Post, a cannabis magazine for adults 21+ from BurnsChronik Studios. New editions every Monday, Wednesday, and Friday.",
  },
  weekly: {
    taglineHtml: "New editions every Monday. <em>Mellow delivery.</em>",
    meta: "The Stoner Post: a cannabis magazine for adults 21+. New editions every Monday. Top stories, SoCal deals, munchies and picks.",
    aboutHtml: "The Stoner Post is an online cannabis magazine for adults 21+, with a new edition every Monday, published by <strong>BurnsChronik Studios</strong>, Temecula, CA.",
    archive: "Past editions of The Stoner Post, a cannabis magazine for adults 21+ from BurnsChronik Studios. New editions every Monday.",
  },
};
let SITE = null;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const CATEGORIES = ["fed", "state", "biz", "sci", "cult", "pop", "life"];
const CULTURE_LIFESTYLE_NAME = "Lifestyle & Culture";
const CULTURE_LIFESTYLE_CLASSES = new Set(["cult", "life"]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function fail(message) {
  const err = new Error(message);
  err.site = true;
  throw err;
}

const ARTICLE_IMAGE_RE = /^images\/articles\/(photos\/)?[A-Za-z0-9][A-Za-z0-9._-]*\.(webp|jpe?g)$/;
const ILLUSTRATION_CAPTION = "Illustration by The Stoner Post.";

// Article hero and social image. Hero is 1600x900 (WebP or JPG), og is 1200x630 (JPG). Each stays under 300KB.
function validateArticleImage(image, where) {
  if (!image || typeof image !== "object" || Array.isArray(image)) fail(`${where} must be an object`);
  only(image, ["image", "og", "alt", "caption", "credit", "width", "height"], where);
  for (const key of ["image", "og"]) {
    const rel = str(image, key, where);
    if (!ARTICLE_IMAGE_RE.test(rel)) fail(`${where}.${key} must look like images/articles/name-hero.webp or images/articles/name-og.jpg`);
    const src = path.join(ROOT, "assets", rel);
    if (!fs.existsSync(src)) fail(`${where}.${key} does not match a file at assets/${rel}`);
    const bytes = fs.statSync(src).size;
    if (bytes > 300 * 1024) fail(`${where}.${key} is ${bytes} bytes. Keep it under 300KB.`);
  }
  str(image, "alt", where);
  if (image.caption !== undefined && image.caption !== "") str(image, "caption", where);
  if (image.credit !== undefined) validatePhotoCredit(image.credit, `${where}.credit`);
  if (!Number.isInteger(image.width) || image.width < 1) fail(`${where}.width must be a positive integer`);
  if (!Number.isInteger(image.height) || image.height < 1) fail(`${where}.height must be a positive integer`);
}

// Real photos carry a credit: one object or a list of them (a photo made from two pictures).
// { author, authorUrl?, source, sourceUrl, license, licenseUrl?, subject? }. Only licensed photos are allowed:
// public domain, CC0, CC BY, CC BY-SA, or the Unsplash and Pexels licenses. See notes/photo-licensing.md.
function validatePhotoCredit(credit, where) {
  const list = Array.isArray(credit) ? credit : [credit];
  if (!list.length) fail(`${where} must not be empty`);
  list.forEach((c, i) => {
    const at = Array.isArray(credit) ? `${where}[${i}]` : where;
    if (!c || typeof c !== "object" || Array.isArray(c)) fail(`${at} must be an object`);
    only(c, ["author", "authorUrl", "source", "sourceUrl", "license", "licenseUrl", "subject"], at);
    ["author", "source", "sourceUrl", "license"].forEach((key) => str(c, key, at));
    for (const key of ["authorUrl", "sourceUrl", "licenseUrl"]) {
      if (c[key] !== undefined && !/^https:\/\//.test(c[key])) fail(`${at}.${key} must be an https link`);
    }
    if (c.subject !== undefined) str(c, "subject", at);
  });
}

function renderPhotoCredit(credit) {
  const list = Array.isArray(credit) ? credit : [credit];
  const one = (c) => {
    const author = c.authorUrl ? `<a href="${esc(c.authorUrl)}" rel="noopener">${esc(c.author)}</a>` : esc(c.author);
    const source = `<a href="${esc(c.sourceUrl)}" rel="noopener">${esc(c.source)}</a>`;
    const license = c.licenseUrl ? `<a href="${esc(c.licenseUrl)}" rel="noopener">${esc(c.license)}</a>` : esc(c.license);
    return `${c.subject ? `${esc(c.subject)}: ` : ""}${author} / ${source}, ${license}`;
  };
  return `<span class="photo-credit">Photo${list.length > 1 ? "s" : ""}: ${list.map(one).join("; ")}</span>`;
}

function renderHero(image, prefix, { eager = false } = {}) {
  if (!image) return "";
  const load = eager ? ' fetchpriority="high"' : ' loading="lazy"';
  const caption = image.caption || (image.credit ? "" : ILLUSTRATION_CAPTION);
  const credit = image.credit ? renderPhotoCredit(image.credit) : "";
  return `<figure class="hero"><img src="${esc((prefix || "") + image.image)}" alt="${esc(image.alt)}" width="${image.width}" height="${image.height}"${load} decoding="async"><figcaption>${esc(caption)}${credit}</figcaption></figure>`;
}

function renderThumb(image, prefix) {
  if (!image) return "";
  return `<img class="river-thumb" src="${esc((prefix || "") + image.image)}" alt="" width="${image.width}" height="${image.height}" loading="lazy" decoding="async">`;
}

function defaultOgImage() {
  return { url: `${ORIGIN}/${DEFAULT_OG}`, alt: DEFAULT_OG_ALT, width: 1200, height: 630 };
}

function ogImageFor(image) {
  if (!image) return undefined;
  return { url: `${ORIGIN}/${image.og}`, alt: image.alt, width: 1200, height: 630 };
}

function loadSite() {
  const file = path.join(ROOT, "content", "site.json");
  const site = readJson(file);
  only(site, ["schedule", "submitEndpoint", "sectionImages"], "content/site.json");
  const schedule = str(site, "schedule", "content/site.json");
  if (!SCHEDULES[schedule]) fail('content/site.json schedule must be "daily", "mwf", or "weekly"');
  const submitEndpoint = site.submitEndpoint === undefined ? "" : site.submitEndpoint;
  if (typeof submitEndpoint !== "string") fail("content/site.json submitEndpoint must be a string");
  if (submitEndpoint && !/^https:\/\//.test(submitEndpoint)) {
    fail("content/site.json submitEndpoint must be an https URL, or empty for the email fallback");
  }
  const sectionImages = {};
  if (site.sectionImages !== undefined) {
    only(site.sectionImages, ["deals", "munchies"], "content/site.json sectionImages");
    for (const key of Object.keys(site.sectionImages)) {
      validateArticleImage(site.sectionImages[key], `content/site.json sectionImages.${key}`);
      sectionImages[key] = site.sectionImages[key];
    }
  }
  SITE = { schedule, submitEndpoint, sectionImages, ...SCHEDULES[schedule] };
  return SITE;
}

function shotMailto(subject) {
  const body = [
    "Name / credit: ",
    "City: ",
    "Caption: ",
    "",
    "I'm 21+, I took this photo, and The Stoner Post can publish it with credit.",
    "",
    "Please attach the photo in your email app.",
  ].join("\n");
  return "mailto:tips@thestonerpost.com?subject=" + encodeURIComponent(subject || "The Stoner Post Picture of the Week") + "&body=" + encodeURIComponent(body);
}

function readJson(file) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (err) {
    fail(`Could not parse ${path.relative(ROOT, file)}: ${err.message}`);
  }
  return data;
}

function only(obj, keys, where) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) fail(`${where} must be an object`);
  for (const key of Object.keys(obj)) {
    if (!keys.includes(key)) fail(`${where}.${key} is not a field this build understands`);
  }
}

function str(obj, key, where) {
  const value = obj[key];
  if (typeof value !== "string" || !value.trim()) fail(`${where}.${key} must be a non-empty string`);
  return value;
}

function optionalStr(obj, key, where) {
  if (obj[key] === undefined) return;
  str(obj, key, where);
}

function parseIso(value, where) {
  if (typeof value !== "string" || !ISO_DATE.test(value)) fail(`${where} must be YYYY-MM-DD`);
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    fail(`${where} is not a real calendar date`);
  }
  return date;
}

function formatLong(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function httpsUrl(value, where) {
  let url;
  try {
    url = new URL(value);
  } catch {
    fail(`${where} must be an https URL`);
  }
  if (url.protocol !== "https:") fail(`${where} must be an https URL`);
  return value;
}

function link(obj, where) {
  only(obj, ["href", "label"], where);
  httpsUrl(str(obj, "href", where), `${where}.href`);
  str(obj, "label", where);
}

function alsoLink(obj, where) {
  if (!obj) return;
  only(obj, ["prefix", "href", "label"], where);
  httpsUrl(str(obj, "href", where), `${where}.href`);
  str(obj, "label", where);
  optionalStr(obj, "prefix", where);
}

function storyId(obj, where, ids) {
  if (obj.id === undefined) return;
  if (typeof obj.id !== "string" || !/^[a-z][a-z0-9-]{0,48}$/.test(obj.id)) {
    fail(`${where}.id must be a short lowercase slug, such as hemp-deadline`);
  }
  if (ids.has(obj.id)) fail(`${where}.id "${obj.id}" is already used`);
  ids.add(obj.id);
}

function validateClock(clock, where) {
  only(clock, ["until", "fallback", "after", "explain", "sources", "action"], where);
  const until = str(clock, "until", where);
  if (Number.isNaN(Date.parse(until))) fail(`${where}.until must be an ISO datetime, such as 2026-12-11T05:00:00Z`);
  str(clock, "fallback", where);
  str(clock, "after", where);
  str(clock, "explain", where);
  if (!Array.isArray(clock.sources) || clock.sources.length < 1) fail(`${where}.sources must list at least one source`);
  clock.sources.forEach((source, index) => link(source, `${where}.sources[${index}]`));
  if (clock.action) link(clock.action, `${where}.action`);
}

function story(obj, where, { clock = false, ids } = {}) {
  const keys = ["id", "category", "categoryClass", "source", "published", "headline", "body", "link", "also"];
  if (clock) keys.push("clock");
  only(obj, keys, where);
  storyId(obj, where, ids);
  str(obj, "category", where);
  const categoryClass = str(obj, "categoryClass", where);
  if (!CATEGORIES.includes(categoryClass)) {
    fail(`${where}.categoryClass must be one of: ${CATEGORIES.join(", ")}`);
  }
  str(obj, "source", where);
  str(obj, "published", where);
  str(obj, "headline", where);
  str(obj, "body", where);
  link(obj.link, `${where}.link`);
  alsoLink(obj.also, `${where}.also`);
  if (clock && obj.clock) validateClock(obj.clock, `${where}.clock`);
}

function validateEdition(edition, fileName) {
  const where = `content/editions/${fileName}`;
  only(edition, ["date", "issue", "weekday", "dateDisplay", "dateShort", "location", "ticker", "topStories", "deals", "foodDay", "munchies", "picks"], where);
  const date = parseIso(edition.date, `${where}.date`);
  if (fileName !== `${edition.date}.json`) fail(`${where} must be named ${edition.date}.json`);
  if (!Number.isInteger(edition.issue) || edition.issue < 1) fail(`${where}.issue must be an integer starting at 1`);
  const weekday = WEEKDAYS[date.getUTCDay()];
  if (edition.weekday !== weekday) fail(`${where}.weekday must be ${weekday} to match ${edition.date}`);
  if (edition.dateDisplay !== formatLong(edition.date)) {
    fail(`${where}.dateDisplay must be "${formatLong(edition.date)}"`);
  }
  str(edition, "dateShort", where);
  str(edition, "location", where);
  if (!Array.isArray(edition.ticker) || edition.ticker.length < 1) fail(`${where}.ticker must list at least one headline`);

  const top = edition.topStories;
  only(top, ["intro", "lead", "secondary", "more", "calendar"], `${where}.topStories`);
  str(top, "intro", `${where}.topStories`);
  const ids = new Set();
  story(top.lead, `${where}.topStories.lead`, { clock: true, ids });
  if (!Array.isArray(top.secondary)) fail(`${where}.topStories.secondary must be an array`);
  top.secondary.forEach((item, index) => story(item, `${where}.topStories.secondary[${index}]`, { ids }));
  if (!Array.isArray(top.more)) fail(`${where}.topStories.more must be an array`);
  top.more.forEach((item, index) => story(item, `${where}.topStories.more[${index}]`, { ids }));
  edition.ticker.forEach((item, index) => {
    const at = `${where}.ticker[${index}]`;
    only(item, ["text", "link"], at);
    str(item, "text", at);
    const href = str(item, "link", at);
    if (href.startsWith("#")) {
      if (!ids.has(href.slice(1))) fail(`${at}.link ${href} does not match a story id on this edition`);
    } else {
      httpsUrl(href, `${at}.link`);
    }
  });
  if (!Array.isArray(top.calendar)) fail(`${where}.topStories.calendar must be an array`);
  top.calendar.forEach((item, index) => {
    const at = `${where}.topStories.calendar[${index}]`;
    only(item, ["datetime", "label", "text", "link"], at);
    parseIso(item.datetime, `${at}.datetime`);
    str(item, "label", at);
    str(item, "text", at);
    link(item.link, `${at}.link`);
  });

  const deals = edition.deals;
  only(deals, ["intro", "items", "closest"], `${where}.deals`);
  str(deals, "intro", `${where}.deals`);
  if (!Array.isArray(deals.items) || deals.items.length < 1) fail(`${where}.deals.items must list at least one deal`);
  deals.items.forEach((item, index) => validateDeal(item, `${where}.deals.items[${index}]`));
  validateClosest(deals.closest, `${where}.deals.closest`);

  validateFood(edition.foodDay, `${where}.foodDay`);
  validateMunchies(edition.munchies, `${where}.munchies`);
  validatePicks(edition.picks, `${where}.picks`);
}

function validateDeal(item, where) {
  if (item.type === "gap") {
    only(item, ["type", "region", "name", "where", "body", "note"], where);
    ["region", "name", "where", "body", "note"].forEach((key) => str(item, key, where));
    return;
  }
  if (item.type !== undefined && item.type !== "deal") fail(`${where}.type must be "deal" or "gap"`);
  only(item, ["type", "region", "name", "where", "what", "details", "caveat", "expires", "expiresOn", "license", "licenseStatus", "checked", "link"], where);
  ["region", "name", "where", "what", "license", "checked"].forEach((key) => str(item, key, where));
  ["details", "caveat", "expires", "licenseStatus"].forEach((key) => optionalStr(item, key, where));
  if (item.expiresOn) parseIso(item.expiresOn, `${where}.expiresOn`);
  link(item.link, `${where}.link`);
}

function validateShopDeal(deal, where) {
  only(deal, ["what", "details", "expires", "expiresOn", "caveat", "checked", "link"], where);
  str(deal, "what", where);
  str(deal, "checked", where);
  ["details", "expires", "caveat"].forEach((key) => optionalStr(deal, key, where));
  if (deal.expiresOn) parseIso(deal.expiresOn, `${where}.expiresOn`);
  link(deal.link, `${where}.link`);
}

function validateClosest(closest, where) {
  only(closest, ["title", "intro", "shops"], where);
  str(closest, "title", where);
  str(closest, "intro", where);
  if (!Array.isArray(closest.shops) || closest.shops.length < 1) fail(`${where}.shops must list at least one shop`);
  closest.shops.forEach((shop, index) => {
    const at = `${where}.shops[${index}]`;
    only(shop, ["name", "city", "county", "address", "license", "checked", "link", "deal"], at);
    ["name", "city", "address", "license", "checked"].forEach((key) => str(shop, key, at));
    optionalStr(shop, "county", at);
    link(shop.link, `${at}.link`);
    if (shop.deal) validateShopDeal(shop.deal, `${at}.deal`);
  });
}

function validateFood(food, where) {
  only(food, ["intro", "datetime", "dateLabel", "weekday", "category", "categoryClass", "title", "body", "source", "also", "place"], where);
  str(food, "intro", where);
  const date = parseIso(food.datetime, `${where}.datetime`);
  str(food, "dateLabel", where);
  const weekday = WEEKDAYS[date.getUTCDay()];
  if (food.weekday !== weekday) fail(`${where}.weekday must be ${weekday} to match ${food.datetime}`);
  str(food, "category", where);
  if (!CATEGORIES.includes(food.categoryClass)) fail(`${where}.categoryClass must be one of: ${CATEGORIES.join(", ")}`);
  str(food, "title", where);
  str(food, "body", where);
  link(food.source, `${where}.source`);
  alsoLink(food.also, `${where}.also`);
  const place = food.place;
  only(place, ["area", "name", "address", "hours", "note", "link"], `${where}.place`);
  ["area", "name", "address", "hours", "note"].forEach((key) => str(place, key, `${where}.place`));
  link(place.link, `${where}.place.link`);
}

function validateMunchies(mun, where) {
  only(mun, ["intro", "places", "driveLead", "driveRest"], where);
  str(mun, "intro", where);
  str(mun, "driveLead", where);
  str(mun, "driveRest", where);
  if (!Array.isArray(mun.places) || mun.places.length < 1) fail(`${where}.places must list at least one place`);
  mun.places.forEach((place, index) => {
    const at = `${where}.places[${index}]`;
    only(place, ["area", "name", "address", "hours", "body", "link"], at);
    ["area", "name", "address", "hours", "body"].forEach((key) => str(place, key, at));
    link(place.link, `${at}.link`);
  });
}

function validatePicks(picks, where) {
  only(picks, ["intro", "items"], where);
  str(picks, "intro", where);
  if (!Array.isArray(picks.items) || picks.items.length < 1) fail(`${where}.items must list at least one pick`);
  picks.items.forEach((item, index) => {
    const at = `${where}.items[${index}]`;
    only(item, ["kind", "title", "body", "link", "also"], at);
    ["kind", "title", "body"].forEach((key) => str(item, key, at));
    link(item.link, `${at}.link`);
    alsoLink(item.also, `${at}.also`);
  });
}

function loadEditions() {
  const dir = path.join(ROOT, "content", "editions");
  if (!fs.existsSync(dir)) fail("Missing content/editions/");
  const files = fs.readdirSync(dir).filter((name) => name.endsWith(".json")).sort();
  if (!files.length) fail("content/editions/ has no edition JSON files");
  const editions = files.map((name) => {
    const edition = readJson(path.join(dir, name));
    validateEdition(edition, name);
    return edition;
  });
  const dates = new Set();
  const issues = new Set();
  for (const edition of editions) {
    if (dates.has(edition.date)) fail(`Two editions share the date ${edition.date}`);
    if (issues.has(edition.issue)) fail(`Two editions share issue number ${edition.issue}`);
    dates.add(edition.date);
    issues.add(edition.issue);
  }
  editions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return editions;
}

function loadStories() {
  const dir = path.join(ROOT, "content", "stories");
  if (!fs.existsSync(dir)) return [];
  const stories = [];
  for (const name of fs.readdirSync(dir).filter((item) => item.endsWith(".json")).sort()) {
    const where = `content/stories/${name}`;
    const story = readJson(path.join(dir, name));
    validateStoryFile(story, name, where);
    stories.push(story);
  }
  return sortStories(stories);
}

function sortStories(stories) {
  return stories.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (!!a.lead !== !!b.lead) return a.lead ? -1 : 1;
    return (a.position || 99) - (b.position || 99);
  });
}

function validateStoryFile(story, fileName, where) {
  only(story, ["date", "slug", "lead", "position", "category", "categoryClass", "source", "published", "headline", "dek", "body", "link", "also", "clock", "updated", "image"], where);
  parseIso(story.date, `${where}.date`);
  const slug = str(story, "slug", where);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) fail(`${where}.slug must be lowercase words separated by hyphens`);
  if (fileName !== `${story.date}-${slug}.json`) fail(`${where} must be named ${story.date}-${slug}.json`);
  if (story.lead !== undefined && typeof story.lead !== "boolean") fail(`${where}.lead must be true or false`);
  if (story.position !== undefined && (!Number.isInteger(story.position) || story.position < 1)) {
    fail(`${where}.position must be a positive integer`);
  }
  str(story, "category", where);
  const categoryClass = str(story, "categoryClass", where);
  if (!CATEGORIES.includes(categoryClass)) fail(`${where}.categoryClass must be one of: ${CATEGORIES.join(", ")}`);
  str(story, "source", where);
  str(story, "published", where);
  str(story, "headline", where);
  str(story, "dek", where);
  str(story, "body", where);
  link(story.link, `${where}.link`);
  alsoLink(story.also, `${where}.also`);
  if (story.clock) validateClock(story.clock, `${where}.clock`);
  if (story.image !== undefined) validateArticleImage(story.image, `${where}.image`);
  if (story.updated) {
    parseIso(story.updated, `${where}.updated`);
    if (story.updated < story.date) fail(`${where}.updated cannot be earlier than date`);
  }
  story.path = storyPath(story);
}

function storyPath(story) {
  const [year, month, day] = story.date.split("-");
  return `/news/${year}/${month}/${day}/${story.slug}/`;
}

function storyHref(story, prefix) {
  return `${prefix || ""}${storyPath(story).replace(/^\//, "")}`;
}


function isCultureLifestyleStory(story) {
  return CULTURE_LIFESTYLE_CLASSES.has(story.categoryClass);
}

function cultureLifestyleStories(stories) {
  return stories.filter(isCultureLifestyleStory);
}

function latestCultureLifestyle(culture, stories) {
  const items = [];
  for (const article of culture) {
    items.push({ date: article.date, title: article.title, dek: article.dek });
  }
  for (const story of cultureLifestyleStories(stories)) {
    items.push({ date: story.updated || story.date, title: story.headline, dek: story.dek });
  }
  items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return items[0] || null;
}

function pickLead(stories) {
  const flagged = stories.filter((story) => story.lead);
  if (!flagged.length) return stories[0];
  return sortStories(flagged)[0];
}

function todayIso() {
  // Pacific date, so a rebuild after 4 PM PT doesn't treat it as tomorrow and drop same-day deals.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function stillRunning(item, today) {
  return !(item && item.expiresOn && item.expiresOn < today);
}

function liveDeals(edition) {
  const today = todayIso();
  const copy = JSON.parse(JSON.stringify(edition));
  copy.deals.items = copy.deals.items.filter((item) => stillRunning(item, today));
  copy.deals.closest.shops = copy.deals.closest.shops.map((shop) => {
    if (shop.deal && !stillRunning(shop.deal, today)) {
      const next = Object.assign({}, shop);
      delete next.deal;
      return next;
    }
    return shop;
  });
  return copy;
}

const REVIEW_CATEGORIES = ["brand", "strain", "seed", "home-grow"];
const REVIEW_CATEGORY_LABEL = { brand: "Brand", strain: "Strain", seed: "Seed", "home-grow": "Home grow" };
const REVIEW_NOTICE = "Adults 21+ only. This is one person's session, not medical advice, and not a lab result. We don't sell cannabis. Never drive impaired. Laws vary; know the rules where you are.";
const RATING_KEYS = ["look", "nose", "flavor", "burn", "feel", "overall", "start", "vigor", "structure"];

function loadReviews(includeDrafts) {
  const dir = path.join(ROOT, "content", "reviews");
  if (!fs.existsSync(dir)) return [];
  const reviews = [];
  for (const name of fs.readdirSync(dir).filter((item) => item.endsWith(".json")).sort()) {
    const where = `content/reviews/${name}`;
    const review = readJson(path.join(dir, name));
    const draft = name.startsWith("_") || review.publish === false;
    if (draft && !includeDrafts) continue;
    validateReview(review, name, where);
    reviews.push(review);
  }
  reviews.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return reviews;
}

function reviewPath(review) {
  const [year, month, day] = review.date.split("-");
  return `/reviews/${year}/${month}/${day}/${review.slug}/`;
}

function validateReview(review, fileName, where) {
  only(review, ["publish", "title", "dek", "byline", "date", "slug", "section", "column", "category", "reader_review", "tags", "disclosure", "notice_21", "product", "rating", "body", "sources", "photos", "image"], where);
  str(review, "title", where);
  str(review, "dek", where);
  str(review, "byline", where);
  parseIso(review.date, `${where}.date`);
  const slug = str(review, "slug", where);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) fail(`${where}.slug must be lowercase words separated by hyphens`);
  const bare = fileName.replace(/^_/, "");
  if (bare !== `${review.date}-${slug}.json`) fail(`${where} must be named ${review.date}-${slug}.json`);
  if (review.column !== undefined && review.column !== "The Weekly Burn") fail(`${where}.column must be "The Weekly Burn"`);
  const category = str(review, "category", where);
  if (!REVIEW_CATEGORIES.includes(category)) fail(`${where}.category must be one of: ${REVIEW_CATEGORIES.join(", ")}`);
  if (review.reader_review !== undefined && typeof review.reader_review !== "boolean") fail(`${where}.reader_review must be true or false`);
  str(review, "disclosure", where);
  if (review.notice_21) str(review, "notice_21", where);
  if (!Array.isArray(review.body) || review.body.length < 1) fail(`${where}.body must list paragraphs`);
  review.body.forEach((block, index) => validateColumnBlock(block, `${where}.body[${index}]`));
  if (review.sources) {
    if (!Array.isArray(review.sources)) fail(`${where}.sources must be an array`);
    review.sources.forEach((source, index) => validateColumnSource(source, `${where}.sources[${index}]`));
  } else {
    review.sources = [];
  }
  if (review.product) validateReviewProduct(review.product, `${where}.product`);
  if (review.rating) validateReviewRating(review.rating, `${where}.rating`);
  if (review.photos !== undefined) validateReviewPhotos(review.photos, where);
  if (review.image !== undefined) validateArticleImage(review.image, `${where}.image`);
  review.path = reviewPath(review);
  review.column = "The Weekly Burn";
}

function validateReviewProduct(product, where) {
  only(product, ["name", "brand", "type", "lineage", "retailer", "retailer_city", "purchase_date", "price_paid", "package", "batch", "label_thc", "label_terpenes", "lab", "license", "license_checked"], where);
  Object.keys(product).forEach((key) => {
    if (product[key] !== undefined && product[key] !== "") str(product, key, where);
  });
}

function validateReviewPhotos(photos, where) {
  if (!Array.isArray(photos)) fail(`${where}.photos must be an array`);
  photos.forEach((photo, index) => {
    const at = `${where}.photos[${index}]`;
    if (!photo || typeof photo !== "object" || Array.isArray(photo)) fail(`${at} must be an object`);
    only(photo, ["image", "alt", "caption", "credit", "width", "height"], at);
    const image = str(photo, "image", at);
    if (!/^images\/[A-Za-z0-9][A-Za-z0-9._-]*\.(webp|jpe?g)$/.test(image)) {
      fail(`${at}.image must look like images/photo.webp or images/photo.jpg`);
    }
    const src = path.join(ROOT, "assets", image);
    if (!fs.existsSync(src)) fail(`${at}.image does not match a file at assets/${image}`);
    const bytes = fs.statSync(src).size;
    if (bytes > 300 * 1024) fail(`${at} image is ${bytes} bytes. Keep it under 300KB.`);
    str(photo, "alt", at);
    if (photo.caption !== undefined && photo.caption !== "") str(photo, "caption", at);
    if (photo.credit !== undefined && photo.credit !== "") str(photo, "credit", at);
    if (!Number.isInteger(photo.width) || photo.width < 1) fail(`${at}.width must be a positive integer`);
    if (!Number.isInteger(photo.height) || photo.height < 1) fail(`${at}.height must be a positive integer`);
    photo.src = src;
    photo.bytes = bytes;
  });
}

function validateReviewRating(rating, where) {
  only(rating, ["scale", "look", "nose", "flavor", "burn", "feel", "overall", "stage_label", "start", "vigor", "structure", "notes_to_date"], where);
  RATING_KEYS.forEach((key) => {
    const value = rating[key];
    if (value === undefined || value === null || value === "") return;
    if (typeof value !== "number" || value < 1 || value > 5) fail(`${where}.${key} must be a number from 1 to 5, or null`);
  });
  ["stage_label", "notes_to_date"].forEach((key) => {
    if (rating[key]) str(rating, key, where);
  });
}

function loadPotw() {
  const where = "content/picture-of-the-week.json";
  const potw = readJson(path.join(ROOT, where));
  only(potw, ["image", "alt", "title", "caption", "photographer", "photographerUrl", "sourceName", "sourceUrl", "license", "licenseUrl", "weekOf", "width", "height"], where);
  const image = str(potw, "image", where);
  if (!/^images\/[A-Za-z0-9][A-Za-z0-9._-]*\.(webp|jpe?g)$/.test(image)) {
    fail(`${where}.image must look like images/photo.webp or images/photo.jpg`);
  }
  const src = path.join(ROOT, "assets", image);
  if (!fs.existsSync(src)) fail(`${where}.image does not match a file at assets/${image}`);
  const bytes = fs.statSync(src).size;
  if (bytes > 300 * 1024) fail(`${where} image is ${bytes} bytes. Keep it under 300KB.`);
  ["alt", "title", "caption", "photographer", "sourceName", "license"].forEach((key) => str(potw, key, where));
  httpsUrl(str(potw, "sourceUrl", where), `${where}.sourceUrl`);
  httpsUrl(str(potw, "licenseUrl", where), `${where}.licenseUrl`);
  if (potw.photographerUrl) httpsUrl(potw.photographerUrl, `${where}.photographerUrl`);
  parseIso(potw.weekOf, `${where}.weekOf`);
  if (!Number.isInteger(potw.width) || potw.width < 1) fail(`${where}.width must be a positive integer`);
  if (!Number.isInteger(potw.height) || potw.height < 1) fail(`${where}.height must be a positive integer`);
  potw.bytes = bytes;
  potw.src = src;
  return potw;
}

function formatMonth(value, where) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) fail(`${where} must be YYYY-MM`);
  const month = Number(value.slice(5));
  const year = Number(value.slice(0, 4));
  if (month < 1 || month > 12) fail(`${where} is not a real month`);
  return `${MONTHS[month - 1]} ${year}`;
}

function rejectPrices(value, where) {
  if (typeof value === "string" && /\$\s*\d/.test(value)) fail(`${where} must not include a price`);
  if (Array.isArray(value)) value.forEach((item, index) => rejectPrices(item, `${where}[${index}]`));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) rejectPrices(item, `${where}.${key}`);
  }
}

function validateStrainPhoto(photo, at, { restrictKeys } = {}) {
  if (!photo || typeof photo !== "object" || Array.isArray(photo)) fail(`${at} must be an object`);
  if (restrictKeys) only(photo, ["image", "alt", "width", "height"], at);
  const image = str(photo, "image", at);
  if (!/^images\/[A-Za-z0-9][A-Za-z0-9._-]*\.(webp|jpe?g)$/.test(image)) {
    fail(`${at}.image must be a local images/ file, not a remote URL`);
  }
  const src = path.join(ROOT, "assets", image);
  if (!fs.existsSync(src)) fail(`${at}.image does not match a file at assets/${image}`);
  const bytes = fs.statSync(src).size;
  if (bytes > 300 * 1024) fail(`${at} image is ${bytes} bytes. Keep it under 300KB.`);
  str(photo, "alt", at);
  if (!Number.isInteger(photo.width) || photo.width < 1) fail(`${at}.width must be a positive integer`);
  if (!Number.isInteger(photo.height) || photo.height < 1) fail(`${at}.height must be a positive integer`);
  photo.src = src;
  photo.bytes = bytes;
}

function loadStrain() {
  const where = "content/strain-of-the-month.json";
  const strain = readJson(path.join(ROOT, where));
  only(strain, ["month", "strain", "breeder", "lineage", "type", "flowering", "yield", "terpenes", "effect", "blurb", "ownerNote", "buy", "source", "image", "alt", "width", "height", "photos", "photoCredit", "og"], where);
  formatMonth(strain.month, `${where}.month`);
  ["strain", "breeder", "lineage", "type", "flowering", "yield", "terpenes", "effect", "blurb"].forEach((key) => str(strain, key, where));
  only(strain.ownerNote, ["attribution", "text"], `${where}.ownerNote`);
  str(strain.ownerNote, "attribution", `${where}.ownerNote`);
  str(strain.ownerNote, "text", `${where}.ownerNote`);
  link(strain.buy, `${where}.buy`);
  link(strain.source, `${where}.source`);
  if (strain.image) validateStrainPhoto(strain, where);
  if (strain.photos !== undefined) {
    if (!Array.isArray(strain.photos) || !strain.photos.length) fail(`${where}.photos must be a non-empty array`);
    strain.photos.forEach((photo, index) => validateStrainPhoto(photo, `${where}.photos[${index}]`, { restrictKeys: true }));
  }
  if (strain.photoCredit !== undefined) {
    only(strain.photoCredit, ["text", "href"], `${where}.photoCredit`);
    str(strain.photoCredit, "text", `${where}.photoCredit`);
    if (!/^https:\/\//.test(strain.photoCredit.href)) fail(`${where}.photoCredit.href must be an https link`);
  }
  if (strain.og !== undefined) {
    const at = `${where}.og`;
    only(strain.og, ["image", "alt", "width", "height"], at);
    const image = str(strain.og, "image", at);
    if (!/^images\/[A-Za-z0-9][A-Za-z0-9._-]*\.jpe?g$/.test(image)) fail(`${at}.image must be a local images/ JPEG`);
    const src = path.join(ROOT, "assets", image);
    if (!fs.existsSync(src)) fail(`${at}.image does not match a file at assets/${image}`);
    const bytes = fs.statSync(src).size;
    if (bytes > 300 * 1024) fail(`${at} image is ${bytes} bytes. Keep it under 300KB.`);
    str(strain.og, "alt", at);
    if (strain.og.width !== 1200 || strain.og.height !== 630) fail(`${at} must be 1200x630`);
    strain.og.src = src;
    strain.og.bytes = bytes;
  }
  rejectPrices(strain, where);
  return strain;
}

function richText(text) {
  const re = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
  let out = "";
  let last = 0;
  let match;
  while ((match = re.exec(text))) {
    out += inline(text.slice(last, match.index));
    out += extLink(match[2], match[1]);
    last = match.index + match[0].length;
  }
  out += inline(text.slice(last));
  return out;
}

function xIntent(url, text) {
  return "https://twitter.com/intent/tweet?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(text);
}

function plain(text) {
  return String(text || "").replace(/\*([^*]+)\*/g, "$1").replace(/\s+/g, " ").trim();
}

function clip(text, max = 220) {
  const clean = plain(text);
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

function nthSunday(year, monthIndex, n) {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  return 1 + ((7 - first.getUTCDay()) % 7) + (n - 1) * 7;
}

function pacificOffset(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  const start = nthSunday(year, 2, 2);
  const end = nthSunday(year, 10, 1);
  const dst = (month > 3 && month < 11) || (month === 3 && day >= start) || (month === 11 && day < end);
  return dst ? "-07:00" : "-08:00";
}

function publishedStamp(iso) {
  return `${iso}T08:00:00${pacificOffset(iso)}`;
}

function rfc822(iso) {
  return new Date(publishedStamp(iso)).toUTCString();
}

function xmlEscape(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function jsonLdScript(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

function newsArticleLd({ headline, description, url, date, modified, author, image }) {
  return {
    "@type": "NewsArticle",
    headline,
    description: clip(description),
    datePublished: publishedStamp(date),
    dateModified: publishedStamp(modified || date),
    author: { "@type": "Organization", name: author },
    publisher: {
      "@type": "Organization",
      name: "The Stoner Post",
      url: `${ORIGIN}/`,
      logo: { "@type": "ImageObject", url: `${ORIGIN}/icon-512.png`, width: 512, height: 512 },
    },
    inLanguage: "en-US",
    isAccessibleForFree: true,
    mainEntityOfPage: url,
    image: image ? [`${ORIGIN}/${image.image}`, `${ORIGIN}/${image.og}`] : [`${ORIGIN}/${DEFAULT_OG}`],
  };
}

function loadColumns(folder, byline, includeDrafts) {
  const dir = path.join(ROOT, "content", folder);
  if (!fs.existsSync(dir)) return [];
  const articles = [];
  for (const name of fs.readdirSync(dir).filter((item) => item.endsWith(".json")).sort()) {
    const where = `content/${folder}/${name}`;
    const article = readJson(path.join(dir, name));
    const draft = name.startsWith("_") || article.publish === false;
    if (draft && !includeDrafts) continue;
    validateColumn(article, name, where, byline, folder);
    articles.push(article);
  }
  articles.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return articles;
}

function validateColumn(article, fileName, where, byline, folder) {
  only(article, ["publish", "title", "dek", "byline", "date", "slug", "tags", "body", "sources", "image"], where);
  str(article, "title", where);
  str(article, "dek", where);
  if (article.byline !== byline) fail(`${where}.byline must be "${byline}"`);
  parseIso(article.date, `${where}.date`);
  const slug = str(article, "slug", where);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) fail(`${where}.slug must be lowercase words separated by hyphens`);
  const expected = `${article.publish === false || fileName.startsWith("_") ? "_" : ""}${article.date}-${slug}.json`;
  const bare = fileName.replace(/^_/, "");
  if (bare !== `${article.date}-${slug}.json` && fileName !== expected) {
    fail(`${where} must be named _${article.date}-${slug}.json or ${article.date}-${slug}.json`);
  }
  if (!Array.isArray(article.tags)) fail(`${where}.tags must be an array`);
  article.tags.forEach((tag, index) => {
    if (typeof tag !== "string" || !tag.trim()) fail(`${where}.tags[${index}] must be a non-empty string`);
  });
  if (!Array.isArray(article.body) || article.body.length < 1) fail(`${where}.body must be an array of paragraphs`);
  article.body.forEach((block, index) => validateColumnBlock(block, `${where}.body[${index}]`));
  if (!Array.isArray(article.sources)) fail(`${where}.sources must be an array`);
  article.sources.forEach((source, index) => validateColumnSource(source, `${where}.sources[${index}]`));
  if (article.image !== undefined) validateArticleImage(article.image, `${where}.image`);
  article.path = `/${folder}/${slug}/`;
}

function validateColumnBlock(block, where) {
  if (typeof block === "string") {
    if (!block.trim()) fail(`${where} must be a non-empty string`);
    return;
  }
  only(block, ["type", "html"], where);
  const type = str(block, "type", where);
  if (!["p", "h2", "h3", "ul"].includes(type)) fail(`${where}.type must be p, h2, h3, or ul`);
  assertColumnHtml(str(block, "html", where), where);
}

function assertColumnHtml(html, where) {
  if (/<\s*script|<\s*iframe|javascript:|on[a-z]+\s*=/i.test(html)) fail(`${where}.html has a disallowed tag or attribute`);
  for (const tag of html.match(/<\/?\s*([a-z0-9]+)/gi) || []) {
    const name = tag.replace(/<\/?\s*/, "").toLowerCase();
    if (!["a", "em", "strong", "li", "br"].includes(name)) fail(`${where}.html uses a <${name}> tag this build does not allow`);
  }
  for (const raw of html.match(/href\s*=\s*"[^"]*"/gi) || []) {
    const href = raw.replace(/^href\s*=\s*"/i, "").replace(/"$/, "");
    if (/^https:\/\//i.test(href)) continue;
    if (/^(?:\.\.\/)+#[a-z0-9-]+$/.test(href) || /^#[a-z0-9-]+$/.test(href)) continue;
    fail(`${where}.html link must be an https URL or an on-site anchor: ${href}`);
  }
}

function validateColumnSource(source, where) {
  if (source && source.href) {
    link(source, where);
    return;
  }
  only(source, ["title", "outlet", "url", "date"], where);
  httpsUrl(str(source, "url", where), `${where}.url`);
  str(source, "title", where);
  str(source, "outlet", where);
  if (source.date === undefined || source.date === "") return;
  parseIso(source.date, `${where}.date`);
}

function renderColumnBlock(block) {
  if (typeof block === "string") return `<p>${richText(block)}</p>`;
  const html = block.html;
  if (block.type === "ul") return `<ul>${html}</ul>`;
  if (block.type === "h2" || block.type === "h3") return `<${block.type}>${html}</${block.type}>`;
  return `<p>${html}</p>`;
}

function renderColumnSource(source) {
  if (source.href) return `<li>${extLink(source.href, source.label)}</li>`;
  const when = source.date ? ` · <time datetime="${esc(source.date)}">${esc(formatLong(source.date))}</time>` : "";
  return `<li>${extLink(source.url, source.title)} — ${esc(source.outlet)}${when}</li>`;
}

function loadRecipe() {
  const where = "content/recipe-of-the-week.json";
  const recipe = readJson(path.join(ROOT, where));
  only(recipe, ["weekOf", "title", "intro", "parts", "adaptedFrom"], where);
  parseIso(recipe.weekOf, `${where}.weekOf`);
  str(recipe, "title", where);
  str(recipe, "intro", where);
  if (!Array.isArray(recipe.parts) || recipe.parts.length < 1) fail(`${where}.parts must list at least one part`);
  recipe.parts.forEach((part, index) => {
    const at = `${where}.parts[${index}]`;
    only(part, ["name", "note", "pan", "bake", "yield", "ingredients", "steps"], at);
    str(part, "name", at);
    ["note", "pan", "bake", "yield"].forEach((key) => optionalStr(part, key, at));
    if (!Array.isArray(part.ingredients) || part.ingredients.length < 1) fail(`${at}.ingredients must list amounts`);
    part.ingredients.forEach((item, itemIndex) => {
      if (typeof item !== "string" || !item.trim()) fail(`${at}.ingredients[${itemIndex}] must be a non-empty string`);
    });
    if (!Array.isArray(part.steps) || part.steps.length < 1) fail(`${at}.steps must be numbered in order`);
    part.steps.forEach((item, itemIndex) => {
      if (typeof item !== "string" || !item.trim()) fail(`${at}.steps[${itemIndex}] must be a non-empty string`);
    });
  });
  if (recipe.adaptedFrom) link(recipe.adaptedFrom, `${where}.adaptedFrom`);
  const flat = JSON.stringify(recipe);
  if (/\$\s*\d/.test(flat)) fail(`${where} must not include a price`);
  if (/\d+\s*mg\b/i.test(flat)) fail(`${where} must not invent a milligram dose`);
  return recipe;
}

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inline(value) {
  const text = String(value);
  const re = /\*([^*]+)\*/g;
  let out = "";
  let last = 0;
  let match;
  while ((match = re.exec(text))) {
    out += esc(text.slice(last, match.index));
    out += `<em>${esc(match[1])}</em>`;
    last = match.index + match[0].length;
  }
  out += esc(text.slice(last));
  return out;
}

function paragraphs(value) {
  return String(value)
    .split(/\n\n+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => `<p>${inline(part)}</p>`)
    .join("\n        ");
}

function extLink(href, label, className) {
  const cls = className ? ` class="${className}"` : "";
  return `<a${cls} href="${esc(href)}" rel="noopener" target="_blank">${esc(label)}</a>`;
}

function alsoHtml(also, { lead = false } = {}) {
  if (!also) return "";
  const prefix = also.prefix ? ` ${also.prefix}` : "";
  const style = lead ? ` style="color:#d6d2c3"` : "";
  return `<span class="src2"> ·${prefix} <a href="${esc(also.href)}" rel="noopener" target="_blank"${style}>${esc(also.label)}</a></span>`;
}

function pad(issue) {
  return String(issue).padStart(3, "0");
}

function partial(name) {
  return fs.readFileSync(path.join(__dirname, "partials", name), "utf8").trim();
}

function renderClock(clock) {
  if (!clock) return "";
  const sources = clock.sources.map((source) => extLink(source.href, source.label)).join(" · ");
  const action = clock.action
    ? `\n        <p class="cd-action">${extLink(clock.action.href, clock.action.label, "src")}</p>`
    : "";
  return `<div class="clock" data-until="${esc(clock.until)}" aria-live="polite">
        <div class="cd-live" hidden>
          <span class="unit"><span class="n" data-cd="days">0</span><span class="u">days</span></span>
          <span class="unit"><span class="n" data-cd="hours">0</span><span class="u">hours</span></span>
        </div>
        <p class="cd-fallback">${esc(clock.fallback)}</p>
        <p class="cd-after" hidden>${esc(clock.after)}</p>
      </div>
      <div class="cd-note">
        <p>${inline(clock.explain)}</p>
        <p class="cd-sources">${sources}</p>${action}
      </div>`;
}

function renderStory(storyItem, isLead, desk) {
  const clock = isLead ? renderClock(storyItem.clock) : "";
  const extra = alsoHtml(storyItem.also, { lead: isLead });
  const idAttr = storyItem.id ? ` id="${esc(storyItem.id)}"` : "";
  const headline = storyItem.href
    ? `<a href="${esc(storyItem.href)}">${inline(storyItem.headline)}</a>`
    : inline(storyItem.headline);
  const updated = storyItem.updated
    ? ` · Updated <time datetime="${esc(storyItem.updated)}">${esc(formatLong(storyItem.updated))}</time>`
    : "";
  const byline = desk
    ? `<p class="byline">By ${esc(desk.name)} · <time datetime="${esc(desk.date)}">${esc(desk.dateDisplay || formatLong(desk.date))}</time>${updated}</p>`
    : "";
  const hero = storyItem.image && storyItem.imgPrefix !== undefined ? renderHero(storyItem.image, storyItem.imgPrefix, { eager: isLead }) : "";
  return `<article class="${isLead ? "story big" : "card story"}"${idAttr}>
        ${hero}
        <span class="cat ${esc(storyItem.categoryClass)}">${esc(storyItem.category)}</span>
        <p class="meta"><b>${esc(storyItem.source)}</b> · ${esc(storyItem.published)}</p>
        ${byline}
        <h3>${headline}</h3>
        ${!isLead && storyItem.dek && storyItem.dek !== storyItem.body ? `<p class="dek">${inline(storyItem.dek)}</p>` : ""}
        ${paragraphs(storyItem.body)}
        ${extLink(storyItem.link.href, storyItem.link.label, "src")}
        ${extra}${clock}
      </article>`;
}

function renderCalendar(items) {
  if (!items.length) return "";
  const lis = items.map((item) => `<li><time datetime="${esc(item.datetime)}">${esc(item.label)}</time><span>${inline(item.text)} ${extLink(item.link.href, item.link.label)}</span></li>`).join("\n        ");
  return `<aside class="cal" aria-labelledby="cal-h">
      <h3 id="cal-h">Mark Your Calendar</h3>
      <ul>
        ${lis}
      </ul>
    </aside>`;
}

function renderTopStories(edition) {
  const top = edition.topStories;
  const stack = top.secondary.length
    ? `<div class="stack">\n        ${top.secondary.map((item) => renderStory(item, false)).join("\n        ")}\n      </div>`
    : "";
  const more = top.more.length
    ? `<div class="grid3">\n      ${top.more.map((item) => renderStory(item, false)).join("\n      ")}\n    </div>`
    : "";
  return `<section class="sec" id="top-stories" aria-labelledby="h-top">
    <div class="sec-h"><h2 id="h-top">Top Stories</h2><p>${esc(top.intro)}</p></div>
    <div class="lead">
      ${renderStory(top.lead, true)}
      ${stack}
    </div>
    ${more}
    ${renderCalendar(top.calendar)}
  </section>`;
}

function renderDeal(item) {
  if (item.type === "gap") {
    return `<article class="card deal gapcard">
        <span class="rg">${esc(item.region)}</span>
        <h3>${esc(item.name)}</h3>
        <p class="where">${esc(item.where)}</p>
        <p>${inline(item.body)}</p>
        <p class="where">${esc(item.note)}</p>
      </article>`;
  }
  const details = item.details ? `\n          <small>${inline(item.details)}</small>` : "";
  const caveat = item.caveat ? `\n        <p class="caveat">${inline(item.caveat)}</p>` : "";
  const expires = item.expires ? `\n          <dt>Expires</dt><dd>${inline(item.expires)}</dd>` : "";
  const status = item.licenseStatus || "DCC: Active";
  return `<article class="card deal">
        <span class="rg">${esc(item.region)}</span>
        <h3>${esc(item.name)}</h3>
        <p class="where">${esc(item.where)}</p>
        <p class="what">${inline(item.what)}${details}</p>${caveat}
        <dl>${expires}
          <dt>License</dt><dd><span class="ok">${esc(status)}</span> ${inline(item.license)}</dd>
        </dl>
        <div class="foot"><span class="chk">${esc(item.checked)}</span>${extLink(item.link.href, item.link.label, "src")}</div>
      </article>`;
}

function renderShop(shop) {
  const county = shop.county ? ` · ${esc(shop.county)}` : "";
  const deal = shop.deal
    ? `<p class="what">${inline(shop.deal.what)}${shop.deal.details ? `\n          <small>${inline(shop.deal.details)}</small>` : ""}</p>${shop.deal.caveat ? `\n        <p class="caveat">${inline(shop.deal.caveat)}</p>` : ""}
        <dl>${shop.deal.expires ? `\n          <dt>Expires</dt><dd>${inline(shop.deal.expires)}</dd>` : ""}
          <dt>License</dt><dd><span class="ok">DCC: Active</span> ${inline(shop.license)}</dd>
        </dl>
        <div class="foot"><span class="chk">${esc(shop.deal.checked)}</span>${extLink(shop.deal.link.href, shop.deal.link.label, "src")}</div>`
    : `<p class="nodeal">No deal listed on the shop's own site today.</p>
        <dl>
          <dt>License</dt><dd><span class="ok">DCC: Active</span> ${inline(shop.license)}</dd>
        </dl>
        <div class="foot"><span class="chk">${esc(shop.checked)}</span>${extLink(shop.link.href, shop.link.label, "src")}</div>`;
  const siteLink = shop.deal ? `<p class="sitelink">${extLink(shop.link.href, shop.link.label, "src")}</p>` : "";
  return `<article class="card deal local">
        <span class="rg">${esc(shop.city)}${county}</span>
        <h3>${esc(shop.name)}</h3>
        <p class="where">${esc(shop.address)}</p>
        ${deal}
        ${siteLink}
      </article>`;
}

function renderDeals(edition) {
  const closest = edition.deals.closest;
  return `<section class="sec" id="deals" aria-labelledby="h-deals">
    <div class="sec-h"><h2 id="h-deals">SoCal Deals</h2><p>${esc(edition.deals.intro)}</p></div>
    <div class="grid3">
      ${edition.deals.items.map(renderDeal).join("\n      ")}
    </div>
    <div class="closest">
      <h3 id="closest-h">${esc(closest.title)}</h3>
      <p>${esc(closest.intro)}</p>
      <div class="grid3">
        ${closest.shops.map(renderShop).join("\n        ")}
      </div>
    </div>
  </section>`;
}

function renderFood(food, sectionId) {
  const extra = food.also ? ` ${alsoHtml(food.also)}` : "";
  const id = sectionId || "food-day";
  return `<section class="sec" id="${esc(id)}" aria-labelledby="h-${esc(id)}">
    <div class="sec-h"><h2 id="h-${esc(id)}">National Food Day</h2><p>${esc(food.intro)}</p></div>
    <article class="foodday">
      <div class="foodday-when">
        <time datetime="${esc(food.datetime)}">${esc(food.dateLabel)}</time>
        <span>${esc(food.weekday)}</span>
      </div>
      <div class="foodday-main">
        <span class="cat ${esc(food.categoryClass)}">${esc(food.category)}</span>
        <h3>${esc(food.title)}</h3>
        ${paragraphs(food.body)}
        <p class="meta"><b>Source:</b> ${extLink(food.source.href, food.source.label, "src")}${extra}</p>
      </div>
      <div class="foodday-place">
        <span class="area">${esc(food.place.area)}</span>
        <h3>${esc(food.place.name)}</h3>
        <p class="addr">${esc(food.place.address)}</p>
        <p class="hrs">${esc(food.place.hours)}</p>
        <p>${inline(food.place.note)}</p>
        ${extLink(food.place.link.href, food.place.link.label, "src")}
      </div>
    </article>
  </section>`;
}

function renderMunchies(mun, sectionId) {
  const id = sectionId || "munchies";
  const cards = mun.places.map((place) => `<article class="card">
        <span class="area">${esc(place.area)}</span>
        <h3>${esc(place.name)}</h3>
        <p class="addr">${esc(place.address)}</p>
        <p class="hrs">${esc(place.hours)}</p>
        <p>${inline(place.body)}</p>
        ${extLink(place.link.href, place.link.label, "src")}
      </article>`).join("\n      ");
  return `<section class="sec" id="${esc(id)}" aria-labelledby="h-${esc(id)}">
    <div class="sec-h"><h2 id="h-${esc(id)}">Munchies</h2><p>${esc(mun.intro)}</p></div>
    <div class="mun">
      ${cards}
    </div>
    <p class="dd"><b>${esc(mun.driveLead)}</b> ${esc(mun.driveRest)}</p>
  </section>`;
}

function renderPick(item) {
  const extra = item.also ? `\n        ${alsoHtml(item.also)}` : "";
  return `<article class="card pick">
        <span class="kind">${esc(item.kind)}</span>
        <h3>${inline(item.title)}</h3>
        ${paragraphs(item.body)}
        ${extLink(item.link.href, item.link.label, "src")}${extra}
      </article>`;
}

function renderPicks(edition, sectionId) {
  const id = sectionId || "picks";
  return `<section class="sec" id="${esc(id)}" aria-labelledby="h-${esc(id)}">
    <div class="sec-h"><h2 id="h-${esc(id)}">Picks</h2><p>${esc(edition.picks.intro)}</p></div>
    <div class="grid3">
      ${edition.picks.items.map(renderPick).join("\n      ")}
    </div>
  </section>`;
}

function renderPicture(potw, prefix) {
  const who = potw.photographerUrl
    ? extLink(potw.photographerUrl, potw.photographer)
    : esc(potw.photographer);
  const credit = `Photo by ${who} · ${extLink(potw.sourceUrl, potw.sourceName)} · ${extLink(potw.licenseUrl, potw.license)}`;
  return `<section class="sec" id="picture" aria-labelledby="h-pic">
    <div class="sec-h"><h2 id="h-pic">Picture of the Week</h2><p>A photograph for the week, shown on every edition until the next one. Not a paid placement.</p></div>
    <div class="potw">
      <figure class="potw-photo">
        <img src="${esc(prefix + potw.image)}" alt="${esc(potw.alt)}" width="${potw.width}" height="${potw.height}">
        <figcaption>${credit}</figcaption>
      </figure>
      <div class="potw-copy">
        <p class="week">Week of ${esc(formatLong(potw.weekOf))}</p>
        <h3>${inline(potw.title)}</h3>
        <p>${inline(potw.caption)}</p>
      </div>
      <aside class="submit-shot">
        <div class="submit-copy">
          <h3 id="submit-h">Submit your shot</h3>
          <p>Send a photo for a future Picture of the Week. A person reads it. No account, no tracker.</p>
          <ul>
            <li>You must be 21 or older.</li>
            <li>The photo must be your own.</li>
            <li>Submitting gives The Stoner Post permission to publish it with credit.</li>
            <li>No identifiable people without their consent.</li>
            <li>Nothing illegal under California law.</li>
          </ul>
        </div>
        <a class="shot-btn" id="shot-open" href="${esc(shotMailto())}">
          <span class="shot-kicker">Submit your shot</span>
          <span class="shot-label">Get your pic on The Stoner Post</span>
        </a>
      </aside>
    </div>
    <dialog id="shot-dialog" aria-labelledby="shot-dialog-h">
      <form id="shot-form" class="upload-form" data-endpoint="${esc(SITE.submitEndpoint)}" method="post" action="#shot-form">
        <input type="hidden" name="kind" value="photo">
        <h3 id="shot-dialog-h">Get your pic on The Stoner Post</h3>
        <p class="shot-lead">Choose a photo. On a phone, that opens the camera roll or the camera.</p>
        <div class="shot-fields">
          <label class="file-btn">Choose photo
            <input type="file" name="photo" accept="image/*" required>
          </label>
          <img id="shot-preview" data-preview alt="" hidden>
          <label>Name / credit <input name="credit" autocomplete="name"></label>
          <label>City <input name="city" autocomplete="address-level2"></label>
          <label>Caption <textarea name="caption" rows="3"></textarea></label>
          <label class="hp">Company <input name="company" tabindex="-1" autocomplete="off"></label>
          <label class="check"><input type="checkbox" name="age21" value="yes" required> I'm 21+</label>
          <label class="check"><input type="checkbox" name="permission" value="yes" required> I took this photo and The Stoner Post may publish it with credit</label>
        </div>
        <p id="shot-status" data-status role="status"></p>
        <div class="shot-actions">
          <button type="submit" class="shot-send">Send</button>
          <button type="button" class="shot-cancel" id="shot-close">Close</button>
        </div>
        <p class="shot-fallback" id="shot-fallback" data-fallback hidden><a class="shot-mail" id="shot-mail" data-mail href="${esc(shotMailto())}">Email it instead</a></p>
      </form>
    </dialog>
  </section>`;
}

function renderStrainPhotos(strain, prefix) {
  const photos = Array.isArray(strain.photos) && strain.photos.length
    ? strain.photos
    : (strain.image ? [{ image: strain.image, alt: strain.alt, width: strain.width, height: strain.height }] : []);
  if (!photos.length) return "";
  const credit = strain.photoCredit
    ? `<p class="strain-photo-credit"><a href="${esc(strain.photoCredit.href)}" rel="noopener" target="_blank">${esc(strain.photoCredit.text)}</a></p>`
    : "";
  const fig = (photo, extraClass, eager) => {
    const load = eager ? ' fetchpriority="high"' : ' loading="lazy"';
    return `<figure class="strain-photo${extraClass}"><img src="${esc(prefix + photo.image)}" alt="${esc(photo.alt)}" width="${photo.width}" height="${photo.height}"${load} decoding="async"></figure>`;
  };
  const rest = photos.slice(1);
  const gallery = rest.length
    ? `<div class="strain-gallery">${rest.map((photo) => fig(photo, "", false)).join("")}</div>`
    : "";
  return `<div class="strain-photos">${fig(photos[0], " strain-photo-hero", true)}${gallery}${credit}</div>`;
}

function renderStrain(strain, prefix) {
  const image = renderStrainPhotos(strain, prefix);
  const rows = [
    ["Lineage", strain.lineage],
    ["Type", strain.type],
    ["Flowering", strain.flowering],
    ["Yield", strain.yield],
    ["Terpenes", strain.terpenes],
    ["Effect", strain.effect],
  ].map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${inline(value)}</dd></div>`).join("\n          ");
  return `<section class="sec" id="strain" aria-labelledby="h-strain">
    <div class="sec-h"><h2 id="h-strain">Strain of the Month</h2><p>Buyable genetics, one pick for the month, kept on every edition until the next one. Not a paid placement.</p></div>
    <article class="strain">
      <header class="strain-head">
        <p class="week">${esc(formatMonth(strain.month, "strain.month"))}</p>
        <h3>${esc(strain.strain)}</h3>
        <p class="strain-by">${esc(strain.breeder)}</p>
      </header>
      ${image}
      <div class="strain-copy">
        <p>${inline(strain.blurb)}</p>
        <aside class="owner-note">
          <p class="who">${esc(strain.ownerNote.attribution)}</p>
          <p>${inline(strain.ownerNote.text)}</p>
        </aside>
        <a class="strain-buy" href="${esc(strain.buy.href)}" rel="noopener" target="_blank">${esc(strain.buy.label)}</a>
        <p class="strain-source">Source: ${extLink(strain.source.href, strain.source.label)}</p>
        <p class="strain-law">For adults 21+. Check your state and local laws before buying seeds. California allows adults 21+ to grow up to six plants at home.</p>
      </div>
      <dl class="strain-specs">
          ${rows}
      </dl>
    </article>
  </section>`;
}

function renderRecipe(recipe) {
  const parts = recipe.parts.map((part) => {
    const facts = ["pan", "bake", "yield"].filter((key) => part[key]).map((key) => `<span><b>${esc(key === "yield" ? "Yield" : key === "bake" ? "Bake" : "Pan")}</b> ${esc(part[key])}</span>`).join("");
    const ingredients = part.ingredients.map((item) => `<li>${inline(item)}</li>`).join("");
    const steps = part.steps.map((item) => `<li>${inline(item)}</li>`).join("");
    const note = part.note ? `<p class="recipe-note">${inline(part.note)}</p>` : "";
    return `<article class="recipe-part">
        <h3>${esc(part.name)}</h3>
        ${note}
        ${facts ? `<p class="recipe-facts">${facts}</p>` : ""}
        <h4>Ingredients</h4>
        <ul>${ingredients}</ul>
        <h4>Steps</h4>
        <ol>${steps}</ol>
      </article>`;
  }).join("\n      ");
  const credit = recipe.adaptedFrom
    ? `<p class="recipe-credit">Adapted from ${extLink(recipe.adaptedFrom.href, recipe.adaptedFrom.label)}.</p>`
    : "";
  return `<section class="sec" id="recipe" aria-labelledby="h-recipe">
    <div class="sec-h"><h2 id="h-recipe">Infused Recipe of the Week</h2><p>One kitchen project for the week, kept on every edition until the next Monday. Not a paid placement.</p></div>
    <article class="recipe">
      <p class="week">Week of ${esc(formatLong(recipe.weekOf))}</p>
      <h3 class="recipe-title">${esc(recipe.title)}</h3>
      <p>${inline(recipe.intro)}</p>
      <p class="recipe-actions"><button type="button" class="print-recipe" id="print-recipe">Print recipe</button></p>
      <div class="recipe-parts">
      ${parts}
      </div>
      ${credit}
      <aside class="recipe-safe">
        <p><strong>Adults 21+ only, where legal.</strong> Potency varies a lot with flower and method, and The Stoner Post can't tell you the dose of your batch. Start low (a small piece), wait at least 2 hours before eating more, since edibles kick in slowly. Label them clearly and keep them away from kids and pets. Don't drive.</p>
      </aside>
      <p class="recipe-print-foot">The Stoner Post, thestonerpost.com</p>
    </article>
  </section>`;
}

function renderNav(prefix, { showArchive }) {
  const sections = [
    ["", "Front"],
    ["news/", "News"],
    ["deals/", "Deals"],
    ["munchies/", "Munchies"],
    ["culture/", CULTURE_LIFESTYLE_NAME],
    ["pop-culture/", "Pop Culture"],
    ["grow/", "Grow"],
    ["reviews/", "Reviews"],
    ["strains/", "Strains"],
    ["recipes/", "Recipes"],
    ["photos/", "Photos"],
    ["about/", "About"],
  ];
  const links = sections.map(([path, label]) => `<a href="${esc((prefix || "") + (path || (prefix ? "" : "./")))}">${label}</a>`);
  if (showArchive) links.push(`<a href="${esc(prefix + "archive/")}">Archive</a>`);
  return `<button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-menu">Menu</button>
  <nav class="main" id="site-menu" aria-label="Sections">
    ${links.join("\n    ")}
  </nav>`;
}

function shareIcon(name) {
  const icons = {
    x: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3.2 2.2 8 7.2 12.8 2.2l1 1L9 8.2l4.8 5-1 1L8 9.2l-4.8 5-1-1 4.8-5-4.8-5z"/></svg>',
    facebook: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M9.3 14.5V8.7h2l.3-2.4H9.3V4.9c0-.6.3-1.1 1.2-1.1h1.1V1.6h-1.5C8.1 1.6 6.7 2.8 6.7 4.8v1.5H5v2.4h1.7v5.8z"/></svg>',
    instagram: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M4.2 2.8h7.6A2 2 0 0 1 13.8 4.8v6.4A2 2 0 0 1 11.8 13.2H4.2A2 2 0 0 1 2.2 11.2V4.8A2 2 0 0 1 4.2 2.8zM8 5.55a2.45 2.45 0 1 0 0 4.9 2.45 2.45 0 0 0 0-4.9z"/><circle cx="11.3" cy="5.15" r=".7"/></svg>',
    share: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M10.2 4 6.3 6.2a2.5 2.5 0 0 1 0 3.6l3.9 2.2a2.4 2.4 0 1 1-.65 1.25L5.65 11.1a2.4 2.4 0 1 1 0-6.2l3.9-2.2A2.4 2.4 0 1 1 10.2 4z"/></svg>',
  };
  const svg = icons[name];
  if (!svg) fail(`Unknown share icon: ${name}`);
  return svg;
}

function pageUrl(urlPath) {
  const path = String(urlPath || "");
  return ORIGIN + (path.startsWith("/") ? path : `/${path}`);
}

function facebookShare(url) {
  return "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url);
}

function shareLink(prefix, urlPath, text) {
  const url = pageUrl(urlPath);
  const href = xIntent(url, text);
  const title = esc(plain(text));
  const shareUrl = esc(url);
  return `<p class="share-row"><a href="${esc(href)}">${shareIcon("x")}Share on X</a> <a href="${esc(facebookShare(url))}" rel="noopener" target="_blank">${shareIcon("facebook")}Share on Facebook</a> <button type="button" class="share-instagram" data-share-title="${title}" data-share-url="${shareUrl}">${shareIcon("instagram")}Share on Instagram</button> <button type="button" class="share-copy" hidden data-share-url="${shareUrl}">${shareIcon("share")}<span class="share-copy-label">Copy link</span></button> <span class="share-note" hidden aria-live="polite"></span></p>`;
}

function moduleCards(edition, { prefix, potw, strain, recipe, culture, grow, stories = [], reviews = [] }) {
  const latestMerged = latestCultureLifestyle(culture, stories);
  const latestGrow = grow[0];
  const latestPop = stories.find((story) => story.categoryClass === "pop");
  const latestReview = reviews[0];
  const cards = [
    [CULTURE_LIFESTYLE_NAME, latestMerged ? latestMerged.title : "The section starts when the desk files", latestMerged ? latestMerged.dek : "Culture columns, plus apparel, gear, munchies, energy drinks, games, and events. Nothing is up yet.", `${prefix}culture/`],
    ["Pop Culture", latestPop ? latestPop.headline : "Shows, movies, music", latestPop ? latestPop.dek : "Cannabis in the mainstream, with the source attached.", `${prefix}pop-culture/`],
    ["The Weekly Burn", latestReview ? latestReview.title : "Reviews by Sean Burns", latestReview ? latestReview.dek : "First-hand notes on brands, strains, seeds, and home-grow plants. Nothing filed yet.", `${prefix}reviews/`],
    ["Deals", "SoCal deals, closest to Temecula", edition.deals.intro, `${prefix}deals/`],
    ["Strain", strain.strain, strain.blurb, `${prefix}strains/`],
    ["Recipe", recipe.title, recipe.intro, `${prefix}recipes/`],
    ["Grow", latestGrow ? latestGrow.title : "Grow Tips", latestGrow ? latestGrow.dek : "Home-grow notes from The Stoner Post Grow Desk. Nothing filed yet.", `${prefix}grow/`],
    ["Picture of the Week", potw.title, potw.caption, `${prefix}photos/`],
    ["Picks", "From the latest edition", edition.picks.intro, `${prefix}strains/#picks`],
    ["Munchies", edition.munchies.places[0] ? edition.munchies.places[0].name : "Snack stops", edition.munchies.intro, `${prefix}munchies/`],
    ["Food day", edition.foodDay.title, edition.foodDay.intro, `${prefix}munchies/#food-day`],
  ];
  return cards.map(([kicker, title, dek, href]) => `<a class="tease" href="${esc(href)}"><span>${esc(kicker)}</span><strong>${inline(title)}</strong><span class="tease-dek">${inline(dek)}</span></a>`).join("\n      ");
}

function withHref(story, prefix) {
  return Object.assign({}, story, { href: storyHref(story, prefix), imgPrefix: prefix || "" });
}

function storyStamp(story) {
  if (story.updated) {
    return `Updated <time datetime="${esc(story.updated)}">${esc(formatLong(story.updated))}</time>`;
  }
  return `<time datetime="${esc(story.date)}">${esc(formatLong(story.date))}</time>`;
}

function renderRiverItem(story, prefix) {
  const text = `<span class="cat ${esc(story.categoryClass)}">${esc(story.category)}</span><strong>${inline(story.headline)}</strong><span class="river-dek">${inline(story.dek)}</span><span class="when">By The Stoner Post · ${storyStamp(story)}</span>`;
  if (story.image) return `<a class="river-item has-thumb" href="${esc(storyHref(story, prefix))}">${renderThumb(story.image, prefix)}<span class="river-text">${text}</span></a>`;
  return `<a class="river-item" href="${esc(storyHref(story, prefix))}">${text}</a>`;
}


let HOUSE_ADS = null;

function loadHouseAds() {
  if (HOUSE_ADS) return HOUSE_ADS;
  const file = path.join(ROOT, "content", "house-ads.json");
  const data = readJson(file);
  const where = "content/house-ads.json";
  only(data, ["kicker", "items", "placements"], where);
  const kicker = str(data, "kicker", where);
  if (!Array.isArray(data.items) || !data.items.length) fail(`${where}.items must list at least one product`);
  const ids = new Set();
  const items = data.items.map((item, index) => {
    const at = `${where}.items[${index}]`;
    only(item, ["id", "name", "blurb", "brand", "pool", "href", "cta", "icon", "iconWidth", "iconHeight", "art", "artWidth", "artHeight", "artAlt", "status"], at);
    const id = str(item, "id", at);
    if (ids.has(id)) fail(`${at}.id is duplicated`);
    ids.add(id);
    if (item.pool !== "live" && item.pool !== "coming") fail(`${at}.pool must be "live" or "coming"`);
    const href = httpsUrl(item.href, `${at}.href`);
    const icon = str(item, "icon", at);
    const art = str(item, "art", at);
    for (const rel of [icon, art]) {
      const abs = path.join(ROOT, "assets", rel);
      if (!fs.existsSync(abs)) fail(`${at} is missing asset ${rel}`);
    }
    if (!Number.isInteger(item.iconWidth) || !Number.isInteger(item.iconHeight) || item.iconWidth < 1 || item.iconHeight < 1) {
      fail(`${at} icon size must be a positive integer`);
    }
    if (!Number.isInteger(item.artWidth) || !Number.isInteger(item.artHeight) || item.artWidth < 1 || item.artHeight < 1) {
      fail(`${at} art size must be a positive integer`);
    }
    return {
      id,
      name: str(item, "name", at),
      blurb: str(item, "blurb", at),
      brand: str(item, "brand", at),
      pool: item.pool,
      href,
      cta: str(item, "cta", at),
      icon,
      iconWidth: item.iconWidth,
      iconHeight: item.iconHeight,
      art,
      artWidth: item.artWidth,
      artHeight: item.artHeight,
      artAlt: str(item, "artAlt", at),
      status: item.status === undefined ? "" : str(item, "status", at),
    };
  });
  only(data.placements, ["feed", "banner", "article", "footer"], `${where}.placements`);
  const placements = {};
  for (const key of ["feed", "banner", "article", "footer"]) {
    const at = `${where}.placements.${key}`;
    const placement = data.placements[key];
    only(placement, ["style", "pool"], at);
    const style = str(placement, "style", at);
    if (!["card", "banner", "strip"].includes(style)) fail(`${at}.style must be "card", "banner", or "strip"`);
    const pool = str(placement, "pool", at);
    const poolItems = pool === "all" ? items : items.filter((item) => item.pool === pool);
    if (!poolItems.length) fail(`${at} pool "${pool}" is empty`);
    placements[key] = { style, pool, items: poolItems };
  }
  HOUSE_ADS = { kicker, items, placements };
  return HOUSE_ADS;
}

function houseAsset(prefix, rel) {
  return esc((prefix || "") + rel);
}

function renderHouseAdItem(item, style, prefix, visible) {
  const hidden = visible ? "" : " hidden";
  const status = item.status ? `<span class="house-ad-status">${esc(item.status)}</span>` : "";
  const icon = `<img class="house-ad-icon" src="${houseAsset(prefix, item.icon)}" width="${item.iconWidth}" height="${item.iconHeight}" alt="" decoding="async">`;
  const art = `<figure class="house-ad-art"><img src="${houseAsset(prefix, item.art)}" width="${item.artWidth}" height="${item.artHeight}" alt="${esc(item.artAlt)}" decoding="async"></figure>`;
  const cta = `<a class="house-ad-cta" href="${esc(item.href)}" rel="noopener" target="_blank">${esc(item.cta)}<span class="sr-only"> (opens in a new tab)</span></a>`;
  const copy = `<div class="house-ad-copy">
      <p class="house-ad-brand">${esc(item.brand)}</p>
      ${status}
      <h3>${esc(item.name)}</h3>
      <p>${esc(item.blurb)}</p>
      ${style === "strip" ? "" : cta}
    </div>`;
  if (style === "banner") return `<div class="house-ad-item"${hidden}>${art}${copy}</div>`;
  if (style === "strip") return `<div class="house-ad-item"${hidden}>${icon}${copy}${cta}</div>`;
  return `<div class="house-ad-item"${hidden}>${icon}${copy}</div>`;
}

function renderHouseAd(placementId, prefix) {
  const ads = loadHouseAds();
  const placement = ads.placements[placementId];
  if (!placement) fail(`Unknown house-ad placement: ${placementId}`);
  const items = placement.items.map((item, index) => renderHouseAdItem(item, placement.style, prefix, index === 0)).join("\n    ");
  const inner = `<p class="house-ad-kicker">${esc(ads.kicker)}</p>
    ${items}`;
  if (placement.style === "strip") {
    return `<aside class="house-ad house-ad-strip" data-house-ad="${esc(placementId)}" aria-label="${esc(ads.kicker)}"><div class="wrap">${inner}</div></aside>`;
  }
  return `<aside class="house-ad house-ad-${esc(placement.style)} house-ad-place-${esc(placementId)}" data-house-ad="${esc(placementId)}" aria-label="${esc(ads.kicker)}">
    ${inner}
  </aside>`;
}

function renderRollingFront(stories, edition, ctx) {
  const { prefix } = ctx;
  const lead = pickLead(stories);
  const rest = stories.filter((story) => story.path !== lead.path);
  const secondary = rest.slice(0, 4);
  const shown = 1 + secondary.length;
  const room = Math.max(0, 30 - shown);
  const river = rest.slice(4, 4 + room);
  const more = rest.length > 4 + river.length;
  const heds = secondary.map((story) => `<a href="${esc(storyHref(story, prefix))}"><span class="cat ${esc(story.categoryClass)}">${esc(story.category)}</span><strong>${inline(story.headline)}</strong><span class="when">By The Stoner Post · ${storyStamp(story)}</span></a>`).join("\n      ");
  const riverHtml = river.map((story) => renderRiverItem(story, prefix)).join("\n      ");
  const moreLink = more ? `<p class="more-news"><a href="${esc(prefix)}news/">More news</a></p>` : "";
  const leadStory = withHref(lead, prefix);
  return `${partial("notice.html")}
  ${shareLink(prefix || "./", lead.path, lead.headline)}
  <section class="front-lead" aria-label="Lead story">
    ${renderStory(leadStory, true, { name: "The Stoner Post", date: lead.date, dateDisplay: formatLong(lead.date) })}
  </section>
  <section class="hed-grid" aria-label="Secondary stories">
      ${heds}
  </section>
  ${renderHouseAd("feed", prefix)}
  <section class="river" aria-label="Latest">
      ${riverHtml}
  </section>
  ${moreLink}
  ${renderHouseAd("banner", prefix)}
  ${renderSignup(prefix, "home")}
  <section class="tease-grid" aria-label="Sections">
      ${moduleCards(edition, ctx)}
  </section>`;
}

function editionStories(edition, stories) {
  const dated = stories.filter((story) => story.date === edition.date);
  if (dated.length) return sortStories(dated);
  const embedded = [edition.topStories.lead, ...edition.topStories.secondary, ...edition.topStories.more];
  return embedded.map((story, index) => Object.assign({}, story, {
    date: edition.date,
    slug: story.id || `story-${index}`,
    dek: story.body,
    position: index + 1,
    path: storyPath({ date: edition.date, slug: story.id || `story-${index}` }),
  }));
}

function renderRoundup(edition, stories, ctx) {
  const { prefix } = ctx;
  const day = editionStories(edition, stories);
  const lead = day[0];
  const rest = day.slice(1);
  const leadHtml = lead
    ? renderStory(withHref(lead, prefix), true, { name: "The Stoner Post", date: lead.date || edition.date, dateDisplay: formatLong(lead.date || edition.date) })
    : "";
  const cards = rest.map((story) => renderStory(withHref(story, prefix), false, { name: "The Stoner Post", date: story.date || edition.date, dateDisplay: formatLong(story.date || edition.date) })).join("\n");
  return `${partial("notice.html")}
  <p class="dek">Issue No. ${pad(edition.issue)} · ${esc(edition.dateDisplay)}. The stories from this day stay here. The front page keeps adding newer ones on top.</p>
  <section class="front-lead" aria-label="Lead story">
    ${leadHtml}
  </section>
  <section class="stack" aria-label="The rest of this edition">
    ${cards}
  </section>
  <section class="tease-grid" aria-label="Sections">
      ${moduleCards(edition, ctx)}
  </section>`;
}

function renderSignup(prefix, size) {
  const privacy = esc((prefix || "") + "privacy/");
  const title = size === "home" ? "Get The Stoner Post in your inbox" : "Newsletter";
  const id = size === "home" ? ` id="newsletter"` : "";
  return `<aside class="signup signup-${size}"${id} aria-label="Newsletter signup">
    <h2>${title}</h2>
    <p>${size === "home" ? "The day's stories, when there's something worth opening." : "One email. No account."}</p>
    ${KIT_SIGNUP}
    <p class="signup-guide">New: <a href="${esc(SHOP_GUIDE_URL)}" rel="noopener" target="_blank">free guide to 31 licensed shops near Temecula</a></p>
    <p class="signup-note">21+ only. Unsubscribe anytime. <a href="${privacy}">See our Privacy page.</a></p>
  </aside>`;
}

function renderStoryTicker(stories, prefix) {
  const items = stories.slice(0, 8).map((story) => ({ text: story.headline, link: storyHref(story, prefix) }));
  if (!items.length) return "";
  return renderTicker(items, prefix);
}

function renderTicker(items, prefix) {
  const hrefFor = (item) => (item.link.startsWith("#") ? `${prefix || ""}news/${item.link}` : item.link);
  const link = (item, hidden) => {
    const href = hrefFor(item);
    const extra = hidden ? ` aria-hidden="true" tabindex="-1"` : "";
    const external = /^https:\/\//.test(href) ? ` rel="noopener" target="_blank"` : "";
    return `<a href="${esc(href)}"${external}${extra}>${esc(item.text)}</a>`;
  };
  const first = items.map((item) => link(item, false)).join("\n    ");
  const copy = items.map((item) => link(item, true)).join("\n    ");
  return `<div class="ticker" aria-label="Headlines ticker">
  <div class="lbl">Today</div>
  <div class="track">
    ${first}
    ${copy}
  </div>
</div>`;
}

function renderDocument({ title, description, canonicalPath, prefix, topLeft, main, showArchive, archivePage, fine, jsonLd, ogType, ogImage, redirectTo }) {
  const homeHref = prefix || "./";
  const logoDark = esc((prefix || "") + "images/wordmark-compact-on-dark.svg");
  const logoLight = esc((prefix || "") + "images/wordmark-compact-on-light.svg");
  const logo = `<span class="wordmark-wrap"><img class="sp-logo sp-logo-dark" src="${logoDark}" width="232" height="58" alt="The Stoner Post"><img class="sp-logo sp-logo-light" src="${logoLight}" width="232" height="58" alt="The Stoner Post"></span>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="robots" content="max-image-preview:large">
<meta name="theme-color" content="#0f1115">
${partial("theme-head.html")}
<title>${esc(title)}</title>
<meta name="description" content="${esc(clip(description, 160))}">
<link rel="canonical" href="${esc(ORIGIN + canonicalPath)}">${redirectTo ? `
<meta http-equiv="refresh" content="0;url=${esc(redirectTo)}">
<script>location.replace(${JSON.stringify(redirectTo)});</script>` : ""}
<link rel="icon" href="${esc(ORIGIN + "/favicon.svg")}" type="image/svg+xml">
<link rel="icon" href="${esc(ORIGIN + "/favicon.ico")}" sizes="48x48">
<link rel="icon" href="${esc(ORIGIN + "/favicon-32.png")}" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="${esc(ORIGIN + "/apple-touch-icon.png")}">
<link rel="manifest" href="${esc(ORIGIN + "/site.webmanifest")}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(clip(description, 200))}">
<meta property="og:url" content="${esc(ORIGIN + canonicalPath)}">
<meta property="og:image" content="${esc((ogImage || defaultOgImage()).url)}">
<meta property="og:image:width" content="${(ogImage || defaultOgImage()).width}">
<meta property="og:image:height" content="${(ogImage || defaultOgImage()).height}">
<meta property="og:image:alt" content="${esc((ogImage || defaultOgImage()).alt)}">
<meta property="og:type" content="${esc(ogType || "website")}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(clip(description, 200))}">
<meta name="twitter:image" content="${esc((ogImage || defaultOgImage()).url)}">
<meta name="twitter:image:alt" content="${esc((ogImage || defaultOgImage()).alt)}">
<link rel="alternate" type="application/rss+xml" title="The Stoner Post" href="${esc(ORIGIN + "/feed.xml")}">
${jsonLd || ""}
<link rel="stylesheet" href="${esc(prefix)}css/style.css">
<noscript><style>#gate{display:none}</style></noscript>
</head>
<body>
<div id="gate" role="dialog" aria-modal="true" aria-labelledby="gate-h">
  <div class="box">
    ${logo}
    <h2 id="gate-h">Adults 21+ only</h2>
    <p class="ask">The Stoner Post covers cannabis news, culture and legal California retail. You must be 21 or older to enter.</p>
    <p class="no">Come back when you're 21. Stay safe out there.</p>
    <div class="btns">
      <button class="btn" id="yes" type="button">I'm 21 or older</button>
      <button class="btn alt" id="no" type="button">I'm under 21</button>
    </div>
    <small>Information only. Not medical advice. We don't sell cannabis.</small>
  </div>
</div>

<div class="topstrip"><div class="wrap">
  ${topLeft}
  <span><span class="pill21">21+</span> Adults only · Please consume responsibly</span>
</div></div>

<header class="mast"><div class="wrap">
  <a href="${esc(homeHref)}" aria-label="The Stoner Post home">${logo}</a>
  <div class="tag">${SITE.taglineHtml}</div>
  <div class="theme-toggle" role="group" aria-label="Color theme">
    <button type="button" data-theme-choice="light" aria-pressed="false">Light</button>
    <button type="button" data-theme-choice="dark" aria-pressed="true">Dark</button>
  </div>
  ${renderNav(prefix, { showArchive, archivePage })}
</div></header>
${main}
${renderHouseAd("footer", prefix)}
<footer>
  <div class="wrap">
    ${partial("footer-cols.html").replace("{{LOGO_DARK}}", logoDark).replace("{{ABOUT}}", SITE.aboutHtml).replaceAll("{{ABOUT_LINK}}", esc((prefix || "") + "about/")).replaceAll("{{PRIVACY_LINK}}", esc((prefix || "") + "privacy/")).replaceAll("{{MEDIA_KIT_LINK}}", esc((prefix || "") + "media-kit/")).replaceAll("{{GIVEAWAY_LINK}}", esc((prefix || "") + "giveaway/")).replaceAll("{{CULTURE_LINK}}", esc((prefix || "") + "culture/")).replaceAll("{{REVIEWS_LINK}}", esc((prefix || "") + "reviews/")).replaceAll("{{REVIEWS_SUBMIT_LINK}}", esc((prefix || "") + "reviews/#submit"))}
    ${renderSignup(prefix, "footer")}
    <p class="fine">${esc(fine)}</p>
  </div>
</footer>
${partial("gate.js.html")}
${partial("countdown.js.html")}
${partial("submit.js.html")}
${partial("print-recipe.js.html")}
${partial("nav.js.html")}
${partial("theme.js.html")}
${partial("house-ads.js.html")}
${partial("share.js.html")}
${partial("analytics.html")}
</body>
</html>
`;
}

function renderEditionPage(edition, ctx) {
  const { prefix, canonicalPath, showArchive } = ctx;
  const number = pad(edition.issue);
  const isHome = canonicalPath === "/";
  const title = isHome
    ? "The Stoner Post"
    : `The Stoner Post · Issue No. ${number} · ${edition.dateShort}`;
  const description = isHome
    ? SITE.meta
    : clip(`${edition.topStories.lead.headline}. ${edition.topStories.lead.body.split("\n")[0]}`);
  const jsonLd = isHome
    ? jsonLdScript({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${ORIGIN}/#publisher`,
          name: "BurnsChronik Studios",
          url: `${ORIGIN}/`,
          email: TIPS_EMAIL,
          logo: { "@type": "ImageObject", url: `${ORIGIN}/${DEFAULT_OG}` },
        },
        {
          "@type": "WebSite",
          "@id": `${ORIGIN}/#website`,
          name: "The Stoner Post",
          alternateName: "The Stoner Post",
          url: `${ORIGIN}/`,
          publisher: { "@id": `${ORIGIN}/#publisher` },
        },
      ],
    })
    : "";
  const topLeft = isHome
    ? `<span><strong>Front page</strong> · Newest stories stay on top · Reporting from ${esc(edition.location)}</span>`
    : `<span><strong>${esc(edition.weekday)}, ${esc(edition.dateDisplay)}</strong> · Issue No. ${number} · Reporting from ${esc(edition.location)}</span>`;
  const catalog = (ctx.stories && ctx.stories.length) ? ctx.stories : editionStories(edition, []);
  const body = isHome ? renderRollingFront(catalog, edition, ctx) : renderRoundup(edition, ctx.stories || [], ctx);
  const main = `${renderStoryTicker(catalog, prefix)}
<main id="top" class="wrap">
  ${body}
</main>`;
  const fine = `Issue No. ${number} · ${edition.dateDisplay}. ${VISIT_NOTE} Fonts: Barlow Condensed and Inter (SIL OFL), bundled locally. The name is set in Barlow Condensed.`;
  return renderDocument({
    title,
    description,
    canonicalPath,
    prefix,
    topLeft,
    main,
    showArchive,
    archivePage: false,
    fine,
    jsonLd,
  });
}

function renderArchivePage(editions, { prefix, potwIgnored }) {
  void potwIgnored;
  const latest = editions[0];
  const items = editions.map((edition) => `<li><a href="${prefix}editions/${edition.date}/">
        <time datetime="${esc(edition.date)}">${esc(edition.weekday)}, ${esc(edition.dateDisplay)}</time>
        <span class="issue">Issue No. ${pad(edition.issue)}</span>
        <span class="hed">${esc(edition.topStories.lead.headline)}</span>
      </a></li>`).join("\n      ");
  const main = `${renderTicker(latest.ticker, prefix)}
<main id="top" class="wrap">
  ${partial("notice.html")}
  <section class="sec" aria-labelledby="h-arch">
    <div class="sec-h"><h2 id="h-arch">Archive</h2><p>Every edition of The Stoner Post, newest first.</p></div>
    <ul class="archive-list">
      ${items}
    </ul>
  </section>
</main>`;
  return renderDocument({
    title: "The Stoner Post · Archive",
    description: SITE.archive,
    canonicalPath: "/archive/",
    prefix,
    topLeft: `<span><strong>Archive</strong> · ${editions.length} editions</span>`,
    main,
    showArchive: true,
    archivePage: true,
    fine: `${VISIT_NOTE} Fonts: Barlow Condensed and Inter (SIL OFL), bundled locally. The name is set in Barlow Condensed.`,
  });
}

function copyDir(src, dest) {
  fs.cpSync(src, dest, { recursive: true });
}

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function pageShell(title, description, canonicalPath, prefix, body, showArchive, jsonLd, ogType, ogImage, redirectTo) {
  return renderDocument({
    title,
    description,
    canonicalPath,
    prefix,
    topLeft: `<span><strong>${esc(title)}</strong></span>`,
    main: `${body}`,
    showArchive,
    archivePage: false,
    fine: `${VISIT_NOTE} Fonts: Barlow Condensed and Inter (SIL OFL), bundled locally. The name is set in Barlow Condensed.`,
    jsonLd,
    ogType,
    ogImage,
    redirectTo,
  });
}

function renderColumnRiverItem(article, prefix) {
  const href = `${prefix || ""}culture/${article.slug}/`;
  const text = `<span class="cat cult">${esc(CULTURE_LIFESTYLE_NAME)}</span><strong>${inline(article.title)}</strong><span class="river-dek">${inline(article.dek)}</span><span class="when">By ${esc(article.byline)} · <time datetime="${esc(article.date)}">${esc(formatLong(article.date))}</time></span>`;
  if (article.image) return `<a class="river-item has-thumb" href="${esc(href)}">${renderThumb(article.image, prefix)}<span class="river-text">${text}</span></a>`;
  return `<a class="river-item" href="${esc(href)}">${text}</a>`;
}

function renderCultureLifestylePage(stories, culture, prefix) {
  const items = [
    ...culture.map((article) => ({ date: article.date, html: renderColumnRiverItem(article, prefix) })),
    ...cultureLifestyleStories(stories).map((story) => ({ date: story.updated || story.date, html: renderRiverItem(story, prefix) })),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const list = items.length
    ? items.map((item) => item.html).join("\n")
    : `<p class="empty-col">Nothing filed in Lifestyle &amp; Culture yet. Columns, apparel, streetwear, gear, munchies, energy drinks, games, and events will land here.</p>`;
  const intro = "Culture columns, plus apparel, streetwear, gear, munchies, energy drinks, games, and events. Newest first.";
  return `<main id="top" class="wrap"><section class="sec" id="culture"><div class="sec-h"><h2>${esc(CULTURE_LIFESTYLE_NAME)}</h2><p>${esc(intro)}</p></div></section>${shareLink(prefix, "/culture/", "The Stoner Post Lifestyle & Culture")}<section class="river" aria-label="Lifestyle and culture">${list}</section></main>`;
}

function presentFacts(product) {
  if (!product) return [];
  const labels = {
    name: "Name",
    brand: "Brand",
    type: "Type",
    lineage: "Lineage",
    retailer: "Retailer",
    retailer_city: "City",
    purchase_date: "Purchased",
    price_paid: "Price paid",
    package: "Package",
    batch: "Batch",
    label_thc: "Label THC",
    label_terpenes: "Label terpenes",
    lab: "Lab",
    license: "License",
    license_checked: "License checked",
  };
  return Object.keys(labels).filter((key) => product[key]).map((key) => [labels[key], product[key]]);
}

function renderFacts(product) {
  const rows = presentFacts(product);
  if (!rows.length) return "";
  return `<dl class="kit-facts review-facts">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;
}

function renderRating(rating) {
  if (!rating || rating.overall === null || rating.overall === undefined || rating.overall === "") {
    const stage = [];
    if (rating && rating.stage_label) stage.push(["Stage", rating.stage_label]);
    ["start", "vigor", "structure"].forEach((key) => {
      if (rating && rating[key] !== null && rating[key] !== undefined && rating[key] !== "") stage.push([key, String(rating[key])]);
    });
    if (rating && rating.notes_to_date) stage.push(["Notes", rating.notes_to_date]);
    if (!stage.length) return "";
    return `<aside class="rating-card"><h3>Stage notes, no smoke score</h3><dl class="kit-facts">${stage.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></aside>`;
  }
  const rows = [["Look", "look"], ["Nose", "nose"], ["Flavor", "flavor"], ["Burn", "burn"], ["Feel", "feel"], ["Overall", "overall"]]
    .filter(([, key]) => rating[key] !== null && rating[key] !== undefined && rating[key] !== "");
  return `<aside class="rating-card"><h3>The Weekly Burn</h3><p class="overall">${esc(String(rating.overall))}<span>/5</span></p><dl class="kit-facts">${rows.map(([label, key]) => `<div><dt>${esc(label)}</dt><dd>${esc(String(rating[key]))}</dd></div>`).join("")}</dl></aside>`;
}

function renderReviewForm() {
  const mail = "mailto:tips@thestonerpost.com?subject=" + encodeURIComponent("The Stoner Post Review Submission");
  return `<section class="sec" id="submit">
    <div class="sec-h"><h2>Send a submission</h2><p>Readers and brands can write in. We do not promise a review or a score. A person reads it. No account.</p></div>
    <form id="review-form" class="upload-form review-form" data-endpoint="${esc(SITE.submitEndpoint)}" method="post" action="#submit">
      <input type="hidden" name="kind" value="review">
      <div class="shot-fields">
        <label>Type
          <select name="type" required>
            <option value="">Choose one</option>
            <option value="brand">Brand</option>
            <option value="strain">Strain</option>
            <option value="seed">Seed</option>
            <option value="home-grow">Home grow</option>
          </select>
        </label>
        <label>Product <input name="product" required></label>
        <label>Brand <input name="brand"></label>
        <label>License <input name="license" placeholder="California retail license, if you have it"></label>
        <label>Retailer <input name="retailer"></label>
        <label>Price and date <input name="price" placeholder="What you paid, and when"></label>
        <label>Notes <textarea name="notes" rows="4"></textarea></label>
        <label>Name / credit <input name="credit" autocomplete="name"></label>
        <label>Email <input name="email" type="email" autocomplete="email"></label>
        <label>City <input name="city" autocomplete="address-level2"></label>
        <label class="file-btn">Photo, optional
          <input type="file" name="photo" accept="image/*">
        </label>
        <img data-preview alt="" hidden>
        <label class="hp">Company <input name="company" tabindex="-1" autocomplete="off"></label>
        <label class="check"><input type="checkbox" name="age21" value="yes" required> I'm 21+</label>
        <label class="check"><input type="checkbox" name="permission" value="yes" required> The Stoner Post may publish this with credit. A submission is not a promise of a review or a score.</label>
        <p class="strain-law">${esc(REVIEW_NOTICE)}</p>
      </div>
      <p data-status role="status"></p>
      <div class="shot-actions"><button type="submit" class="shot-send">Send</button></div>
      <p data-fallback hidden><a data-mail href="${esc(mail)}">Email it instead</a></p>
    </form>
  </section>`;
}

function renderReviewsIndex(reviews, prefix) {
  const list = reviews.length
    ? reviews.map((review) => {
      const score = review.rating && review.rating.overall !== null && review.rating.overall !== undefined && review.rating.overall !== ""
        ? `<span class="when">${esc(String(review.rating.overall))}/5</span>`
        : "";
      const who = review.reader_review ? "Reader review" : "Sean Burns";
      const text = `<span class="cat life">${esc(REVIEW_CATEGORY_LABEL[review.category] || review.category)}</span><strong>${esc(review.title)}</strong><span class="river-dek">${esc(review.dek)}</span><span class="when">${esc(who)} · <time datetime="${esc(review.date)}">${esc(formatLong(review.date))}</time> ${score}</span>`;
      const href = esc((prefix || "") + review.path.replace(/^\//, ""));
      if (review.image) return `<a class="river-item has-thumb" href="${href}">${renderThumb(review.image, prefix)}<span class="river-text">${text}</span></a>`;
      return `<a class="river-item" href="${href}">${text}</a>`;
    }).join("\n")
    : `<p class="empty-col">Nothing filed in The Weekly Burn yet. The first review lands when Sean signs off.</p>`;
  return `<main id="top" class="wrap">
    <section class="sec" id="reviews">
      <p class="week">The Weekly Burn · 21+</p>
      <div class="sec-h"><h2>The Weekly Burn</h2><p>Weekly first-hand reviews by Publisher Sean Burns.</p></div>
      <p>Brands, strains, seeds, and home-grow plants. Readers and brands can send something in. We do not promise a review or a score. We don't sell cannabis. This is not medical advice.</p>
      <p class="strain-law">Purchased by The Stoner Post or legally grown. Disclosure every time. Licensed California retail only when a shop is involved. Sean has the final say. ${esc(REVIEW_NOTICE)}</p>
      ${shareLink(prefix, "/reviews/", "The Weekly Burn")}
      <section class="river" aria-label="Reviews">${list}</section>
    </section>
    ${renderReviewForm()}
  </main>`;
}

function renderReviewPhotos(photos, prefix) {
  if (!Array.isArray(photos) || !photos.length) return "";
  const figures = photos.map((photo) => {
    let caption = photo.caption || "";
    if (photo.credit && !caption.includes(photo.credit)) {
      caption = caption ? `${caption} Photo by ${photo.credit}.` : `Photo by ${photo.credit}.`;
    }
    return `<figure class="review-photo">
        <img src="${esc((prefix || "") + photo.image)}" alt="${esc(photo.alt)}" width="${photo.width}" height="${photo.height}">
        ${caption ? `<figcaption>${esc(caption)}</figcaption>` : ""}
      </figure>`;
  }).join("\n");
  return `<div class="review-photos">${figures}</div>`;
}

function renderReviewArticle(review, prefix) {
  const who = review.reader_review
    ? `Reader review, edited by The Stoner Post${review.byline ? `. ${review.byline}` : ""}`
    : review.byline;
  const body = review.body.map((block) => renderColumnBlock(block)).join("\n");
  const sources = review.sources && review.sources.length
    ? `<h3>Sources</h3><ul>${review.sources.map((source) => renderColumnSource(source)).join("")}</ul>`
    : "";
  return `<main id="top" class="wrap"><article class="column">
    <p class="week">The Weekly Burn · ${esc(REVIEW_CATEGORY_LABEL[review.category] || review.category)} · 21+</p>
    <h1>${esc(review.title)}</h1>
    <p class="dek">${esc(review.dek)}</p>
    <p class="byline">${esc(who)}</p>
    <p class="byline"><time datetime="${esc(review.date)}">${esc(formatLong(review.date))}</time></p>
    ${renderHero(review.image, prefix, { eager: true })}
    <p>${esc(review.disclosure)}</p>
    <p class="strain-law">${esc(review.notice_21 || REVIEW_NOTICE)}</p>
    ${renderFacts(review.product)}
    ${body}
    ${renderRating(review.rating)}
    ${renderReviewPhotos(review.photos, prefix)}
    ${sources}
    ${shareLink(prefix, review.path, review.title)}
  </article>
  ${renderHouseAd("article", prefix)}
  </main>`;
}

function renderPopCulturePage(stories, prefix) {
  const pops = stories.filter((story) => story.categoryClass === "pop");
  const list = pops.length
    ? pops.map((story) => renderRiverItem(story, prefix)).join("\n")
    : `<p class="empty-col">Nothing filed in Pop Culture yet.</p>`;
  return `<main id="top" class="wrap"><section class="sec" id="pop-culture"><div class="sec-h"><h2>Pop Culture</h2><p>Cannabis in mainstream shows, movies, music, and celebrity news. Newest first. Sources linked. No stills.</p></div></section>${shareLink(prefix, "/pop-culture/", "The Stoner Post Pop Culture")}<section class="river" aria-label="Pop Culture stories">${list}</section></main>`;
}

function renderNewsPage(stories, prefix) {
  const list = stories.map((story) => renderRiverItem(story, prefix)).join("\n");
  return `<main id="top" class="wrap"><section class="sec" id="news"><div class="sec-h"><h2>News</h2><p>Every story, newest first. Older pieces stay on this page.</p></div></section>${shareLink(prefix, "/news/", "The Stoner Post News")}<section class="river" aria-label="All stories">${list}</section></main>`;
}

function renderDealsPage(editions, prefix) {
  const blocks = editions.map((edition, index) => index === 0
    ? renderDeals(liveDeals(edition))
    : `<section class="sec"><div class="sec-h"><h2>${esc(edition.dateDisplay)}</h2></div><div class="grid3">${edition.deals.items.map(renderDeal).join("")}</div></section>`).join("\n");
  return `<main id="top" class="wrap">${shareLink(prefix, "/deals/", "The Stoner Post SoCal Deals")}${renderHero(SITE.sectionImages.deals, prefix, { eager: true })}${blocks}</main>`;
}

function renderMunchiesPage(editions, prefix) {
  const blocks = editions.map((edition, index) => `<section class="sec"><div class="sec-h"><h2>${esc(edition.dateDisplay)}</h2></div>${renderFood(edition.foodDay, index === 0 ? "food-day" : `food-day-${edition.date}`)}${renderMunchies(edition.munchies, index === 0 ? "munchies" : `munchies-${edition.date}`)}</section>`).join("\n");
  return `<main id="top" class="wrap"><section class="sec" id="munchies-index"><div class="sec-h"><h2>Munchies</h2><p>National Food Day and where to eat, newest edition first.</p></div></section>${shareLink(prefix, "/munchies/", "The Stoner Post Munchies")}${renderHero(SITE.sectionImages.munchies, prefix, { eager: true })}${blocks}</main>`;
}

function renderColumnIndex(articles, folder, title, intro, prefix) {
  const list = articles.length
    ? `<ul class="archive-list">${articles.map((article) => `<li><a href="${prefix}${folder}/${article.slug}/"><time datetime="${esc(article.date)}">${esc(formatLong(article.date))}</time><span class="hed">${esc(article.title)}</span><span class="issue">${esc(article.dek)}</span></a></li>`).join("")}</ul>`
    : `<p class="empty-col">Nothing filed yet. The ${esc(title)} writes under the house name, not a made-up person.</p>`;
  return `<main id="top" class="wrap"><section class="sec"><div class="sec-h"><h2>${esc(title)}</h2><p>${esc(intro)}</p></div>${shareLink(prefix, `/${folder}/`, `The Stoner Post ${title}`)}${list}</section></main>`;
}

function renderArticle(article, prefix) {
  const paragraphs = article.body.map((block) => renderColumnBlock(block)).join("\n");
  const sources = article.sources.length
    ? `<ul>${article.sources.map((source) => renderColumnSource(source)).join("")}</ul>`
    : "";
  const tags = article.tags.map((tag) => `<span>${esc(tag)}</span>`).join(" ");
  return `<main id="top" class="wrap"><article class="column">
    <p class="week"><time datetime="${esc(article.date)}">${esc(formatLong(article.date))}</time></p>
    <h1>${esc(article.title)}</h1>
    <p class="dek">${esc(article.dek)}</p>
    <p class="byline">By ${esc(article.byline)}</p>
    ${renderHero(article.image, prefix, { eager: true })}
    ${shareLink(prefix, article.path, article.title)}
    ${paragraphs}
    <p class="tags">${tags}</p>
    <h3>Sources</h3>
    ${sources}
  </article>
  ${renderHouseAd("article", prefix)}
  </main>`;
}

function renderGrowForm() {
  return `<section class="sec" id="submit-grow">
    <div class="sec-h"><h2>Submit your grow</h2><p>Adults 21+ only. A person reads this. No account and no tracker.</p></div>
    <form id="grow-form" class="upload-form grow-form" data-endpoint="${esc(SITE.submitEndpoint)}" method="post" action="#grow-form">
      <input type="hidden" name="kind" value="grow">
      <div class="shot-fields">
        <label class="file-btn">Choose a grow photo
          <input type="file" name="photo" accept="image/*" required>
        </label>
        <img data-preview alt="" hidden>
        <label>Strain name <input name="strain" required></label>
        <label>Indoor or outdoor
          <select name="setting"><option>Indoor</option><option>Outdoor</option><option>Greenhouse</option></select>
        </label>
        <label>Medium <input name="medium" placeholder="Soil, coco, living soil"></label>
        <label>Week <input name="week" placeholder="Flower week 4"></label>
        <label>Grow details <textarea name="details" rows="4"></textarea></label>
        <label>Name / credit <input name="credit" autocomplete="name"></label>
        <label>City <input name="city" autocomplete="address-level2"></label>
        <label class="hp">Company <input name="company" tabindex="-1" autocomplete="off"></label>
        <label class="check"><input type="checkbox" name="age21" value="yes" required> I'm 21+</label>
        <label class="check"><input type="checkbox" name="permission" value="yes" required> I took this photo and The Stoner Post may publish it with credit</label>
        <p class="strain-law">Adults 21+ only. Check your state and local law before you grow. California allows adults 21+ to grow up to six plants at home. This is not medical advice.</p>
      </div>
      <p data-status role="status"></p>
      <div class="shot-actions"><button type="submit" class="shot-send">Send</button></div>
      <p data-fallback hidden><a data-mail href="${esc(shotMailto("The Stoner Post Submit Your Grow"))}">Email it instead</a></p>
    </form>
  </section>`;
}

function newsStoryId(edition, story, storyIndex, isLatest) {
  if (isLatest) return story.id || "story";
  return `${edition.date}-${story.id || storyIndex}`;
}

function storyJsonLd(story) {
  return jsonLdScript({
    "@context": "https://schema.org",
    ...newsArticleLd({
      headline: story.headline,
      description: story.dek || story.body,
      url: `${ORIGIN}${story.path || storyPath(story)}`,
      date: story.date,
      modified: story.updated || story.date,
      author: "The Stoner Post",
      image: story.image,
    }),
  });
}

function relatedStories(story, all, limit = 3) {
  const others = all.filter((item) => item.slug !== story.slug || item.date !== story.date);
  const same = others.filter((item) => item.categoryClass === story.categoryClass);
  const rest = others.filter((item) => item.categoryClass !== story.categoryClass);
  return [...same, ...rest].slice(0, limit);
}

function renderRelated(story, all, prefix) {
  const picks = relatedStories(story, all);
  if (!picks.length) return "";
  const items = picks.map((item) => `<li><a href="${esc(storyHref(item, prefix))}">${inline(item.headline)}</a> <span class="src2">· ${esc(item.category)}</span></li>`).join("");
  return `<aside class="related" aria-label="More from The Stoner Post"><h3>More from The Stoner Post</h3><ul>${items}</ul></aside>`;
}

function renderStoryArticle(story, prefix, all = []) {
  return `<main id="top" class="wrap"><article class="column">
    <p class="dek">${inline(story.dek)}</p>
    ${renderStory(withHref(story, prefix), true, { name: "The Stoner Post", date: story.date, dateDisplay: formatLong(story.date) })}
    ${shareLink(prefix, story.path || storyPath(story), story.headline)}
    ${renderRelated(story, all, prefix)}
  </article>
  ${renderHouseAd("article", prefix)}
  </main>`;
}

function columnArticleLd(article) {
  return jsonLdScript({
    "@context": "https://schema.org",
    ...newsArticleLd({
      headline: article.title,
      description: article.dek,
      url: `${ORIGIN}${article.path}`,
      date: article.date,
      author: article.byline,
      image: article.image,
    }),
  });
}

function renderAbout(prefix) {
  return `<main id="top" class="wrap"><article class="column">
    <h2>About The Stoner Post</h2>
    <p class="dek">The Stoner Post is a daily cannabis magazine for adults 21 and older, from BurnsChronik Studios in Temecula, California. It launched in December 2026.</p>
    <p>The Stoner Post covers US cannabis news: policy, legalization, business, science, and culture. It also covers licensed dispensary deals in Southern California, munchies, grow tips, culture and lifestyle, and pop culture.</p>
    <h3>Masthead</h3>
    <p>Sean Burns, Publisher.</p>
    <h3>On the ground</h3>
    <p>The Stoner Post shows up. We go to Southern California cannabis events and write about them firsthand: live coverage, interviews with growers, brands, and personalities, taste tests, and hands-on reviews by Publisher Sean Burns. If it is worth the drive, we are there with a notebook, not a press release.</p>
    <p>The weekly column is <a href="${esc((prefix || "") + "reviews/")}">The Weekly Burn</a>.</p>
    <h3>Editorial standards</h3>
    <ul>
      <li>Every story links its real source. We summarize and link. We never copy articles.</li>
      <li>Deals come only from licensed California retailers. Each one shows the date we checked it and the expiry.</li>
      <li>No sales. No medical claims. Adults 21 and older only.</li>
      <li>Corrections are made openly. Email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a>.</li>
    </ul>
    <h3>Contact</h3>
    <p>News tips and corrections: <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a></p>
    <p>Business and brands: <a href="mailto:sean@thestonerpost.com">sean@thestonerpost.com</a></p>
    ${shareLink(prefix, "/about/", "About The Stoner Post")}
  </article></main>`;
}

function renderMediaKit(prefix) {
  const home = esc((prefix || "") + "#newsletter");
  return `<main id="top" class="wrap"><article class="column">
    <h2>Media Kit</h2>
    <p class="dek">For event organizers, PR teams, and brands. Adults 21 and older.</p>
    <dl class="kit-facts">
      <div><dt>Outlet</dt><dd>The Stoner Post</dd></div>
      <div><dt>URL</dt><dd><a href="https://thestonerpost.com">thestonerpost.com</a></dd></div>
      <div><dt>Publisher</dt><dd>BurnsChronik Studios</dd></div>
      <div><dt>Publisher</dt><dd>Sean Burns, Publisher</dd></div>
      <div><dt>Contact</dt><dd><a href="mailto:sean@thestonerpost.com">sean@thestonerpost.com</a></dd></div>
      <div><dt>Founded</dt><dd>December 2026</dd></div>
      <div><dt>Location</dt><dd>Temecula, CA. Covers Southern California and national cannabis news.</dd></div>
      <div><dt>Beats</dt><dd>Policy, legalization, business, science, culture and lifestyle, pop culture, Southern California licensed dispensary deals, munchies, and grow tips.</dd></div>
      <div><dt>Formats</dt><dd>Daily news, deals roundup, munchies guides, grow column, live event coverage, interviews, taste tests and firsthand reviews, The Weekly Burn, and a newsletter.</dd></div>
      <div><dt>Reviews</dt><dd><a href="${esc((prefix || "") + "reviews/")}">The Weekly Burn</a>. <a href="${esc((prefix || "") + "reviews/#submit")}">Send a submission</a>.</dd></div>
      <div><dt>Social</dt><dd>X <a href="https://x.com/TheStonerPost" rel="noopener" target="_blank">@TheStonerPost</a></dd></div>
      <div><dt>Newsletter</dt><dd><a href="${home}">Sign up on the homepage</a></dd></div>
      <div><dt>Audience</dt><dd>Audience stats available on request.</dd></div>
    </dl>
    <h3>Press credentials and event coverage</h3>
    <p>The Stoner Post attends and covers cannabis events in person, Southern California first, plus select national shows. Media invites and interview requests are welcome at <a href="mailto:sean@thestonerpost.com">sean@thestonerpost.com</a>.</p>
    ${shareLink(prefix, "/media-kit/", "The Stoner Post Media Kit")}
  </article></main>`;
}

function renderGuide(prefix) {
  const url = esc(SHOP_GUIDE_URL);
  return `<main id="top" class="wrap"><article class="column">
    <h2>Licensed shops near Temecula</h2>
    <p class="dek">A free guide from The Stoner Post. Adults 21+ only.</p>
    <p>Temecula does not have a licensed cannabis retail shop of its own. This free PDF lists 31 state-licensed shops in nearby cities, with addresses, websites, and California license numbers. Licenses were checked on the <a href="https://search.cannabis.ca.gov/" rel="noopener" target="_blank">California DCC License Search</a> on December 4, 2026. Re-check before you go.</p>
    <p>The shops are in Wildomar, Lake Elsinore, Canyon Lake, Winchester, Hemet, San Jacinto, Vista, Moreno Valley, and Riverside.</p>
    <p>The guide is not sponsored. The Stoner Post buys at licensed shops. It does not list hours, deals, or prices, and it is not medical advice.</p>
    <p>Confirm you are 21 or older and sign up for the newsletter to download the PDF.</p>
    <p><a class="btn" href="${url}" rel="noopener" target="_blank">Get the free guide</a></p>
    ${shareLink(prefix, "/guide/", "Licensed shops near Temecula")}
  </article></main>`;
}

function renderPrivacy(prefix) {
  return `<main id="top" class="wrap"><article class="column">
    <h2>Privacy</h2>
    <p class="dek">What this site collects, and what it does not. The Stoner Post is for adults 21 and older.</p>
    <p>The Stoner Post is published by BurnsChronik Studios. You do not need an account to read it. We do not sell cannabis, and we do not sell anything else here.</p>
    <h3>Visits</h3>
    <p>${VISIT_NOTE} That beacon is the only analytics script on these pages.</p>
    <h3>Photos and grows you send</h3>
    <p>Picture of the Week and Submit your grow are forms on this site. What you type, and the photo you attach, is emailed to The Stoner Post. A person reads it. We do not put that photo or those details into an account, because there are no accounts.</p>
    <h3>Review submissions</h3>
    <p>If you send a pitch from the Reviews page, that form is emailed to The Stoner Post. A person reads it. A photo is optional. There are no accounts, and sending one is not a promise of a review or a score.</p>
    <h3>Newsletter</h3>
    <p>Signups are handled by Kit (kit.com), which stores your email to send the newsletter. Read <a href="https://kit.com/privacy" rel="noopener" target="_blank">Kit's privacy policy</a>. You can unsubscribe from any email.</p>
    <p>Sponsor keeps entry information until the winners' prizes are delivered and for 12 months after the Entry Period ends, then deletes it, except newsletter subscribers' emails, which are kept until they unsubscribe. A winner's government-issued ID is viewed to confirm age and is not kept after verification. Sponsor does not sell or share entrants' personal information.</p>
    <h3>Ads</h3>
    <p>The Stoner Post shows house ads for games and apps from BurnsChronik Studios, the publisher of this site. Those are ordinary links to the studio site or an official store page. They do not use tracking pixels, cookies, or third-party ad code.</p>
    <p>Ads may show later through the Mantis Ad Network. Mantis ads are not on the site now. This section will be updated before any Mantis ads go live.</p>
    <h3>Contact</h3>
    <p>Questions about this page, a correction, or something you sent us: email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a>.</p>
    ${shareLink(prefix, "/privacy/", "The Stoner Post Privacy")}
  </article></main>`;
}

const GIVEAWAY_OG = { url: `${ORIGIN}/${GIVEAWAY_ART.og}`, alt: GIVEAWAY_ART.alt, width: 1200, height: 630 };

function giveawayProgressLabel() {
  const n = Number(GIVEAWAY.confirmedCount) || 0;
  const goal = GIVEAWAY.goal;
  return `${n.toLocaleString("en-US")} of ${goal.toLocaleString("en-US")}`;
}

function giveawayProgressPct() {
  const n = Number(GIVEAWAY.confirmedCount) || 0;
  const goal = GIVEAWAY.goal;
  if (!goal) return 0;
  return Math.max(0, Math.min(100, Math.round((n / goal) * 1000) / 10));
}

function renderGiveawayProgress() {
  const close = esc(GIVEAWAY.closeDeadlineDisplay);
  if (!GIVEAWAY.countKnown) {
    return `<div class="giveaway-progress" aria-label="Giveaway milestone">
      <p class="count">Unlocks at 1,000 confirmed subscribers</p>
      <p class="note">A confirmed subscriber is a person who has completed Kit's email confirmation (double opt-in). The count includes all confirmed subscribers, whether or not they entered, and is not reduced by later unsubscribes. Entries close at that milestone or on ${close}, whichever comes first. We will post the actual close date and time here within 24 hours.</p>
    </div>`;
  }
  const pct = giveawayProgressPct();
  const count = esc(giveawayProgressLabel());
  const n = Number(GIVEAWAY.confirmedCount) || 0;
  return `<div class="giveaway-progress" aria-label="Newsletter progress">
      <p class="count">${count} confirmed subscribers</p>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${GIVEAWAY.goal}" aria-valuenow="${n}" aria-label="${count} confirmed subscribers"><span style="width:${pct}%"></span></div>
      <p class="note">This count is updated by hand. Entries close when we hit 1,000 confirmed subscribers or on ${close}, whichever comes first.</p>
    </div>`;
}

function renderGiveaway(prefix) {
  const rules = esc((prefix || "") + "giveaway/rules/");
  const privacy = esc((prefix || "") + "privacy/");
  const mail = esc(GIVEAWAY.amoeEmail);
  const subject = encURI(GIVEAWAY.amoeSubject);
  const mailto = `mailto:${mail}?subject=${subject}`;
  return `<main id="top" class="wrap giveaway">
    <p class="kicker">The 1,000 Club · Adults 21+ · No purchase necessary</p>
    <h1>The 1,000 Club</h1>
    <p class="dek">When The Stoner Post newsletter first reaches 1,000 confirmed subscribers — or on March 31, 2027, whichever comes first — we draw three winners, no later than April 7, 2027. Each one gets a prize pack. You can enter by confirming a newsletter signup on this page, or by email without joining the list.</p>
    <p class="giveaway-cta"><a class="btn" href="#enter">Subscribe to enter</a> <a class="btn alt" href="${rules}">Official Rules</a></p>
    <figure class="hero giveaway-hero"><img src="${esc((prefix || "") + GIVEAWAY_ART.hero1280)}" srcset="${esc((prefix || "") + GIVEAWAY_ART.hero640)} 640w, ${esc((prefix || "") + GIVEAWAY_ART.hero1280)} 1280w" sizes="(max-width: 760px) 100vw, 720px" alt="${esc(GIVEAWAY_ART.alt)}" width="1280" height="720" fetchpriority="high" decoding="async"></figure>
    ${renderGiveawayProgress()}
    <h2>What's in a pack</h2>
    <p><strong>[PACK CONTENTS + ARV PENDING]</strong></p>
    <p>Three winners. Each winner receives one prize pack. A pack will contain only rolling papers, filter tips or filters, one rolling machine, and The Stoner Post stickers, in quantities and at an approximate retail value to be posted here and in the Official Rules before entries open. Total approximate retail value of all prizes will not be more than $297. Sponsor pays shipping to the winner.</p>
    <div class="giveaway-prizes">
      <article class="giveaway-slot">
        <h3>Pack contents and value</h3>
        <p>The exact items, counts, and approximate retail value are not final. They will be listed here before the giveaway opens. Only rolling papers, filter tips or filters, a rolling machine, and stickers will be in a pack.</p>
      </article>
    </div>
    <p>There is no cannabis, THC, hemp-derived intoxicant, or seed in the prize. The Stoner Post does not sell cannabis. This is not medical advice.</p>
    <h2>Enter for free</h2>
    <p class="npn">No purchase or payment of any kind is necessary to enter or win this sweepstakes. A purchase will not increase your chances of winning.</p>
    <p>Legal residents of the 50 United States and the District of Columbia, 21 or older. Limit one entry per person. Void where prohibited. Odds depend on the number of eligible entries received.</p>
    <aside class="signup signup-home" id="enter" aria-label="Newsletter signup">
      <h2>Subscribe to enter</h2>
      <p>Enter a valid email below and confirm your subscription by clicking the link in the confirmation email. This form is for the 1,000 Club. Your entry is complete when you confirm. By submitting the form you represent that you are 21 or older and a legal resident of the 50 United States or D.C.</p>
      ${GIVEAWAY_KIT_SIGNUP}
      <p class="signup-note">By subscribing you confirm you are 21+. Unsubscribe anytime. <a href="${privacy}">See our Privacy page.</a></p>
    </aside>
    <h2>Or enter without the newsletter</h2>
    <p>You do not have to subscribe. Send one email to <a href="${esc(mailto)}">${mail}</a> with the subject line “${esc(GIVEAWAY.amoeSubject)}”. In the body, state your full name and the email address you are sending from, and say “I am 21 or older and a legal resident of the 50 United States or D.C.” That is a complete entry. A missing or slightly different subject line does not disqualify an entry. We will not add you to the newsletter unless you also subscribe.</p>
    <p><a href="${rules}">Read the Official Rules</a> for the drawing (within seven days of close, and no later than April 7, 2027), the seven-day claim window, and how we verify age.</p>
    <p class="fineprint">Sponsor: BurnsChronik Studios, Temecula, California, publisher of The Stoner Post. Sean Burns is the Publisher. Not sponsored by Kit, X, Instagram, Facebook, or Meta. Official Rules apply.</p>
    ${shareLink(prefix, "/giveaway/", "The 1,000 Club")}
  </main>`;
}

function encURI(value) {
  return encodeURIComponent(value);
}

function renderGiveawayRules(prefix) {
  const page = esc((prefix || "") + "giveaway/");
  const privacy = esc((prefix || "") + "privacy/");
  const mail = esc(GIVEAWAY.amoeEmail);
  const subject = esc(GIVEAWAY.amoeSubject);
  const mailto = `mailto:${mail}?subject=${encURI(GIVEAWAY.amoeSubject)}`;
  return `<main id="top" class="wrap"><article class="column giveaway-rules">
    <p class="rules-back"><a href="${page}">&larr; The 1,000 Club</a></p>
    <h1>Official Rules</h1>
    <p class="lede">The Stoner Post 1,000 Club Giveaway. Sponsor: BurnsChronik Studios, Temecula, California, publisher of The Stoner Post.</p>
    <p class="rules-npn">NO PURCHASE OR PAYMENT OF ANY KIND IS NECESSARY TO ENTER OR WIN THIS SWEEPSTAKES. A PURCHASE OR PAYMENT WILL NOT INCREASE YOUR CHANCES OF WINNING. VOID WHERE PROHIBITED.</p>
    <p>The Stoner Post 1,000 Club Giveaway (the “Sweepstakes”) is a random-drawing sweepstakes. It is not a lottery, raffle, or contest of skill. A short summary on the <a href="${page}">Giveaway page</a> does not replace these Official Rules.</p>
    <h2>1. Sponsor</h2>
    <p>The Sweepstakes is sponsored by BurnsChronik Studios, Temecula, California (“Sponsor”), publisher of The Stoner Post, a daily online cannabis magazine for adults 21 and older. Sean Burns is the Publisher. The Stoner Post does not sell cannabis. This Sweepstakes is not co-sponsored by any licensed cannabis retailer, and it is not sponsored, endorsed, or administered by Kit, X (Twitter), Instagram, Facebook, Meta, or any prize maker. No prize or prize item is provided or sponsored by a licensed cannabis business. Questions: <a href="mailto:${mail}">${mail}</a>.</p>
    <h2>2. Eligibility</h2>
    <p>The Sweepstakes is open only to legal residents of the 50 United States and the District of Columbia who are 21 years of age or older at the time of entry. Void where prohibited or restricted by law. Employees, officers, and contractors of Sponsor, and members of their immediate families (spouse, parents, children, and siblings) and household members, are not eligible. The Sweepstakes is not open to residents of U.S. territories or of any jurisdiction where a prize in this Sweepstakes cannot lawfully be awarded or delivered.</p>
    <h2>3. Entry Period</h2>
    <p>The Entry Period begins on ${esc(GIVEAWAY.startDateDisplay)}, when these Official Rules are posted at <a href="${page}">https://thestonerpost.com/giveaway/</a>.</p>
    <p>The Entry Period closes at the earlier of:</p>
    <ol>
      <li>the moment the number of confirmed subscribers of The Stoner Post newsletter in Kit first reaches 1,000 (the “Milestone”). A “confirmed subscriber” is a person who has completed Kit's email confirmation (double opt-in). The count includes all confirmed subscribers, whether or not they entered, and is not reduced by later unsubscribes. Sponsor's Kit records are final; or</li>
      <li>${esc(GIVEAWAY.closeDeadlineDisplay)}.</li>
    </ol>
    <p>Sponsor will post the actual close date and time on the Giveaway page within 24 hours. Entries emailed under Method B count as received if the time stamp on Sponsor's email system is before the close.</p>
    <p>Method B entries do not count toward the 1,000 confirmed subscribers.</p>
    <p>Entries received after the close are void. All times are America/Los_Angeles (Pacific Time).</p>
    <h2>4. How to Enter</h2>
    <p>There are two ways to enter. Both have equal odds.</p>
    <p><strong>Method A — Newsletter signup (free).</strong> During the Entry Period, go to <a href="${page}">https://thestonerpost.com/giveaway/</a>, enter a valid email address in the entry form, and confirm your subscription to The Stoner Post newsletter by clicking the link in the confirmation email. By submitting the form you represent that you are 21 or older and a legal resident of the 50 United States or D.C. Your entry is complete when you confirm. Existing subscribers who want to enter must submit the entry form and confirm. Subscribing without using the entry form is not an entry. Unsubscribing after a confirmed entry does not void that entry.</p>
    <p><strong>Method B — Alternate method of entry (free; no newsletter).</strong> You do not have to subscribe. During the Entry Period, send one email to <a href="${esc(mailto)}">${mail}</a> with the subject line “${subject}”. In the body, state your full name and the email address you are sending from, and say “I am 21 or older and a legal resident of the 50 United States or D.C.” That is a complete entry. A missing or slightly different subject line does not disqualify an entry. An entry counts as received when it reaches Sponsor's email system before the close. Method B entries have exactly the same chance of winning as Method A entries and go into the same drawing. Sponsor will not add you to the newsletter unless you also subscribe under Method A. Sponsor will ask a winner for a mailing address and proof of age, as described in Section 8.</p>
    <p>Limit one entry per person, regardless of method. If you submit under both methods you are entered once. Use of multiple emails, aliases, or automated systems to obtain more than one entry is prohibited.</p>
    <p>No purchase, payment, store visit, social follow, like, or repost is required to enter or to win. There is no mail-in entry and no P.O. box.</p>
    <h2>5. Prizes</h2>
    <p>Three (3) winners will be selected. Each winner will receive one (1) prize pack (a “Prize Pack”).</p>
    <p><strong>[PACK CONTENTS + ARV PENDING]</strong></p>
    <p>The Prize Pack will contain only rolling papers, filter tips or filters, one (1) rolling machine, and The Stoner Post stickers, in quantities and at an approximate retail value to be stated in these Official Rules before entries open. Total approximate retail value of all prizes will not be more than $297. Sponsor pays shipping to the winner.</p>
    <p>Prize Packs will not include cannabis, THC, hemp-derived intoxicants, cannabis seeds, or any other controlled substance. The Stoner Post does not sell cannabis. Nothing in this Sweepstakes is medical advice or a claim about any health effect. Prize Packs include non-fueled items only.</p>
    <p>Prize items are subject to availability and to shipping and legal restrictions at the winner's address. If an item cannot be awarded or lawfully or safely delivered (including, without limitation, rolling papers or other accessories that cannot be shipped to a particular address), Sponsor may substitute an item of equal or greater value, or omit that item and substitute another item so the Prize Pack as awarded remains within the approximate retail value described below. Colors, brands, and exact product sizes may vary. No brand is promised unless it is later named on the Giveaway page and in an Official Rules update.</p>
    <p>Prizes are not transferable, except at Sponsor's sole discretion. No cash alternative is offered, except that Sponsor may substitute a prize of equal or greater value if a listed or announced item becomes unavailable.</p>
    <h2>6. Approximate Retail Value</h2>
    <p><strong>[PACK CONTENTS + ARV PENDING]</strong></p>
    <p>Sponsor will pay shipping for each Prize Pack to a street address in the 50 United States or the District of Columbia. Winners are solely responsible for any taxes.</p>
    <h2>7. Drawing</h2>
    <p>Within seven (7) days after the Entry Period ends, Sponsor will select three (3) potential winners in a random drawing from all eligible entries received during the Entry Period, using a computerized random number generator. In all cases the drawing will take place no later than ${esc(GIVEAWAY.drawingDeadlineDisplay)}. Sponsor will list the eligible entries, assign each a number, select the winners with a computerized random number generator, and keep the list and the generator output. Each potential winner may win only one Prize Pack. If fewer than three eligible entries are received, Sponsor will award only as many Prize Packs as there are eligible entries.</p>
    <h2>8. Winner Notification, Verification, and Forfeiture</h2>
    <p>Sponsor will notify each potential winner by email at the address on the entry, within three (3) days after the drawing. The potential winner must respond within seven (7) days of the notification, complete any affidavit of eligibility and liability/publicity release Sponsor reasonably requires (except where prohibited), and provide a government-issued photo ID showing that the potential winner is 21 or older, plus a shipping address in the 50 United States or the District of Columbia. A winner who is not 21 or older, or who cannot show it, forfeits the prize.</p>
    <p>If a potential winner cannot be contacted, fails to respond within seven (7) days, fails age or eligibility verification, declines the prize, or is otherwise disqualified, the prize is forfeited and Sponsor may draw an alternate from the remaining eligible entries, following the same process. Sponsor is not responsible for entries or notification emails that are lost, late, misdirected, filtered, or not received.</p>
    <h2>9. Odds</h2>
    <p>Odds of winning depend on the number of eligible entries received. Sponsor does not control how many people will enter.</p>
    <h2>10. Privacy</h2>
    <p>Information collected from Method A entrants is used to administer the Sweepstakes and to send The Stoner Post newsletter, as described on the <a href="${privacy}">Privacy page</a>. Kit (kit.com) processes newsletter signups; see <a href="https://kit.com/privacy" rel="noopener" target="_blank">Kit's privacy policy</a>. You may unsubscribe from the newsletter at any time.</p>
    <p>Information collected from Method B entrants is used only to administer the Sweepstakes (including eligibility, the drawing, winner notification, and prize delivery), unless the person also subscribes under Method A. Sponsor does not sell the list and does not buy or scrape lists.</p>
    <p>Sponsor keeps entry information until the winners' prizes are delivered and for 12 months after the Entry Period ends, then deletes it, except newsletter subscribers' emails, which are kept until they unsubscribe. A winner's government-issued ID is viewed to confirm age and is not kept after verification. Sponsor does not sell or share entrants' personal information.</p>
    <h2>11. Publicity</h2>
    <p>Except where prohibited, acceptance of a prize constitutes permission for Sponsor to use the winner's first name, last initial, city, and state, in connection with this Sweepstakes, in any media, without further compensation.</p>
    <h2>12. General Conditions</h2>
    <p>By entering, each entrant agrees to these Official Rules and to Sponsor's decisions, which are final on all matters relating to the Sweepstakes. Sponsor may disqualify any entrant who tampers with the entry process or who violates these Official Rules.</p>
    <p>Sponsor may cancel, suspend, or modify the Sweepstakes if fraud, technical failure, or any other factor beyond Sponsor's reasonable control impairs its integrity, provided that if the Sweepstakes is closed early, Sponsor will award the prizes in a random drawing from eligible entries received up to that point, if it can do so fairly.</p>
    <p>Sponsor is not responsible for typographical or other errors in these Official Rules, the Giveaway page, or promotional materials, except that Sponsor will correct material errors openly when it learns of them.</p>
    <h2>13. Limitation of Liability</h2>
    <p>By entering, each entrant agrees, to the fullest extent permitted by law, to release and hold harmless Sponsor, The Stoner Post, their owners, and their contractors from any claim or damages arising out of participation in the Sweepstakes or the acceptance, use, or misuse of a prize. Some jurisdictions do not allow certain limitations, so some of the above may not apply. This release does not waive claims that cannot be waived under applicable law, including liability for gross negligence or willful misconduct where that waiver is prohibited.</p>
    <p>Each entrant also releases Instagram, Facebook, Meta, X and Kit, and their affiliates, from any claim arising out of this Sweepstakes.</p>
    <h2>14. Winner List</h2>
    <p>To request the winners' first names, last initials, cities, and states, email <a href="mailto:${mail}?subject=${encURI("1,000 Club Giveaway Winner List")}">${mail}</a> with the subject line “1,000 Club Giveaway Winner List” within 60 days after the drawing. Sponsor may also post that information on the <a href="${page}">Giveaway page</a>.</p>
    <h2>15. Governing Law</h2>
    <p>The Sweepstakes and these Official Rules are governed by the laws of the State of California, without regard to conflict-of-law rules. Except where prohibited, disputes will be resolved in the state or federal courts located in Riverside County, California.</p>
    <h2>16. Adults 21+; no medical claims</h2>
    <p>This Sweepstakes and The Stoner Post are for adults 21 and older. Nothing here is medical advice, a medical claim, or a recommendation to use cannabis. Know the laws where you live. Never drive impaired.</p>
    <p class="rules-back"><a href="${page}">&larr; Back to The 1,000 Club</a></p>
    ${shareLink(prefix, "/giveaway/rules/", "Official Rules · The 1,000 Club")}
  </article></main>`;
}

function feedItems(stories, culture, grow, reviews = []) {
  const items = [];
  stories.forEach((story) => {
    items.push({
      title: story.headline,
      link: `${ORIGIN}${story.path || storyPath(story)}`,
      date: story.updated || story.date,
      description: story.dek || story.body.split("\n")[0],
      author: "The Stoner Post",
      content: String(story.body || "").split(/\n+/).map((para) => plain(para)).filter(Boolean),
      image: story.image && story.image.og ? { url: `${ORIGIN}/${story.image.og}`, type: "image/jpeg", length: (() => { try { return fs.statSync(path.join(ROOT, "assets", story.image.og)).size; } catch (e) { return 0; } })() } : null,
    });
  });
  for (const review of reviews) {
    items.push({
      title: review.title,
      link: `${ORIGIN}${review.path}`,
      date: review.date,
      description: review.dek,
      author: review.reader_review ? "Reader review, edited by The Stoner Post" : "Sean Burns, Publisher",
    });
  }
  for (const article of [...culture, ...grow]) {
    items.push({
      title: article.title,
      link: `${ORIGIN}${article.path}`,
      date: article.date,
      description: article.dek,
      author: article.byline,
    });
  }
  items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return items;
}

function renderFeed(items) {
  const rows = items.map((item) => `    <item>
      <title>${xmlEscape(item.title)}</title>
      <link>${xmlEscape(item.link)}</link>
      <guid isPermaLink="true">${xmlEscape(item.link)}</guid>
      <pubDate>${rfc822(item.date)}</pubDate>
      <description>${xmlEscape(plain(item.description))}</description>
      <dc:creator>${xmlEscape(item.author)}</dc:creator>${item.content && item.content.length ? `
      <content:encoded><![CDATA[${(item.image ? `<p><img src="${item.image.url}" alt="${xmlEscape(plain(item.title))}" width="1200" height="630"></p>` : "") + item.content.map((para) => `<p>${para.replace(/\]\]>/g, "]]&gt;").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("")}<p><a href="${item.link}">Read the full story on The Stoner Post</a></p>]]></content:encoded>` : ""}${item.image ? `
      <enclosure url="${xmlEscape(item.image.url)}" length="${item.image.length || 0}" type="${item.image.type}"/>` : ""}
    </item>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>The Stoner Post</title>
    <link>${ORIGIN}/</link>
    <atom:link href="${ORIGIN}/feed.xml" rel="self" type="application/rss+xml"/>
    <image>
      <url>${ORIGIN}/icon-512.png</url>
      <title>The Stoner Post</title>
      <link>${ORIGIN}/</link>
    </image>
    <description>${xmlEscape(SITE.meta)}</description>
    <language>en-us</language>
    <lastBuildDate>${rfc822(items[0] ? items[0].date : "2026-12-02")}</lastBuildDate>
${rows}
  </channel>
</rss>
`;
}

const FEED_NOTICE_21 = "Adults 21+ only. Please consume responsibly.";
const GROW_NOTICE_21 = "Adults 21+ only. Check your state and local law before you grow. California allows adults 21+ to grow up to six plants at home. This is not medical advice.";

function cdata(html) {
  return String(html).replace(/]]>/g, "]]]]><![CDATA[>");
}

function photoCreditPlain(credit) {
  if (!credit) return "";
  const list = Array.isArray(credit) ? credit : [credit];
  return list.map((c) => {
    const subject = c.subject ? `${c.subject}: ` : "";
    return `${subject}${c.author} / ${c.source}, ${c.license}`;
  }).join("; ");
}

function feedBodyPlain(body) {
  if (!body) return "";
  if (typeof body === "string") return plain(body);
  if (!Array.isArray(body)) return "";
  return body.map((block) => {
    if (typeof block === "string") return plain(block);
    if (block && typeof block.html === "string") return plain(block.html.replace(/<[^>]+>/g, " "));
    return "";
  }).filter(Boolean).join(" ");
}

function feedExcerpt(dek, body) {
  const dekText = plain(dek || "");
  const bodyText = feedBodyPlain(body);
  let text = dekText;
  if (text.length < 300 && bodyText) {
    const rest = bodyText.startsWith(dekText) ? bodyText.slice(dekText.length).trim() : bodyText;
    text = [dekText, rest].filter(Boolean).join(" ");
  }
  text = text.replace(/\s+/g, " ").trim();
  if (text.length > 500) text = `${text.slice(0, 500).replace(/\s+\S*$/, "")}…`;
  return text || dekText;
}

function feedLeadImage(image) {
  if (!image || !image.og) return null;
  let length = 0;
  try {
    length = fs.statSync(path.join(ROOT, "assets", image.og)).size;
  } catch (e) {
    length = 0;
  }
  const creditText = image.credit ? photoCreditPlain(image.credit) : (image.caption || "");
  return {
    url: `${ORIGIN}/${image.og}`,
    heroUrl: image.image ? `${ORIGIN}/${image.image}` : `${ORIGIN}/${image.og}`,
    type: "image/jpeg",
    length,
    width: image.width,
    height: image.height,
    alt: image.alt || "",
    caption: image.caption || "",
    creditHtml: image.credit ? renderPhotoCredit(image.credit) : "",
    creditText,
  };
}

function feedFigure(image, title) {
  if (!image) return "";
  const caption = [image.caption ? esc(image.caption) : "", image.creditHtml || ""].filter(Boolean).join(" ");
  return `<figure><img src="${esc(image.heroUrl)}" alt="${esc(image.alt || plain(title))}" width="${image.width || 1200}" height="${image.height || 630}">${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`;
}

function fullFeedStory(story) {
  const image = feedLeadImage(story.image);
  const parts = [];
  const figure = feedFigure(image, story.headline);
  if (figure) parts.push(figure);
  if (story.dek) parts.push(`<p><em>${inline(story.dek)}</em></p>`);
  parts.push(paragraphs(story.body));
  parts.push(`<p>${extLink(story.link.href, story.link.label)}</p>`);
  if (story.also) {
    const prefix = story.also.prefix ? `${esc(story.also.prefix)} ` : "";
    parts.push(`<p>${prefix}${extLink(story.also.href, story.also.label)}</p>`);
  }
  parts.push(`<p>${esc(FEED_NOTICE_21)}</p>`);
  return {
    title: story.headline,
    link: `${ORIGIN}${story.path || storyPath(story)}`,
    date: story.updated || story.date,
    description: feedExcerpt(story.dek, story.body),
    author: "The Stoner Post",
    html: parts.filter(Boolean).join("\n"),
    image,
  };
}

function fullFeedColumn(article, notice) {
  const image = feedLeadImage(article.image);
  const parts = [];
  const figure = feedFigure(image, article.title);
  if (figure) parts.push(figure);
  if (article.dek) parts.push(`<p><em>${esc(article.dek)}</em></p>`);
  parts.push(article.body.map((block) => renderColumnBlock(block)).join("\n"));
  if (article.sources && article.sources.length) {
    parts.push(`<h3>Sources</h3><ul>${article.sources.map((source) => renderColumnSource(source)).join("")}</ul>`);
  }
  parts.push(`<p>${esc(notice)}</p>`);
  return {
    title: article.title,
    link: `${ORIGIN}${article.path}`,
    date: article.date,
    description: feedExcerpt(article.dek, article.body),
    author: article.byline,
    html: parts.filter(Boolean).join("\n"),
    image,
  };
}

function fullFeedReview(review) {
  const image = feedLeadImage(review.image);
  const who = review.reader_review
    ? `Reader review, edited by The Stoner Post${review.byline ? `. ${review.byline}` : ""}`
    : (review.byline || "Sean Burns, Publisher");
  const parts = [];
  const figure = feedFigure(image, review.title);
  if (figure) parts.push(figure);
  if (review.dek) parts.push(`<p><em>${esc(review.dek)}</em></p>`);
  if (review.disclosure) parts.push(`<p>${esc(review.disclosure)}</p>`);
  parts.push(`<p>${esc(review.notice_21 || REVIEW_NOTICE)}</p>`);
  if (review.product) parts.push(renderFacts(review.product));
  parts.push(review.body.map((block) => renderColumnBlock(block)).join("\n"));
  parts.push(renderRating(review.rating));
  parts.push(renderReviewPhotos(review.photos, `${ORIGIN}/`));
  if (review.sources && review.sources.length) {
    parts.push(`<h3>Sources</h3><ul>${review.sources.map((source) => renderColumnSource(source)).join("")}</ul>`);
  }
  return {
    title: review.title,
    link: `${ORIGIN}${review.path}`,
    date: review.date,
    description: feedExcerpt(review.dek, review.body),
    author: who,
    html: parts.filter(Boolean).join("\n"),
    image,
  };
}

function fullFeedItems(stories, culture, grow, reviews = []) {
  const items = [];
  stories.forEach((story) => items.push(fullFeedStory(story)));
  for (const review of reviews) items.push(fullFeedReview(review));
  for (const article of culture) items.push(fullFeedColumn(article, FEED_NOTICE_21));
  for (const article of grow) items.push(fullFeedColumn(article, GROW_NOTICE_21));
  items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return items;
}

function renderFullFeed(items) {
  const rows = items.map((item) => {
    const thumbUrl = item.image ? (item.image.heroUrl || item.image.url) : "";
    const media = item.image ? `
      <enclosure url="${xmlEscape(item.image.url)}" length="${item.image.length || 0}" type="${xmlEscape(item.image.type)}"/>
      <media:thumbnail url="${xmlEscape(thumbUrl)}"${item.image.width ? ` width="${item.image.width}"` : ""}${item.image.height ? ` height="${item.image.height}"` : ""}/>
      <media:content url="${xmlEscape(item.image.url)}" type="${xmlEscape(item.image.type)}" medium="image" width="1200" height="630"${item.image.length ? ` fileSize="${item.image.length}"` : ""}>${item.image.creditText ? `
        <media:credit>${xmlEscape(item.image.creditText)}</media:credit>` : ""}
        <media:description>${xmlEscape(item.image.alt || item.image.caption || "")}</media:description>
      </media:content>` : "";
    return `    <item>
      <title>${xmlEscape(item.title)}</title>
      <link>${xmlEscape(item.link)}</link>
      <guid isPermaLink="true">${xmlEscape(item.link)}</guid>
      <pubDate>${rfc822(item.date)}</pubDate>
      <description>${xmlEscape(plain(item.description))}</description>
      <dc:creator>${xmlEscape(item.author)}</dc:creator>
      <content:encoded><![CDATA[${cdata(item.html)}]]></content:encoded>${media}
    </item>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>The Stoner Post</title>
    <link>${ORIGIN}/</link>
    <atom:link href="${ORIGIN}/feed-full.xml" rel="self" type="application/rss+xml"/>
    <image>
      <url>${ORIGIN}/icon-512.png</url>
      <title>The Stoner Post</title>
      <link>${ORIGIN}/</link>
    </image>
    <description>${xmlEscape(SITE.meta)}</description>
    <language>en-us</language>
    <pubDate>${rfc822(items[0] ? items[0].date : "2026-12-02")}</pubDate>
    <lastBuildDate>${rfc822(items[0] ? items[0].date : "2026-12-02")}</lastBuildDate>
${rows}
  </channel>
</rss>
`;
}

function sitemapEntries({ editions, culture, grow, stories = [], reviews = [], strain, recipe, potw, showArchive }) {
  const latest = editions[0].date;
  const columnDate = (articles) => (articles[0] ? articles[0].date : latest);
  const strainDate = `${strain.month}-01` > latest ? `${strain.month}-01` : latest;
  const entries = [
    ["/", latest],
    ["/news/", latest],
    ["/reviews/", reviews[0] ? reviews[0].date : latest],
    ["/pop-culture/", stories.some((story) => story.categoryClass === "pop") ? stories.find((story) => story.categoryClass === "pop").date : latest],
    ["/deals/", latest],
    ["/munchies/", latest],
    ["/culture/", (latestCultureLifestyle(culture, stories) || { date: latest }).date],
    ["/grow/", columnDate(grow)],
    ["/strains/", strainDate],
    ["/recipes/", recipe.weekOf],
    ["/photos/", potw.weekOf],
    ["/about/", latest],
    ["/media-kit/", latest],
    ["/privacy/", latest],
    ["/guide/", latest],
    ["/giveaway/", latest],
    ["/giveaway/rules/", latest],
  ];
  for (const edition of editions) entries.push([`/editions/${edition.date}/`, edition.date]);
  for (const article of culture) entries.push([article.path, article.date]);
  for (const article of grow) entries.push([article.path, article.date]);
  for (const story of stories) entries.push([story.path || storyPath(story), story.updated || story.date]);
  for (const review of reviews) entries.push([review.path, review.date]);
  if (showArchive) entries.push(["/archive/", latest]);
  return entries;
}

function renderSitemap(entries) {
  const rows = entries.map(([url, lastmod]) => `  <url><loc>${xmlEscape(ORIGIN + url)}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

function renderNewsSitemap(stories, latestDate) {
  const cutoff = new Date(`${latestDate}T12:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - 1);
  const cutoffIso = cutoff.toISOString().slice(0, 10);
  const recent = stories.filter((story) => story.date >= cutoffIso);
  const rows = recent.map((story) => `  <url>
    <loc>${xmlEscape(ORIGIN + (story.path || storyPath(story)))}</loc>
    <news:news>
      <news:publication><news:name>The Stoner Post</news:name><news:language>en</news:language></news:publication>
      <news:publication_date>${publishedStamp(story.date)}</news:publication_date>
      <news:title>${xmlEscape(plain(story.headline))}</news:title>
    </news:news>
  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${rows}\n</urlset>\n`;
}

function buildSite({ editions, potw, strain, recipe, culture = [], grow = [], stories = [], reviews = [], outDir }) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const showArchive = editions.length > 1;
  const latest = editions[0];

  fs.writeFileSync(path.join(outDir, "index.html"), renderEditionPage(latest, {
    prefix: "",
    canonicalPath: "/",
    showArchive,
    potw,
    strain,
    recipe,
    culture,
    grow,
    stories,
    reviews,
  }));

  for (const edition of editions) {
    const dir = path.join(outDir, "editions", edition.date);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), renderEditionPage(edition, {
      prefix: "../../",
      canonicalPath: `/editions/${edition.date}/`,
      showArchive,
      potw,
      strain,
      recipe,
      culture,
      grow,
      stories,
      reviews,
    }));
  }

  const sectionPrefix = "../";
  const writeSection = (slug, title, description, body, jsonLd, ogType, ogImage) => {
    const dir = path.join(outDir, slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), pageShell(title, description, `/${slug}/`, sectionPrefix, body, showArchive, jsonLd, ogType, ogImage));
  };
  const catalog = stories.length ? stories : editionStories(latest, []);
  const leadLine = (catalog[0] && catalog[0].headline) || latest.topStories.lead.headline;
  writeSection("news", "The Stoner Post News", clip(`The Stoner Post news, newest first. Latest: ${leadLine}`), renderNewsPage(catalog, sectionPrefix));
  const popStories = catalog.filter((story) => story.categoryClass === "pop");
  writeSection("pop-culture", "The Stoner Post Pop Culture", popStories[0] ? clip(popStories[0].dek) : "Cannabis in mainstream shows, movies, music, and celebrity news.", renderPopCulturePage(catalog, sectionPrefix));
  const mergedLatest = latestCultureLifestyle(culture, catalog);
  writeSection("culture", "The Stoner Post Lifestyle & Culture", mergedLatest ? clip(mergedLatest.dek) : "Culture columns, plus apparel, streetwear, gear, munchies, energy drinks, games, and events. Nothing is filed yet.", renderCultureLifestylePage(catalog, culture, sectionPrefix));
  const lifestyleDir = path.join(outDir, "lifestyle");
  fs.mkdirSync(lifestyleDir, { recursive: true });
  const lifestyleBody = `<main id="top" class="wrap"><section class="sec"><div class="sec-h"><h2>${esc(CULTURE_LIFESTYLE_NAME)}</h2><p>This section now lives at <a href="../culture/">Lifestyle &amp; Culture</a>.</p></div></section></main>`;
  fs.writeFileSync(path.join(lifestyleDir, "index.html"), pageShell(
    "The Stoner Post Lifestyle & Culture",
    "Culture columns, plus apparel, streetwear, gear, munchies, energy drinks, games, and events. This section now lives at /culture/.",
    "/culture/",
    sectionPrefix,
    lifestyleBody,
    showArchive,
    undefined,
    undefined,
    undefined,
    "../culture/",
  ));
  writeSection("reviews", "The Weekly Burn", reviews[0] ? clip(reviews[0].dek) : "Weekly first-hand reviews by Publisher Sean Burns. Nothing filed yet.", renderReviewsIndex(reviews, sectionPrefix));
  for (const review of reviews) {
    const rel = review.path.replace(/^\//, "").replace(/\/$/, "");
    const dir = path.join(outDir, rel);
    fs.mkdirSync(dir, { recursive: true });
    const prefix = "../".repeat(rel.split("/").length);
    fs.writeFileSync(path.join(dir, "index.html"), pageShell(
      `${review.title} · The Weekly Burn`,
      review.dek,
      review.path,
      prefix,
      renderReviewArticle(review, prefix),
      showArchive,
      storyJsonLd({ headline: review.title, dek: review.dek, path: review.path, date: review.date, updated: review.date, image: review.image }),
      "article",
      ogImageFor(review.image),
    ));
  }
  for (const story of stories) {
    const rel = (story.path || storyPath(story)).replace(/^\//, "").replace(/\/$/, "");
    const dir = path.join(outDir, rel);
    fs.mkdirSync(dir, { recursive: true });
    const prefix = "../".repeat(rel.split("/").length);
    fs.writeFileSync(path.join(dir, "index.html"), pageShell(
      `${story.headline} · The Stoner Post`,
      story.dek || story.body,
      story.path || storyPath(story),
      prefix,
      renderStoryArticle(story, prefix, stories),
      showArchive,
      storyJsonLd(story),
      "article",
      ogImageFor(story.image),
    ));
  }
  writeSection("deals", "The Stoner Post SoCal Deals", clip(`Licensed California retail deals checked ${latest.dateDisplay}. The closest shops to Temecula are in Vista and Wildomar.`), renderDealsPage(editions, sectionPrefix), undefined, undefined, ogImageFor(SITE.sectionImages.deals));
  writeSection("munchies", "The Stoner Post Munchies", clip(`National Food Day and snack stops for ${latest.dateDisplay}. Adults 21+.`), renderMunchiesPage(editions, sectionPrefix), undefined, undefined, ogImageFor(SITE.sectionImages.munchies));
  writeSection("strains", `The Stoner Post Strains · ${strain.strain}`, clip(`${strain.strain} is Strain of the Month. ${strain.blurb}`), `<main id="top" class="wrap">${shareLink(sectionPrefix, "/strains/", "The Stoner Post Strains")}${renderStrain(strain, sectionPrefix)}${editions.map((edition, index) => `<section class="sec"><div class="sec-h"><h2>Picks · ${esc(edition.dateDisplay)}</h2></div>${renderPicks(edition, index === 0 ? "picks" : `picks-${edition.date}`)}</section>`).join("")}</main>`, undefined, undefined, strain.og ? ogImageFor({ og: strain.og.image, alt: strain.og.alt }) : undefined);
  writeSection("recipes", `The Stoner Post Recipes · ${recipe.title}`, clip(recipe.intro), `<main id="top" class="wrap">${shareLink(sectionPrefix, "/recipes/", recipe.title)}${renderRecipe(recipe)}</main>`);
  writeSection("photos", `The Stoner Post Photos · ${potw.title}`, clip(potw.caption), `<main id="top" class="wrap">${shareLink(sectionPrefix, "/photos/", "The Stoner Post Picture of the Week")}${renderPicture(potw, sectionPrefix)}</main>`);
  const growIndex = renderColumnIndex(grow, "grow", "Grow", "Weekly home-grow notes from The Stoner Post Grow Desk. Adults 21+ only. Check your state and local law. California allows adults 21+ to grow up to six plants.", sectionPrefix);
  writeSection("grow", "The Stoner Post Grow", grow[0] ? clip(grow[0].dek) : "Weekly Grow Tips from The Stoner Post Grow Desk for adults 21+. Nothing is filed yet.", growIndex.replace("</main>", `${renderGrowForm()}</main>`));
  writeSection("about", "About The Stoner Post", "The Stoner Post is a daily 21+ cannabis magazine from BurnsChronik Studios in Temecula, California. Sean Burns is editor-in-chief.", renderAbout(sectionPrefix));
  writeSection("media-kit", "The Stoner Post Media Kit", "For event organizers, PR teams, and brands. Audience stats available on request.", renderMediaKit(sectionPrefix));
  writeSection("privacy", "The Stoner Post Privacy", "How The Stoner Post handles visits, photo and grow submissions, a future newsletter, and ads. Adults 21+. No accounts and no sales.", renderPrivacy(sectionPrefix));
  writeSection("guide", "Licensed shops near Temecula", "A free guide to 31 state-licensed cannabis shops near Temecula. Licenses checked December 4, 2026. Adults 21+.", renderGuide(sectionPrefix));
  writeSection("giveaway", "The 1,000 Club", "No purchase necessary. When The Stoner Post newsletter hits 1,000 confirmed subscribers, or on March 31, 2027, we draw three winners. Adults 21+.", renderGiveaway(sectionPrefix), undefined, undefined, GIVEAWAY_OG);
  const giveawayRulesDir = path.join(outDir, "giveaway", "rules");
  fs.mkdirSync(giveawayRulesDir, { recursive: true });
  fs.writeFileSync(path.join(giveawayRulesDir, "index.html"), pageShell(
    "Official Rules · The 1,000 Club",
    "Official Rules for The Stoner Post 1,000 Club Giveaway. No purchase necessary. Adults 21+. Void where prohibited.",
    "/giveaway/rules/",
    "../../",
    renderGiveawayRules("../../"),
    showArchive,
    undefined,
    undefined,
    GIVEAWAY_OG
  ));
  for (const article of [...culture, ...grow]) {
    const folder = article.path.startsWith("/grow/") ? "grow" : "culture";
    const sectionName = folder === "grow" ? "The Stoner Post Grow" : "The Stoner Post Lifestyle & Culture";
    const dir = path.join(outDir, folder, article.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), pageShell(`${sectionName} · ${article.title}`, article.dek, article.path, "../../", renderArticle(article, "../../"), showArchive, columnArticleLd(article), "article", ogImageFor(article.image)));
  }

  if (showArchive) {
    const dir = path.join(outDir, "archive");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), renderArchivePage(editions, { prefix: "../" }));
  }

  copyDir(path.join(ROOT, "assets", "css"), path.join(outDir, "css"));
  copyDir(path.join(ROOT, "assets", "fonts"), path.join(outDir, "fonts"));
  const imageDest = path.join(outDir, potw.image);
  fs.mkdirSync(path.dirname(imageDest), { recursive: true });
  fs.copyFileSync(potw.src, imageDest);
  fs.copyFileSync(path.join(ROOT, "assets", "images", "og.png"), path.join(outDir, "images", "og.png"));
  fs.copyFileSync(path.join(ROOT, "assets", DEFAULT_OG), path.join(outDir, DEFAULT_OG));
  const articleImages = path.join(ROOT, "assets", "images", "articles");
  if (fs.existsSync(articleImages)) copyDir(articleImages, path.join(outDir, "images", "articles"));
  const houseAdsImages = path.join(ROOT, "assets", "images", "house-ads");
  if (fs.existsSync(houseAdsImages)) copyDir(houseAdsImages, path.join(outDir, "images", "house-ads"));
  for (const name of ["og.svg", "wordmark-compact-on-dark.svg", "wordmark-compact-on-light.svg"]) {
    fs.copyFileSync(path.join(ROOT, "assets", "images", name), path.join(outDir, "images", name));
  }
  for (const [src, dest] of [
    ["favicon.svg", "favicon.svg"], ["favicon.ico", "favicon.ico"], ["favicon-16.png", "favicon-16.png"],
    ["favicon-32.png", "favicon-32.png"], ["favicon-48.png", "favicon-48.png"],
    ["apple-touch-icon-180.png", "apple-touch-icon.png"], ["icon-192.png", "icon-192.png"],
    ["icon-512.png", "icon-512.png"], ["site.webmanifest", "site.webmanifest"],
  ]) {
    fs.copyFileSync(path.join(ROOT, "assets", "icons", src), path.join(outDir, dest));
  }
  const strainImages = [];
  if (strain.src) strainImages.push({ src: strain.src, image: strain.image });
  for (const photo of strain.photos || []) {
    if (photo.src) strainImages.push({ src: photo.src, image: photo.image });
  }
  if (strain.og && strain.og.src) strainImages.push({ src: strain.og.src, image: strain.og.image });
  for (const photo of strainImages) {
    const dest = path.join(outDir, photo.image);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(photo.src, dest);
  }
  for (const review of reviews) {
    for (const photo of review.photos || []) {
      if (!photo.src) continue;
      const dest = path.join(outDir, photo.image);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(photo.src, dest);
    }
  }

  fs.writeFileSync(path.join(outDir, "CNAME"), "thestonerpost.com\n");
  fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
  fs.writeFileSync(path.join(outDir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\nSitemap: ${ORIGIN}/news-sitemap.xml\n`);
  fs.writeFileSync(path.join(outDir, `${INDEXNOW_KEY}.txt`), `${INDEXNOW_KEY}\n`);
  const entries = sitemapEntries({ editions, culture, grow, stories, reviews, strain, recipe, potw, showArchive });
  fs.writeFileSync(path.join(outDir, "sitemap.xml"), renderSitemap(entries));
  fs.writeFileSync(path.join(outDir, "news-sitemap.xml"), renderNewsSitemap(stories.length ? stories : [], editions[0].date));
  fs.writeFileSync(path.join(outDir, "feed.xml"), renderFeed(feedItems(stories.length ? stories : catalog, culture, grow, reviews)));
  fs.writeFileSync(path.join(outDir, "feed-full.xml"), renderFullFeed(fullFeedItems(stories.length ? stories : catalog, culture, grow, reviews)));
  fs.writeFileSync(path.join(outDir, "404.html"), renderDocument({
    title: "Page not found — The Stoner Post",
    description: "That page is not on The Stoner Post.",
    canonicalPath: "/404.html",
    prefix: "/",
    topLeft: `<span><strong>404</strong> · Page not found</span>`,
    main: `<main id="top" class="wrap"><section class="sec"><div class="sec-h"><h2>Page not found</h2><p>That link does not match a page on The Stoner Post.</p></div><p><a class="src" href="/">Back to the front page</a></p></section></main>`,
    showArchive,
    fine: `${VISIT_NOTE} Fonts: Barlow Condensed and Inter (SIL OFL), bundled locally. The name is set in Barlow Condensed.`,
  }));

  assertOutput(outDir, editions, potw, { stories, reviews, culture, grow });
  return outDir;
}

function assertOutput(outDir, editions, potw, { stories = [], reviews = [], culture = [], grow = [] } = {}) {
  const files = walk(outDir);
  const rel = (file) => path.relative(outDir, file);
  if (files.some((file) => rel(file).startsWith("notes"))) fail("notes/ was copied into the published site");
  const cname = fs.readFileSync(path.join(outDir, "CNAME"), "utf8").trim();
  if (cname !== "thestonerpost.com") fail("CNAME is missing or wrong");
  if (!fs.existsSync(path.join(outDir, ".nojekyll"))) fail(".nojekyll is missing");
  const robots = fs.readFileSync(path.join(outDir, "robots.txt"), "utf8");
  if (!/User-agent:\s*\*/.test(robots) || !/Allow:\s*\//.test(robots)) fail("robots.txt must allow crawlers");

  const htmlFiles = files.filter((file) => file.endsWith(".html"));
  for (const file of htmlFiles) {
    const text = fs.readFileSync(file, "utf8");
    const name = rel(file);
    if (/noindex/i.test(text)) fail(`${name} still contains noindex`);
    if (/preview-bar|>PREVIEW</.test(text)) fail(`${name} still contains the preview banner`);
    if (!text.includes(BEACON)) fail(`${name} is missing the Cloudflare Web Analytics beacon`);
    if (!text.includes(VISIT_NOTE)) fail(`${name} is missing the analytics disclosure`);
    if (!text.includes(KIT_SIGNUP)) fail(`${name} is missing the Kit signup`);
    for (const match of text.matchAll(/<script\b[^>]*\bsrc=['"]([^'"]+)['"]/gi)) {
      if (!ALLOWED_SCRIPTS.has(match[1])) fail(`${name} loads an external script: ${match[1]}`);
    }
    if (/<link[^>]*rel=["']stylesheet["'][^>]*href=["']https?:/i.test(text)) fail(`${name} loads an external stylesheet`);
    if (/<img[^>]+src=["']https?:/i.test(text)) fail(`${name} loads an external image`);
    if (/<iframe/i.test(text)) fail(`${name} contains an iframe`);
    if (/url\(\s*['"]?https?:/i.test(text)) fail(`${name} has a remote url()`);
    if (!text.includes('id="gate"')) fail(`${name} is missing the 21+ gate`);
    if (!text.includes('name="color-scheme"') || !text.includes('name="theme-color"')) fail(`${name} is missing the theme color tags`);
    if (!text.includes("stoner-post-theme") || !text.includes("data-theme-choice")) fail(`${name} is missing the theme toggle`);
    if (!text.includes("mailto:tips@thestonerpost.com")) fail(`${name} is missing the studio email`);
    assertLocalRefs(outDir, file, text);
  }

  const css = fs.readFileSync(path.join(outDir, "css", "style.css"), "utf8");
  if (/url\(\s*['"]?https?:/i.test(css) || /@import/i.test(css)) fail("css/style.css requests a remote asset");
  if (!css.includes("#0f1115") || !css.includes('html[data-theme="light"]')) fail("css/style.css is missing the dark theme");
  const notFound = fs.readFileSync(path.join(outDir, "404.html"), "utf8");
  if (!notFound.includes("Page not found") || !notFound.includes('href="/css/style.css"')) fail("404.html is missing or points at the wrong stylesheet");
  for (const match of css.matchAll(/url\(([^)]+)\)/g)) {
    const raw = match[1].trim().replace(/^['"]|['"]$/g, "");
    if (raw.startsWith("data:")) continue;
    const target = path.resolve(path.join(outDir, "css"), raw);
    if (!target.startsWith(outDir + path.sep) || !fs.existsSync(target)) fail(`css references a missing file: ${raw}`);
  }

  const sitemap = fs.readFileSync(path.join(outDir, "sitemap.xml"), "utf8");
  if (!sitemap.includes("<lastmod>")) fail("sitemap.xml is missing lastmod");
  for (const loc of ["/about/", "/privacy/", "/guide/", "/giveaway/", "/giveaway/rules/", "/recipes/", "/strains/", "/news/", `/editions/${editions[0].date}/`]) {
    if (!sitemap.includes(`${ORIGIN}${loc}`)) fail(`sitemap.xml is missing ${loc}`);
  }
  const newsMap = fs.readFileSync(path.join(outDir, "news-sitemap.xml"), "utf8");
  if (stories.length && !newsMap.includes("<news:publication_date>")) fail("news-sitemap.xml has no recent stories");
  if (!fs.readFileSync(path.join(outDir, "robots.txt"), "utf8").includes("/news-sitemap.xml")) fail("robots.txt must list news-sitemap.xml");
  if (fs.readFileSync(path.join(outDir, `${INDEXNOW_KEY}.txt`), "utf8").trim() !== INDEXNOW_KEY) fail("IndexNow key file is wrong");
  const feed = fs.readFileSync(path.join(outDir, "feed.xml"), "utf8");
  if (!feed.includes("<item>") || !feed.includes(editions[0].topStories.lead.headline)) fail("feed.xml is missing the latest story");
  if (feed.includes("PLACEHOLDER")) fail("feed.xml includes an unpublished placeholder");
  const fullFeed = fs.readFileSync(path.join(outDir, "feed-full.xml"), "utf8");
  if (!fullFeed.includes("<item>") || !fullFeed.includes("<content:encoded>")) fail("feed-full.xml is missing full-text items");
  if (!fullFeed.includes("<dc:creator>") || !fullFeed.includes("<pubDate>") || !fullFeed.includes("<guid")) fail("feed-full.xml is missing byline, date, or guid");
  if (!fullFeed.includes("media:content") || !fullFeed.includes("<enclosure ") || !fullFeed.includes("<media:thumbnail")) fail("feed-full.xml is missing lead-image enclosure, media:content, or media:thumbnail");
  if (!/<channel>[\s\S]*?<pubDate>/.test(fullFeed)) fail("feed-full.xml is missing a channel pubDate");
  if (!fullFeed.includes("Adults 21+")) fail("feed-full.xml is missing the 21+ line");
  if (fullFeed.includes("PLACEHOLDER") || /\bSNN\b/.test(fullFeed) || fullFeed.includes("Stoner News Network")) {
    fail("feed-full.xml includes unpublished copy or retired branding");
  }
  const expectedFull = stories.length + culture.length + grow.length + reviews.length;
  const fullCount = (fullFeed.match(/<item>/g) || []).length;
  if (stories.length && fullCount !== expectedFull) fail(`feed-full.xml has ${fullCount} items, expected ${expectedFull}`);
  const hempFeature = culture.find((article) => article.slug === "hemp-cliff-dec-11-guide");
  if (hempFeature && !fullFeed.includes("How we got to a one-week fuse")) fail("feed-full.xml is missing the hemp feature's full text");
  const reviewSource = reviews[0] && reviews[0].sources && reviews[0].sources[0];
  const reviewSourceUrl = reviewSource && (reviewSource.url || reviewSource.href);
  if (reviewSourceUrl && !fullFeed.includes(typeof reviewSourceUrl === "string" ? reviewSourceUrl : reviewSourceUrl.href)) {
    fail("feed-full.xml is missing review source links");
  }
  const home = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
  if (!home.includes(esc(editions[0].topStories.lead.headline))) fail("Homepage is not the latest edition");
  if (!home.includes(`rel="canonical" href="${ORIGIN}/"`)) fail("Homepage canonical is not /");
  if (!home.includes('"@type":"WebSite"') && !home.includes('"@type": "WebSite"')) fail("Homepage is missing WebSite JSON-LD");
  if (!home.includes("application/rss+xml")) fail("Homepage is missing the feed link");
  const about = fs.readFileSync(path.join(outDir, "about", "index.html"), "utf8");
  if (!about.includes("No medical claims")) fail("About page is missing the medical-claims rule");
  if (!about.includes("On the ground")) fail("About page is missing the live-events section");
  const mediaKit = fs.readFileSync(path.join(outDir, "media-kit", "index.html"), "utf8");
  if (!mediaKit.includes("taste tests and firsthand reviews")) fail("Media kit is missing live event coverage");
  if (!mediaKit.includes("in person")) fail("Media kit does not say The Stoner Post attends events in person");
  const privacy = fs.readFileSync(path.join(outDir, "privacy", "index.html"), "utf8");
  if (!privacy.includes("https://kit.com/privacy")) fail("Privacy page is missing Kit's privacy policy");
  if (!privacy.includes("unsubscribe from any email")) fail("Privacy page is missing the unsubscribe line");
  if (!privacy.includes("Mantis Ad Network")) fail("Privacy page is missing the ads note");
  if (!privacy.includes("house ads")) fail("Privacy page is missing the house-ads note");
  if (!privacy.includes("do not use tracking pixels")) fail("Privacy page is missing the house-ads tracking note");
  const ads = loadHouseAds();
  const homeHas = (name) => home.includes(`data-house-ad="${name}"`);
  if (!homeHas("feed") || !homeHas("banner") || !homeHas("footer")) fail("Homepage is missing a house-ad placement");
  if (!home.includes("From our studio")) fail("Homepage is missing the house-ad label");
  if (home.includes("Winterfrost") || home.toLowerCase().includes("inkplan")) fail("Homepage includes the workbook ad that should stay off");
  const storySample = stories[0] && (stories[0].path || "").replace(/^\//, "").replace(/\/$/, "");
  if (storySample) {
    const storyHtml = fs.readFileSync(path.join(outDir, storySample, "index.html"), "utf8");
    if (!storyHtml.includes('data-house-ad="article"')) fail("Story pages are missing the end-of-article house ad");
    if (!storyHtml.includes('data-house-ad="footer"')) fail("Story pages are missing the footer house ad");
    const canonical = ORIGIN + (stories[0].path || storyPath(stories[0]));
    if (!storyHtml.includes(`sharer.php?u=${encodeURIComponent(canonical)}`)) fail("Story page Facebook share is missing the canonical URL");
    const xHref = xIntent(canonical, stories[0].headline);
    if (!storyHtml.includes(`href="${esc(xHref)}"`)) fail("Story page X share link changed");
    if (!storyHtml.includes("Share on Instagram") || !storyHtml.includes('class="share-instagram"') || !storyHtml.includes(`data-share-url="${esc(canonical)}"`)) fail("Story page is missing the Instagram share button");
  }
  for (const file of htmlFiles) {
    const text = fs.readFileSync(file, "utf8");
    const name = rel(file);
    if (/doubleclick|googlesyndication|adnxs|adsense|taboola|outbrain/i.test(text)) fail(`${name} contains third-party ad code`);
    if (/connect\.facebook\.net|fbevents|fbq\s*\(|facebook\.net\/en_US\/sdk/i.test(text)) fail(`${name} loads a Facebook SDK or pixel`);
    if (text.includes("data-house-ad=") && /play\.google\.com|burnschronikstudios\.com/.test(text) === false) {
      fail(`${name} has a house ad without a studio or Play Store link`);
    }
  }
  for (const item of ads.items) {
    if (!fs.existsSync(path.join(outDir, item.icon)) || !fs.existsSync(path.join(outDir, item.art))) {
      fail(`Published site is missing house-ad art for ${item.id}`);
    }
  }
  if ((home.match(/thestonerpost\.kit\.com\/c23446c882\/index\.js/g) || []).length < 2) {
    fail("Homepage is missing the larger signup and the footer signup");
  }
  if ((home.match(/thestonerpost\.kit\.com\/fade8d8d9a/g) || []).length < 2) {
    fail("Homepage is missing the shop guide CTA on the larger signup and the footer signup");
  }
  const guide = fs.readFileSync(path.join(outDir, "guide", "index.html"), "utf8");
  if (!guide.includes(SHOP_GUIDE_URL)) fail("Guide page is missing the Kit download link");
  if (!guide.includes("Adults 21+ only")) fail("Guide page is missing the 21+ line");
  if (!guide.includes("not sponsored")) fail("Guide page is missing the not-sponsored disclosure");
  if (/http-equiv=["']refresh/i.test(guide) || /location\.(href|replace)\s*[=(][^;]*fade8d8d9a/.test(guide)) fail("Guide page must not auto-redirect to Kit");

  const giveawayPage = fs.readFileSync(path.join(outDir, "giveaway", "index.html"), "utf8");
  const giveawayRulesPage = fs.readFileSync(path.join(outDir, "giveaway", "rules", "index.html"), "utf8");
  if (!giveawayPage.includes("thestonerpost.kit.com/f1bf8a9143/index.js")) fail("Giveaway page is missing the dedicated Kit giveaway form");
  if (!giveawayPage.includes("thestonerpost.kit.com/c23446c882/index.js")) fail("Giveaway page footer is missing the standard Kit signup");
  if (!giveawayPage.includes("giveaway/rules/")) fail("Giveaway page is missing the Official Rules link");
  if (!giveawayPage.includes("No purchase or payment of any kind is necessary")) fail("Giveaway page is missing the no-purchase line");
  if (!giveawayPage.includes("21+")) fail("Giveaway page is missing the 21+ notice");
  if (!giveawayPage.includes(`content="${ORIGIN}/${GIVEAWAY_ART.og}"`)) fail("Giveaway page og:image is not the giveaway art");
  for (const rel of [GIVEAWAY_ART.hero1280, GIVEAWAY_ART.hero640, GIVEAWAY_ART.og]) {
    if (!fs.existsSync(path.join(outDir, rel))) fail(`Giveaway art ${rel} was not copied into the site`);
  }
  if (GIVEAWAY.countKnown) {
    if (!giveawayPage.includes("of 1,000") && !giveawayPage.includes("of 1,000".replace(",", "\u00a0"))) fail("Giveaway page is missing the 1,000 progress goal");
    if (GIVEAWAY.confirmedCount !== 0 && !giveawayPage.includes(`${GIVEAWAY.confirmedCount}`)) fail("Giveaway page is missing the manual subscriber count");
  } else {
    if (!giveawayPage.includes("Unlocks at 1,000 confirmed subscribers")) fail("Giveaway page is missing the unlock milestone line");
    if (giveawayPage.includes("0 of 1,000")) fail("Giveaway page must not show 0 of 1,000");
  }
  if (giveawayPage.includes("You're in, as long as") || giveawayPage.includes("You're not entered automatically") || giveawayPage.includes("Already get the newsletter")) fail("Giveaway page should not discuss existing subscribers");
  if (!giveawayPage.includes("By subscribing you confirm you are 21+")) fail("Giveaway page is missing the 21+ confirmation line");
  if (/lighter/i.test(giveawayPage) || /lighter/i.test(giveawayRulesPage)) fail("Giveaway public pages must not mention lighters");
  if (!giveawayRulesPage.includes(GIVEAWAY.startDateDisplay)) fail("Official Rules are missing the Start Date");
  if (!giveawayRulesPage.includes("[DATE]") || !giveawayRulesPage.includes("[TIME]")) fail("Official Rules must keep the Start Date placeholders until launch time is set");
  if (!giveawayPage.includes("[PACK CONTENTS + ARV PENDING]") || !giveawayRulesPage.includes("[PACK CONTENTS + ARV PENDING]")) fail("Giveaway pages must keep the pack contents and ARV placeholder until Sean fills them");
  if (/mystery session gear|trays or grinders|surprise extras/i.test(giveawayPage) || /mystery session gear|trays or grinders|surprise extras/i.test(giveawayRulesPage)) fail("Giveaway pages still mention mystery, trays, grinders, or surprise extras");
  if (/\$600 federal tax-reporting/.test(giveawayPage) || /\$600 federal tax-reporting/.test(giveawayRulesPage)) fail("Giveaway pages must not include the $600 tax-reporting sentence");
  if (!giveawayRulesPage.includes("No prize or prize item is provided or sponsored by a licensed cannabis business")) fail("Official Rules are missing the licensee prize line");
  if (!giveawayRulesPage.includes("A winner who is not 21 or older, or who cannot show it, forfeits the prize.")) fail("Official Rules are missing the age-forfeiture line");
  if (!giveawayRulesPage.includes("Method B entries do not count toward the 1,000 confirmed subscribers")) fail("Official Rules are missing the Method B count line");
  if (!giveawayRulesPage.includes("In all cases the drawing will take place no later than April 7, 2027")) fail("Official Rules are missing the April 7, 2027 drawing deadline");
  if (!giveawayRulesPage.includes("keep the list and the generator output")) fail("Official Rules are missing the documented drawing method");
  if (!giveawayRulesPage.includes("Each entrant also releases Instagram, Facebook, Meta, X and Kit")) fail("Official Rules are missing the platform release");
  if (!giveawayRulesPage.includes("Sponsor keeps entry information until the winners' prizes are delivered")) fail("Official Rules are missing the entry-data retention line");
  if (!privacy.includes("Sponsor keeps entry information until the winners' prizes are delivered")) fail("Privacy page is missing the giveaway data-retention paragraph");
  if (!giveawayRulesPage.includes("Sponsor will pay shipping") && !giveawayRulesPage.includes("Sponsor pays shipping")) fail("Official Rules must say Sponsor pays shipping");
  if (!giveawayPage.includes("rolling machine")) fail("Giveaway page should describe a rolling machine, not a tray or grinder");
  if (/winners are solely responsible[\s\S]{0,80}shipping/i.test(giveawayRulesPage)) fail("Official Rules must not say winners pay shipping");
  if (!home.includes("giveaway/") || !home.includes("The 1,000 Club")) fail("Homepage footer is missing the giveaway link");
  if (!giveawayRulesPage.includes("NO PURCHASE OR PAYMENT OF ANY KIND IS NECESSARY") && !giveawayRulesPage.includes("No purchase or payment of any kind is necessary to enter or win this sweepstakes")) fail("Official Rules are missing the no-purchase message");
  if (!giveawayRulesPage.includes(GIVEAWAY.amoeEmail) || !giveawayRulesPage.includes(GIVEAWAY.amoeSubject)) fail("Official Rules are missing the alternate method of entry");
  if (!giveawayRulesPage.includes("March 31, 2027")) fail("Official Rules are missing the close deadline");
  if (!giveawayRulesPage.includes("Three (3) winners") && !giveawayRulesPage.includes("three (3) potential winners")) fail("Official Rules are missing the three-winner drawing");
  if (!giveawayRulesPage.includes("Within seven (7) days after the Entry Period ends")) fail("Official Rules are missing the drawing window");
  for (const [name, html] of [["Giveaway page", giveawayPage], ["Official Rules", giveawayRulesPage]]) {
    if (html.includes("[TBD]")) fail(`${name} still has a [TBD] placeholder`);
    if (/\bSNN\b/.test(html) || html.includes("Stoner News Network")) fail(`${name} uses retired branding`);
  }
  if (!home.includes('href="privacy/"')) fail("Homepage footer is missing the privacy link");
  if (!home.includes("https://x.com/TheStonerPost")) fail("Homepage footer is missing the X follow link");
  if (!home.includes("https://www.facebook.com/profile.php?id=61597035548644")) fail("Homepage footer is missing the Facebook follow link");
  const footerFollow = (home.match(/<nav class="follow"[\s\S]*?<\/nav>/) || [])[0] || "";
  const followVisible = footerFollow.replace(/<!--[\s\S]*?-->/g, "");
  if (!followVisible.includes("https://www.instagram.com/thestonerpostmag/")) fail("Homepage footer is missing the Instagram follow link");
  if (!home.includes("Share on X") || !home.includes("https://www.facebook.com/sharer/sharer.php?u=")) fail("Homepage is missing the X and Facebook share links");
  if (!home.includes("Share on Instagram") || !home.includes('class="share-instagram"')) fail("Homepage is missing the Instagram share button");
  if (!home.includes('class="share-copy"')) fail("Homepage is missing the copy-link button");
  if (!about.includes("mailto:tips@thestonerpost.com")) fail("About page is missing the desk email");
  const editionHtml = fs.readFileSync(path.join(outDir, "editions", editions[0].date, "index.html"), "utf8");
  const titleOf = (html) => (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  if (!titleOf(home) || titleOf(home) === titleOf(editionHtml)) fail("Homepage and edition titles are not unique");
  const newsHtml = fs.readFileSync(path.join(outDir, "news", "index.html"), "utf8");
  if (!newsHtml.includes("By The Stoner Post")) fail("News stories are missing the Stoner Post byline");
  if (newsHtml.includes("<em>On <em>Jimmy Kimmel")) fail("News river is nesting em tags around italic deks");
  if (!newsHtml.includes('class="river-dek"') || !newsHtml.includes("On <em>Jimmy Kimmel Live</em>, Snoop")) fail("Snoop dek should keep inline italics in one river-dek");
  const popPage = fs.readFileSync(path.join(outDir, "pop-culture", "index.html"), "utf8");
  for (const name of ["Seth Rogen", "The Gentlemen", "Harold", "Halima"]) {
    if (!popPage.includes(name)) fail(`Pop Culture page is missing ${name}`);
  }
  if (!home.includes('href="pop-culture/"')) fail("Homepage is missing the Pop Culture module");
  if (!home.includes('href="culture/"')) fail("Homepage is missing the Lifestyle & Culture module");
  if (home.includes('href="lifestyle/"')) fail("Homepage still links to the old Lifestyle section");
  if (!home.includes("Lifestyle &amp; Culture")) fail("Homepage is missing the Lifestyle & Culture label");
  if (!home.includes('href="reviews/"')) fail("Homepage is missing The Weekly Burn module");
  const culturePage = fs.readFileSync(path.join(outDir, "culture", "index.html"), "utf8");
  if (!culturePage.includes("Lifestyle &amp; Culture")) fail("Lifestyle & Culture page is missing its heading");
  if (!culturePage.includes("Cousin Walk")) fail("Lifestyle & Culture page is missing the culture column");
  if (!culturePage.includes("Snoop Dogg")) fail("Lifestyle & Culture page is missing the Culture story");
  const lifestyle = fs.readFileSync(path.join(outDir, "lifestyle", "index.html"), "utf8");
  if (!lifestyle.includes(`rel="canonical" href="${ORIGIN}/culture/"`)) fail("Lifestyle redirect is missing the /culture/ canonical");
  if (!lifestyle.includes('http-equiv="refresh"') || !lifestyle.includes("../culture/")) fail("Lifestyle redirect is missing the meta refresh");
  if (!lifestyle.includes("location.replace")) fail("Lifestyle redirect is missing the JavaScript redirect");
  if (sitemap.includes(`${ORIGIN}/lifestyle/`)) fail("sitemap.xml should not list the redirected /lifestyle/ URL");
  const reviewsPage = fs.readFileSync(path.join(outDir, "reviews", "index.html"), "utf8");
  if (!reviewsPage.includes("The Weekly Burn")) fail("Reviews page is missing the column name");
  if (!reviewsPage.includes('name="kind" value="review"')) fail("Reviews form is missing kind=review");
  if (!reviewsPage.includes("The%20Stoner%20Post%20Review%20Submission")) fail("Reviews mailto subject is wrong");
  if (!reviewsPage.includes('name="company"')) fail("Reviews form is missing the honeypot");
  if (!reviewsPage.includes("SomaRosa Mimosa: Great Citrus Flavor, an Even Burn, and a Decent High")) {
    fail("Reviews index is missing the SomaRosa Mimosa review");
  }
  if (!reviewsPage.includes("reviews/2026/12/03/somarosa-mimosa/")) fail("Reviews index is missing the SomaRosa review link");
  const somaReview = fs.readFileSync(path.join(outDir, "reviews", "2026", "12", "03", "somarosa-mimosa", "index.html"), "utf8");
  if (!somaReview.includes("somarosa-mimosa-bag.webp") || !somaReview.includes("somarosa-mimosa-label.webp")) {
    fail("SomaRosa review is missing its bag and label photos");
  }
  if (!somaReview.includes("Photo by Sean Burns")) fail("SomaRosa review is missing the photo credit");
  if (somaReview.includes('class="rating-card"')) fail("SomaRosa review must not show a score card");
  if (!fs.existsSync(path.join(outDir, "images", "somarosa-mimosa-bag.webp"))) fail("SomaRosa bag photo was not copied into the site");
  if (!fs.existsSync(path.join(outDir, "images", "somarosa-mimosa-label.webp"))) fail("SomaRosa label photo was not copied into the site");
  const strainsPage = fs.readFileSync(path.join(outDir, "strains", "index.html"), "utf8");
  for (const name of ["dirty-unicorn-buds.webp", "dirty-unicorn-cola.webp", "dirty-unicorn-trichomes.webp"]) {
    if (!strainsPage.includes(name)) fail(`Strain of the Month is missing ${name}`);
    if (!fs.existsSync(path.join(outDir, "images", name))) fail(`Strain photo ${name} was not copied into the site`);
  }
  if (!strainsPage.includes("used with permission")) fail("Strain of the Month is missing the photo credit");
  if (!strainsPage.includes("https://www.northatlanticseed.com/product/dirty-unicorn/")) fail("Strain of the Month credit is missing the product-page link");
  if (!about.includes("The Weekly Burn")) fail("About page is missing the reviews link");
  const privacyPage = fs.readFileSync(path.join(outDir, "privacy", "index.html"), "utf8");
  if (!privacyPage.includes("Review submissions")) fail("Privacy page is missing review submissions");
  if (!home.includes("Picture of the Week")) fail("Homepage is missing Picture of the Week");
  if (!home.includes("every day by 8 AM Pacific")) fail("Homepage is not on the daily schedule");
  const photosPage = fs.readFileSync(path.join(outDir, "photos", "index.html"), "utf8");
  if (!photosPage.includes("The%20Stoner%20Post%20Picture%20of%20the%20Week")) fail("Photo page mailto subject is wrong");
  if (!fs.existsSync(path.join(outDir, "images", "og.png"))) fail("OG image was not published");
  if (!fs.existsSync(path.join(outDir, DEFAULT_OG))) fail("Cache-busted default OG image was not published");
  if (!home.includes(`content="${ORIGIN}/${DEFAULT_OG}"`)) fail("Homepage still points og:image at the old default URL");
  if (home.includes(`content="${ORIGIN}/images/og.png"`)) fail("Homepage og:image should use the cache-busted default, not images/og.png");
  const strainsOg = "images/og-strains-dirty-unicorn.jpg";
  if (!strainsPage.includes(`content="${ORIGIN}/${strainsOg}"`)) fail("/strains/ is missing its Dirty Unicorn og:image");
  if (!strainsPage.includes('<meta property="og:image:width" content="1200">') || !strainsPage.includes('<meta property="og:image:height" content="630">')) {
    fail("/strains/ is missing og:image width or height");
  }
  if (!fs.existsSync(path.join(outDir, strainsOg))) fail("Strain OG image was not copied into the site");
  for (const file of walk(outDir).filter((item) => item.endsWith(".html") || item.endsWith(".xml"))) {
    const published = fs.readFileSync(file, "utf8");
    if (published.includes("Stoner News Network")) fail(`${path.relative(outDir, file)} still contains Stoner News Network`);
  }
  for (const name of ["favicon.svg", "favicon.ico", "apple-touch-icon.png", "site.webmanifest", "images/wordmark-compact-on-dark.svg", "images/wordmark-compact-on-light.svg"]) {
    if (!fs.existsSync(path.join(outDir, name))) fail(`${name} was not published`);
  }
  if (!home.includes('rel="icon"') || !home.includes("apple-touch-icon") || !home.includes("site.webmanifest")) fail("Homepage is missing favicon, apple-touch-icon or manifest links");
  if (!home.includes("wordmark-compact-on-dark.svg") || !home.includes('alt="The Stoner Post"')) fail("Homepage is missing the compact wordmark");
  if (!home.includes("stoner-post-theme") || !home.includes("stoner-post-21-ok")) fail("Homepage is missing the renamed theme or age-gate keys");
  if (!photosPage.includes(esc(potw.photographer)) || !photosPage.includes(esc(potw.license))) fail("Photo credit is missing");
  if (!fs.existsSync(path.join(outDir, potw.image))) fail("Picture of the Week image was not published");

  const withImages = [
    ...stories.map((item) => ({ item, file: (item.path || storyPath(item)).replace(/^\//, "") })),
    ...reviews.map((item) => ({ item, file: item.path.replace(/^\//, "") })),
    ...culture.map((item) => ({ item, file: item.path.replace(/^\//, "") })),
    ...grow.map((item) => ({ item, file: item.path.replace(/^\//, "") })),
  ].filter(({ item }) => item.image);
  for (const section of ["deals", "munchies"]) {
    if (SITE.sectionImages[section]) withImages.push({ item: { image: SITE.sectionImages[section] }, file: `${section}/` });
  }
  for (const { item, file } of withImages) {
    for (const key of ["image", "og"]) {
      if (!fs.existsSync(path.join(outDir, item.image[key]))) fail(`${item.image[key]} was not copied into the site`);
    }
    const text = fs.readFileSync(path.join(outDir, file, "index.html"), "utf8");
    if (!text.includes(`<figure class="hero">`) || !text.includes(esc(item.image.alt))) fail(`/${file} is missing its hero image`);
    if (!text.includes(`<meta property="og:image" content="${ORIGIN}/${item.image.og}">`)) fail(`/${file} is missing its og:image`);
  }

  const showArchive = editions.length > 1;
  const archivePath = path.join(outDir, "archive", "index.html");
  if (showArchive) {
    if (!fs.existsSync(archivePath)) fail("Archive page was not generated");
    if (!home.includes(">Archive<")) fail("Latest edition is missing the Archive nav link");
  } else if (fs.existsSync(archivePath) || home.includes(">Archive<")) {
    fail("Archive must stay unpublished until there is more than one edition");
  }

  for (const edition of editions) {
    const file = path.join(outDir, "editions", edition.date, "index.html");
    if (!fs.existsSync(file)) fail(`Missing /editions/${edition.date}/`);
    const text = fs.readFileSync(file, "utf8");
    if (!text.includes(esc(edition.topStories.lead.headline))) fail(`Edition ${edition.date} lost its lead headline`);
    if (!text.includes(`href="${prefixCss(2)}css/style.css"`) && !text.includes('href="../../css/style.css"')) {
      fail(`Edition ${edition.date} stylesheet path is wrong`);
    }
  }
}

function prefixCss() {
  return "../../";
}

function assertLocalRefs(outDir, file, text) {
  const refs = [];
  for (const match of text.matchAll(/(?:src|href)="([^"]+)"/g)) refs.push(match[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|#)/.test(ref)) continue;
    const clean = ref.split("#")[0].split("?")[0];
    if (!clean) continue;
    if (clean.startsWith("/")) {
      const rel = clean.slice(1);
      const candidate = clean.endsWith("/") || clean === "/" ? path.join(outDir, rel, "index.html") : path.join(outDir, rel);
      if (!candidate.startsWith(outDir + path.sep) && candidate !== outDir) fail(`${path.relative(outDir, file)} links outside the site: ${ref}`);
      if (!fs.existsSync(candidate)) fail(`${path.relative(outDir, file)} links to a missing file: ${ref}`);
      continue;
    }
    const resolved = path.resolve(path.dirname(file), clean);
    const rooted = resolved.endsWith(path.sep) ? resolved : resolved;
    if (!rooted.startsWith(outDir + path.sep) && rooted !== outDir) {
      fail(`${path.relative(outDir, file)} links outside the site: ${ref}`);
    }
    const candidate = clean.endsWith("/") ? path.join(resolved, "index.html") : resolved;
    if (!fs.existsSync(candidate)) fail(`${path.relative(outDir, file)} links to a missing file: ${ref}`);
  }
}

function selfTest(editions, potw, strain, recipe, culture, grow, stories, reviews = []) {
  // The fixture is issue 1 (2026-12-02); later editions must not replace it.
  const base = editions.find((e) => e.date === "2026-12-02") || editions[editions.length - 1];
  const copy = JSON.parse(JSON.stringify(base));
  copy.date = "2026-12-03";
  copy.issue = 2;
  copy.weekday = "Thursday";
  copy.dateDisplay = "December 3, 2026";
  copy.dateShort = "Thu., Dec. 3, 2026";
  copy.topStories.lead.headline = "Self-test headline for December 3";
  copy.deals.items[0].name = "Expired Test Shop";
  copy.deals.items[0].expiresOn = "2020-01-01";
  const fake = {
    date: "2026-12-03",
    slug: "self-test",
    lead: true,
    position: 1,
    category: "Federal law · Hemp",
    categoryClass: "fed",
    source: "The Stoner Post",
    published: "Published Dec. 3, 2026",
    headline: "Self-test headline for December 3",
    dek: "A self-test dek.",
    body: "A self-test dek. The rest of the summary stays on the page.",
    link: copy.topStories.lead.link,
    path: "/news/2026/12/03/self-test/",
  };
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "sp-self-"));
  const outOne = fs.mkdtempSync(path.join(os.tmpdir(), "sp-one-"));
  try {
    buildSite({ editions: [copy, base], potw, strain, recipe, culture, grow, stories: [fake, ...stories], reviews, outDir: out });
    const deals = fs.readFileSync(path.join(out, "deals", "index.html"), "utf8");
    if (deals.includes("Expired Test Shop")) fail("self-test: an expired deal stayed on the current deals page");
    const home = fs.readFileSync(path.join(out, "index.html"), "utf8");
    if (!home.includes("Self-test headline for December 3")) fail("self-test: homepage was not the newer edition");
    const archive = fs.readFileSync(path.join(out, "archive", "index.html"), "utf8");
    if (!archive.includes("2026-12-03") || !archive.includes("2026-12-02")) fail("self-test: archive list is incomplete");
    const older = fs.readFileSync(path.join(out, "editions", "2026-12-02", "index.html"), "utf8");
    if (!older.includes(">Archive<")) fail("self-test: older edition is missing Archive");
    if (!older.includes("Hemp Farmers to Congress")) fail("self-test: older edition lost its story");
    buildSite({ editions: [base], potw, strain, recipe, culture, grow, stories, reviews, outDir: outOne });
    console.log("self-test ok");
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
    fs.rmSync(outOne, { recursive: true, force: true });
  }
}

function main() {
  loadSite();
  const editions = loadEditions();
  const potw = loadPotw();
  const strain = loadStrain();
  const recipe = loadRecipe();
  const includeDrafts = process.argv.includes("--drafts");
  const culture = loadColumns("culture", "The Stoner Post Culture Desk", includeDrafts);
  const grow = loadColumns("grow", "The Stoner Post Grow Desk", includeDrafts);
  const stories = loadStories();
  const reviews = loadReviews(includeDrafts);
  if (process.argv.includes("--self-test")) {
    selfTest(editions, potw, strain, recipe, culture, grow, stories, reviews);
    return;
  }
  const outDir = path.join(ROOT, "dist");
  buildSite({ editions, potw, strain, recipe, culture, grow, stories, reviews, outDir });
  const archive = editions.length > 1 ? "archive page on" : "no archive link";
  console.log(`Built ${editions.length} edition(s) → dist/ (${archive})`);
  console.log(`Latest: ${editions[0].date} · picture week of ${potw.weekOf} · ${potw.bytes} bytes`);
}

try {
  main();
} catch (err) {
  console.error(err.site ? err.message : err.stack);
  process.exit(1);
}
