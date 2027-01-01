"use strict";
// Responsive images (Sean, Dec. 11, 2026: "faster-loading images"). Runs after the site is written to dist/.
// For each content <img> it writes AVIF and WebP copies at several widths into dist/images/r/, and rewrites the
// tag as <picture> with srcset and sizes. Width and height stay on the <img>, so the layout does not shift.
// Outputs are generated at build time and never committed. They are cached in .image-cache/ (gitignored), keyed by
// the source bytes plus the settings, so rebuilds are quick. sharp drops all metadata, so EXIF and GPS never ship.
// If sharp is not installed the step is skipped with a warning and the plain <img> tags stay as they were.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const WIDTHS = [400, 800, 1200, 1600];
const AVIF = { quality: 50, effort: 4 };
const WEBP = { quality: 74, effort: 5 };
const JPEG = { quality: 78, mozjpeg: true };
const SETTINGS_ID = JSON.stringify({ WIDTHS, AVIF, WEBP, JPEG, v: 1 });

// sizes: how wide the image is drawn, mobile first. Keys are the class on the <img>, or a context name.
const SIZES = {
  hero: "(max-width: 800px) calc(100vw - 40px), 720px",
  slide: "(max-width: 980px) calc(100vw - 40px), 720px",
  "river-thumb": "(max-width: 640px) calc(100vw - 40px), 200px",
  "fc-img": "(max-width: 640px) calc(50vw - 28px), 270px",
  "rk-img": "80px",
  "s1-hero-img": "100vw",
  "s1-break-img": "100vw",
  "tease-thumb": "(max-width: 640px) calc(100vw - 40px), 370px",
  "pin-card-img": "96px",
  potw: "(max-width: 800px) calc(100vw - 40px), 1140px",
  default: "(max-width: 800px) calc(100vw - 40px), 720px",
};


// sharp is a free npm package. The publish workflow cannot be edited from here (the push token has no workflow scope),
// so when sharp is missing the build installs it itself into .image-tools/ (gitignored, not committed). Set
// TSP_NO_IMAGE_INSTALL=1 to skip that network step.
function loadSharp(rootDir) {
  try { return require("sharp"); } catch (e) { /* not installed in the repo */ }
  const toolsDir = path.join(rootDir, ".image-tools");
  try { return require(path.join(toolsDir, "node_modules", "sharp")); } catch (e) { /* not installed yet */ }
  if (process.env.TSP_NO_IMAGE_INSTALL === "1" || process.env.CI_SKIP_SHARP === "1") return null;
  try {
    fs.mkdirSync(toolsDir, { recursive: true });
    if (!fs.existsSync(path.join(toolsDir, "package.json"))) fs.writeFileSync(path.join(toolsDir, "package.json"), '{"name":"image-tools","private":true}\n');
    console.log("Installing sharp for responsive images (one time)...");
    require("child_process").execSync("npm install --no-audit --no-fund --loglevel=error sharp@0.35.6", { cwd: toolsDir, stdio: "inherit", timeout: 240000 });
    return require(path.join(toolsDir, "node_modules", "sharp"));
  } catch (e) {
    console.warn(`sharp install failed: ${e.message}`);
    return null;
  }
}

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function attr(tag, name) {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return m ? m[1] : null;
}

