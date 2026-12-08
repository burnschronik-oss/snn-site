# Strain of the Month, January 2027 (PREVIEW, not published)

Branch `preview/sotm-2027-01`. Goes live Jan. 1, 2027, after Legal Review. Do not merge before then.

Fruit Bomb Punch®, Dutch Passion. Sean's pick (Dec. 8, 2026). Sean hasn't grown or smoked it yet.

## Source

Dutch Passion's official product page, checked live Dec. 8, 2026, 2:07 PM Pacific (HTTP 200):
https://dutch-passion.us/cannabis-seeds/fruit-bomb-punch
(dutch-passion.com/en/cannabis-seeds/fruit-bomb-punch shows the same text.)

The URL is kept here, in notes/, and not on the page. The build's self-test fails if any published page
contains `dutch-passion.us` or `dutch-passion.com` ("still links to a seed shop"), from Legal Review's Dec. 4
baseline fix M1 (21 U.S.C. 843(c): no internet ads referring buyers to sellers of controlled substances, after
the Dec. 11, 2026 federal seed change). The page shows "Source: Dutch Passion" as plain text, like December.

Facts used, all from that page (Description, Plant characteristics, Flowering time, Average yield,
Flavors & effects, Cultivation tips, and the Product data sheet):
- Lineage: Erdbeer IBL x (Tangie x Cherry Pie) BX1 x Sugar Bomb Punch
- Seed type: Feminized photoperiod
- Genetics: data sheet "Hybrid"; text "strong sativa-dominant hybrid"; plant structure "most resembles a balanced 50/50 (indica/sativa) hybrid"
- Flowertime (data sheet): 9 - 10 weeks; text: average 9 weeks, indoors about 60-65 days from 12/12; outdoors harvest mid-to-late October, not fully tested outdoors yet
- Yield (data sheet): XXL; text: exceeding 550-600+ g/m² indoors; outdoors up to 750-1,000 g per plant
- Plant height (data sheet): Tall; text: grows quite tall on average, stretch in flowering
- THC (data sheet): Extremely high (20%+); cultivation tips: "high 20-25% THC content"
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

House-style illustration made for The Stoner Post (notes/image-style.md): a tall frosty cannabis plant with
orange, red and purple leaves, a glass punch bowl of strawberries, citrus and tropical fruit, and three candy cubes.
No text, logos or packaging. No Dutch Passion image was downloaded or used.
- assets/images/fruit-bomb-punch-sotm-hero.webp, 1600x900
- assets/images/og-strains-fruit-bomb-punch.jpg, 1200x630 (share card)
Credit on page: "Illustration by The Stoner Post."

## Build changes on this branch

- Optional `disclosure` field and box.
- Single-image strain gallery now spans the full width (`strain-photos-single`).
- Self-test strain checks now read the current strain entry (photos, photo credit, source label, og) instead of
  hard-coding the December Dirty Unicorn files; plus a check that the disclosure renders above the blurb.
