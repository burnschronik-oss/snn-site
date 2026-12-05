# The Stoner Post 1,000 Club Giveaway — draft, not live

December 4, 2026 (America/Los_Angeles). Preview branch: `preview/giveaway-1000`. Do not merge or push to `main` until Legal finishes its review and Sean says to publish. GitHub Pages deploys on a push to main.

Public pages:

- `/giveaway/` — landing page (headline, manual progress, prizes, Kit signup, Official Rules link, 21+ notice)
- `/giveaway/rules/` — Official Rules

This folder is internal. Public copy must not use the retired names "SNN" or "Stoner News Network," must not use "[TBD]" markers, and must not invent prizes, prices, or brands.

## Manual progress count

In `scripts/build.js`, keep `GIVEAWAY.countKnown` false so the page says "Unlocks at 1,000 confirmed subscribers" and does not show "0 of 1,000." Set `countKnown` to true and `confirmedCount` to the real Kit figure only when there is a number to publish. Do not add a live subscriber counter or any new tracking scripts. The site already uses only Cloudflare's cookieless beacon. The Giveaway page uses the dedicated Kit form `f1bf8a9143` (form 10287349). The footer keeps the standard newsletter form.

## Confirm-or-drop list (internal)

See `legal-notes.md`. In short, still confirm before launch: exact pack contents; session gear (trays or grinders; non-fueled only); stickers (being designed, not yet ordered); partner extras once they exist; whether to include U.S. territories; Legal review; the Start Date if merge slips to December 5; Sean's publish OK.

This branch is not ready to merge. [PACK CONTENTS + ARV PENDING] and the Start Date [DATE] at [TIME] a.m./p.m. Pacific Time must be filled with real values first.
