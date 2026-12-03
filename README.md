# Stoner News Network

SNN is a cannabis magazine for adults 21+, published by BurnsChronik Studios in Temecula, CA. A new edition comes out every Monday.

- Custom domain: https://snn.burnschronikstudios.com
- Project URL: https://burnschronik-oss.github.io/snn-site/
- Corrections: snn@burnschronikstudios.com

The live site is static HTML. A push to `main` runs `node scripts/build.js` in GitHub Actions and deploys the `dist/` folder to GitHub Pages. The action uses the free GitHub-hosted runner. It does not install packages, call an API, or add analytics.

`notes/` is source material and is never published. Do not put an edition file there.

## Publishing days

`content/site.json` has one switch, `schedule`.

- `"weekly"` (current): the masthead, footer, about line, archive line, and meta description say a new edition comes out every Monday.
- `"mwf"`: those same lines say Monday, Wednesday, and Friday.
- `"daily"`: those same lines switch back to daily wording. No other template edit is required.

Have Monday's edition on `main` by 8:00 AM Pacific. Sean set this on Dec. 2, 2026, and may publish more often later by changing `schedule`. Other days do not need a new file. Edition URLs stay `/editions/YYYY-MM-DD/`. Issue 1 (Dec. 2) stays the current issue until the next Monday file lands.

## Add the next edition

The action does not write the edition. An editor adds one file, then commits or opens a pull request.

1. Copy `content/editions/2026-12-02.json` to `content/editions/YYYY-MM-DD.json`. The date in the filename is the issue date. December 3, 2026 is `content/editions/2026-12-03.json`.
2. Set `issue` to the next whole number. Issue 1 is 2026-12-02, so the next edition is `2`.
3. Replace the fields in the file. Every story, deal, place, and pick needs its own `https` source link.
4. In that same Monday commit, replace `content/recipe-of-the-week.json` when the recipe changes, and `content/picture-of-the-week.json` when the photo changes. Leave either file alone and it stays on the site.
5. Open a pull request, or commit straight to `main`. A pull request runs the same build and does not publish. Merging into `main` publishes. The homepage becomes the new edition. The previous one stays at `/editions/YYYY-MM-DD/`.

If the file is wrong, the build stops and names the file and field. Fix that and push again.

With one edition the nav has Top Stories, Munchies, Picks, and SoCal Deals. When a second edition file exists, the build adds an Archive link and an `/archive/` page. It does not add that link for issue 1 alone.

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
| `categoryClass` | One of `fed`, `state`, `biz`, `sci`, `cult` |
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

## Update Strain of the Month

The pick is not part of the edition file. `content/strain-of-the-month.json` is rendered on the homepage and every edition page, just after Picture of the Week, until you replace it. Change it once a month, in its own commit.

Leave `image` out unless the file is already in this repo under `assets/images/`. The build rejects a remote image address. Do not hotlink a shop photo. Do not put a price in any field. The page always adds this line, so you do not copy it into the file: adults 21+ should check state and local seed laws, and California allows adults 21+ to grow up to six plants at home.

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
- `buy.href`: `https` page where an adult can buy the seeds. `buy.label`: the button text, such as `See packs at North Atlantic Seed`
- `source.href` and `source.label`: the page the facts came from. It can be the same URL as `buy`
- `image`, `alt`, `width`, `height`: optional. `image` is a path like `images/dirty-unicorn.webp`, and the file lives at `assets/images/dirty-unicorn.webp`, under 300KB

December 2026 is Dirty Unicorn (F) by Dirty Bird Genetics, from the North Atlantic Seed Co. product page.

## Update Infused Recipe of the Week

`content/recipe-of-the-week.json` is rendered on every edition, after Strain of the Month and before National Food Day. SoCal Deals stays at the bottom. Replace the file in the Monday edition commit. If you skip it, last week's recipe stays up.

The safety box is part of the template, not the file. Every recipe page says: adults 21+ only, where legal; potency varies and SNN can't tell you the dose; start with a small piece and wait at least 2 hours; label them and keep them from kids and pets; don't drive. Do not add a milligram dose or a medical claim. The build rejects a field that contains a dollar price or a milligram amount.

Write the method in your own words. If you follow one published recipe closely, set `adaptedFrom` to `{ "href", "label" }` with a real `https` page. Leave `adaptedFrom` out when the recipe is not tied to one source. No image field. Do not hotlink a photo.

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

The first recipe is classic cannabis brownies: a cannabutter (decarb, gentle butter infuse, strain) and an 8-inch pan of brownies baked at 325°F.

A **Print recipe** button on the card calls `window.print` after adding `is-printing-recipe` to the body. Print CSS then shows only that card: the title, each part's ingredients and steps, pan, bake time, and yield, the 21+ safety note, and the line "Stoner News Network, snn.burnschronikstudios.com". The masthead, ticker, other sections, and the button itself stay off the paper. The class comes off after printing. The button is in the template, so it stays when the weekly JSON changes.

## Update Picture of the Week

The photo is not part of the edition file. `content/picture-of-the-week.json` is rendered onto the homepage and every edition page until you change it. Update it once a week, in its own commit, not inside an edition commit.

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

The "Submit your shot" box is part of the page template, not the weekly file. It stays a `mailto` link to snn@burnschronikstudios.com with the subject `SNN Picture of the Week`. The rules on the page are: you must be 21 or older, the photo must be your own, submitting gives SNN permission to publish it with credit, no identifiable people without their consent, and nothing illegal under California law. There is no upload form.

## What stays on every page

The 21+ gate, the disclaimer at the top, and the footer are in `scripts/build.js` and `scripts/partials/`. They are not fields in the edition file, so an edition edit cannot drop them. The footer mail link is snn@burnschronikstudios.com. Pages do not load trackers, analytics, remote fonts, remote images, or remote scripts. Source links are ordinary links a reader chooses to open.

## Photo submissions

The Picture of the Week button opens an on-page form: choose a photo, preview it, optional name, city, and caption, and two required checkboxes. The browser shrinks large images before upload. `submitEndpoint` in `content/site.json` is the POST URL. It is empty until the Worker below is deployed, and an empty or failed upload falls back to a prefilled email to snn@burnschronikstudios.com. There is no third-party script and no analytics.

The Worker lives in `worker/` and is not deployed from this repo's GitHub Action.

1. `cd worker`
2. `npx wrangler login` (or set `CLOUDFLARE_API_TOKEN`)
3. `npx wrangler deploy`
4. Copy the `*.workers.dev` URL the command prints.
5. Set `submitEndpoint` in `content/site.json` to that URL and push to `main`.

Worker name: `snn-submit`. Binding: `EMAIL`, a send_email binding whose `destination_address` is `burnschronik@gmail.com`. The message is sent from `snn@burnschronikstudios.com`. The Worker accepts posts only from `https://snn.burnschronikstudios.com`. It does not use R2, KV, or any paid feature. Deploy steps are repeated in `worker/README.md`.

Fonts are Barlow Condensed and Inter, SIL Open Font License 1.1, in `assets/fonts/` with their license texts. The wordmark is inline SVG.

The published site also gets `CNAME` (`snn.burnschronikstudios.com`), `robots.txt`, `sitemap.xml`, and `.nojekyll`.
