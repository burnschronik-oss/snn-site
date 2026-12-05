# Publish checklist: Stein adult-use story (Sat, Dec 5, 2026)

Story is staged on branch `draft/stein-adult-use-dec5` (NOT on main). Dating it 2026-12-05 on main tonight would publish it tonight, because the build does not hide future-dated stories. Publish it in the 5:30 AM edition run.

Headline: North Carolina's Governor Wants Legal Weed for Adults. Now He Needs the Legislature.
Files: content/stories/2026-12-05-stein-adult-use.json, assets/images/articles/photos/stein-adult-use-{hero.webp,og.jpg}, row in content/photo-credits.json.
Art: CC0 file photo of an NC ABC store (Warren LeMay, Wikimedia Commons); caption says it's not a cannabis retailer.

## Publish (after you create content/editions/2026-12-05.json, or any time)
1. `cd /workspace/snn/repo-clone/snn-site && git checkout main && git pull --ff-only`
2. `git merge --no-ff draft/stein-adult-use-dec5`  (resolve photo-credits.json by keeping both rows if it conflicts)
3. Ticker/position: story is position 1 for 2026-12-05. If the Dec 5 lead is the Weekly Burn or another lead, leave as is; add a ticker line to the Dec 5 edition: "New: North Carolina's governor says he wants legal adult-use weed, 21+" -> https://thestonerpost.com/news/2026/12/05/stein-adult-use/
4. `node scripts/build.js` must pass; `git push origin main`.
5. Verify: `curl -s --resolve thestonerpost.com:443:185.199.108.153 -o /dev/null -w "%{http_code}\n" https://thestonerpost.com/news/2026/12/05/stein-adult-use/` = 200, and the og image `.../images/articles/photos/stein-adult-use-og.jpg` = 200.
6. Hand Social the URL, X text and share image (og.jpg). Do not post from this bot.

## Sources checked (Dec 4, 2026)
- WLOS News 13, Dec 3 (primary for the quotes): https://wlos.com/news/local/governor-josh-stein-north-carolina-2027-data-centers-duke-energy-helene-cannabis-hemp-community-western-wnc-congress
- NC Newsline, Dec 1: https://ncnewsline.com/2026/12/01/north-carolina-governor-favors-abc-model-for-cannabis-legalization/
- Raleigh News & Observer, Nov 19: https://www.newsobserver.com/news/politics-government/state-politics/article318158163.html
- WRAL, June 3, 2025: https://www.wral.com/archive/22037183/
- Gov. Stein press release, June 4, 2025: https://governor.nc.gov/news/press-releases/2025/06/04/governor-stein-announces-state-advisory-council-bring-order-cannabis-market
- Executive Order 16: https://governor.nc.gov/executive-order-no-16-establishing-north-carolina-advisory-council-cannabis/open
Tip source @DemzDeliver was NOT used as a source.

## Update triggers
Council vote Dec 15 (final recommendations; report due Dec 31). Add `"updated": "2026-12-15"` and a paragraph then.

## Suggested X text (for Social)
NC Gov. Josh Stein, in a year-end interview: "I want to have adult use, but we have to have 21." A stated goal, not a bill. The state cannabis council votes Dec. 15; lawmakers decide next year. https://thestonerpost.com/news/2026/12/05/stein-adult-use/
