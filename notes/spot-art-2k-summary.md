# Spot art library expansion

The in-article spot art library in `content/spot-art-library.json` grew from 256 to 2,048 illustrations, adding 1,792 pieces. This work is on the `spot-art-2k` preview branch and awaits Sean's final approval before merging to main.

## Counts

| Category | Original | Added | Total |
| --- | ---: | ---: | ---: |
| SoCal culture | 32 | 224 | 256 |
| Grow and cultivation | 32 | 224 | 256 |
| Policy and law | 32 | 224 | 256 |
| Science and lab | 32 | 224 | 256 |
| Business and retail | 32 | 224 | 256 |
| Munchies and food | 32 | 224 | 256 |
| Pop culture and gaming | 32 | 224 | 256 |
| Gear and accessories | 32 | 224 | 256 |
| **Total** | **256** | **1,792** | **2,048** |

The library `count` and `targetCount` are both 2,048. The progress record is `notes/spot-art-2k-progress.json`. The original 256 library entries, including their `lastUsed` values, are unchanged from main.

## Pipeline

1. Sean approved a pilot before the remaining illustrations were generated.
2. Illustrations were generated from text-only prompts, four separate subjects per square sheet in a 2x2 grid, in the approved Style #1: mature editorial gouache with natural forms, muted earthy colors and a small painted shadow beneath each object.
3. The white background and enclosed background gaps were removed. Each subject was separated, trimmed and saved as a compressed transparent PNG with a small transparent margin. The later pipeline sizes the longest side to 460 px. Every library PNG is under 250 KB.
4. Cutouts were visually checked on dark and cream backgrounds. Results with ambiguous shapes, unwanted markings, cropping or poor edges were left out or replaced.
5. Each checkpoint ran `scripts/compute-art-shape.py`, added credit rows, updated the library count and progress file, ran `node scripts/build.js`, and pushed to the preview branch. The final batch was pushed after every 16 pieces and once more for its last eight.

## Credits

All 2,048 illustrations are original AI-generated editorial illustrations credited to The Stoner Post. They use no third-party source artwork. Brand marks, logos and other companies' identifying marks were excluded from the generation instructions. No paid stock art or paid fonts were purchased for this expansion.

Each library item carries the credit "Original AI-generated editorial illustration by The Stoner Post". `content/photo-credits.json` contains a row for every item. The final integrity pass added credit rows for 221 original items that had a credit in the library but no corresponding row in that file.

## Subject selection

The initial subject list covered the magazine's eight categories and avoided repeating the original 256 subjects. Candidates were chosen to be recognizable, solid three-dimensional objects relevant to their category, with no text or markings, no mesh or transparent main subjects, and no abstract or incomplete forms. The editorial limits also excluded childlike cartoon styling, medical claims and content facilitating illegal activity.

As generation progressed, generic, duplicate-looking or poorly rendered subjects were replaced with more distinct objects. Policy art moved away from repeated paper documents, and gear art moved toward accessories other than glass pipes. Replacements are recorded in `notes/spot-art-2k-subjects.json`. The final batch dropped Wooden Hash Press, Football Tackling Dummy, Ceramic Candle Lamp Warmer and Wide Brim Mariachi Sombrero after those subjects failed in the previous batch.

## Integrity notes

All 2,048 paths exist as PNG files. IDs, slugs and paths are unique, and every item has an art-shapes entry and a credit row.

Dimensions follow the existing library's convention of preserving each object's aspect ratio. Of the 1,792 new images, 1,006 are 460 px wide, 682 are 460 px tall and narrower, and 104 early additions are smaller than 460 px on both sides. The original 256 also include narrower and smaller images.

Many IDs are shortened forms, reorderings or synonyms of their titles. A few earlier IDs retain the name of an initial subject even though the current title describes the finished artwork; examples include `lib-grow-smart-plug` (Power Strip) and `lib-munchies-chicken-nuggets` (Chicken Tenders). Existing IDs and paths were kept stable. All 72 final-batch IDs and slugs match their titles exactly.
