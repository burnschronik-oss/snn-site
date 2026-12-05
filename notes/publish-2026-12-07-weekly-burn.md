# Publish checklist: The Weekly Burn, STIIIZY Purple Nightmare (Sat, Dec 5, 2026)

Approved by Sean (text, 2.5/5 score, Hidden Springs Rd store, his photos). Publish by 7:00 AM Pacific. The review stays unpublished on this draft branch until the steps below.

Sean's photos are already in the draft: hero and share image from the bud shot, bag and label inline (label cropped to the cannabinoid line; UID, phone, and QR removed). Caption on all three: "Photo: The Stoner Post."

## Publish
1. `cd /workspace/snn/repo-clone/snn-site && git checkout draft/weekly-burn-stiiizy-purple-nightmare`
2. Rename: `git mv content/reviews/_2026-12-05-stiiizy-purple-nightmare.json content/reviews/2026-12-05-stiiizy-purple-nightmare.json`
3. In that file set `"publish": true`.
4. Build: `node scripts/build.js` (must end with "Built ... → dist/"). Check `dist/reviews/2026/12/05/stiiizy-purple-nightmare/index.html` exists.
5. Commit: `git commit -am "Publish The Weekly Burn: STIIIZY Purple Nightmare"`
6. Merge: `git checkout main && git pull --ff-only && git merge --no-ff draft/weekly-burn-stiiizy-purple-nightmare`
7. Rebuild on main (`node scripts/build.js`), then `git push origin main`. Never run `git checkout -- .` on uncommitted work.
8. Verify (box DNS is hijacked, so pin the GitHub Pages IP), after the Pages action finishes:
   `curl -s --resolve thestonerpost.com:443:185.199.108.153 -o /dev/null -w "%{http_code}\n" https://thestonerpost.com/reviews/2026/12/05/stiiizy-purple-nightmare/` should print 200, and
   `curl -s --resolve thestonerpost.com:443:185.199.108.153 https://thestonerpost.com/reviews/ | grep -c stiiizy-purple-nightmare` should be at least 1.
   Also check the share image: `.../images/articles/stiiizy-purple-nightmare-og.jpg` returns 200.
9. Only then send Social the URL, approved X text, and share image. Do not post from this bot.
