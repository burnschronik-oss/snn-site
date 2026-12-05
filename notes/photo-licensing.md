# Real photos on The Stoner Post

Prefer a real, licensed photo for a story when a good one exists. Keep the illustration when no licensed photo fits well. Do not force a weak match.

## Allowed
- US federal government works marked public domain (agency, Congress, court, USDA, NASA, White House).
- Wikimedia Commons files under public domain, CC0, CC BY, CC BY-SA. Credit author, license and link the Commons page.
- Unsplash and Pexels (their licenses). Credit the photographer anyway.
- Flickr items under CC BY, CC BY-SA or the Public Domain Mark.
- Brand or product photos used with written permission from the rights holder. Credit the brand on the page and link the source. Do not use a shop photo without that permission.

## Not allowed
- News agency or outlet photos (AP, Reuters, Getty, the source article's images). Press-kit images unless the press page grants media use. Google Images. Anything with an unclear license.
- NC or ND licenses. No images of minors with cannabis. Nothing that depicts sales. No identifiable private people (public figures are fine).
- A photo of a place or a file photo must never imply it is the company or event in the story. Say so in the caption ("file photo; not a Glass House facility").

## How
1. Find the file and check the license on its Commons page (author, license, source).
2. Crop to 16:9 and export `assets/images/articles/photos/<slug>-hero.webp` (1600x900) and `<slug>-og.jpg` (1200x630), each under 250 KB. `scripts/export-article-image.py` does the resize; for photos, crop to the subject first.
3. Replace the story's `image` block: new paths, a descriptive `alt`, a plain `caption`, and a `credit` object:

```json
"credit": { "author": "Name", "source": "Wikimedia Commons", "sourceUrl": "https://commons.wikimedia.org/wiki/File:...", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/" }
```

   `credit` can be a list (add `subject` to each) when the picture is made from two photos. The page shows "Photo: Author / Wikimedia Commons, CC BY-SA 4.0 (cropped)" under the picture for CC BY and CC BY-SA files (the license requires a note that the photo was cropped). Public-domain and CC0 credits do not add "(cropped)." Each part is linked.
4. Add a row to `content/photo-credits.json` (article, file, source URL, author, license, date checked). For brand or product photos, also save the written permission to `notes/photo-permissions/` (that folder is not published).