function skipImage(tag, src) {
  if (!src || /^(https?:|data:|\/\/)/.test(src)) return true;
  if (!/\.(webp|jpe?g|png)$/i.test(src)) return true; // svg logos
  if (/house-ads\//.test(src)) return true; // small game art and icons
  if (/images\/partner-ads\//.test(src)) return true; // partner banners are already sized; animated art must not be flattened
  if (/images\/articles\/spot\//.test(src)) return true; // Style #1 transparent spot art: a flattened JPEG fallback would lose the alpha
  if (/images\/giveaway\//.test(src)) return true; // promo banners are already sized, and sit inside their own <picture>
  if (/-og\.(jpe?g|png)$/i.test(src)) return true;
  if (/\sdata-preview\b/.test(tag) || /\shidden\b/.test(tag)) return true;
  return false;
}

function sizesFor(tag, html, index) {
  const cls = (attr(tag, "class") || "").split(/\s+/);
  for (const c of cls) if (SIZES[c]) return SIZES[c];
  const before = html.slice(Math.max(0, index - 400), index);
  if (/lead-x-link[^>]*>\s*$/.test(before)) return SIZES.slide;
  if (/potw-band[^>]*>\s*$/.test(before)) return SIZES.potw;
  return SIZES.hero;
}

async function run(distDir, rootDir) {
  const sharp = loadSharp(rootDir);
  if (!sharp) {
    console.warn("Responsive images skipped: sharp is not installed and could not be installed. Pages keep their plain <img> tags.");
    return { skipped: true };
  }
  sharp.concurrency(Math.max(1, require("os").cpus().length));
  const cacheDir = path.join(rootDir, ".image-cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const outRoot = path.join(distDir, "images", "r");
  const jobs = new Map(); // cache key -> {src, width, format, file}
  const plans = new Map(); // source path -> plan
  const htmlFiles = walk(distDir).filter((f) => f.endsWith(".html"));
  const stats = { pages: 0, images: 0, generated: 0, cached: 0, bytes: 0 };

  const sourceOf = (htmlFile, src) => {
    const clean = src.split(/[?#]/)[0];
    const abs = clean.startsWith("/") ? path.join(distDir, clean) : path.resolve(path.dirname(htmlFile), clean);
    return abs;
  };

  async function planFor(abs) {
    if (plans.has(abs)) return plans.get(abs);
    if (!fs.existsSync(abs)) { plans.set(abs, null); return null; }
    const buf = fs.readFileSync(abs);
    const meta = await sharp(buf).metadata();
    const rotated = meta.orientation && meta.orientation >= 5;
    const w = rotated ? meta.height : meta.width;
    const h = rotated ? meta.width : meta.height;
    if (!w || w < 200) { plans.set(abs, null); return null; }
    const hash = crypto.createHash("sha1").update(buf).update(SETTINGS_ID).digest("hex").slice(0, 12);
    const rel = path.relative(path.join(distDir, "images"), abs).replace(/\.[^.]+$/, "").replace(/[\\/]/g, "__");
    const widths = WIDTHS.filter((x) => x < w);
    widths.push(Math.min(w, 1600));
    const uniq = [...new Set(widths)].sort((a, b) => a - b);
    const plan = { hash, rel, widths: uniq, w, h, abs };
    plans.set(abs, plan);
    return plan;
  }

  const rewrites = [];
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    const matches = [...html.matchAll(/<img\b[^>]*>/g)];
    if (!matches.length) continue;
    const edits = [];
    for (const m of matches) {
      const tag = m[0];
      const src = attr(tag, "src");
      if (skipImage(tag, src)) continue;
      const abs = sourceOf(file, src);
      const plan = await planFor(abs);
      if (!plan) continue;
      let start = m.index, end = m.index + tag.length;
        if (attr(tag, "data-mobile-src")) {
          const before = html.lastIndexOf('<picture class="s1-hero-art-directed">', m.index);
          const after = "</picture>";
          if (before >= 0 && html.slice(end, end + after.length) === after) {
            start = before;
            end += after.length;
          }
        }
        edits.push({ start, end, tag, src, plan, sizes: sizesFor(tag, html, m.index) });
    }
    if (edits.length) rewrites.push({ file, html, edits });
  }

  // Generate (or reuse) every variant.
  const urlFor = new Map(); // abs -> {prefix used in dist path}
  const needed = new Map();
  for (const { edits } of rewrites) for (const e of edits) needed.set(e.plan.abs, e.plan);
  const queue = [...needed.values()];
  const variants = new Map(); // abs -> {avif:[{w,url}], webp:[...], jpg}
  async function makeOne(plan, width, format) {
    const ext = format === "jpeg" ? "jpg" : format;
    const name = `${plan.rel}-${plan.hash}-${width}.${ext}`;
    const cached = path.join(cacheDir, name);
    const dest = path.join(outRoot, name);
    if (fs.existsSync(cached) && fs.statSync(cached).size > 0) stats.cached++;
    else {
      let img = sharp(plan.abs).rotate().resize({ width, withoutEnlargement: true });
      if (format === "avif") img = img.avif(AVIF);
      else if (format === "webp") img = img.webp(WEBP);
      else img = img.flatten({ background: "#ffffff" }).jpeg(JPEG);
      // Write to a temp name, then rename, so a stopped build never leaves a half-written file in the cache.
      const tmp = `${cached}.tmp-${process.pid}-${Math.random().toString(36).slice(2)}`;
      await img.toFile(tmp); // sharp writes no metadata unless asked
      fs.renameSync(tmp, cached);
      stats.generated++;
    }
    fs.mkdirSync(outRoot, { recursive: true });
    fs.copyFileSync(cached, dest);
    stats.bytes += fs.statSync(dest).size;
    return `images/r/${name}`;
  }
  const workers = Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const plan = queue.shift();
      const v = { avif: [], webp: [], jpg: null };
      for (const width of plan.widths) {
        v.avif.push({ w: width, url: await makeOne(plan, width, "avif") });
        v.webp.push({ w: width, url: await makeOne(plan, width, "webp") });
      }
      v.jpg = { w: plan.widths[plan.widths.length - 1], url: await makeOne(plan, plan.widths[plan.widths.length - 1], "jpeg") };
      variants.set(plan.abs, v);
    }
  });
  await Promise.all(workers);

  // Rewrite the HTML. Paths are relative to each page, like the original src.
  for (const { file, html, edits } of rewrites) {
    let out = "";
    let pos = 0;
    for (const e of edits) {
      const v = variants.get(e.plan.abs);
      const dirOfSrc = e.src.slice(0, e.src.length - e.src.split("/").pop().length); // keeps ../ prefixes
      const imagesIdx = dirOfSrc.lastIndexOf("images/");
      const prefix = imagesIdx >= 0 ? dirOfSrc.slice(0, imagesIdx) : "";
      const set = (list) => list.map((x) => `${prefix}${x.url} ${x.w}w`).join(", ");
      let img = e.tag;
      const webpSet = set(v.webp);
      img = img.replace(/\ssrc="[^"]*"/, ` src="${prefix}${v.jpg.url}" srcset="${webpSet}" sizes="${e.sizes}"`);
      if (!/\swidth="/.test(img) || !/\sheight="/.test(img)) {
        img = img.replace(/\swidth="[^"]*"/, "").replace(/\sheight="[^"]*"/, "");
        img = img.replace(/<img/, `<img width="${e.plan.w}" height="${e.plan.h}"`);
      }
      const mobileSrc = attr(e.tag, "data-mobile-src");
      img = img.replace(/\sdata-mobile-src="[^"]*"/, "");
      const mobileSource = mobileSrc ? '<source media="(max-width: 599px)" srcset="' + mobileSrc + '">' : "";
      const picture = `<picture${mobileSrc ? ' class="s1-hero-art-directed"' : ''}>${mobileSource}<source type="image/avif" srcset="${set(v.avif)}" sizes="${e.sizes}"><source type="image/webp" srcset="${webpSet}" sizes="${e.sizes}">${img}</picture>`;
      out += html.slice(pos, e.start) + picture;
      pos = e.end;
      stats.images++;
    }
    out += html.slice(pos);
    fs.writeFileSync(file, out);
    stats.pages++;
  }
  console.log(`Responsive images: ${stats.images} <img> tags on ${stats.pages} pages, ${stats.generated} files made, ${stats.cached} reused from cache, ${Math.round(stats.bytes / 1024)} KB in dist/images/r`);
  return stats;
}

module.exports = { run };

if (require.main === module) {
  const root = path.join(__dirname, "..");
  run(path.join(root, "dist"), root).catch((err) => { console.error(err); process.exit(1); });
}
