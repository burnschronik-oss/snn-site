# Stoner News Network

SNN is a daily cannabis magazine for adults 21+, published by BurnsChronik Studios in Temecula, CA.

- Custom domain: https://snn.burnschronikstudios.com
- Project URL: https://burnschronik-oss.github.io/snn-site/
- Corrections: snn@burnschronikstudios.com

The live site is static HTML. A push to `main` runs `node scripts/build.js` in GitHub Actions and deploys the `dist/` folder to GitHub Pages. The action uses the free GitHub-hosted runner. It does not install packages, call an API, or add analytics.

`notes/` is source material and is never published. Do not put an edition file there.

## Add tomorrow's edition

Have the new file on `main` by 8:00 AM Pacific. The action does not write the edition. An editor adds one file, then commits or opens a pull request.

1. Copy `content/editions/2026-12-02.json` to `content/editions/YYYY-MM-DD.json`. The date in the filename is the issue date. December 3, 2026 is `content/editions/2026-12-03.json`.
2. Set `issue` to the next whole number. Issue 1 is 2026-12-02, so the next edition is `2`.
3. Replace the fields in the file. Every story, deal, place, and pick needs its own `https` source link.
4. Leave `content/picture-of-the-week.json` alone unless you are changing the weekly photo.
5. Open a pull request, or commit straight to `main`. A pull request runs the same build and does not publish. Merging into `main` publishes. The homepage becomes the new edition. The previous one stays at `/editions/YYYY-MM-DD/`.

If the file is wrong, the build stops and names the file and field. Fix that and push again.

With one edition the nav has Top Stories, SoCal Deals, Munchies, and Picks. When a second edition file exists, the build adds an Archive link and an `/archive/` page. It does not add that link for issue 1 alone.

Check it locally before pushing:

```bash
node scripts/build.js
python3 -m http.server -d dist 8080
```

Open `http://127.0.0.1:8080/` and `http://127.0.0.1:8080/editions/YYYY-MM-DD/`.

### Edition fields

`date` matches the filename. `weekday` is the English name of that calendar date (`Thursday` for 2026-12-03). `dateDisplay` is the long date with no leading zero on the day (`December 3, 2026`). The build checks both. `dateShort` is the title line, in the same shape as issue 1: `Thu., Dec. 3, 2026`. `location` is the dateline, `Temecula, CA` unless the desk moves. `description` is the one-sentence meta description.

`ticker` is a list of headline strings. Write each one once. The build repeats the list so the strip can loop.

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
| `also` | Optional second source: `href`, `label`, and optional `prefix` |
| `clock` | Optional, lead only. `n` is the big numeral and `text` is the sentence beside it |

`also.prefix` is the word before the second link. Issue 1 uses `also:` on the lead and `background:` on the DEA story. Omit `prefix` when the second link should stand alone after a dot, as the Picks license link does. Use `also` with no colon for National Food Day's second source.

`topStories.calendar` is the list under Mark Your Calendar. Each item has `datetime` (`YYYY-MM-DD`), `label` (the red chip, such as `Dec. 8` or `Dec. 14–15`), `text`, and `link`. Use `[]` to leave the box out.

`deals.intro` is the line under SoCal Deals. `deals.items` is one object per card.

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

## Update Picture of the Week

The photo is not part of the daily file. `content/picture-of-the-week.json` is rendered onto the homepage and every edition page until you change it. Update it once a week, in its own commit, not inside the morning edition commit.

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

The 21+ gate, the disclaimer at the top, and the footer are in `scripts/build.js` and `scripts/partials/`. They are not fields in the edition file, so a daily edit cannot drop them. The footer mail link is snn@burnschronikstudios.com. Pages do not load trackers, analytics, remote fonts, remote images, or remote scripts. Source links are ordinary links a reader chooses to open.

Fonts are Barlow Condensed and Inter, SIL Open Font License 1.1, in `assets/fonts/` with their license texts. The wordmark is inline SVG.

The published site also gets `CNAME` (`snn.burnschronikstudios.com`), `robots.txt`, `sitemap.xml`, and `.nojekyll`.
