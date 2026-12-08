# The Stoner Post

The Stoner Post is a cannabis magazine for adults 21+, published by BurnsChronik Studios in Temecula, CA. A new edition comes out every day by 8:00 AM Pacific.

- Custom domain: https://thestonerpost.com
- Corrections: tips@thestonerpost.com

The live site is static HTML. A push to `main` runs `node scripts/build.js` in GitHub Actions and deploys the `dist/` folder to GitHub Pages. The action uses the free GitHub-hosted runner. It does not install packages or call an API.

`notes/` is source material and is never published. Do not put an edition file there.

## Brand

Set by Sean on Dec. 8, 2026, after Legal cleared the marks. The official slogan is **Top Shelf News**. It replaces the old slogan "Top Shelf News. Mellow Delivery."

- **Name:** write **The Stoner Post™** on the first mention and on prominent uses. In new features and opinion pieces, that means the first mention only. Later mentions in the same piece are plain "The Stoner Post".
- **Slogan:** write **Top Shelf News** when the slogan is shown, **without** a ™. Sean, Dec. 8, 2026 (11:11 PM): "remove the trademarks on News, leave on the post." / "Do that site wide." The ™ stays on **The Stoner Post™**.
- Don't put ™ on every prose mention, and don't add it to per-article `<title>` tags.
- Never write "SNN" or "Stoner News Network" in public copy.
- Where the marks sit on the site (all built in `scripts/build.js` and `scripts/partials/footer-cols.html`, from the `BRAND_TM`, `SLOGAN` and `TRADEMARK_LINE` constants):
  - Masthead: the left-hand tagline slot under the date ends with "Top Shelf News". On screens 1100px wide or less that slot is hidden.
  - Footer: a brand line "The Stoner Post™ · Top Shelf News" under the footer logo, and the line "The Stoner Post and Top Shelf News are trademarks of BurnsChronik Studios." at the end of the bottom fine print, on every page.
  - About page: the heading is "About The Stoner Post™", and the dek says "Our slogan is Top Shelf News."
  - Editorial Policy: the first mention in the dek is "The Stoner Post™".
  - Meta: `og:site_name` is "The Stoner Post™". The homepage and feed default description starts "The Stoner Post: Top Shelf News."
  - Newsletter signup blurbs (homepage and footer) start with "Top Shelf News."
  - The RSS feeds `feed.xml` and `feed-full.xml` use that default description as the channel description.
- The logo images (the compact wordmark SVGs, the OG share image, the press-kit logo and PDF) belong to the Art Director. Don't edit them for the marks.
- The build fails if the homepage shows the old slogan or loses the slogan or trademark line.

## Publishing days

`content/site.json` has `schedule` and `submitEndpoint`.

- `"daily"` (current): the masthead, footer, about line, archive line, and meta description say a new edition comes out every day by 8:00 AM Pacific.
- `"mwf"`: those same lines say Monday, Wednesday, and Friday.
- `"weekly"`: those same lines say a new edition comes out every Monday.

Have the day's new stories and module refresh on `main` by 8:00 AM Pacific. The homepage is a rolling front page: older stories stay up, and new ones are added on top. `/editions/YYYY-MM-DD/` stays as that day's roundup. Weekly features stay on their own cadence: Picture of the Week and Infused Recipe of the Week refresh on Mondays, Grow Tips runs each Wednesday from the The Stoner Post Grow Desk, and Strain of the Month changes once a month.

## How the pages fit together

The front page is the tabloid: one lead story, a secondary row, a Latest river, then the section modules. The sticky nav links to the section pages. On a narrow screen the nav collapses to a Menu button. The open Menu drawer uses the Layout 2 Wide Poster Stack on phones: the 14 section links and Shop are full-width duotone poster bars, and About and Archive sit below under a More label. Shop opens the merch store at `https://shop.thestonerpost.com/` in a new tab. On desktop the same posters sit in a 2-column grid.

The site opens in dark mode. A Light / Dark control in the header stores the choice in localStorage on that device. It does not set a cookie. If the reader has never used the control and their system is set to light, the page follows that. After they pick a theme, the page keeps that choice.

| Page | What it shows | File that feeds it |
| --- | --- | --- |
| `/` | Lead story, What You Need to Know Today, secondary row, Latest river, Local Vibe, Glass & Head Shop Deals, then Deals, Munchies, Food Day, Picks, Picture of the Week, Recipe, Strain, Grow, Lifestyle & Culture, and Pop Culture | `content/stories/` plus the latest edition's daily modules |
| `/news/YYYY/MM/DD/slug/` | One story: headline, dek, summary, source, date, section, share, and NewsArticle data | `content/stories/YYYY-MM-DD-slug.json` |
| `/news/` | News only: federal and state policy, courts, business and science (`categoryClass` `fed`, `state`, `biz`, `sci`), newest first, plus News-section features from `content/culture/`. Pop Culture and Lifestyle & Culture stories are not listed here (Dec. 15, 2026) | `content/stories/` and `content/culture/` |
| `/pop-culture/` | Stories tagged Pop Culture (`categoryClass` `pop`), newest first | `content/stories/` |
| `/lifestyle/` | Redirects to `/culture/` (GitHub Pages has no server redirects, so this is a static redirect page) | built by `scripts/build.js` |
| `/reviews/` and `/reviews/YYYY/MM/DD/slug/` | The Weekly Burn. No review is published until Sean signs off | `content/reviews/YYYY-MM-DD-slug.json` |
| `/editions/YYYY-MM-DD/` | That day's roundup. The URL stays up after newer stories land | `content/editions/YYYY-MM-DD.json` and the stories dated that day |
| `/deals/` | SoCal Deals, including shops closest to Temecula, then Glass & Head Shop Deals | each edition's `deals` and `content/glass-deals.json` |
| `/local-vibe/` | Local Vibe (renamed from Local Events, Dec. 9, 2026): SoCal events in three sections, Cannabis Events, then Concerts, then More Local Vibe (soonest first within each); past events drop off at build time | `content/local-vibe.json` |
| `/events/` | Redirects to `/local-vibe/` (static redirect stub) | built by `scripts/build.js` |
| `/munchies/` | National Food Day and the munchies list | each edition's `foodDay` and `munchies` |
| `/culture/` and `/culture/<slug>/` | Lifestyle & Culture: pieces from `content/culture/` whose `categoryClass` is `cult` or `life`, plus stories tagged `cult` or `life`, newest first. Every long piece's URL is `/culture/<slug>/`, but a policy, business or science feature there lists in News and carries a News label and breadcrumb (see "Sections and categories") | `content/culture/YYYY-MM-DD-slug.json` and `content/stories/` |
| `/grow/` and `/grow/<slug>/` | Grow Tips, newest first, plus Submit your grow | `content/grow/YYYY-MM-DD-slug.json` |
| `/strains/` | Strain of the Month and each edition's Picks | `content/strain-of-the-month.json` and each edition's `picks` |
| `/recipes/` | Infused Recipe of the Week, with the print button | `content/recipe-of-the-week.json` |
| `/photos/` | Picture of the Week and Submit your shot | `content/picture-of-the-week.json` |
| `/archive/` | Every edition, newest first. The nav link appears only when a second edition exists | the edition files |

## State laws map

`/state-laws/` is the interactive state cannabis laws map (added Dec. 17, 2026). It sits in the nav after News and World.

- Data: `content/state-laws.json`. One entry per state plus D.C. with `status` (`adult`, `medical`, `lowthc`, `none`), optional `decrim`, `possession`, `homeGrow`, `note`, `sources`, and an optional `hemp` block (`stance` `keeps` or `split`, `what`, dated `sources`) for states pushing back on the Dec. 11, 2026 federal hemp THC ban. `checked` is the date every source was opened. The house style lint covers this file.
- Every status and limit links its source. If a source can't be opened or sources disagree, leave the detail out and say so in `note`. Never fill a limit from memory.
- Shapes: `scripts/data/us-states.json`, built from the U.S. Census Bureau 2023 cartographic boundary file `cb_2023_us_state_20m` (public domain, a U.S. government work), projected and simplified by us. No map service, no tracking, no outside requests.
- Code: `scripts/state-laws.js` (check and render) and `scripts/partials/state-map.js.html` (tap, menu, keyboard and the hemp toggle). The build fails if a state is missing, a state has no source, or a hemp entry has no dated source. `--self-test` proves the check catches a missing D.C. and a missing source.
- The page carries a not-legal-advice line and the 21+ line. Keep both.

