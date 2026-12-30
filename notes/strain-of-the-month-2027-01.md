# Strain of the Month, January 2027 (PREVIEW, not published)

Branch `preview/sotm-2027-01`. Goes live Jan. 1, 2027, after Legal Review. Do not merge before then.

Fruit Bomb Punch, Dutch Passion. My pick (Dec. 8, 2026). I haven't grown or smoked it yet.

## Source

Dutch Passion's official product page, checked live Dec. 8, 2026, 2:07 PM Pacific (HTTP 200):
dutch-passion.us/cannabis-seeds/fruit-bomb-punch
(dutch-passion.com/en/cannabis-seeds/fruit-bomb-punch shows the same text.)

The URL is kept here, in notes/, and not on the page. The build's self-test fails if any published page
contains `dutch-passion.us` or `dutch-passion.com` ("still links to a seed shop"), from Legal Review's Dec. 4
baseline fix M1 (21 U.S.C. 843(c): no internet ads referring buyers to sellers of controlled substances, after
the Dec. 11, 2026 federal seed change). The page shows "Source: Dutch Passion's published strain description, as of Dec. 8, 2026" as plain text.

Facts used, all from that page (Description, Plant characteristics, Flowering time, Average yield,
Flavors & effects, Cultivation tips, and the Product data sheet):
- Lineage: Erdbeer IBL x (Tangie x Cherry Pie) BX1 x Sugar Bomb Punch
- Seed type: Feminized photoperiod
- Genetics: data sheet "Hybrid"; text "strong sativa-dominant hybrid"; plant structure "most resembles a balanced 50/50 (indica/sativa) hybrid"
- Flowertime (data sheet): 9 - 10 weeks; text: average 9 weeks, indoors about 60-65 days from 12/12; outdoors harvest mid-to-late October, not fully tested outdoors yet
- Yield (data sheet): XXL; text: exceeding 550-600+ g/m² indoors; outdoors up to 750-1,000 g per plant
- Plant height (data sheet): Tall; text: grows quite tall on average, stretch in flowering
- THC (data sheet): Extremely high (20%+); effects text: "up to 25%"; cultivation tips: "high 20-25% THC content"
- Terpenes (data sheet): A-Pinene, B-Caryophyllene, Humulene, Limonene, Linalool. Taste: Fruity, Sweet
- Flavor text: explosion of fruity, candy-like aromas; ripe sweet fruit foreground; background cream, candy or slight chemical/diesel, depending on phenotype
- Effects (data sheet): Head high; text: predominantly cerebral, happy, uplifting and very social; more psychoactive than physical; powerful and long-lasting
- Look: large heavy buds, thick layer of trichomes; deep orange, red and purple late in flower under white LED

No prices copied. Page schema showed the product "OutOfStock" that day; not mentioned on the site.

## Disclosure

New optional `disclosure` field on `content/strain-of-the-month.json`. The build prints it as a "Disclosure" box
at the top of the copy, right under the image and above the blurb. Text as given by the desk:
"Dutch Passion provided seeds to The Stoner Post™ free of charge for review. We weren't paid, and Dutch Passion doesn't review or approve our coverage."
(The Stoner Post™ is the first brand mention in the feature, per README Brand.)

## Image

Real photo by Sean / The Stoner Post, taken for the grow diary: a close-up of the front of a Dutch Passion Fruit Bomb Punch seed box, with five seeds visible through its teal hexagon display window. Crop and lighting edit of Sean's real photo; the seeds are not altered. No seller web address is visible. Replaced the previous illustration on Dec. 30, 2026. The same day, I replaced the softer original with my sharper retake for both the hero and the share card. Both now use a wider crop showing the whole seed window and the surrounding box.
- assets/images/fruit-bomb-punch-sotm-hero.webp, 1600x900
- assets/images/og-strains-fruit-bomb-punch.jpg, 1200x630 (share card)
Credit on page: "Photo: Sean / The Stoner Post (crop and lighting edit; real product photo, seeds not altered)."

## Build changes on this branch

- Optional `disclosure` field and box.
- Single-image strain gallery now spans the full width (`strain-photos-single`).
- Self-test strain checks now read the current strain entry (photos, photo credit, source label, og) instead of
  hard-coding the December Dirty Unicorn files; plus a check that the disclosure renders above the blurb.

## Legal Review fixes, Dec. 8, 2026 (review of bda68c9: OK WITH CHANGES)

Applied on this branch:
1. source.label dated: "Dutch Passion's published strain description, as of Dec. 8, 2026". Seller URL above written without https://. README no longer lists buy.href/source.href.
2. 21+ seed-law line is now the optional JSON field `lawNote` (Version A from the review). The template falls back to December's current text, so December's Dirty Unicorn on main is unchanged. PUBLISH-DAY CHECK: confirm on congress.gov that the Dec. 11, 2026 date was not delayed again; if it was, use Version B from the review.
3. New `cardDisclosure` field leads the Strain card on the homepage and every edition page. Required by the build when `disclosure` is set.
4. New `sectionIntro` field replaces the /strains/ intro when set (data-driven, so a future non-seed gift can use its own wording).
5-6. Effect field: all three of the breeder's THC figures, "not our lab results, and we haven't tested her", plus the dose caveat.
7. (R) dropped from strain, blurb and ownerNote.text. Caption now "Illustration by The Stoner Post. Not a photo of this strain." Image regenerated without the candy-like cubes; alt text trimmed.
8. Blurb ends "We haven't grown or smoked her yet." Editorial Policy untouched.

Still open from the review (not page copy): item 8 questions for me (have the seeds arrived, who holds them and where) and an attorney's look; social: keep effect copy and the plant illustration off Meta.

## Photo swap and diary link (Dec. 30, 2026)

Hero and share card now use my sharper retake of the real Fruit Bomb Punch seed-window photo, also used in the grow diary draft, not the illustration. The seller web address is not visible in that photo.

Do not link this Strain of the Month page to the Fruit Bomb Punch grow diary until that diary is published. The diary is still an unpublished draft.

Disclosure is undated: "Dutch Passion provided the seeds to The Stoner Post free of charge for review."
