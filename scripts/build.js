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
const PENDING_LAWS = require("./pending-laws"); // Laws-in-your-state dock and pending laws tracker (Dec. 23, 2026). See "Pending laws" in README.md.
const STATE_LAWS = require("./state-laws"); // State laws map (Dec. 17, 2026). See "State laws map" in README.md.
const TOPIC_BADGES = require("./topic-badges"); // Option A compact illustrated topic badges (Dec. 20, 2026).
const MENU_POSTERS = require("./menu-posters"); // Option D Wide Poster Stack for the Menu drawer (Dec. 20, 2026).

const ROOT = path.resolve(__dirname, "..");
let PENDING = null; // set in buildSite from content/pending-laws.json
const ORIGIN = "https://thestonerpost.com";
const DEFAULT_OG = "images/og-2026-12-v2.png"; // Dec. 8, 2026: new file name so X/Facebook fetch the card without ™ on the slogan. Older cards stay published.
const DEFAULT_OG_ALT = "The Stoner Post, a daily 21+ cannabis magazine";
const HOME_TITLE = "The Stoner Post™: Cannabis News, Reviews and Culture for Adults 21+";
const TIPS_EMAIL = "tips@thestonerpost.com";
const INDEXNOW_KEY = "45287135bbe3ad724112e96c57324ee1";
const BUSINESS_EMAIL = "sean@thestonerpost.com";
const BUSINESS_PHONE = "(619) 719-1276";
const BUSINESS_PHONE_TEL = "+16197191276";
// Brand marks (Sean, Dec. 8, 2026): "The Stoner Post™" on prominent and first uses, slogan "Top Shelf News" (no ™ on the slogan, Sean Dec 8, 2026 11:11 PM). See "Brand" in README.md.
const BRAND_TM = "The Stoner Post™";
const SLOGAN = "Top Shelf News"; // slogan without ™ (Sean, Dec 8, 2026: "remove the trademarks on News, leave on the post")
// Positioning line (Sean, Dec. 10, 2026). About page only (Sean, Dec. 10, 10:10 PM: "only have it on our about page").
// The About lead paragraph and the About meta / og / twitter description read from it.
// Ending updated Dec. 27, 2026 (Sean approved): reviews, scores, and news coverage are never for sale; labeled sponsorships are allowed.
const POSITIONING_LINE = "The Stoner Post is a daily digital cannabis magazine for adults 21+, delivering no-nonsense national policy news, honest retail reviews, and verified SoCal deals. Our reviews, scores, and news coverage are never for sale.";
// Shorter search-result version (155 characters or less), built from the same ending so a one-line change above carries through.
const POSITIONING_META = (() => {
  let meta = POSITIONING_LINE
    .replace(/^The Stoner Post is a d/, "D")
    .replace(" for adults 21+, delivering ", " for adults 21+: ");
  // Search snippets get cut around 155 to 160 characters. If the longer ending pushes past that, trim words that don't change the meaning.
  if (meta.length > 158) meta = meta.replace("Daily digital ", "Daily ").replace("no-nonsense ", "").replace("honest retail reviews, and", "honest retail reviews and");
  // Keep the Dec. 27, 2026 ending whole inside the ~155-character search snippet.
  if (meta.length > 158) meta = meta.replace("national policy news", "policy news").replace("Our reviews, scores,", "Reviews, scores,");
  return meta;
})();
const TRADEMARK_LINE = "The Stoner Post and Top Shelf News are trademarks of BurnsChronik Studios.";
const VISIT_NOTE = "We count visits with Cloudflare Web Analytics, which uses no cookies. After the 21+ check we also load an X advertising pixel that may set cookies and track you across sites; see Privacy.";
const BEACON = "<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{\"token\": \"74684c2eb9364857877c68a96a18c7e2\"}'></script><!-- End Cloudflare Web Analytics -->";
const KIT_SIGNUP = `<script async data-uid="c23446c882" src="https://thestonerpost.kit.com/c23446c882/index.js"></script>`;
const GIVEAWAY_KIT_SIGNUP = `<script async data-uid="f1bf8a9143" src="https://thestonerpost.kit.com/f1bf8a9143/index.js"></script>`;
const XMAS = require("./giveaway-xmas.js");
const NEW_YEAR = require("./giveaway-new-year-2027.js");
const GIVEAWAY_ART = {
  hero1200: "images/giveaway/xmas-landing-hero-1200x630.webp",
  hero600: "images/giveaway/xmas-landing-hero-600x315.webp",
  og: "images/giveaway/xmas-landing-og-1200x630.jpg",
  alt: "Christmas Giveaway art for The Stoner Post. A prize pack of Gallant Gravity, rolling papers, filter tips, a grinder and stickers sits among wrapped gifts and holiday lights. Illustration. Adults 21+.",
};
const ALLOWED_SCRIPTS = new Set([
  "https://static.cloudflareinsights.com/beacon.min.js",
  "https://thestonerpost.kit.com/c23446c882/index.js",
  "https://thestonerpost.kit.com/f1bf8a9143/index.js",
  // https://static.ads-twitter.com/uwt.js is injected at runtime by loadXPixel after the 21+ check, not as a script src in the HTML.
]);
const SHOP_GUIDE_URL = "https://thestonerpost.kit.com/fade8d8d9a";
const MERCH_SHOP_URL = "https://shop.thestonerpost.com/";
const SCHEDULES = {
  daily: {
    taglineHtml: "A new edition every day by 8 AM Pacific. <em>Top Shelf News</em>",
    meta: "The Stoner Post: Top Shelf News. A cannabis magazine for adults 21+. A new edition every day by 8 AM Pacific. Top stories, SoCal deals, munchies and picks.",
    aboutHtml: "The Stoner Post is an online cannabis magazine for adults 21+, with a new edition every day by 8 AM Pacific, published by <strong>BurnsChronik Studios</strong>, Temecula, CA.",
    archive: "Past editions of The Stoner Post, a cannabis magazine for adults 21+ from BurnsChronik Studios. A new edition every day by 8 AM Pacific.",
  },
  mwf: {
    taglineHtml: "New editions every Monday, Wednesday &amp; Friday. <em>Top Shelf News</em>",
    meta: "The Stoner Post: Top Shelf News. A cannabis magazine for adults 21+. New editions every Monday, Wednesday, and Friday. Top stories, SoCal deals, munchies and picks.",
    aboutHtml: "The Stoner Post is an online cannabis magazine for adults 21+, with new editions every Monday, Wednesday, and Friday, published by <strong>BurnsChronik Studios</strong>, Temecula, CA.",
    archive: "Past editions of The Stoner Post, a cannabis magazine for adults 21+ from BurnsChronik Studios. New editions every Monday, Wednesday, and Friday.",
  },
  weekly: {
    taglineHtml: "New editions every Monday. <em>Top Shelf News</em>",
    meta: "The Stoner Post: Top Shelf News. A cannabis magazine for adults 21+. New editions every Monday. Top stories, SoCal deals, munchies and picks.",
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
// One home section per piece (Sean, Dec. 15, 2026: policy pieces were showing up in Lifestyle & Culture as well as News).
// A story's or column's categoryClass decides its section: fed, state, biz and sci go to News; cult and life go to
// Lifestyle & Culture; pop goes to Pop Culture. Grow columns live in Grow because of their folder. See "Sections and
// categories" in README.md. checkSections() fails the build when a label and a section disagree.
const NEWS_CLASSES = new Set(["fed", "state", "biz", "sci"]);
const SECTIONS = {
  news: { path: "/news/", name: "News" },
  culture: { path: "/culture/", name: CULTURE_LIFESTYLE_NAME },
  pop: { path: "/pop-culture/", name: "Pop Culture" },
  grow: { path: "/grow/", name: "Grow" },
  reviews: { path: "/reviews/", name: "Reviews" },
};
function sectionForClass(categoryClass) {
  if (categoryClass === "pop") return "pop";
  if (CULTURE_LIFESTYLE_CLASSES.has(categoryClass)) return "culture";
  return "news";
}
function columnSection(article) {
  return String(article.path).startsWith("/grow/") ? "grow" : sectionForClass(article.categoryClass);
}
// A news summary whose link points at our own full culture or grow piece (the "stub" a feature gets on /news/).
function ownPiecePath(story) {
  const href = story && story.link && story.link.href ? String(story.link.href) : "";
  const m = /^https:\/\/thestonerpost\.com(\/(?:culture|grow)\/[^/]+\/)$/.exec(href);
  return m ? m[1] : null;
}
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
  only(image, ["image", "og", "alt", "caption", "credit", "width", "height", "slider", "mobile"], where);
  if (image.mobile !== undefined) validateSliderImage(image.mobile, where + ".mobile");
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
  if (image.slider !== undefined) validateSliderImage(image.slider, `${where}.slider`);
}

// Optional homepage slider image (Dec. 18, 2026). When the article hero is custom art with its own headline,
// the top-stories slider can keep a different picture, usually the earlier photo, so the overlaid headline stays readable.
// Only the homepage slider reads it. Article pages, share images and story cards keep using image/og.
function validateSliderImage(slider, where) {
  if (!slider || typeof slider !== "object" || Array.isArray(slider)) fail(`${where} must be an object`);
  only(slider, ["image", "alt", "caption", "credit", "width", "height"], where);
  const rel = str(slider, "image", where);
  if (!ARTICLE_IMAGE_RE.test(rel)) fail(`${where}.image must look like images/articles/name-hero.webp`);
  const src = path.join(ROOT, "assets", rel);
  if (!fs.existsSync(src)) fail(`${where}.image does not match a file at assets/${rel}`);
  const bytes = fs.statSync(src).size;
  if (bytes > 300 * 1024) fail(`${where}.image is ${bytes} bytes. Keep it under 300KB.`);
  str(slider, "alt", where);
  if (slider.caption !== undefined && slider.caption !== "") str(slider, "caption", where);
  if (slider.credit !== undefined) validatePhotoCredit(slider.credit, `${where}.credit`);
  for (const key of ["width", "height"]) {
    if (slider[key] !== undefined && (!Number.isInteger(slider[key]) || slider[key] < 1)) fail(`${where}.${key} must be a positive integer`);
  }
}

// The picture the homepage slider shows for a story: its slider image when one is set, otherwise the story image.
function sliderImageOf(image) {
  if (!image || image.slider === undefined) return image;
  const s = image.slider;
  return { image: s.image, alt: s.alt, caption: s.caption, credit: s.credit, width: s.width || image.width, height: s.height || image.height };
}

// ---- Style #1 magazine article layout (Sean, Dec. 22, 2026) ----
// Every article page (news stories, Lifestyle & Culture, Grow, Pop Culture, Weekly Burn reviews) renders in the dark
// "Rolling Stone / GQ" feature layout: full-bleed hero that dissolves into the page, serif headline with an optional neon accent
// phrase, drop cap, and three optional magazine elements that sit inside the prose with no boxes:
//   accentPhrase  "Big SoCal"                      neon italic words inside the headline
//   inArticleArt  [{ src, alt, side, shape, afterParagraph, caption?, credit? }]   transparent PNG spot art, text wraps its outline
//   statCallout   { number, label, afterParagraph }   oversized neon number with the copy wrapping beside it
//   pullQuote     { text, kicker?, afterParagraph }   full-bleed glowing pull quote over the article's picture
// afterParagraph counts the body's plain paragraphs (not headings or lists): the element lands right after paragraph n.
// See "Style #1 article layout" in README.md. Pages without these fields still get the new look.
const S1_SPOT_RE = /^images\/articles\/spot\/[A-Za-z0-9][A-Za-z0-9._-]*\.png$/;
const S1_ART_CREDIT = "Original AI-generated editorial illustration by The Stoner Post";
let ART_SHAPES = null;

function artShapes() {
  if (!ART_SHAPES) {
    const file = path.join(ROOT, "content", "art-shapes.json");
    ART_SHAPES = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  }
  return ART_SHAPES;
}

// A plain paragraph block of a column body: a string, a {type:"p"} block, or an untyped {html} block.
function isProseBlock(block) {
  if (typeof block === "string") return true;
  if (!block || typeof block !== "object") return false;
  if (block.type === "p") return block.html !== POSTER_NOTE;
  return !block.type && typeof block.html === "string";
}

function pngSize(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 24 || buf.toString("latin1", 1, 4) !== "PNG") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

// Per-section spot art (Dec. 23, 2026). In a column or review body, an inArticleArt entry may say where it goes by topic
// instead of counting paragraphs: { "section": 2, "paragraph": 1 } = after paragraph 1 of the 2nd h2 section ("section": 0 is the
// intro above the first h2; "paragraph" defaults to 1). It is resolved here to the same afterParagraph number the rest of the build
// uses, so old files that use afterParagraph keep working. The art must be followed by at least one more paragraph in its own section,
// so the text has something to wrap and the float never runs into the next heading.
function resolveArtSections(item, where) {
  if (!Array.isArray(item.inArticleArt) || !Array.isArray(item.body)) return;
  const sections = [[]];
  let count = 0;
  for (const block of item.body) {
    if (block && typeof block === "object" && block.type === "h2") sections.push([]);
    else if (isProseBlock(block)) sections[sections.length - 1].push(++count);
  }
  item.inArticleArt.forEach((art, index) => {
    if (!art || typeof art !== "object") return;
    const at = `${where}.inArticleArt[${index}]`;
    if (art.section === undefined && art.paragraph === undefined) return;
    if (art.afterParagraph !== undefined) fail(`${at} uses either afterParagraph or section (+ paragraph), not both`);
    if (!Number.isInteger(art.section) || art.section < 0 || art.section >= sections.length) fail(`${at}.section must be a whole number from 0 (the intro) to ${sections.length - 1} (the number of h2 sections)`);
    const paragraph = art.paragraph === undefined ? 1 : art.paragraph;
    const list = sections[art.section];
    if (!Number.isInteger(paragraph) || paragraph < 1 || paragraph > list.length) fail(`${at}.paragraph must be a whole number from 1 to ${list.length} (the paragraphs in section ${art.section})`);
    if (paragraph === list.length) fail(`${at} would land on the last paragraph of section ${art.section}, with nothing left to wrap beside it. Use an earlier paragraph`);
    art.afterParagraph = list[paragraph - 1];
    delete art.section;
    delete art.paragraph;
  });
}

function validateStyleOneExtras(item, titleText, paragraphCount, where) {
  if (item.accentPhrase !== undefined) {
    const phrase = str(item, "accentPhrase", where);
    if (/[*<>]/.test(phrase)) fail(`${where}.accentPhrase must be plain words`);
    if (!plain(titleText).includes(phrase)) fail(`${where}.accentPhrase must be words that appear in the headline`);
  }
  const after = (obj, at) => {
    if (!Number.isInteger(obj.afterParagraph) || obj.afterParagraph < 1 || obj.afterParagraph > paragraphCount) {
      fail(`${at}.afterParagraph must be a whole number from 1 to ${paragraphCount} (the element lands after that paragraph of the body)`);
    }
  };
  if (item.inArticleArt !== undefined) {
    if (!Array.isArray(item.inArticleArt) || !item.inArticleArt.length) fail(`${where}.inArticleArt must be a non-empty array`);
    item.inArticleArt.forEach((art, index) => {
      const at = `${where}.inArticleArt[${index}]`;
      only(art, ["src", "alt", "side", "shape", "afterParagraph", "section", "paragraph", "caption", "credit"], at);
      const src = str(art, "src", at);
      if (!S1_SPOT_RE.test(src)) fail(`${at}.src must look like images/articles/spot/name.png (a transparent PNG)`);
      const abs = path.join(ROOT, "assets", src);
      if (!fs.existsSync(abs)) fail(`${at}.src does not match a file at assets/${src}`);
      const bytes = fs.statSync(abs).size;
      if (bytes > 250 * 1024) fail(`${at}.src is ${bytes} bytes. Keep spot art under 250KB.`);
      if (!pngSize(abs)) fail(`${at}.src is not a PNG file`);
      if (typeof art.alt !== "string") fail(`${at}.alt must be a string (use "" for purely decorative art)`);
      if (art.side !== "left" && art.side !== "right") fail(`${at}.side must be "left" or "right"`);
      if (art.shape !== undefined && art.shape !== "auto" && art.shape !== "circle") fail(`${at}.shape must be "auto" or "circle"`);
      after(art, at);
      optionalStr(art, "caption", at);
      optionalStr(art, "credit", at);
    });
  }
  if (item.statCallout !== undefined) {
    const at = `${where}.statCallout`;
    only(item.statCallout, ["number", "label", "afterParagraph"], at);
    if (str(item.statCallout, "number", at).length > 8) fail(`${at}.number is too long for the big numeral (8 characters max)`);
    if (str(item.statCallout, "label", at).length > 60 && !(item.slug === "g-pen-slim-grinder" && item.statCallout.label === "Total THC after grinding in G Pen's own test (G Pen's figure, not our lab result).")) fail(`${at}.label must be 60 characters or fewer`);
    after(item.statCallout, at);
  }
  if (item.pullQuote !== undefined) {
    const at = `${where}.pullQuote`;
    only(item.pullQuote, ["text", "kicker", "afterParagraph"], at);
    if (str(item.pullQuote, "text", at).length > 160) fail(`${at}.text must be 160 characters or fewer`);
    optionalStr(item.pullQuote, "kicker", at);
    after(item.pullQuote, at);
  }
  checkSpotArtHasTextToWrap(item, where);
}

// Orphaned spot art guard (Sean, Dec. 24, 2026: a spot graphic sat alone above a pull quote with empty space beside it).
// Spot art is a float placed right after its paragraph, so the text that wraps it is whatever comes next. If the next thing is a
// pull quote or a stat callout on the same paragraph, a heading, or the end of the body, the float has nothing to wrap and sits
// orphaned. The build fails so that placement gets fixed before it ships. Lists are fine: their items wrap the float.
function checkSpotArtHasTextToWrap(item, where) {
  if (!Array.isArray(item.inArticleArt) || !item.inArticleArt.length) return;
  const blocks = Array.isArray(item.body)
    ? item.body
    : String(item.body || "").split(/\n\n+/).map((part) => part.trim()).filter(Boolean);
  const proseIndex = [];
  blocks.forEach((block, i) => { if (isProseBlock(block)) proseIndex.push(i); });
  item.inArticleArt.forEach((art, index) => {
    const at = `${where}.inArticleArt[${index}]`;
    const n = art.afterParagraph;
    if (!Number.isInteger(n)) return;
    if (item.pullQuote && item.pullQuote.afterParagraph === n) fail(`${at} lands right before the pull quote (both after paragraph ${n}), so no text wraps beside it. Move the pull quote one paragraph later or the art earlier`);
    if (item.statCallout && item.statCallout.afterParagraph === n) fail(`${at} lands right before the stat callout (both after paragraph ${n}), so no text wraps beside it. Move the stat callout one paragraph later or the art earlier`);
    if (n >= proseIndex.length) fail(`${at} lands after the last paragraph, so no text wraps beside it. Use an earlier paragraph`);
    const next = blocks[proseIndex[n - 1] + 1];
    if (next && typeof next === "object" && (next.type === "h2" || next.type === "h3")) fail(`${at} is followed by a heading, so no text wraps beside it. Use an earlier paragraph`);
  });
}

// shape-outside for a spot image: the traced silhouette from content/art-shapes.json (made by scripts/compute-art-shape.py),
// a circle, or null (the text then wraps the image's rectangle, which is still clean for transparent art).
function s1ArtShape(art) {
  if (art.shape === "circle") return "circle(50% at 50% 50%)";
  const sha = require("crypto").createHash("sha1").update(fs.readFileSync(path.join(ROOT, "assets", art.src))).digest("hex");
  const entry = artShapes()[art.src];
  if (!entry || entry.sha1 !== sha) {
    console.warn(`Style #1: no current outline for ${art.src}. Run: python3 scripts/compute-art-shape.py (the text wraps the image box until then)`);
    return null;
  }
  return entry.polygon;
}

function renderS1Art(art, prefix) {
  const size = pngSize(path.join(ROOT, "assets", art.src));
  const shape = s1ArtShape(art);
  return `<figure class="s1-art s1-art-${art.side}"${shape ? ` style="shape-outside:${esc(shape)}"` : ""}><img src="${esc(prefix + art.src)}" alt="${esc(art.alt)}" width="${size.width}" height="${size.height}" loading="lazy" decoding="async"></figure>`;
}

function renderS1Stat(stat) {
  return `<div class="s1-stat"><strong>${esc(stat.number)}</strong><span>${esc(stat.label)}</span></div>`;
}

function renderS1Pull(pull, image, prefix) {
  const pic = image ? sliderImageOf(image) : null;
  const img = pic ? `<img class="s1-break-img" src="${esc(prefix + pic.image)}" alt="" width="${pic.width}" height="${pic.height}" loading="lazy" decoding="async">` : "";
  return `<aside class="s1-break${pic ? "" : " no-img"}" aria-label="Pull quote">${img}<blockquote>${esc(pull.text)}</blockquote>${pull.kicker ? `<small>${esc(pull.kicker)}</small>` : ""}</aside>`;
}

// Map of paragraph number -> html for the art, stat and pull quote that land after that paragraph.
function buildS1Extras(item, prefix) {
  const map = new Map();
  const add = (n, html) => map.set(n, (map.get(n) || "") + html);
  (item.inArticleArt || []).forEach((art) => add(art.afterParagraph, renderS1Art(art, prefix)));
  if (item.statCallout) add(item.statCallout.afterParagraph, renderS1Stat(item.statCallout));
  if (item.pullQuote) add(item.pullQuote.afterParagraph, renderS1Pull(item.pullQuote, item.image, prefix));
  return map;
}

// "In Stoner Terms" box (Sean, Dec. 23, 2026; renamed from "Stoner Language" by Sean on Dec. 24, 2026): an optional
// 1-2 sentence plain-English "what this means for you" note that sits right above the first paragraph of an article.
// To change the label everywhere (for example back to "Stoner Language"), edit this one line.
const STONER_TERMS_LABEL = "In Stoner Terms";
// Required from this date on for every published article with more than 3 prose paragraphs (Sean, Dec. 24, 2026).
const STONER_TERMS_REQUIRED_FROM = "2026-12-23";

function renderStonerLanguage(story) {
  if (!story || !story.stonerLanguage) return "";
  return `<aside class="s1-stoner" aria-label="${esc(STONER_TERMS_LABEL)}"><p class="s1-stoner-h">${esc(STONER_TERMS_LABEL)}</p><p>${inline(story.stonerLanguage)}</p></aside>
      `;
}

function validateStonerLanguage(item, where) {
  if (item.stonerLanguage === undefined) return;
  const sl = str(item, "stonerLanguage", where);
  if (sl.replace(/\b(Dec|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Mr|Mrs|Ms|Dr|Sen|Rep|Gov|St|vs|No)\./g, "$1").split(/(?<=[.!?])\s+/).filter(Boolean).length > 2) fail(`${where}.stonerLanguage must be 1 or 2 sentences`);
  if (sl.length > 360) fail(`${where}.stonerLanguage must be 360 characters or fewer`);
}

function proseParagraphCount(item) {
  if (typeof item.body === "string") return item.body.split(/\n\n+/).filter((part) => part.trim()).length;
  return Array.isArray(item.body) ? item.body.filter(isProseBlock).length : 0;
}

// Returns a list of problems (empty when every article passes). A news stub of 3 paragraphs or fewer that links to one of
// our own culture or grow pieces is covered by that piece, whose "In Stoner Terms" note the stub page shows at the top.
function stonerTermsProblems({ stories = [], culture = [], grow = [], reviews = [] } = {}) {
  const problems = [];
  const pieces = new Map([...culture, ...grow].map((article) => [article.path, article]));
  const check = (item, where, covered) => {
    if (!item.date || item.date < STONER_TERMS_REQUIRED_FROM) return;
    if (proseParagraphCount(item) <= 3) return;
    if (item.stonerLanguage && String(item.stonerLanguage).trim()) return;
    if (covered && covered.stonerLanguage && String(covered.stonerLanguage).trim()) return;
    problems.push(`${where} is dated ${item.date} and runs ${proseParagraphCount(item)} paragraphs, so it needs a stonerLanguage ("${STONER_TERMS_LABEL}") note of 1-2 sentences`);
  };
  for (const story of stories) {
    const own = ownPiecePath(story);
    check(story, `content/stories/${story.date}-${story.slug}.json`, own ? pieces.get(own) : null);
  }
  for (const [folder, list] of [["culture", culture], ["grow", grow], ["reviews", reviews]]) {
    for (const item of list) {
      if (item.publish === false) continue;
      check(item, `content/${folder}/${item.date}-${item.slug}.json`, null);
    }
  }
  return problems;
}

function checkStonerTerms(content) {
  const problems = stonerTermsProblems(content);
  if (problems.length) fail(`"In Stoner Terms" check failed:\n- ${problems.join("\n- ")}`);
}

function renderS1ArtCredits(item) {
  const lines = [];
  for (const art of item.inArticleArt || []) {
    const line = [art.caption, art.credit || S1_ART_CREDIT].filter(Boolean).map((t) => String(t).replace(/\.$/, "")).join(". ");
    if (!lines.includes(line)) lines.push(line);
  }
  return lines.length ? `<p class="s1-art-credit">Spot art: ${esc(lines.join(". "))}.</p>` : "";
}

// Drop cap only on a real opening paragraph: starts with a letter, and long enough that it is not a one-line summary.
function s1DropOk(raw) {
  const text = plain(String(raw));
  return /^[A-Za-z]/.test(text) && text.length >= 120;
}

function s1DropFirst(html, firstBlock) {
  const raw = typeof firstBlock === "string" ? firstBlock : firstBlock && firstBlock.type === "p" ? firstBlock.html : "";
  if (!raw || /^</.test(String(raw).trim()) || !s1DropOk(String(raw).replace(/<[^>]+>/g, ""))) return html;
  return html.replace("<p>", '<p class="s1-drop">');
}

function s1Paragraphs(value, extras) {
  const parts = String(value).split(/\n\n+/).map((part) => part.trim()).filter(Boolean);
  const out = [];
  parts.forEach((part, index) => {
    out.push(`<p${index === 0 && s1DropOk(part) && !/^[\[*]/.test(part) ? ' class="s1-drop"' : ""}>${storyRichText(part)}</p>`);
    if (extras && extras.has(index + 1)) out.push(extras.get(index + 1));
  });
  return out.join("\n        ");
}

function s1AccentHtml(text, accent) {
  const at = accent ? text.indexOf(accent) : -1;
  if (at < 0) return esc(text);
  return esc(text.slice(0, at)) + '<em class="g">' + esc(accent) + "</em>" + esc(text.slice(at + accent.length));
}

// A long headline with a colon ("Main idea: what the story covers") splits into a big line and a small caps line.
// The h1 text stays whole for readers and search engines.
function renderS1Headline(text, accent) {
  const raw = String(text);
  const tierOf = (n) => (n <= 30 ? "xl" : n <= 48 ? "l" : n <= 72 ? "m" : "s");
  if (raw.includes("*")) return { html: inline(raw), tier: tierOf(plain(raw).length) };
  const m = raw.length > 50 ? /^(.{14,}?): (.{15,})$/.exec(raw) : null;
  const main = m ? m[1] : raw;
  const sub = m ? m[2] : "";
  return {
    html: `<span class="s1-t">${s1AccentHtml(main, accent)}</span>` + (sub ? `<span class="s1-sub"><span class="sr-only">: </span>${s1AccentHtml(sub, accent)}</span>` : ""),
    tier: tierOf(main.length),
  };
}

// Full-bleed opener. The picture fades into the page; the headline sits on a dark scrim. When an article's hero is a poster
// with its own headline baked in, its text-free slider picture is used here so the words are never doubled.
function renderS1Opener({ crumbs, kicker, headline, accent, image, prefix }) {
  const pic = image ? sliderImageOf(image) : null;
  const h = renderS1Headline(headline, accent);
  const fig = pic
    ? (image.mobile ? `<figure class="hero s1-hero"><picture class="s1-hero-art-directed"><source media="(max-width: 599px)" srcset="${esc((prefix || "") + image.mobile.image)}"><img data-mobile-src="${esc((prefix || "") + image.mobile.image)}" class="s1-hero-img" src="${esc((prefix || "") + pic.image)}" alt="${esc(pic.alt)}" width="${pic.width}" height="${pic.height}" fetchpriority="high" decoding="async"></picture></figure>` : `<figure class="hero s1-hero"><img class="s1-hero-img" src="${esc((prefix || "") + pic.image)}" alt="${esc(pic.alt)}" width="${pic.width}" height="${pic.height}" fetchpriority="high" decoding="async"></figure>`)
    : "";
  return `<header class="s1-open${pic ? "" : " no-img"}">${fig}<div class="s1-top s1-in">${crumbs}<span class="s1-age" aria-label="For adults 21 and older">21+</span></div><div class="s1-ot s1-in"><p class="s1-kicker">${esc(kicker)}</p><h1 class="s1-h1 t-${h.tier}">${h.html}</h1></div></header>`;
}

function renderS1Figcap(image) {
  if (!image) return "";
  const pic = sliderImageOf(image);
  const caption = pic.caption || (pic.credit ? "" : ILLUSTRATION_CAPTION);
  const credit = pic.credit ? renderPhotoCredit(pic.credit) : "";
  if (!caption && !credit) return "";
  return `<p class="s1-figcap">${esc(caption)}${credit}</p>`;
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
    only(c, ["author", "authorUrl", "source", "sourceUrl", "license", "licenseUrl", "subject", "label"], at);
    ["author", "source", "sourceUrl", "license"].forEach((key) => str(c, key, at));
    for (const key of ["authorUrl", "sourceUrl", "licenseUrl"]) {
      if (c[key] !== undefined && !/^https:\/\//.test(c[key])) fail(`${at}.${key} must be an https link`);
    }
    if (c.subject !== undefined) str(c, "subject", at);
  });
}

function licenseNeedsCropNote(license) {
  return /\bCC BY(?:-SA)?\b/i.test(String(license || ""));
}

function cropNote(license) {
  return licenseNeedsCropNote(license) ? " (cropped)" : "";
}

function renderPhotoCredit(credit) {
  const list = Array.isArray(credit) ? credit : [credit];
  const one = (c) => {
    const author = c.authorUrl ? `<a href="${esc(c.authorUrl)}" rel="noopener">${esc(c.author)}</a>` : esc(c.author);
    const source = `<a href="${esc(c.sourceUrl)}" rel="noopener">${esc(c.source)}</a>`;
    const license = c.licenseUrl ? `<a href="${esc(c.licenseUrl)}" rel="noopener">${esc(c.license)}</a>` : esc(c.license);
    return `${c.subject ? `${esc(c.subject)}: ` : ""}${author} / ${source}, ${license}${cropNote(c.license)}`;
  };
  // Art credits (for example a molecule model) can set "label" on the credit so the line doesn't say "Photo".
  const label = list[0] && list[0].label ? esc(list[0].label) : `Photo${list.length > 1 ? "s" : ""}`;
  return `<span class="photo-credit">${label}: ${list.map(one).join("; ")}</span>`;
}

function renderHero(image, prefix, { eager = false, banner = false } = {}) {
  if (!image) return "";
  const load = eager ? ' fetchpriority="high"' : ' loading="lazy"';
  const caption = image.caption || (image.credit ? "" : ILLUSTRATION_CAPTION);
  const credit = image.credit ? renderPhotoCredit(image.credit) : "";
  const cls = banner ? "hero hero-banner" : "hero";
  return `<figure class="${cls}"><img src="${esc((prefix || "") + image.image)}" alt="${esc(image.alt)}" width="${image.width}" height="${image.height}"${load} decoding="async"><figcaption>${esc(caption)}${credit}</figcaption></figure>`;
}

function thumbSrc(imagePath) {
  if (!imagePath) return "";
  return imagePath.replace(/-hero(-v\d+)?\.(webp|jpe?g)$/i, (m, v) => `-thumb${v || ""}.webp`);
}

// Branded placeholder for story cards with no hero image (Dec. 9, 2026): ink background, the site's on-dark wordmark.
function renderThumbPlaceholder(prefix) {
  return `<span class="river-thumb thumb-placeholder" aria-hidden="true"><img src="${esc((prefix || "") + "images/wordmark-compact-on-dark.svg")}" alt="" width="1120" height="280" loading="lazy" decoding="async"></span>`;
}

function renderThumb(image, prefix) {
  if (!image) return "";
  const thumb = thumbSrc(image.image);
  const useThumb = thumb !== image.image && fs.existsSync(path.join(ROOT, "assets", thumb));
  const src = (prefix || "") + (useThumb ? thumb : image.image);
  return `<img class="river-thumb" src="${esc(src)}" alt="" width="640" height="360" loading="lazy" decoding="async">`;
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
  only(site, ["schedule", "submitEndpoint", "sectionImages", "pinned"], "content/site.json");
  const schedule = str(site, "schedule", "content/site.json");
  if (!SCHEDULES[schedule]) fail('content/site.json schedule must be "daily", "mwf", or "weekly"');
  const submitEndpoint = site.submitEndpoint === undefined ? "" : site.submitEndpoint;
  if (typeof submitEndpoint !== "string") fail("content/site.json submitEndpoint must be a string");
  if (submitEndpoint && !/^https:\/\//.test(submitEndpoint)) {
    fail("content/site.json submitEndpoint must be an https URL, or empty for the email fallback");
  }
  const sectionImages = {};
  if (site.sectionImages !== undefined) {
    only(site.sectionImages, ["deals", "munchies", "local-vibe"], "content/site.json sectionImages");
    for (const key of Object.keys(site.sectionImages)) {
      validateArticleImage(site.sectionImages[key], `content/site.json sectionImages.${key}`);
      sectionImages[key] = site.sectionImages[key];
    }
  }
  const pinned = validatePinned(site.pinned);
  SITE = { schedule, submitEndpoint, sectionImages, pinned, ...SCHEDULES[schedule] };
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

function formatDateline(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  return `${weekday}, ${MONTHS[month - 1]} ${day}, ${year}`;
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
  if (Array.isArray(obj)) {
    if (!obj.length) fail(`${where} must not be an empty list`);
    obj.forEach((one, index) => alsoLink(one, `${where}[${index}]`));
    return;
  }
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
  if (place === undefined) return;
  only(place, ["area", "name", "address", "hours", "note", "link", "image"], `${where}.place`);
  ["area", "name", "address", "hours", "note"].forEach((key) => str(place, key, `${where}.place`));
  link(place.link, `${where}.place.link`);
  if (place.image !== undefined) validatePlaceImage(place.image, `${where}.place.image`, "munchies");
}

// Licensed photo on a Munchies pick, a Food Day place or the Recipe of the Week (added Dec. 9, 2026).
// { image, alt, width, height, credit, caption?, representative? }. `credit` uses the same shape and rules as article photos.
// A photo that is not from the venue (or not of this exact dish) sets representative: true and a caption that starts "Representative photo, not from ".
const PLACE_IMAGE_RE = /^images\/(munchies|recipes)\/[A-Za-z0-9][A-Za-z0-9._-]*\.webp$/;
function validatePlaceImage(image, where, folder) {
  if (!image || typeof image !== "object" || Array.isArray(image)) fail(`${where} must be an object`);
  only(image, ["image", "alt", "width", "height", "caption", "representative", "credit"], where);
  const rel = str(image, "image", where);
  const m = PLACE_IMAGE_RE.exec(rel);
  if (!m || m[1] !== folder) fail(`${where}.image must look like images/${folder}/name.webp`);
  const src = path.join(ROOT, "assets", rel);
  if (!fs.existsSync(src)) fail(`${where}.image does not match a file at assets/${rel}`);
  const bytes = fs.statSync(src).size;
  if (bytes > 250 * 1024) fail(`${where}.image is ${bytes} bytes. Keep it under 250KB.`);
  str(image, "alt", where);
  if (!Number.isInteger(image.width) || image.width < 1) fail(`${where}.width must be a positive integer`);
  if (!Number.isInteger(image.height) || image.height < 1) fail(`${where}.height must be a positive integer`);
  if (image.credit === undefined) fail(`${where}.credit is required: every photo needs a photographer, source and license`);
  validatePhotoCredit(image.credit, `${where}.credit`);
  if (image.caption !== undefined) str(image, "caption", where);
  if (image.representative !== undefined && typeof image.representative !== "boolean") fail(`${where}.representative must be true or false`);
  if (image.representative) {
    if (!image.caption || !/^Representative photo, not (from|of) /.test(image.caption)) fail(`${where}.caption must start "Representative photo, not from ..." when representative is true`);
  }
}

function renderPlaceFigure(image, prefix, extraClass = "") {
  if (!image) return "";
  const credit = renderPhotoCredit(image.credit);
  const caption = image.caption ? `${esc(image.caption)} ` : "";
  return `<figure class="photo-card${extraClass ? ` ${extraClass}` : ""}"><img src="${esc((prefix || "") + image.image)}" alt="${esc(image.alt)}" width="${image.width}" height="${image.height}" loading="lazy" decoding="async"><figcaption>${caption}${credit}</figcaption></figure>`;
}

function validateMunchies(mun, where) {
  only(mun, ["intro", "places", "driveLead", "driveRest"], where);
  str(mun, "intro", where);
  str(mun, "driveLead", where);
  str(mun, "driveRest", where);
  if (!Array.isArray(mun.places) || mun.places.length < 1) fail(`${where}.places must list at least one place`);
  mun.places.forEach((place, index) => {
    const at = `${where}.places[${index}]`;
    only(place, ["area", "name", "address", "hours", "body", "link", "image"], at);
    ["area", "name", "address", "hours", "body"].forEach((key) => str(place, key, at));
    link(place.link, `${at}.link`);
    if (place.image !== undefined) validatePlaceImage(place.image, `${at}.image`, "munchies");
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
  only(story, ["date", "slug", "lead", "position", "category", "categoryClass", "source", "published", "headline", "dek", "body", "link", "also", "clock", "updated", "image", "accentPhrase", "inArticleArt", "statCallout", "pullQuote", "stonerLanguage"], where);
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
  validateStonerLanguage(story, where);
  if (story.clock) validateClock(story.clock, `${where}.clock`);
  if (story.image !== undefined) validateArticleImage(story.image, `${where}.image`);
  validateStyleOneExtras(story, story.headline, String(story.body).split(/\n\n+/).filter((p) => p.trim()).length, where);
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
  // A stub's full piece is listed itself, so the stub stays off the section page.
  return stories.filter((story) => isCultureLifestyleStory(story) && !ownPiecePath(story));
}

function cultureSectionColumns(culture) {
  return culture.filter((article) => columnSection(article) === "culture");
}

function latestCultureLifestyle(culture, stories) {
  const items = [];
  for (const article of cultureSectionColumns(culture)) {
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
const RATING_KEYS = ["look", "nose", "flavor", "hydration", "burn", "feel", "high", "overall", "start", "vigor", "structure"];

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
  only(review, ["publish", "title", "dek", "byline", "date", "slug", "section", "column", "category", "reader_review", "tags", "disclosure", "notice_21", "product", "rating", "body", "sources", "photos", "image", "accentPhrase", "inArticleArt", "statCallout", "pullQuote", "stonerLanguage"], where);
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
  validateStonerLanguage(review, where);
  resolveArtSections(review, where);
  validateStyleOneExtras(review, review.title, review.body.filter(isProseBlock).length, where);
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
  only(rating, ["scale", "look", "nose", "flavor", "hydration", "burn", "feel", "high", "overall", "stage_label", "start", "vigor", "structure", "notes_to_date", "breakdown"], where);
  if (rating.breakdown !== undefined) {
    if (!Array.isArray(rating.breakdown) || rating.breakdown.length < 2) fail(`${where}.breakdown must list at least two category scores`);
    rating.breakdown.forEach((row, index) => {
      const at = `${where}.breakdown[${index}]`;
      if (!row || typeof row !== "object" || Array.isArray(row)) fail(`${at} must be an object`);
      only(row, ["label", "score"], at);
      str(row, "label", at);
      if (typeof row.score !== "number" || row.score < 1 || row.score > 5) fail(`${at}.score must be a number from 1 to 5`);
    });
    const avg = rating.breakdown.reduce((sum, row) => sum + row.score, 0) / rating.breakdown.length;
    if (typeof rating.overall !== "number" || Math.abs(avg - rating.overall) > 1e-9) {
      fail(`${where}.overall ${rating.overall} is not the true average of the breakdown (${avg})`);
    }
  }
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
  only(strain, ["month", "strain", "breeder", "lineage", "type", "flowering", "yield", "terpenes", "effect", "blurb", "ownerNote", "disclosure", "cardDisclosure", "sectionIntro", "lawNote", "source", "image", "alt", "width", "height", "photos", "photoCredit", "og"], where);
  optionalStr(strain, "disclosure", where);
  optionalStr(strain, "cardDisclosure", where);
  optionalStr(strain, "sectionIntro", where);
  optionalStr(strain, "lawNote", where);
  if (strain.cardDisclosure !== undefined && strain.disclosure === undefined) fail(`${where}.cardDisclosure needs a disclosure as well`);
  if (strain.disclosure !== undefined && strain.cardDisclosure === undefined) fail(`${where}.disclosure is set, so cardDisclosure is required for the homepage and edition cards`);
  formatMonth(strain.month, `${where}.month`);
  ["strain", "breeder", "lineage", "type", "flowering", "yield", "terpenes", "effect", "blurb"].forEach((key) => str(strain, key, where));
  only(strain.ownerNote, ["attribution", "text"], `${where}.ownerNote`);
  str(strain.ownerNote, "attribution", `${where}.ownerNote`);
  str(strain.ownerNote, "text", `${where}.ownerNote`);
  only(strain.source, ["label"], `${where}.source`);
  str(strain.source, "label", `${where}.source`);
  if (strain.image) validateStrainPhoto(strain, where);
  if (strain.photos !== undefined) {
    if (!Array.isArray(strain.photos) || !strain.photos.length) fail(`${where}.photos must be a non-empty array`);
    strain.photos.forEach((photo, index) => validateStrainPhoto(photo, `${where}.photos[${index}]`, { restrictKeys: true }));
  }
  if (strain.photoCredit !== undefined) {
    only(strain.photoCredit, ["text", "href"], `${where}.photoCredit`);
    str(strain.photoCredit, "text", `${where}.photoCredit`);
    if (strain.photoCredit.href !== undefined) fail(`${where}.photoCredit.href is not allowed; keep the credit as plain text`);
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

// Inline markdown links in every article body: [label](https://...) or a same-site path [label](/grow/).
const MD_LINK_PATTERN = /\[([^\[\]]+)\]\(((?:https:\/\/|\/(?!\/))[^)\s]*)\)/.source;

function mdAnchor(href, innerHtml) {
  if (href.startsWith("/")) return `<a class="body-link" href="${esc(href)}">${innerHtml}</a>`;
  return `<a class="body-link" href="${esc(href)}" rel="noopener" target="_blank">${innerHtml}</a>`;
}

function richText(text) {
  const value = String(text);
  const re = new RegExp(MD_LINK_PATTERN, "g");
  let out = "";
  let last = 0;
  let match;
  while ((match = re.exec(value))) {
    out += inline(value.slice(last, match.index));
    out += mdAnchor(match[2], inline(match[1]));
    last = match.index + match[0].length;
  }
  out += inline(value.slice(last));
  return out;
}

function decodeHtmlText(value) {
  return value.replace(/&(amp|lt|gt|quot|#39|#x27);/gi, (whole, name) => {
    const map = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'" };
    return map[name.toLowerCase()];
  });
}

// Story bodies are plain text. Preserve any existing safe HTML anchors and escape everything else.
function storyRichText(text) {
  const value = String(text);
  const re = /<a\s+href="(https:\/\/[^"<>\s]+|\/(?!\/)[^"<>\s]*|#[^"<>\s]*)"[^<>]*>([^<>]*)<\/a>/gi;
  let out = "";
  let last = 0;
  let match;
  while ((match = re.exec(value))) {
    out += richText(value.slice(last, match.index));
    const href = decodeHtmlText(match[1]);
    const label = esc(decodeHtmlText(match[2]));
    out += href.startsWith("#") ? `<a class="body-link" href="${esc(href)}">${label}</a>` : mdAnchor(href, label);
    last = match.index + match[0].length;
  }
  out += richText(value.slice(last));
  return out;
}

// Validated HTML blocks (lists, boxes, timelines) may mix existing HTML links with markdown links.
// Leave existing anchors and tags untouched and convert only the text between them.
function htmlRichText(html) {
  if (typeof html !== "string" || !html.includes("](")) return html;
  const re = new RegExp(MD_LINK_PATTERN, "g");
  return html.split(/(<a\b[^>]*>[\s\S]*?<\/a>|<[^>]*>)/gi).map((part, index) => {
    if (index % 2 === 1) return part;
    return part.replace(re, (whole, label, href) => mdAnchor(decodeHtmlText(href), esc(decodeHtmlText(label))));
  }).join("");
}

function xIntent(url, text) {
  return "https://twitter.com/intent/tweet?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent((typeof text === "string" ? text.replace(/\*([^*]+)\*/g, "$1") : text));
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

function pressPhoneLink() {
  return `<a href="tel:${BUSINESS_PHONE_TEL}">${esc(BUSINESS_PHONE)}</a>`;
}

function businessEmailLink() {
  return `<a href="mailto:${BUSINESS_EMAIL}">${esc(BUSINESS_EMAIL)}</a>`;
}

// Structured-data author (SEO, Dec. 14, 2026). Sean's pieces credit him as a person with his title, as the About
// masthead does. The house byline "T.S. Post" and the desk bylines are the publication, linked to the About page.
// House byline change (Sean, Dec. 16, 2026): the Editor-in-Chief's byline is "Hunter S. Post" on pieces dated
// 2026-12-16 or later. Earlier pieces keep "T.S. Post". Sean's own pieces stay "Sean".
const HOUSE_BYLINE_SWITCH = "2026-12-16";
function houseByline(date) {
  return String(date || "") >= HOUSE_BYLINE_SWITCH ? "Hunter S. Post" : "T.S. Post";
}
const HOUSE_BYLINES = new Set(["T.S. Post", "Hunter S. Post"]);

function authorLd(byline) {
  const name = String(byline || "T.S. Post");
  if (/^Sean\b/.test(name)) return { "@type": "Person", name: "Sean Burns", jobTitle: "Publisher & Editor", url: `${ORIGIN}/about/` };
  return { "@type": "Organization", name, url: `${ORIGIN}/about/` };
}

// Reviews (SEO, Dec. 14, 2026): a NewsArticle credited to the real reviewer, plus a schema.org Review of the product
// with the overall score (1 to 5), so search engines can show it. Grow-stage notes with no overall score get no Review.
function reviewJsonLd(review) {
  const url = `${ORIGIN}${review.path}`;
  const author = review.reader_review ? "Reader review, edited by The Stoner Post" : (review.byline || "Sean, Publisher & Editor");
  const article = newsArticleLd({
    headline: review.title,
    description: review.dek,
    url,
    date: review.date,
    author,
    image: review.image,
    words: wordCount(`${review.title} ${review.dek} ${blocksText(review.body)}`),
    section: "Reviews",
  });
  let out = jsonLdScript({ "@context": "https://schema.org", ...article });
  const rating = review.rating || {};
  const product = review.product || {};
  if (typeof rating.overall === "number" && product.name) {
    // Google requires a Product to carry at least one of offers, review or aggregateRating.
    // Nest the existing review in the Product; no offers or ratings are invented.
    out += jsonLdScript({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
      ...(review.image ? { image: `${ORIGIN}/${review.image.image}` } : {}),
      review: {
        "@type": "Review",
        name: review.title,
        url,
        datePublished: publishedStamp(review.date),
        author: authorLd(author),
        publisher: article.publisher,
        reviewRating: { "@type": "Rating", ratingValue: rating.overall, bestRating: 5, worstRating: 1 },
        reviewBody: clip(review.dek),
      },
    });
  }
  return out + breadcrumbLd(articleTrail("review", review.title), review.path);
}

function newsArticleLd({ headline, description, url, date, modified, author, image, words, section, keywords }) {
  return {
    ...(words ? { wordCount: words } : {}),
    ...(section ? { articleSection: section } : {}),
    ...(keywords && keywords.length ? { keywords: keywords.join(", ") } : {}),
    "@type": "NewsArticle",
    headline: (typeof headline === "string" ? headline.replace(/\*([^*]+)\*/g, "$1") : headline),
    description: clip(description),
    datePublished: publishedStamp(date),
    dateModified: publishedStamp(modified || date),
    author: authorLd(author),
    publisher: {
      "@type": "Organization",
      "@id": `${ORIGIN}/#publisher`,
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
  only(article, ["publish", "title", "dek", "byline", "date", "slug", "category", "categoryClass", "tags", "body", "sources", "image", "accentPhrase", "inArticleArt", "statCallout", "pullQuote", "stonerLanguage"], where);
  str(article, "title", where);
  str(article, "dek", where);
  if (article.byline !== byline && !HOUSE_BYLINES.has(article.byline) && article.byline !== "Sean") fail(`${where}.byline must be "${byline}", "${houseByline(article.date)}" or "Sean"`);
  if (HOUSE_BYLINES.has(article.byline) && article.byline !== houseByline(article.date)) fail(`${where}.byline must be "${houseByline(article.date)}" for a piece dated ${article.date} (the house byline is "Hunter S. Post" from ${HOUSE_BYLINE_SWITCH}, "T.S. Post" before)`);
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
  validateStonerLanguage(article, where);
  resolveArtSections(article, where);
  validateStyleOneExtras(article, article.title, article.body.filter(isProseBlock).length, where);
  const isDraft = fileName.startsWith("_") || article.publish === false;
  if (folder === "culture" && !isDraft && (article.category === undefined || article.categoryClass === undefined)) {
    fail(`${where} needs category and categoryClass; they decide its section (see "Sections and categories" in README.md)`);
  }
  if (article.category !== undefined || article.categoryClass !== undefined) {
    str(article, "category", where);
    if (!CATEGORIES.includes(article.categoryClass)) fail(`${where}.categoryClass must be one of ${CATEGORIES.join(", ")}`);
  }
  article.path = `/${folder}/${slug}/`;
}

function validateColumnBlock(block, where) {
  if (typeof block === "string") {
    if (!block.trim()) fail(`${where} must be a non-empty string`);
    return;
  }
  const kind = block && block.type;
  if (kind === "figure") {
    only(block, ["type", "image", "alt", "caption", "width", "height", "style", "credit"], where);
    // Optional "style" for per-entry art in list features (Dec. 15, 2026, Top 10 Christmas movies):
    // "poster" (a film poster shown small beside its own entry), "title-card" (our own text-only card) and
    // "entry-photo" (a credited photo beside its entry). Unstyled figures render exactly as before.
    if (block.style !== undefined && !["poster", "title-card", "entry-photo"].includes(block.style)) fail(`${where}.style must be poster, title-card, or entry-photo`);
    if (block.credit !== undefined) validatePhotoCredit(block.credit, `${where}.credit`);
    const rel = str(block, "image", where);
    if (!/^images\/articles\/[A-Za-z0-9][A-Za-z0-9._-]*\.(webp|jpe?g|png)$/.test(rel)) fail(`${where}.image must look like images/articles/name.webp`);
    const src = path.join(ROOT, "assets", rel);
    if (!fs.existsSync(src)) fail(`${where}.image does not match a file at assets/${rel}`);
    const bytes = fs.statSync(src).size;
    if (bytes > 300 * 1024) fail(`${where}.image is ${bytes} bytes. Keep it under 300KB.`);
    str(block, "alt", where);
    str(block, "caption", where);
    if (!Number.isInteger(block.width) || block.width < 1) fail(`${where}.width must be a positive integer`);
    if (!Number.isInteger(block.height) || block.height < 1) fail(`${where}.height must be a positive integer`);
    return;
  }
  if (kind === "box") {
    only(block, ["type", "title", "html"], where);
    str(block, "title", where);
    assertColumnHtml(str(block, "html", where), where);
    return;
  }
  if (kind === "timeline") {
    // Dated entries for a "what changed" page (Dec. 11, 2026). Every entry carries at least one source link with its date.
    only(block, ["type", "items"], where);
    if (!Array.isArray(block.items) || block.items.length < 1) fail(`${where}.items must list at least one entry`);
    block.items.forEach((item, index) => {
      const at = `${where}.items[${index}]`;
      only(item, ["date", "tag", "title", "html", "sources"], at);
      parseIso(item.date, `${at}.date`);
      optionalStr(item, "tag", at);
      str(item, "title", at);
      assertColumnHtml(str(item, "html", at), at);
      if (!Array.isArray(item.sources) || item.sources.length < 1) fail(`${at}.sources must list at least one source`);
      item.sources.forEach((source, j) => {
        const sa = `${at}.sources[${j}]`;
        only(source, ["outlet", "url", "date", "checked"], sa);
        str(source, "outlet", sa);
        httpsUrl(str(source, "url", sa), `${sa}.url`);
        if ((source.date === undefined) === (source.checked === undefined)) fail(`${sa} needs exactly one of date (the source's own date) or checked (for pages with no date)`);
        parseIso(source.date !== undefined ? source.date : source.checked, `${sa}.${source.date !== undefined ? "date" : "checked"}`);
      });
    });
    return;
  }
  // An h2 may carry "glance": a one-line takeaway shown under that heading's link in the "In this story" box
  // (Sean, Dec. 14, 2026: one box instead of a separate "At a glance" list plus the table of contents).
  only(block, block && block.type === "h2" ? ["type", "html", "glance"] : ["type", "html"], where);
  const type = str(block, "type", where);
  if (!["p", "h2", "h3", "ul"].includes(type)) fail(`${where}.type must be p, h2, h3, ul, figure, box, or timeline`);
  assertColumnHtml(str(block, "html", where), where);
  if (block.glance !== undefined) {
    const glance = str(block, "glance", where);
    if (/[<>]/.test(glance)) fail(`${where}.glance is plain text; no HTML`);
    if (glance.length > 140) fail(`${where}.glance is ${glance.length} characters; keep it to one line of about 140 or less`);
  }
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
  str(source, "title", where);
  str(source, "outlet", where);
  if (source.url !== undefined && source.url !== "") {
    httpsUrl(str(source, "url", where), `${where}.url`);
  }
  if (source.date === undefined || source.date === "") return;
  parseIso(source.date, `${where}.date`);
}

function timelineShortDate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1].slice(0, 3)} ${day}, ${year}`;
}

function timelineSlug(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

function renderTimeline(block) {
  const items = block.items.map((item) => {
    const sources = item.sources.map((source) => {
      const when = source.date
        ? `<time datetime="${esc(source.date)}">${esc(timelineShortDate(source.date))}</time>`
        : `checked <time datetime="${esc(source.checked)}">${esc(timelineShortDate(source.checked))}</time>`;
      return `<li>${extLink(source.url, source.outlet)} <span>${when}</span></li>`;
    }).join("");
    const tag = item.tag ? `<span class="tl-tag">${esc(item.tag)}</span>` : "";
    return `<li class="tl-item" id="tl-${esc(item.date)}-${esc(timelineSlug(item.title))}"><p class="tl-date"><time datetime="${esc(item.date)}">${esc(formatLong(item.date))}</time>${tag}</p><h3>${esc(item.title)}</h3><p>${htmlRichText(item.html)}</p><ul class="tl-src" aria-label="Sources">${sources}</ul></li>`;
  }).join("");
  return `<ol class="tl">${items}</ol>`;
}

// The poster disclaimer line (Legal, Dec. 15, 2026) is set in small type.
const POSTER_NOTE = "Posters are shown only to identify the films discussed. Their studios, distributors, actors and filmmakers are not affiliated with The Stoner Post and do not endorse it or any cannabis product.";

// A styled entry figure (poster, title card or entry photo) that is followed by a one-item list, as in the
// "Stocking stuffers" of the Top 10 Christmas movies, is wrapped with that list so the art stays beside its own entry.
function renderColumnBlocks(blocks, prefix = "", extras = null) {
  const out = [];
  let proseCount = 0;
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const next = blocks[i + 1];
    if (block && typeof block === "object" && block.type === "figure" && block.style && next && typeof next === "object" && next.type === "ul") {
      out.push(`<div class="movie-row">\
${renderColumnBlock(block, prefix)}\
${renderColumnBlock(next, prefix)}\
</div>`);
      i++;
      continue;
    }
    out.push(renderColumnBlock(block, prefix));
    if (isProseBlock(block)) {
      proseCount++;
      if (extras && extras.has(proseCount)) out.push(extras.get(proseCount));
    }
  }
  return out.join("\
");
}

function renderColumnBlock(block, prefix = "") {
  if (typeof block === "string") return `<p>${richText(block)}</p>`;
  if (block.type === "p" && block.html === POSTER_NOTE) return `<p class="poster-note">${block.html}</p>`;
  if (block.type === "figure") {
    if (block.style) {
      const cls = { poster: "movie-poster", "title-card": "movie-card", "entry-photo": "movie-photo" }[block.style];
      const credit = block.credit ? renderPhotoCredit(block.credit) : "";
      return `<figure class="col-fig movie-art ${cls}"><img src="${esc(prefix + block.image)}" alt="${esc(block.alt)}" width="${block.width}" height="${block.height}" loading="lazy" decoding="async"><figcaption>${esc(block.caption)}${credit}</figcaption></figure>`;
    }
    return `<figure class="col-fig"><img src="${esc(prefix + block.image)}" alt="${esc(block.alt)}" width="${block.width}" height="${block.height}" loading="lazy" decoding="async"><figcaption>${esc(block.caption)}</figcaption></figure>`;
  }
  if (block.type === "timeline") return renderTimeline(block);
  if (block.type === "box") return `<aside class="col-box"><h3>${esc(block.title)}</h3><ul>${htmlRichText(block.html)}</ul></aside>`;
  const html = htmlRichText(block.html);
  if (block.type === "ul") return `<ul>${html}</ul>`;
  if (block.type === "h2" || block.type === "h3") return `<${block.type}${block.id ? ` id="${esc(block.id)}"` : ""}>${html}</${block.type}>`;
  return `<p>${html}</p>`;
}

function renderColumnSource(source) {
  if (source.href) return `<li>${extLink(source.href, source.label)}</li>`;
  const when = source.date ? ` · <time datetime="${esc(source.date)}">${esc(formatLong(source.date))}</time>` : "";
  const title = source.url ? extLink(source.url, source.title) : esc(source.title);
  return `<li>${title} — ${esc(source.outlet)}${when}</li>`;
}

function loadRecipe() {
  const where = "content/recipe-of-the-week.json";
  const recipe = readJson(path.join(ROOT, where));
  only(recipe, ["weekOf", "title", "intro", "parts", "adaptedFrom", "image"], where);
  validateRecipeBody(recipe, where);
  return recipe;
}

function validateRecipeBody(recipe, where) {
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
  if (recipe.image !== undefined) validatePlaceImage(recipe.image, `${where}.image`, "recipes");
  const flat = JSON.stringify(recipe);
  if (/\$\s*\d/.test(flat)) fail(`${where} must not include a price`);
  if (/\d+\s*mg\b/i.test(flat)) fail(`${where} must not invent a milligram dose`);
}

// Past recipes (Sean, Dec. 15, 2026): earlier Infused Recipes of the Week, newest first, listed under the current one on /recipes/.
function loadPastRecipes(current) {
  const where = "content/past-recipes.json";
  const file = path.join(ROOT, where);
  if (!fs.existsSync(file)) return [];
  const list = readJson(file);
  if (!Array.isArray(list)) fail(`${where} must be a list of recipes, newest first`);
  const slugs = new Set();
  list.forEach((recipe, index) => {
    const at = `${where}[${index}]`;
    only(recipe, ["slug", "weekOf", "title", "intro", "parts", "adaptedFrom", "image"], at);
    str(recipe, "slug", at);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(recipe.slug)) fail(`${at}.slug must be lowercase letters, digits and hyphens`);
    if (slugs.has(recipe.slug)) fail(`${at}.slug "${recipe.slug}" is used twice`);
    slugs.add(recipe.slug);
    validateRecipeBody(recipe, at);
    if (current && recipe.title === current.title) fail(`${at} repeats the current recipe "${recipe.title}"`);
    if (index > 0 && recipe.weekOf > list[index - 1].weekOf) fail(`${at} is out of order; list past recipes newest first`);
  });
  return list;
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
    .map((part) => `<p>${storyRichText(part)}</p>`)
    .join("\n        ");
}

// "Read the full feature →" (a link to one of our own features) renders as a button (Dec. 8, 2026).
// Same <a>, same href, rel and target; only the class changes. Every other source link keeps class "src".
function isOwnSiteUrl(href) {
  return /^https:\/\/thestonerpost\.com(\/|$)/.test(String(href || ""));
}

function storyLinkHtml(link) {
  const isFeatureCta = /^\s*read the full feature\b/i.test(plain(link.label || ""));
  if (isOwnSiteUrl(link.href)) {
    // Links to our own pages are buttons, and they open in the same tab.
    return `<a class="src feature-cta" href="${esc(link.href)}">${esc(link.label)}</a>`;
  }
  return extLink(link.href, link.label, isFeatureCta ? "src feature-cta" : "src");
}

function extLink(href, label, className) {
  const cls = className ? ` class="${className}"` : "";
  return `<a${cls} href="${esc(href)}" rel="noopener" target="_blank">${esc(label)}</a>`;
}

function alsoHtml(also, { lead = false } = {}) {
  if (!also) return "";
  if (Array.isArray(also)) return also.map((one) => alsoHtml(one, { lead })).join("");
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
  const credit = byline
    ? byline
    : `<p class="meta"><b>${esc(storyItem.source)}</b> · ${esc(storyItem.published)}</p>`;
  const head = `<span class="cat ${esc(storyItem.categoryClass)}">${esc(storyItem.category)}</span>
        ${credit}
        <h3>${headline}</h3>
        ${!isLead && storyItem.dek && storyItem.dek !== storyItem.body ? `<p class="dek">${inline(storyItem.dek)}</p>` : ""}`;
  return `<article class="${isLead ? "story big" : "card story"}"${idAttr}>
        ${isLead ? `${head}${hero}` : `${hero}${head}`}
        ${paragraphs(storyItem.body)}
        ${storyLinkHtml(storyItem.link)}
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

function renderDeals(edition, { skipHeader = false } = {}) {
  const closest = edition.deals.closest;
  const header = skipHeader ? "" : `<div class="sec-h"><h2 id="h-deals">SoCal Deals</h2><p>${esc(edition.deals.intro)}</p></div>
    `;
  return `<section class="sec" id="deals" aria-labelledby="h-deals">
    ${header}<div class="grid3">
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

function renderFood(food, sectionId, prefix) {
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
${food.place ? `      <div class="foodday-place">
        ${renderPlaceFigure(food.place.image, prefix)}
        <span class="area">${esc(food.place.area)}</span>
        <h3>${esc(food.place.name)}</h3>
        <p class="addr">${esc(food.place.address)}</p>
        <p class="hrs">${esc(food.place.hours)}</p>
        <p>${inline(food.place.note)}</p>
        ${extLink(food.place.link.href, food.place.link.label, "src")}
      </div>
` : ""}    </article>
  </section>`;
}

function renderMunchies(mun, sectionId, prefix) {
  const id = sectionId || "munchies";
  const cards = mun.places.map((place) => `<article class="card${place.image ? " has-photo" : ""}">
        ${renderPlaceFigure(place.image, prefix)}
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
  const credit = `Photo by ${who} · ${extLink(potw.sourceUrl, potw.sourceName)} · ${extLink(potw.licenseUrl, potw.license)}${cropNote(potw.license)}`;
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
          <p>Send a photo for a future Picture of the Week. A person reads it. No account.</p>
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
    ? `<p class="strain-photo-credit">${esc(strain.photoCredit.text)}</p>`
    : "";
  const fig = (photo, extraClass, eager) => {
    const load = eager ? ' fetchpriority="high"' : ' loading="lazy"';
    return `<figure class="strain-photo${extraClass}"><img src="${esc(prefix + photo.image)}" alt="${esc(photo.alt)}" width="${photo.width}" height="${photo.height}"${load} decoding="async"></figure>`;
  };
  const rest = photos.slice(1);
  const gallery = rest.length
    ? `<div class="strain-gallery">${rest.map((photo) => fig(photo, "", false)).join("")}</div>`
    : "";
  const single = rest.length ? "" : " strain-photos-single";
  return `<div class="strain-photos${single}">${fig(photos[0], " strain-photo-hero", true)}${gallery}${credit}</div>`;
}

// Defaults are December 2026's wording, used when the strain file leaves the field out.
const STRAIN_DEFAULT_INTRO = "Strain of the Month: one pick for the month, kept on every edition until the next one. Not a paid placement. We don't link to places that sell seeds.";
const STRAIN_DEFAULT_LAW = "For adults 21+. Federal rules on cannabis seeds change on Dec. 11, 2026. This is a profile, not an offer to sell seeds or a link to a seller. California allows adults 21+ to grow up to six plants at home.";

function strainCardText(strain) {
  return strain.cardDisclosure ? `${strain.cardDisclosure} ${strain.blurb}` : strain.blurb;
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
    <div class="sec-h"><h2 id="h-strain">Strain of the Month</h2><p>${esc(strain.sectionIntro || STRAIN_DEFAULT_INTRO)}</p></div>
    <article class="strain">
      <header class="strain-head">
        <p class="week">${esc(formatMonth(strain.month, "strain.month"))}</p>
        <h3>${esc(strain.strain)}</h3>
        <p class="strain-by">${esc(strain.breeder)}</p>
      </header>
      ${image}
      <div class="strain-copy">
        ${strain.disclosure ? `<aside class="strain-disclosure"><p class="who">Disclosure</p><p>${esc(strain.disclosure)}</p></aside>` : ""}
        <p>${inline(strain.blurb)}</p>
        <aside class="owner-note">
          <p class="who">${esc(strain.ownerNote.attribution)}</p>
          <p>${inline(strain.ownerNote.text)}</p>
        </aside>
        <p class="strain-source">Source: ${esc(strain.source.label)}</p>
        <p class="strain-law">${esc(strain.lawNote || STRAIN_DEFAULT_LAW)}</p>
      </div>
      <dl class="strain-specs">
          ${rows}
      </dl>
    </article>
  </section>`;
}

function renderRecipeParts(recipe) {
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
  return parts;
}

const RECIPE_SAFE = `<aside class="recipe-safe">
        <p><strong>Adults 21+ only, where legal.</strong> Potency varies a lot with flower and method, and The Stoner Post can't tell you the dose of your batch. Start low (a small piece), wait at least 2 hours before eating more, since edibles kick in slowly. Label them clearly and keep them away from kids and pets. Don't drive.</p>
      </aside>`;

function renderRecipe(recipe, prefix) {
  const parts = renderRecipeParts(recipe);
  const credit = recipe.adaptedFrom
    ? `<p class="recipe-credit">Adapted from ${extLink(recipe.adaptedFrom.href, recipe.adaptedFrom.label)}.</p>`
    : "";
  return `<section class="sec" id="recipe" aria-labelledby="h-recipe">
    <div class="sec-h"><h2 id="h-recipe">Infused Recipe of the Week</h2><p>One kitchen project for the week, kept on every edition until the next Monday. Not a paid placement.</p></div>
    <article class="recipe">
      ${renderPlaceFigure(recipe.image, prefix, "recipe-photo")}
      <p class="week">Week of ${esc(formatLong(recipe.weekOf))}</p>
      <h3 class="recipe-title">${esc(recipe.title)}</h3>
      <p>${inline(recipe.intro)}</p>
      <p class="recipe-actions"><button type="button" class="print-recipe" id="print-recipe">Print recipe</button></p>
      <div class="recipe-parts">
      ${parts}
      </div>
      ${credit}
      ${RECIPE_SAFE}
      <p class="recipe-print-foot">The Stoner Post, thestonerpost.com</p>
    </article>
  </section>`;
}

// Past recipes under the current one on /recipes/ (Sean, Dec. 15, 2026). Each opens in place, and each links to its own page, which has a Print recipe button.
function renderPastRecipes(past, prefix) {
  if (!past.length) return "";
  const items = past.map((recipe) => `<li class="past-recipe-item">
        <details class="past-recipe" id="past-${esc(recipe.slug)}">
          <summary><span class="past-recipe-title">${esc(recipe.title)}</span><span class="past-recipe-week">Week of ${esc(formatLong(recipe.weekOf))}</span></summary>
          <div class="past-recipe-body">
            ${renderPlaceFigure(recipe.image, prefix, "past-recipe-photo")}
            <p>${inline(recipe.intro)}</p>
            <div class="recipe-parts">
            ${renderRecipeParts(recipe)}
            </div>
            ${RECIPE_SAFE}
            <p class="past-recipe-links"><a href="${esc(prefix)}recipes/${esc(recipe.slug)}/">Open this recipe on its own page to print it</a></p>
          </div>
        </details>
      </li>`).join("\n      ");
  return `
  <section class="sec" id="past-recipes" aria-labelledby="h-past-recipes">
    <div class="sec-h"><h2 id="h-past-recipes">Past recipes</h2><p>Earlier Infused Recipes of the Week. Tap one to open it.</p></div>
    <ul class="past-recipes">
      ${items}
    </ul>
  </section>`;
}

// A past recipe on its own page, /recipes/<slug>/, laid out like the current recipe so the same Print recipe button works.
function renderPastRecipePage(recipe, prefix) {
  const parts = renderRecipeParts(recipe);
  const credit = recipe.adaptedFrom
    ? `<p class="recipe-credit">Adapted from ${extLink(recipe.adaptedFrom.href, recipe.adaptedFrom.label)}.</p>`
    : "";
  return `<section class="sec" id="recipe" aria-labelledby="h-recipe">
    <div class="sec-h"><h2 id="h-recipe">Past recipe</h2><p>From the Infused Recipe of the Week archive. Not a paid placement.</p></div>
    <article class="recipe">
      ${renderPlaceFigure(recipe.image, prefix, "recipe-photo")}
      <p class="week">Week of ${esc(formatLong(recipe.weekOf))}</p>
      <h3 class="recipe-title">${esc(recipe.title)}</h3>
      <p>${inline(recipe.intro)}</p>
      <p class="recipe-actions"><button type="button" class="print-recipe" id="print-recipe">Print recipe</button></p>
      <div class="recipe-parts">
      ${parts}
      </div>
      ${credit}
      ${RECIPE_SAFE}
      <p class="recipe-print-foot">The Stoner Post, thestonerpost.com</p>
    </article>
    <p class="past-recipe-back"><a href="${esc(prefix)}recipes/#past-recipes">Back to all recipes</a></p>
  </section>`;
}

function navCurrent(path, canonicalPath) {
  const canon = canonicalPath || "";
  if (!path) return canon === "/";
  if (path === "news/") return canon === "/news/" || /^\/news\/\d{4}\//.test(canon);
  const abs = "/" + path;
  return canon === abs || canon.startsWith(abs);
}

function renderNav(prefix, { showArchive, currentPath }) {
  MENU_POSTERS.resetClipSeq();
  const sections = [
    ["", "Home"], // Dec. 25, 2026 (Sean): the homepage menu item is "Home", not "Front".
    // Dec. 25, 2026 (Sean): Reviews sits right after Front.
    ["reviews/", "Reviews"],
    ["gear/", "Gear Guide"],
    ["news/", "News"],
    // Dec. 17, 2026: the Around the World feature sits right after News, since it is half policy explainer.
    ...(WORLD ? [["around-the-world/", "World"]] : []),
    ["state-laws/", "State Laws"],
    ["local-vibe/", "Local Vibe"],
    ["culture/", CULTURE_LIFESTYLE_NAME],
    ["pop-culture/", "Pop Culture"],
    ["grow/", "Grow"],
    ["strains/", "Strains"],
    ["recipes/", "Recipes"],
    ["photos/", "Photos"],
  ];
  const links = sections.map(([path, label]) => {
    const href = (prefix || "") + (path || (prefix ? "" : "./"));
    const current = navCurrent(path, currentPath);
    return MENU_POSTERS.renderPosterLink({ href: esc(href), label: esc(label), sectionPath: path, current });
  });
  // Dec. 25, 2026 (Sean): Deals, then Munchies, go at the end of the main menu, after Shop.
  for (const [path, label] of [["deals/", "Deals"], ["munchies/", "Munchies"]]) {
    links.push(MENU_POSTERS.renderPosterLink({
      href: esc((prefix || "") + path),
      label,
      sectionPath: path,
      current: navCurrent(path, currentPath),
    }));
  }
  // Dec. 28, 2026 (Sean): "Also move shop to the bottom." Shop is now the last main menu tile, after Deals and Munchies, right above More.
  links.push(MENU_POSTERS.renderPosterLink({
    href: esc(MERCH_SHOP_URL),
    label: "Shop",
    sectionPath: "shop/",
    current: false,
    extraAttr: ' rel="noopener" target="_blank"',
  }));
  const pin = pinnedLive();
  if (pin && pin.header) {
    const href = pinHref(pin, prefix);
    const current = ("/" + pin.url.replace(/^\//, "")) === currentPath;
    const pinLink = MENU_POSTERS.renderPosterLink({
      href: esc(href),
      label: esc(pin.navLabel || "Gifts"),
      sectionPath: "",
      current,
      extraClass: "nav-pin",
      extraHtml: `<span class="nav-pin-dot" aria-hidden="true"></span><span class="sr">: holiday gift guide</span>`,
      extraAttr: pinExpiresAttr(pin),
    });
    links.splice(1, 0, pinLink); // right after Front, so it shows on mobile without scrolling the nav
  }
  const more = [];
  more.push(MENU_POSTERS.renderMoreLink({
    href: esc((prefix || "") + "about/"),
    label: "About",
    sectionPath: "about/",
    current: navCurrent("about/", currentPath),
  }));
  if (showArchive) {
    more.push(MENU_POSTERS.renderMoreLink({
      href: esc(prefix + "archive/"),
      label: "Archive",
      sectionPath: "archive/",
      current: navCurrent("archive/", currentPath),
    }));
  }
  return `<nav class="main" id="site-menu" aria-label="Sections">
    ${links.join("\n    ")}
    <p class="menu-kicker">More</p>
    <div class="menu-sub">
    ${more.join("\n    ")}
    </div>
  </nav>
  <div class="menu-extras">
    <a class="btn menu-news" href="${esc((prefix || "") + "#newsletter")}">Get the newsletter</a>
    <div class="theme-toggle" role="group" aria-label="Color theme">
      <button type="button" data-theme-choice="light" aria-pressed="true">Light</button>
      <button type="button" data-theme-choice="dark" aria-pressed="false">Dark</button>
    </div>
  </div>`;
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
    ["The Weekly Burn", latestReview ? latestReview.title : "Reviews by Sean", latestReview ? latestReview.dek : "First-hand notes on brands, strains, seeds, and home-grow plants. Nothing filed yet.", `${prefix}reviews/`],
    ["Deals", "SoCal deals, closest to Temecula", edition.deals.intro.replace("Glass & head shop deals, below,", "Glass and head shop deals"), `${prefix}deals/`],
    ["Strain", strain.strain, strainCardText(strain), `${prefix}strains/`],
    ["Recipe", recipe.title, recipe.intro, `${prefix}recipes/`, recipe.image],
    ["Grow", latestGrow ? latestGrow.title : "Grow Tips", latestGrow ? latestGrow.dek : "Home-grow notes from The Stoner Post Grow Desk. Nothing filed yet.", `${prefix}grow/`],
    ["Picture of the Week", potw.title, potw.caption, `${prefix}photos/`],
    ["Picks", "From the latest edition", edition.picks.intro, `${prefix}strains/#picks`],
    ["Munchies", edition.munchies.places[0] ? edition.munchies.places[0].name : "Snack stops", edition.munchies.intro, `${prefix}munchies/`, edition.munchies.places[0] ? edition.munchies.places[0].image : undefined],
    ["Food day", edition.foodDay.title, edition.foodDay.intro, `${prefix}munchies/#food-day`],
  ];
  return cards.map(([kicker, title, dek, href, photo]) => {
    // Optional licensed photo (Recipe, Munchies). The card is one link, so the credit is plain text here; the full linked credit is on the section page.
    const pic = photo ? `<img class="tease-thumb" src="${esc(prefix + photo.image)}" alt="${esc(photo.alt)}" width="${photo.width}" height="${photo.height}" loading="lazy" decoding="async">` : "";
    const picCredit = photo ? `<span class="tease-credit">${photo.representative ? "Representative photo. " : ""}Photo: ${esc(photoCreditPlain(photo.credit))}</span>` : "";
    return `<a class="tease${photo ? " has-photo" : ""}" href="${esc(href)}">${pic}<span>${esc(kicker)}</span><strong>${inline(title)}</strong><span class="tease-dek">${inline(dek)}</span>${picCredit}</a>`;
  }).join("\n      ");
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
  const text = `<span class="cat ${esc(story.categoryClass)}">${esc(story.category)}</span><strong>${inline(story.headline)}</strong><span class="river-dek">${inline(story.dek)}</span><span class="when">By ${esc(storyCardByline(story))} · ${storyStamp(story)}</span>`;
  const thumb = story.image ? renderThumb(story.image, prefix) : renderThumbPlaceholder(prefix);
  return `<a class="river-item has-thumb" href="${esc(storyHref(story, prefix))}">${thumb}<span class="river-text">${text}</span></a>`;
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
    only(item, ["id", "name", "blurb", "brand", "pool", "href", "cta", "icon", "iconWidth", "iconHeight", "art", "artWidth", "artHeight", "artAlt", "status", "rail", "railTier", "altHref", "altCta"], at);
    const id = str(item, "id", at);
    if (ids.has(id)) fail(`${at}.id is duplicated`);
    ids.add(id);
    if (item.pool !== "live" && item.pool !== "coming") fail(`${at}.pool must be "live" or "coming"`);
    const href = httpsUrl(item.href, `${at}.href`);
    // icon and art are optional only for rail-only listings that have no public art yet (coming-soon titles).
    const hasArt = item.icon !== undefined || item.art !== undefined;
    if (hasArt && (item.icon === undefined || item.art === undefined)) fail(`${at} needs both icon and art, or neither`);
    if (!hasArt && !(item.rail === true && item.pool === "coming")) fail(`${at} may skip icon and art only when it is a coming-soon rail listing`);
    if (item.rail !== undefined && typeof item.rail !== "boolean") fail(`${at}.rail must be true or false`);
    if (item.railTier !== undefined && item.railTier !== "main" && item.railTier !== "minor") fail(`${at}.railTier must be "main" or "minor"`);
    if ((item.altHref === undefined) !== (item.altCta === undefined)) fail(`${at} needs altHref and altCta together`);
    const altHref = item.altHref === undefined ? "" : httpsUrl(item.altHref, `${at}.altHref`);
    const icon = hasArt ? str(item, "icon", at) : "";
    const art = hasArt ? str(item, "art", at) : "";
    for (const rel of hasArt ? [icon, art] : []) {
      const abs = path.join(ROOT, "assets", rel);
      if (!fs.existsSync(abs)) fail(`${at} is missing asset ${rel}`);
    }
    if (hasArt) {
      if (!Number.isInteger(item.iconWidth) || !Number.isInteger(item.iconHeight) || item.iconWidth < 1 || item.iconHeight < 1) {
        fail(`${at} icon size must be a positive integer`);
      }
      if (!Number.isInteger(item.artWidth) || !Number.isInteger(item.artHeight) || item.artWidth < 1 || item.artHeight < 1) {
        fail(`${at} art size must be a positive integer`);
      }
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
      artAlt: hasArt ? str(item, "artAlt", at) : "",
      status: item.status === undefined ? "" : str(item, "status", at),
      rail: item.rail === true,
      railTier: item.railTier === "minor" ? "minor" : "main",
      altHref,
      altCta: altHref ? str(item, "altCta", at) : "",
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
    if (poolItems.some((item) => !item.icon)) fail(`${at} pool "${pool}" includes a listing with no art (rail-only)`);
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


// ---- Story/review right rail: "From our studio" game ads (desktop sticky rail; mobile uses the end-of-article card) ----
function railHash(value) {
  let h = 2166136261;
  for (const ch of String(value)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function renderRailIcon(item, prefix) {
  if (!item.icon) {
    const initials = item.name.split(/\s+/).map((word) => word[0]).join("").slice(0, 2).toUpperCase();
    return `<span class="rail-icon rail-mono" aria-hidden="true">${esc(initials)}</span>`;
  }
  return `<img class="rail-icon" src="${houseAsset(prefix, item.icon)}" width="${item.iconWidth}" height="${item.iconHeight}" alt="" loading="lazy" decoding="async">`;
}

function renderRailLink(item, cls) {
  return `<a class="${cls}" href="${esc(item.href)}" rel="noopener" target="_blank">${esc(item.cta)}<span class="sr-only"> (opens in a new tab)</span></a>`;
}

function renderHouseRail(prefix, seed) {
  const ads = loadHouseAds();
  const live = ads.items.filter((item) => item.rail && item.pool === "live");
  const soon = ads.items.filter((item) => item.rail && item.pool === "coming");
  if (!live.length) fail("The story rail needs at least one live game in content/house-ads.json (rail: true)");
  // Weighting (Sean, Dec 8, 1:18 PM): the two main slots (featured + second) alternate between the "main" games
  // (OVERLAND, Melt Merge); "minor" games (Neon Cube Blasters) sit in the third row only. Deterministic per page path.
  const mains = live.filter((item) => item.railTier !== "minor");
  const minors = live.filter((item) => item.railTier === "minor");
  const leadPool = mains.length ? mains : live;
  const lead = leadPool[railHash(seed || "/") % leadPool.length];
  const rest = [...leadPool.filter((item) => item !== lead), ...(mains.length ? minors : [])];
  const alt = lead.altHref
    ? `<a class="rail-alt" href="${esc(lead.altHref)}" rel="noopener" target="_blank">${esc(lead.altCta)}<span class="sr-only"> (opens in a new tab)</span></a>`
    : "";
  const feature = `<div class="rail-feature">
      <figure class="rail-art"><img src="${houseAsset(prefix, lead.art)}" width="${lead.artWidth}" height="${lead.artHeight}" alt="${esc(lead.artAlt)}" loading="lazy" decoding="async"></figure>
      <div class="rail-feature-body">
        ${renderRailIcon(lead, prefix)}
        <div class="rail-title"><p class="rail-brand">${esc(lead.brand)}</p><h3>${esc(lead.name)}</h3></div>
        <p class="rail-blurb">${esc(lead.blurb)}</p>
        ${renderRailLink(lead, "rail-cta")}
        ${alt}
      </div>
    </div>`;
  const row = (item, linkClass) => `<li class="rail-row">
        ${renderRailIcon(item, prefix)}
        <div class="rail-row-text">
          ${item.status ? `<span class="rail-chip">${esc(item.status)}</span>` : ""}
          <h3>${esc(item.name)}</h3>
          <p>${esc(item.blurb)}</p>
          ${renderRailLink(item, linkClass)}
        </div>
      </li>`;
  const more = rest.length
    ? `<ul class="rail-list" aria-label="More games from our studio">${rest.map((item) => row(item, "rail-link")).join("")}</ul>`
    : "";
  const coming = soon.length
    ? `<p class="rail-soon-h">Coming soon</p>
    <ul class="rail-list rail-soon" aria-label="Games coming soon">${soon.map((item) => row(item, "rail-link")).join("")}</ul>`
    : "";
  return `<aside class="house-ad game-rail" data-house-ad="rail" aria-label="${esc(ads.kicker)}">
    <p class="house-ad-kicker">${esc(ads.kicker)}</p>
    ${feature}
    ${more}
    ${coming}
  </aside>`;
}

// ---- Partner ads (preview, Dec. 30, 2026): labeled partner banners from scripts/data/partner-ads.json ----
// Free 120-day partner spots. Each partner has a start and an end date (Pacific, both inclusive).
// Live partners with art for a slot share it: the top banner picks one at random per page load,
// and the article box shows the other partner. Alternate partners sit in inert <template> elements so their images aren't loaded.
// Plain links only: no pixels, cookies or impression tracking.
let PARTNER_ADS = null;
const PARTNER_SLOTS = ["topDesktop", "topMobile", "inArticle"];

function loadPartnerAds() {
  if (PARTNER_ADS) return PARTNER_ADS;
  const file = path.join(ROOT, "scripts", "data", "partner-ads.json");
  if (!fs.existsSync(file)) {
    PARTNER_ADS = { label: "Partner", partners: [] };
    return PARTNER_ADS;
  }
  const where = "scripts/data/partner-ads.json";
  const data = readJson(file);
  only(data, ["label", "partners"], where);
  const label = str(data, "label", where);
  if (!Array.isArray(data.partners)) fail(`${where}.partners must be a list`);
  const ids = new Set();
  const partners = data.partners.map((partner, index) => {
    const at = `${where}.partners[${index}]`;
    only(partner, ["id", "name", "href", "rel", "target", "start", "end", "slots"], at);
    if (partner.rel !== undefined && partner.rel !== "sponsored noopener") fail(at + '.rel must be "sponsored noopener"');
    if (partner.target !== undefined && partner.target !== "_blank") fail(at + '.target must be "_blank"');
    const id = str(partner, "id", at);
    if (!/^[a-z0-9-]+$/.test(id)) fail(`${at}.id must be lowercase letters, digits and hyphens`);
    if (ids.has(id)) fail(`${at}.id is duplicated`);
    ids.add(id);
    const name = str(partner, "name", at);
    const href = httpsUrl(str(partner, "href", at), `${at}.href`);
    const start = str(partner, "start", at);
    const end = str(partner, "end", at);
    parseIso(start, `${at}.start`);
    parseIso(end, `${at}.end`);
    if (end < start) fail(`${at}.end is before ${at}.start`);
    if (!partner.slots || typeof partner.slots !== "object" || Array.isArray(partner.slots)) fail(`${at}.slots must be an object`);
    only(partner.slots, PARTNER_SLOTS, `${at}.slots`);
    const slots = {};
    for (const slotName of Object.keys(partner.slots)) {
      const slot = partner.slots[slotName];
      const sw = `${at}.slots.${slotName}`;
      only(slot, ["src", "src2x", "width", "height", "alt"], sw);
      const src = str(slot, "src", sw);
      if (!/^images\/partner-ads\/[a-z0-9._-]+\.(webp|gif|png|jpe?g)$/.test(src)) fail(`${sw}.src must be a file under images/partner-ads/`);
      if (!fs.existsSync(path.join(ROOT, "assets", src))) fail(`${sw}.src is missing: assets/${src}`);
      for (const dim of ["width", "height"]) {
        if (!Number.isInteger(slot[dim]) || slot[dim] <= 0) fail(`${sw}.${dim} must be a positive whole number`);
      }
      slots[slotName] = { src, width: slot.width, height: slot.height, alt: str(slot, "alt", sw) };
      if (slot.src2x !== undefined) {
        const src2x = str(slot, "src2x", sw);
        if (!/^images\/partner-ads\/[a-z0-9._-]+\.(webp|gif|png|jpe?g)$/.test(src2x)) fail(sw + ".src2x must be a file under images/partner-ads/");
        if (!fs.existsSync(path.join(ROOT, "assets", src2x))) fail(sw + ".src2x is missing: assets/" + src2x);
        slots[slotName].src2x = src2x;
      }
    }
    const out = { id, name, href, start, end, slots };
    if (partner.rel !== undefined) out.rel = partner.rel;
    if (partner.target !== undefined) out.target = partner.target;
    return out;
  });
  PARTNER_ADS = { label, partners };
  return PARTNER_ADS;
}

function partnerLive(partner, today) {
  return partner.start <= today && today <= partner.end;
}

// Without JavaScript, the top banner shows the first live partner and the article box shows the second.
// Upcoming partners are kept as alternates so they can start on their start date, and the remaining
// partner takes both slots when another one ends.
function sharedPartner(slotNames, make, offset) {
  const ads = loadPartnerAds();
  const today = todayIso();
  const candidates = ads.partners.filter((p) => today <= p.end && slotNames.some((sl) => p.slots[sl]));
  const live = candidates.filter((p) => partnerLive(p, today));
  if (!live.length) return "";
  const html = make(live[offset % live.length], ads.label);
  if (candidates.length < 2) return html;
  const alts = candidates.map((p) => make(p, ads.label)).join("");
  // All variants stay inert until the browser picks one, so only the chosen image is downloaded.
  const kind = offset === 0 ? 'top' : 'box';
  return '<noscript>' + html + '</noscript><template data-partner-options="' + kind + '">' + alts + '</template><script>window.tspRotatePartner&&window.tspRotatePartner(document.currentScript)</script>';
}

function partnerSrcset(prefix, slot) {
  return esc((prefix || "") + slot.src) + " 1x, " + esc((prefix || "") + slot.src2x) + " 2x";
}

function partnerSrcsetAttr(prefix, slot) {
  return slot.src2x ? ' srcset="' + partnerSrcset(prefix, slot) + '"' : "";
}

function partnerLink(partner, prefix, slot, lazy) {
  return `<a class="partner-ad-link" href="${esc(partner.href)}" rel="${esc(partner.rel || "sponsored noopener")}" target="${esc(partner.target || "_blank")}"><img src="${esc((prefix || "") + slot.src)}"${partnerSrcsetAttr(prefix, slot)} width="${slot.width}" height="${slot.height}" alt="${esc(slot.alt)}"${lazy ? ` loading="lazy"` : ""} decoding="async"><span class="sr-only"> (opens in a new tab)</span></a>`;
}

function partnerDates(partner) {
  return ` data-partner-start="${esc(partner.start)}" data-partner-end="${esc(partner.end)}"`;
}

// Sitewide top banner, right under the masthead: 970x250 on wide screens, 320x100 on small screens.
function renderPartnerTop(prefix) {
  return sharedPartner(["topDesktop", "topMobile"], (partner, label) => renderOnePartnerTop(partner, label, prefix), 0);
}

function renderOnePartnerTop(partner, label, prefix) {
  const desk = partner.slots.topDesktop;
  const mob = partner.slots.topMobile;
  let media;
  if (desk && mob) {
    media = `<a class="partner-ad-link" href="${esc(partner.href)}" rel="${esc(partner.rel || "sponsored noopener")}" target="${esc(partner.target || "_blank")}"><picture><source media="(max-width: 767px)" srcset="${mob.src2x ? partnerSrcset(prefix, mob) : esc((prefix || "") + mob.src)}" width="${mob.width}" height="${mob.height}"><img src="${esc((prefix || "") + desk.src)}"${partnerSrcsetAttr(prefix, desk)} width="${desk.width}" height="${desk.height}" alt="${esc(desk.alt)}" decoding="async"></picture><span class="sr-only"> (opens in a new tab)</span></a>`;
  } else if (desk) {
    media = `<span class="partner-top-desktop">${partnerLink(partner, prefix, desk, false)}</span>`;
  } else {
    media = `<span class="partner-top-mobile">${partnerLink(partner, prefix, mob, false)}</span>`;
  }
  const only = desk && mob ? "" : desk ? " partner-top-only-desktop" : " partner-top-only-mobile";
  return `<aside class="partner-ad partner-top${only}" data-partner-ad="top" data-partner="${esc(partner.id)}"${partnerDates(partner)} aria-label="${esc(label)} ad from ${esc(partner.name)}"><div class="partner-ad-box"><p class="partner-ad-label">${esc(label)}</p>${media}<button class="partner-ad-close" type="button" data-partner-close aria-label="Close ad"><span aria-hidden="true">×</span></button></div></aside>`;
}

// 300x250 on story, review and column pages: in the right rail on wide screens, after the article on smaller screens.
function renderPartnerBox(prefix, place) {
  return sharedPartner(["inArticle"], (partner, label) => renderOnePartnerBox(partner, label, prefix, place), 1);
}

function renderOnePartnerBox(partner, label, prefix, place) {
  return `<aside class="partner-ad partner-box partner-box-${place}" data-partner-ad="${place}" data-partner="${esc(partner.id)}"${partnerDates(partner)} aria-label="${esc(label)} ad from ${esc(partner.name)}"><p class="partner-ad-label">${esc(label)}</p>${partnerLink(partner, prefix, partner.slots.inArticle, true)}<button class="partner-ad-close" type="button" data-partner-close aria-label="Close ad"><span aria-hidden="true">×</span></button></aside>`;
}

// Article + sticky rail at desktop widths. On phones the rail is hidden and the existing end-of-article card shows instead.
function withGameRail(articleHtml, prefix, seed) {
  return `<div class="page-split">
  ${articleHtml}
  <div class="story-rail">
  ${renderPartnerBox(prefix, "sidebar")}${renderHouseRail(prefix, seed)}
  </div>
  </div>
  ${renderPartnerBox(prefix, "inline")}
  ${renderHouseAd("article", prefix)}`;
}


// ---- Pinned feature (mockups, Dec. 9, 2026): gift guide placements A (header nav), B (card atop the daily brief), C (hero slider) ----
// content/site.json "pinned". Each placement has its own on/off flag. "expires" is the first Pacific date the pinned
// item is gone: expires 2027-01-02 means it shows through Jan. 1 and is hidden from Jan. 2 (build time, plus a small
// client script for pages that aren't rebuilt).
function validatePinned(pinned) {
  if (pinned === undefined) return null;
  const where = "content/site.json pinned";
  only(pinned, ["header", "brief", "slider", "url", "navLabel", "badge", "headline", "cta", "kicker", "story", "image", "imageAlt", "expires", "sliderStories", "sliderSecond"], where);
  for (const key of ["header", "brief", "slider"]) {
    if (pinned[key] !== undefined && typeof pinned[key] !== "boolean") fail(`${where}.${key} must be true or false`);
  }
  const url = str(pinned, "url", where);
  if (!/^\/[a-z0-9\-\/]*\/$/.test(url)) fail(`${where}.url must be a site path like /culture/top-gifts-for-stoners/`);
  for (const key of ["navLabel", "badge", "headline", "cta", "kicker"]) optionalStr(pinned, key, where);
  if (pinned.expires !== undefined) parseIso(pinned.expires, `${where}.expires`);
  const image = str(pinned, "image", where);
  if (!ARTICLE_IMAGE_RE.test(image)) fail(`${where}.image must look like images/articles/name.webp`);
  const src = path.join(ROOT, "assets", image);
  if (!fs.existsSync(src)) fail(`${where}.image does not match a file at assets/${image}`);
  if (fs.statSync(src).size > 300 * 1024) fail(`${where}.image is over 300KB`);
  str(pinned, "imageAlt", where);
  if (pinned.sliderStories !== undefined && (!Number.isInteger(pinned.sliderStories) || pinned.sliderStories < 2 || pinned.sliderStories > 4)) {
    fail(`${where}.sliderStories must be 2, 3 or 4`);
  }
  let story = null;
  if (pinned.story !== undefined) {
    const rel = str(pinned, "story", where);
    if (!/^culture\/[a-z0-9\-]+\.json$/.test(rel)) fail(`${where}.story must look like culture/2026-12-10-slug.json`);
    const file = path.join(ROOT, "content", rel);
    if (!fs.existsSync(file)) fail(`${where}.story does not match a file at content/${rel}`);
    story = readJson(file);
  }
  // Dec. 11, 2026 (Sean): an extra story pinned as slide 2 of the hero slider, ahead of the gift guide.
  // Its headline, dek, byline, date, image and credit come from the story file.
  let sliderSecond = null;
  if (pinned.sliderSecond !== undefined) {
    const sw = `${where}.sliderSecond`;
    const cfg = pinned.sliderSecond;
    if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) fail(`${sw} must be an object`);
    only(cfg, ["url", "story", "kicker", "expires"], sw);
    const surl = str(cfg, "url", sw);
    if (!/^\/culture\/[a-z0-9\-]+\/$/.test(surl)) fail(`${sw}.url must be a culture path like /culture/some-story/`);
    const rel = str(cfg, "story", sw);
    if (!/^culture\/[a-z0-9\-]+\.json$/.test(rel)) fail(`${sw}.story must look like culture/2026-12-11-slug.json`);
    const file = path.join(ROOT, "content", rel);
    if (!fs.existsSync(file)) fail(`${sw}.story does not match a file at content/${rel}`);
    optionalStr(cfg, "kicker", sw);
    if (cfg.expires !== undefined) parseIso(cfg.expires, `${sw}.expires`);
    const data = readJson(file);
    if (!data.image || !data.image.image) fail(`${sw}.story has no hero image`);
    sliderSecond = { ...cfg, storyData: data };
  }
  return { ...pinned, storyData: story, sliderSecond };
}

function sliderSecondLive(today = todayIso()) {
  const cfg = SITE && SITE.pinned && SITE.pinned.sliderSecond;
  if (!cfg) return null;
  if (cfg.expires && today >= cfg.expires) return null;
  return cfg;
}

function heroSliderSecondSlide(cfg, prefix) {
  const data = cfg.storyData;
  const img = data.image;
  const byline = data.byline ? `By ${esc(data.byline)}` : "";
  const date = data.date ? `<time datetime="${esc(data.date)}">${esc(formatLong(data.date))}</time>` : "";
  return {
    href: `${prefix || ""}${cfg.url.replace(/^\//, "")}`,
    path: cfg.url,
    headline: data.title,
    dek: data.dek || "",
    kicker: cfg.kicker || CULTURE_LIFESTYLE_NAME,
    by: [byline, date].filter(Boolean).join(" · "),
    image: { src: img.image, alt: img.alt, width: img.width, height: img.height },
    credit: `${esc(img.caption || (img.credit ? "" : ILLUSTRATION_CAPTION))}${img.credit ? ` ${renderPhotoCredit(img.credit)}` : ""}`,
  };
}

function pinnedLive(today = todayIso()) {
  const pin = SITE && SITE.pinned;
  if (!pin) return null;
  if (pin.expires && today >= pin.expires) return null;
  return pin;
}

function pinHref(pin, prefix) {
  return `${prefix || ""}${pin.url.replace(/^\//, "")}`;
}

function pinExpiresAttr(pin) {
  return pin.expires ? ` data-pin-expires="${esc(pin.expires)}"` : "";
}

// Option C: hero story slider in the lead spot. Slides are the top stories from the front page, with the pinned
// gift guide as slide 2 while it is live. After it expires the slider shows the top stories only.
function heroSliderOn() {
  return !!(SITE && SITE.pinned && SITE.pinned.slider);
}

function heroStorySlide(story, prefix, { eager = false } = {}) {
  return {
    href: storyHref(story, prefix),
    path: story.path || storyPath(story),
    headline: story.headline,
    dek: story.dek,
    kicker: story.category,
    by: `By ${esc(storyCardByline(story))} · ${storyStamp(story)}`,
    image: story.image ? { src: sliderImageOf(story.image).image, alt: sliderImageOf(story.image).alt, width: sliderImageOf(story.image).width, height: sliderImageOf(story.image).height } : null,
    credit: story.image ? `${esc(sliderImageOf(story.image).caption || (sliderImageOf(story.image).credit ? "" : ILLUSTRATION_CAPTION))}${sliderImageOf(story.image).credit ? ` ${renderPhotoCredit(sliderImageOf(story.image).credit)}` : ""}` : "",
    eager,
  };
}

function heroPinnedSlide(pin, prefix) {
  const data = pin.storyData || {};
  const byline = data.byline ? `By ${esc(data.byline)}` : "";
  const date = data.date ? `<time datetime="${esc(data.date)}">${esc(formatLong(data.date))}</time>` : "";
  return {
    href: pinHref(pin, prefix),
    path: pin.url,
    headline: data.title || pin.headline,
    dek: data.dek || "",
    kicker: pin.kicker || "Lifestyle & Culture",
    badge: pin.badge || "Holiday Pick",
    by: [byline, date].filter(Boolean).join(" · "),
    image: { src: pin.image, alt: pin.imageAlt, width: 1200, height: 900 },
    credit: ILLUSTRATION_CAPTION,
    pinned: true,
  };
}

// The news stories in the slider: the lead first, then the next stories in front-page order.
function heroSliderStories(stories, lead) {
  const count = (SITE.pinned && SITE.pinned.sliderStories) || 3;
  return [lead, ...stories.filter((story) => story.path !== lead.path)].slice(0, count);
}

function heroReviewSlide(review, prefix) {
  const pic = review.image ? sliderImageOf(review.image) : null;
  return {
    href: `${prefix || ""}${String(review.path || reviewPath(review)).replace(/^\//, "")}`,
    path: review.path || reviewPath(review),
    headline: review.title,
    dek: "",
    kicker: "The Weekly Burn",
    by: `By ${esc(review.byline || "Sean")} · <time datetime="${esc(review.date)}">${esc(formatLong(review.date))}</time>`,
    image: pic ? { src: pic.image, alt: pic.alt, width: pic.width, height: pic.height } : null,
    credit: pic ? `${esc(pic.caption || "")}${pic.credit ? ` ${renderPhotoCredit(pic.credit)}` : ""}` : "",
  };
}

function renderHeroSlider(stories, lead, prefix, reviews = []) {
  const ordered = heroSliderStories(stories, lead);
  const slides = ordered.map((story, index) => heroStorySlide(story, prefix, { eager: index === 0 }));
  // Sean, Dec. 25, 2026: put The Weekly Burn on the homepage slider when Saturday's reviews are out.
  const weeklyBurnReviews = (reviews || []).filter((review) =>
    review.publish !== false && review.reader_review !== true &&
    (!review.column || review.column === "The Weekly Burn")
  );
  const latestBurnDate = weeklyBurnReviews.reduce((latest, review) => review.date > latest ? review.date : latest, "");
  const burnSlides = weeklyBurnReviews
    .filter((review) => review.date === latestBurnDate)
    .sort((a, b) => String(a.slug).localeCompare(String(b.slug)))
    .map((review) => heroReviewSlide(review, prefix));
  if (burnSlides.length) {
    // Sean, Dec. 28, 2026: today's lead stays slide 1; The Weekly Burn reviews follow as slides 2 and 3.
    slides.splice(Math.min(1, slides.length), 0, ...burnSlides);
    slides.forEach((slide, index) => { slide.eager = index === 0; });
  }
  const gift = pinnedLive();
  if (gift) slides.splice(Math.min(1, slides.length), 0, heroPinnedSlide(gift, prefix));
  const second = sliderSecondLive();
  if (second) slides.splice(Math.min(1, slides.length), 0, heroSliderSecondSlide(second, prefix));
  if (slides.length < 2) return `${renderFrontLead(lead, prefix)}\n    ${shareLink(prefix || "./", lead.path, lead.headline)}`;
  const total = slides.length;
  const items = slides.map((slide, index) => {
    const img = slide.image
      ? `<img src="${esc((prefix || "") + slide.image.src)}" alt="${esc(slide.image.alt)}" width="${slide.image.width}" height="${slide.image.height}"${slide.eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`
      : "";
    const badge = slide.badge ? `<span class="hs-badge">${esc(slide.badge)}</span>` : "";
    return `<div class="hs-slide${index === 0 ? " is-active" : ""}" role="group" aria-roledescription="slide" aria-label="${index + 1} of ${total}"${index === 0 ? "" : ' aria-hidden="true"'}${slide.pinned && gift ? pinExpiresAttr(gift) : ""}>
        <article class="lead-x${img ? "" : " no-img"}">
          <a class="lead-x-link" href="${esc(slide.href)}"${index === 0 ? "" : ' tabindex="-1"'}>
            ${img}
            <span class="lead-x-copy">
              <span class="hs-kickers">${badge}<span class="kicker">${esc(slide.kicker)}</span></span>
              <span class="lead-x-h">${inline(slide.headline)}</span>
              <span class="lead-x-by">${slide.by}</span>
            </span>
          </a>
          ${slide.credit ? `<p class="lead-x-credit">${slide.credit}</p>` : ""}
        </article>
      </div>`;
  }).join("\n      ");
  const dots = slides.map((slide, index) => `<button type="button" class="hs-dot${index === 0 ? " is-active" : ""}" aria-label="Slide ${index + 1}: ${esc(plain(slide.headline))}"${index === 0 ? ' aria-current="true"' : ""}></button>`).join("");
  return `<div class="hero-slider" data-hero-slider data-interval="6000" role="region" aria-roledescription="carousel" aria-label="Top stories">
      <div class="hs-track">
      ${items}
      </div>
      <div class="hs-controls" role="group" aria-label="Slide controls">
        <button type="button" class="hs-arrow hs-prev" aria-label="Previous slide"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button>
        <div class="hs-dots">${dots}</div>
        <button type="button" class="hs-arrow hs-next" aria-label="Next slide"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg></button>
        <button type="button" class="hs-pause" aria-label="Pause automatic slide rotation"><svg class="hs-ico-pause" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M4 2h3v12H4zm5 0h3v12H9z"/></svg><svg class="hs-ico-play" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M4 2l10 6-10 6z"/></svg></button>
      </div>
      <p class="sr hs-live" aria-live="polite"></p>
    </div>
    ${shareLink(prefix || "./", lead.path, lead.headline)}`;
}

// Option B: compact card at the top of "What You Need to Know Today".
function renderPinnedCard(prefix) {
  const pin = pinnedLive();
  if (!pin || !pin.brief) return "";
  return `<aside class="pin-card" aria-label="Holiday gift guide"${pinExpiresAttr(pin)}>
      <a class="pin-card-link" href="${esc(pinHref(pin, prefix))}">
        <img class="pin-card-img" src="${esc((prefix || "") + pin.image)}" alt="${esc(pin.imageAlt)}" width="240" height="240" loading="lazy" decoding="async">
        <span class="pin-card-copy">
          <span class="pin-card-badge">${esc(pin.badge || "Holiday Pick")}</span>
          <span class="pin-card-h">${esc(pin.headline || "")}</span>
          <span class="pin-card-cta">${esc(pin.cta || "See the picks")}</span>
        </span>
      </a>
    </aside>`;
}

// ---- Daily modules kept in their own content files (added Dec. 8, 2026) ----
// Every brief carries at least one non-policy line (Sean, Dec. 15, 2026).
const NON_POLICY_BRIEF_TAGS = ["Pop Culture", "Lifestyle & Culture", "Culture", "Lifestyle", "Grow"];
function briefHasNonPolicy(items) {
  return Array.isArray(items) && items.some((item) => item && NON_POLICY_BRIEF_TAGS.includes(item.tag));
}

// content/daily-brief.json  "What You Need to Know Today" (homepage, near the top)
// content/local-vibe.json   Local Vibe (homepage block + /local-vibe/); refreshed weekly; past events drop at build time
//                           (the old /events/ URL is a redirect stub to /local-vibe/)
// content/glass-deals.json  Glass & Head Shop Deals (homepage + /deals/); expiresOn drops a deal
const VIBE_CATEGORIES = ["concert", "cannabis"];
const VIBE_AREAS = ["Temecula", "Riverside County", "San Diego", "Orange County", "Los Angeles"];
let EXTRAS = { brief: null, events: null, glass: null };

function loadExtras() {
  const read = (name) => {
    const file = path.join(ROOT, "content", name);
    return fs.existsSync(file) ? readJson(file) : null;
  };
  const brief = read("daily-brief.json");
  if (brief) {
    const where = "content/daily-brief.json";
    only(brief, ["date", "updated", "title", "intro", "items"], where);
    parseIso(brief.date, `${where}.date`);
    optionalStr(brief, "updated", where);
    if (!Array.isArray(brief.items) || brief.items.length > 7) fail(`${where}.items must list up to 7 bullets (an empty list hides the brief)`);
    if (brief.items.length && !briefHasNonPolicy(brief.items)) fail(`${where}.items needs at least one non-policy line (tag one of: ${NON_POLICY_BRIEF_TAGS.join(", ")}); every brief carries a Grow, Lifestyle & Culture or Pop Culture line (Sean, Dec. 15, 2026)`);
    brief.items.forEach((item, index) => {
      const at = `${where}.items[${index}]`;
      only(item, ["text", "url", "source", "ours", "tag"], at);
      str(item, "text", at);
      str(item, "source", at);
      optionalStr(item, "tag", at);
      if (item.text.length > 110) fail(`${at}.text is ${item.text.length} characters; keep each bullet to one sentence of about 110 characters or less`);
      if (!/^https:\/\//.test(item.url || "")) fail(`${at}.url must be https`);
      if (item.ours !== undefined && !/^https:\/\/thestonerpost\.com\//.test(item.ours)) fail(`${at}.ours must be a thestonerpost.com URL`);
      if (item.text.split(/\s+/).length > 24) fail(`${at}.text should stay under about 20 words`);
    });
  }
  if (fs.existsSync(path.join(ROOT, "content", "events.json"))) {
    fail("content/events.json was renamed to content/local-vibe.json (Local Events is now Local Vibe). Move your edits into content/local-vibe.json and delete content/events.json.");
  }
  const events = read("local-vibe.json");
  if (events) {
    const where = "content/local-vibe.json";
    only(events, ["intro", "checked", "updated", "items", "empty", "sections"], where);
    str(events, "intro", where);
    str(events, "checked", where);
    parseIso(events.updated, `${where}.updated`);
    const age = Math.round((parseIso(todayIso(), "today") - parseIso(events.updated, where)) / 86400000);
    if (age > 8) console.warn(`WARNING: ${where} was last updated ${events.updated} (${age} days ago). Local Vibe is meant to be refreshed weekly.`);
    if (!Array.isArray(events.items)) fail(`${where}.items must be an array`);
    events.items.forEach((item, index) => {
      const at = `${where}.items[${index}]`;
      only(item, ["name", "kind", "category", "start", "end", "when", "venue", "city", "area", "hook", "price", "checked", "license", "link"], at);
      if (item.category !== undefined && !VIBE_CATEGORIES.includes(item.category)) fail(`${at}.category must be one of: ${VIBE_CATEGORIES.join(", ")}`);
      optionalStr(item, "license", at);
      ["name", "kind", "when", "venue", "city", "area", "hook"].forEach((key) => str(item, key, at));
      if (!VIBE_AREAS.includes(item.area)) fail(`${at}.area must be one of: ${VIBE_AREAS.join(", ")} (Local Vibe is SoCal only)`);
      parseIso(item.start, `${at}.start`);
      if (item.end) parseIso(item.end, `${at}.end`);
      if (item.checked) parseIso(item.checked, `${at}.checked`);
      if (!/^https:\/\//.test(item.link && item.link.href || "")) fail(`${at}.link.href must be an https source link`);
      optionalStr(item, "price", at);
      link(item.link, `${at}.link`);
    });
    if (events.sections !== undefined) validateVibeSections(events.sections, `${where}.sections`);
  }
  const glass = read("glass-deals.json");
  if (glass) {
    const where = "content/glass-deals.json";
    only(glass, ["intro", "items", "empty"], where);
    str(glass, "intro", where);
    str(glass, "empty", where);
    if (!Array.isArray(glass.items)) fail(`${where}.items must be an array`);
    glass.items.forEach((item, index) => {
      const at = `${where}.items[${index}]`;
      only(item, ["shop", "city", "area", "where", "what", "details", "expires", "expiresOn", "checked", "link"], at);
      ["shop", "city", "area", "what", "checked"].forEach((key) => str(item, key, at));
      ["where", "details", "expires"].forEach((key) => optionalStr(item, key, at));
      if (item.expiresOn) parseIso(item.expiresOn, `${at}.expiresOn`);
      link(item.link, `${at}.link`);
      if (/\b(thc\w*|delta-?\d*|hhc|cbd|cbn|nitrous|n2o|whippets?|whippits?|cream chargers?|nangs?|kratom|amanita|kava|tianeptine|7-?oh|mushrooms?|psilocybin|salvia|kanna)\b/i.test(`${item.what} ${item.details || ""}`)) fail(`${at} must not promote THC, hemp-THC, nitrous, kratom, amanita or other intoxicant products`);
    });
  }
  // An empty brief hides the section instead of failing the build.
  EXTRAS = { brief: brief && brief.items.length ? brief : null, events, glass };
}

function upcomingEvents(today = todayIso()) {
  if (!EXTRAS.events) return [];
  return EXTRAS.events.items
    .filter((item) => (item.end || item.start) >= today)
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}

// Local Vibe order (Sean, Dec. 9, 2026): cannabis events first, then concerts, then everything else.
// Within each group, soonest first (upcomingEvents is already sorted by start, and the sort is stable).
const VIBE_GROUP_ORDER = [
  { key: "cannabis", id: "vibe-cannabis", heading: "Cannabis Events" },
  { key: "concert", id: "vibe-concerts", heading: "Concerts" },
  { key: "other", id: "vibe-more", heading: "More Local Vibe" },
];

function vibeGroupKey(item) {
  return item.category === "cannabis" ? "cannabis" : item.category === "concert" ? "concert" : "other";
}

function vibeCategoryGroups(today = todayIso()) {
  const all = upcomingEvents(today);
  return VIBE_GROUP_ORDER.map((group) => ({ ...group, list: all.filter((item) => vibeGroupKey(item) === group.key) }));
}

function liveGlassDeals(today = todayIso()) {
  if (!EXTRAS.glass) return [];
  return EXTRAS.glass.items.filter((item) => stillRunning(item, today));
}

function briefHref(item, prefix) {
  // Link the line to OUR story. Absolute thestonerpost.com URLs become site-relative so previews and archives work.
  if (!item.ours) return item.url;
  return `${prefix || ""}${item.ours.replace(/^https:\/\/thestonerpost\.com\/?/, "")}` || (prefix || "./");
}

function renderDailyBrief(prefix = "") {
  const brief = EXTRAS.brief;
  if (!brief || !Array.isArray(brief.items) || !brief.items.length) {
    const card = renderPinnedCard(prefix);
    return card ? `<section class="daily-brief daily-brief-pin-only" aria-label="Holiday gift guide">${card}</section>` : "";
  }
  const items = brief.items.map((item) => {
    const href = briefHref(item, prefix);
    const external = item.ours ? "" : ' rel="noopener" target="_blank"';
    const tag = item.tag ? `<span class="db-tag">${esc(item.tag)}</span> ` : "";
    const source = item.ours
      ? `<span class="source">Source: ${extLink(item.url, item.source)}</span>`
      : `<span class="source">${esc(item.source)}</span>`;
    return `<li>${tag}<a class="db-link" href="${esc(href)}"${external}>${esc(item.text)}</a>${source}</li>`;
  }).join("\n      ");
  const updated = brief.updated ? ` · Updated ${esc(brief.updated)}` : "";
  return `<section class="daily-brief" aria-labelledby="h-brief">
    ${renderPinnedCard(prefix)}
    <h2 id="h-brief"><span class="db-dot" aria-hidden="true"></span>${esc(brief.title || "What You Need to Know Today")}</h2>
    <p class="db-date"><time datetime="${esc(brief.date)}">${esc(formatLong(brief.date))}</time>${updated}${brief.intro ? `<span class="db-intro">${esc(brief.intro)}</span>` : ""}</p>
    <ol>
      ${items}
    </ol>
  </section>`;
}

function renderEventCard(item, fallbackChecked) {
  const price = item.price ? `<p class="ev-price">${esc(item.price)}</p>` : "";
  const checked = item.checked || fallbackChecked;
  const checkedLine = checked ? `<p class="ev-checked">Checked ${esc(formatLong(checked))}</p>` : "";
  const categoryTag = item.category ? `<span class="vibe-cat vibe-cat-${esc(item.category)}">${item.category === "concert" ? "Concert" : "Cannabis event · 21+"}</span>` : "";
  const licenseLine = item.license ? `<p class="ev-license">${esc(item.license)}</p>` : "";
  return `<article class="card event">
        ${categoryTag}<span class="area">${esc(item.area)} · ${esc(item.kind)}</span>
        <h3>${esc(item.name)}</h3>
        <p class="ev-when">${esc(item.when)}</p>
        <p class="addr">${esc(item.venue)}, ${esc(item.city)}</p>
        <p>${inline(item.hook)}</p>
        ${price}${licenseLine}${checkedLine}${extLink(item.link.href, item.link.label, "src")}
      </article>`;
}

// Homepage block: same priority as /local-vibe/ (cannabis, then concerts, then the rest; soonest first in each),
// cut to the limit. No slot is reserved for the third group: if cannabis and concerts fill every slot, it is left out.
function homepageVibe(all, limit) {
  const ordered = VIBE_GROUP_ORDER.flatMap((group) => all.filter((item) => vibeGroupKey(item) === group.key));
  return limit ? ordered.slice(0, limit) : ordered;
}

// Homepage block (limit) and the /local-vibe/ page (grouped, no limit). Same data: content/local-vibe.json.
function renderEvents(prefix, { limit = 0, sectionId = "local-vibe" } = {}) {
  if (!EXTRAS.events) return "";
  const all = upcomingEvents();
  const list = limit ? homepageVibe(all, limit) : all;
  const updated = EXTRAS.events.updated;
  const seeAll = `<a class="see-all" href="${esc(prefix)}local-vibe/">See all ${all.length ? `${all.length} ` : ""}Local Vibe events</a>`;
  const body = list.length
    ? `<div class="grid3">
      ${list.map((item) => renderEventCard(item, updated)).join("\n      ")}
    </div>`
    : `<p class="empty-note">${esc(EXTRAS.events.empty || "New events are coming soon. Send tips to tips@thestonerpost.com.")}</p>`;
  return `<section class="sec events" id="${esc(sectionId)}" aria-labelledby="h-${esc(sectionId)}">
    <div class="sec-h"><h2 id="h-${esc(sectionId)}">Local Vibe</h2><p>${esc(EXTRAS.events.intro)} ${esc(EXTRAS.events.checked)}</p></div>
    ${body}
    <p class="more-news">${seeAll}</p>
  </section>`;
}

// Optional section banners on /local-vibe/ (Art Director, Dec. 9, 2026). content/local-vibe.json:
//   "sections": { "cannabis": { "title": "Cannabis Events", "image": "images/local-vibe/section-cannabis.webp", "alt": "..." },
//                 "concerts": { ... "image": "images/local-vibe/section-concerts.webp" ... },
//                 "more":     { ... "image": "images/local-vibe/section-more.webp" ... } }
// image is relative to assets/. A missing file, or no sections block, renders the section with its heading only (no <img>).
const VIBE_SECTION_KEYS = { cannabis: "cannabis", concert: "concerts", other: "more" };
const VIBE_SECTION_BANNER = { width: 1600, height: 500, maxBytes: 250 * 1024 };

function webpSize(buf) {
  if (buf.length < 30 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (chunk === "VP8 ") return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  if (chunk === "VP8L") {
    const b = buf.readUInt32LE(21);
    return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
  }
  return null;
}

function validateVibeSections(sections, where) {
  if (!sections || typeof sections !== "object" || Array.isArray(sections)) fail(`${where} must be an object`);
  only(sections, Object.values(VIBE_SECTION_KEYS), where);
  for (const [key, section] of Object.entries(sections)) {
    const at = `${where}.${key}`;
    if (!section || typeof section !== "object" || Array.isArray(section)) fail(`${at} must be an object`);
    only(section, ["title", "image", "alt"], at);
    optionalStr(section, "title", at);
    optionalStr(section, "alt", at);
    if (section.image === undefined) continue;
    const rel = str(section, "image", at);
    if (!/^images\/local-vibe\/[a-z0-9-]+\.webp$/.test(rel)) fail(`${at}.image must look like images/local-vibe/section-${key}.webp (relative to assets/)`);
    if (!section.alt) fail(`${at}.alt is required when ${at}.image is set`);
    const src = path.join(ROOT, "assets", rel);
    if (!fs.existsSync(src)) {
      console.warn(`WARNING: ${at}.image assets/${rel} does not exist yet; the section shows its heading only.`);
      continue;
    }
    const bytes = fs.statSync(src).size;
    if (bytes > VIBE_SECTION_BANNER.maxBytes) fail(`${at}.image is ${bytes} bytes. Keep section banners under 250 KB.`);
    const size = webpSize(fs.readFileSync(src));
    if (!size) fail(`${at}.image is not a readable WebP file`);
    if (size.width !== VIBE_SECTION_BANNER.width || size.height !== VIBE_SECTION_BANNER.height) {
      fail(`${at}.image is ${size.width}x${size.height}. Section banners must be 1600x500.`);
    }
  }
}

function vibeSectionBanner(group, prefix) {
  const section = EXTRAS.events && EXTRAS.events.sections && EXTRAS.events.sections[VIBE_SECTION_KEYS[group.key]];
  if (!section || !section.image) return "";
  const src = path.join(ROOT, "assets", section.image);
  if (!fs.existsSync(src)) return "";
  return `<figure class="vibe-section-banner"><img src="${esc((prefix || "") + section.image)}" alt="${esc(section.alt)}" width="${VIBE_SECTION_BANNER.width}" height="${VIBE_SECTION_BANNER.height}" loading="lazy" decoding="async"></figure>`;
}

function vibeSectionTitle(group) {
  const section = EXTRAS.events && EXTRAS.events.sections && EXTRAS.events.sections[VIBE_SECTION_KEYS[group.key]];
  return (section && section.title) || group.heading;
}

function renderVibeGroup(group, list, updated, prefix) {
  if (!list.length) return "";
  const { id } = group;
  return `<section class="events vibe-group" aria-labelledby="h-${id}">
    <h3 id="h-${id}" class="vibe-h">${esc(vibeSectionTitle(group))}</h3>${vibeSectionBanner(group, prefix)}
    <div class="grid3">
      ${list.map((item) => renderEventCard(item, updated)).join("\n      ")}
    </div>
  </section>`;
}

function renderVibePage(prefix) {
  const vibe = EXTRAS.events;
  const groups = vibeCategoryGroups();
  const total = groups.reduce((sum, group) => sum + group.list.length, 0);
  const body = total
    ? groups.map((group) => renderVibeGroup(group, group.list, vibe.updated, prefix)).join("\n  ")
    : `<p class="empty-note">${esc(vibe.empty || "New events are coming soon. Send tips to tips@thestonerpost.com.")}</p>`;
  const hero = renderSectionHero({
    slug: "local", prefix, kicker: "Southern California",
    kickerSub: "Music, theater, culture & events · Adults 21+",
    titleHtml: "Local <em>Vibe</em>",
    subtitle: esc(vibe.intro),
    sharePath: "/local-vibe/", shareTitle: "The Stoner Post Local Vibe",
  });
  const disc = renderSectionDisclosure({
    label: "Weekly refresh · Updated " + formatLong(vibe.updated),
    bodyHtml: '<p><time datetime="' + esc(vibe.updated) + '">Updated ' + esc(formatLong(vibe.updated)) + "</time> · Refreshed every week · " + esc(vibe.checked) + "</p>",
  });
  return `<main id="top" class="wb">${hero}${disc}<div class="wrap wb-sub-body events vibe-page" id="local-vibe"><span id="h-local-vibe" class="sr">Local Vibe</span>
  ${body}
  <aside class="vibe-rules"><p><strong>Adults 21+.</strong> The Stoner Post lists only lawful events and does not sell anything. Listings are independent editorial picks. The Stoner Post isn't affiliated with, sponsored by or endorsed by these venues or organizers. Follow each venue's rules, and don't consume cannabis at an event unless the venue allows it and the law permits it. We list a cannabis event only when it has a current state temporary event license or is at a DCC-licensed retailer that describes itself as a consumption lounge. Have an event for the list? Email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a>.</p></aside>
  </div>${renderSectionCreditFoot()}</main>`;
}

function renderGlassDeal(item) {
  const where = item.where ? `<p class="addr">${esc(item.where)}</p>` : "";
  const details = item.details ? `<p>${inline(item.details)}</p>` : "";
  const expires = item.expires ? `<p class="exp">${esc(item.expires)}</p>` : "";
  return `<article class="card glass-deal">
        <span class="area">${esc(item.area)}</span>
        <h3>${esc(item.shop)}</h3>
        ${where}<p class="deal-what"><b>${esc(item.what)}</b></p>
        ${details}${expires}<p class="checked">${esc(item.checked)} · Listed for readers 21+. The shop's own age rules apply.</p>
        ${extLink(item.link.href, item.link.label, "src")}
      </article>`;
}

function renderGlassDeals(sectionId = "glass-deals") {
  if (!EXTRAS.glass) return "";
  const list = liveGlassDeals();
  const body = list.length
    ? `<div class="grid3">
      ${list.map(renderGlassDeal).join("\n      ")}
    </div>`
    : `<p class="empty-note">${inline(EXTRAS.glass.empty)}</p>`;
  return `<section class="sec glass-deals" id="${esc(sectionId)}" aria-labelledby="h-${esc(sectionId)}">
    <div class="sec-h"><h2 id="h-${esc(sectionId)}">Glass &amp; Head Shop Deals</h2><p>${esc(EXTRAS.glass.intro)}</p></div>
    ${body}
  </section>`;
}

function renderFrontLead(lead, prefix) {
  const href = esc(storyHref(lead, prefix));
  const leadImg = sliderImageOf(lead.image);
  const img = leadImg
    ? `<img src="${esc((prefix || "") + leadImg.image)}" alt="${esc(leadImg.alt)}" width="${leadImg.width}" height="${leadImg.height}" fetchpriority="high" decoding="async">`
    : "";
  const credit = leadImg
    ? `<p class="lead-x-credit">${esc(leadImg.caption || (leadImg.credit ? "" : ILLUSTRATION_CAPTION))}${leadImg.credit ? ` ${renderPhotoCredit(leadImg.credit)}` : ""}</p>`
    : "";
  return `<article class="lead-x${img ? "" : " no-img"}">
      <a class="lead-x-link" href="${href}">
        ${img}
        <span class="lead-x-copy">
          <span class="kicker">${esc(lead.category)}</span>
          <span class="lead-x-h">${inline(lead.headline)}</span>
          ${lead.dek ? `<span class="lead-x-dek">${inline(lead.dek)}</span>` : ""}
          <span class="lead-x-by">By ${esc(storyCardByline(lead))} · ${storyStamp(lead)}</span>
        </span>
      </a>
      ${credit}
    </article>`;
}

function renderFrontCard(story, prefix) {
  const img = story.image ? renderThumb(story.image, prefix).replace('class="river-thumb"', 'class="fc-img"') : "";
  return `<a class="front-card" href="${esc(storyHref(story, prefix))}">${img ? `<span class="fc-ph">${img}</span>` : ""}<span class="cat ${esc(story.categoryClass)}">${esc(story.category)}</span><strong>${inline(story.headline)}</strong><span class="fc-dek">${inline(story.dek)}</span><span class="when">By ${esc(storyCardByline(story))} · ${storyStamp(story)}</span></a>`;
}

function renderRanked(list, prefix) {
  if (!list.length) return "";
  const rows = list.map((story, index) => `<li><a href="${esc(storyHref(story, prefix))}"><span class="rk-n">${index + 1}</span><span class="rk-body"><span class="rk-cat ${esc(story.categoryClass)}">${esc(String(story.category).split("·")[0].trim())}</span><strong>${inline(story.headline)}</strong><span class="when">${storyStamp(story)}</span></span>${story.image ? renderThumb(story.image, prefix).replace('class="river-thumb"', 'class="rk-img"') : ""}</a></li>`).join("\n        ");
  return `<section class="ranked" aria-labelledby="h-ranked">
      <div class="rail-h"><h2 id="h-ranked">The Latest</h2><p>Newest first</p></div>
      <ol>
        ${rows}
      </ol>
    </section>`;
}

function renderFrontRails(ctx) {
  const { prefix, reviews = [], culture = [], grow = [], shownSlugs = new Set() } = ctx;
  const out = [];
  const burn = reviews.slice(0, 2);
  if (burn.length) {
    const cards = burn.map((review) => {
      const href = esc((prefix || "") + String(review.path || reviewPath(review)).replace(/^\//, ""));
      const r = review.rating;
      const score = r && r.overall !== null && r.overall !== undefined && r.overall !== "" ? `<span class="fc-score"><b>${esc(Number(r.overall).toFixed(2))}</b>/5</span>` : "";
      const img = review.image ? renderThumb(review.image, prefix).replace('class="river-thumb"', 'class="fc-img"') : "";
      const who = String(review.byline || "Sean").replace(/,\s*Publisher.*$/, "");
      return `<a class="front-card" href="${href}"><span class="fc-ph">${img}${score}</span><span class="cat life">${esc(review.column || "The Weekly Burn")}</span><strong>${inline(review.title)}</strong><span class="fc-dek">${inline(review.dek)}</span><span class="when">By ${esc(who)} · <time datetime="${esc(review.date)}">${esc(formatLong(review.date))}</time></span></a>`;
    }).join("\n        ");
    out.push(`<section class="rail" aria-labelledby="h-rail-burn">
      <div class="rail-h"><h2 id="h-rail-burn">The Weekly Burn</h2><p>Bought at retail. Not medical advice.</p><a href="${esc(prefix)}reviews/">All reviews</a></div>
      <div class="rail-grid rail-2">
        ${cards}
      </div>
    </section>`);
  }
  const cols = [
    ...cultureSectionColumns(culture).filter((a) => !shownSlugs.has(a.slug)).slice(0, 2).map((a) => ({ a, href: `${prefix || ""}culture/${a.slug}/`, label: CULTURE_LIFESTYLE_NAME, cls: "cult" })),
    ...grow.slice(0, 1).map((a) => ({ a, href: `${prefix || ""}grow/${a.slug}/`, label: "Grow", cls: "sci" })),
  ].filter((x) => !String(x.a.slug).startsWith("_") && !shownSlugs.has(x.a.slug));
  if (cols.length) {
    const cards = cols.map(({ a, href, label, cls }) => {
      const img = a.image ? renderThumb(a.image, prefix).replace('class="river-thumb"', 'class="fc-img"') : "";
      return `<a class="front-card" href="${esc(href)}">${img ? `<span class="fc-ph">${img}</span>` : ""}<span class="cat ${cls}">${esc(label)}</span><strong>${inline(a.title)}</strong><span class="fc-dek">${inline(a.dek)}</span><span class="when">By ${esc(a.byline)}</span></a>`;
    }).join("\n        ");
    out.push(`<section class="rail" aria-labelledby="h-rail-culture">
      <div class="rail-h"><h2 id="h-rail-culture">Culture &amp; Grow</h2><p>Columns, features and the home grow</p><a href="${esc(prefix)}culture/">More culture</a></div>
      <div class="rail-grid rail-3">
        ${cards}
      </div>
    </section>`);
  }
  return out.join("\n    ");
}

function renderPotwBand(potw, prefix) {
  if (!potw || !potw.image) return "";
  const credit = potw.photographer ? `<span class="potw-credit">Photo: ${esc(potw.photographer)}, ${potw.sourceUrl ? `<a href="${esc(potw.sourceUrl)}" rel="noopener" target="_blank">${esc(potw.sourceName || "source")}</a>` : esc(potw.sourceName || "")}${potw.license ? ` · ${potw.licenseUrl ? `<a href="${esc(potw.licenseUrl)}" rel="noopener" target="_blank">${esc(potw.license)}</a>` : esc(potw.license)}` : ""}</span>` : "";
  return `<section class="potw-band" aria-labelledby="h-potw-band">
    <img src="${esc((prefix || "") + potw.image)}" alt="${esc(potw.alt || "")}" width="${potw.width || 1400}" height="${potw.height || 934}" loading="lazy" decoding="async">
    <div class="potw-copy">
      <span class="kicker">Picture of the Week</span>
      <h2 id="h-potw-band"><a href="${esc(prefix)}photos/">${esc(potw.title)}</a></h2>
      <p>${esc(potw.caption || "")}</p>
      ${credit}
    </div>
  </section>`;
}

function renderRollingFront(stories, edition, ctx) {
  const { prefix } = ctx;
  const lead = pickLead(stories);
  // Dec. 10, 2026 (Sean picked the hero slider): stories shown in the slider, the lead included, don't repeat in the
  // story card row below it. The row keeps 4 cards by pulling up the next stories.
  const sliderPaths = new Set(heroSliderOn() ? heroSliderStories(stories, lead).map((story) => story.path) : []);
  const rest = stories.filter((story) => story.path !== lead.path && !sliderPaths.has(story.path));
  const secondary = rest.slice(0, 4);
  const ranked = rest.slice(4, 14);
  const shown = 1 + secondary.length + ranked.length;
  const room = Math.max(0, 30 - shown);
  const river = rest.slice(14, 14 + room);
  const more = rest.length > 14 + river.length;
  const heds = secondary.map((story) => renderFrontCard(story, prefix)).join("\n      ");
  const riverHtml = river.map((story) => renderRiverItem(story, prefix)).join("\n      ");
  const moreLink = `<p class="more-news"><a href="${esc(prefix)}news/">${more ? "More news" : "All news"}</a></p>`;
  const brief = renderDailyBrief(prefix);
  const clock = lead.clock ? `<div class="front-clock">${renderClock(lead.clock)}</div>` : "";
  return `${partial("notice.html")}
  <div class="front-hero${brief ? "" : " no-brief"}">
  <section class="front-lead" aria-label="Lead story">
    ${heroSliderOn() ? renderHeroSlider(stories, lead, prefix, ctx.reviews || []) : `${renderFrontLead(lead, prefix)}
    ${shareLink(prefix || "./", lead.path, lead.headline)}`}
  </section>
  ${renderGiveawayBanner(prefix)}
  ${brief}
  </div>
  ${clock}
  ${renderTopicStrip(prefix)}
  <section class="hed-grid" aria-label="Secondary stories">
      ${heds}
  </section>
  ${renderHouseAd("feed", prefix)}
  <div class="front-cols">
    <div class="front-main">
    ${renderFrontRails(Object.assign({}, ctx, { shownSlugs: new Set([lead, ...secondary, ...ranked].map((story) => story.slug)) }))}
    ${riverHtml ? `<section class="rail" aria-labelledby="h-rail-more"><div class="rail-h"><h2 id="h-rail-more">More News</h2><p>Earlier this week</p><a href="${esc(prefix)}news/">All news</a></div>
    <div class="river" aria-label="Latest">
      ${riverHtml}
    </div></section>` : ""}
    ${moreLink}
    </div>
    <aside class="front-side" aria-label="Latest stories">
    ${renderRanked(ranked, prefix)}
    </aside>
  </div>
  ${renderHouseAd("banner", prefix)}
  ${renderPotwBand(ctx.potw, prefix)}
  ${renderSignup(prefix, "home")}
  ${renderEvents(prefix, { limit: 6 })}
  ${renderGlassDeals()}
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
    ? renderStory(withHref(lead, prefix), true, { name: storyCardByline(lead), date: lead.date || edition.date, dateDisplay: formatLong(lead.date || edition.date) })
    : "";
  const cards = rest.map((story) => renderStory(withHref(story, prefix), false, { name: storyCardByline(story), date: story.date || edition.date, dateDisplay: formatLong(story.date || edition.date) })).join("\n");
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
  const id = size === "home" ? ` id="newsletter"` : size === "footer" ? ` id="subscribe"` : "";
  return `<aside class="signup signup-${size}"${id} aria-label="Newsletter signup">
    <h2>${title}</h2>
    <p>${size === "home" ? `${esc(SLOGAN)}. The day's stories, when there's something worth opening.` : `${esc(SLOGAN)}. One email. No account.`}</p>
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
    return `<a href="${esc(href)}"${external}${extra}>${inline(item.text)}</a>`;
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

// Invisible share/SEO meta: article:published_time and article:modified_time for article pages,
// read from the page's own NewsArticle JSON-LD so the two never disagree.
function articleTimeMeta(ogType, jsonLd) {
  if (ogType !== "article" || !jsonLd) return "";
  const pub = /"datePublished":"([^"]+)"/.exec(jsonLd);
  const mod = /"dateModified":"([^"]+)"/.exec(jsonLd);
  let out = "";
  if (pub) out += `\n<meta property="article:published_time" content="${esc(pub[1])}">`;
  if (mod) out += `\n<meta property="article:modified_time" content="${esc(mod[1])}">`;
  return out;
}

function renderDocument({ title, description, canonicalPath, prefix, topLeft, main, showArchive, archivePage, fine, jsonLd, ogType, ogImage, redirectTo, canonicalOverride }) {
  // Browser and social titles are plain text; article headlines themselves keep their italics.
  title = (typeof title === "string" ? title.replace(/\*([^*]+)\*/g, "$1") : title);
  const homeHref = prefix || "./";
  const logoDark = esc((prefix || "") + "images/wordmark-compact-on-dark.svg");
  const logoLight = esc((prefix || "") + "images/wordmark-compact-on-light.svg");
  const logo = `<span class="wordmark-wrap"><img class="sp-logo sp-logo-dark" src="${logoDark}" width="232" height="58" alt="The Stoner Post"><img class="sp-logo sp-logo-light" src="${logoLight}" width="232" height="58" alt="The Stoner Post"></span>`;
  // Invisible SEO (Dec 9, 2026): index, section and info pages had no <h1>. Add a screen-reader-only one
  // (same text as the page title) after <main ...>. Pages that already carry an <h1> are untouched.
  if (!redirectTo && !/<h1[\s>]/.test(main)) {
    const h1Text = title === HOME_TITLE ? "The Stoner Post™: Top Shelf News for adults 21+" : String(title).replace(/\s+·\s+The Stoner Post$/, "");
    main = main.replace(/<main\b[^>]*>/, (open) => `${open}<h1 class="sr-only">${esc(h1Text)}</h1>`);
  }
  // Floating "Laws in your state" dock: every page except /state-laws/ itself and redirect stubs.
  const dockOn = Boolean(PENDING) && !redirectTo && canonicalPath !== "/state-laws/" && canonicalPath !== "/advertise/";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="robots" content="max-image-preview:large">
<meta name="theme-color" content="#fbf9f3">
${partial("theme-head.html")}
${partial("notice-dismiss.js.html")}
${loadPartnerAds().partners.length ? partial("partner-ads-close.js.html") : ""}${loadPartnerAds().partners.length > 1 ? partial("partner-ads-rotate.js.html") : ""}
<title>${esc(title)}</title>
<meta name="description" content="${esc(clip(description, 160))}">
<link rel="canonical" href="${esc(ORIGIN + (canonicalOverride || canonicalPath))}">${redirectTo ? `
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
<meta property="og:site_name" content="${esc(BRAND_TM)}">
<meta property="og:locale" content="en_US">${articleTimeMeta(ogType, jsonLd)}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@TheStonerPost">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(clip(description, 200))}">
<meta name="twitter:image" content="${esc((ogImage || defaultOgImage()).url)}">
<meta name="twitter:image:alt" content="${esc((ogImage || defaultOgImage()).alt)}">
<link rel="alternate" type="application/rss+xml" title="The Stoner Post" href="${esc(ORIGIN + "/feed.xml")}">
${jsonLd || ""}
<link rel="preload" href="${esc(prefix)}fonts/BarlowCondensed-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${esc(prefix)}fonts/Inter-Variable.woff2" as="font" type="font/woff2" crossorigin>
${/class="wrap s1"/.test(main) ? `<link rel="preload" href="${esc(prefix)}fonts/PlayfairDisplay-normal-900.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${esc(prefix)}fonts/Newsreader-normal-400.woff2" as="font" type="font/woff2" crossorigin>` : ""}
<link rel="stylesheet" href="${esc(prefix)}css/style.css">
<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":["/*.xml","/*.pdf","/*.txt","/*.json","/search/*"]}}]},"eagerness":"moderate"}]}</script>
${partial("x-pixel.html")}
</head>
<body>
<a class="skip-link" href="#top">Skip to content</a>
<noscript><p class="notice" role="note"><strong>The Stoner Post is for adults 21 and older.</strong> By reading on you confirm you are 21 or older. Turn on JavaScript to see the age check.</p></noscript>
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

<header class="mast"><div class="wrap mast-top">
  <div class="mast-date"><time datetime="${esc(todayIso())}">${esc(formatDateline(todayIso()))}</time><div class="tag">${SITE.taglineHtml}</div></div>
  <a class="mast-logo" href="${esc(homeHref)}" aria-label="The Stoner Post home">${logo}</a>
  <div class="mast-actions">
    <a class="mast-search" href="${esc((prefix || "") + "search/")}" aria-label="Search The Stoner Post" title="Search (press /)"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12.6 12.6 17.5 17.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></a>
    <a class="btn mast-news" href="${esc((prefix || "") + "#newsletter")}">Get the newsletter</a>
    <div class="theme-toggle" role="group" aria-label="Color theme">
      <button type="button" data-theme-choice="light" aria-pressed="true">Light</button>
      <button type="button" data-theme-choice="dark" aria-pressed="false">Dark</button>
    </div>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-menu"><span class="menu-bars" aria-hidden="true"></span><span class="menu-label">Menu</span></button>
  </div>
</div>
<div class="navbar"><div class="wrap">
  ${renderNav(prefix, { showArchive, archivePage, currentPath: canonicalPath })}
</div></div></header>
${redirectTo ? "" : renderPartnerTop(prefix)}
${main}
${renderHouseAd("footer", prefix)}
<footer>
  <div class="wrap">
    ${partial("footer-cols.html").replace("{{LOGO_DARK}}", logoDark).replace("{{ABOUT}}", SITE.aboutHtml).replaceAll("{{ABOUT_LINK}}", esc((prefix || "") + "about/")).replaceAll("{{PRIVACY_LINK}}", esc((prefix || "") + "privacy/")).replaceAll("{{CONTACT_LINK}}", esc((prefix || "") + "contact/")).replaceAll("{{MEDIA_KIT_LINK}}", esc((prefix || "") + "media-kit/")).replaceAll("{{ADVERTISE_LINK}}", esc((prefix || "") + "advertise/")).replaceAll("{{GIVEAWAY_LINK}}", esc((prefix || "") + "giveaway/")).replaceAll("{{POLICY_LINK}}", esc((prefix || "") + "editorial-policy/")).replaceAll("{{CULTURE_LINK}}", esc((prefix || "") + "culture/")).replaceAll("{{REVIEWS_LINK}}", esc((prefix || "") + "reviews/")).replaceAll("{{GLASS_LINK}}", esc((prefix || "") + "glass/")).replaceAll("{{GEAR_LINK}}", esc((prefix || "") + "gear/")).replaceAll("{{REVIEWS_SUBMIT_LINK}}", esc((prefix || "") + "reviews/#submit"))}
    ${renderSignup(prefix, "footer")}
    <p class="fine">${esc(fine)}</p>
  </div>
</footer>
${dockOn ? PENDING_LAWS.renderDock(PENDING, prefix) : ""}
${partial("gate.js.html")}
${partial("countdown.js.html")}
${giveawayPromoLive() ? partial("giveaway-promo.js.html") : ""}
${partial("submit.js.html")}
${partial("print-recipe.js.html")}
${partial("nav.js.html")}
${SITE.pinned && (SITE.pinned.header || SITE.pinned.brief || SITE.pinned.slider) ? partial("pinned.js.html") : ""}
${partial("theme.js.html")}
${partial("house-ads.js.html")}
${loadPartnerAds().partners.length ? partial("partner-ads.js.html") : ""}
${partial("share.js.html")}
${partial("reader-tools.js.html")}
${dockOn ? partial("pending-dock.js.html") : ""}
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
    ? HOME_TITLE
    : `The Stoner Post · Issue No. ${number} · ${edition.dateShort}`;
  const description = isHome
    ? SITE.meta
    : clip(`${edition.topStories.lead.headline}. ${edition.topStories.lead.body.split("\n")[0]}`);
  const jsonLd = isHome
    ? jsonLdScript({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "NewsMediaOrganization",
          "@id": `${ORIGIN}/#publisher`,
          name: "The Stoner Post",
          url: `${ORIGIN}/`,
          parentOrganization: { "@type": "Organization", name: "BurnsChronik Studios" },
          sameAs: ["https://x.com/TheStonerPost", "https://www.instagram.com/thestonerpostmag/"],
          publishingPrinciples: `${ORIGIN}/editorial-policy/`,
          email: TIPS_EMAIL,
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "press",
            email: BUSINESS_EMAIL,
            telephone: BUSINESS_PHONE_TEL,
          },
          logo: { "@type": "ImageObject", url: `${ORIGIN}/${DEFAULT_OG}` },
        },
        {
          "@type": "WebSite",
          "@id": `${ORIGIN}/#website`,
          name: "The Stoner Post",
          alternateName: "Stoner Post",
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
  const main = `${isHome ? "" : renderStoryTicker(catalog, prefix)}
<main id="top" class="wrap">
  ${body}
</main>`;
  const fine = `Issue No. ${number} · ${edition.dateDisplay}. ${VISIT_NOTE} Fonts: Barlow Condensed, Inter, Playfair Display and Newsreader (SIL OFL), bundled locally. The name is set in Barlow Condensed. ${TRADEMARK_LINE}`;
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

function renderArchivePage(editions, { prefix, potwIgnored, catalog = [], culture = [] }) {
  void potwIgnored;
  const latest = editions[0];
  // Same picture-card river as the section index pages (Dec. 9, 2026). The thumbnail is the edition's lead story image.
  const leadImage = (edition) => {
    const id = edition.topStories.lead.id;
    const story = catalog.find((item) => item.slug === id && item.date === edition.date) || catalog.find((item) => item.slug === id);
    if (story && story.image) return story.image;
    const column = culture.find((item) => item.slug === id);
    return column && column.image ? column.image : null;
  };
  const feedItems = editions.map((edition) => ({
    date: edition.date,
    href: esc(prefix + "editions/" + edition.date + "/"),
    image: leadImage(edition),
    category: esc("Issue No. " + pad(edition.issue)),
    titleHtml: inline(edition.topStories.lead.headline),
    dekHtml: edition.topStories.lead.dek ? inline(edition.topStories.lead.dek) : "",
    metaHtml: '<time datetime="' + esc(edition.date) + '">' + esc(edition.weekday) + ", " + esc(edition.dateDisplay) + "</time>",
  }));
  const hero = renderSectionHero({
    slug: "archive", prefix, kicker: "Back Issues",
    kickerSub: editions.length + " daily editions · Adults 21+",
    titleHtml: "Edition <em>Archive</em>",
    subtitle: "Every daily edition of The Stoner Post, newest issue first.",
    sharePath: "/archive/", shareTitle: "The Stoner Post Edition Archive",
  });
  const feed = renderSectionFeed({
    items: feedItems, prefix, latestLabel: "Latest edition", archiveLabel: "All back issues",
    unitSingular: "issue", unitPlural: "issues", ctaLabel: "Open edition", emptyText: "No editions archived yet.",
  });
  const main = renderTicker(latest.ticker, prefix) + '<main id="top" class="wb">' + hero + feed + renderSectionCreditFoot() + "</main>";
  return renderDocument({
    title: "The Stoner Post · Archive",
    description: SITE.archive,
    canonicalPath: "/archive/",
    prefix,
    topLeft: `<span><strong>Archive</strong> · ${editions.length} editions</span>`,
    main,
    showArchive: true,
    archivePage: true,
    fine: `${VISIT_NOTE} Fonts: Barlow Condensed, Inter, Playfair Display and Newsreader (SIL OFL), bundled locally. The name is set in Barlow Condensed. ${TRADEMARK_LINE}`,
  });
}

function copyFonts(dest) {
  const src = path.join(ROOT, "assets", "fonts");
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    if (name.endsWith(".ttf")) continue;
    fs.copyFileSync(path.join(src, name), path.join(dest, name));
  }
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

function pageShell(title, description, canonicalPath, prefix, body, showArchive, jsonLd, ogType, ogImage, redirectTo, canonicalOverride) {
  return renderDocument({
    title,
    description,
    canonicalPath,
    prefix,
    topLeft: `<span><strong>${esc((typeof title === "string" ? title.replace(/\*([^*]+)\*/g, "$1") : title))}</strong></span>`,
    main: `${body}`,
    showArchive,
    archivePage: false,
    fine: `${VISIT_NOTE} Fonts: Barlow Condensed, Inter, Playfair Display and Newsreader (SIL OFL), bundled locally. The name is set in Barlow Condensed. ${TRADEMARK_LINE}`,
    jsonLd,
    ogType,
    ogImage,
    redirectTo,
    canonicalOverride,
  });
}

function renderColumnRiverItem(article, prefix) {
  const href = `${prefix || ""}${String(article.path).replace(/^\//, "")}`;
  const isGrow = columnSection(article) === "grow";
  const chip = isGrow
    ? '<span class="cat">Grow</span>'
    : `<span class="cat ${esc(article.categoryClass || "cult")}">${esc(article.category || CULTURE_LIFESTYLE_NAME)}</span>`;
  const text = `${chip}<strong>${inline(article.title)}</strong><span class="river-dek">${inline(article.dek)}</span><span class="when">By ${esc(article.byline)} · <time datetime="${esc(article.date)}">${esc(formatLong(article.date))}</time></span>`;
  const thumb = article.image ? renderThumb(article.image, prefix) : renderThumbPlaceholder(prefix);
  return `<a class="river-item has-thumb" href="${esc(href)}">${thumb}<span class="river-text">${text}</span></a>`;
}

function renderCultureLifestylePage(stories, culture, prefix) {
  const items = [
    ...cultureSectionColumns(culture).map((article) => columnFeedItem(article, prefix)),
    ...cultureLifestyleStories(stories).map((story) => storyFeedItem(story, prefix)),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const hero = renderSectionHero({
    slug: "culture", prefix, kicker: "Lifestyle & Culture",
    kickerSub: "Columns, gear, apparel & SoCal scenes · Adults 21+",
    titleHtml: "Lifestyle &amp; <em>Culture</em>", titleSmall: true,
    subtitle: "Culture columns, apparel, streetwear, gear, munchies, games, and events — newest first.",
    sharePath: "/culture/", shareTitle: "The Stoner Post Lifestyle & Culture",
  });
  const feed = renderSectionFeed({
    items, prefix, latestLabel: "Latest feature", archiveLabel: "All Lifestyle & Culture",
    emptyText: "Nothing filed in Lifestyle & Culture yet. Columns, apparel, streetwear, gear, munchies, energy drinks, games, and events will land here.",
  });
  return '<main id="top" class="wb">' + hero + feed + renderSectionCreditFoot() + "</main>";
}

function presentFacts(product, category) {
  if (!product) return [];
  const labels = {
    name: category === "strain" ? "Strain" : "Name",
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

function renderFacts(product, category) {
  const rows = presentFacts(product, category);
  if (!rows.length) return "";
  return `<dl class="kit-facts review-facts">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;
}


// Prominent Weekly Burn score badge and breakdown card (Sean, Dec. 25, 2026: the overall score is always needed and must be the true average).
function reviewScoreBreakdown(rating) {
  return rating && Array.isArray(rating.breakdown) && rating.breakdown.length ? rating.breakdown : null;
}

function scoreNumber(n) {
  const rounded = Math.round(Number(n) * 100) / 100;
  if (Number.isInteger(rounded)) return rounded.toFixed(2);
  const text = String(rounded);
  return text.includes(".") && text.split(".")[1].length === 1 ? rounded.toFixed(2) : text;
}

function categoryScoreText(n) {
  return Number.isInteger(n) ? String(n) : String(n);
}

function renderReviewScoreCard(rating, opts = {}) {
  const rowsIn = reviewScoreBreakdown(rating);
  if (!rowsIn) return "";
  const avg = rowsIn.reduce((sum, row) => sum + row.score, 0) / rowsIn.length;
  const two = (n) => Number(n).toFixed(2);
  const countWord = rowsIn.length === 6 ? "six" : rowsIn.length === 5 ? "five" : String(rowsIn.length);
  if (opts.badge) {
    return `<aside class="wb-score-badge" aria-label="Overall score ${two(avg)} out of 5"><span class="wb-score-kicker">The Weekly Burn</span><span class="wb-score-label">Overall Score</span><span class="wb-score-num">${two(avg)}<small>/ 5</small></span><span class="wb-score-note">True average of my ${countWord} category scores</span><a class="wb-score-link" href="#score-card">See the breakdown</a></aside>`;
  }
  const rows = rowsIn.map((row) => `<div class="wb-score-row"><dt>${esc(row.label)}</dt><dd><span class="wb-bar" aria-hidden="true"><i style="width:${(row.score / 5) * 100}%"></i></span><b>${esc(categoryScoreText(row.score))}</b></dd></div>`).join("");
  return `<aside class="rating-card wb-score-card" id="score-card"><p class="wb-score-kicker">The Weekly Burn score card</p><h3>Overall Score</h3><div class="overall wb-score-big">${two(avg)}<span>/ 5</span></div><p class="wb-score-note">Overall (average of the ${countWord}): ${two(avg)}/5</p><dl class="wb-score-rows">${rows}<div class="wb-score-row wb-score-total"><dt>Overall</dt><dd><b>${two(avg)}</b></dd></div></dl></aside>`;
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
  const rows = [["Look", "look"], ["Smell", "nose"], ["Flavor", "flavor"], ["Feel/hydration", "hydration"], ["Burn", "burn"], ["Feel", "feel"], ["High", "high"], ["Overall", "overall"]]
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

// The Weekly Burn /reviews/ landing redesign (Art Director spec, approved by Sean Dec. 25, 2026).
function wbOverall(review) {
  const v = review.rating ? review.rating.overall : undefined;
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function wbScoreText(n) {
  return n.toFixed(2);
}

function wbThumb(review, prefix, eager) {
  let html = review.image ? renderThumb(review.image, prefix) : renderThumbPlaceholder(prefix);
  if (eager) html = html.replace(' loading="lazy"', ' loading="eager"');
  return html;
}

function wbMeter(n) {
  const segs = [0, 1, 2, 3, 4].map((i) => {
    const v = Math.max(0, Math.min(1, n - i));
    return `<i><u style="width:${Math.round(v * 100)}%"></u></i>`;
  }).join("");
  return `<div class="wb-meter" aria-hidden="true">${segs}<em>${wbScoreText(n)} / 5</em></div>`;
}

// Unified flagship section subpage system (matching The Weekly Burn /reviews/ redesign, Dec. 26, 2026).
const SECTION_SUBPAGE_ASSETS = [
  { slug: "news", dir: "news" },
  { slug: "world", dir: "around-the-world" },
  { slug: "state-laws", dir: "state-laws" },
  { slug: "local", dir: "local-vibe" },
  { slug: "culture", dir: "culture" },
  { slug: "pop-culture", dir: "pop-culture" },
  { slug: "grow", dir: "grow" },
  { slug: "strains", dir: "strains" },
  { slug: "recipes", dir: "recipes" },
  { slug: "photos", dir: "photos" },
  { slug: "deals", dir: "deals" },
  { slug: "munchies", dir: "munchies" },
  { slug: "gear", dir: "gear" },
  { slug: "about", dir: "about" },
  { slug: "archive", dir: "archive" },
];

function renderSectionHero({ slug, prefix, kicker, kickerSub, titleHtml, titleSmall = false, subtitle, sharePath, shareTitle }) {
  const p = prefix || "";
  return '<section class="wb-hero" aria-labelledby="sec-title">'
    + '<img class="wb-bg" src="' + esc(p + "images/sections/" + slug + "-hero-banner.webp") + '" alt="" width="1600" height="600" fetchpriority="high" decoding="async">'
    + '<div class="wrap wb-hero-in">'
    + '<div class="wb-lockup wb-lockup-noseal">'
    + '<p class="wb-kicker">' + esc(kicker) + '<span>' + esc(kickerSub) + '</span></p></div>'
    + '<h1 id="sec-title" class="wb-title' + (titleSmall ? " wb-title-sm" : "") + '">' + titleHtml + '</h1>'
    + '<div class="wb-rule" aria-hidden="true"><i></i><b></b></div>'
    + '<p class="wb-byline">' + subtitle + '</p>'
    + (sharePath ? shareLink(prefix, sharePath, shareTitle) : "")
    + '</div><p class="wb-credit wb-credit-hero">Original AI-generated editorial illustration by The Stoner Post</p></section>';
}

function renderSectionDisclosure({ label, bodyHtml, pill = "21+" }) {
  return '<div class="wrap wb-standards-wrap"><details class="wb-standards">'
    + '<summary><span class="pill21">' + esc(pill) + '</span><span class="wb-standards-label">' + esc(label) + '</span><span class="wb-more">Read</span></summary>'
    + '<div class="wb-standards-body">' + bodyHtml + '</div></details></div>';
}

function renderSectionCreditFoot() {
  return '<div class="wrap"><p class="wb-credit wb-credit-foot">Original AI-generated editorial illustration by The Stoner Post</p></div>';
}

function secThumb(image, prefix, eager) {
  let html = image ? renderThumb(image, prefix) : renderThumbPlaceholder(prefix);
  if (eager) html = html.replace(' loading="lazy"', ' loading="eager"');
  return html;
}

function storyFeedItem(story, prefix) {
  return {
    date: story.updated || story.date,
    href: esc(storyHref(story, prefix)),
    image: story.image || null,
    category: esc(story.category),
    titleHtml: inline(story.headline),
    dekHtml: inline(story.dek),
    metaHtml: "By " + esc(storyCardByline(story)) + " · " + storyStamp(story),
  };
}

function columnFeedItem(article, prefix) {
  const isGrow = columnSection(article) === "grow";
  const cat = isGrow ? "Grow" : (article.category || CULTURE_LIFESTYLE_NAME);
  return {
    date: article.date,
    href: esc((prefix || "") + String(article.path).replace(/^\//, "")),
    image: article.image || null,
    category: esc(cat),
    titleHtml: esc(article.title),
    dekHtml: esc(article.dek),
    metaHtml: "By " + esc(article.byline) + ' · <time datetime="' + esc(article.date) + '">' + esc(formatLong(article.date)) + "</time>",
  };
}

function renderSectionFeed({ items, prefix, latestLabel = "Latest story", archiveLabel = "All stories", unitSingular = "story", unitPlural = "stories", ctaLabel = "Read the story", emptyText = "Nothing filed yet." }) {
  if (!items.length) {
    return '<div class="wrap wb-sub-body"><p class="empty-col">' + esc(emptyText) + "</p></div>";
  }
  const [latest, ...rest] = items;
  const feature = '<div class="wrap wb-latest"><div class="wb-sec-label"><h2>' + esc(latestLabel) + "</h2><i></i></div>"
    + '<article class="wb-feature no-score"><div class="wb-feature-media"><a href="' + latest.href + '" tabindex="-1" aria-hidden="true">' + secThumb(latest.image, prefix, true) + "</a></div>"
    + '<div class="wb-feature-body"><p class="wb-meta"><span class="wb-pill">' + latest.category + '</span><span class="wb-meta-when">' + latest.metaHtml + "</span></p>"
    + '<h3><a class="wb-feature-link" href="' + latest.href + '">' + latest.titleHtml + "</a></h3>"
    + (latest.dekHtml ? '<p class="wb-dek">' + latest.dekHtml + "</p>" : "")
    + '<a class="wb-cta" href="' + latest.href + '">' + esc(ctaLabel) + ' <span aria-hidden="true">&rarr;</span></a></div></article></div>';
  const archive = rest.length
    ? '<div class="wrap wb-archive"><div class="wb-sec-label"><h2>' + esc(archiveLabel) + "</h2><i></i><em>" + rest.length + " " + (rest.length === 1 ? esc(unitSingular) : esc(unitPlural)) + '</em></div><div class="wb-grid">'
      + rest.map((item) => '<a class="wb-card" href="' + item.href + '"><span class="wb-card-thumb">' + secThumb(item.image, prefix, false) + '</span><span class="wb-card-text"><span class="wb-card-top"><span class="wb-pill">' + item.category + "</span></span><strong>" + item.titleHtml + "</strong>" + (item.dekHtml ? '<span class="wb-card-dek"><span class="river-dek">' + item.dekHtml + "</span></span>" : "") + '<span class="wb-card-who">' + item.metaHtml + "</span></span></a>").join("\n")
      + "</div></div>"
    : "";
  return feature + archive;
}

// Glass hub (preview): published reviews and articles about glass, devices and smoking accessories.
// Uses existing titles, product types and tags; flower reviews that only mention a bong stay out.
const GLASS_TERMS = /\b(?:bongs?|pipes?|dab\s*rigs?|e-?rigs?|rigs?|grinders?|vapori[sz]ers?|percolators?|bubblers?|ash\s*catchers?|downstems?|bangers?|carb\s*caps?|glassware|glass\s+cleaners?|smoking\s+accessories|smoke\s+accessories|vape\s+(?:accessories|batter(?:y|ies))|rolling\s+papers?)\b/i;
const GLASS_POLICY_NEWS = new Set(["fed", "state", "court", "courts", "legalization"]);
const GLASS_TITLE = "Glass, Bongs and Vapes: Reviews · The Stoner Post";
const GLASS_DESCRIPTION = "Hands-on reviews of bongs, pipes, dab rigs, vaporizers and accessories, plus related gear guides from The Stoner Post. Adults 21+.";
const GEAR_TRAIL = [{ name: "Home", path: "/" }, { name: "Gear Guide", path: "/gear/" }];
const GLASS_TRAIL = [{ name: "Front", path: "/" }, { name: "Gear Guide", path: "/gear/" }, { name: "Glass & gear", path: "/glass/" }];
const GEAR_TITLE = "Gear Guide: Vapes, Glass and Accessories · The Stoner Post";
const GEAR_DESCRIPTION = "Our hands-on reviews of vaporizers, bongs, glass, grinders and accessories, plus practical gear guides from The Stoner Post. Adults 21+.";

function isGlassReview(review) {
  const product = (review && review.product) || {};
  return GLASS_TERMS.test(String(product.type || product.name || ""));
}

function glassArticleSection(article, isStory = false) {
  if (!article || (isStory && ownPieceFor(article))) return null;
  const p = article.path || (isStory ? storyPath(article) : "");
  if (p === "/culture/top-gifts-for-stoners/") return "articles";
  if (GLASS_POLICY_NEWS.has(article.categoryClass)) return null;
  const title = plain(article.title || article.headline || "");
  const tags = Array.isArray(article.tags) ? article.tags : [];
  if (!GLASS_TERMS.test(title) && !tags.some((tag) => GLASS_TERMS.test(String(tag)))) return null;
  return /\b(?:how\s+to|how\s+does|how\s+.+\s+works?|explained|vs\.?|versus|cleaning|clean|parts\s+of|types\s+of)\b/i.test(title) ? "howtos" : "articles";
}

function glassHubItems({ reviews = [], culture = [], grow = [], stories = [] }) {
  const groups = { reviews: [], howtos: [], articles: [] };
  const seen = new Set();
  const add = (group, item, isStory = false) => {
    const p = item.path || (isStory ? storyPath(item) : "");
    if (!p || seen.has(p)) return;
    seen.add(p);
    groups[group].push({ ...item, path: p, title: plain(item.title || item.headline), dek: plain(item.dek || "") });
  };
  for (const review of reviews) if (isGlassReview(review)) add("reviews", review);
  for (const article of [...culture, ...grow]) {
    const group = glassArticleSection(article);
    if (group) add(group, article);
  }
  for (const story of stories) {
    const group = glassArticleSection(story, true);
    if (group) add(group, story, true);
  }
  for (const list of Object.values(groups)) list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return groups;
}

function glassHubLink(prefix, label = "More glass reviews") {
  return '<p class="glass-hub-link"><a href="' + esc((prefix || "") + "glass/") + '">' + esc(label) + ' →</a></p>';
}

function renderGlassHub(groups, prefix) {
  const sections = [
    ["reviews", "Reviews"],
    ["howtos", "How-tos"],
    ["articles", "More about gear"],
  ];
  const body = sections.map(([key, label]) => {
    const items = groups[key];
    if (!items.length) return "";
    const cards = items.map((item, index) => {
      const href = esc((prefix || "") + item.path.replace(/^\//, ""));
      let thumb = item.image ? renderThumb(item.image, prefix) : renderThumbPlaceholder(prefix);
      if (key === "reviews" && index === 0) thumb = thumb.replace(' loading="lazy"', ' loading="eager"');
      const who = key === "reviews" ? (item.reader_review ? "Reader review" : "Sean") : plain(item.byline || "The Stoner Post");
      const kind = key === "reviews" ? ((item.product && item.product.name) || "The Weekly Burn") : (item.category || "Lifestyle & Culture");
      return '<a class="wb-card glass-card" href="' + href + '"><span class="wb-card-thumb">' + thumb + '</span><span class="wb-card-text"><span class="wb-card-top"><span class="wb-pill">' + esc(kind) + '</span></span><strong>' + esc(item.title) + '</strong><span class="glass-dek">' + esc(item.dek) + '</span><span class="wb-card-who">' + esc(who) + ' · <time datetime="' + esc(item.date) + '">' + esc(formatLong(item.date)) + '</time></span></span></a>';
    }).join("\n");
    return '<section class="glass-section" aria-labelledby="glass-' + key + '"><div class="wb-sec-label"><h2 id="glass-' + key + '">' + label + '</h2><i></i></div><div class="wb-grid">' + cards + '</div></section>';
  }).join("\n");
  return '<main id="top" class="wrap wb glass-hub">' + renderBreadcrumbs(GLASS_TRAIL, prefix)
    + '<header class="glass-intro"><p class="glass-kicker">The Stoner Post™ · Adults 21+</p><h1>Glass <em>&amp;</em> gear</h1>'
    + '<p class="dek">We try each piece of gear before we review it. Some of it we buy, some of it brands send us, and every review says which.</p></header>'
    + body
    + '<p class="glass-all"><a href="' + esc((prefix || "") + "reviews/") + '">See all Weekly Burn reviews →</a></p></main>';
}

function glassHubLd(groups) {
  const url = ORIGIN + "/glass/";
  const items = [...groups.reviews, ...groups.howtos, ...groups.articles];
  return jsonLdScript({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: GLASS_TITLE,
    description: GLASS_DESCRIPTION,
    url,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: ORIGIN + item.path,
        name: item.title,
      })),
    },
  }) + breadcrumbLd(GLASS_TRAIL, "/glass/");
}

// Gear Guide covers everything in the Glass & gear sub-hub, plus other pieces tagged as gear.
function isGearTagged(item) {
  return Array.isArray(item && item.tags) && item.tags.some((tag) => /^(gear|accessories|gear guide|grow gear)$/i.test(String(tag)));
}

function gearHubItems({ reviews = [], culture = [], grow = [], stories = [] }) {
  const groups = glassHubItems({ reviews, culture, grow, stories });
  const seen = new Set(Object.values(groups).flat().map((item) => item.path));
  const add = (group, item, isStory = false) => {
    const p = item.path || (isStory ? storyPath(item) : "");
    if (!p || seen.has(p) || !isGearTagged(item)) return;
    if (isStory && (ownPieceFor(item) || GLASS_POLICY_NEWS.has(item.categoryClass))) return;
    seen.add(p);
    groups[group].push({ ...item, path: p, title: plain(item.title || item.headline), dek: plain(item.dek || "") });
  };
  for (const review of reviews) add("reviews", review);
  for (const article of [...culture, ...grow]) add("articles", article);
  for (const story of stories) add("articles", story, true);
  for (const list of Object.values(groups)) list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return groups;
}

function renderGearHub(groups, prefix) {
  const p = prefix || "";
  const hrefOf = (item) => esc(p + (item.path.startsWith("/") ? item.path.slice(1) : item.path));
  const all = [...groups.reviews, ...groups.howtos, ...groups.articles];
  const featured = groups.reviews.find((item) => item.slug === "dynavap-vong-x") || all[0];
  const metaOf = (item, review) => {
    const who = review ? (item.reader_review ? "Reader review" : "Sean") : plain(item.byline || "The Stoner Post");
    return esc(who) + ' · <time datetime="' + esc(item.date) + '">' + esc(formatLong(item.date)) + "</time>";
  };
  const hero = '<div class="wrap gear-crumbs">' + renderBreadcrumbs(GEAR_TRAIL, prefix) + "</div>"
    + renderSectionHero({
      slug: "gear", prefix, kicker: "Hands-On Gear",
      kickerSub: "Vapes, glass & accessories · Adults 21+",
      titleHtml: "Gear <em>Guide</em>",
      subtitle: "Our hands-on reviews of the vaporizers, glass and accessories we use.",
      sharePath: "/gear/", shareTitle: "The Stoner Post Gear Guide",
    });
  const disc = renderSectionDisclosure({
    label: "Bought or gifted gear? Each review tells you.",
    bodyHtml: "<p>We try each piece of gear before we review it. Some of it we buy, some of it brands send us, and every review says which. Our reviews are independent. We don't sell cannabis, and this is not medical advice. Adults 21+ only.</p>",
  });
  const subhub = '<aside class="wrap gear-subhub-wrap" aria-label="Glass and bongs"><a class="gear-subhub" href="' + esc(p + "glass/") + '">'
    + '<span><span class="gear-subhub-kicker">Browse the sub-hub</span><strong>Glass &amp; bongs</strong>'
    + '<span class="gear-subhub-dek">Our glass reviews and guides to how bongs work and how to clean them.</span></span>'
    + '<span class="gear-subhub-arrow" aria-hidden="true">→</span></a></aside>';

  let feature = "";
  if (featured) {
    const review = groups.reviews.includes(featured);
    const n = review ? wbOverall(featured) : null;
    const href = hrefOf(featured);
    const badge = n === null ? "" : '<span class="wb-score"><small>Overall</small><b>' + wbScoreText(n) + "<span> / 5</span></b></span>";
    const kind = review ? ((featured.product && featured.product.name) || "The Weekly Burn") : (featured.category || "Gear guide");
    feature = '<div class="wrap wb-latest"><div class="wb-sec-label"><h2>Featured gear</h2><i></i></div>'
      + '<article class="wb-feature' + (n === null ? " no-score" : "") + '"><div class="wb-feature-media"><a href="' + href + '" tabindex="-1" aria-hidden="true">' + secThumb(featured.image, prefix, true) + "</a>" + badge + "</div>"
      + '<div class="wb-feature-body"><p class="wb-meta"><span class="wb-pill">' + esc(kind) + '</span><span class="gear-meta-when">' + metaOf(featured, review) + "</span></p>"
      + '<h3><a class="wb-feature-link" href="' + href + '">' + esc(featured.title) + "</a></h3>"
      + (featured.dek ? '<p class="wb-dek">' + esc(featured.dek) + "</p>" : "")
      + (n === null ? "" : wbMeter(n))
      + '<a class="wb-cta" href="' + href + '">' + (review ? "Read the review" : "Read the story") + " →</a></div></article></div>";
  } else {
    feature = '<div class="wrap wb-sub-body"><p class="empty-col">Nothing filed in the Gear Guide yet.</p></div>';
  }

  const archive = [["reviews", "More gear reviews"], ["howtos", "How-tos"], ["articles", "More about gear"]].map(([key, label]) => {
    const items = groups[key].filter((item) => item !== featured);
    if (!items.length) return "";
    const cards = items.map((item) => {
      const review = key === "reviews";
      const kind = review ? ((item.product && item.product.name) || "The Weekly Burn") : (item.category || "Lifestyle & Culture");
      const n = review ? wbOverall(item) : null;
      const pill = n === null ? "" : '<span class="wb-sp">' + wbScoreText(n) + "<span> / 5</span></span>";
      return '<a class="wb-card gear-card" role="listitem" href="' + hrefOf(item) + '"><span class="wb-card-thumb">' + secThumb(item.image, prefix, false)
        + (pill ? '<span class="wb-card-score">' + pill + "</span>" : "") + '</span><span class="wb-card-text"><span class="wb-card-top"><span class="wb-pill">' + esc(kind) + "</span>"
        + (pill ? '<span class="wb-card-score-m">' + pill + "</span>" : "")
        + "</span><strong>" + esc(item.title) + '</strong><span class="wb-card-who">' + metaOf(item, review) + "</span></span></a>";
    }).join("");
    return '<section class="wrap wb-archive" aria-labelledby="gear-' + key + '"><div class="wb-sec-label"><h2 id="gear-' + key + '">' + label + "</h2><i></i><em>" + items.length + ' filed</em></div><div class="wb-grid" role="list">' + cards + "</div></section>";
  }).join("");

  return '<main id="top" class="wb gear-hub">' + hero + disc + feature + subhub + archive
    + '<div class="wrap gear-all"><a href="' + esc(p + "reviews/") + '">See all Weekly Burn reviews →</a></div>'
    + renderSectionCreditFoot() + "</main>";
}

function gearHubLd(groups) {
  const url = ORIGIN + "/gear/";
  const items = [...groups.reviews, ...groups.howtos, ...groups.articles];
  return jsonLdScript({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: GEAR_TITLE,
    description: GEAR_DESCRIPTION,
    url,
    hasPart: { "@type": "CollectionPage", name: "Glass & bongs", url: ORIGIN + "/glass/" },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: ORIGIN + item.path,
        name: item.title,
      })),
    },
  }) + breadcrumbLd(GEAR_TRAIL, "/gear/");
}

function gearHubLinks(prefix, glass, glassLabel) {
  return '<p class="glass-hub-link gear-hub-links"><a href="' + esc((prefix || "") + "gear/") + '">See the Gear Guide →</a>'
    + (glass ? '<a href="' + esc((prefix || "") + "glass/") + '">' + esc(glassLabel) + ' →</a>' : "") + "</p>";
}

function renderReviewsIndex(reviews, prefix) {
  const p = prefix || "";
  const hrefOf = (review) => esc(p + review.path.replace(/^\//, ""));
  const catOf = (review) => esc(REVIEW_CATEGORY_LABEL[review.category] || review.category);
  const whoOf = (review) => (review.reader_review ? "Reader review" : "Sean");

  const hero = `<section class="wb-hero" aria-labelledby="wb-title">
    <img class="wb-bg" src="${esc(p + "images/weekly-burn/weekly-burn-hero-banner.webp")}" alt="" width="1600" height="600" fetchpriority="high" decoding="async">
    <div class="wrap wb-hero-in">
      <div class="wb-lockup">
        <img class="wb-badge" src="${esc(p + "images/weekly-burn/weekly-burn-badge.svg")}" alt="" width="72" height="72" decoding="async">
        <p class="wb-kicker">The Review Column<span>First-hand reviews · Adults 21+</span></p>
      </div>
      <h1 id="wb-title" class="wb-title">The Weekly <em>Burn</em></h1>
      <div class="wb-rule" aria-hidden="true"><i></i><b></b></div>
      <p class="wb-byline">Weekly first-hand reviews by <strong>Sean</strong>, our Publisher &amp; Editor.</p>
      ${shareLink(prefix, "/reviews/", "The Weekly Burn")}
    </div>
    <p class="wb-credit wb-credit-hero">Original AI-generated editorial illustration by The Stoner Post</p>
  </section>`;

  const standards = `<div class="wrap wb-standards-wrap"><details class="wb-standards">
      <summary><span class="pill21">21+</span><span class="wb-standards-label">Editorial standards &amp; 21+ disclosure</span><span class="wb-more">Read</span></summary>
      <div class="wb-standards-body">
        <p>Brands, strains, and home-grow plants. Readers and brands can send something in. We do not promise a review or a score. We don't sell cannabis. This is not medical advice.</p>
        <p class="strain-law">Purchased by The Stoner Post or legally grown. Disclosure every time. Licensed California retail only when a shop is involved. Sean has the final say. ${esc(REVIEW_NOTICE)}</p>
      </div>
    </details></div>`;

  let feature = "";
  let archive = "";
  if (!reviews.length) {
    feature = `<div class="wrap"><p class="empty-col">Nothing filed in The Weekly Burn yet. The first review lands when Sean signs off.</p></div>`;
  } else {
    const [latest, ...rest] = reviews;
    const n = wbOverall(latest);
    const href = hrefOf(latest);
    const badge = n === null ? "" : `<span class="wb-score"><small>Overall</small><b>${wbScoreText(n)}<span> / 5</span></b></span>`;
    feature = `<div class="wrap wb-latest">
      <div class="wb-sec-label"><h2>Latest review</h2><i></i></div>
      <article class="wb-feature${n === null ? " no-score" : ""}">
        <div class="wb-feature-media"><a href="${href}" tabindex="-1" aria-hidden="true">${wbThumb(latest, prefix, true)}</a>${badge}</div>
        <div class="wb-feature-body">
          <p class="wb-meta"><span class="wb-pill">${catOf(latest)}</span><span class="wb-meta-when">${esc(whoOf(latest))} · <time datetime="${esc(latest.date)}">${esc(formatLong(latest.date))}</time></span></p>
          <h3><a class="wb-feature-link" href="${href}">${esc(latest.title)}</a></h3>
          <p class="wb-dek">${esc(latest.dek)}</p>
          ${n === null ? "" : wbMeter(n)}
          <a class="wb-cta" href="${href}">Read the review →</a>
        </div>
      </article>
    </div>`;
    if (rest.length) {
      const cards = rest.map((review) => {
        const sc = wbOverall(review);
        const pill = sc === null
          ? `<span class="wb-sp none">No score</span>`
          : `<span class="wb-sp">${wbScoreText(sc)}<span> / 5</span></span>`;
        return `<a class="wb-card" role="listitem" href="${hrefOf(review)}"><span class="wb-card-thumb">${wbThumb(review, prefix, false)}<span class="wb-card-score">${pill}</span></span><span class="wb-card-text"><span class="wb-card-top"><span class="wb-pill">${catOf(review)}</span><span class="wb-card-score-m">${pill}</span></span><strong>${esc(review.title)}</strong><span class="wb-card-who">${esc(whoOf(review))} · <time datetime="${esc(review.date)}">${esc(formatLong(review.date))}</time></span></span></a>`;
      }).join("\n");
      archive = `<div class="wrap wb-archive">
      <div class="wb-sec-label"><h2>All reviews</h2><i></i><em>${rest.length} filed</em></div>
      <div class="wb-grid" role="list">${cards}</div>
    </div>`;
    }
  }

  return `<main id="top" class="wb">
    ${hero}
    ${standards}
    <section class="wb-body" id="reviews" aria-label="The Weekly Burn reviews">
    ${feature}
    ${archive}
    <div class="wrap wb-tail">
      ${renderReviewAsk(prefix)}
      <p class="wb-credit wb-credit-foot">Hero art: Original AI-generated editorial illustration by The Stoner Post</p>
    </div>
    </section>
    <div class="wrap wb-form">${renderReviewForm()}</div>
  </main>`;
}

// Reader question at the end of every Weekly Burn review and on /reviews/ (Sean, Dec. 15, 2026).
// "note" goes to the existing review submission form on /reviews/#submit.
function renderReviewAsk(prefix) {
  const p = prefix || "";
  return `<aside class="col-box review-ask" aria-label="Suggest a review">
    <p>Is there a brand, strain, store or device you'd like us to honestly review? Drop us a <a href="${esc(p + "reviews/#submit")}">note</a>, message or comment and we'll take a look.</p>
  </aside>`;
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
  const extras = buildS1Extras(review, prefix);
  const scoreCard = reviewScoreBreakdown(review.rating);
  let proseCount = 0;
  let scorePlaced = false;
  const body = review.body.map((block) => {
    let html = renderColumnBlock(block);
    if (isProseBlock(block)) {
      proseCount++;
      if (extras.has(proseCount)) html += "\n" + extras.get(proseCount);
    }
    if (scoreCard && !scorePlaced && block && typeof block === "object" && block.type === "h2" && /^My .+ scores$/i.test(String(block.html || ""))) {
      html += "\n" + renderReviewScoreCard(review.rating);
      scorePlaced = true;
    }
    return html;
  }).join("\n");
  const sources = review.sources && review.sources.length
    ? `<h3>Sources</h3><ul>${review.sources.map((source) => renderColumnSource(source)).join("")}</ul>`
    : "";
  const kicker = `The Weekly Burn · ${REVIEW_CATEGORY_LABEL[review.category] || review.category} · 21+`;
  const opener = renderS1Opener({ crumbs: renderBreadcrumbs(articleTrail("review", review.title), prefix), kicker, headline: review.title, accent: review.accentPhrase, image: review.image, prefix });
  const topDisclosure = review.slug === 'g-pen-slim-grinder' ? '<div class="s1-in gpen-top-disclosure"><p>' + esc(review.disclosure) + '</p></div>' : '';
  return `<main id="top" class="wrap s1">${renderProgressBar()}${topDisclosure}${opener}<div class="s1-in">${withGameRail(`<article class="column s1-body">
    ${renderS1Figcap(review.image)}
    <p class="dek s1-dek">${esc(review.dek)}</p>
    <p class="byline s1-by"><span>${esc(who)}</span><i></i><time datetime="${esc(review.date)}">${esc(formatLong(review.date))}</time></p>
    ${scoreCard ? renderReviewScoreCard(review.rating, { badge: true }) : ""}
    ${renderMetaRow(wordCount(`${review.title} ${review.dek} ${blocksText(review.body)}`), renderTopicChips(review.path, prefix))}
    <div class="s1-prose">
    ${renderStonerLanguage(review)}
    <p${review.slug === 'g-pen-slim-grinder' ? ' class="gpen-body-disclosure"' : ''}>${esc(review.disclosure)}</p>
    <p class="strain-law">${esc(review.notice_21 || REVIEW_NOTICE)}</p>
    ${renderFacts(review.product, review.category)}
    ${body}
    ${scoreCard ? (scorePlaced ? "" : renderReviewScoreCard(review.rating)) : renderRating(review.rating)}
    ${renderReviewPhotos(review.photos, prefix)}
    ${blocksText(review.body).toLowerCase().includes("honestly review") ? "" : renderReviewAsk(prefix)}
    </div>
    ${renderS1ArtCredits(review)}
    ${sources}
    ${isGlassReview(review) || isGearTagged(review) ? gearHubLinks(prefix, isGlassReview(review), "More glass reviews") : ""}
    ${shareLink(prefix, review.path, review.title)}
    ${renderArticleCta(prefix)}
    ${renderKeepReading(review.path, prefix)}
  </article>`, prefix, review.path)}</div>
  </main>`;
}

function renderPopCulturePage(stories, prefix) {
  const pops = stories.filter((story) => story.categoryClass === "pop").map((story) => storyFeedItem(story, prefix));
  const hero = renderSectionHero({
    slug: "pop-culture", prefix, kicker: "Screen & Sound",
    kickerSub: "Film, TV, music & celebrity · Adults 21+",
    titleHtml: "Pop <em>Culture</em>",
    subtitle: "Cannabis in mainstream shows, movies, music, and celebrity news. Newest first. Sources linked.",
    sharePath: "/pop-culture/", shareTitle: "The Stoner Post Pop Culture",
  });
  const feed = renderSectionFeed({
    items: pops, prefix, latestLabel: "Latest in Pop Culture", archiveLabel: "All Pop Culture",
    emptyText: "Nothing filed in Pop Culture yet.",
  });
  return '<main id="top" class="wb">' + hero + feed + renderSectionCreditFoot() + "</main>";
}

function renderNewsPage(stories, prefix, culture = []) {
  const stubbed = new Set(stories.map(ownPiecePath).filter(Boolean));
  const items = [
    ...stories.filter((story) => NEWS_CLASSES.has(story.categoryClass)).map((story, i) => ({ ...storyFeedItem(story, prefix), i })),
    ...culture.filter((article) => columnSection(article) === "news" && !stubbed.has(article.path)).map((article) => ({ ...columnFeedItem(article, prefix), i: -1 })),
  ].sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.i - b.i));
  const hero = renderSectionHero({
    slug: "news", prefix, kicker: "US Cannabis Desk",
    kickerSub: "Policy, courts, business & science · Adults 21+",
    titleHtml: "US <em>News</em>",
    subtitle: "Federal and state policy, courts, business and science — newest first, every source linked.",
    sharePath: "/news/", shareTitle: "The Stoner Post News",
  });
  const disc = renderSectionDisclosure({
    label: "Sourcing & newsroom standards",
    bodyHtml: "<p>Every news story links its primary source and date checked. Older dispatches stay archived here in chronological order. For adults 21+. Not legal or medical advice.</p>",
  });
  const feed = renderSectionFeed({
    items, prefix, latestLabel: "Latest dispatch", archiveLabel: "All US News",
    emptyText: "No news dispatches filed yet.",
  });
  return '<main id="top" class="wb">' + hero + disc + feed + renderSectionCreditFoot() + "</main>";
}

function renderDealsPage(editions, prefix) {
  const latest = editions[0];
  const intro = latest && latest.deals ? latest.deals.intro : "Licensed California retailers only.";
  const blocks = editions.map((edition, index) => index === 0
    ? renderDeals(liveDeals(edition), { skipHeader: true })
    : '<section class="sec"><div class="sec-h"><h2>' + esc(edition.dateDisplay) + '</h2></div><div class="grid3">' + edition.deals.items.map(renderDeal).join("") + "</div></section>").join("\n");
  const hero = renderSectionHero({
    slug: "deals", prefix, kicker: "Southern California",
    kickerSub: "Licensed retail & glass deals · Adults 21+",
    titleHtml: "SoCal <em>Deals</em>",
    subtitle: "Verified licensed California dispensary drops and glass-shop deals, checked daily.",
    sharePath: "/deals/", shareTitle: "The Stoner Post SoCal Deals",
  });
  const disc = renderSectionDisclosure({
    label: "Licensed retail & verification policy",
    bodyHtml: "<p>" + esc(intro) + "</p><p>We list licensed, legal California retailers only and verify each drop with its checked date. We don't sell cannabis. Adults 21+ only.</p><p>Some deals may be clearly labeled <strong>Sponsored</strong> Featured Deals from licensed retailers. A paid placement never changes our reviews, scores, or news coverage.</p>",
  });
  return '<main id="top" class="wb">' + hero + disc + '<div class="wrap wb-sub-body" id="deals-top"><span id="h-deals" class="sr">SoCal Deals</span>' + blocks + renderGlassDeals("glass-deals") + "</div>" + renderSectionCreditFoot() + "</main>";
}

function renderMunchiesPage(editions, prefix) {
  const blocks = editions.map((edition, index) => '<section class="sec"><div class="sec-h"><h2>' + esc(edition.dateDisplay) + "</h2></div>" + renderFood(edition.foodDay, index === 0 ? "food-day" : "food-day-" + edition.date, prefix) + renderMunchies(edition.munchies, index === 0 ? "munchies" : "munchies-" + edition.date, prefix) + "</section>").join("\n");
  const hero = renderSectionHero({
    slug: "munchies", prefix, kicker: "Late-Night Eats",
    kickerSub: "National Food Day & SoCal stops · Adults 21+",
    titleHtml: "SoCal <em>Munchies</em>",
    subtitle: "National Food Day picks and the best places to eat while high in Southern California.",
    sharePath: "/munchies/", shareTitle: "The Stoner Post Munchies",
  });
  const disc = renderSectionDisclosure({
    label: "About our Munchies picks",
    bodyHtml: "<p>Independent editorial picks across Temecula, Riverside County, San Diego, Orange County, and LA. No paid placements. Check current kitchen hours before heading out.</p>",
  });
  return '<main id="top" class="wb">' + hero + disc + '<div class="wrap wb-sub-body" id="munchies-index">' + blocks + "</div>" + renderSectionCreditFoot() + "</main>";
}

function renderColumnIndex(articles, folder, title, intro, prefix) {
  const items = articles.map((article) => columnFeedItem(article, prefix));
  const isGrow = folder === "grow";
  const hero = renderSectionHero({
    slug: isGrow ? "grow" : folder, prefix,
    kicker: isGrow ? "Home Grow Desk" : title,
    kickerSub: isGrow ? "Cultivation guides & seasonal tips · Adults 21+" : "Editorial column · Adults 21+",
    titleHtml: isGrow ? "Home <em>Grow</em>" : esc(title),
    subtitle: isGrow ? "Weekly home-grow notes, soil setups, and cultivation guides from The Stoner Post Grow Desk." : esc(intro),
    sharePath: "/" + folder + "/", shareTitle: "The Stoner Post " + title,
  });
  const disc = isGrow ? renderSectionDisclosure({
    label: "Home-grow law & 21+ notice",
    bodyHtml: "<p>" + esc(intro) + "</p>",
  }) : "";
  const feed = renderSectionFeed({
    items, prefix, latestLabel: isGrow ? "Latest grow guide" : "Latest column",
    archiveLabel: isGrow ? "All grow guides" : "All " + title,
    unitSingular: isGrow ? "guide" : "story", unitPlural: isGrow ? "guides" : "stories",
    ctaLabel: isGrow ? "Read the guide" : "Read the story",
    emptyText: "Nothing filed yet. The " + title + " writes under the house name, not a made-up person.",
  });
  return '<main id="top" class="wb">' + hero + disc + feed + renderSectionCreditFoot() + "</main>";
}

function renderArticle(article, prefix) {
  const withIds = withHeadingIds(article.body);
  const extras = buildS1Extras(article, prefix);
  const paragraphs = s1DropFirst(renderColumnBlocks(withIds.blocks, prefix, extras), withIds.blocks[0]);
  const kind = article.path.startsWith("/grow/") ? "grow" : "culture";
  const sources = article.sources.length
    ? `<ul>${article.sources.map((source) => renderColumnSource(source)).join("")}</ul>`
    : "";
  const tags = article.tags.map((tag) => `<span>${esc(tag)}</span>`).join(" ");
  const kicker = article.category || (kind === "grow" ? "Grow" : CULTURE_LIFESTYLE_NAME);
  const opener = renderS1Opener({ crumbs: renderBreadcrumbs(articleTrail(kind, article.title, article.categoryClass), prefix), kicker, headline: article.title, accent: article.accentPhrase, image: article.image, prefix });
  return `<main id="top" class="wrap s1">${renderProgressBar()}${opener}<div class="s1-in">${withGameRail(`<article class="column s1-body">
    ${renderS1Figcap(article.image)}
    <p class="dek s1-dek">${esc(article.dek)}</p>
    <p class="byline s1-by"><span>By ${esc(article.byline)}</span><i></i><time datetime="${esc(article.date)}">${esc(formatLong(article.date))}</time></p>
    ${renderMetaRow(wordCount(`${article.title} ${article.dek} ${blocksText(article.body)}`), renderTopicChips(article.path, prefix))}
    ${shareLink(prefix, article.path, article.title)}
    ${renderToc(withIds.toc)}
    <div class="s1-prose">
    ${renderStonerLanguage(article)}
    ${paragraphs}
    </div>
    ${renderS1ArtCredits(article)}
    ${glassArticleSection(article) || (isGearTagged(article) && !GLASS_POLICY_NEWS.has(article.categoryClass)) ? gearHubLinks(prefix, Boolean(glassArticleSection(article)), "See glass and gear reviews") : ""}
    <p class="tags">${tags}</p>
    <h3>Sources</h3>
    ${sources}
    ${renderArticleCta(prefix)}
    ${renderKeepReading(article.path, prefix)}
  </article>`, prefix, article.path)}</div>
  </main>`;
}

function renderGrowForm() {
  return `<section class="sec" id="submit-grow">
    <div class="sec-h"><h2>Submit your grow</h2><p>Adults 21+ only. A person reads this. No account.</p></div>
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
  const isReview = Boolean(story.path && story.path.startsWith("/reviews/"));
  const title = story.headline;
  return jsonLdScript({
    "@context": "https://schema.org",
    ...newsArticleLd({
      headline: title,
      description: story.dek || story.body,
      url: `${ORIGIN}${story.path || storyPath(story)}`,
      date: story.date,
      modified: story.updated || story.date,
      author: storyCardByline(story),
      image: story.image,
      words: wordCount(`${title} ${story.dek || ""} ${story.body || ""}`),
      section: isReview ? "Reviews" : String(story.category).split("·")[0].trim(),
    }),
  }) + breadcrumbLd(articleTrail(isReview ? "review" : "story", title, story.categoryClass), story.path || storyPath(story));
}

function relatedStories(story, all, limit = 3) {
  const others = all.filter((item) => item.slug !== story.slug || item.date !== story.date);
  const same = others.filter((item) => item.categoryClass === story.categoryClass);
  const rest = others.filter((item) => item.categoryClass !== story.categoryClass);
  return [...same, ...rest].slice(0, limit);
}

// ---- Reader tools (preview, Dec. 11, 2026) ----
// Read time, breadcrumbs, jump links, keep-reading cards, topic hubs and site search. All of it is built from our
// own stories, columns and reviews at build time. No new scripts from other sites, no cookies, nothing sent anywhere.
let SITE_POOL = [];
let TOPIC_HUBS = new Set();
const WORDS_PER_MINUTE = 238; // adult nonfiction reading speed (Brysbaert, 2019)
const TOPICS = [
  { slug: "hemp", name: "Hemp", blurb: "The federal hemp THC rules, the court fights and what the states are doing about them.", match: ["hemp", "hhc", "thc drinks", "farm bill", "december 11"],
    feature: { path: "/culture/hemp-ban-timeline/", kicker: "Start here", title: "The hemp ban timeline", blurb: "Every date from the 2018 Farm Bill to the Lubbock ruling, each one linked to its source." } },
  { slug: "federal-law", name: "Federal Law", blurb: "Congress, the DEA and the federal agencies, and what they decide about cannabis.", match: ["federal law", "federal", "congress", "dea", "fda", "treasury", "fincen", "rescheduling", "schedule iii", "farm bill"] },
  { slug: "state-law", name: "State Law", blurb: "Statehouses, regulators and ballot plans, one state at a time.", match: ["state law", "state policy", "state", "state legalization", "ab 8"] },
  { slug: "courts", name: "Courts", blurb: "Lawsuits, rulings and what the judges did to the rules.", match: ["courts", "fourth amendment", "supreme court", "residency"] },
  { slug: "business", name: "Business and Banking", blurb: "Sales numbers, taxes, banking and the companies behind the products.", match: ["business", "banking", "sales data", "market data", "cannabis tax", "excise tax", "cdtfa", "data"] },
  { slug: "california", name: "California", blurb: "Rules, taxes and enforcement in the state where we publish.", match: ["california", "southern california", "riverside county", "sacramento", "brea"] },
  { slug: "science", name: "Science", blurb: "Studies and research, summarized and linked so you can read the source.", match: ["science", "ucla", "uc san diego", "who"] },
  { slug: "legalization", name: "Legalization", blurb: "Which states are moving, which are stalled, and who is pushing.", match: ["legalization", "state legalization"] },
  { slug: "pop-culture", name: "Pop Culture", blurb: "Weed on screen, on stage and in the feed.", match: ["pop culture"] },
  { slug: "opinion", name: "Opinion and Our Take", blurb: "Where we say what we think. Labeled, and kept apart from the news.", match: ["opinion", "our take"] },
  { slug: "home-grow", name: "Home Grow", blurb: "Grow notes for adults who are allowed to grow where they live.", match: ["home grow", "grow tips", "indoor growing"] },
];

function wordCount(value) {
  return (String(value || "").replace(/<[^>]+>/g, " ").match(/[A-Za-z0-9][A-Za-z0-9'’.-]*/g) || []).length;
}

function blocksText(blocks) {
  if (typeof blocks === "string") return blocks;
  return (blocks || []).map((block) => (typeof block === "string" ? block : block && block.type === "timeline" ? block.items.map((item) => `${item.title} ${item.html}`).join(" ") : (block && (block.html || block.title || "")) || "")).join(" ");
}

function readMinutes(words) {
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

// News story pages are short summaries. When the summary links to our own full feature or column, count that piece too,
// so the chip reflects what the reader is being sent to read (Dec. 11, 2026 fix: teasers showed "1 min read").
function storyReadWords(story) {
  let words = wordCount(`${story.headline} ${story.dek} ${story.body}`);
  const href = story.link && story.link.href ? String(story.link.href) : "";
  const m = /^https:\/\/thestonerpost\.com(\/(?:culture|grow)\/[^/]+\/)/.exec(href);
  if (m) {
    const target = SITE_POOL.find((item) => item.path === m[1] && (item.kind === "culture" || item.kind === "grow"));
    if (target) words += wordCount(`${target.ref.title} ${target.ref.dek} ${blocksText(target.ref.body)}`);
  }
  return words;
}

function renderMetaRow(words, extra = "") {
  return `<p class="art-meta"><span>${readMinutes(words)} min read</span>${extra}</p>`;
}

function articleTrail(kind, title, categoryClass) {
  let section = ["/news/", "News"];
  if (kind === "culture") {
    const home = SECTIONS[sectionForClass(categoryClass || "cult")];
    section = [home.path, home.name];
  }
  else if (kind === "grow") section = ["/grow/", "Grow"];
  else if (kind === "review") section = ["/reviews/", "Reviews"];
  else if (categoryClass === "pop") section = ["/pop-culture/", "Pop Culture"];
  else if (CULTURE_LIFESTYLE_CLASSES.has(categoryClass)) section = ["/culture/", CULTURE_LIFESTYLE_NAME];
  return [{ name: "Front", path: "/" }, { name: section[1], path: section[0] }, { name: plain(title) }];
}

function trailHref(entry, prefix) {
  return entry.path === "/" ? (prefix || "./") : (prefix || "") + entry.path.replace(/^\//, "");
}

function renderBreadcrumbs(trail, prefix) {
  const items = trail.map((entry, index) => {
    if (index === trail.length - 1) return `<li aria-current="page">${esc(clip(entry.name, 70))}</li>`;
    return `<li><a href="${esc(trailHref(entry, prefix))}">${esc(entry.name)}</a></li>`;
  }).join("");
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items}</ol></nav>`;
}

function breadcrumbLd(trail, ownPath) {
  return jsonLdScript({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: clip(entry.name, 110),
      item: ORIGIN + (entry.path || ownPath),
    })),
  });
}

function headingSlug(html, used) {
  const base = plain(String(html).replace(/<[^>]+>/g, " ")).toLowerCase().replace(/&[a-z#0-9]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "section";
  let slug = base;
  let n = 2;
  while (used.has(slug)) slug = `${base}-${n++}`;
  used.add(slug);
  return slug;
}

// Gives each h2 an id and returns { blocks, toc }. The jump list only shows when a piece has three or more h2s.
function withHeadingIds(blocks) {
  const used = new Set();
  const toc = [];
  const out = blocks.map((block) => {
    if (block && typeof block === "object" && block.type === "h2") {
      const id = headingSlug(block.html, used);
      toc.push({ id, text: plain(String(block.html).replace(/<[^>]+>/g, " ")), glance: block.glance || "" });
      return Object.assign({}, block, { id });
    }
    return block;
  });
  return { blocks: out, toc: toc.length >= 3 ? toc : [] };
}

function renderToc(toc) {
  if (!toc.length) return "";
  const note = (item) => (item.glance ? `<span class="toc-note">${esc(item.glance)}</span>` : "");
  // A ranked list ("1. Die Hard", "2. ...") already gets its numbers from the <ol>, so drop the typed numeral in the box.
  const numbered = toc.filter((item) => /^\d{1,2}\.\s+\S/.test(item.text)).length >= 3;
  const label = (item) => (numbered ? item.text.replace(/^\d{1,2}\.\s+/, "") : item.text);
  // Typed numerals keep their value (so a 10-to-1 countdown reads 10, 9 ... 1); a heading with no numeral, such as an extras section, goes unnumbered.
  const liAttr = (item) => {
    if (!numbered) return "";
    const m = item.text.match(/^(\d{1,2})\.\s+\S/);
    return m ? ` value="${m[1]}"` : ' class="toc-plain"';
  };
  return `<nav class="toc" aria-label="In this story"><p class="toc-h">In this story</p><ol>${toc.map((item) => `<li${liAttr(item)}><a href="#${esc(item.id)}">${esc(label(item))}</a>${note(item)}</li>`).join("")}</ol></nav>`;
}

function poolTokens(list) {
  return new Set(list.map((item) => String(item).trim().toLowerCase()).filter(Boolean));
}

function topicsOf(item) {
  return TOPICS.filter((topic) => topic.match.some((key) => item.tokens.has(key)));
}

function buildPool({ stories = [], culture = [], grow = [], reviews = [] }) {
  const pool = [];
  for (const story of stories) {
    pool.push({
      kind: "story", ref: story, path: story.path || storyPath(story), title: plain(story.headline), dek: plain(story.dek || ""),
      date: story.updated || story.date, image: story.image, label: String(story.category).split("·")[0].trim(),
      tokens: poolTokens(String(story.category).split("·")),
    });
  }
  for (const [kind, list] of [["culture", culture], ["grow", grow]]) {
    for (const article of list) {
      pool.push({
        kind, ref: article, path: article.path, title: plain(article.title), dek: plain(article.dek || ""), date: article.date,
        image: article.image, label: kind === "grow" ? "Grow" : String(article.category || CULTURE_LIFESTYLE_NAME).split("·")[0].trim(), tokens: poolTokens(article.tags || []),
      });
    }
  }
  for (const review of reviews) {
    pool.push({
      kind: "review", ref: review, path: review.path, title: plain(review.title), dek: plain(review.dek || ""), date: review.date,
      image: review.image, label: "The Weekly Burn", tokens: poolTokens([review.category || ""]),
    });
  }
  for (const item of pool) item.topics = topicsOf(item);
  return pool;
}

function daysBetween(a, b) {
  return Math.abs((Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86400000);
}

function renderTopicChips(path, prefix) {
  const me = SITE_POOL.find((item) => item.path === path);
  if (!me) return "";
  const chips = me.topics.filter((topic) => TOPIC_HUBS.has(topic.slug)).slice(0, 3);
  if (!chips.length) return "";
  return `<span class="topic-chips" aria-label="Topics">${chips.map((topic) => `<a href="${esc((prefix || "") + "topics/" + topic.slug + "/")}">${esc(topic.name)}</a>`).join("")}</span>`;
}

function renderKeepReading(path, prefix, linkedHref = "") {
  const me = SITE_POOL.find((item) => item.path === path);
  if (!me) return "";
  const meTopics = new Set(me.topics.map((topic) => topic.slug));
  const scored = SITE_POOL
    .filter((item) => item.path !== path && !(linkedHref && linkedHref.includes(item.path)))
    .map((item) => {
      const shared = item.topics.filter((topic) => meTopics.has(topic.slug)).length;
      const fresh = Math.max(0, 6 - daysBetween(item.date, me.date)) / 3;
      return { item, score: shared * 4 + (item.kind === me.kind ? 1 : 0) + (item.image ? 0.5 : 0) + fresh };
    })
    .sort((a, b) => b.score - a.score || (a.item.date < b.item.date ? 1 : -1));
  const picks = [];
  for (const { item } of scored) {
    if (picks.length >= 3) break;
    if (picks.some((pick) => pick.title === item.title)) continue;
    picks.push(item);
  }
  if (!picks.length) return "";
  const cards = picks.map((item) => {
    const href = (prefix || "") + item.path.replace(/^\//, "");
    const thumb = item.image ? renderThumb(item.image, prefix) : renderThumbPlaceholder(prefix);
    return `<a class="kr-card" href="${esc(href)}"><span class="kr-thumb">${thumb}</span><span class="kr-kind">${esc(item.label)}</span><strong>${esc(item.title)}</strong><span class="kr-when"><time datetime="${esc(item.date)}">${esc(formatLong(item.date))}</time></span></a>`;
  }).join("");
  return `<aside class="keep-reading" aria-label="Keep reading"><h2 class="kr-h">Keep reading</h2><div class="kr-grid">${cards}</div></aside>`;
}

// Christmas giveaway promo (Dec. 15, 2026). content/giveaway-promo.json: "enabled" is the switch, "endsAt" is the
// moment the promo hides itself (Dec. 24, 2026, 11:59 PM Pacific). Rules and landing page live at /giveaway/ and
// /giveaway/rules/. Copy limits from Legal: the prize is only "Gallant Gravity", no cannabis or smoke imagery.
let GIVEAWAY_PROMO = null;
function loadGiveawayPromo() {
  const file = path.join(ROOT, "content", "giveaway-promo.json");
  if (!fs.existsSync(file)) { GIVEAWAY_PROMO = null; return null; }
  const where = "content/giveaway-promo.json";
  const raw = readJson(file);
  only(raw, ["_readme", "enabled", "endsAt", "url", "rulesUrl", "banner", "cta"], where);
  if (typeof raw.enabled !== "boolean") fail(where + " enabled must be true or false");
  const endsAt = str(raw, "endsAt", where);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?[+-]\d{2}:\d{2}$/.test(endsAt) || Number.isNaN(Date.parse(endsAt))) fail(where + " endsAt must be an ISO time with an offset, like 2026-12-24T23:59:00-08:00");
  for (const key of ["url", "rulesUrl"]) {
    const value = str(raw, key, where);
    if (!/^\/[a-z0-9\/-]*\/$/.test(value)) fail(where + " " + key + " must be a site path like /giveaway/");
  }
  for (const part of ["banner", "cta"]) {
    if (!raw[part] || typeof raw[part] !== "object") fail(where + " " + part + " is required");
    for (const key of ["headline", "line", "button", "small"]) str(raw[part], key, where + " " + part);
  }
  only(raw.banner, ["alt", "desktop", "mobile", "headline", "line", "button", "small"], where + " banner");
  for (const size of ["desktop", "mobile"]) {
    const img = raw.banner[size];
    if (img === undefined) continue;
    only(img, ["image", "image2x", "width", "height"], where + " banner." + size);
    for (const key of ["image", "image2x"]) {
      const rel = str(img, key, where + " banner." + size);
      if (!/^images\/giveaway\/[A-Za-z0-9._-]+\.webp$/.test(rel)) fail(where + " banner." + size + "." + key + " must be a .webp under images/giveaway/");
      if (!fs.existsSync(path.join(ROOT, "assets", rel))) fail(where + " banner." + size + "." + key + " points at a missing file: assets/" + rel);
    }
    if (!Number.isInteger(img.width) || !Number.isInteger(img.height)) fail(where + " banner." + size + " needs integer width and height");
  }
  if ((raw.banner.desktop === undefined) !== (raw.banner.mobile === undefined)) fail(where + " banner needs both desktop and mobile images, or neither (text banner)");
  if (raw.banner.desktop) str(raw.banner, "alt", where + " banner");
  GIVEAWAY_PROMO = raw;
  return raw;
}

function giveawayPromoLive(now = Date.now()) {
  const promo = GIVEAWAY_PROMO;
  return !!(promo && promo.enabled && now <= Date.parse(promo.endsAt));
}

// Homepage banner. With art: a 1200x200 desktop image and a 600x300 phone image. Without art: a text banner in house style.
function renderGiveawayBanner(prefix) {
  if (!giveawayPromoLive()) return "";
  const promo = GIVEAWAY_PROMO;
  const b = promo.banner;
  const pre = prefix || "";
  const href = esc(pre + promo.url.replace(/^\//, ""));
  const rules = esc(pre + promo.rulesUrl.replace(/^\//, ""));
  let inner;
  if (b.desktop && b.mobile) {
    const d = b.desktop, m = b.mobile;
    inner = `<a class="gw-banner-link" href="${href}"><picture>
      <source media="(max-width:700px)" srcset="${esc(pre + m.image)} 1x, ${esc(pre + m.image2x)} 2x" width="${m.width}" height="${m.height}">
      <img src="${esc(pre + d.image)}" srcset="${esc(pre + d.image)} 1x, ${esc(pre + d.image2x)} 2x" width="${d.width}" height="${d.height}" alt="${esc(b.alt)}" decoding="async">
    </picture></a>`;
  } else {
    inner = `<div class="gw-text"><strong>${esc(b.headline)}</strong><span>${esc(b.line)}</span></div><a class="btn" href="${href}">${esc(b.button)}</a>`;
  }
  return `<aside class="gw-banner${b.desktop ? "" : " gw-banner-text"}" data-promo-end="${esc(promo.endsAt)}" aria-label="Giveaway">
  ${inner}
  <p class="gw-small">${esc(b.small)} <a href="${rules}">Official rules</a></p>
</aside>`;
}

// Box at the end of article pages, above the newsletter box.
function renderGiveawayCta(prefix) {
  if (!giveawayPromoLive()) return "";
  const promo = GIVEAWAY_PROMO;
  const c = promo.cta;
  const pre = prefix || "";
  const href = esc(pre + promo.url.replace(/^\//, ""));
  const rules = esc(pre + promo.rulesUrl.replace(/^\//, ""));
  return `<aside class="gw-cta" data-promo-end="${esc(promo.endsAt)}" aria-label="Giveaway">
    <div class="gw-cta-text"><strong>${esc(c.headline)}</strong><span>${esc(c.line)}</span><small>${esc(c.small)} <a href="${rules}">Official rules</a></small></div>
    <a class="btn" href="${href}">${esc(c.button)}</a>
  </aside>`;
}

function renderArticleCta(prefix) {
  return `${renderGiveawayCta(prefix)}<aside class="art-cta" aria-label="Newsletter">
    <div><strong>Get the next one by email.</strong><span>One email with the day's stories. No account. 21+ only.</span></div>
    <a class="btn" href="#subscribe">Sign up</a>
  </aside>`;
}

function renderProgressBar() {
  return `<div class="read-progress" aria-hidden="true"><span></span></div>`;
}

function renderTopicBadgeLink(topic, prefix) {
  return TOPIC_BADGES.renderTopicBadge(topic, (prefix || "") + "topics/" + topic.slug + "/", esc);
}

function renderTopicStrip(prefix) {
  const topics = TOPICS.filter((topic) => TOPIC_HUBS.has(topic.slug));
  if (!topics.length) return "";
  return `<nav class="topic-strip" aria-label="Browse by topic"><span class="topic-strip-h">Topics</span>${topics.map((topic) => renderTopicBadgeLink(topic, prefix)).join("")}</nav>`;
}

function renderTopicHub(topic, items, prefix) {
  const list = items.map((item) => (item.kind === "story" ? renderRiverItem(item.ref, prefix) : renderColumnRiverItem(item.ref, prefix))).join("\n");
  const others = TOPICS.filter((other) => other.slug !== topic.slug && TOPIC_HUBS.has(other.slug))
    .map((other) => renderTopicBadgeLink(other, prefix)).join("");
  const feature = topic.feature
    ? `<a class="topic-feature" href="${esc(prefix + topic.feature.path.replace(/^\//, ""))}"><span class="topic-feature-k">${esc(topic.feature.kicker)}</span><strong>${esc(topic.feature.title)}</strong><span>${esc(topic.feature.blurb)}</span></a>`
    : "";
  return `<main id="top" class="wrap">${renderBreadcrumbs([{ name: "Front", path: "/" }, { name: "Topics", path: "/topics/" }, { name: topic.name }], prefix)}<section class="sec"><div class="sec-h"><h2>${esc(topic.name)}</h2><p>${esc(topic.blurb)}</p></div></section>${feature}<nav class="topic-strip" aria-label="Other topics"><span class="topic-strip-h">More topics</span>${others}</nav><section class="river" aria-label="${esc(topic.name)} stories">${list}</section></main>`;
}

function renderTopicIndex(hubs, prefix) {
  const cards = hubs.map(({ topic, items }) => `<a class="topic-card" href="${esc(prefix + "topics/" + topic.slug + "/")}"><strong>${esc(topic.name)}</strong><span>${esc(topic.blurb)}</span><em>${items.length} stories</em></a>`).join("");
  return `<main id="top" class="wrap">${renderBreadcrumbs([{ name: "Front", path: "/" }, { name: "Topics" }], prefix)}<section class="sec"><div class="sec-h"><h2>Topics</h2><p>Every story we've filed, grouped by subject. Pick one and read back through it.</p></div></section><div class="topic-grid">${cards}</div></main>`;
}

const SEARCH_PAGES = [
  ["SoCal Deals", "Licensed California retail deals and glass-shop accessory deals.", "/deals/"],
  ["Munchies", "Where to eat and snack in Southern California.", "/munchies/"],
  ["Local Vibe", "SoCal music, theater and culture events.", "/local-vibe/"],
  ["Strain of the Month", "This month's strain pick.", "/strains/"],
  ["Recipes", "The infused recipe of the week.", "/recipes/"],
  ["About The Stoner Post", "Who we are and how we work.", "/about/"],
  ["Editorial Policy", "Sourcing, disclosure and corrections.", "/editorial-policy/"],
];

function searchIndex() {
  const rows = SITE_POOL.map((item) => ({
    t: item.title, d: clip(item.dek, 160), u: item.path, k: item.label, w: item.date,
    s: `${item.title} ${item.dek} ${[...item.tokens].join(" ")} ${item.topics.map((topic) => topic.name).join(" ")}`.toLowerCase(),
  }));
  for (const [t, d, u] of SEARCH_PAGES) rows.push({ t, d, u, k: "Page", w: "", s: `${t} ${d}`.toLowerCase() });
  return rows;
}

function renderSearchPage(prefix) {
  const topics = TOPICS.filter((topic) => TOPIC_HUBS.has(topic.slug))
    .map((topic) => renderTopicBadgeLink(topic, prefix)).join("");
  return `<main id="top" class="wrap"><section class="sec"><div class="sec-h"><h2>Search</h2><p>Stories, features, reviews and sections. The search runs in your browser.</p></div></section>
  <form class="search-form" role="search" action="${esc(prefix + "search/")}" method="get">
    <label class="sr-only" for="q">Search The Stoner Post</label>
    <input id="q" name="q" type="search" placeholder="Try hemp, banking, Texas or grow" autocomplete="off" autofocus>
    <button class="btn" type="submit">Search</button>
  </form>
  <p class="search-status" id="search-status" aria-live="polite"></p>
  <ol class="search-results" id="search-results"></ol>
  <noscript><p>Search needs JavaScript. You can browse <a href="${esc(prefix + "news/")}">all news</a> instead.</p></noscript>
  <nav class="topic-strip" aria-label="Browse by topic"><span class="topic-strip-h">Or browse</span>${topics}</nav>
  <script>
  (function(){
    var input=document.getElementById('q'), out=document.getElementById('search-results'), status=document.getElementById('search-status');
    var base=${JSON.stringify(prefix)}, rows=null;
    function fmt(iso){ if(!iso) return ''; var d=new Date(iso+'T12:00:00'); return d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); }
    function run(){
      var q=input.value.trim().toLowerCase(); out.textContent='';
      if(!rows){ return; }
      if(!q){ status.textContent=''; return; }
      var words=q.split(/\\s+/).filter(Boolean), hits=[];
      rows.forEach(function(r){
        var ok=words.every(function(w){ return r.s.indexOf(w)>-1; });
        if(!ok) return;
        var score=0, tl=r.t.toLowerCase();
        words.forEach(function(w){ if(tl.indexOf(w)>-1) score+=3; if(r.d.toLowerCase().indexOf(w)>-1) score+=1; });
        hits.push({r:r,score:score});
      });
      hits.sort(function(a,b){ return b.score-a.score || (a.r.w<b.r.w?1:-1); });
      status.textContent = hits.length ? hits.length+(hits.length===1?' result':' results')+' for "'+q+'"' : 'Nothing found for "'+q+'". Try a shorter word, or browse a topic below.';
      hits.slice(0,40).forEach(function(h){
        var li=document.createElement('li'), a=document.createElement('a'), k=document.createElement('span'), p=document.createElement('span');
        a.href=base+h.r.u.replace(/^\\//,''); a.textContent=h.r.t;
        k.className='sr-kind'; k.textContent=h.r.k+(h.r.w?' · '+fmt(h.r.w):'');
        p.className='sr-dek'; p.textContent=h.r.d;
        li.appendChild(k); li.appendChild(a); li.appendChild(p); out.appendChild(li);
      });
    }
    fetch(base+'search-index.json').then(function(r){return r.json();}).then(function(j){
      rows=j; var q=new URLSearchParams(location.search).get('q'); if(q){ input.value=q; } run();
    }).catch(function(){ status.textContent='Search could not load. Browse the news page instead.'; });
    input.addEventListener('input',run);
  })();
  </script></main>`;
}

function renderRelated(story, all, prefix) {
  return renderKeepReading(story.path || storyPath(story), prefix, story.link && story.link.href ? story.link.href : "");
}

// ---- Keep reading in place (Sean, Dec. 11, 2026) ----
// A news summary page that links to one of our own /culture/ or /grow/ pieces shows that full piece right below the
// summary. With JavaScript, the rest is folded after the first couple of paragraphs behind a big "Keep reading" button.
// Without JavaScript the whole piece is visible. The summary page's canonical points at the full piece.
function ownPieceFor(story) {
  const href = story.link && story.link.href ? String(story.link.href) : "";
  const m = /^https:\/\/thestonerpost\.com(\/(?:culture|grow)\/[^/]+\/)$/.exec(href);
  if (!m) return null;
  const item = SITE_POOL.find((entry) => entry.path === m[1] && (entry.kind === "culture" || entry.kind === "grow"));
  return item ? item.ref : null;
}

// Dec. 15, 2026 (Sean): a story card for one of our own long-form pieces shows that piece's byline,
// so a card for a piece by Sean reads "By Sean". Every other story card shows the house byline for its date:
// "By Hunter S. Post" from Dec. 16, 2026, "By T.S. Post" before that.
function storyCardByline(story) {
  const piece = ownPieceFor(story);
  return piece && piece.byline ? piece.byline : houseByline(story.date);
}

function renderContinuation(story, piece, prefix) {
  const withIds = withHeadingIds(piece.body);
  const blocks = withIds.blocks;
  // Show the first two paragraphs of the full piece, then fold the rest.
  let paragraphsSeen = 0;
  let split = blocks.length;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (typeof b === "string" || (b && b.type === "p") || (b && !b.type && b.html)) paragraphsSeen++;
    if (paragraphsSeen >= 2) { split = i + 1; break; }
  }
  // The full piece's own spot art (section art, added Dec. 23, 2026) rides along on the story page too. Art the story already
  // shows in its own lead (same file) is skipped so nothing appears twice. Stat callouts and pull quotes stay with the story.
  const storyArt = new Set((story.inArticleArt || []).map((art) => art.src));
  const pieceArt = (piece.inArticleArt || []).filter((art) => !storyArt.has(art.src));
  const artAfter = new Map();
  pieceArt.forEach((art) => artAfter.set(art.afterParagraph, (artAfter.get(art.afterParagraph) || "") + renderS1Art(art, prefix)));
  let proseSeen = 0;
  const rendered = blocks.map((block) => {
    let html = renderColumnBlock(block, prefix);
    if (isProseBlock(block)) {
      proseSeen++;
      if (artAfter.has(proseSeen)) html += artAfter.get(proseSeen);
    }
    return html;
  });
  const head = rendered.slice(0, split).join("\n");
  const tail = rendered.slice(split).join("\n") + renderS1ArtCredits({ inArticleArt: pieceArt });
  const sameHero = story.image && piece.image && story.image.image === piece.image.image;
  const pieceHero = !sameHero && piece.image ? renderHero(piece.image, prefix) : "";
  const bylineNote = piece.byline && !HOUSE_BYLINES.has(piece.byline) ? `<p class="cont-byline">By ${esc(piece.byline)}</p>` : "";
  const sources = piece.sources && piece.sources.length
    ? `<h3>Sources</h3><ul>${piece.sources.map((source) => renderColumnSource(source)).join("")}</ul>`
    : "";
  const id = `cont-${esc(piece.slug)}`;
  return `<section class="cont" data-continue aria-label="The full story">
      ${pieceHero}${bylineNote}
      ${renderToc(withIds.toc)}
      <div class="cont-body">
      ${head}
      <div class="cont-rest" id="${id}">
      ${tail}
      </div>
      </div>
      <div class="cont-actions">
        <button type="button" class="keep-btn" aria-expanded="false" aria-controls="${id}">Keep reading</button>
      </div>
      <div class="cont-sources">
      ${sources}
      </div>
    </section>`;
}

function renderStoryArticle(story, prefix, all = []) {
  const href = story.path || storyPath(story);
  const updated = story.updated
    ? ` · Updated <time datetime="${esc(story.updated)}">${esc(formatLong(story.updated))}</time>`
    : "";
  const clock = renderClock(story.clock);
  const extra = alsoHtml(story.also, { lead: false });
  const words = storyReadWords(story);
  const piece = ownPieceFor(story);
  const extras = buildS1Extras(story, prefix);
  const accent = story.accentPhrase || (piece && piece.accentPhrase);
  const opener = renderS1Opener({ crumbs: renderBreadcrumbs(articleTrail("story", story.headline, story.categoryClass), prefix), kicker: story.category, headline: story.headline, accent, image: story.image, prefix });
  return `<main id="top" class="wrap s1">${renderProgressBar()}${opener}<div class="s1-in">${withGameRail(`<article class="column s1-body">
    ${renderS1Figcap(story.image)}
    <p class="dek s1-dek">${inline(story.dek)}</p>
    <p class="byline s1-by">By ${esc(storyCardByline(story))} · ${esc(story.published)}${updated}</p>
    ${renderMetaRow(words, renderTopicChips(href, prefix))}
    <div class="article-body s1-prose">
      ${renderStonerLanguage(story.stonerLanguage ? story : piece)}${s1Paragraphs(story.body, extras)}
      ${piece ? "" : storyLinkHtml(story.link)}
      ${extra}${clock}
    </div>
    ${renderS1ArtCredits(story)}
    ${piece ? renderContinuation(story, piece, prefix) : ""}
    ${shareLink(prefix, href, story.headline)}
    ${renderArticleCta(prefix)}
    ${renderRelated(story, all, prefix)}
  </article>`, prefix, href)}</div>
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
      words: wordCount(`${article.title} ${article.dek} ${blocksText(article.body)}`),
      section: SECTIONS[columnSection(article)].name,
      keywords: article.tags,
    }),
  }) + breadcrumbLd(articleTrail(article.path.startsWith("/grow/") ? "grow" : "culture", article.title, article.categoryClass), article.path);
}

function renderAbout(prefix) {
  const hero = renderSectionHero({
    slug: "about", prefix, kicker: "Newsroom",
    kickerSub: "Published by BurnsChronik Studios · Temecula, CA",
    titleHtml: "About <em>The Post</em>",
    subtitle: "Independent daily cannabis journalism, SoCal culture, and first-hand reviews for adults 21+.",
    sharePath: "/about/", shareTitle: "About The Stoner Post",
  });
  const disc = renderSectionDisclosure({
    label: "Editorial independence, 21+ policy & press kit",
    bodyHtml: '<p>Published daily for adults 21+ with linked primary sources. Weekly Burn scores, product reviews, and news coverage are never for sale. Clearly labeled sponsorships help fund The Stoner Post. See our <a href="' + esc((prefix || "") + "editorial-policy/") + '">Editorial &amp; Ethics Policy</a>, <a href="' + esc((prefix || "") + "media-kit/") + '">Press Kit</a>, and <a href="' + esc((prefix || "") + "contact/") + '">Contact</a> page.</p>',
  });
  return `<main id="top" class="wb">${hero}${disc}<div class="wrap wb-sub-body" id="about"><article class="column">
    <p class="dek">${esc(POSITIONING_LINE).replace("The Stoner Post", BRAND_TM)}</p>
    <p>The Stoner Post is published by BurnsChronik Studios in Temecula, California. Our slogan is ${esc(SLOGAN)}. It launched in December 2026.</p>
    <p>The Stoner Post covers US cannabis news: policy, legalization, business, science, and culture. It also covers licensed dispensary deals in Southern California, munchies, grow tips, culture and lifestyle, and pop culture.</p>
    <h3>Masthead</h3>
    <p>Sean Burns, Publisher &amp; Editor.</p>
    <h3>On the ground</h3>
    <p>The Stoner Post shows up. We go to Southern California cannabis events and write about them firsthand: live coverage, interviews with growers, brands, and personalities, taste tests, and hands-on reviews by Publisher &amp; Editor Sean Burns. If it is worth the drive, we are there with a notebook, not a press release.</p>
    <p>The weekly column is <a href="${esc((prefix || "") + "reviews/")}">The Weekly Burn</a>.</p>
    <h3>Editorial standards</h3>
    <ul>
      <li>Every story links its real source. We summarize and link. We never copy articles.</li>
      <li>Cannabis deals come from licensed California retailers only. Glass and head shop deals list accessories only, from legal storefronts, and are not cannabis sales. Each one shows the date we checked it and the expiry.</li>
      <li>No sales. No medical claims. Adults 21 and older only.</li>
      <li>New articles are bylined Hunter S. Post. Pieces published before Dec. 16, 2026 keep the T.S. Post byline, and pieces Sean writes are bylined Sean.</li>
      <li>Corrections are made openly. Email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a>.</li>
    </ul>
    <p>Read the full <a href="${esc((prefix || "") + "editorial-policy/")}">Editorial and Ethics Policy</a>. Event organizers and PR teams: see the <a href="${esc((prefix || "") + "media-kit/")}">Press Kit</a>.</p>
    <h3>Contact</h3>
    <p>News tips and corrections: <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a></p>
    <p>Business and brands: ${businessEmailLink()}. Press line: ${pressPhoneLink()}</p>
    ${shareLink(prefix, "/about/", "About The Stoner Post")}
  </article></div>${renderSectionCreditFoot()}</main>`;
}

function renderAdvertise(prefix) {
  const p = prefix || "";
  const hero = renderSectionHero({
    slug: "advertise", prefix, kicker: "Advertise With Us · 21+",
    kickerSub: "Media kit for brands and retailers nationwide",
    titleHtml: "Reach <em>21+ Cannabis Readers</em> Across the United States",
    titleSmall: true,
    subtitle: "The Stoner Post™ is a daily online cannabis magazine for adults 21+. We cover national and world cannabis news, 50-state laws, grow, culture, gear reviews, and more. We're based in Southern California, and licensed dispensaries in Southern California and Las Vegas can advertise with us.",
    sharePath: "/advertise/", shareTitle: "Advertise With The Stoner Post",
  });
  const disc = renderSectionDisclosure({
    label: "Rates, audience snapshot & 21+ policy",
    bodyHtml: '<p>We keep rates and audience numbers current, so they live in a rate card we send by email instead of on this page. Write to <a href="mailto:info@thestonerpost.com?subject=Advertising%20Inquiry%20%E2%80%94%20The%20Stoner%20Post">info@thestonerpost.com</a> for the current rate card and audience snapshot. Every paid placement is labeled Sponsored. Adults 21+ only.</p>',
  });
  const options = [
    ["01", "Newsletter Sponsor", "A clearly labeled sponsor slot inside our daily email brief."],
    ["02", "Featured Deals Placement", "A highlighted deal or drop from a licensed dispensary in Southern California or Las Vegas. Head shops, smoke shops and gear brands can run Featured Deals too."],
    ["03", "Site Display Sponsorship", "Direct banner placement on thestonerpost.com for licensed dispensaries in Southern California and Las Vegas, plus head shops, smoke shops and gear brands."],
    ["04", "Monthly Giveaway Co-Sponsor", "For brands that do not hold a cannabis license: accessories, glass, vaporizers, grow gear, merch, and lifestyle. Be the featured brand partner on a 21+ reader giveaway, alongside your prize gear. No cannabis licensee may co-sponsor our giveaways, including a licensee that sells accessories, glass, vaporizers, or merch. Prizes from a co-sponsor cannot include cannabis or cannabis products."],
  ];
  const cards = options.map(([n, title, body]) => '<li class="adv-card"><span class="adv-num" aria-hidden="true">' + n + '</span><h3>' + title + '</h3><p>' + body + '</p><span class="adv-tag">Labeled Sponsored</span></li>').join("\n      ");
  const mail = "mailto:info@thestonerpost.com?subject=Advertising%20Inquiry%20%E2%80%94%20The%20Stoner%20Post";
  return '<main id="top" class="wb adv">' + hero + disc
    + '<div class="wrap adv-body">'
    + '<section class="adv-sec" aria-labelledby="adv-options"><div class="wb-sec-label"><h2 id="adv-options">Sponsorship Options</h2><i></i><em>Four ways in</em></div>'
    + '<ul class="adv-grid">\n      ' + cards + '\n    </ul>'
    + '<p class="adv-rates">Pricing depends on the placement and the run. Email <a href="' + mail + '">info@thestonerpost.com</a> and we will send the current rate card and audience snapshot.</p></section>'
    + '<section class="adv-wall" aria-labelledby="adv-wall-h"><p class="adv-kicker">Editorial Independence</p><h2 id="adv-wall-h">Our Editorial Wall</h2>'
    + '<ul><li>Every ad is clearly labeled <strong>Sponsored</strong>.</li>'
    + '<li>Editorial coverage and Weekly Burn reviews and scores are never for sale.</li>'
    + '<li>Sponsors get zero say in our reporting or our ratings.</li>'
    + '<li>Clearly labeled sponsorships, including Featured Deals, help fund The Stoner Post.</li></ul>'
    + '<p class="adv-wall-foot">Paying us buys a labeled ad. It does not buy a good word. Read our <a href="' + esc(p + "editorial-policy/") + '">Editorial and Ethics Policy</a>.</p></section>'
    + '<section class="adv-sec adv-elig" aria-labelledby="adv-elig-h"><div class="wb-sec-label"><h2 id="adv-elig-h">Who Can Advertise</h2><i></i><em>21+ only</em></div>'
    + '<div class="adv-elig-grid">'
    + '<div class="adv-elig-card"><h3>Licensed cannabis brands and retailers</h3><p>Featured Deals and banners are open to licensed dispensaries in Southern California and Las Vegas, plus head shops, smoke shops and gear brands. We also accept ads from licensed cannabis brands, delivery services and lounges in states where cannabis is legal. California cannabis advertisers show their active DCC license number on the ad. We verify that license with the <a href="https://search.cannabis.ca.gov/" rel="noopener" target="_blank">DCC license search</a> before the ad runs. Nevada cannabis advertisers must hold an active Nevada cannabis license. We can show their license info on the ad.</p></div>'
    + '<div class="adv-elig-card"><h3>Head shops, smoke shops and gear brands</h3><p>Head shops and smoke shops are welcome, as are accessory, glass, vaporizer, grow-supply, merch, and lifestyle brands from anywhere in the U.S., except seed sellers and brands selling intoxicating hemp or hemp-derived THC products. Grow-supply ads may not offer cannabis seeds.</p></div>'
    + '</div>'
    + '<ul class="adv-no"><li><strong>Adults 21+ only.</strong> The Stoner Post is for adults 21 and older.</li><li><strong>No unlicensed operators.</strong></li><li><strong>No medical claims.</strong></li><li><strong>No seed sellers. No intoxicating hemp or hemp-derived THC products.</strong></li></ul><p class="adv-compliance">Our age check and audience snapshot are not reliable, up-to-date audience composition data under California Business &amp; Professions Code § 26151(b); licensed California advertisers remain responsible for their own compliance before an ad runs.</p></section>'
    + '<section class="adv-cta" aria-labelledby="adv-cta-h"><p class="adv-kicker">Get in touch</p><h2 id="adv-cta-h">Ask for the rate card</h2>'
    + '<p>Email us and include your brand or dispensary name, your state cannabis license number if you have one, and which placement you are interested in. We will send our current rate card.</p>'
    + '<a class="adv-btn" href="' + mail + '">Email info@thestonerpost.com</a>'
    + '<p class="adv-cta-mail">Or write to <a href="' + mail + '">info@thestonerpost.com</a></p></section>'
    + '</div>' + renderSectionCreditFoot() + '</main>';
}

function renderMediaKit(prefix, data = {}) {
  const p = prefix || "";
  const home = esc(p + "#newsletter");
  const policy = esc(p + "editorial-policy/");
  const { reviews = [], culture = [], grow = [], stories = [] } = data;
  const link = (href, text) => `<li><a href="${esc(href)}">${inline(text)}</a></li>`;
  const reviewLinks = reviews.slice(0, 3).map((r) => `<li><a href="${esc(p + String(r.path || reviewPath(r)).replace(/^\//, ""))}">${inline(r.title)}</a> <span class="muted">By ${esc(String(r.byline).replace(/,\s*Publisher.*$/, ""))} · ${esc(formatLong(r.date))}</span></li>`).join("\n      ");
  const deskLinks = [...culture, ...grow].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 4).map((a) => `<li><a href="${esc(p + String(a.path).replace(/^\//, ""))}">${inline(a.title)}</a> <span class="muted">By ${esc(a.byline)} · ${esc(formatLong(a.date))}</span></li>`).join("\n      ");
  const deskSlugs = new Set([...culture, ...grow].map((a) => a.slug));
  const newsLinks = stories.filter((st) => !deskSlugs.has(st.slug)).slice(0, 3).map((st) => `<li><a href="${esc(storyHref(st, p))}">${inline(st.headline)}</a> <span class="muted">By ${esc(storyCardByline(st))} · ${esc(formatLong(st.date))}</span></li>`).join("\n      ");
  return `<main id="top" class="wrap"><article class="column">
    <h2>Press Kit</h2>
    <p class="dek">For event organizers, PR teams, and brands. The Stoner Post is a daily cannabis magazine for adults 21 and older.</p>
    <p class="kit-downloads"><a class="btn" href="${esc(p + "press/the-stoner-post-media-one-pager.pdf")}" download>Download the media one-pager (PDF)</a></p>
    <h3>About the outlet</h3>
    <p>The Stoner Post is a daily 21+ cannabis magazine from BurnsChronik Studios in Temecula, California. A new edition goes out every day by 8 AM Pacific. We cover US cannabis news, licensed Southern California dispensary deals, munchies, home-grow tips, culture and lifestyle, and pop culture. We summarize and link to our sources, we buy the cannabis we review, and we go to events in person for interviews, taste tests, and firsthand reviews.</p>
    <dl class="kit-facts">
      <div><dt>Outlet</dt><dd>The Stoner Post, <a href="https://thestonerpost.com">thestonerpost.com</a></dd></div>
      <div><dt>Published by</dt><dd>BurnsChronik Studios, Temecula, CA</dd></div>
      <div><dt>Publisher &amp; Editor</dt><dd>Sean Burns</dd></div>
      <div><dt>Press contact</dt><dd>Sean Burns, ${businessEmailLink()} · Press line: ${pressPhoneLink()}</dd></div>
      <div><dt>Tips and corrections</dt><dd><a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a></dd></div>
      <div><dt>Launched</dt><dd>December 2026</dd></div>
      <div><dt>Frequency</dt><dd>A new edition every day by 8 AM Pacific</dd></div>
      <div><dt>Audience</dt><dd>Adults 21+ only</dd></div>
      <div><dt>Social</dt><dd>X <a href="https://x.com/TheStonerPost" rel="noopener" target="_blank">@TheStonerPost</a></dd></div>
      <div><dt>Newsletter</dt><dd><a href="${home}">Sign up on the homepage</a></dd></div>
    </dl>
    <h3>Masthead</h3>
    <ul>
      <li><strong>Sean Burns</strong>, Publisher &amp; Editor. Writes the coverage and the reviews. <a href="mailto:sean@thestonerpost.com">sean@thestonerpost.com</a></li>
    </ul>
    <p>New articles are bylined Hunter S. Post (pieces published before Dec. 16, 2026 keep the T.S. Post byline), and pieces Sean writes are bylined Sean. Sean is responsible for everything we publish.</p>
    <h3>Coverage areas</h3>
    <ul>
      <li>US cannabis policy, legalization, business, and science</li>
      <li>Southern California licensed dispensary deals, each with the date we checked it and its expiry</li>
      <li>Munchies, home-grow tips, culture and lifestyle, and pop culture</li>
      <li><a href="${esc(p + "reviews/")}">The Weekly Burn</a>, first-hand product reviews by Sean Burns</li>
      <li>Live event coverage, interviews, and taste tests</li>
    </ul>
    <h3>Recent coverage</h3>
    ${reviewLinks ? `<p><strong>Bylined reviews</strong></p>\n    <ul>\n      ${reviewLinks}\n    </ul>` : ""}
    ${deskLinks ? `<p><strong>From our desks</strong></p>\n    <ul>\n      ${deskLinks}\n    </ul>` : ""}
    ${newsLinks ? `<p><strong>Latest news</strong></p>\n    <ul>\n      ${newsLinks}\n    </ul>` : ""}
    <h3>Event coverage and press credentials</h3>
    <p>The Stoner Post attends and covers cannabis events in person, Southern California first, plus select national shows. We can send a signed assignment letter on letterhead that names who is covering your event and what we plan to publish. If we receive a complimentary pass or hospitality, we say so in our coverage. Media invites, credential forms, and interview requests are welcome at <a href="mailto:sean@thestonerpost.com">sean@thestonerpost.com</a>.</p>
    <h3>Editorial standards</h3>
    <p>We are independent, we disclose free products in the review itself, we buy cannabis at licensed shops, and we publish corrections openly. Adults 21+ only, with no sales and no medical claims. Read the full <a href="${policy}">Editorial and Ethics Policy</a>.</p>
    <h3>Logo</h3>
    <p>Use the logo to identify The Stoner Post in your coverage or event listings. Please do not alter it.</p>
    <ul>
      <li><a href="${esc(p + "press/the-stoner-post-logo-512.png")}" download>Round logo, PNG, 512 x 512</a></li>
      <li><a href="${esc(p + "images/wordmark-compact-on-light.svg")}" download>Wordmark for light backgrounds, SVG</a></li>
      <li><a href="${esc(p + "images/wordmark-compact-on-dark.svg")}" download>Wordmark for dark backgrounds, SVG</a></li>
    </ul>
    ${shareLink(prefix, "/media-kit/", "The Stoner Post Press Kit")}
  </article></main>`;
}

function renderEditorialPolicy(prefix) {
  const p = prefix || "";
  return `<main id="top" class="wrap"><article class="column">
    <h2>Editorial and Ethics Policy</h2>
    <p class="dek">How The Stoner Post™ decides what to publish, how we handle free products, and what we do when we get something wrong. Adults 21 and older.</p>
    <h3>Independence</h3>
    <ul>
      <li>Brands, retailers, and sponsors cannot buy, approve, or preview our coverage. A review is never promised to anyone.</li>
      <li>Weekly Burn scores, product reviews, and editorial and news coverage are never for sale. Advertisers and sponsors get zero say in our reporting or our ratings.</li>
      <li>Clearly labeled sponsorships help fund The Stoner Post, including Featured Deals, newsletter sponsorships, site display sponsorships, and giveaway co-sponsorships. Giveaway co-sponsorships are open only to brands that do not hold a cannabis license. No cannabis licensee may co-sponsor a giveaway, including a licensee that sells accessories, glass, or merch.</li>
      <li>Any paid placement is clearly labeled "Sponsored" wherever it appears. Every California cannabis advertiser, and every retailer in a SoCal Deals placement, must hold an active California DCC license, and we verify it.</li>
      <li>Cannabis deals come from licensed California retailers only. Glass and head shop deals list accessories only, from legal storefronts, and are not cannabis sales. Each one shows the date we checked it and its expiry.</li>
      <li>House ads for BurnsChronik Studios games and apps are labeled as coming from our studio.</li>
      <li>Sean Burns, Publisher &amp; Editor, is responsible for everything we publish.</li>
    </ul>
    <h3>Sourcing</h3>
    <ul>
      <li>Every news item links its real source. We summarize in our own words and link. We do not copy articles.</li>
      <li>We attribute facts to their source, and we say when a claim comes from a press release or a company.</li>
      <li>Art is original or licensed, and we credit photos. A file photo is labeled as one.</li>
    </ul>
    <h3>Free products and disclosure</h3>
    <ul>
      <li><strong>Cannabis.</strong> California licensees cannot give cannabis products to media, so we buy cannabis products at licensed California shops and say so. Our reviews name the shop where we bought the product.</li>
      <li><strong>Non-cannabis items.</strong> We may accept loaned or free non-cannabis items, such as gear, apparel, or food, for review. When we do, the disclosure appears in the review itself, near the claims it relates to, as the FTC's Endorsement Guides (16 CFR 255.5) call for. It is never only on this page.</li>
      <li><strong>Events.</strong> If we receive a complimentary pass, travel, or hospitality, we say so in our coverage.</li>
      <li>Free or loaned items do not earn a brand a good review, a review at all, or a say in what we write.</li>
    </ul>
    <h3>21+ and what we do not do</h3>
    <ul>
      <li>The Stoner Post is for adults 21 and older.</li>
      <li>We do not sell cannabis, and we do not publish anything that facilitates illegal activity.</li>
      <li>No medical claims. Nothing here is medical advice or a recommendation to use cannabis. A review is one person's session, not a lab result.</li>
      <li>Giveaways follow posted official rules and require no purchase. Some giveaways may ask for simple actions on X, like following or reposting, but every giveaway also offers a free way to enter that doesn't require any social media account, at equal odds.</li>
    </ul>
    <h3>Corrections</h3>
    <ul>
      <li>If we get a fact wrong, we fix it quickly and add a dated correction note to the story. We do not quietly change what a story said.</li>
      <li>To report an error, email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a> with the link and what is wrong. Please include a source if you have one.</li>
      <li>We update stories when the facts change, and we show the date they were updated.</li>
    </ul>
    <h3>Questions</h3>
    <p>Press and brand questions: ${businessEmailLink()}. Press line: ${pressPhoneLink()}. Tips and corrections: <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a>. See also the <a href="${esc(p + "about/")}">About page</a> and the <a href="${esc(p + "media-kit/")}">Press Kit</a>.</p>
    <p class="muted">Last updated December 2026.</p>
    ${shareLink(prefix, "/editorial-policy/", "The Stoner Post Editorial and Ethics Policy")}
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
    <p>Effective December 5, 2026. We will post any change on this page and update this date.</p>
    <p>The Stoner Post is published by BurnsChronik Studios. You do not need an account to read it. We do not sell cannabis, and we do not sell anything else here.</p>
    <h3>What we collect and who handles it</h3>
    <p>Newsletter: your email address, handled by Kit (kit.com). Photos, grows and review pitches: your name or credit, email, city, caption and any photo you attach, sent by our form to The Stoner Post's email inbox (processed by Cloudflare and our email provider). Visits: Cloudflare Web Analytics, which uses no cookies; and, after you confirm you are 21 or older, an X (X Corp.) advertising pixel that measures whether ads on X led you here. Like any web request, the pixel tells X your IP address and browser and device details, which pages you view on this site, and cookie or similar identifiers; X may match that to your X account and may use it for its own advertising and to improve its ad systems, under X's privacy policy. We do not sell your information for money. We send visit data to Cloudflare to count visits and to X to measure our advertising.</p>
    <h3>Giveaway entries</h3>
    <p>Entering through the giveaway form collects your email address and your state, and, if you choose to add it, your X handle (your public @username). We use the X handle only to match your public reply on X to your entry for the optional Reply Bonus. By entering, you confirm you are 21 or older and a legal resident of an eligible state. The form is run by Kit (kit.com), and entering adds you to The Stoner Post newsletter. You can unsubscribe from any email and stay entered. If you enter by email instead, we receive the name, age, state and email address you send to <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a>. Email entries are not added to the newsletter. We do not collect, save or use the handles of people you tag in a reply. For the optional bonus entries, we check public X activity by hand. If you win, we ask to see a government photo ID so we can confirm your age and your shipping address. We look at it and do not keep a copy. We use all of this only to run the giveaway, pick and verify the winner and ship the prize. We do not sell it. Email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a> to see, correct or delete it.</p>
    <p>For the New Year's 2027 Giveaway, the site form collects your email address and state and adds you to our newsletter through Kit. An optional X handle entered on that form is not used to decide entries in this giveaway.${NEW_YEAR.C.entryVersion === "B" ? " If you enter on X, we record your X handle and your comment on the giveaway post and check that you followed @TheStonerPost and liked and reposted the post. We use this to confirm your entry and contact you if you win. Entering on X does not add you to the newsletter." : ""} For the optional newsletter bonus, we match your confirmed newsletter email address to your base entry, using the X handle or entry email address you send us if needed. We share a winner's identity only after verifying that the winner is 21 or older and receiving their written consent.</p>
    <h3>Visits</h3>
    <p>${VISIT_NOTE} The X (X Corp.) advertising pixel loads only after you pass the 21+ check, and not at all if your browser sends a Global Privacy Control or Do Not Track signal. It may set cookies or use similar identifiers, and X may collect information about your online activities over time and across different websites. Read <a href="https://x.com/en/privacy" rel="noopener" target="_blank">X's privacy policy</a>. The newsletter form is provided by Kit.</p>
    <h3>Photos and grows you send</h3>
    <p>Picture of the Week and Submit your grow are forms on this site. What you type, and the photo you attach, is emailed to The Stoner Post. A person reads it. We do not put that photo or those details into an account, because there are no accounts.</p>
    <h3>Review submissions</h3>
    <p>If you send a pitch from the Reviews page, that form is emailed to The Stoner Post. A person reads it. A photo is optional. There are no accounts, and sending one is not a promise of a review or a score.</p>
    <h3>Newsletter</h3>
    <p>Signups are handled by Kit (kit.com), which stores your email to send the newsletter. Read <a href="https://kit.com/privacy" rel="noopener" target="_blank">Kit's privacy policy</a>. You can unsubscribe from any email.</p>
    <h3>Do Not Track and Global Privacy Control</h3>
    <p>We honor both for advertising: if your browser sends a Do Not Track or Global Privacy Control signal, we do not load the X advertising pixel. Cloudflare Web Analytics does not use cookies and is not changed by those signals. Other parties may collect information about your online activities over time and across different websites when you use this site: X, through its pixel, and Kit, if you use the signup form, which may load Kit's scripts. See Kit's privacy policy.</p>
    <h3>Your choices</h3>
    <p>You can turn off X's personalized (tailored) advertising by following <a href="https://help.x.com/safety-and-security/privacy-controls-for-tailored-ads" rel="noopener" target="_blank">X's instructions</a> or in <a href="https://x.com/settings/account/personalization" rel="noopener" target="_blank">X's personalization settings</a> (you may need an X account). You can also turn on Global Privacy Control, or block or clear cookies and third-party scripts, in your browser. Email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a> to see, correct or delete what you sent us. You can unsubscribe from the newsletter from any email.</p>
    <h3>Ads</h3>
    <p>The Stoner Post shows house ads for games and apps from BurnsChronik Studios, the publisher of this site. The house-ad links are ordinary links to the studio site or an official store page, and they do not use tracking pixels, cookies, or third-party ad code of their own. The X advertising pixel described under Visits loads on every page after the 21+ check, including pages that show these ads.</p>
    <p>We may also run ads for The Stoner Post on X. If we do, those ads are measured with the X pixel.</p>
    <p>Ads may show later through the Mantis Ad Network. Mantis ads are not on the site now. This section will be updated before any Mantis ads go live.</p>
    <h3>Contact</h3>
    <p>Questions about this page, a correction, or something you sent us: email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a>.</p>
    ${shareLink(prefix, "/privacy/", "The Stoner Post Privacy")}
  </article></main>`;
}


function encURI(value) {
  return encodeURIComponent(value);
}

function renderNewYearGiveaway(prefix) {
  const p = prefix || "";
  const rules = esc(p + "giveaway/rules/");
  const privacy = esc(p + "privacy/");
  const NY = NEW_YEAR;
  const closeAt = Date.parse(NY.C.dates.end) + 60000 - new Date(NY.C.dates.end).getUTCSeconds() * 1000;
  const xEntry = NY.C.entryVersion === "B" ? ("<h3>Enter on X</h3>\n<p>Find the official New Year's 2027 Giveaway post on <a href=\"" + esc(NY.C.xPostUrl) + "\" rel=\"noopener\" target=\"_blank\">@TheStonerPost on X</a>.</p>\n<ol class=\"giveaway-steps\">\n<li>Follow @TheStonerPost</li>\n<li>Like the post</li>\n<li>Repost</li>\n<li>Comment “Happy New Year!”</li>\n<li id=\"newsletter-bonus\"><a href=\"#newsletter-signup\">Bonus entry: join the newsletter</a></li>\n</ol>\n<p>Steps 1 through 4 earn one base entry per person and per account, no matter how many comments you leave. We'll disqualify anyone who enters with duplicate or bot accounts. Everyone entering on X must follow X's rules. Step 5 is optional and earns one bonus entry.</p>\n" + ("<aside class=\"signup signup-home\" id=\"newsletter-signup\" aria-label=\"Newsletter bonus entry\">\n<h3>Bonus entry: join the newsletter</h3>\n<p>Joining is free and optional. Sign up here and confirm your email before entries close to get one bonus entry. You'll need a base entry too. That's two entries at most per person, and you keep them if you unsubscribe later.</p>\n" + KIT_SIGNUP + "\n<p>Entered on X? Email <a href=\"" + esc(NY.BONUS_MAILTO) + "\">" + esc(NY.EMAIL) + "</a> from the address you used for the newsletter, with the subject “" + esc(NY.BONUS_SUBJECT) + "” and your X handle, so we can match your entries. If you enter by email, you can add “Yes, add me to The Stoner Post newsletter” to that same email and confirm through Kit instead.</p>\n<p class=\"signup-note\">21+ only. <a href=\"" + privacy + "\">See our Privacy page.</a></p>\n</aside>") + "<h3>Enter without X</h3>") : "";
  return "<main id=\"top\" class=\"wrap giveaway\">\n    <p class=\"kicker\">New Year's 2027 Giveaway · Adults 21+ · Free to enter</p>\n    <h1>" +
    (esc(NY.C.title)) +
    "</h1>\n    <p class=\"dek\">We're starting the new year by giving away " +
    (esc(NY.PRIZE)) +
    ". One winner takes the whole pack.</p>\n    <p class=\"giveaway-cta\"><a class=\"btn\" href=\"#enter\">Enter free</a> <a class=\"btn alt\" href=\"" +
    (rules) +
    "\">Official Rules</a></p>\n    " + ("<figure class=\"giveaway-hero\"><picture><source media=\"(max-width: 640px)\" srcset=\"" + esc(p + "images/giveaway/new-year-2027-og-1600x900-v2.jpg") + "\" width=\"1600\" height=\"900\"><img src=\"" + esc(p + "images/giveaway/new-year-2027-hero-2000x720-v2.webp") + "\" srcset=\"" + esc(p + "images/giveaway/new-year-2027-hero-1000x360-v2.webp") + " 1000w, " + esc(p + "images/giveaway/new-year-2027-hero-2000x720-v2.webp") + " 2000w\" sizes=\"(max-width: 760px) 100vw, 720px\" alt=\"New Year’s 2027 Giveaway from The Stoner Post. Photos of the Retro Green G Pen Dash II and the G Pen grinder. Adults 21+.\" width=\"2000\" height=\"720\" fetchpriority=\"high\" decoding=\"async\"></picture><figcaption>Photos from our G Pen reviews, combined into one image. The winner gets one G Pen Dash II with the items listed below.</figcaption></figure>") + "\n    <div class=\"giveaway-progress\" aria-label=\"Giveaway dates\">\n      <p class=\"count\">Entries close " +
    (esc(NY.END)) +
    "</p>\n      <p class=\"note\">Entries open on " +
    (esc(NY.START)) +
    ". We'll draw the winner at random by " +
    (esc(NY.DRAW)) +
    ".</p>\n    </div>\n    <h2>The prize</h2>\n    <div class=\"giveaway-prizes\"><article><h3>One prize pack</h3>\n      <ul><li>G Pen Dash II dry herb vaporizer in Retro Green</li><li>One G Pen grinder</li><li>Royal Queen rolling papers and filter tips</li><li>Assorted stickers</li></ul>\n      <p>" +
    (esc(NY.DISCLOSURE)) +
    "</p></article></div>\n    <p>There's no cannabis in the pack. We ship the G Pen Dash II new in its retail packaging via USPS Priority Mail with Adult Signature Required. The rest of the prize pack ships by USPS, UPS or FedEx with adult signature required.</p>\n    <h2>Who can enter</h2>\n    <p class=\"npn\">" +
    (esc(NY.NPN)) +
    "</p>\n    <p>" +
    (esc(NY.ELIGIBILITY)) +
    "</p>\n    <p>You get one base entry, plus one bonus entry if you join our newsletter. Before we ship, we check the winner's ID to confirm they're 21 or older and live in an eligible state or DC. We keep the winner's name private unless the verified winner gives us written consent to share it.</p>\n    <section id=\"enter\" aria-label=\"Giveaway entry\">\n      <h2>How to enter</h2>\n      <div id=\"giveaway-open\">\n        " +
    (xEntry) +
    "\n        <aside class=\"signup signup-home\" aria-label=\"Giveaway entry form\">\n          <p>Anyone eligible in the 24 states listed above or the District of Columbia can enter with this form. Fill it out and confirm your email. Entering this way adds you to The Stoner Post newsletter, so confirming your email gives you your base entry and the newsletter bonus entry. You can unsubscribe anytime and keep your entries.</p>\n          " +
    (GIVEAWAY_KIT_SIGNUP) +
    "\n          <p class=\"signup-note\">Enter your state (or DC) on the form. By entering you confirm you are 21 or older and a legal resident of one of the 24 states listed above or the District of Columbia. Only entries submitted and confirmed during this giveaway's entry period count. <a href=\"" +
    (privacy) +
    "\">See our Privacy page.</a></p>\n        </aside>\n        <p>Don't want the newsletter? Any eligible resident of the 24 states listed above or the District of Columbia can email us instead. Email <a href=\"" +
    (esc(NY.MAILTO)) +
    "\">" +
    (esc(NY.EMAIL)) +
    "</a> with the subject “" +
    (esc(NY.ENTRY_SUBJECT)) +
    "” and your full name, age and state of residence. Email entries aren't added to the newsletter.</p>\n        <p>Every entry has the same chance of winning, whichever way you enter. If you use more than one base entry method, we count only one base entry.</p>\n      " + (NY.C.entryVersion === "A" ? ("<aside class=\"signup signup-home\" id=\"newsletter-signup\" aria-label=\"Newsletter bonus entry\">\n<h3>Bonus entry: join the newsletter</h3>\n<p>Joining is free and optional. Sign up here and confirm your email before entries close to get one bonus entry. You'll need a base entry too. That's two entries at most per person, and you keep them if you unsubscribe later.</p>\n" + KIT_SIGNUP + "\n<p>Entered on X? Email <a href=\"" + esc(NY.BONUS_MAILTO) + "\">" + esc(NY.EMAIL) + "</a> from the address you used for the newsletter, with the subject “" + esc(NY.BONUS_SUBJECT) + "” and your X handle, so we can match your entries. If you enter by email, you can add “Yes, add me to The Stoner Post newsletter” to that same email and confirm through Kit instead.</p>\n<p class=\"signup-note\">21+ only. <a href=\"" + privacy + "\">See our Privacy page.</a></p>\n</aside>") : "") + "</div>\n      <p id=\"giveaway-ended\" hidden>Entries for the New Year's 2027 Giveaway are closed.</p>\n    </section>\n    <p><a href=\"" +
    (rules) +
    "\">Read the Official Rules</a> for every entry method, the drawing, verification and shipping.</p>\n    <h2>Past giveaways</h2>\n    <p><a href=\"" +
    (esc(p + 'giveaway/christmas-2026/')) +
    "\">Christmas Giveaway 2026</a> is closed. Entries in that giveaway don't carry over.</p>\n    <p>Questions about the giveaway? Contact us at <a href=\"mailto:tips@thestonerpost.com\">tips@thestonerpost.com</a>.</p>\n    <p class=\"fineprint\">Sponsor: BurnsChronik Studios, Temecula, California, publisher of The Stoner Post. Not sponsored, endorsed or administered by X (Twitter), Instagram, Facebook, Meta or Kit. Official Rules apply.</p>\n</main>\n<script>(function(){if(Date.now()>=" +
    (closeAt) +
    "){document.getElementById(\"giveaway-open\").hidden=true;document.getElementById(\"giveaway-ended\").hidden=false;}})();</script>";
}

function renderNewYearGiveawayRules(prefix) {
  const p = prefix || "";
  const page = esc(p + "giveaway/");
  const sections = NEW_YEAR.rules().map((sec, i) => (sec.entry ? '<section id="entry-method">' : "") + "<h2>" + (i + 1) + ". " + esc(sec.h) + "</h2>\n" + sec.p.map((t) => "<p>" + t.replaceAll("{{PAGE}}", NEW_YEAR.URL_PAGE) + "</p>").join("\n") + (sec.entry ? "</section>" : "")).join("\n");
  return "<main id=\"top\" class=\"wrap giveaway-rules\">\n<p class=\"rules-back\"><a href=\"" +
    (page) +
    "\">&larr; Back to the giveaway</a></p>\n<h1>Official Rules</h1>\n<p class=\"rules-amendment\">" + esc(NEW_YEAR.C.rulesAmendment) + "</p>\n<p class=\"lede\">" +
    (esc(NEW_YEAR.C.title)) +
    "</p>\n<p class=\"rules-npn\">" +
    (esc(NEW_YEAR.NPN)) +
    "</p>\n" +
    (sections) +
    "\n<p>Looking for the <a href=\"" +
    (esc(p + 'giveaway/christmas-2026/rules/')) +
    "\">Christmas Giveaway 2026 official rules</a>? They're saved with that past giveaway.</p>\n<p class=\"rules-back\"><a href=\"" +
    (page) +
    "\">&larr; Back to the giveaway</a></p>\n</main>";
}

function renderArchivedChristmasGiveaway(prefix) {
  // Closed state for Monday, Dec. 28, 2026. Official Rules Section 11 (Publicity): no winner name, handle, city or state.
  const rules = esc((prefix || "") + "giveaway/christmas-2026/rules/");
  const privacy = esc((prefix || "") + "privacy/");
  return `<main id="top" class="wrap giveaway giveaway-closed">
    <p class="kicker">Christmas Giveaway 2026 · Adults 21+ · Closed</p>
    <h1>That's a wrap: the Christmas Giveaway is closed.</h1>
    <p class="dek">Entries closed Dec. 24. One winner was randomly drawn and has been notified by email. Check your inbox (and spam folder) if you entered. Thanks to everyone who tossed their name in the hat.</p>
    <p><a href="${esc((prefix || "") + "giveaway/")}">See the New Year's 2027 Giveaway</a>.</p>
    <p class="giveaway-cta"><a class="btn" href="#newsletter">Join the newsletter</a> <a class="btn alt" href="${rules}">Official Rules</a></p>
    <figure class="giveaway-hero"><img src="${esc((prefix || "") + GIVEAWAY_ART.hero1200)}" srcset="${esc((prefix || "") + GIVEAWAY_ART.hero600)} 600w, ${esc((prefix || "") + GIVEAWAY_ART.hero1200)} 1200w" sizes="(max-width: 760px) 100vw, 720px" alt="${esc(GIVEAWAY_ART.alt)}" width="1200" height="630" fetchpriority="high" decoding="async"><figcaption>Prize images are illustrations; actual items may vary in appearance.</figcaption></figure>
    <div class="giveaway-progress giveaway-status" aria-label="Giveaway status">
      <p class="count"><span class="giveaway-closed-chip">Closed</span> Winner drawn and notified</p>
      <p class="note">The Christmas Giveaway 2026 is closed, and nobody can enter anymore. The winner was picked in a random drawing and has been notified by email. Check your email if you entered. Under our Official Rules, we only share a winner's details with that winner's written OK, so we're keeping names off this page.</p>
    </div>
    <h2>The prize</h2>
    <div class="giveaway-prizes">
      <article>
        <h3>One prize pack</h3>
        <p>Gallant Gravity, Royal Queen Seeds papers, filter tips and grinder, plus Kanha and Stoner Post stickers. Prize provided free by Gallant; The Stoner Post was not paid. Approximate retail values and every detail are in the <a href="${rules}">Official Rules</a>.</p>
      </article>
    </div>
    <p>The prize pack includes no cannabis. It ships by private carrier with adult signature required, so the winner will need photo ID that shows they are 21 or older.</p>
    <h2>How it ran</h2>
    <p class="npn">${esc(XMAS.NPN)}</p>
    <p>Entries opened ${esc(XMAS.GA.startDisplay)} and closed ${esc(XMAS.GA.close)}, or earlier if @TheStonerPost reached 1,500 followers on X. The drawing was set for December 28, 2026. The full entry terms, eligibility and winner rules stay posted in the <a href="${rules}">Official Rules</a>.</p>
    <aside class="signup signup-home" id="newsletter" aria-label="Newsletter signup">
      <h2>Want in on the next one?</h2>
      <p>Missed this one, or just curious how it shook out? Join The Stoner Post newsletter. We'll send the day's stories and let you know when the next giveaway opens. Signing up now does not enter you in the Christmas Giveaway, which is closed.</p>
      ${KIT_SIGNUP}
      <p class="signup-note">21+ only. Unsubscribe anytime. <a href="${privacy}">See our Privacy page.</a></p>
    </aside>
    <p>Questions about the giveaway? Email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a>. <a href="${rules}">Read the Official Rules</a> for the drawing, winner notice, shipping and the full entry terms.</p>
    <p class="fineprint">Sponsor: BurnsChronik Studios, Temecula, California, publisher of The Stoner Post. Not sponsored, endorsed or administered by X, Instagram, Meta or Kit. Official Rules apply.</p>
  </main>`;
}

function renderArchivedChristmasGiveawayRules(prefix) {
  const page = esc((prefix || "") + "giveaway/christmas-2026/");
  const sections = XMAS.RULES.map((sec, i) => "<h2>" + (sec.n || String(i >= 6 ? i : i + 1)) + ". " + esc(sec.h) + "</h2>\n" + sec.p.map((p) => "<p>" + p.replaceAll("{{PAGE}}", XMAS.URL_PAGE) + "</p>").join("\n")).join("\n");
  return `<main id="top" class="wrap giveaway-rules">
    <p class="rules-back"><a href="${page}">&larr; Back to the giveaway</a></p>
    <h1>Official Rules</h1>
    <p class="lede">The Stoner Post™ Christmas Giveaway</p>
    <p class="rules-change">This giveaway is closed. These are its archived Official Rules. For the current giveaway, see <a href="${esc((prefix || "") + "giveaway/")}">the New Year's 2027 Giveaway</a>.</p>
    <p class="rules-change">${XMAS.CHANGE_NOTE}</p>
    <p class="rules-npn">${esc(XMAS.NPN)}</p>
    ${sections}
    <p class="rules-back"><a href="${page}">&larr; Back to the giveaway</a></p>
  </main>`;
}

function renderContact(prefix) {
  return `<main id="top" class="wrap"><article class="column">
    <h2>Contact</h2>
    <p class="dek">How to reach The Stoner Post. The Stoner Post is for adults 21 and older.</p>
    <p>The Stoner Post is published by BurnsChronik Studios in Temecula, California.</p>
    <h3>News tips and corrections</h3>
    <p>Email <a href="mailto:tips@thestonerpost.com">tips@thestonerpost.com</a>.</p>
    <h3>Business</h3>
    <p>Business inquiries, events, and brands: email <a href="mailto:sean@thestonerpost.com">sean@thestonerpost.com</a>.</p>
    <p>We don't sell cannabis. Nothing here is medical advice.</p>
    ${shareLink(prefix, "/contact/", "Contact The Stoner Post")}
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
      author: storyCardByline(story),
      content: String(story.body || "").split(/\n+/).filter((para) => plain(para)).map((para) =>
      /\]\(|<a\s+href=/i.test(para) ? { html: absoluteFeedLinks(storyRichText(para)) } : plain(para)
    ),
      image: story.image && story.image.og ? { url: `${ORIGIN}/${story.image.og}`, type: "image/jpeg", length: (() => { try { return fs.statSync(path.join(ROOT, "assets", story.image.og)).size; } catch (e) { return 0; } })() } : null,
    });
  });
  for (const review of reviews) {
    items.push({
      title: review.title,
      link: `${ORIGIN}${review.path}`,
      date: review.date,
      description: review.dek,
      author: review.reader_review ? "Reader review, edited by The Stoner Post" : "Sean, Publisher & Editor",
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
      <title>${xmlEscape((typeof item.title === "string" ? item.title.replace(/\*([^*]+)\*/g, "$1") : item.title))}</title>
      <link>${xmlEscape(item.link)}</link>
      <guid isPermaLink="true">${xmlEscape(item.link)}</guid>
      <pubDate>${rfc822(item.date)}</pubDate>
      <description>${xmlEscape(plain(item.description))}</description>
      <dc:creator>${xmlEscape(item.author)}</dc:creator>${item.content && item.content.length ? `
      <content:encoded><![CDATA[${(item.image ? `<p><img src="${item.image.url}" alt="${xmlEscape(plain(item.title))}" width="1200" height="630"></p>` : "") + item.content.map((para) => (typeof para === "object" ? `<p>${para.html.replace(/\]\]>/g, "]]]]><![CDATA[>")}</p>` : `<p>${para.replace(/\]\]>/g, "]]&gt;").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`)).join("")}<p><a href="${item.link}">Read the full story on The Stoner Post</a></p>]]></content:encoded>` : ""}${item.image ? `
      <enclosure url="${xmlEscape(item.image.url)}" length="${item.image.length || 0}" type="${item.image.type}"/>` : ""}
    </item>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>The Stoner Post</title>
    <link>${ORIGIN}/</link>
    <atom:link href="${ORIGIN}/feed.xml" rel="self" type="application/rss+xml"/>
    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub"/>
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
    return `${subject}${c.author} / ${c.source}, ${c.license}${cropNote(c.license)}`;
  }).join("; ");
}

function stripMdLinks(text) {
  return String(text).replace(new RegExp(MD_LINK_PATTERN, "g"), (whole, label) => label);
}

function absoluteFeedLinks(html) {
  return String(html).replace(/<a class="body-link" href="\//g, `<a class="body-link" href="${ORIGIN}/`);
}

function feedBodyPlain(body) {
  if (!body) return "";
  if (typeof body === "string") return plain(stripMdLinks(body));
  if (!Array.isArray(body)) return "";
  return body.map((block) => {
    if (typeof block === "string") return plain(stripMdLinks(block));
    if (block && typeof block.html === "string") return plain(stripMdLinks(block.html.replace(/<[^>]+>/g, " ")));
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
  for (const also of [].concat(story.also || [])) {
    const prefix = also.prefix ? `${esc(also.prefix)} ` : "";
    parts.push(`<p>${prefix}${extLink(also.href, also.label)}</p>`);
  }
  parts.push(`<p>${esc(FEED_NOTICE_21)}</p>`);
  return {
    title: story.headline,
    link: `${ORIGIN}${story.path || storyPath(story)}`,
    date: story.updated || story.date,
    description: feedExcerpt(story.dek, story.body),
    author: storyCardByline(story),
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
  parts.push(renderColumnBlocks(article.body, `${ORIGIN}/`));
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
    : (review.byline || "Sean, Publisher & Editor");
  const parts = [];
  const figure = feedFigure(image, review.title);
  if (figure) parts.push(figure);
  if (review.dek) parts.push(`<p><em>${esc(review.dek)}</em></p>`);
  if (review.disclosure) parts.push(`<p>${esc(review.disclosure)}</p>`);
  parts.push(`<p>${esc(review.notice_21 || REVIEW_NOTICE)}</p>`);
  if (review.product) parts.push(renderFacts(review.product, review.category));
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
      <title>${xmlEscape((typeof item.title === "string" ? item.title.replace(/\*([^*]+)\*/g, "$1") : item.title))}</title>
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
    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub"/>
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

function sitemapEntries({ editions, culture, grow, stories = [], reviews = [], strain, recipe, pastRecipes = [], potw, showArchive }) {
  const latest = editions[0].date;
  const columnDate = (articles) => (articles[0] ? articles[0].date : latest);
  const strainDate = `${strain.month}-01` > latest ? `${strain.month}-01` : latest;
  const entries = [
    ["/", latest],
    ["/news/", latest],
    ["/reviews/", reviews[0] ? reviews[0].date : latest],
    ["/glass/", Object.values(glassHubItems({ reviews, culture, grow, stories })).flat().map((item) => item.date).sort().pop() || latest],
    ["/gear/", Object.values(gearHubItems({ reviews, culture, grow, stories })).flat().map((item) => item.date).sort().pop() || latest],
    ["/pop-culture/", stories.some((story) => story.categoryClass === "pop") ? stories.find((story) => story.categoryClass === "pop").date : latest],
    ["/deals/", latest],
    ["/munchies/", latest],
    ...(EXTRAS.events ? [["/local-vibe/", (EXTRAS.events.updated > latest ? EXTRAS.events.updated : latest)]] : []),
    ["/culture/", (latestCultureLifestyle(culture, stories) || { date: latest }).date],
    ["/grow/", columnDate(grow)],
    ["/strains/", strainDate],
    ["/recipes/", recipe.weekOf],
    ...pastRecipes.map((past) => [`/recipes/${past.slug}/`, past.weekOf]),
    ["/photos/", potw.weekOf],
    ...(fs.existsSync(path.join(ROOT, "content", "state-laws.json")) ? [["/state-laws/", JSON.parse(fs.readFileSync(path.join(ROOT, "content", "state-laws.json"), "utf8")).checked]] : []),
    ["/about/", latest],
    ["/media-kit/", latest],
    ["/advertise/", latest],
    ["/editorial-policy/", latest],
    ["/privacy/", latest],
    ["/contact/", latest],
    ["/guide/", latest],
    ...(WORLD ? [["/around-the-world/", WORLD.data.date > latest ? latest : WORLD.data.date]] : []),
    ["/giveaway/", latest],
    ["/giveaway/rules/", latest],
    ["/giveaway/christmas-2026/", latest],
    ["/giveaway/christmas-2026/rules/", latest],
  ];
  if (TOPIC_HUBS.size) {
    entries.push(["/topics/", latest]);
    for (const topic of TOPICS) if (TOPIC_HUBS.has(topic.slug)) entries.push([`/topics/${topic.slug}/`, latest]);
  }
  for (const edition of editions) entries.push([`/editions/${edition.date}/`, edition.date]);
  for (const article of culture) entries.push([article.path, article.date]);
  for (const article of grow) entries.push([article.path, article.date]);
  for (const story of stories) {
    if (ownPieceFor(story)) continue; // canonical points at the full piece, which is listed on its own
    entries.push([story.path || storyPath(story), story.updated || story.date]);
  }
  for (const review of reviews) entries.push([review.path, review.date]);
  if (showArchive) entries.push(["/archive/", latest]);
  return entries;
}

function renderSitemap(entries) {
  const rows = entries.map(([url, lastmod]) => `  <url><loc>${xmlEscape(ORIGIN + url)}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

function renderNewsSitemap(stories, latestDate, features = []) {
  const cutoff = new Date(`${latestDate}T12:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - 1);
  const cutoffIso = cutoff.toISOString().slice(0, 10);
  // A news summary that points at our own full piece is not the canonical page, so it stays out; the full piece goes
  // in instead (SEO, Dec. 14, 2026: features such as the day's lead were missing from Google News).
  const recent = [
    ...stories.filter((story) => story.date >= cutoffIso && !ownPieceFor(story)).map((story) => ({ path: story.path || storyPath(story), date: story.date, headline: story.headline })),
    ...features.filter((piece) => piece.date >= cutoffIso).map((piece) => ({ path: piece.path, date: piece.date, headline: piece.title })),
  ];
  const rows = recent.map((story) => `  <url>
    <loc>${xmlEscape(ORIGIN + story.path)}</loc>
    <news:news>
      <news:publication><news:name>The Stoner Post</news:name><news:language>en</news:language></news:publication>
      <news:publication_date>${publishedStamp(story.date)}</news:publication_date>
      <news:title>${xmlEscape(plain(story.headline))}</news:title>
    </news:news>
  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${rows}\n</urlset>\n`;
}

// ---------- Cannabis Around the World (Dec. 17, 2026) ----------
// Sean, Dec. 16, 2026, 8:19 AM PT: "Start a cannabis around the world page feature different strains from around the world,
// odd how different countries what they have, how their laws are, etc. Have an interactive map, click on country or province
// and the laws." Content lives in content/around-the-world.json (so the house style lint covers it). Map shapes come from
// scripts/data/world-geo.json, built by scripts/make-world-map.js from Natural Earth (public domain). No tiles, no map service.
const WORLD_STATUSES = ["sales", "grow", "tolerated", "varies", "illegal"];
const WORLD_ZOOMS = [
  ["world", "World", null],
  ["na", "N. America", ["USA", "MEX", "CAN", "JAM", "CUB", "GTM"]],
  ["sa", "S. America", ["BRA", "ARG", "CHL", "COL", "VEN", "PER", "URY"]],
  ["eu", "Europe", ["ESP", "PRT", "IRL", "GBR", "DEU", "POL", "ITA", "GRC", "MLT", "CZE", "NLD", "DNK"]],
  ["af", "Africa", ["MAR", "EGY", "ZAF", "SEN", "SOM", "MDG", "TUN"]],
  ["as", "Asia", ["JPN", "THA", "SGP", "IND", "CHN", "AFG", "PAK", "IDN", "PHL", "TUR"]],
  ["oc", "Oceania", ["AUS", "NZL", "PNG"]],
];
const WORLD_DOTS = ["MLT", "LUX", "SGP"]; // too small to tap at world scale, so they get a dot
let WORLD = null;

// Box of a country's biggest piece (mainland), so islands across the date line don't stretch a zoom box.
function pathBox(d) {
  let best = null;
  for (const part of d.split("M").filter(Boolean)) {
    let x = 0, y = 0, minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const re = /([Ml])\s*(-?[\d.]+)[ ,]?(-?[\d.]+)/g;
    let m;
    const seg = "M" + part;
    while ((m = re.exec(seg))) {
      const a = parseFloat(m[2]), b = parseFloat(m[3]);
      if (m[1] === "M") { x = a; y = b; } else { x += a; y += b; }
      minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
    const box = [minX, minY, maxX, maxY];
    if (!best || (box[2] - box[0]) * (box[3] - box[1]) > (best[2] - best[0]) * (best[3] - best[1])) best = box;
  }
  return best;
}

function validateWorldSource(src, where) {
  only(src, ["title", "publisher", "url", "published"], where);
  str(src, "title", where);
  str(src, "publisher", where);
  httpsUrl(str(src, "url", where), where + ".url");
  if (src.published !== undefined && !/^\d{4}-\d{2}(-\d{2})?$/.test(src.published)) fail(where + ".published must be YYYY-MM or YYYY-MM-DD");
}

function worldProblemsFor(data, geo) {
  const problems = [];
  const ids = new Set(geo.world.items.map((c) => c.id));
  const p = (msg) => problems.push(msg);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.checked || "")) p("checked must be YYYY-MM-DD");
  if (data.byline !== houseByline(data.date)) p("byline must be " + houseByline(data.date));
  for (const key of WORLD_STATUSES) if (!data.statuses || !data.statuses[key]) p("statuses." + key + " is missing");
  const seen = new Set();
  for (const c of data.countries || []) {
    const at = "countries." + c.iso;
    if (!ids.has(c.iso)) p(at + ": no map shape with that code");
    if (seen.has(c.iso)) p(at + ": listed twice");
    seen.add(c.iso);
    if (!WORLD_STATUSES.includes(c.status)) p(at + ": unknown status " + c.status);
    if (!Array.isArray(c.sources) || !c.sources.length) p(at + ": needs at least one source");
    if (!Array.isArray(c.rules) || !c.rules.length) p(at + ": needs rules");
    if (c.regions) {
      const reg = geo.regions[c.regionsKey];
      if (!reg) p(at + ": no region map " + c.regionsKey);
      const codes = new Set(reg ? reg.items.map((r) => r.id) : []);
      for (const r of c.regions) {
        if (!codes.has(r.code)) p(at + "." + r.code + ": no region shape");
        if (!Array.isArray(r.sources) || !r.sources.length) p(at + "." + r.code + ": needs a source");
      }
    }
    for (const s of c.strains || []) if (!(data.strains || []).some((x) => x.id === s)) p(at + ": unknown strain " + s);
  }
  for (const s of data.strains || []) {
    if (!s.source || !s.source.url) p("strains." + s.id + ": needs a source");
    for (const iso of s.iso || []) if (!ids.has(iso)) p("strains." + s.id + ": no map shape " + iso);
  }
  for (const o of data.strainOnly || []) if (seen.has(o.iso)) p("strainOnly." + o.iso + " also has a checked entry");
  return problems;
}

function loadWorld() {
  const file = path.join(ROOT, "content", "around-the-world.json");
  if (!fs.existsSync(file)) return null;
  const data = readJson(file);
  const geo = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "data", "world-geo.json"), "utf8"));
  for (const c of data.countries) {
    (c.sources || []).forEach((s, i) => validateWorldSource(s, "around-the-world.json countries." + c.iso + ".sources[" + i + "]"));
    for (const r of c.regions || []) r.sources.forEach((s, i) => validateWorldSource(s, "around-the-world.json countries." + c.iso + "." + r.code + ".sources[" + i + "]"));
  }
  for (const s of data.strains) validateWorldSource(s.source, "around-the-world.json strains." + s.id + ".source");
  const problems = worldProblemsFor(data, geo);
  if (problems.length) fail("content/around-the-world.json:\n  " + problems.join("\n  "));
  WORLD = { data, geo };
  return WORLD;
}

function worldDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
  return d ? months[m - 1] + " " + d + ", " + y : months[m - 1] + " " + y;
}

function renderWorldSources(sources, checked) {
  return '<p class="w-src-h">Sources, checked ' + esc(worldDate(checked)) + '</p><ul class="w-src">' + sources.map((s) =>
    '<li><a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.title) + '</a> <span class="muted">' + esc(s.publisher) + (s.published ? ", " + esc(worldDate(s.published)) : "") + "</span></li>").join("") + "</ul>";
}

function renderWorldRegions(c, geo, checked) {
  const reg = geo.regions[c.regionsKey];
  const byCode = new Map(c.regions.map((r) => [r.code, r]));
  const shapes = reg.items.map((it) => {
    const r = byCode.get(it.id);
    return r
      ? '<path class="r on-' + c.status + '" d="' + it.d + '" data-reg="' + esc(it.id) + '" tabindex="0" role="button" aria-label="' + esc(r.name) + '"><title>' + esc(r.name) + "</title></path>"
      : '<path class="r r-none" d="' + it.d + '" data-reg="' + esc(it.id) + '"><title>' + esc(it.name) + ": not checked yet</title></path>";
  }).join("");
  const missing = reg.items.filter((it) => !byCode.has(it.id)).map((it) => it.name);
  const options = c.regions.slice().sort((a, b) => a.name.localeCompare(b.name)).map((r) => '<option value="' + esc(r.code) + '">' + esc(r.name) + "</option>").join("")
    + missing.map((n) => '<option value="" disabled>' + esc(n) + " (not checked yet)</option>").join("");
  const blocks = c.regions.map((r) => '<div class="w-reg" data-reg="' + esc(r.code) + '"><h4>' + esc(r.name) + '</h4><p class="w-reg-sum">' + esc(r.summary) + '</p><ul class="w-rules">' + r.rules.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" + renderWorldSources(r.sources, checked) + "</div>").join("");
  const none = missing.length ? '<p class="muted w-reg-missing">Not checked yet: ' + esc(missing.join(", ")) + ".</p>" : "";
  return '<div class="w-regions" data-key="' + esc(c.regionsKey) + '"><p class="w-reg-h">Rules change by ' + esc(c.regionLabel) + ". Tap one on the map or pick it from the list.</p>"
    + '<svg class="w-reg-map" viewBox="' + reg.viewBox + '" role="group" aria-label="Map of ' + esc(c.name) + ' by ' + esc(c.regionLabel) + '">' + shapes + "</svg>"
    + '<label class="w-reg-pick-l">Pick a ' + esc(c.regionLabel) + ' <select class="w-reg-pick"><option value="">Choose one</option>' + options + "</select></label>"
    + '<div class="w-reg-list">' + blocks + "</div>" + none + "</div>";
}

function renderWorldBody(c, data, geo) {
  const st = data.statuses[c.status];
  const strains = (c.strains || []).map((id) => data.strains.find((s) => s.id === id));
  const strainLine = strains.length ? '<p class="w-strains">Born here: ' + strains.map((s) => '<a href="#strain-' + esc(s.id) + '">' + esc(s.name) + "</a>").join(", ") + "</p>" : "";
  return '<div class="w-body" data-iso="' + esc(c.iso) + '">'
    + '<p class="w-status"><span class="w-chip s-' + esc(c.status) + '">' + esc(st.label) + "</span></p>"
    + '<p class="w-head">' + esc(c.headline) + "</p>"
    + '<ul class="w-rules">' + c.rules.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>"
    + (c.odd ? '<p class="w-odd"><span class="w-odd-k">Only here</span> ' + esc(c.odd) + "</p>" : "")
    + (c.regions ? renderWorldRegions(c, geo, data.checked) : "")
    + strainLine
    + renderWorldSources(c.sources, data.checked)
    + "</div>";
}

function renderWorldStrainOnlyBody(o, data) {
  const strains = data.strains.filter((s) => s.iso.includes(o.iso));
  return '<div class="w-body" data-iso="' + esc(o.iso) + '"><p class="w-status"><span class="w-chip s-none">Laws not checked yet</span></p>'
    + "<p class=\"w-head\">We haven't checked " + esc(o.name) + "'s cannabis laws yet, so we won't guess. It's on the map for its famous strains.</p>"
    + '<p class="w-strains">Born here: ' + strains.map((s) => '<a href="#strain-' + esc(s.id) + '">' + esc(s.name) + "</a>").join(", ") + "</p></div>";
}

function renderWorldMapSvg(data, geo) {
  const checked = new Map(data.countries.map((c) => [c.iso, c]));
  const strainOnly = new Map(data.strainOnly.map((o) => [o.iso, o]));
  const items = geo.world.items.slice().sort((a, b) => {
    const ka = checked.has(a.id) || strainOnly.has(a.id) ? 1 : 0, kb = checked.has(b.id) || strainOnly.has(b.id) ? 1 : 0;
    return ka - kb || a.name.localeCompare(b.name);
  });
  const shapes = items.map((it) => {
    const c = checked.get(it.id), o = strainOnly.get(it.id);
    if (c) return '<path class="c s-' + c.status + '" d="' + it.d + '" data-iso="' + it.id + '" tabindex="0" role="button" aria-label="' + esc(c.name + ", " + data.statuses[c.status].label) + '"><title>' + esc(c.name) + "</title></path>";
    if (o) return '<path class="c s-none s-strain" d="' + it.d + '" data-iso="' + it.id + '" tabindex="0" role="button" aria-label="' + esc(o.name + ", laws not checked yet") + '"><title>' + esc(o.name) + "</title></path>";
    return '<path class="c s-none" d="' + it.d + '" data-iso="' + it.id + '" data-name="' + esc(it.name) + '"><title>' + esc(it.name) + "</title></path>";
  }).join("");
  const dots = WORLD_DOTS.map((iso) => {
    const it = geo.world.items.find((x) => x.id === iso);
    const c = checked.get(iso);
    return it && c ? '<circle class="dot s-' + c.status + '" cx="' + it.lx + '" cy="' + it.ly + '" r="3.2" data-iso="' + iso + '" aria-hidden="true"></circle>' : "";
  }).join("");
  return '<svg class="wm-svg" id="wm-svg" viewBox="' + geo.world.viewBox + '" data-world="' + geo.world.viewBox + '" role="group" aria-label="World map. Countries with a checked entry can be selected with Tab and Enter.">' + shapes + dots + "</svg>";
}

function worldZoomBoxes(geo) {
  const box = new Map(geo.world.items.map((it) => [it.id, pathBox(it.d)]));
  return WORLD_ZOOMS.map(([key, label, isos]) => {
    if (!isos) return [key, label, geo.world.viewBox];
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const iso of isos) {
      const b = box.get(iso);
      if (!b) continue;
      x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
    }
    const pad = 6;
    return [key, label, [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2].map((n) => Math.round(n)).join(" ")];
  });
}

function renderWorldPage(prefix) {
  const { data, geo } = WORLD;
  const byRegion = new Map();
  const listed = data.countries.map((c) => ({ c, body: renderWorldBody(c, data, geo) }))
    .concat(data.strainOnly.map((o) => ({ c: { iso: o.iso, name: o.name, region: o.region || ({ AFG: "Asia", PAK: "Asia", MWI: "Africa" })[o.iso] || "Elsewhere", status: "none", headline: "Laws not checked yet. On the map for its strains." }, body: renderWorldStrainOnlyBody(o, data) })));
  for (const item of listed) {
    if (!byRegion.has(item.c.region)) byRegion.set(item.c.region, []);
    byRegion.get(item.c.region).push(item);
  }
  const regionOrder = ["North America", "Caribbean", "South America", "Europe", "Africa", "Asia", "Oceania", "Elsewhere"];
  const list = regionOrder.filter((r) => byRegion.has(r)).map((r) => '<div class="w-group"><h3>' + esc(r) + "</h3>" + byRegion.get(r).sort((a, b) => a.c.name.localeCompare(b.c.name)).map(({ c, body }) =>
    '<details class="w-entry" id="c-' + c.iso.toLowerCase() + '" data-iso="' + c.iso + '" data-name="' + esc(c.name.toLowerCase()) + '"><summary><span class="w-name">' + esc(c.name) + '</span><span class="w-chip s-' + esc(c.status) + '">' + esc(c.status === "none" ? "Not checked" : data.statuses[c.status].label) + '</span><span class="w-sum-head">' + esc(c.headline) + "</span></summary>" + body + "</details>").join("") + "</div>").join("");
  const legend = WORLD_STATUSES.map((k) => '<li><span class="w-sw s-' + k + '"></span><span class="w-lg"><strong>' + esc(data.statuses[k].label) + '</strong><span class="w-lg-b">' + esc(data.statuses[k].blurb) + "</span></span></li>").join("")
    + '<li><span class="w-sw s-none"></span><span class="w-lg"><strong>Not checked yet</strong><span class="w-lg-b">We haven\'t verified it, so we don\'t guess.</span></span></li>';
  const zooms = worldZoomBoxes(geo).map(([key, label, vb], i) => '<button type="button" class="wm-zoom" data-vb="' + vb + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' + esc(label) + "</button>").join("");
  const strainCards = data.strains.map((s) => '<li class="w-strain" id="strain-' + esc(s.id) + '"><h3>' + esc(s.name) + '</h3><p class="w-place">' + esc(s.place) + "</p><p>" + esc(s.blurb) + '</p><p class="w-strain-foot"><a href="' + esc(s.source.url) + '" rel="noopener" target="_blank">' + esc(s.source.publisher) + "</a>, checked " + esc(worldDate(data.checked)) + ' · <a href="#map" data-open="' + esc(s.iso[0]) + '">See it on the map</a></p></li>').join("");
  const odd = data.countries.filter((c) => c.odd).map((c) => '<li><a href="#c-' + c.iso.toLowerCase() + '" data-open="' + c.iso + '"><strong>' + esc(c.name) + ".</strong></a> " + esc(c.odd) + "</li>").join("");
  const checkedCount = data.countries.length;
  const regionCount = data.countries.reduce((n, c) => n + (c.regions ? c.regions.length : 0), 0);
  const toc = [
    ["map", "The map", "Tap a country, get its rules."],
    ["countries", "Find a country", checkedCount + " countries and " + regionCount + " provinces, states and territories, all sourced."],
    ["strains", "Born somewhere", "Landraces and the places they're named for."],
    ["odd", "Only here", "The strangest rule we found in each country."],
    ["method", "How we checked", "Sources, dates and where the map comes from."],
  ];
  const hero = renderSectionHero({
    slug: "world", prefix, kicker: "Global Guide",
    kickerSub: checkedCount + " countries & " + regionCount + " regions · Adults 21+",
    titleHtml: "Around the <em>World</em>", titleSmall: true,
    subtitle: esc(data.dek),
    sharePath: "/around-the-world/", shareTitle: data.title,
  });
  const disc = renderSectionDisclosure({
    label: "Verification date & travel disclaimer",
    bodyHtml: "<p>By " + esc(data.byline) + ' · Laws checked <time datetime="' + esc(data.checked) + '">' + esc(worldDate(data.checked)) + "</time>. For adults 21+. Not legal advice. Always check current national and local laws before traveling.</p>",
  });
  return '<main id="top" class="wb world">' + renderProgressBar() + hero + disc + '<div class="wrap wb-sub-body"><article class="column">'
    + '<nav class="toc" aria-label="In this story"><p class="toc-h">In this story</p><ol>' + toc.map(([id, label, note]) => '<li><a href="#' + id + '">' + esc(label) + '</a><span class="toc-note">' + esc(note) + "</span></li>").join("") + "</ol></nav>"
    + data.intro.map((p) => "<p>" + esc(p) + "</p>").join("")
    + "</article>"
    + '<section class="wm" id="map" aria-labelledby="wm-h"><h2 id="wm-h">The map</h2>'
    + '<div class="wm-zooms" role="group" aria-label="Zoom to a region">' + zooms + "</div>"
    + '<div class="wm-grid"><div class="wm-frame">' + renderWorldMapSvg(data, geo) + '</div>'
    + '<aside class="wm-panel" id="wm-panel" aria-live="polite" tabindex="-1"><div class="wm-empty"><p class="wm-empty-h">Tap a country</p><p>Colored countries have a checked entry. Gray ones we haven\'t checked yet. On a phone, the region buttons zoom in, or use the country list below.</p></div></aside></div>'
    + '<ul class="w-legend">' + legend + "</ul>"
    + '<p class="muted wm-credit">Map shapes: Made with Natural Earth (public domain). Borders are shown for reference only.</p></section>'
    + '<section class="w-list" id="countries" aria-labelledby="wl-h"><h2 id="wl-h">Find a country</h2>'
    + '<label class="w-search-l" for="w-search">Search countries</label><input id="w-search" class="w-search" type="search" placeholder="Try Germany, Thailand or Quebec" autocomplete="off">'
    + '<p class="muted w-search-status" id="w-search-status" aria-live="polite"></p>' + list
    + '<p class="muted">Every other country: laws not checked yet. We\'ll add more as we verify them.</p><p class="w-back"><a href="#map">Back to the map</a></p></section>'
    + '<section class="w-strains-sec" id="strains" aria-labelledby="ws-h"><h2 id="ws-h">Born somewhere: strains with a hometown</h2><ul class="w-strain-grid">' + strainCards + '</ul><p class="w-back"><a href="#map">Back to the map</a></p></section>'
    + '<section class="w-odd-sec column" id="odd" aria-labelledby="wo-h"><h2 id="wo-h">Only here</h2><ul>' + odd + "</ul></section>"
    + '<section class="column w-method" id="method" aria-labelledby="wh-h"><h2 id="wh-h">How we checked</h2>' + data.method.map((p) => "<p>" + esc(p) + "</p>").join("") + "</section></div>"
    + renderSectionCreditFoot()
    + "<script>" + WORLD_JS + "<\/script></main>";
}

const WORLD_JS = '(function(){'
  + 'var svg=document.getElementById("wm-svg"),panel=document.getElementById("wm-panel");if(!svg||!panel)return;'
  + 'var empty=panel.innerHTML,last=null,narrow=window.matchMedia("(max-width: 899px)");function mastH(){var m=document.querySelector(".mast");if(!m)return 0;var r=m.getBoundingClientRect();return getComputedStyle(m).position==="sticky"||getComputedStyle(m).position==="fixed"?Math.max(0,r.bottom):0;}function setMast(){var m=document.querySelector(".mast");document.documentElement.style.setProperty("--wm-mast",(m?m.offsetHeight:0)+"px");}setMast();window.addEventListener("resize",setMast);'
  + 'function entry(iso){return document.getElementById("c-"+iso.toLowerCase());}'
  + 'function mark(iso){svg.querySelectorAll(".on").forEach(function(e){e.classList.remove("on")});if(iso)svg.querySelectorAll("[data-iso=\\""+iso+"\\"]").forEach(function(e){e.classList.add("on")});}'
  + 'function show(iso,src){var e=entry(iso),h="";last=src||null;mark(iso);'
  + 'if(e){var b=e.querySelector(".w-body").cloneNode(true);h="<div class=\\"wm-top\\"><h3>"+e.querySelector(".w-name").textContent+"</h3><button type=\\"button\\" class=\\"wm-close\\" aria-label=\\"Close\\">Close</button></div>";panel.innerHTML=h;b.querySelectorAll(".w-regions").forEach(function(x){delete x.dataset.ready;x.classList.remove("js")});panel.appendChild(b);initRegions(panel);}'
  + 'else{var p=svg.querySelector("[data-iso=\\""+iso+"\\"]"),n=p?p.getAttribute("data-name"):iso;panel.innerHTML="<div class=\\"wm-top\\"><h3></h3><button type=\\"button\\" class=\\"wm-close\\" aria-label=\\"Close\\">Close</button></div><p class=\\"w-status\\"><span class=\\"w-chip s-none\\">Laws not checked yet</span></p><p class=\\"w-head\\">We haven\'t checked these laws yet, so we won\'t guess.</p>";panel.querySelector("h3").textContent=n;}'
  + 'panel.classList.add("has");if(narrow.matches){var r=panel.getBoundingClientRect(),m=mastH();if(r.top>window.innerHeight*0.6||r.top<m)window.scrollTo({top:r.top+window.scrollY-m-10,behavior:"smooth"});}panel.focus({preventScroll:true});}'
  + 'function close(){panel.innerHTML=empty;panel.classList.remove("has");mark(null);if(last)last.focus();}'
  + 'svg.addEventListener("click",function(ev){var t=ev.target.closest("[data-iso]");if(t)show(t.getAttribute("data-iso"),t.tagName==="circle"?svg.querySelector("path[data-iso=\\""+t.getAttribute("data-iso")+"\\"]"):t);});'
  + 'svg.addEventListener("keydown",function(ev){if((ev.key==="Enter"||ev.key===" ")&&ev.target.getAttribute("data-iso")){ev.preventDefault();show(ev.target.getAttribute("data-iso"),ev.target);}});'
  + 'panel.addEventListener("click",function(ev){if(ev.target.closest(".wm-close"))close();});'
  + 'document.addEventListener("keydown",function(ev){if(ev.key==="Escape"&&panel.classList.contains("has"))close();});'
  + 'document.querySelectorAll(".wm-zoom").forEach(function(b){b.addEventListener("click",function(){svg.setAttribute("viewBox",b.getAttribute("data-vb"));document.querySelectorAll(".wm-zoom").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});svg.classList.toggle("zoomed",b.getAttribute("data-vb")!==svg.getAttribute("data-world"));var z=document.querySelector(".wm-zooms").getBoundingClientRect(),m=mastH();if(z.top<m)window.scrollTo({top:z.top+window.scrollY-m-8,behavior:"smooth"});});});'
  + 'document.querySelectorAll("[data-open]").forEach(function(a){a.addEventListener("click",function(ev){var iso=a.getAttribute("data-open");if(a.getAttribute("href")==="#map"){ev.preventDefault();document.getElementById("map").scrollIntoView({behavior:"smooth"});show(iso,null);}else{var e=entry(iso);if(e)e.open=true;}});});'
  // Province / state pickers, in the list and in the panel copy.
  + 'function pick(box,code){box.querySelectorAll(".w-reg").forEach(function(r){r.hidden=r.getAttribute("data-reg")!==code});box.querySelectorAll(".w-reg-map .r").forEach(function(p){p.classList.toggle("on",p.getAttribute("data-reg")===code)});var s=box.querySelector(".w-reg-pick");if(s&&code)s.value=code;}'
  + 'function initRegions(root){root.querySelectorAll(".w-regions").forEach(function(box){if(box.dataset.ready)return;box.dataset.ready="1";box.classList.add("js");pick(box,"");'
  + 'box.querySelector(".w-reg-pick").addEventListener("change",function(ev){pick(box,ev.target.value)});'
  + 'box.querySelector(".w-reg-map").addEventListener("click",function(ev){var p=ev.target.closest(".r[tabindex]");if(p)pick(box,p.getAttribute("data-reg"));});'
  + 'box.querySelector(".w-reg-map").addEventListener("keydown",function(ev){if((ev.key==="Enter"||ev.key===" ")&&ev.target.getAttribute("tabindex")){ev.preventDefault();pick(box,ev.target.getAttribute("data-reg"));}});});}'
  + 'initRegions(document);'
  // Search: filters the country list, and matches provinces too.
  + 'var q=document.getElementById("w-search"),st=document.getElementById("w-search-status");'
  + 'if(q)q.addEventListener("input",function(){var v=q.value.trim().toLowerCase(),n=0;document.querySelectorAll(".w-entry").forEach(function(e){var hit=!v||e.getAttribute("data-name").indexOf(v)>-1||Array.prototype.some.call(e.querySelectorAll(".w-reg h4"),function(h){return h.textContent.toLowerCase().indexOf(v)>-1});e.hidden=!hit;if(hit)n++;});'
  + 'document.querySelectorAll(".w-group").forEach(function(g){g.hidden=!g.querySelector(".w-entry:not([hidden])")});st.textContent=v?(n?n+(n===1?" country":" countries")+" match.":"No checked country matches. It may not be checked yet."):"";});'
  + 'document.querySelectorAll(".w-entry").forEach(function(e){e.addEventListener("toggle",function(){if(e.open)mark(e.getAttribute("data-iso"));});});'
  + 'var h=location.hash.match(/^#c-([a-z]{3})$/);if(h){var e=entry(h[1]);if(e)e.open=true;}'
  + '})();';

function buildSite({ editions, potw, strain, recipe, pastRecipes = [], culture = [], grow = [], stories = [], reviews = [], outDir }) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  PENDING = PENDING_LAWS.loadPendingLaws(ROOT);
  if (PENDING) {
    const plProblems = PENDING_LAWS.pendingLawProblems(PENDING.data, PENDING.geo);
    if (plProblems.length) fail("Pending laws:\n  " + plProblems.join("\n  "));
  }
  const showArchive = editions.length > 1;
  const latest = editions[0];
  SITE_POOL = buildPool({ stories, culture, grow, reviews });
  const topicHubs = TOPICS
    .map((topic) => ({ topic, items: SITE_POOL.filter((item) => item.kind !== "review" && item.topics.includes(topic)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)) }))
    .filter((hub) => hub.items.length >= 2);
  TOPIC_HUBS = new Set(topicHubs.map((hub) => hub.topic.slug));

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
    // Nested section pages such as /recipes/<slug>/ sit one folder deeper, so their relative links need ../../ (Dec. 15, 2026).
    const prefix = "../".repeat(slug.split("/").length);
    fs.writeFileSync(path.join(dir, "index.html"), pageShell(title, description, `/${slug}/`, prefix, body, showArchive, jsonLd, ogType, ogImage));
  };
  const catalog = stories.length ? stories : editionStories(latest, []);
  const leadLine = (catalog[0] && catalog[0].headline) || latest.topStories.lead.headline;
  writeSection("news", "The Stoner Post News", clip("Cannabis and hemp news for adults 21+ from The Stoner Post: federal and state policy, courts, business and science, newest first, with sources linked."), renderNewsPage(catalog, sectionPrefix, culture));
  const stateLaws = STATE_LAWS.loadStateLaws(ROOT);
  if (stateLaws) {
    const slProblems = STATE_LAWS.stateLawProblems(stateLaws.data, stateLaws.geo);
    if (slProblems.length) fail("State laws map:\n  " + slProblems.join("\n  "));
    const slHero = renderSectionHero({
      slug: "state-laws", prefix: sectionPrefix, kicker: "50-State Tracker",
      kickerSub: "Laws checked " + formatLong(stateLaws.data.checked) + " · Adults 21+",
      titleHtml: "State <em>Laws</em>", subtitle: esc(stateLaws.data.dek),
      sharePath: "/state-laws/", shareTitle: stateLaws.data.title,
    });
    const slDisc = renderSectionDisclosure({
      label: "Legal disclaimer & verification sources",
      bodyHtml: "<p>" + esc(stateLaws.data.legal) + " Adults 21+ only. Compiled by " + esc(stateLaws.data.byline) + " from NCSL, MPP, and state regulators.</p>",
    });
    const slBody = STATE_LAWS.renderStateLawsPage(stateLaws, {
      prefix: sectionPrefix,
      shareHtml: shareLink(sectionPrefix, "/state-laws/", stateLaws.data.title),
      pendingHtml: PENDING ? PENDING_LAWS.sprite(PENDING) + PENDING_LAWS.renderTracker(PENDING) : "",
      jumpHtml: PENDING ? PENDING_LAWS.renderJump(PENDING) : "",
      heroHtml: slHero, disclosureHtml: slDisc, creditFootHtml: renderSectionCreditFoot(),
    }).replace("</main>", "</main>" + partial("state-map.js.html") + (PENDING ? partial("pending-tracker.js.html") : ""));
    writeSection("state-laws", "Where Weed Is Legal: State Cannabis Laws Map | The Stoner Post", clip("Tap your state for its cannabis laws in plain words: adult use, medical, decriminalization, possession and home-grow limits, plus the states keeping their own hemp rules. Adults 21+."), slBody);
  }
  const popStories = catalog.filter((story) => story.categoryClass === "pop");
  writeSection("pop-culture", "The Stoner Post Pop Culture", popStories[0] ? clip(popStories[0].dek) : "Cannabis in mainstream shows, movies, music, and celebrity news.", renderPopCulturePage(catalog, sectionPrefix));
  const mergedLatest = latestCultureLifestyle(culture, catalog);
  writeSection("culture", "The Stoner Post Lifestyle & Culture", clip("Lifestyle & Culture from The Stoner Post: columns, apparel, streetwear, gear, munchies, games and events for adults 21+, newest first."), renderCultureLifestylePage(catalog, culture, sectionPrefix));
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
  const glassGroups = glassHubItems({ reviews, culture, grow, stories });
  writeSection("glass", GLASS_TITLE, GLASS_DESCRIPTION, renderGlassHub(glassGroups, sectionPrefix), glassHubLd(glassGroups));
  const gearGroups = gearHubItems({ reviews, culture, grow, stories });
  writeSection("gear", GEAR_TITLE, GEAR_DESCRIPTION, renderGearHub(gearGroups, sectionPrefix), gearHubLd(gearGroups));
  writeSection("reviews", "The Weekly Burn: Cannabis Reviews by The Stoner Post", clip("The Weekly Burn: first-hand cannabis product and strain reviews by Sean Burns, Publisher & Editor. Purchased or legally grown, disclosed every time. Adults 21+."), renderReviewsIndex(reviews, sectionPrefix));
  for (const review of reviews) {
    const rel = review.path.replace(/^\//, "").replace(/\/$/, "");
    const dir = path.join(outDir, rel);
    fs.mkdirSync(dir, { recursive: true });
    const prefix = "../".repeat(rel.split("/").length);
    fs.writeFileSync(path.join(dir, "index.html"), pageShell(
      `${review.title} · The Stoner Post`,
      review.dek,
      review.path,
      prefix,
      renderReviewArticle(review, prefix),
      showArchive,
      reviewJsonLd(review),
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
      undefined,
      ownPieceFor(story) ? ownPieceFor(story).path : undefined,
    ));
  }
  writeSection("deals", "The Stoner Post SoCal Deals", clip(`Licensed California cannabis retail deals and glass-shop accessory deals, checked ${latest.dateDisplay}. The closest shops to Temecula are in Vista and Wildomar.`), renderDealsPage(editions, sectionPrefix), undefined, undefined, ogImageFor(SITE.sectionImages.deals));
  if (EXTRAS.events) {
    writeSection("local-vibe", "Local Vibe: SoCal Events | The Stoner Post", clip(`Local Vibe: SoCal music, theater, culture and holiday events from Temecula to LA, refreshed weekly. Updated ${formatLong(EXTRAS.events.updated)}. Adults 21+.`), renderVibePage(sectionPrefix), undefined, undefined, SITE.sectionImages["local-vibe"] ? ogImageFor(SITE.sectionImages["local-vibe"]) : undefined);
    // Old URL: Local Events lived at /events/ until Dec. 9, 2026. Keep a redirect stub so no link breaks.
    const eventsDir = path.join(outDir, "events");
    fs.mkdirSync(eventsDir, { recursive: true });
    fs.writeFileSync(path.join(eventsDir, "index.html"), pageShell(
      "Local Vibe: SoCal Events | The Stoner Post",
      "Local Events is now Local Vibe. This page now lives at /local-vibe/.",
      "/local-vibe/",
      sectionPrefix,
      `<main id="top" class="wrap"><section class="sec"><div class="sec-h"><h2>Local Vibe</h2><p>Local Events is now Local Vibe. It now lives at <a href="../local-vibe/">Local Vibe</a>.</p></div></section></main>`,
      showArchive,
      undefined,
      undefined,
      undefined,
      "../local-vibe/",
    ));
  }
  writeSection("munchies", "The Stoner Post Munchies", clip(`National Food Day and snack stops for ${latest.dateDisplay}. Adults 21+.`), renderMunchiesPage(editions, sectionPrefix), undefined, undefined, ogImageFor(SITE.sectionImages.munchies));
  const strainsHero = renderSectionHero({
    slug: "strains", prefix: sectionPrefix, kicker: "Strain Spotlight",
    kickerSub: "Genetics, terpene profiles & picks · Adults 21+",
    titleHtml: "The <em>Strains</em>", subtitle: "Strain of the Month and editorial picks across every issue.",
    sharePath: "/strains/", shareTitle: "The Stoner Post Strains",
  });
  const strainsDisc = renderSectionDisclosure({
    label: "Editorial notice & no medical claims",
    bodyHtml: "<p>Strain notes and editorial picks are for adults 21+ only. Effects vary by batch and person. We don't sell cannabis and make no medical claims.</p>",
  });
  writeSection("strains", "The Stoner Post Strains · " + strain.strain, clip(strain.strain + " is Strain of the Month. " + strain.blurb), '<main id="top" class="wb">' + strainsHero + strainsDisc + '<div class="wrap wb-sub-body">' + renderStrain(strain, sectionPrefix) + editions.map((edition, index) => '<section class="sec"><div class="sec-h"><h2>Picks · ' + esc(edition.dateDisplay) + "</h2></div>" + renderPicks(edition, index === 0 ? "picks" : "picks-" + edition.date) + "</section>").join("") + "</div>" + renderSectionCreditFoot() + "</main>", undefined, undefined, strain.og ? ogImageFor({ og: strain.og.image, alt: strain.og.alt }) : undefined);
  const recipesHero = renderSectionHero({
    slug: "recipes", prefix: sectionPrefix, kicker: "Infused Kitchen",
    kickerSub: "Edibles, infusions & dosing guides · Adults 21+",
    titleHtml: "Infused <em>Recipes</em>", subtitle: "Step-by-step cannabis cooking, infusions, and kitchen notes for adults 21+.",
    sharePath: "/recipes/", shareTitle: recipe.title,
  });
  const recipesDisc = renderSectionDisclosure({
    label: "Dosing & kitchen safety notice",
    bodyHtml: "<p>For adults 21+ only. Start low and go slow with homemade edibles, label every batch clearly, and keep all infused foods locked away from kids and pets. Not medical advice.</p>",
  });
  writeSection("recipes", "The Stoner Post Recipes · " + recipe.title, clip(recipe.intro), '<main id="top" class="wb">' + recipesHero + recipesDisc + '<div class="wrap wb-sub-body">' + renderRecipe(recipe, sectionPrefix) + renderPastRecipes(pastRecipes, sectionPrefix) + "</div>" + renderSectionCreditFoot() + "</main>");
  for (const past of pastRecipes) {
    const pastPrefix = "../../";
    writeSection("recipes/" + past.slug, "The Stoner Post Recipes · " + past.title, clip(past.intro), '<main id="top" class="wrap">' + shareLink(pastPrefix, "/recipes/" + past.slug + "/", past.title) + renderPastRecipePage(past, pastPrefix) + "</main>");
  }
  const photosHero = renderSectionHero({
    slug: "photos", prefix: sectionPrefix, kicker: "Photography",
    kickerSub: "Picture of the Week & visual dispatches · Adults 21+",
    titleHtml: "The <em>Photos</em>", subtitle: "Picture of the Week, curated cannabis photography, and licensed visual dispatches.",
    sharePath: "/photos/", shareTitle: "The Stoner Post Picture of the Week",
  });
  writeSection("photos", "The Stoner Post Photos · " + potw.title, clip(potw.caption), '<main id="top" class="wb">' + photosHero + '<div class="wrap wb-sub-body">' + renderPicture(potw, sectionPrefix) + "</div>" + renderSectionCreditFoot() + "</main>");
  const growIndex = renderColumnIndex(grow, "grow", "Grow", "Weekly home-grow notes from The Stoner Post Grow Desk. Adults 21+ only. Check your state and local law. California allows adults 21+ to grow up to six plants.", sectionPrefix);
  writeSection("grow", "The Stoner Post Grow", grow[0] ? clip(grow[0].dek) : "Weekly Grow Tips from The Stoner Post Grow Desk for adults 21+. Nothing is filed yet.", growIndex.replace('<div class="wrap"><p class="wb-credit wb-credit-foot">', '<div class="wrap wb-form">' + renderGrowForm() + '</div><div class="wrap"><p class="wb-credit wb-credit-foot">'));
  writeSection("about", "About The Stoner Post", POSITIONING_META, renderAbout(sectionPrefix));
  writeSection("advertise", "Advertise With Us · The Stoner Post", "Sponsored Featured Deals and banners for licensed Southern California and Las Vegas dispensaries, plus head shops, smoke shops and gear brands. 21+ only.", renderAdvertise(sectionPrefix));
  writeSection("media-kit", "The Stoner Post Press Kit", "Press kit for event organizers, PR teams, and brands: outlet description, masthead, press contact, coverage areas, recent coverage, and a downloadable media one-pager.", renderMediaKit(sectionPrefix, { reviews, culture, grow, stories }));
  writeSection("editorial-policy", "The Stoner Post Editorial and Ethics Policy", "Independence, sourcing, free-product disclosure, the 21+ policy, no medical claims, and how The Stoner Post handles corrections.", renderEditorialPolicy(sectionPrefix));
  writeSection("privacy", "The Stoner Post Privacy", "How The Stoner Post handles visits, photo and grow submissions, the newsletter, giveaway entries, and ads. Adults 21+. No accounts and no sales.", renderPrivacy(sectionPrefix));
  writeSection("contact", "Contact The Stoner Post", "News tips and corrections go to tips@thestonerpost.com. Business inquiries go to sean@thestonerpost.com. Adults 21+.", renderContact(sectionPrefix));
  writeSection("giveaway", "New Year's 2027 Giveaway", "Win a G Pen Dash II provided by G Pen, plus a grinder, Royal Queen rolling papers and filter tips, and stickers. Free to enter. Adults 21+ in the eligible states listed in the Official Rules and DC. Void where prohibited.", renderNewYearGiveaway(sectionPrefix), undefined, undefined, { url: ORIGIN + "/images/giveaway/new-year-2027-og-1600x900-v2.jpg", alt: "New Year’s 2027 Giveaway from The Stoner Post", width: 1600, height: 900 });
  writeSection("giveaway/rules", "Official Rules · New Year's 2027 Giveaway", "Official Rules for The Stoner Post New Year's 2027 Giveaway. No purchase necessary. Adults 21+ in the eligible states listed in these Official Rules and DC. Void where prohibited.", renderNewYearGiveawayRules("../../"));
  writeSection("giveaway/christmas-2026", "Christmas Giveaway 2026 Closed", "The Christmas Giveaway 2026 is closed. The winner was randomly drawn and notified. Join the newsletter for the next giveaway. Adults 21+.", renderArchivedChristmasGiveaway("../../"), undefined, undefined, { url: ORIGIN + "/" + GIVEAWAY_ART.og, alt: GIVEAWAY_ART.alt, width: 1200, height: 630 });
  writeSection("giveaway/christmas-2026/rules", "Official Rules · Christmas Giveaway 2026", "Archived Official Rules for The Stoner Post Christmas Giveaway 2026. No purchase necessary. Adults 21+.", renderArchivedChristmasGiveawayRules("../../../"));
  if (WORLD) {
    writeSection("around-the-world", "Cannabis Around the World · The Stoner Post", clip(WORLD.data.dek), renderWorldPage(sectionPrefix));
    const worldPage = fs.readFileSync(path.join(outDir, "around-the-world", "index.html"), "utf8");
    for (const c of WORLD.data.countries) if (!worldPage.includes('id="c-' + c.iso.toLowerCase() + '"')) fail("/around-the-world/ is missing the " + c.name + " entry");
    if (!worldPage.includes('id="wm-svg"') || !worldPage.includes('id="w-search"')) fail("/around-the-world/ is missing the map or the country search");
    if (/<(img|script|link|iframe)[^>]+(src|href)="https?:\/\/(?!thestonerpost\.com)[^"]*(tile|map|leaflet|mapbox|google)/i.test(worldPage)) fail("/around-the-world/ loads a third-party map service");
  }
  writeSection("guide", "Licensed shops near Temecula", "A free guide to 31 state-licensed cannabis shops near Temecula. Licenses checked December 4, 2026. Adults 21+.", renderGuide(sectionPrefix));
  if (topicHubs.length) {
    writeSection("topics", "Topics · The Stoner Post", "Every Stoner Post story grouped by subject: hemp, federal law, state law, courts, business, California and more.", renderTopicIndex(topicHubs, sectionPrefix), breadcrumbLd([{ name: "Front", path: "/" }, { name: "Topics" }], "/topics/"));
    for (const { topic, items } of topicHubs) {
      const dir = path.join(outDir, "topics", topic.slug);
      fs.mkdirSync(dir, { recursive: true });
      const hubPath = `/topics/${topic.slug}/`;
      fs.writeFileSync(path.join(dir, "index.html"), pageShell(
        `${topic.name} · The Stoner Post`,
        `${topic.blurb} ${items.length} stories, newest first.`,
        hubPath,
        "../../",
        renderTopicHub(topic, items, "../../"),
        showArchive,
        jsonLdScript({ "@context": "https://schema.org", "@type": "CollectionPage", name: `${topic.name} · The Stoner Post`, description: topic.blurb, url: ORIGIN + hubPath }) + breadcrumbLd([{ name: "Front", path: "/" }, { name: "Topics", path: "/topics/" }, { name: topic.name, path: hubPath }], hubPath),
      ));
    }
  }
  writeSection("search", "Search · The Stoner Post", "Search The Stoner Post's stories, features, reviews and sections.", renderSearchPage(sectionPrefix));
  fs.writeFileSync(path.join(outDir, "search-index.json"), JSON.stringify(searchIndex()));
  for (const article of [...culture, ...grow]) {
    const folder = article.path.startsWith("/grow/") ? "grow" : "culture";
    const dir = path.join(outDir, folder, article.slug);
    fs.mkdirSync(dir, { recursive: true });
    // Headline first, brand last (SEO, Dec. 14, 2026): search results cut titles near 60 characters, and the old
    // "The Stoner Post Lifestyle & Culture · " prefix pushed every headline past the cut.
    fs.writeFileSync(path.join(dir, "index.html"), pageShell(`${article.title} · The Stoner Post`, article.dek, article.path, "../../", renderArticle(article, "../../"), showArchive, columnArticleLd(article), "article", ogImageFor(article.image)));
  }

  if (showArchive) {
    const dir = path.join(outDir, "archive");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), renderArchivePage(editions, { prefix: "../", catalog, culture }));
  }

  writeRedirectStubs(outDir, showArchive);

  copyDir(path.join(ROOT, "assets", "css"), path.join(outDir, "css"));
  if (PENDING) {
    fs.mkdirSync(path.join(outDir, "images"), { recursive: true });
    for (const [name, svg] of Object.entries(PENDING_LAWS.dockMapFiles(PENDING))) fs.writeFileSync(path.join(outDir, "images", name), svg);
  }
  copyFonts(path.join(outDir, "fonts"));
  const imageDest = path.join(outDir, potw.image);
  fs.mkdirSync(path.dirname(imageDest), { recursive: true });
  fs.copyFileSync(potw.src, imageDest);
  fs.copyFileSync(path.join(ROOT, "assets", "images", "og.png"), path.join(outDir, "images", "og.png"));
  fs.copyFileSync(path.join(ROOT, "assets", DEFAULT_OG), path.join(outDir, DEFAULT_OG));
  fs.copyFileSync(path.join(ROOT, "assets", "images", "og-2026-12.png"), path.join(outDir, "images", "og-2026-12.png")); // previous default card (no ™); kept published so already-shared links keep working
  fs.copyFileSync(path.join(ROOT, "assets", "images", "og-2026-12-tm.png"), path.join(outDir, "images", "og-2026-12-tm.png")); // earlier ™ card; kept published so already-shared links keep working
  const articleImages = path.join(ROOT, "assets", "images", "articles");
  if (fs.existsSync(articleImages)) copyDir(articleImages, path.join(outDir, "images", "articles"));
  const pressAssets = path.join(ROOT, "assets", "press");
  if (fs.existsSync(pressAssets)) copyDir(pressAssets, path.join(outDir, "press"));
  const vibeImages = path.join(ROOT, "assets", "images", "local-vibe");
  if (fs.existsSync(vibeImages)) copyDir(vibeImages, path.join(outDir, "images", "local-vibe"));
  for (const folder of ["munchies", "recipes"]) {
    const photoDir = path.join(ROOT, "assets", "images", folder);
    if (fs.existsSync(photoDir)) copyDir(photoDir, path.join(outDir, "images", folder));
  }
  const giveawayImages = path.join(ROOT, "assets", "images", "giveaway");
  if (fs.existsSync(giveawayImages)) copyDir(giveawayImages, path.join(outDir, "images", "giveaway"));
  const weeklyBurnImages = path.join(ROOT, "assets", "images", "weekly-burn");
  if (fs.existsSync(weeklyBurnImages)) copyDir(weeklyBurnImages, path.join(outDir, "images", "weekly-burn"));
  const sectionImages = path.join(ROOT, "assets", "images", "sections");
  if (fs.existsSync(sectionImages)) copyDir(sectionImages, path.join(outDir, "images", "sections"));
  const houseAdsImages = path.join(ROOT, "assets", "images", "house-ads");
  if (fs.existsSync(houseAdsImages)) copyDir(houseAdsImages, path.join(outDir, "images", "house-ads"));
  const partnerAdsImages = path.join(ROOT, "assets", "images", "partner-ads");
  if (fs.existsSync(partnerAdsImages)) copyDir(partnerAdsImages, path.join(outDir, "images", "partner-ads"));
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
  // Invisible discovery file (Dec 9, 2026): plain-text site summary for AI crawlers and answer engines.
  fs.writeFileSync(path.join(outDir, "llms.txt"), [
    "# The Stoner Post",
    "",
    "> The Stoner Post is an online cannabis magazine for adults 21+, published by BurnsChronik Studios in Temecula, California. Sean Burns is Publisher & Editor. We report on cannabis and hemp policy, business, science, culture and reviews. We do not sell cannabis. Nothing here is medical advice.",
    "",
    "## Read",
    `- [Front page](${ORIGIN}/): newest stories and the daily brief`,
    `- [News](${ORIGIN}/news/): every story, newest first, sources linked`,
    `- [Local Vibe](${ORIGIN}/local-vibe/): SoCal events from Temecula to LA, refreshed weekly`,
    `- [Lifestyle & Culture](${ORIGIN}/culture/): columns, gear, munchies, events`,
    `- [The Weekly Burn](${ORIGIN}/reviews/): first-hand reviews by Sean Burns, with purchase disclosure`,
    `- [Grow](${ORIGIN}/grow/): home-grow notes for adults 21+ (California allows up to six plants)`,
    `- [Licensed shops near Temecula](${ORIGIN}/guide/): free guide to state-licensed shops, licenses checked December 4, 2026`,
    "",
    "## Policies and contact",
    `- [About](${ORIGIN}/about/)`,
    `- [Editorial and Ethics Policy](${ORIGIN}/editorial-policy/)`,
    `- [Press kit](${ORIGIN}/media-kit/)`,
    `- [Contact](${ORIGIN}/contact/)`,
    "",
    "## Feeds",
    `- [RSS](${ORIGIN}/feed.xml)`,
    `- [Full-text RSS](${ORIGIN}/feed-full.xml)`,
    `- [Sitemap](${ORIGIN}/sitemap.xml)`,
    "",
  ].join("\n"));
  fs.writeFileSync(path.join(outDir, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /search/\n\nSitemap: ${ORIGIN}/sitemap.xml\nSitemap: ${ORIGIN}/news-sitemap.xml\n`);
  fs.writeFileSync(path.join(outDir, `${INDEXNOW_KEY}.txt`), `${INDEXNOW_KEY}\n`);
  const entries = sitemapEntries({ editions, culture, grow, stories, reviews, strain, recipe, pastRecipes, potw, showArchive });
  fs.writeFileSync(path.join(outDir, "sitemap.xml"), renderSitemap(entries));
  fs.writeFileSync(path.join(outDir, "news-sitemap.xml"), renderNewsSitemap(stories.length ? stories : [], editions[0].date, culture));
  fs.writeFileSync(path.join(outDir, "feed.xml"), renderFeed(feedItems(stories.length ? stories : catalog, culture, grow, reviews)));
  fs.writeFileSync(path.join(outDir, "feed-full.xml"), renderFullFeed(fullFeedItems(stories.length ? stories : catalog, culture, grow, reviews)));
  fs.writeFileSync(path.join(outDir, "404.html"), renderDocument({
    title: "Page not found — The Stoner Post",
    description: "That page is not on The Stoner Post.",
    canonicalPath: "/404.html",
    prefix: "/",
    topLeft: `<span><strong>404</strong> · Page not found</span>`,
    main: `<main id="top" class="wrap"><section class="sec"><div class="sec-h"><h2>Page not found</h2><p>That link does not match a page on The Stoner Post.</p></div><p><a class="src" href="/">Back to the front page</a> <a class="src" href="/search/">Search the site</a></p></section></main>`,
    showArchive,
    fine: `${VISIT_NOTE} Fonts: Barlow Condensed, Inter, Playfair Display and Newsreader (SIL OFL), bundled locally. The name is set in Barlow Condensed. ${TRADEMARK_LINE}`,
  }));

  assertOutput(outDir, editions, potw, { stories, reviews, culture, grow });
  return outDir;
}

// Each piece lists on exactly one section page, and it is the right one (Sean, Dec. 15, 2026). The homepage, the
// edition pages, the feeds, search and topic hubs are "all" lists and aren't counted.
function assertOneSection(outDir, { stories = [], reviews = [], culture = [], grow = [] }) {
  const pages = { news: "news", culture: "culture", pop: "pop-culture", grow: "grow", reviews: "reviews" };
  const hrefsOn = {};
  for (const [key, dir] of Object.entries(pages)) {
    const html = fs.readFileSync(path.join(outDir, dir, "index.html"), "utf8");
    const set = new Set();
    for (const m of html.matchAll(/class="(?:river-item[^"]*|wb-card|wb-feature-link)"(?: role="listitem")? href="([^"]+)"/g)) set.add("/" + m[1].replace(/^(\.\.\/)+/, ""));
    hrefsOn[key] = set;
  }
  const pieces = [];
  const stubFor = new Map();
  for (const story of stories) {
    const own = ownPiecePath(story);
    if (own) stubFor.set(own, story.path || storyPath(story));
    else pieces.push({ paths: [story.path || storyPath(story)], want: sectionForClass(story.categoryClass), name: story.slug });
  }
  for (const article of [...culture, ...grow]) {
    pieces.push({ paths: [article.path, stubFor.get(article.path)].filter(Boolean), want: columnSection(article), name: article.slug });
  }
  for (const review of reviews) pieces.push({ paths: [review.path], want: "reviews", name: review.slug });
  for (const piece of pieces) {
    const on = Object.keys(pages).filter((key) => piece.paths.some((p) => hrefsOn[key].has(p)));
    if (on.length !== 1 || on[0] !== piece.want) {
      fail(`${piece.name} lists on [${on.join(", ") || "no section"}]; it belongs on ${SECTIONS[piece.want].path} only`);
    }
  }
}

// Labels must match sections (Sean, Dec. 15, 2026). Pure, so the self-test can feed it bad data.
const POLICY_LABEL_RE = /\b(federal|state (law|policy|legalization|courts?)|courts?|congress|senate|legaliz\w*|enforcement|regulation|DEA|FDA|politics|opinion)\b/i;
const POLICY_TAGS = new Set(["federal law", "state law", "courts", "congress", "legalization", "enforcement", "regulations", "dea", "fda", "rescheduling", "politics", "our take", "opinion"]);
const GROW_TAGS = new Set(["grow", "grow tips", "home grow", "homegrow", "growing", "indoor growing", "genetics", "breeding", "cultivation", "seeds", "harvest"]);
function sectionProblems({ stories = [], culture = [], grow = [] }) {
  const problems = [];
  const label = (where, category, categoryClass) => {
    const cat = String(category || "");
    if (CULTURE_LIFESTYLE_CLASSES.has(categoryClass)) {
      if (!cat.startsWith(CULTURE_LIFESTYLE_NAME)) problems.push(`${where}: categoryClass "${categoryClass}" needs a category starting "${CULTURE_LIFESTYLE_NAME}"`);
      if (POLICY_LABEL_RE.test(cat)) problems.push(`${where}: a policy label ("${cat}") can't be filed in Lifestyle & Culture; use fed or state`);
    } else if (categoryClass === "pop") {
      if (!cat.startsWith("Pop Culture")) problems.push(`${where}: categoryClass "pop" needs a category starting "Pop Culture"`);
      if (POLICY_LABEL_RE.test(cat)) problems.push(`${where}: a policy label ("${cat}") can't be filed in Pop Culture`);
    } else {
      if (/\b(lifestyle|culture)\b/i.test(cat)) problems.push(`${where}: News categoryClass "${categoryClass}" can't carry a Lifestyle or Culture label ("${cat}")`);
      if (categoryClass === "fed" && /^state\b/i.test(cat)) problems.push(`${where}: a "State" label needs categoryClass "state", not "fed"`);
      if (categoryClass === "state" && /^federal\b/i.test(cat)) problems.push(`${where}: a "Federal" label needs categoryClass "fed", not "state"`);
    }
  };
  for (const story of stories) label(`content/stories/${story.date}-${story.slug}.json`, story.category, story.categoryClass);
  for (const article of culture) {
    const where = `content/culture/${article.date}-${article.slug}.json`;
    label(where, article.category, article.categoryClass);
    const tags = (article.tags || []).map((tag) => String(tag).toLowerCase());
    const growTag = tags.find((tag) => GROW_TAGS.has(tag));
    if (growTag) problems.push(`${where}: tagged "${growTag}", so it belongs in content/grow/ (add a redirect in REDIRECTS when you move a published piece)`);
    const policyTag = tags.find((tag) => POLICY_TAGS.has(tag));
    if (policyTag && columnSection(article) !== "news") problems.push(`${where}: tagged "${policyTag}" but filed as ${article.category}; policy pieces are News (fed or state)`);
  }
  const columns = new Map([...culture, ...grow].map((article) => [article.path, article]));
  for (const story of stories) {
    const own = ownPiecePath(story);
    if (!own) continue;
    const piece = columns.get(own);
    if (!piece) { problems.push(`content/stories/${story.date}-${story.slug}.json links to ${own}, which isn't a published piece`); continue; }
    if (piece.categoryClass !== undefined && (piece.category !== story.category || piece.categoryClass !== story.categoryClass)) {
      problems.push(`content/stories/${story.date}-${story.slug}.json is labeled "${story.category}" (${story.categoryClass}) but its full piece is "${piece.category}" (${piece.categoryClass}); make them match`);
    }
  }
  return problems;
}

function checkSections(data) {
  const problems = sectionProblems(data);
  if (problems.length) fail(`Section and category check failed:\n  ${problems.join("\n  ")}`);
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
    const pixelHits = text.match(/twq\('config','rllyd'\)/g) || [];
    if (pixelHits.length !== 1) fail(`${name} should contain twq('config','rllyd') exactly once`);
    const headEnd = text.indexOf("</head>");
    const loaderPos = text.indexOf("window.loadXPixel=function");
    if (headEnd < 0 || loaderPos < 0 || loaderPos > headEnd) fail(`${name} is missing the X pixel loader before </head>`);
    if (!text.includes("if(window.loadXPixel) window.loadXPixel()")) fail(`${name} is missing the gate's loadXPixel() call`);
    if (text.includes("No account, no tracker") || text.includes("No account and no tracker")) fail(`${name} still says no tracker`);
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
    // Dismissible "Read this first" notice: early head script, visible by default, one versioned localStorage flag.
    const noticeScriptPos = text.indexOf("var NOTICE_DISMISS_KEY = \"tsp_notice_v2\";");
    if (noticeScriptPos < 0 || noticeScriptPos > text.indexOf("</head>")) fail(`${name} is missing the notice dismiss script before </head>`);
    if ((text.match(/tsp_notice_v\d+/g) || []).some((key) => key !== "tsp_notice_v2")) fail(`${name} uses a notice storage key other than tsp_notice_v2`);
    const noticeDivs = text.match(/<div class="notice(?: notice-dismissible)?"[^>]*>/g) || [];
    for (const div of noticeDivs) {
      if (!div.includes("data-dismissible-notice") || /\shidden[\s>]/.test(div) || /display:\s*none/.test(div)) fail(`${name} has a "Read this first" notice that is not dismissible or is hidden by default`);
    }
    if (noticeDivs.length) {
      const closeButtons = text.match(/<button type="button" class="notice-close" aria-label="Dismiss notice" data-notice-close>/g) || [];
      if (closeButtons.length !== noticeDivs.length) fail(`${name} is missing the "Dismiss notice" close button`);
    }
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
  for (const loc of ["/about/", "/privacy/", "/contact/", "/guide/", "/giveaway/", "/giveaway/rules/", "/giveaway/christmas-2026/", "/giveaway/christmas-2026/rules/", "/recipes/", "/strains/", "/news/", `/editions/${editions[0].date}/`]) {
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
  if (EXTRAS.brief && !home.includes('class="daily-brief"')) fail("homepage is missing the daily brief");
  if (EXTRAS.events) {
    const vibePath = path.join(outDir, "local-vibe", "index.html");
    if (!fs.existsSync(vibePath)) fail("Local Vibe page is missing");
    if (!home.includes('id="h-local-vibe"')) fail("homepage is missing the Local Vibe block");
    if (!home.includes('href="local-vibe/"')) fail("homepage Local Vibe block is missing its See all link");
    if (!/<nav class="main"[\s\S]*?href="local-vibe\/"[\s\S]*?<\/nav>/.test(home)) fail("main nav is missing the Local Vibe tab");
    const vibeHtml = fs.readFileSync(vibePath, "utf8");
    for (const needle of ["<title>Local Vibe", 'name="description"', "Adults 21+", "Checked ", 'rel="canonical" href="' + ORIGIN + '/local-vibe/"']) {
      if (!vibeHtml.includes(needle)) fail(`Local Vibe page is missing: ${needle}`);
    }
    if (/Local Events/.test(vibeHtml) || /Local Events/.test(home)) fail("The public label is Local Vibe, not Local Events");
    for (const dir of ["glass", "gear"]) {
      const hub = fs.readFileSync(path.join(outDir, dir, "index.html"), "utf8");
      if (!hub.includes('rel="canonical" href="' + ORIGIN + "/" + dir + '/"') || !sitemap.includes("<loc>" + ORIGIN + "/" + dir + "/</loc>")) fail("/" + dir + "/ is missing its canonical or sitemap entry");
    }
    const eventsStub = fs.readFileSync(path.join(outDir, "events", "index.html"), "utf8");
    if (!eventsStub.includes(`rel="canonical" href="${ORIGIN}/local-vibe/"`) || !eventsStub.includes('http-equiv="refresh"') || !eventsStub.includes("../local-vibe/") || !eventsStub.includes("location.replace")) fail("/events/ redirect stub to /local-vibe/ is incomplete");
    if (!sitemap.includes(`${ORIGIN}/local-vibe/`)) fail("sitemap.xml is missing /local-vibe/");
    if (sitemap.includes(`${ORIGIN}/events/`)) fail("sitemap.xml should not list the redirected /events/ URL");
    for (const r of REDIRECTS) {
      const stubPath = path.join(outDir, r.from.replace(/^\/|\/$/g, ""), "index.html");
      const stub = fs.existsSync(stubPath) ? fs.readFileSync(stubPath, "utf8") : "";
      if (!stub.includes(`rel="canonical" href="${ORIGIN}${r.to}"`) || !stub.includes('http-equiv="refresh"') || !stub.includes("location.replace")) fail(`Redirect stub ${r.from} -> ${r.to} is incomplete`);
      if (sitemap.includes(`${ORIGIN}${r.from}`)) fail(`sitemap.xml should not list the redirected URL ${r.from}`);
      if (!sitemap.includes(`${ORIGIN}${r.to}`)) fail(`sitemap.xml is missing ${r.to}`);
    }
  }
  if (EXTRAS.glass) {
    if (!home.includes('id="h-glass-deals"')) fail("homepage is missing Glass & Head Shop Deals");
    const dealsHtml = fs.readFileSync(path.join(outDir, "deals", "index.html"), "utf8");
    if (!dealsHtml.includes('id="h-glass-deals"')) fail("deals page is missing Glass & Head Shop Deals");
    if (!liveGlassDeals().length && !dealsHtml.includes("tips@thestonerpost.com")) fail("empty glass deals must show the tips line");
  }
  const frontLead = stories.length ? pickLead(stories).headline : editions[0].topStories.lead.headline;
  if (!home.includes(esc(frontLead))) fail("Homepage is not the latest edition");
  if (!home.includes(`rel="canonical" href="${ORIGIN}/"`)) fail("Homepage canonical is not /");
  if (!home.includes('class="topic-strip"') || !home.includes('class="topic-badge"') || !home.includes('aria-hidden="true"')) fail("Homepage Topics slider is missing the illustrated topic badges");
  if (!home.includes('class="menu-poster') || !home.includes('class="menu-kicker"') || !home.includes(">More</p>")) fail("Homepage Menu is missing the Layout 2 poster stack");
  if (!home.includes('class="mt-art"') || !home.includes('aria-hidden="true"')) fail("Homepage Menu posters are missing decorative SVG motifs");
  if (!home.includes('class="menu-poster k-shop"') || !home.includes(`href="${MERCH_SHOP_URL}"`) || !home.includes(">Shop</span>")) fail("Homepage Menu is missing the Shop tile");
  if (!home.includes(`href="${MERCH_SHOP_URL}" rel="noopener" target="_blank"`)) fail("Homepage Shop link is missing the external-link attributes");
  if (home.includes('class="menu-more" href="' + MERCH_SHOP_URL + '"')) fail("Homepage Shop link is still in the More row");
  if (!home.includes('"@type":"WebSite"') && !home.includes('"@type": "WebSite"')) fail("Homepage is missing WebSite JSON-LD");
  if (!home.includes("application/rss+xml")) fail("Homepage is missing the feed link");
  const about = fs.readFileSync(path.join(outDir, "about", "index.html"), "utf8");
  if (!about.includes("New articles are bylined Hunter S. Post")) fail("About page is missing the Hunter S. Post byline line");
  if (!about.includes("No medical claims")) fail("About page is missing the medical-claims rule");
  if (!about.includes("On the ground")) fail("About page is missing the live-events section");
  const mediaKit = fs.readFileSync(path.join(outDir, "media-kit", "index.html"), "utf8");
  if (!mediaKit.includes("taste tests, and firsthand reviews")) fail("Media kit is missing live event coverage");
  if (!mediaKit.includes("in person")) fail("Media kit does not say The Stoner Post attends events in person");
  if (!mediaKit.includes("Sean Burns</strong>, Publisher &amp; Editor")) fail("Media kit masthead is missing the Publisher & Editor title");
  if (!mediaKit.includes("mailto:sean@thestonerpost.com") || !mediaKit.includes("mailto:tips@thestonerpost.com")) fail("Media kit is missing the press or tips contact");
  if (!mediaKit.includes(`tel:${BUSINESS_PHONE_TEL}`) || !mediaKit.includes(BUSINESS_PHONE)) fail("Media kit is missing the press phone number");
  if (!about.includes(`tel:${BUSINESS_PHONE_TEL}`) || !about.includes(BUSINESS_PHONE)) fail("About page is missing the press phone number");
  if (!about.includes(`mailto:${BUSINESS_EMAIL}`)) fail("About page is missing the business email");
  if (!home.includes(BUSINESS_PHONE_TEL) || (!home.includes('"contactType":"press"') && !home.includes('"contactType": "press"'))) fail("Homepage Organization JSON-LD is missing the press contactPoint telephone");
  if (!mediaKit.includes("press/the-stoner-post-media-one-pager.pdf")) fail("Media kit is missing the one-pager link");
  if (!fs.existsSync(path.join(outDir, "press", "the-stoner-post-media-one-pager.pdf"))) fail("Media one-pager PDF was not copied into the build");
  if (!mediaKit.includes("Recent coverage")) fail("Media kit is missing recent coverage");
  const policyPage = fs.readFileSync(path.join(outDir, "editorial-policy", "index.html"), "utf8");
  for (const needle of ["Independence", "16 CFR 255.5", "Corrections", "No medical claims", "buy cannabis products at licensed California shops"]) {
    if (!policyPage.includes(needle)) fail(`Editorial policy page is missing: ${needle}`);
  }
  if (!policyPage.includes(`tel:${BUSINESS_PHONE_TEL}`) || !policyPage.includes(BUSINESS_PHONE)) fail("Editorial policy is missing the press phone number");
  if (/\bSNN\b|Stoner News Network/.test(mediaKit + policyPage)) fail("Press kit pages must not use the old brand name");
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
    if (!storyHtml.includes('data-house-ad="rail"') || !storyHtml.includes('class="page-split"')) fail("Story pages are missing the right-rail game ads");
    if (!storyHtml.includes("com.burnschronik.neonblockblasters") || !storyHtml.includes("com.burnschronik.overland")) fail("Story rail is missing a live game link");
    if (/Coming soon/.test((storyHtml.match(/<aside class="house-ad game-rail"[\s\S]*?<\/aside>/) || [""])[0])) fail("Story rail shows a coming-soon title (Sean, Dec 8: leave them off)");
    if (!/rail-feature[\s\S]*com\.burnschronik\.(latent|overland|neonblockblasters)/.test(storyHtml)) fail("Story rail feature is missing a live game link");
    {
      const railHtml = (storyHtml.match(/<aside class="house-ad game-rail"[\s\S]*?<\/aside>/) || [""])[0];
      const names = [...railHtml.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
      if (names[0] === "Neon Cube Blasters" || names[1] === "Neon Cube Blasters") fail("Story rail: Neon Cube Blasters must stay in the third row (Sean, Dec 8: OVERLAND and Melt Merge lead)");
      if (!(names.includes("OVERLAND") && names.includes("Melt Merge"))) fail("Story rail must list OVERLAND and Melt Merge in the two main slots");
    }
    if (storyHtml.indexOf('<article class="column') > storyHtml.indexOf('<aside class="house-ad game-rail"')) fail("Story rail must come after the article in reading order");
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
  if (!newsHtml.includes("By T.S. Post")) fail("News stories are missing the T.S. Post byline");
  if (stories.some((st) => String(st.date) >= HOUSE_BYLINE_SWITCH && !ownPieceFor(st)) && !newsHtml.includes("By Hunter S. Post")) fail("News stories dated 2026-12-16 or later are missing the Hunter S. Post byline");
  if (newsHtml.includes("By The Stoner Post")) fail("News page still shows the old By The Stoner Post byline");
  const floridaStory = stories.find((story) => (story.slug || "") === "florida-ag-lawsuit" || (story.path || storyPath(story) || "").includes("florida-ag-lawsuit"));
  const floridaRel = floridaStory ? (floridaStory.path || storyPath(floridaStory)).replace(/^\//, "") : "news/2026/12/04/florida-ag-lawsuit/";
  const floridaHtmlPath = path.join(outDir, floridaRel, "index.html");
  if (fs.existsSync(floridaHtmlPath)) {
    const floridaHtml = fs.readFileSync(floridaHtmlPath, "utf8");
    if (!floridaHtml.includes("as the Florida Phoenix notes")) fail("Florida AG story is missing the Florida Phoenix attribution");
  } else {
    fail("Florida AG story page was not published");
  }
  const hhcPage = path.join(outDir, "news", "2026", "12", "03", "hhc-court", "index.html");
  if (fs.existsSync(hhcPage) && !fs.readFileSync(hhcPage, "utf8").includes("(cropped)")) fail("CC BY-SA photo credit is missing (cropped)");
  const hempPage = path.join(outDir, "news", "2026", "12", "02", "hemp-deadline", "index.html");
  if (fs.existsSync(hempPage) && fs.readFileSync(hempPage, "utf8").includes("Public domain (cropped)")) fail("Public-domain photo credit should not say (cropped)");
  const popPage = fs.readFileSync(path.join(outDir, "pop-culture", "index.html"), "utf8");
  if (popPage.includes("<em>On <em>Jimmy Kimmel")) fail("Pop Culture river is nesting em tags around italic deks");
  if (stories.some((story) => story.slug === "snoop-kimmel") && (!popPage.includes('class="river-dek"') || !popPage.includes("On <em>Jimmy Kimmel Live</em>, Snoop"))) fail("Snoop dek should keep inline italics in one river-dek");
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
  if (culture.some((a) => a.slug === "top-gifts-for-stoners") && !culturePage.includes("Top Gifts for Stoners")) fail("Lifestyle & Culture page is missing the gift guide");
  assertOneSection(outDir, { stories, reviews, culture, grow });
  const lifestyle = fs.readFileSync(path.join(outDir, "lifestyle", "index.html"), "utf8");
  if (!lifestyle.includes(`rel="canonical" href="${ORIGIN}/culture/"`)) fail("Lifestyle redirect is missing the /culture/ canonical");
  if (!lifestyle.includes('http-equiv="refresh"') || !lifestyle.includes("../culture/")) fail("Lifestyle redirect is missing the meta refresh");
  if (!lifestyle.includes("location.replace")) fail("Lifestyle redirect is missing the JavaScript redirect");
  if (sitemap.includes(`${ORIGIN}/lifestyle/`)) fail("sitemap.xml should not list the redirected /lifestyle/ URL");
  const reviewsPage = fs.readFileSync(path.join(outDir, "reviews", "index.html"), "utf8");
  if (!reviewsPage.includes("The Weekly Burn")) fail("Reviews page is missing the column name");
  if (!reviewsPage.includes("Weekly first-hand reviews by Sean, our Publisher &amp; Editor") && !reviewsPage.includes("Weekly first-hand reviews by <strong>Sean</strong>, our Publisher &amp; Editor")) {
    fail("Reviews page is missing the updated Publisher &amp; Editor heading");
  }
  if (reviewsPage.includes("by Publisher Sean Burns")) fail("Reviews page still uses the old Publisher title");
  if (!reviewsPage.includes('name="kind" value="review"')) fail("Reviews form is missing kind=review");
  if (reviewsPage.includes('option value="seed">Seed<')) fail("Reviews form still offers a Seed option");
  if (!reviewsPage.includes("Brands, strains, and home-grow plants.")) fail("Reviews page is missing the updated category line");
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
  const strain = loadStrain();
  // Checks follow the current Strain of the Month entry instead of one month's files.
  const strainPhotoNames = (strain.photos && strain.photos.length ? strain.photos : (strain.image ? [{ image: strain.image }] : [])).map((photo) => photo.image.replace(/^images\//, ""));
  if (!strainPhotoNames.length) fail("Strain of the Month has no image");
  for (const name of strainPhotoNames) {
    if (!strainsPage.includes(name)) fail(`Strain of the Month is missing ${name}`);
    if (!fs.existsSync(path.join(outDir, "images", name))) fail(`Strain photo ${name} was not copied into the site`);
  }
  if (strainsPage.includes("strain-placeholder") || strainsPage.includes("A house illustration is on the way.")) {
    fail("Strain of the Month still shows the illustration placeholder");
  }
  if (!strain.photoCredit || !strainsPage.includes(esc(strain.photoCredit.text))) {
    fail("Strain of the Month is missing the plain-text photo credit");
  }
  if (strainsPage.includes('class="strain-photo-credit"><a') || strainsPage.includes('class="strain-photo-credit"><a ')) {
    fail("Strain of the Month photo credit should not be a link");
  }
  if (strainsPage.includes("northatlanticseed.com") || strainsPage.includes("strain-buy") || strainsPage.includes("See packs at North Atlantic Seed") || strainsPage.includes("Buyable genetics")) {
    fail("Strain of the Month still has a seed-seller link or shopping CTA");
  }
  if (!strainsPage.includes(`Source: ${esc(strain.source.label)}`)) fail("Strain of the Month is missing the plain-text source credit");
  if (strainsPage.includes('class="strain-source">Source: <a')) fail("Strain of the Month source credit should not be a link");
  if (!strainsPage.includes("We don't link to places that sell seeds.")) fail("Strain of the Month is missing the no-seller line");
  if (!strainsPage.includes("not an offer to sell seeds or a link to a seller")) fail("Strain of the Month is missing the updated 21+ seed law line");
  if (strain.disclosure) {
    const disclosureHtml = `<aside class="strain-disclosure"><p class="who">Disclosure</p><p>${esc(strain.disclosure)}</p></aside>`;
    const at = strainsPage.indexOf(disclosureHtml);
    if (at === -1) fail("Strain of the Month disclosure is missing from /strains/");
    const blurbAt = strainsPage.indexOf(inline(strain.blurb));
    if (blurbAt === -1 || at > blurbAt) fail("Strain of the Month disclosure must sit above the blurb, next to the feature");
    // Legal Review, Dec. 8, 2026: the homepage and edition strain cards must lead with the short disclosure.
    if (!strain.sectionIntro) fail("Strain of the Month has a disclosure, so sectionIntro must replace the 'Not a paid placement' intro");
    if (!strainsPage.includes(`<p>${esc(strain.sectionIntro)}</p>`)) fail("/strains/ is missing the disclosure section intro");
    if (strainsPage.includes("Not a paid placement")) fail("/strains/ still says 'Not a paid placement' next to a free-product disclosure");
    const cardPages = ["index.html", ...editions.map((edition) => `editions/${edition.date}/index.html`)];
    for (const rel of cardPages) {
      const page = fs.readFileSync(path.join(outDir, rel), "utf8");
      const card = page.match(/<a class="tease" href="[^"]*strains\/"><span>Strain<\/span><strong>[\s\S]*?<\/strong><span class="tease-dek">([\s\S]*?)<\/span><\/a>/);
      if (!card) fail(`${rel} is missing the Strain card`);
      if (!card[1].startsWith(esc(strain.cardDisclosure))) fail(`${rel}: the Strain card does not start with the disclosure`);
    }
  }
  // Legal Review, Dec. 8, 2026: no (R) on the strain name.
  const strainText = JSON.stringify(strain);
  if (strainText.includes("\u00ae") || strainsPage.includes("\u00ae") || strainsPage.includes("&reg;")) {
    fail("Strain of the Month still shows a registered-trademark symbol");
  }
  if (!about.includes("The Weekly Burn")) fail("About page is missing the reviews link");
  const privacyPage = fs.readFileSync(path.join(outDir, "privacy", "index.html"), "utf8");
  if (!privacyPage.includes("Review submissions")) fail("Privacy page is missing review submissions");
  if (!privacyPage.includes("Effective December 5, 2026")) fail("Privacy page is missing the effective date");
  if (!privacyPage.includes("What we collect and who handles it")) fail("Privacy page is missing the processors section");
  if (!privacyPage.includes("Do Not Track")) fail("Privacy page is missing the Do Not Track statement");
  if (!privacyPage.includes("Giveaway entries")) fail("Privacy page is missing the giveaway entries section");
  if (!privacyPage.includes("Your choices")) fail("Privacy page is missing the choices section");
  if (privacyPage.includes("only analytics script on these pages")) fail("Privacy page still claims the beacon is the only analytics script");
  if (privacyPage.includes("That beacon is the only analytics we run")) fail("Privacy page still claims the beacon is the only analytics we run");
  if (privacyPage.includes("We do not use cross-site tracking")) fail("Privacy page still claims we do not use cross-site tracking");
  if (!privacyPage.includes("https://x.com/en/privacy")) fail("Privacy page is missing X's privacy policy");
  if (!privacyPage.includes("X (X Corp.) advertising pixel")) fail("Privacy page is missing the X pixel disclosure");
  if (!privacyPage.includes("Do Not Track and Global Privacy Control")) fail("Privacy page is missing the DNT and GPC heading");
  if (!privacyPage.includes("https://help.x.com/safety-and-security/privacy-controls-for-tailored-ads")) fail("Privacy page is missing X's tailored-ads opt-out help link");
  if (privacyPage.includes("We do not share it except")) fail("Privacy page still has the old we-do-not-share line");
  const giveawayPage = fs.readFileSync(path.join(outDir, "giveaway", "christmas-2026", "index.html"), "utf8");
  const giveawayRulesPage = fs.readFileSync(path.join(outDir, "giveaway", "christmas-2026", "rules", "index.html"), "utf8");
  if (!giveawayPage.includes(KIT_SIGNUP)) fail("Closed giveaway page is missing the Kit newsletter signup");
  if (giveawayPage.includes(GIVEAWAY_KIT_SIGNUP)) fail("Closed giveaway page still has the giveaway entry form");
  if (/Enter free|id="enter"/.test(giveawayPage)) fail("Closed giveaway page still invites entries");
  if (!giveawayPage.includes("No purchase or payment of any kind is necessary")) fail("Giveaway page is missing the no-purchase line");
  if (!giveawayPage.includes("mailto:tips@thestonerpost.com")) fail("Giveaway page is missing the email entry");
  if (!giveawayRulesPage.includes("Limit one base entry per person via (a) or (b).")) fail("Official Rules are missing the Legal entry text");
  if (!giveawayRulesPage.includes("5A. Optional Reply Bonus Entry")) fail("Official Rules are missing Section 5A");
  if (!giveawayRulesPage.includes("<h2>6. Prize</h2>")) fail("Official Rules section numbers shifted after 5A");
  for (const [name, html] of [["Giveaway page", giveawayPage], ["Official Rules", giveawayRulesPage]]) {
    if (/Likes, tags and activity on other platforms earn nothing/.test(html)) fail(name + " still says likes or tags earn nothing");
  }
  // The closed landing page (Dec. 28, 2026) drops the entry-period change notes; the Official Rules keep them.
  if (!giveawayRulesPage.includes("Rules updated Dec. 15, 2026")) fail("Official Rules is missing the Amendment 1 change note");
  if (giveawayPage.includes("Base entry remains free")) fail("Closed giveaway page still says base entry is free");
  if (!giveawayRulesPage.includes("Persons using more than one X account, or more than one email address, will be disqualified.")) fail("Official Rules are missing the bonus text");
  if (!giveawayRulesPage.includes("adult signature required")) fail("Official Rules are missing the adult-signature shipping line");
  if (!giveawayRulesPage.includes("December 24, 2026")) fail("Official Rules are missing the Dec. 24 close");
  const bodyText = (html) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<footer[\s\S]*?<\/footer>/g, "").replace(/<[^>]+>/g, " ");
  for (const [name, html] of [["Giveaway page", giveawayPage], ["Official Rules", giveawayRulesPage]]) {
    if (/\bSNN\b/.test(html) || html.includes("Stoner News Network")) fail(name + " uses retired branding");
    for (const banned of [/\bbongs?\b/i, /\brips?\b/i, /tobacco use only/i, /discreet shipping/i, /ships anywhere/i, /legal in all states/i, /arrives by christmas/i, /lawyer[- ]approved/i, /for (bud|flower|weed)/i]) {
      if (banned.test(bodyText(html))) fail(name + " has banned giveaway wording: " + banned);
    }
  }
  if (/water pipe/i.test(bodyText(giveawayPage))) fail("Giveaway landing page names the prize as a water pipe (rules page only)");
  for (const [name, html] of [["Giveaway page", giveawayPage], ["Official Rules", giveawayRulesPage]]) {
    if (/Share on (Facebook|Instagram)/.test(html)) fail(name + " has a Facebook or Instagram share button");
    if (/a The Stoner Post sticker/.test(html)) fail(name + " says 'a The Stoner Post'");
    if (/Gravity Bong/i.test(html)) fail(name + " uses Gallant's own product title");
  }
  if (!giveawayPage.includes("Prize provided free by Gallant; The Stoner Post was not paid.")) fail("Giveaway page is missing the exact donor line");
  if (!giveawayPage.includes("Email <a href=\"mailto:tips@thestonerpost.com")) fail("Giveaway page is missing the email entry");
  const newGiveawayPage = fs.readFileSync(path.join(outDir, "giveaway", "index.html"), "utf8");
  const newGiveawayRulesPage = fs.readFileSync(path.join(outDir, "giveaway", "rules", "index.html"), "utf8");
  if (!newGiveawayPage.includes(GIVEAWAY_KIT_SIGNUP)) fail("New giveaway page is missing the Kit entry form");
  for (const [name, html] of [["New giveaway page", newGiveawayPage], ["New official rules", newGiveawayRulesPage]]) {
    const main = (html.match(/<main\b[\s\S]*?<\/main>/) || [""])[0];
    const text = bodyText(main);
    for (const required of ["No purchase or payment of any kind is necessary", NEW_YEAR.ELIGIBILITY, "USPS Priority Mail", NEW_YEAR.DISCLOSURE, "Royal Queen rolling papers and filter tips", NEW_YEAR.END]) {
      if (!text.includes(required)) fail(name + " is missing: " + required);
    }
    if (/\bSNN\b|Stoner News Network|\bRAW\b|followers?\b/i.test(text)) fail(name + " contains retired branding, an incorrect prize or follower wording");
    for (const banned of [/\bbongs?\b/i, /\brips?\b/i, /tobacco use only/i, /discreet shipping/i, /ships anywhere/i, /legal in all states/i, /lawyer[- ]approved/i, /for (bud|flower|weed)/i]) {
      if (banned.test(text)) fail(name + " has banned giveaway wording: " + banned);
    }
  }
  if (!newGiveawayRulesPage.includes('id="entry-method"')) fail("New official rules are missing the entry method section");
  if (!newGiveawayPage.includes("Christmas Giveaway 2026")) fail("New giveaway page is missing the past giveaway link");

  if (!privacyPage.includes("By entering, you confirm you are 21 or older and a legal resident of an eligible state. The form is run by Kit (kit.com), and entering adds you to The Stoner Post newsletter.")) fail("Privacy page is missing Legal's interim giveaway line");
  if (!privacyPage.includes("do not keep a copy")) fail("Privacy page is missing the giveaway ID line");
  const contactPage = fs.readFileSync(path.join(outDir, "contact", "index.html"), "utf8");
  if (!contactPage.includes("mailto:tips@thestonerpost.com") || !contactPage.includes("mailto:sean@thestonerpost.com")) {
    fail("Contact page is missing tips@ or sean@thestonerpost.com");
  }
  if (!home.includes("Picture of the Week")) fail("Homepage is missing Picture of the Week");
  if (!home.includes("every day by 8 AM Pacific")) fail("Homepage is not on the daily schedule");
  const photosPage = fs.readFileSync(path.join(outDir, "photos", "index.html"), "utf8");
  if (!photosPage.includes("The%20Stoner%20Post%20Picture%20of%20the%20Week")) fail("Photo page mailto subject is wrong");
  if (!fs.existsSync(path.join(outDir, "images", "og.png"))) fail("OG image was not published");
  if (!fs.existsSync(path.join(outDir, DEFAULT_OG))) fail("Cache-busted default OG image was not published");
  if (!home.includes(`content="${ORIGIN}/${DEFAULT_OG}"`)) fail("Homepage still points og:image at the old default URL");
  if (home.includes(`content="${ORIGIN}/images/og.png"`)) fail("Homepage og:image should use the cache-busted default, not images/og.png");
  const strainsOg = strain.og ? strain.og.image : DEFAULT_OG;
  if (!strainsPage.includes(`content="${ORIGIN}/${strainsOg}"`)) fail("/strains/ is missing its Strain of the Month og:image");
  if (!strainsPage.includes('<meta property="og:image:width" content="1200">') || !strainsPage.includes('<meta property="og:image:height" content="630">')) {
    fail("/strains/ is missing og:image width or height");
  }
  if (!fs.existsSync(path.join(outDir, strainsOg))) fail("Strain OG image was not copied into the site");
  const seedShop = /northatlanticseed\.com|dutch-passion\.(?:us|com)|seedsman\.com|ilovegrowingmarijuana\.com|trueleafmarket\.com|multiversebeans\.com|thcfarmer\.com|XgrowweedeasyX|edrosenthal\.com/i;
  for (const file of walk(outDir).filter((item) => item.endsWith(".html") || item.endsWith(".xml"))) {
    const published = fs.readFileSync(file, "utf8");
    if (published.includes("Stoner News Network")) fail(`${path.relative(outDir, file)} still contains Stoner News Network`);
    if (seedShop.test(published)) fail(`${path.relative(outDir, file)} still links to a seed shop`);
  }
  for (const name of ["favicon.svg", "favicon.ico", "apple-touch-icon.png", "site.webmanifest", "images/wordmark-compact-on-dark.svg", "images/wordmark-compact-on-light.svg"]) {
    if (!fs.existsSync(path.join(outDir, name))) fail(`${name} was not published`);
  }
  if (!home.includes('rel="icon"') || !home.includes("apple-touch-icon") || !home.includes("site.webmanifest")) fail("Homepage is missing favicon, apple-touch-icon or manifest links");
  if (!home.includes("wordmark-compact-on-dark.svg") || !home.includes('alt="The Stoner Post"')) fail("Homepage is missing the compact wordmark");
  if (/mellow delivery/i.test(home)) fail("Homepage still shows the old slogan (Mellow delivery)");
  if (!home.includes(`<em>${SLOGAN}</em>`) || !home.includes(`<span>${BRAND_TM}</span> · <span>${SLOGAN}</span>`)) fail("Homepage masthead tagline or footer brand line is missing the slogan");
  if (!home.includes(TRADEMARK_LINE)) fail("Homepage footer is missing the trademark line");
  if (!home.includes("stoner-post-theme") || !home.includes("stoner-post-21-ok")) fail("Homepage is missing the renamed theme or age-gate keys");
  if (home.includes("snn-theme") || home.includes("snn-21-ok")) fail("Homepage still contains legacy SNN localStorage keys");
  if (home.includes("#gate{display:none}")) fail("Homepage still hides the 21+ gate when JavaScript is off");
  if (!home.includes("The Stoner Post is for adults 21 and older.") || !home.includes("Turn on JavaScript to see the age check.")) {
    fail("Homepage is missing the noscript 21+ notice");
  }
  if (!photosPage.includes(esc(potw.photographer)) || !photosPage.includes(esc(potw.license))) fail("Photo credit is missing");
  if (!fs.existsSync(path.join(outDir, potw.image))) fail("Picture of the Week image was not published");

  const withImages = [
    ...stories.map((item) => ({ item, file: (item.path || storyPath(item)).replace(/^\//, "") })),
    ...reviews.map((item) => ({ item, file: item.path.replace(/^\//, "") })),
    ...culture.map((item) => ({ item, file: item.path.replace(/^\//, "") })),
    ...grow.map((item) => ({ item, file: item.path.replace(/^\//, "") })),
  ].filter(({ item }) => item.image);
  for (const section of ["deals", "munchies", "local-vibe"]) {
    if (SITE.sectionImages[section]) {
      const ogRel = SITE.sectionImages[section].og;
      if (!fs.existsSync(path.join(outDir, ogRel))) fail(ogRel + " was not copied into the site");
      const text = fs.readFileSync(path.join(outDir, section, "index.html"), "utf8");
      if (!text.includes('<meta property="og:image" content="' + ORIGIN + "/" + ogRel + '">')) fail("/" + section + "/ is missing its og:image");
    }
  }
  for (const { slug, dir } of SECTION_SUBPAGE_ASSETS) {
    if (dir === "archive" && editions.length <= 1) continue;
    const bannerRel = "images/sections/" + slug + "-hero-banner.webp";
    if (!fs.existsSync(path.join(outDir, bannerRel))) fail(bannerRel + " was not copied into the site");
    const text = fs.readFileSync(path.join(outDir, dir, "index.html"), "utf8");
    if (!text.includes(bannerRel)) fail("/" + dir + "/ is missing its unified obsidian masthead banner");
    if (text.includes('class="wb-badge"')) fail("/" + dir + "/ shows the circular seal, which Sean kept for /reviews/ only");
  }
  for (const { item, file } of withImages) {
    for (const key of ["image", "og"]) {
      if (!fs.existsSync(path.join(outDir, item.image[key]))) fail(`${item.image[key]} was not copied into the site`);
    }
    const text = fs.readFileSync(path.join(outDir, file, "index.html"), "utf8");
    if (!/<figure class="hero(?: hero-banner| s1-hero)?"/.test(text) || !(text.includes(esc(item.image.alt)) || (item.image.slider && text.includes(esc(item.image.slider.alt))))) fail(`/${file} is missing its hero image`);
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
    if (/^(https?:|mailto:|tel:|#)/.test(ref)) continue;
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

// House style self-test: proves the lint fails a file with a banned phrase and passes a clean one, whatever the
// date, and that one em dash is allowed while two are not. Uses temp folders only; content/ is not touched.
function houseStyleSelfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sp-style-"));
  const write = (name, obj) => {
    fs.mkdirSync(path.join(dir, "stories"), { recursive: true });
    fs.writeFileSync(path.join(dir, "stories", name), JSON.stringify(obj, null, 2));
  };
  const expect = (label, shouldFail, needle) => {
    const problems = houseStyleProblems(dir);
    if (shouldFail && !problems.length) fail(`self-test: house style lint passed ${label}, which should fail`);
    if (shouldFail && needle && !problems.some((p) => p.includes(needle))) {
      fail(`self-test: house style lint failed ${label} but did not name "${needle}": ${problems.join("; ")}`);
    }
    if (!shouldFail && problems.length) fail(`self-test: house style lint failed ${label}, which should pass: ${problems.join("; ")}`);
    fs.rmSync(path.join(dir, "stories"), { recursive: true, force: true });
  };
  try {
    write("2026-12-10-new.json", { date: "2026-12-10", body: "A new story.\n\nWhy it matters: readers want context." });
    expect("a new file (Dec. 10) with 'Why it matters:'", true, "Why it matters");
    write("2026-12-03-old.json", { date: "2026-12-03", body: "An older story.\n\nWhy it matters: readers want context." });
    expect("an older file (Dec. 3) with 'Why it matters:'", true, "Why it matters");
    write("2026-12-10-clean.json", { date: "2026-12-10", title: "What You Need to Know Today", body: "Clean copy, one aside \u2014 only one." });
    expect("a clean file with the brief's title and one em dash", false);
    write("2026-12-10-dashes.json", { date: "2026-12-10", body: ["First \u2014 aside.", "Second \u2014 aside."] });
    expect("a file with two em dashes", true, "em dashes");
    write("2026-12-10-bottom.json", { date: "2026-12-10", body: [{ type: "h2", html: "The bottom line" }] });
    expect("a column heading 'The bottom line'", true, "Bottom line");
    for (const label of ["What happens next:", "Here's the headline version:", "One caution:", "Our read:", "What's at stake:", "The upshot:", "Big picture:", "What this is, and what it isn't:", "What it is and what it isn't:", "The long game:"]) {
      write("2026-12-10-label.json", { date: "2026-12-10", body: [{ type: "p", html: `Some news first. ${label} more words follow.` }] });
      expect(`a sentence-starting label '${label}'`, true, label.replace(/:$/, ""));
      write("2026-12-10-label.json", { date: "2026-12-10", body: `${label} The paragraph opens with it.` });
      expect(`a paragraph-starting label '${label}'`, true, label.replace(/:$/, ""));
    }
    write("2026-12-10-watch.json", { date: "2026-12-10", body: [{ type: "h2", html: "What to watch next" }] });
    expect("a formulaic 'What to watch next' heading", true, "Formulaic section heading");
    write("2026-12-10-why.json", { date: "2026-12-10", body: [{ type: "h2", html: "Why this matters in California right now" }] });
    expect("a 'Why this matters' heading", true, "Why this matters");
    write("2026-12-10-ri.json", { date: "2026-12-10", body: "Rhode Island's \"Cannabis Market Landscape\" dashboard went live." });
    expect("the Rhode Island dashboard's proper name", false);
    write("2026-12-10-midlabel.json", { date: "2026-12-10", body: "Readers keep asking our read: nobody knows yet, and the big picture: still forming." });
    expect("the same words used mid-sentence, not as a label", false);
    // Colon lead-in labels are banned anywhere in body copy (Dec. 9, 2026, 1:42 PM PT).
    const colonLabels = ["Translation:", "Zoom out:", "The short version:", "Short version:", "Quick note for the record:", "One wrinkle:", "House rules first:", "Our math:", "What survives:", "The twist:", "We'll say this:", "What to do:", "Start with the name:", "Our take:", "The catch:", "The kicker:", "Here's the thing:", "The good news:", "The bad news:", "Spoiler:", "Plot twist:", "New in the House version:", "The lesson for readers is simple:"];
    for (const label of colonLabels) {
      write("2026-12-10-colon.json", { date: "2026-12-10", body: [{ type: "p", html: `The bill moved on Tuesday, and <em>${label}</em> more words follow here.` }] });
      expect(`a mid-paragraph colon label '${label}'`, true, label.replace(/:$/, ""));
    }
    write("2026-12-10-exempt.json", { date: "2026-12-10", ticker: [{ text: "Our Take: Texas wants counties to vote", link: "#x" }, { text: "New: Our take: five days from the hemp cliff", link: "#y" }], body: "The story itself.\n\nSources: WLOS News 13 (Dec. 3), WRAL (June 3, 2025)." });
    expect("the 'Our Take:' ticker section tag and a 'Sources:' line", false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function selfTest(editions, potw, strain, recipe, culture, grow, stories, reviews = []) {
  {
    const partnerToday = todayIso();
    const partnerData = loadPartnerAds();
    for (const [slotNames, html] of [
      [["topDesktop", "topMobile"], renderPartnerTop("../")],
      [["inArticle"], renderPartnerBox("../", "inline")],
    ]) {
      const live = partnerData.partners.filter((partner) => partnerLive(partner, partnerToday) && slotNames.some((name) => partner.slots[name]));
      if (!live.length) {
        if (html) fail("self-test: partner ad rendered with no live partner");
        continue;
      }
      for (const partner of live) {
        if (!html.includes('data-partner="' + partner.id + '"')) fail("self-test: live partner " + partner.id + " is missing from partner ads");
        for (const name of slotNames) {
          const slot = partner.slots[name];
          if (slot && slot.src2x && !html.includes("../" + slot.src2x + " 2x")) fail("self-test: " + partner.id + " " + name + " is missing its 2x image");
        }
      }
    }
  }
  {
    const empty = renderGlassHub({ reviews: [], howtos: [], articles: [] }, "../");
    if (empty.includes("glass-howtos") || empty.includes("glass-reviews")) fail("self-test: empty glass hub sections must stay hidden");
    if (!isGlassReview({ product: { type: "Gravity bong" } }) || isGlassReview({ product: { type: "Flower, sativa" } })) fail("self-test: glass review classification failed");
    if (glassArticleSection({ path: "/culture/test/", title: "How to clean a bong", tags: [] }) !== "howtos") fail("self-test: glass how-to classification failed");
    const filled = renderGlassHub({ reviews: [], howtos: [{ path: "/culture/test/", title: "How to clean a bong", dek: "", date: "2026-12-30" }], articles: [] }, "../");
    if (!filled.includes("glass-howtos")) fail("self-test: glass how-to section did not render");
    const emptyGear = renderGearHub({ reviews: [], howtos: [], articles: [] }, "../");
    if (emptyGear.includes("gear-howtos") || emptyGear.includes("gear-reviews")) fail("self-test: empty Gear Guide sections must stay hidden");
    const gearTest = gearHubItems({
      reviews: [
        { path: "/reviews/test/flower/", title: "Flower test", date: "2026-12-30", product: { type: "Flower, sativa" } },
        { path: "/reviews/test/dynavap/", slug: "dynavap-vong-x", title: "DynaVap test", date: "2026-12-30", product: { type: "Dry herb vaporizer" } },
        { path: "/reviews/test/extra/", slug: "extra", title: "Tagged gear test", date: "2026-12-31", tags: ["gear"] },
      ],
      culture: [{ path: "/culture/test/", title: "How to clean a bong", dek: "", date: "2026-12-30", tags: ["gear"] }],
    });
    if (gearTest.reviews.length !== 2 || gearTest.howtos.length !== 1 || gearTest.articles.length) fail("self-test: Gear Guide classification failed");
    const gearHtml = renderGearHub(gearTest, "../");
    const gearFeature = gearHtml.slice(gearHtml.indexOf('<article class="wb-feature'), gearHtml.indexOf("</article>"));
    if (!gearFeature.includes("../reviews/test/dynavap/") || !gearHtml.includes('href="../glass/"') || gearHtml.includes('class="wb-badge"')) fail("self-test: Gear Guide spotlight, glass link or seal rule failed");
    if (!filled.includes('href="../gear/"')) fail("self-test: glass breadcrumb is missing Gear Guide");
  }
  if (WORLD) {
    // Around the World: the real content passes, and an entry with no source or a made-up country code fails.
    if (worldProblemsFor(WORLD.data, WORLD.geo).length) fail("self-test: content/around-the-world.json fails its own check");
    const bad = JSON.parse(JSON.stringify(WORLD.data));
    bad.countries[0].sources = [];
    bad.countries.push({ iso: "XXX", name: "Nowhere", status: "legal", rules: ["x"], sources: [{ url: "https://example.com/" }] });
    const probs = worldProblemsFor(bad, WORLD.geo).join("\n");
    if (!/needs at least one source/.test(probs) || !/no map shape/.test(probs) || !/unknown status/.test(probs)) fail("self-test: the Around the World check let an unsourced or unknown entry through");
  }
  // Section check (Dec. 15, 2026): a policy story labeled Lifestyle & Culture, a grow piece filed under culture, and a
  // stub whose label disagrees with its full piece must all fail; the real content must pass.
  if (sectionProblems({ stories, culture, grow }).length) fail("self-test: the real content fails the section check");
  {
    const sl = STATE_LAWS.loadStateLaws(ROOT);
    if (sl) {
      if (STATE_LAWS.stateLawProblems(sl.data, sl.geo).length) fail("self-test: the real state laws data fails its check");
      const bad = JSON.parse(JSON.stringify(sl.data));
      bad.states = bad.states.filter((st) => st.code !== "DC");
      bad.states[0].sources = [];
      const badProblems = STATE_LAWS.stateLawProblems(bad, sl.geo);
      if (!badProblems.some((p) => p.includes("missing DC")) || !badProblems.some((p) => p.includes("needs at least one source"))) fail("self-test: the state laws check passed a file missing D.C. or a source");
      const html = STATE_LAWS.renderStateLawsPage(sl, { prefix: "../" });
      if (!/not legal advice/i.test(html) || !html.includes("Adults 21+")) fail("self-test: the state laws page lost its legal note or 21+ line");
      if ((html.match(/class="sl-state"/g) || []).length !== 51) fail("self-test: the state laws A to Z list does not have 51 entries");
    }
  }
  if (houseByline("2026-12-15") !== "T.S. Post") fail("self-test: a Dec. 15, 2026 piece did not get the T.S. Post byline");
  if (houseByline("2026-12-16") !== "Hunter S. Post" || houseByline("2027-01-04") !== "Hunter S. Post") fail("self-test: a piece dated Dec. 16, 2026 or later did not get the Hunter S. Post byline");
  if (storyCardByline({ date: "2026-12-16", slug: "self-test-byline", link: { href: "https://example.com/" } }) !== "Hunter S. Post") fail("self-test: a new story card is not bylined Hunter S. Post");
  if (storyCardByline({ date: "2026-12-14", slug: "self-test-byline", link: { href: "https://example.com/" } }) !== "T.S. Post") fail("self-test: an older story card lost its T.S. Post byline");
  if (briefHasNonPolicy([{ tag: "Federal" }, { tag: "State" }, { tag: "Courts" }])) fail("self-test: an all-policy daily brief passed the non-policy check");
  if (!briefHasNonPolicy([{ tag: "Federal" }, { tag: "Pop Culture" }])) fail("self-test: a brief with a Pop Culture line failed the non-policy check");
  {
    // Giveaway promo: live before endsAt, off after it, off when disabled.
    const saved = GIVEAWAY_PROMO;
    GIVEAWAY_PROMO = { enabled: true, endsAt: "2026-12-24T23:59:00-08:00" };
    if (!giveawayPromoLive(Date.parse("2026-12-24T23:58:00-08:00"))) fail("self-test: the giveaway promo is off before its end time");
    if (giveawayPromoLive(Date.parse("2026-12-25T00:00:00-08:00"))) fail("self-test: the giveaway promo is still on after its end time");
    GIVEAWAY_PROMO = { enabled: false, endsAt: "2026-12-24T23:59:00-08:00" };
    if (giveawayPromoLive(Date.parse("2026-12-20T12:00:00-08:00"))) fail("self-test: a disabled giveaway promo is on");
    GIVEAWAY_PROMO = saved;
  }
  const badCult = { date: "2026-12-10", slug: "x", category: "Lifestyle & Culture · Federal law", categoryClass: "cult" };
  if (!sectionProblems({ stories: [badCult] }).some((p) => p.includes("policy label"))) fail("self-test: a federal-law story labeled Lifestyle & Culture passed the section check");
  const badFed = { date: "2026-12-10", slug: "y", category: "Lifestyle · Feature", categoryClass: "fed" };
  if (!sectionProblems({ stories: [badFed] }).length) fail("self-test: a fed story with a Lifestyle label passed the section check");
  const growInCulture = { date: "2026-12-10", slug: "z", path: "/culture/z/", category: "Lifestyle & Culture · Feature", categoryClass: "cult", tags: ["genetics"] };
  if (!sectionProblems({ culture: [growInCulture] }).some((p) => p.includes("content/grow/"))) fail("self-test: a genetics piece filed under culture passed the section check");
  const piece = { date: "2026-12-10", slug: "w", path: "/culture/w/", category: "Federal law · Feature", categoryClass: "fed", tags: [] };
  const stub = { date: "2026-12-10", slug: "w", category: "Lifestyle & Culture · Feature", categoryClass: "cult", link: { href: "https://thestonerpost.com/culture/w/" } };
  if (!sectionProblems({ stories: [stub], culture: [piece] }).some((p) => p.includes("make them match"))) fail("self-test: a stub labeled differently from its full piece passed the section check");
  // "In Stoner Terms" (Sean, Dec. 24, 2026): from Dec. 23, 2026 on, every published article longer than 3 paragraphs needs the note.
  if (stonerTermsProblems({ stories, culture, grow, reviews }).length) fail("self-test: the real content fails the In Stoner Terms check");
  {
    const four = "One paragraph here.\n\nTwo paragraph here.\n\nThree paragraph here.\n\nFour paragraph here.";
    const longStory = { date: "2026-12-23", slug: "st-long", body: four, link: { href: "https://example.com/" } };
    if (!stonerTermsProblems({ stories: [longStory] }).length) fail("self-test: a 4-paragraph Dec. 23 story without In Stoner Terms passed");
    if (stonerTermsProblems({ stories: [{ ...longStory, stonerLanguage: "A plain note for readers." }] }).length) fail("self-test: a 4-paragraph story with In Stoner Terms failed");
    if (stonerTermsProblems({ stories: [{ ...longStory, date: "2026-12-22" }] }).length) fail("self-test: a Dec. 22 story was held to the In Stoner Terms rule");
    if (stonerTermsProblems({ stories: [{ ...longStory, body: "One.\n\nTwo.\n\nThree." }] }).length) fail("self-test: a 3-paragraph story was required to carry In Stoner Terms");
    const longPiece = { date: "2026-12-24", slug: "st-piece", path: "/culture/st-piece/", body: ["a", "b", "c", "d", { type: "h2", html: "Head" }] };
    if (!stonerTermsProblems({ culture: [longPiece] }).length) fail("self-test: a 4-paragraph culture piece without In Stoner Terms passed");
    if (!stonerTermsProblems({ grow: [{ ...longPiece, path: "/grow/st-piece/" }] }).length) fail("self-test: a 4-paragraph grow piece without In Stoner Terms passed");
    if (!stonerTermsProblems({ reviews: [{ ...longPiece, path: "/reviews/x/" }] }).length) fail("self-test: a 4-paragraph review without In Stoner Terms passed");
    if (stonerTermsProblems({ reviews: [{ ...longPiece, publish: false }] }).length) fail("self-test: an unpublished review draft was held to the In Stoner Terms rule");
    const stub = { date: "2026-12-24", slug: "st-piece", body: "One.\n\nTwo.", link: { href: "https://thestonerpost.com/culture/st-piece/" } };
    if (stonerTermsProblems({ stories: [stub], culture: [{ ...longPiece, stonerLanguage: "The full piece explains it." }] }).length) fail("self-test: a stub covered by its full piece failed the In Stoner Terms check");
    const label = renderStonerLanguage({ stonerLanguage: "A plain note for readers." });
    if (!label.includes(`>${STONER_TERMS_LABEL}<`) || label.includes("Stoner Language")) fail("self-test: the callout label is not the current In Stoner Terms label");
  }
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
    houseStyleSelfTest();
    const older = fs.readFileSync(path.join(out, "editions", "2026-12-02", "index.html"), "utf8");
    if (!older.includes(">Archive<")) fail("self-test: older edition is missing Archive");
    if (!older.includes('class="menu-poster k-shop"') || !older.includes(`href="${MERCH_SHOP_URL}"`) || !older.includes(">Shop</span>")) fail("self-test: older edition is missing Shop");
    if (!older.includes("Hemp Farmers to Congress")) fail("self-test: older edition lost its story");
    buildSite({ editions: [base], potw, strain, recipe, culture, grow, stories, reviews, outDir: outOne });
    {
      const sample = 'Read [A & B](https://example.com/?a=1&b=2), [our guide](/grow/#submit) and <a href="https://example.org/" target="_blank" rel="noopener">existing</a>. <b>escaped</b> *italic*';
      const want = [
        '<a class="body-link" href="https://example.com/?a=1&amp;b=2" rel="noopener" target="_blank">A &amp; B</a>',
        '<a class="body-link" href="/grow/#submit">our guide</a>',
        '<a class="body-link" href="https://example.org/" rel="noopener" target="_blank">existing</a>',
        '&lt;b&gt;escaped&lt;/b&gt; <em>italic</em>',
      ];
      for (const rendered of [s1Paragraphs(sample), paragraphs(sample)]) {
        for (const w of want) if (!rendered.includes(w)) fail("self-test: inline story links did not render: " + w + " in " + rendered);
      }
      const oldAnchor = '<a href="https://example.org/">existing</a>';
      const col = renderColumnBlock({ type: "ul", html: "<li>" + oldAnchor + " [new](https://example.com/)</li>" });
      if (col !== '<ul><li>' + oldAnchor + ' <a class="body-link" href="https://example.com/" rel="noopener" target="_blank">new</a></li></ul>') fail("self-test: HTML column links did not render: " + col);
      if (richText("[bad](javascript:alert(1))").includes("<a")) fail("self-test: unsafe link rendered");
      const cols = renderColumnBlock("Read [source](https://example.com/) and *[Book](https://example.org/)*");
      if (!cols.includes('<a class="body-link" href="https://example.com/" rel="noopener" target="_blank">source</a>')) fail("self-test: column string links did not render: " + cols);
    }
    console.log("self-test ok");
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
    fs.rmSync(outOne, { recursive: true, force: true });
  }
}

// Moved pages (Dec. 9, 2026). Each old URL gets a redirect stub, generated on every build: a canonical link to the
// new URL, a meta refresh and a JavaScript location.replace (same pattern as /events/ and /lifestyle/). GitHub Pages
// cannot send server 301s. No noindex: the self-test forbids noindex on every page, and Google treats a refresh of
// 0 seconds plus a canonical to the new URL as a permanent redirect.
const REDIRECTS = [
  {
    // Sean, Dec. 15, 2026: the seed-pack explainer is a grow piece, not Lifestyle & Culture.
    from: "/culture/f1-f2-s1-breeding-terms-explained/",
    to: "/grow/f1-f2-s1-breeding-terms-explained/",
    title: "F1, F2, S1, BX: The Letters on a Seed Pack, Decoded · The Stoner Post Grow",
    label: "This article",
    section: "Grow",
  },
  {
    from: "/culture/when-to-harvest-check-the-trichomes/",
    to: "/grow/when-to-harvest-check-the-trichomes/",
    title: "Ready to Chop? Check the Trichomes, Not the Calendar · The Stoner Post Grow",
    label: "This article",
    section: "Grow",
  },
];

function writeRedirectStubs(outDir, showArchive) {
  for (const r of REDIRECTS) {
    const fromDir = path.join(outDir, r.from.replace(/^\/|\/$/g, ""));
    if (fs.existsSync(path.join(fromDir, "index.html"))) fail(`Redirect stub ${r.from} would overwrite an existing page`);
    const target = path.join(outDir, r.to.replace(/^\/|\/$/g, ""), "index.html");
    if (!fs.existsSync(target)) fail(`Redirect ${r.from} points to ${r.to}, which the build did not write`);
    const depth = r.from.split("/").filter(Boolean).length;
    const rel = "../".repeat(depth) + r.to.replace(/^\//, "");
    fs.mkdirSync(fromDir, { recursive: true });
    fs.writeFileSync(path.join(fromDir, "index.html"), pageShell(
      r.title,
      `${r.label} now lives in ${r.section} at ${r.to}.`,
      r.to,
      "../".repeat(depth),
      `<main id="top" class="wrap"><section class="sec"><div class="sec-h"><h2>${esc(r.section)}</h2><p>${esc(r.label)} now lives in ${esc(r.section)}. It moved to <a href="${esc(rel)}">${esc(r.to)}</a>.</p></div></section></main>`,
      showArchive,
      undefined,
      undefined,
      undefined,
      rel,
    ));
  }
}

// House style lint (Sean, Dec. 9, 2026): "take 'Why it matters:' phrasing out of all future articles. That is a key
// indicator of AI written content." / "same with anything else that indicates or points toward ai." Sean approved
// scrubbing the existing published content at 1:29 PM PT on Dec. 9, 2026, so the lint covers every content file,
// whatever its date. See "House style: sound human" in README.md.
const STYLE_BANNED = [
  ["Why it matters", /\bwhy it matters\b/i],
  ["Bottom line", /\bbottom line\b/i],
  ["Key takeaways", /\bkey takeaways?\b/i],
  ["The takeaway:", /\bthe takeaway\s*:/i],
  ["What's next: (as a label)", /(^|[\n.!?"”])\s*what['’]s next\s*:/i],
  // Paragraph- or sentence-starting labels (added Dec. 9, 2026, 1:35 PM PT: leftovers Sean's "anything else that points toward AI" covers).
  ["What happens next: (as a label)", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*what happens next\s*:/i],
  ["Here's the headline version:", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*here['’]s the headline version\s*:/i],
  ["One caution:", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*one caution\s*:/i],
  ["Our read:", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*our read\s*:/i],
  ["What's at stake:", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*what['’]s at stake\s*:/i],
  ["The upshot:", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*the upshot\s*:/i],
  ["Big picture:", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*(the )?big picture\s*:/i],
  ["What this is, and what it isn't:", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*what this is,? and what it isn['’]t\s*:/i],
  ["What it is and what it isn't:", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*what it is,? and what it isn['’]t\s*:/i],
  ["The long game:", /(^|[\n.!?"”>])\s*(<(strong|b|em)>)?\s*the long game\s*:/i],
  // Colon lead-in labels, matched anywhere in the copy (final pass, Dec. 9, 2026, 1:42 PM PT). The "Our Take:" section tag
  // in the ticker and the "Sources:" list line are exempt (see houseStyleProblems).
  ["Translation: (as a label)", /\btranslation\s*:/i],
  ["Zoom out:", /\bzoom out\s*:/i],
  ["The short version: / Short version:", /\b(the )?short version\s*:/i],
  ["Quick note for the record:", /\bquick note for the record\s*:/i],
  ["One wrinkle:", /(^|[\s>"”(])one wrinkle\s*:/i],
  ["House rules first:", /\bhouse rules first\b/i],
  ["Our math:", /(^|[\s>"”(])our math\s*:/i],
  ["What survives:", /\bwhat survives\s*:/i],
  ["The twist:", /\bthe twist\s*:/i],
  ["We'll say this:", /\bwe['’]?ll say this\s*:/i],
  ["What to do:", /\bwhat to do\s*:/i],
  ["Start with the name:", /\bstart with the name\s*:/i],
  ["Our take: (in body copy)", /\bour take\s*:/i],
  ["The catch:", /\bthe catch\s*:/i],
  ["The kicker:", /\bthe kicker\s*:/i],
  ["Here's the thing:", /\bhere['’]s the thing\s*:/i],
  ["The good news:", /\bthe good news\s*:/i],
  ["The bad news:", /\bthe bad news\s*:/i],
  ["Spoiler:", /\bspoiler( alert)?\s*:/i],
  ["Plot twist:", /\bplot twist\s*:/i],
  ["New in the House version:", /\bnew in the house version\s*:/i],
  ["The lesson for readers is simple:", /\bthe lesson for readers is simple\s*:/i],
  ["Here's what you need to know", /\bhere['’]s what you need to know\b/i],
  ["TL;DR", /\btl;?\s?dr\b/i],
  ["It's worth noting", /\bworth noting\b/i],
  ["It's important to note", /\bimportant to note\b/i],
  ["delve", /\bdelv(e|es|ed|ing)\b/i],
  ["dive in / dive into", /\bdiv(e|es|ed|ing) in(to)?\b/i],
  ["let's unpack", /\blet['’]?s unpack\b/i],
  ["navigate the (complex) landscape", /\bnavigat\w*\s+(through\s+)?the\s+(\w+\s+)?landscape\b/i],
  ["in today's fast-paced", /\bin today['’]s fast[- ]paced\b/i],
  ["in a world where", /\bin a world where\b/i],
  ["ever-evolving", /\bever[- ]evolving\b/i],
  ["game-changer", /\bgame[- ]?changer\b/i],
  ["a testament to", /\btestament to\b/i],
  ["tapestry", /\btapestr(y|ies)\b/i],
  ["plays a pivotal role", /\bpivotal role\b/i],
  ["underscores the importance", /\bunderscor\w*\s+the importance\b/i],
  ["at the end of the day", /\bat the end of the day\b/i],
  ["in conclusion", /\bin conclusion\b/i],
  ["only time will tell", /\bonly time will tell\b/i],
  ["buckle up", /\bbuckle up\b/i],
  ["stay tuned", /\bstay tuned\b/i],
  ["It's not just X, it's Y", /\bnot just\b[^.!?\n]{0,120}?,\s*(it['’]s|it is|they['’]re|they are)\b/i],
  ["not only X but also Y", /\bnot only\b[^.!?\n]{0,120}?\bbut (also\b)?/i],
  // Added Dec. 15, 2026 (Sean: "Fix all of this and all ai slop on the site"). Recurring tells found in the sweep, plus the
  // stock words Sean's list names. A proper name such as Rhode Island's "Cannabis Market Landscape" dashboard is allowed.
  ["Why this matters", /\bwhy (this|that) matters\b/i],
  ["In short,", /\bin short,/i],
  ["Put simply", /\b(put|stated|to put it) simply\b/i],
  ["In other words,", /\bin other words,/i],
  ["Stepping back,", /\bstepping back,/i],
  ["Formulaic section heading (What to watch, How we got here, The California angle, What comes next)", /^\s*(what to watch( next| for)?|how we got here|the (southern )?california angle\b.*|what comes next|what['’]s next|the takeaway)\s*$/i],
  ["landscape", /(?<!market )\blandscapes?\b/i],
  ["navigate", /\bnavigat(e|es|ed|ing)\b/i],
  ["unpack", /\bunpack(s|ed|ing)?\b/i],
  ["pivotal", /\bpivotal\b/i],
  ["underscores", /\bunderscor(es|ed|ing)\b/i],
  ["crucial", /\bcrucial(ly)?\b/i],
  ["robust", /\brobust\b/i],
  ["seamless", /\bseamless(ly)?\b/i],
  ["elevate", /\belevat(e|es|ed|ing)\b/i],
  ["whether you're X or Y", /\bwhether you['’]re\b/i],
  ["in today's world", /\bin today['’]s world\b/i],
];
const STYLE_EM_DASH_LIMIT = 1;

function styleStrings(value, out, keyPath = []) {
  if (typeof value === "string") out.push({ text: value, keyPath });
  else if (Array.isArray(value)) value.forEach((v, i) => styleStrings(v, out, keyPath.concat(String(i))));
  else if (value && typeof value === "object") Object.entries(value).forEach(([k, v]) => styleStrings(v, out, keyPath.concat(k)));
  return out;
}

// Exempt uses of colon labels: the "Our Take:" section tag that opens a ticker item, and a "Sources:" list line.
const STYLE_EXEMPT = [
  { name: "Our take: (in body copy)", test: (entry) => entry.keyPath[0] === "ticker" && /^\s*(new:\s*)?our take\s*:/i.test(entry.text) },
];

function styleContentFiles(contentDir) {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith(".json")) files.push(full);
    }
  };
  if (fs.existsSync(contentDir)) walk(contentDir);
  return files;
}

// Returns a list of problems (empty when the content passes). Pure, so the self-test can point it at a temp folder.
function houseStyleProblems(contentDir) {
  const problems = [];
  for (const file of styleContentFiles(contentDir)) {
    const rel = (file.startsWith(ROOT + path.sep) ? path.relative(ROOT, file) : path.relative(contentDir, file)).split(path.sep).join("/");
    let data;
    try {
      data = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (err) {
      continue; // the normal loaders report invalid JSON
    }
    const strings = styleStrings(data, []);
    for (const entry of strings) {
      // Source addresses are not editorial copy; check the visible text of each link only.
      const styleText = entry.text.replace(/https?:\/\/(?:[^\s()"<>]|\([^\s()]*\))+/g, " ");
      for (const [name, re] of STYLE_BANNED) {
        if (!re.test(styleText)) continue;
        if (STYLE_EXEMPT.some((x) => x.name === name && x.test(entry))) continue;
        problems.push(`${rel}: banned phrase "${name}" (house style: sound human, see README)`);
      }
    }
    const dashes = strings.reduce((n, entry) => n + (entry.text.match(/\u2014|&mdash;|&#8212;|&#x2014;/gi) || []).length, 0);
    if (dashes > STYLE_EM_DASH_LIMIT) {
      problems.push(`${rel}: ${dashes} em dashes; house style allows at most ${STYLE_EM_DASH_LIMIT} per piece`);
    }
  }
  return problems;
}

function lintHouseStyle(contentDir = path.join(ROOT, "content")) {
  const problems = houseStyleProblems(contentDir);
  if (problems.length) fail(`House style lint failed:\n  ${problems.join("\n  ")}`);
}

async function main() {
  lintHouseStyle();
  loadSite();
  loadGiveawayPromo();
  loadExtras();
  loadWorld();
  const editions = loadEditions();
  const potw = loadPotw();
  const strain = loadStrain();
  const recipe = loadRecipe();
  const pastRecipes = loadPastRecipes(recipe);
  const includeDrafts = process.argv.includes("--drafts");
  const culture = loadColumns("culture", "The Stoner Post Culture Desk", includeDrafts);
  const grow = loadColumns("grow", "The Stoner Post Grow Desk", includeDrafts);
  const stories = loadStories();
  const reviews = loadReviews(includeDrafts);
  checkSections({ stories, culture, grow });
  checkStonerTerms({ stories, culture, grow, reviews });
  if (process.argv.includes("--self-test")) {
    selfTest(editions, potw, strain, recipe, culture, grow, stories, reviews);
    return;
  }
  const outDir = path.join(ROOT, "dist");
  buildSite({ editions, potw, strain, recipe, pastRecipes, culture, grow, stories, reviews, outDir });
  await require("./responsive-images").run(outDir, ROOT);
  const archive = editions.length > 1 ? "archive page on" : "no archive link";
  console.log(`Built ${editions.length} edition(s) → dist/ (${archive})`);
  console.log(`Latest: ${editions[0].date} · picture week of ${potw.weekOf} · ${potw.bytes} bytes`);
}

Promise.resolve().then(main).catch((err) => {
  console.error(err.site ? err.message : err.stack);
  process.exit(1);
});