## Pending laws (dock and tracker)

Added Dec. 23, 2026. Data lives in `content/pending-laws.json`; code in `scripts/pending-laws.js`; styles at the end of `assets/css/style.css`; scripts in `scripts/partials/pending-dock.js.html` and `scripts/partials/pending-tracker.js.html`.

- `pending` holds states with a bill, ballot measure or rule on the way. `decided` holds measures voters already settled (shown only under the "Decided Nov. 2026" filter). Every item needs `state`, `code`, `category`, `statusLabel`, `bills`, `billNumbers` (empty list when no bill number exists yet; never guess one), `summary`, `nextMilestone` (plus `nextDate` when it is a firm date), `ticker` (pending items) and `source` with `name`, an https `url` and a `date`. `dateKind: "read"` marks an agency page with no publish date (shown as "read" plus the date).
- `checkedDate` is the day we opened every source. Update it only after re-checking all of them. The build fails on a missing field, an unknown state or a changed disclaimer.
- The "Laws in your state" dock (bottom-right pill with the mini map and the "N states moving" count) is added to every page except `/state-laws/`. The count is the length of `pending`. The map colors come from `content/state-laws.json` (adult-use states) and the pending list. The build writes `images/us-laws-map-dark.svg` and `images/us-laws-map-light.svg` for it. It shrinks on scroll down, returns on scroll up, hides at the footer, and the x keeps it small (`localStorage` key `ld-min`). The TOP button lifts above it.
- The tracker is the `#pending` section on `/state-laws/`, right above the A to Z list, with a jump chip near the top of the page.

## Sections and categories

Set Dec. 15, 2026, after Sean found policy stories labeled Lifestyle & Culture and listed in two sections, and a seed-genetics explainer filed under Lifestyle. Every piece has **one** home section, and its label has to match it. `checkSections()` in `scripts/build.js` runs on every build and `--self-test`, and `assertOneSection()` checks the built section pages. Either one fails the build when a piece is filed wrong.

