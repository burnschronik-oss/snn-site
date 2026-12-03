# The Stoner Post article image house style (v1)

Prompt block appended to every GenerateImage call (16:9):

> Style: bold simplified shapes, thick clean outlines, subtle paper grain and halftone shading, limited palette of near-black ink (#0d0d12) background, lime green (#b6ff3c), gold (#ffc61a), purple haze (#5b2bd6) and a touch of red (#d9072d) with cream highlights. Dark moody backdrop, one strong focal subject centered with generous margins top and bottom. Absolutely no text, letters, numbers, logos, seals, watermarks or readable signs. No real people or faces.

Rules: generic objects only (no branded packaging, no real people, no real logos/seals/awards, no medical crosses or health claims);
count-sensitive details (e.g. six plants) get checked by eye; keep key subject inside the middle 90% of the height so the 1200x630 crop never cuts it.
Export: hero 1600x900 WebP (<250 KB), social 1200x630 JPG (<250 KB), via export_article_image.py.
Caption on site: "Illustration by The Stoner Post."

## Workflow

1. Write a one-line scene brief from the headline (objects and places, never a real person, logo, seal or branded package).
2. Generate at 16:9 with the style block above, look at the result, and redo it if anything is off: text in the image, a real-looking logo or award, a medical cross or health claim, wrong counts (for example six plants).
3. `python3 scripts/export-article-image.py <generated-file> <slug>` writes the hero and social files into `assets/images/articles/`.
4. Add the `image` block to the piece's JSON (README, Article images). Alt text is one plain sentence about what the picture shows. Caption stays "Illustration by The Stoner Post."
5. Run `node scripts/build.js`. It checks the paths, file sizes, hero and og:image on every page.

Source and license for every image so far: original illustration made for The Stoner Post, no third-party material.