| Section | Page | What goes there | `categoryClass` | `category` label starts with |
| --- | --- | --- | --- | --- |
| News | `/news/` | Federal law, Congress, courts, DEA/FDA, state law and policy, legalization, enforcement, taxes, regulation, business, banking, sales data, science and research, and opinion (Our Take) on any of those | `fed` (federal, including federal courts), `state` (state law, state courts, state regulators), `biz`, `sci` | Anything that names the beat, such as `Federal law · Hemp`, `State policy · Texas`, `Courts · DEA`, `Business · Banking`, `Science · Youth`, `Opinion · Our Take · Hemp`. Never "Lifestyle" or "Culture" |
| Lifestyle & Culture | `/culture/` | Actual culture and lifestyle: holidays and etiquette, gift guides, shopping at the counter, gear, apparel, munchies, games, events, columns about how people live with weed | `cult` or `life` | `Lifestyle & Culture` (for example `Lifestyle & Culture · Column`). Never a policy word (federal, state law, court, Congress, legalization, enforcement, regulation, DEA, FDA, politics, opinion) |
| Pop Culture | `/pop-culture/` | Shows, movies, music, and on-the-record celebrity news (Snoop on Kimmel, Seth Rogen's brand). A celebrity who joins a governor's or Congress's policy push is a policy story, so it goes in News | `pop` | `Pop Culture` |
| Grow | `/grow/` | Home growing, harvest, pests, genetics, breeding, seed-pack terms, cultivation how-tos | file goes in `content/grow/` | (folder decides it) |
| Reviews | `/reviews/` | The Weekly Burn | file goes in `content/reviews/` | (folder decides it) |

Rules:

- A story in `content/stories/` gets its section from `categoryClass`. Its URL stays `/news/YYYY/MM/DD/slug/` whatever its section, but it lists only on its section page (plus the homepage, edition pages, feeds, search and topic hubs, which list everything).
- A long piece in `content/culture/` must set `category` and `categoryClass` (the build fails without them). They decide its section, its chip, its breadcrumb and its NewsArticle `articleSection`. A policy feature such as the hemp ban pieces is `fed` with a `Federal law · Feature` label. It keeps its `/culture/<slug>/` URL and lists in News.
- A long piece's summary story in `content/stories/` (the "stub" whose `link.href` is our own `/culture/` or `/grow/` URL) must carry exactly the same `category` and `categoryClass` as the full piece. The full piece is what lists on the section page.
- A piece tagged with grow words (`grow`, `home grow`, `genetics`, `breeding`, `cultivation`, `seeds`, `harvest` and similar) can't sit in `content/culture/`. Put it in `content/grow/`. A piece in `content/culture/` tagged with policy words (`federal law`, `state law`, `courts`, `Congress`, `legalization`, `enforcement`, `regulations`, `DEA`, `FDA`, `rescheduling`, `our take`, `opinion`) must use a News class.
- Moving a published piece to another folder changes its URL. Add the old URL to `REDIRECTS` in `scripts/build.js` (it writes a meta refresh, a JavaScript redirect and a canonical to the new URL), and fix any internal links. Done so far: `/culture/when-to-harvest-check-the-trichomes/` and `/culture/f1-f2-s1-breeding-terms-explained/` now redirect to `/grow/`.

## Daily workflow

Add stories. Do not delete old story files. The front page puts the newest ones on top and leaves the rest in the Latest river and on `/news/`.

1. Add `content/stories/YYYY-MM-DD-slug.json`. The date is the day The Stoner Post publishes it. `slug` is lowercase words separated by hyphens, and it has to match the filename. Required fields: `date`, `slug`, `category` (the section tag), `categoryClass` (`fed`, `state`, `biz`, `sci`, `cult`, `pop`, or `life`), `source`, `published` (the source's own date line), `headline`, `dek`, `body` (the original summary), and `link` (`href` and `label`, both `https`). Optional: `lead` (`true` on the one story that should be the big lead; if none is flagged, the newest story is the lead), `position` (order within the same day, low numbers first), `updated` (`YYYY-MM-DD`, shown as Updated), `also`, and `clock` (the countdown block, same shape as the Dec. 11 hemp story). Every new story, culture column, grow column and review also gets an `image` block (see "Article images" below).
2. To make that story the lead, set `"lead": true` on it. Take `"lead": true` off the previous lead when you want a different one on top. Leaving it set keeps that story as the lead until a newer flagged story exists.
3. Refresh the daily modules in the latest `content/editions/YYYY-MM-DD.json`: `deals`, `foodDay`, `munchies`, and `picks`. Keep each deal's `checked` line. When an offer has a known end date, set `expiresOn` to `YYYY-MM-DD`. The current deals page drops a deal once that date is in the past. Prose in `expires` can stay for the reader. If you do not know an end date, leave `expiresOn` off and the deal stays up.
4. On Mondays, replace `content/recipe-of-the-week.json` and `content/picture-of-the-week.json` when those change. On Wednesdays, add that week's Grow Tips file under `content/grow/`. The byline follows the byline rule under "Culture columns" (new house pieces: `Hunter S. Post`). The Weekly Burn, the reviews column, is filed under `content/reviews/` when Sean signs off a piece. Leave a weekly file alone and the current one stays on the site. Culture columns land whenever the desk files one. Strain of the Month changes in its own monthly commit.
5. Every daily edition adds at least one new piece each to Lifestyle & Culture (a `life` or `cult` column in `content/culture/`, plus a stub story with the same label so it shows in the Latest river), Grow (a column in `content/grow/`) and Pop Culture (a `pop` story), on top of the day's news (Sean, Dec. 15, 2026). File each under the rules in "Sections and categories".
6. Refresh the three daily module files (added Dec. 8, 2026; see "Daily brief, Local Events and Glass Deals" below): `content/daily-brief.json`, `content/glass-deals.json`. Local Vibe (`content/local-vibe.json`) is refreshed weekly, not daily; see "Local Vibe weekly refresh" below.
7. Commit. A pull request runs the same build and does not publish. Merging into `main` publishes. The new story is at `/news/YYYY/MM/DD/slug/`, in the sitemap, and in the RSS feed. Old story files stay. `/editions/YYYY-MM-DD/` keeps that day's roundup.

### Article images

Every story, culture column, grow column and review carries one hero image, made in the house style in `notes/image-style.md`. Add this block at the end of the piece's JSON file:

```json
"image": {
  "image": "images/articles/<slug>-hero.webp",
  "og": "images/articles/<slug>-og.jpg",
  "alt": "One plain sentence saying what the picture shows.",
  "caption": "Illustration by The Stoner Post.",
  "width": 1600,
  "height": 900
}
```

- Make the picture with the house-style prompt, then run `python3 scripts/export-article-image.py <generated-file> <slug>`. It writes `assets/images/articles/<slug>-hero.webp` (1600x900) and `<slug>-og.jpg` (1200x630), each under 250 KB.
- Original or properly licensed art only. No news-outlet photos, brand product shots, logos, official seals, text in the image, real people's likenesses, or medical-claim imagery. Products are generic.
- Real photos: when a properly licensed photo fits the story, use it instead of an illustration. Files go in `assets/images/articles/photos/`, the `image` block gets a `credit` object, and `content/photo-credits.json` records the source, author and license. Rules and the block shape are in `notes/photo-licensing.md`. Public domain, CC0, CC BY and CC BY-SA only.
- The hero shows on the story page (loaded first) and the same file is used as a lazy-loaded thumbnail in the News, Pop Culture, Lifestyle & Culture and Reviews lists. The 1200x630 file is the `og:image` and Twitter card image. A piece with no `image` falls back to the site default, `images/og-2026-12.png`. `images/og.png` is still published, but share tags no longer point at it, so crawlers do not keep an old cached card.
- The Deals and Munchies pages take theirs from `sectionImages` in `content/site.json`.
- The build fails if an image path is wrong, a file is missing or over 300 KB, or the alt text is empty.

A new edition file is only needed when the daily modules change on a new date. Copy `content/editions/2026-12-02.json`, set the next `issue` number, and replace `deals`, `foodDay`, `munchies`, and `picks`. Stories for that day still live in `content/stories/`, not inside the edition file.

If the file is wrong, the build stops and names the file and field. Fix that and push again.

The nav always lists Front, News, World, State Laws, Deals, Munchies, Local Vibe, Lifestyle & Culture, Pop Culture, Grow, Reviews, Strains, Recipes, Photos, Shop, and About. Shop points at the live merch store, `https://shop.thestonerpost.com/`, and opens in a new tab. When a second edition file exists, the build adds an Archive link and an `/archive/` page. It does not add that link for issue 1 alone.

Check it locally before pushing:

```bash
node scripts/build.js
python3 -m http.server -d dist 8080
```

Open `http://127.0.0.1:8080/` and `http://127.0.0.1:8080/editions/YYYY-MM-DD/`.

### Edition fields

`date` matches the filename. `weekday` is the English name of that calendar date (`Thursday` for 2026-12-03). `dateDisplay` is the long date with no leading zero on the day (`December 3, 2026`). The build checks both. `dateShort` is the title line, in the same shape as issue 1: `Thu., Dec. 3, 2026`. `location` is the dateline, `Temecula, CA` unless the desk moves. The meta description is not in the edition file. It comes from `schedule` in `content/site.json`.

`ticker` is a list of objects, one per headline. Write each headline once. The build repeats the list so the strip can loop. Each object has `text` and `link`. `link` is either `#story-id` for a story on this page or an `https` URL when the item is not a story on the page. The story's `id` is a short lowercase slug, such as `hemp-deadline`.

`topStories.intro` is the line under the Top Stories heading.

`topStories.lead` is the dark feature. `secondary` is the stack beside it (two cards in issue 1; use `[]` if there are none). `more` is the row under that (three cards in issue 1; `[]` hides the row). Each story has:

| Field | What it is |
| --- | --- |
| `category` | Chip label, such as `Federal law · Hemp` |
| `categoryClass` | One of `fed`, `state`, `biz`, `sci`, `cult`, `pop`, `life`. Use `pop` and the category `Pop Culture` for mainstream shows, movies, music, and on-the-record celebrity news (`/pop-culture/`). Use `cult` or `life` and a category starting `Lifestyle & Culture` for culture and lifestyle news, such as apparel, streetwear, gear, munchies, energy drinks, games, and events (`/culture/`). Policy, courts, business and science are always `fed`, `state`, `biz` or `sci`. See "Sections and categories". |
| `source` | Publication name, shown in bold |
| `published` | The rest of that byline, copied from the source. Issue 1 uses `Published Dec. 1, 2026` or, for the Glass House release, `Dec. 1, 2026` |
| `headline` | Story title |
| `body` | One paragraph. A blank line starts another paragraph |
| `link.href` | `https` URL of the source |
| `link.label` | Link text, such as `Read at Marijuana Moment →` |
| `id` | Optional slug the ticker can point at, such as `hemp-deadline` |
| `also` | Optional second source: `href`, `label`, and optional `prefix` |
| `clock` | Optional, lead only. Omit it to drop the countdown. `until` is an ISO datetime. `fallback` is the no-JavaScript sentence. `after` is the line once `until` has passed. `explain` is the plain explanation. `sources` is a list of `{href, label}`. `action` is an optional `{href, label}` link |

`also.prefix` is the word before the second link. Issue 1 uses `also:` on the lead and `background:` on the DEA story. Omit `prefix` when the second link should stand alone after a dot, as the Picks license link does. Use `also` with no colon for National Food Day's second source.

`topStories.calendar` is the list under Mark Your Calendar. Each item has `datetime` (`YYYY-MM-DD`), `label` (the red chip, such as `Dec. 8` or `Dec. 14–15`), `text`, and `link`. Use `[]` to leave the box out.

`deals.intro` is the line under SoCal Deals. `deals.items` is one object per card from Los Angeles, Orange County, San Diego, Long Beach, and the rest of the verified SoCal list. Do not add a Temecula dispensary. The city does not allow storefronts.

`deals.closest` stays on every edition. `title` and `intro` explain that these shops are the closest licensed retailers, in Vista and Wildomar. `shops` lists each shop with `name`, `city`, `county`, `address`, `license`, `checked`, and `link` (the shop's own site). Add `deal` only when that shop's own page listed a specific offer on the day you checked: `what`, optional `details`, optional `expires`, optional `caveat`, `checked`, and `link`. If the page has no readable offer, omit `deal`.

A retailer card:

| Field | What it is |
| --- | --- |
| `region` | Eyebrow, such as `Los Angeles · Westwood` |
| `name` | Retailer name |
| `where` | Street address |
| `what` | The offer, shown on the green bar |
| `details` | Optional smaller line under the offer |
| `caveat` | Optional warning under the offer |
| `expires` | Optional. Omit the field when the page lists no end date you want to show as its own row |
| `license` | The license text after the green "DCC: Active" badge |
| `licenseStatus` | Optional. Defaults to `DCC: Active` |
| `checked` | The check line, such as `checked Dec. 3, 2026` |
| `link.href` / `link.label` | The retailer's own deal page |

A gap card, for a region you checked and could not verify, sets `"type": "gap"` and uses `region`, `name`, `where`, `body`, and `note`. It has no link and no license row.

`foodDay` is National Food Day. Required fields: `intro`, `datetime`, `dateLabel` (issue 1 uses `Dec 2`), `weekday` (must match `datetime`), `category`, `categoryClass`, `title`, `body`, `source` (`href` and `label`), optional `also`, and `place`. `place` has `area`, `name`, `address`, `hours`, `note`, and `link`.

`munchies.intro`, `munchies.places`, `driveLead`, and `driveRest`. Issue 1's drive line is lead `Don't drive high.` and rest `Get the snacks delivered, take a rideshare, or hand the keys to a sober friend.` Each place has `area`, `name`, `address`, `hours`, `body`, and `link`.

`picks.intro` and `picks.items`. Each pick has `kind` (the purple chip), `title`, `body`, `link`, and optional `also`.

### Italics and characters

In prose fields (`headline`, `body`, `what`, `details`, `caveat`, `expires`, `license`, food and place notes, munchies and picks prose, and the picture caption), wrap a phrase in single asterisks for italics: `*Jimmy Kimmel Live*`. Do not put HTML in any field. Write an ampersand as `&`. The build escapes it.

## Style #1 article layout (standard from Dec. 22, 2026)

Every article page uses the dark "Rolling Stone / GQ" feature layout (Sean, Dec. 22, 2026). It applies to News stories, Lifestyle & Culture, Pop Culture, Grow and Weekly Burn reviews. Nothing extra is needed: an article with no new fields still gets the full-bleed hero that fades into the page, the serif headline, the neon kicker, a drop cap on the opening paragraph, and the dark "In this story" box.

What the build does for you:
- **Opener.** The hero dissolves into the page on a dark scrim, with the headline sitting on it. Neon green (`#b6ff3c`) appears only on dark ground. A headline longer than 50 characters with a colon ("Main idea: what the story covers") shows as a big line plus a small caps line. The h1 text stays whole. If an article's hero is a poster with its own headline baked in, set `image.slider` to a text-free picture. The opener uses that picture so the words are never doubled.
- **Drop cap.** Only on a plain opening paragraph that starts with a letter and runs 120+ characters. Short summaries, links first and lists get none.
- **The article area stays dark in both site themes.** Fonts are Playfair Display (headline), Newsreader (body), Barlow Condensed and Inter, all served from the site (SIL OFL, in `assets/fonts/`).

Optional fields, in any story, column or review JSON (all validated by the build):
- `accentPhrase`: words from the headline set in neon italic, for example `"Big SoCal"`. Leave it out for a plain white headline.
- `inArticleArt`: a list of `{ "src", "alt", "side": "left"|"right", "shape": "auto"|"circle", "afterParagraph": n, "caption"?, "credit"? }`. Spot art is a transparent PNG at `assets/images/articles/spot/<name>.png`, under 250 KB, about 560 px wide. After adding one, run `python3 scripts/compute-art-shape.py` (needs Pillow) and commit `content/art-shapes.json` with it. The text then wraps the art's outline with `shape-outside` and there is no box. If the outline is missing the build warns and wraps the image rectangle. Credit original art as "Original AI-generated editorial illustration by The Stoner Post" (the default). Also add a row to `content/photo-credits.json`.
- `statCallout`: `{ "number": "586", "label": "Active outdoor & mixed-light licenses", "afterParagraph": n }`. An oversized neon number with the copy wrapping beside it. Number is 8 characters or fewer.
- `pullQuote`: `{ "text", "kicker"?, "afterParagraph": n }`. A full-bleed glowing quote over the article's own picture, 160 characters or fewer. Use a sentence from the piece.

**Section art in long stories (Dec. 23, 2026).** A long piece carries 3 spot graphics: one near the top and one in each of two later topic sections, alternating `right`, `left`, `right` down the page. Instead of counting paragraphs, an `inArticleArt` entry in a culture, grow or review file can name its topic: `{ "src", "alt", "side", "shape": "auto", "section": 3, "paragraph": 1, "credit" }`. `section` is the number of the h2 (1 is the first h2; 0 is the intro above it) and `paragraph` (default 1) is the paragraph of that section it follows. The build turns this into the same `afterParagraph` as before, so old files with `afterParagraph` work unchanged (use one or the other per entry). It fails if the art would land on the last paragraph of its section, because there would be nothing to wrap beside it. The art stays 126 px wide on phones and 250 px on desktop, and every heading, stat callout, pull quote, box and the credit line clears the float. A story page that continues into one of our own long pieces (the "Keep reading" fold) shows that piece's section art too, skipping any file the story already shows in its own lead. Keep stat callouts and pull quotes off the paragraph where section art sits. Since Dec. 24, 2026 the build enforces this: it fails when spot art lands right before a pull quote or stat callout on the same paragraph, right before a heading, or after the last paragraph, because the float would sit orphaned with empty space beside it.

`afterParagraph` counts plain paragraphs only (not headings or lists) and the element lands right after paragraph n. Put art and stats before a long paragraph, not before a heading or a short list. Keep floats at least two paragraphs apart. Check the page at 390 px and 1280 px before publishing.

## House style: sound human

Sean, Dec. 9, 2026: "take 'Why it matters:' phrasing out of all future articles. That is a key indicator of AI written content." / "same with anything else that indicates or points toward ai." At 1:29 PM PT the same day, Sean approved scrubbing the existing published content too. On Dec. 9, 2026 the leftover labels "What happens next:", "Here's the headline version:", "One caution:" and "Our read:" were removed and banned under the same rule. Every piece we write, daily or weekly, news or column, follows this section.

Write like a person in a newsroom. Say the thing, then move on. If a sentence tells the reader how to feel about the news, or labels the paragraph for them, cut the label and let the facts carry it.

**Banned labeled lead-ins** (never start a paragraph or heading with these):
- "Why it matters:" (and variants such as "Why it matters (lightly):")
- "The bottom line:" / "Bottom line:"
- "Key takeaways"
- "The takeaway:"
- "What's next:" used as a label
- "What happens next:" used as a label
- "Here's the headline version:"
- "One caution:"
- "Our read:"
- "What's at stake:"
- "The upshot:"
- "Big picture:" (or "The big picture:")
- "What this is, and what it isn't:" / "What it is and what it isn't:"
- "The long game:"
- "Here's what you need to know"
- "TL;DR"

**Colon lead-in labels** (banned anywhere in body copy, not only at the start of a paragraph; final pass, Dec. 9, 2026, 1:42 PM PT):
- "Translation:"
- "Zoom out:"
- "The short version:" / "Short version:"
- "Quick note for the record:"
- "One wrinkle:"
- "House rules first:"
- "Our math:"
- "What survives:"
- "The twist:"
- "We'll say this:"
- "What to do:"
- "Start with the name:"
- "Our take:" when it's inside body copy
- "The catch:"
- "The kicker:"
- "Here's the thing:"
- "The good news:"
- "The bad news:"
- "Spoiler:" (or "Spoiler alert:")
- "Plot twist:"
- "New in the House version:"
- "The lesson for readers is simple:"

Exempt: the "Our Take:" section tag at the start of a ticker item, and a "Sources:" line that lists sources. Both stay as they are.

Other short colon lead-ins left as they are because they aren't rhetorical labels: colon-style headlines, deks and real headings; list-item labels in data lists, timelines and checklists; quote introductions such as "As he put it:" or "Iowa State is blunt:"; photo captions ("Photo:"); license lines ("State license:"); and legal disclaimers ("Educational only:").

**Banned stock phrases:** "It's worth noting", "It's important to note", "delve", "dive in" / "dive into", "let's unpack", "navigate the (complex) landscape", "in today's fast-paced", "in a world where", "ever-evolving", "game-changer", "a testament to", "tapestry" / "rich tapestry", "plays a pivotal role", "underscores the importance", "at the end of the day", "in conclusion", "only time will tell", "buckle up", "stay tuned".

**Added Dec. 15, 2026** (Sean: "Fix all of this and all ai slop on the site"), all enforced by the lint: "Why this matters" / "Why that matters", "In short,", "Put simply", "In other words,", "Stepping back,", "House rules first" (with or without a colon), "landscape" (a proper name like "Cannabis Market Landscape" is fine), "navigate", "unpack", "pivotal", "underscores", "crucial", "robust", "seamless", "elevate", "whether you're", "in today's world". Formulaic stock section headings are banned too: "What to watch", "What to watch next", "How we got here", "The California angle", "What comes next", "What's next". Write a heading that says what the section is about instead ("Comments close Dec. 24", "California's bigger DEA problem").

**Structure to avoid:**
- "It's not just X, it's Y" and "not only X but also Y" constructions.
- Tidy three-item lists everywhere.
- Heavy em-dash use. Prefer commas or periods, and use at most one em dash per piece.
- Closing moral summaries that wrap the story up with a lesson.

**Not banned:** the daily brief's section title "What You Need to Know Today" (Sean named it). A proper name that happens to contain a listed word, such as Rhode Island's "Cannabis Market Landscape" dashboard, is fine; quote it as the name.

**Instead:** fold the context into the story as a normal sentence or paragraph. For example, "Why it matters: New York's market has passed $4 billion in legal sales" becomes "New York's market has passed $4 billion in legal sales".

**Build lint:** `node scripts/build.js` and `--self-test` scan every JSON file under `content/` (stories, editions, culture, grow, reviews and the daily modules, drafts included), whatever its date. The build fails if a file contains one of the banned phrases above (case-insensitive) or has more than one em dash. The self-test proves a file with "Why it matters:" fails and a clean file passes. Rewrite the copy; don't work around the lint.

## Daily brief, Local Vibe and Glass Deals

These three homepage modules live in their own files, not in the edition, so they can be refreshed on their own. `node scripts/build.js` validates all three. Delete a file and its module disappears.

**What You Need to Know Today** (`content/daily-brief.json`, rendered right under the lead as `<section class="daily-brief">`). Fields: `date` (`YYYY-MM-DD`), optional `updated` (a time such as "11:30 a.m. PT", for the Art Director's layout), optional `title` and `intro`, and `items` (1 to 7; aim for 5 to 7). Each item has `text` (one factual sentence, about 110 characters or less; the build fails over 110 characters), `url` (the original source, `https`), `source` (the outlet name shown as the link), optional `ours` (our story URL on thestonerpost.com, shown as "(our story)"), and optional `tag` (a short label such as Federal, State, Courts or Science). Keep both links on every item when we covered it. `updated` and `tag` are stored but not shown yet; the brief's rendering and placement stay as they are until Sean approves the Art Director's redesign. Facts only, no takes. Replace the whole file each day.

Every brief carries at least one non-policy line (Sean, Dec. 15, 2026): a Grow, Lifestyle & Culture or Pop Culture item, tagged `Grow`, `Lifestyle & Culture` (or `Culture` / `Lifestyle`) or `Pop Culture`, never `Federal` or `State`. Ideally the day's Pop Culture piece plus one more. To stay at 5 to 7 lines, drop the weakest policy lines. The build fails a brief with no non-policy line.

Brief lines are headlines (Sean, Dec. 14, 2026): when we have our own story, feature or review for an item, its `text` is that piece's headline exactly as published (a review's `title`), and `ours` points at it, so the line opens our piece. Write a one-line factual sentence only for an item we haven't covered. Order the items the way Sean asks; the day's lead goes first.

**Local Vibe** (`content/local-vibe.json`, a homepage block of up to six with a See all link, plus the full `/local-vibe/` page in three sections: Cannabis Events, Concerts, More Local Vibe). SoCal only, starting near Temecula and Riverside County, then San Diego, Orange County and LA, for roughly the next two weeks. Fields: `intro`, `checked`, `updated` (`YYYY-MM-DD`, the day of the last weekly refresh, shown on the page; the build warns if it is more than 8 days old) (for example "Checked Dec. 8, 2026."), `empty` (shown when nothing is upcoming) and `items`. Each item: `name`, `kind`, `start` and optional `end` (`YYYY-MM-DD`), `when` (date and time as the reader sees it), `venue`, `city`, `area` (one of Temecula, Riverside County, San Diego, Orange County, Los Angeles), `hook` (one line), optional `price`, optional `checked` (`YYYY-MM-DD`, shown on the card), optional `category` (`concert` or `cannabis`, shown as a chip on the card; it also decides which Local Vibe section the event goes in and its place in the homepage block, see "Order" below), optional `license` (a factual license note shown on the card, for cannabis events), and `link` (the official event or venue page). Events whose `end` (or `start`, if there's no end) is before today drop off automatically, but prune past events from the file daily too. Rule for cannabis events: list only (a) events with a current DCC temporary cannabis event license issued to a licensed event organizer, at a venue the city or county has approved, or (b) events at a DCC-licensed retailer or microbusiness that its city or county allows to host onsite consumption, or (c) informational or educational events with no cannabis sales or consumption. Confirm the license or local approval on the organizer's page or the DCC license search before listing, and list the date checked. Show them as 21+. Never list unlicensed "pop-up" sales or consumption events. Show a price only when the official page lists it, and include the date checked. Never invent times.

**Glass & Head Shop Deals** (`content/glass-deals.json`, on the homepage and at the bottom of `/deals/`). Legal storefront glass and smoke shops in the same areas. Fields: `intro`, `empty` (the empty-state line: "Glass deals are coming soon. Shops can send tips to tips@thestonerpost.com.") and `items`. Each item: `shop`, `city`, `area`, optional `where`, `what`, optional `details`, optional `expires` (prose) and `expiresOn` (`YYYY-MM-DD`, which drops the deal after that date), `checked` ("checked Dec. 8, 2026"), and `link` (the shop's own site or social post). Confirm every deal on the shop's own page the day you list it. Glass module rules (Legal Review, Dec. 8, 2026): accessories only. Describe the item, shop, price and date. Never describe how to use an item, never say what it is used with, no "for weed/dabs/flower," no tobacco framing, no medical or health claims, no payment taken for placement. No THC, hemp-THC, nitrous, kratom, amanita or other intoxicant products. Link only to the shop's own page. We list named products we checked. We don't review everything else a shop sells. Never write "ships nationwide" or "order from anywhere," and never say the shops are 21+. The build screens each deal's `what`, `details` and `intro` for thc, delta, hhc, cbd, cbn, nitrous, n2o, whippets, cream chargers, nangs, kratom, amanita, kava, tianeptine, 7-OH, mushrooms, psilocybin, salvia and kanna. Each card reads "Listed for readers 21+. The shop's own age rules apply." Attribute any crossed-out or former price to the shop and say we haven't verified it. The intro ends with "Prices and availability can change; checked Dec. 8, 2026. Crossed-out prices are the shop's own and not verified by us."

Deals wording elsewhere: because the glass module lists shops that are not DCC licensees, the /deals/ header says "Cannabis deals come from licensed California retailers only. Glass & head shop deals, below, are accessories only and come from legal storefronts." The /deals/ meta description says "Licensed California cannabis retail deals and glass-shop accessory deals, checked [date]." The footer, top notice, About and Editorial Policy say "Cannabis deals come from licensed California retailers only. Glass and head shop deals list accessories only, from legal storefronts, and are not cannabis sales." Keep that carve-out whenever those lines change. On the homepage Deals teaser, which sits below the glass module, the word "below" is dropped.

## Culture column

"In this story" box (Sean, Dec. 15, 2026): longer stories, meaning the daily feature, opinion pieces, culture and grow columns and explainers, get the "In this story" box like the Dec. 14 hemp feature (`/culture/hemp-ban-who-pays/`). The box builds itself from the h2 headings. Give a one-line `glance` on the h2 blocks of the meatiest sections, not every section. Each glance is a plain fact from the story, 140 characters or less, with no AI phrasing.

Long pieces live in `content/culture/YYYY-MM-DD-slug.json` and publish at `/culture/slug/`. Grow, genetics and breeding pieces go in `content/grow/` instead. The Lifestyle & Culture index is `/culture/`. It lists only the pieces whose `categoryClass` is `cult` or `life`, plus news stories tagged `cult` or `life`; policy, business and science features list in News (see "Sections and categories"). Fields: `title`, `dek`, `byline`, `date`, `slug`, `category`, `categoryClass`, `tags`, `body` (paragraphs; a phrase in `[label](https://...)` becomes a link, and `*italics*` stay italics), and `sources` (`href` and `label`). `byline` is one of: `Hunter S. Post` (the house byline for every new piece dated 2026-12-16 or later), `T.S. Post` (the house byline on pieces dated before 2026-12-16; older pieces keep it), `Sean` (pieces Sean writes or contributes to heavily), or a desk byline (`The Stoner Post Culture Desk` / `The Stoner Post Grow Desk`) on older pieces. The build fails if a house byline doesn't match the piece's date. News story cards with no own piece show the house byline for their date. Do not invent any other person's name. Gonzo style is for opinion and culture pieces only; news, science and grow stay in the plain house voice.

A file whose name starts with `_`, or that sets `"publish": false`, is a draft. The default build skips it. `node scripts/build.js --drafts` includes drafts for a local look and is not what GitHub Actions runs. `content/culture/_2026-12-02-placeholder.json` is that draft. Copy it when you write the first real column, drop the underscore, and remove `publish` or set it to true.

### Timeline blocks (added Dec. 11, 2026)

A culture column's `body` can include a block `{ "type": "timeline", "items": [...] }`. It renders as a vertical, phone-first timeline (`ol.tl`). Each item has `date` (`YYYY-MM-DD`), optional `tag`, `title`, `html` (same allowed tags as other column blocks) and `sources`: a list of `{ "outlet", "url", "date" }`, or `checked` instead of `date` for a page with no date of its own. Every item needs at least one source. First use: `content/culture/2026-12-11-hemp-ban-timeline.json` at `/culture/hemp-ban-timeline/`. A story's `also` can now be a list of links, and a topic in `TOPICS` can carry a `feature` card shown at the top of its hub.

## Grow Tips

`content/grow/YYYY-MM-DD-slug.json` uses the same fields as a culture column. `byline` follows the same rule as culture columns (new pieces: `Hunter S. Post`). Publish one each Wednesday. The first column is dated 2026-12-03. Frame it for adults 21 and older, tell readers to check state and local law, and remember California allows adults 21+ to grow up to six plants at home. No medical claims. The same draft rule applies. `content/grow/_2026-12-02-placeholder.json` is the unpublished template. The first real column is not in the repo yet.

`/grow/` also has Submit your grow: a photo, strain name, indoor or outdoor, medium, week, grow details, credit name, city, a 21+ checkbox, a permission checkbox, and a honeypot. The form posts to `submitEndpoint` with a hidden `kind` of `grow`. The photo form posts `kind` of `photo`.

## Update Strain of the Month

The pick is not part of the edition file. `content/strain-of-the-month.json` is the Strain of the Month on `/strains/`, and the front page links to it. Change it once a month, in its own commit. Each edition's Picks list is also on `/strains/`, newest edition first.

Leave photos out unless the files are already in this repo under `assets/images/`. The build rejects a remote image address. Do not hotlink a shop photo. Do not put a price in any field. The page always shows a 21+ seed-law line under the source: December 2026's wording by default, or the entry's `lawNote` (see Fields).

Fields:

- `month`: `YYYY-MM`, such as `2026-12`
- `strain`: the name readers see, such as `Dirty Unicorn (F)`
- `breeder`
- `lineage`: the cross, in your own words or the breeder's formula, not a pasted product description
- `type`: photoperiod or auto, and indica, sativa, or hybrid
- `flowering`: indoor days and outdoor finish when the source gives them
- `yield`: a short phrase such as `Medium-high`. No numbers that are prices
- `terpenes`
- `effect`: what the breeder says the smoke is like. Attribute it to the breeder. No medical claims
- `blurb`: a short original summary of how the plant grows. Do not paste the shop's paragraph
- `ownerNote.attribution` and `ownerNote.text`
- `source.label`: the plain-text credit for the page the facts came from, with the date checked, such as `Dutch Passion's published strain description, as of Dec. 8, 2026`. There is no `source.href` and no `buy` field: the build rejects them, because the site doesn't link to places that sell seeds (Legal Review, Dec. 4 baseline M1). Keep the full source URL in `notes/`, written without `https://`
- `disclosure`: optional. Shown in a labeled "Disclosure" box at the top of the copy, above the blurb, when a brand gave us something free for review
- `cardDisclosure`: required when `disclosure` is set. The first sentence of the Strain card on the homepage and every edition page, before the blurb, such as `Disclosure: Dutch Passion sent us seeds free for review. We weren't paid.`
- `sectionIntro`: optional. Replaces the `/strains/` section intro. December 2026's default ends "Not a paid placement. We don't link to places that sell seeds." When `disclosure` is set, use an intro that mentions the free item instead of "Not a paid placement"
- `lawNote`: optional. Replaces the 21+ seed-law line under the source. December 2026's default says "Federal rules on cannabis seeds change on Dec. 11, 2026." Change the field, not the template, when the federal date changes, and check congress.gov on publish day
- `photos`: optional. An array of local images, first one the hero, the rest a small gallery. Each item is `{ "image", "alt", "width", "height" }`. `image` is a path like `images/dirty-unicorn-buds.webp`, and the file lives at `assets/images/dirty-unicorn-buds.webp`, under 300KB, about 1200px on the long side
- `photoCredit`: optional, used with `photos`. `{ "text", "href" }`. The text is shown under the gallery and links to `href`, such as the product page the photos came from. Use this for brand photos used with written permission
- `og`: optional share card. `{ "image", "alt", "width", "height" }`. `image` is a 1200x630 JPEG such as `images/og-strains-dirty-unicorn.jpg`, under 300KB. Credit for the photo stays on the page, not on the card
- `image`, `alt`, `width`, `height`: optional single-photo fallback if `photos` is left out

December 2026 is Dirty Unicorn (F) by Dirty Bird Genetics, from the North Atlantic Seed Co. product page. The three product photos are used with permission from North Atlantic Seed Co.

## Update Infused Recipe of the Week

`content/recipe-of-the-week.json` is the recipe on `/recipes/`. The front page links to it. Replace the file on Mondays. If you skip it, last week's recipe stays up. The print button stays in the template.

The safety box is part of the template, not the file. Every recipe page says: adults 21+ only, where legal; potency varies and The Stoner Post can't tell you the dose; start with a small piece and wait at least 2 hours; label them and keep them from kids and pets; don't drive. Do not add a milligram dose or a medical claim. The build rejects a field that contains a dollar price or a milligram amount.

Write the method in your own words. If you follow one published recipe closely, set `adaptedFrom` to `{ "href", "label" }` with a real `https` page. Leave `adaptedFrom` out when the recipe is not tied to one source. Add a licensed hero photo with the `image` field (see "Photos on the recipe and Munchies" below). Do not hotlink a photo.

Fields:

- `weekOf`: `YYYY-MM-DD`
- `title`
- `intro`: one or two sentences
- `parts`: at least one object, in order. A cannabutter-then-batter recipe is two parts
- `parts[].name`
- `parts[].note`: optional line under the name
- `parts[].pan`, `parts[].bake`, `parts[].yield`: optional. Use them on the baking part
- `parts[].ingredients`: list of strings, each with an amount
- `parts[].steps`: list of strings, shown as a numbered list
- `adaptedFrom.href` and `adaptedFrom.label`: optional
- `image`: the hero photo. Every new recipe gets one. See "Photos on the recipe and Munchies"

The first recipe is classic cannabis brownies: a cannabutter (decarb, gentle butter infuse, strain) and an 8-inch pan of brownies baked at 325°F.

A **Print recipe** button on the card calls `window.print` after adding `is-printing-recipe` to the body. Print CSS then shows only that card: the title, each part's ingredients and steps, pan, bake time, and yield, the 21+ safety note, and the line "The Stoner Post, thestonerpost.com". The masthead, ticker, other sections, and the button itself stay off the paper. The class comes off after printing. The button is in the template, so it stays when the weekly JSON changes.

### Photos on the recipe and Munchies

Every new Recipe of the Week and every Munchies pick (`munchies.places[]`, and the Food Day `place` when we have a photo) gets a licensed photo with a credit. The `image` field is optional in the build, so a pick with no licensed photo still renders cleanly (no picture, just the text). Never fill the slot with a photo we don't have rights to.

```json
"image": {
  "image": "images/munchies/<venue-slug>.webp",
  "alt": "One plain sentence saying what the picture shows.",
  "width": 1600,
  "height": 1200,
  "caption": "Pink's Hot Dogs on La Brea, photographed in July 2023.",
  "representative": false,
  "credit": { "author": "Name", "source": "Wikimedia Commons", "sourceUrl": "https://commons.wikimedia.org/wiki/File:...", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/" }
}
```

- Sources: Wikimedia Commons (CC0, CC BY, CC BY-SA, public domain), Unsplash and Pexels under their licenses. Check the license on the file's own page the day you use it. Never use photos from a restaurant's site, Google Maps, Yelp, Instagram or a news outlet.
- Prefer a Commons photo of the exact venue (exterior or interior). If there isn't one, use a licensed stock photo of the venue's signature food and set `"representative": true` with a caption that starts `Representative photo, not from <venue>`. The build fails if a representative photo has no such caption. A recipe photo that isn't of the exact dish does the same: `Representative photo, not from this recipe: ...`.
- No cannabis-consumption or sales imagery, no identifiable people in focus, and no visible logos or brands except a venue's own exterior.
- Munchies photos go in `assets/images/munchies/` (4:3, 1600x1200). Recipe photos go in `assets/images/recipes/` (16:9, 1600x900). WebP, under 250 KB, EXIF stripped. Keep the originals outside the repo (`/workspace/snn/photos-src/`). The build fails on a wrong path, a missing file, a file over 250 KB, empty alt text, or a missing credit.
- The credit shows under the picture on the Munchies and Recipes pages as "Photo: author / source, license" with links (and "(cropped)" for CC BY and CC BY-SA). The home page teaser shows the same credit as plain text, since the whole card is one link.
- Add a row to `content/photo-credits.json` for each new photo, the same as for article photos.
- A venue appears in many edition files, so copy the same `image` block into each edition where the venue is listed (copying a prior edition file carries it along).

## Update Picture of the Week

The photo is not part of the edition file. `content/picture-of-the-week.json` is Picture of the Week on `/photos/`. The front page links to it. Update it on Mondays.

1. Put a new `.webp` or `.jpg` in `assets/images/`. Keep it under 300KB. The build rejects a larger file.
2. Edit `content/picture-of-the-week.json`:
   - `image`: published path, such as `images/picture-of-the-week.webp` (the file on disk is `assets/images/picture-of-the-week.webp`)
   - `alt`: what a screen reader should hear
   - `title`, `caption`
   - `photographer`: name shown under the photo
   - `photographerUrl`: optional `https` page for the photographer. Omit it when you do not have a live page
   - `sourceName`, `sourceUrl`: the source page readers can open
   - `license`, `licenseUrl`: the license name and its deed
   - `weekOf`: `YYYY-MM-DD` for the week this photo starts
   - `width`, `height`: pixel size of the file
3. Record the source URL and license in `notes/`. That folder is not published.
4. Use a photo whose license allows free commercial use without asking: Unsplash, Pexels, or Wikimedia Commons CC0 or public domain. Do not use a share-alike license. No people, no brands, no logos.

The "Submit your shot" box is part of the page template, not the weekly file. The rules on the page are: you must be 21 or older, the photo must be your own, submitting gives The Stoner Post permission to publish it with credit, no identifiable people without their consent, and nothing illegal under California law. The form posts to the Worker. If that send fails, the fallback email uses the subject `The Stoner Post Picture of the Week`.

## What stays on every page

The 21+ gate, the disclaimer at the top, and the footer are in `scripts/build.js` and `scripts/partials/`. They are not fields in the edition file, so an edition edit cannot drop them. The footer mail link is tips@thestonerpost.com. Pages do not load remote fonts or remote images. Source links are ordinary links a reader chooses to open. Every page, including future editions, defines an X conversion tracking loader (pixel ID `rllyd`) just before `</head>`. The loader does nothing until the 21+ gate calls it, and it does not run if the browser sends Global Privacy Control or Do Not Track, or if JavaScript is off. Cloudflare Web Analytics, the free cookieless beacon, still loads just before `</body>`. The footer and the Privacy page describe both. There is no content-security-policy meta tag. This repo does not change burnschronikstudios.com or `app-ads.txt`.

### Dismissible "Read this first" notice

The "Read this first" notice (`scripts/partials/notice.html`, on the front page, the edition pages and the archive) has an X close button (`aria-label="Dismiss notice"`). The notice shows by default. The X appears only when JavaScript runs, and closing it hides the notice on this device. The close is remembered with one versioned localStorage flag, `tsp_notice_v2`, set in one constant (`NOTICE_DISMISS_KEY`) in `scripts/partials/notice-dismiss.js.html`. That script runs in `<head>`, so a closed notice is hidden before the page paints. No cookies are set and nothing is sent anywhere. If localStorage is blocked, the notice is hidden for that page only. **When the notice wording materially changes, bump the key version** (for example `tsp_notice_v2` to `tsp_notice_v3`, in the constant and in the build check in `scripts/build.js`), so readers who closed the old wording see the notice once more. `noticeDismissed()` in the same script is the hook for a later "re-show after N days" option; it is not enabled.

## House ads

The site can show first-party house ads for BurnsChronik games and apps. They are ordinary links, labeled "From our studio," with no tracking pixels, cookies, or third-party ad code. Edit `content/house-ads.json` to change the products, copy, or which placement rotates which pool (`live` or `coming`). Official icons and screenshots live in `assets/images/house-ads/`. `scripts/build.js` renders four placements: an in-feed card and a mid-page banner on the front page, an end-of-article card on stories, columns and reviews, and a footer strip on every page. A short inline script picks one product per placement from the path, so the same page always shows the same ad. Links open the official Play Store listing or studio page with `rel="noopener"`. Do not invent ratings, download counts, or store links. The Privacy page describes these ads.


## Photo submissions

The Picture of the Week button opens an on-page form: choose a photo, preview it, optional name, city, and caption, and two required checkboxes. Submit your grow, on `/grow/`, uses the same upload path and adds strain, indoor or outdoor, medium, week, and grow details. The browser shrinks large images before upload. `submitEndpoint` in `content/site.json` is the POST URL. A failed upload falls back to a prefilled email to tips@thestonerpost.com. The form does not add its own script. Visit counts use the sitewide Cloudflare beacon.

The Worker lives in `worker/` and is not deployed from this repo's GitHub Action. The copy in this repo now sets the email subject from the form's `kind` field: `The Stoner Post Picture of the Week` or `The Stoner Post Submit Your Grow`. A missing or unknown `kind` stays `The Stoner Post Picture of the Week`, so the Worker that is already live keeps accepting photo posts. **That live Worker still needs a redeploy before grow emails use the new subject and the extra fields.** Do not assume a push to `main` redeploys it.

1. `cd worker`
2. `npx wrangler login` (or set `CLOUDFLARE_API_TOKEN`)
3. `npx wrangler deploy`
4. Copy the `*.workers.dev` URL the command prints.
5. Set `submitEndpoint` in `content/site.json` to that URL and push to `main`.

Worker name: the legacy `snn-submit` name (renaming needs a Cloudflare redeploy). Binding: `EMAIL`, a send_email binding whose `destination_address` is `burnschronik@gmail.com`. The message is sent from the studio address Email Routing already allows, with the display name The Stoner Post. On the site, tips go to `tips@thestonerpost.com` and business mail goes to `sean@thestonerpost.com`. The Worker accepts posts from `https://thestonerpost.com`. The public form posts to the Worker's workers.dev URL, set as `submitEndpoint` in `content/site.json`. It does not use R2, KV, or any paid feature. Deploy steps are repeated in `worker/README.md`.

Fonts are Barlow Condensed and Inter, SIL Open Font License 1.1, in `assets/fonts/` with their license texts. The masthead is the words The Stoner Post, set in Barlow Condensed. Share cards use `assets/images/og-2026-12.png` as the site default (a cache-busted copy of the current The Stoner Post card; `assets/images/og.png` stays in the repo and in `dist/`). `/strains/` uses its own 1200x630 card from the Strain of the Month photo. Share-on-X links are ordinary `https://twitter.com/intent/tweet` anchors. Share-on-Facebook links are ordinary `https://www.facebook.com/sharer/sharer.php` anchors with only the canonical URL. They are not scripts and they do not load a tracker, a Meta SDK, or a pixel. Share on Instagram is a first-party button: on a phone it opens the system share sheet so the reader can pick Instagram; otherwise it copies the link and asks the reader to paste it in a story or bio. Desktop also gets a Copy link button. The footer follows X, Facebook and Instagram (@thestonerpostmag, live since Dec 4, 2026).

The published site also gets `CNAME` (`thestonerpost.com`), `robots.txt`, `sitemap.xml`, `feed.xml`, and `.nojekyll`. Those files belong to thestonerpost.com only. This repo does not publish anything at the root of burnschronikstudios.com, and it does not add or change `app-ads.txt`.

## Search, the sitemap, and the feed

Every build rewrites `sitemap.xml`, `robots.txt`, `feed.xml`, and `feed-full.xml` from the files in `content/`. Pushing the day's edition to `main` is what keeps them current. There is no separate sitemap edit.

`robots.txt` allows all crawlers and points at `https://thestonerpost.com/sitemap.xml`. The sitemap lists the homepage, every section page (`/news/`, `/deals/`, `/munchies/`, `/culture/`, `/pop-culture/`, `/reviews/`, `/grow/`, `/strains/`, `/recipes/`, `/photos/`, `/about/`, `/media-kit/`, `/privacy/`), every story at `/news/YYYY/MM/DD/slug/`, every `/editions/YYYY-MM-DD/`, every published culture and grow article, and `/archive/` once a second edition exists. `/lifestyle/` redirects to `/culture/` and is not in the sitemap. The RSS feed includes every story URL. Each URL has a `lastmod`: the edition date for the front page, news, deals, munchies, about, privacy, and that edition; the newest Lifestyle & Culture item (column or tagged story) for `/culture/`; the column date for a culture or grow piece; `weekOf` for the recipe and the photo; the later of the strain month and the latest edition for `/strains/`.

**Search basics (Dec. 14, 2026).** Article titles put the headline first and the brand last: `Headline · The Stoner Post` for stories, culture and grow pieces and reviews, because results cut titles near 60 characters. Structured data credits Sean's pieces to Sean Burns, Publisher & Editor (a Person, linked to `/about/`), and the house bylines (Hunter S. Post from Dec. 16, 2026; T.S. Post before that) to the publication, also linked to `/about/`. Each review page carries a schema.org `Review` of the product (name, brand, image) with its overall score on the 1 to 5 scale; a review with no overall score gets none. `news-sitemap.xml` lists the recent news stories that are their own canonical page plus recent culture features, so a summary that points at our full feature sends Google News to the feature. After every deploy from `main`, the workflow submits the pages whose sitemap `lastmod` is today or yesterday (Pacific), plus the homepage, to IndexNow (`scripts/indexnow-payload.py` builds the list; the key file at the site root proves ownership). That reaches Bing and the engines it feeds. A failed submission only logs a warning; it never fails the deploy.

`feed.xml` is the RSS feed. It lists the latest 30 news stories and published culture or grow columns, newest first. Each item uses 8:00 AM Pacific on its date. Every HTML page links that feed from the head. Draft files (a leading underscore or `"publish": false`) stay out of the feed and the sitemap.

`feed-full.xml` is the full-text RSS 2.0 feed at `https://thestonerpost.com/feed-full.xml`. News apps and distributors that need complete articles (SmartNews, NewsBreak, Flipboard) should use this file. Each item includes the full HTML in `content:encoded`, a byline in `dc:creator`, `pubDate`, a permalink `guid`, and a lead-image `enclosure` and `media:content` with the photo credit. It covers our own original writing only: news story summaries, Lifestyle & Culture features and columns, Grow columns, and The Weekly Burn reviews. Source links, photo credits, and the 21+ line stay in every item. It does not include deals, munchies, recipes, Strain of the Month, Picture of the Week, or any outside article text beyond the short attributed quotes already on the page. HTML pages keep linking `feed.xml` only.

Page titles, descriptions, and canonical URLs are per page. The homepage canonical is `/`. An edition's canonical is `/editions/YYYY-MM-DD/`. Open Graph and Twitter card tags stay on every page. The default card is `images/og-2026-12.png`. Stories, Deals, Munchies, and Strain of the Month use their own 1200x630 images when those files exist. The homepage also carries Organization and WebSite structured data. News stories and culture or grow columns carry NewsArticle structured data. The author is the organization named on the byline: `The Stoner Post`, `The Stoner Post Culture Desk`, or `The Stoner Post Grow Desk`. The publisher is BurnsChronik Studios.

`/about/` states who publishes The Stoner Post, the corrections address tips@thestonerpost.com, and the editorial rules: sources linked, deals dated, adults 21+, no medical claims. News stories show the house byline (By Hunter S. Post from Dec. 16, 2026, By T.S. Post before that, or By Sean on Sean's pieces) and the edition date. Columns show their byline and the column date. The 21+ notice stays on every page. Visit counts use Cloudflare Web Analytics, which sets no cookie and does not follow a reader from site to site.

## Local Vibe weekly refresh

Local Vibe (formerly Local Events) is refreshed once a week. The only file to edit is `content/local-vibe.json`:

1. `git pull`, then web-search each event's official page. Drop events that ended or can't be confirmed. Add new SoCal events (Temecula first, then Riverside County, San Diego, Orange County, Los Angeles) with the official source as `link.href`, and set each item's `checked` to today. Never invent events, times or prices.
2. Update the top-level `updated` (today, `YYYY-MM-DD`) and the `checked` sentence ("Checked Dec. 16, 2026. ...").
3. Run `node scripts/build.js --self-test`, then `node scripts/build.js`. The page orders events itself by category (see "Order" below). Past events drop out at build time.
4. Commit and push `content/local-vibe.json`. A push to `main` publishes. The build does not run on a timer, so the refresh only goes live when you push.

Order (Sean, Dec. 9, 2026): on `/local-vibe/`, events are grouped into three sections in this order: **Cannabis Events** (`category: cannabis`), **Concerts** (`category: concert`), then **More Local Vibe** (no category: holiday lights, theater, festivals, culture). Within each section, events are sorted soonest first by `start`, and each card still shows its dates (`when`). A section with no upcoming events is hidden. The homepage block uses the same priority for its six-item cut: cannabis first, then concerts, then the rest, soonest first in each. No slot is reserved for "More Local Vibe": if cannabis and concert events fill all six, it is left out. Don't reorder items in the JSON by hand to change this; set `category` correctly instead.

Cannabis events: list only events at a DCC-licensed retailer that its city or county allows to host onsite consumption (a consumption lounge), DCC-licensed temporary cannabis events, or 21+ industry or culture events with no cannabis sales or consumption. For a lounge event, the card's `license` line must read: "State license: DCC retailer [license #], Active as of [date checked]. The venue describes itself as a consumption lounge; we haven't confirmed city on-site consumption authorization." (Legal, Dec. 9, 2026; drop the last sentence only if you confirm the city's on-site consumption permit on an official city source.) Cannabis-event hooks say 21+ plainly. Check the DCC license search, record the license number and status in `license` and in a notes file, and skip anything you can't confirm.

Hooks must never suggest consuming cannabis at events or venues, and must never joke about time-sensitive news.

Section banners (optional, Art Director, Dec. 9, 2026): each of the three category sections on `/local-vibe/` can show a banner under its heading. Add a top-level `sections` object to `content/local-vibe.json` with the keys `cannabis`, `concerts` and `more`. Each holds optional `title` (overrides the heading), `image` and `alt` (`alt` is required when `image` is set). `image` is relative to `assets/`. The expected files are `assets/images/local-vibe/section-cannabis.webp`, `assets/images/local-vibe/section-concerts.webp` and `assets/images/local-vibe/section-more.webp`, each 1600x500 and under 250 KB. If a file isn't there yet, or `sections` is missing, the section shows its heading only, with no broken image. The build fails if a banner that exists is the wrong size or over 250 KB.

The old `/events/` URL is a redirect stub to `/local-vibe/`. `content/events.json` no longer exists; the build fails with a clear message if it comes back.

## Christmas giveaway promo (Dec. 15, 2026)

A homepage banner and a box at the end of every article point readers at /giveaway/ (landing page and entry) and /giveaway/rules/ (Official Rules). Both come from `content/giveaway-promo.json` and are built by `renderGiveawayBanner()` and `renderGiveawayCta()` in `scripts/build.js`.

- **Switch it off:** set `"enabled": false` in `content/giveaway-promo.json` and push. Use this if @TheStonerPost reaches 1,500 followers before Dec. 24, because entries close that day.
- **It switches itself off:** `endsAt` is `2026-12-24T23:59:00-08:00` (Dec. 24, 11:59 PM Pacific). Any build after that omits the banner and the box. Pages already built also hide them in the browser after that time (`data-promo-end` plus `scripts/partials/giveaway-promo.js.html`), so a stale page does not keep promoting a closed giveaway.
- **Where it shows:** the banner sits after the lead story in the front-page hero. On phones it follows the lead and comes before the daily brief; at 1101px and wider it spans the full width above the lead and the brief. The box goes above the newsletter box on every story, culture and review page (`renderArticleCta(prefix)`).
- **Art:** `assets/images/giveaway/` holds the Art Director's banners, 1200x200 (desktop, 2400x400 at 2x) and 600x300 (phones, 1200x600 at 2x), switched at 700px. Remove `desktop` and `mobile` from `banner` in the config to get a plain text banner in house style. The responsive-image step skips `images/giveaway/` because the banners are already sized.
- **Copy limits from Legal:** the prize is only "Gallant Gravity". Never "bong" or "water pipe" in promo copy, never "arrives by Christmas", "legal" or "ships anywhere". No cannabis or smoke imagery. Eligibility reads "21+ in eligible states" with "No purchase necessary". The rules link stays next to every placement.
- The newsletter blurb is in `notes/xmas-giveaway/newsletter-blurb.md`. Nothing is sent from Kit by the build.
