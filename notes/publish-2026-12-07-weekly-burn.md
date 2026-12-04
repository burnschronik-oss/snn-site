# Publish checklist: The Weekly Burn, STIIIZY Purple Nightmare (Mon, Dec 7, 2026)

Approved by Sean (text, 2.5/5 score, Hidden Springs Rd store). Publish by 8:00 AM Pacific.

## Publish
1. `cd /workspace/snn/repo-clone/snn-site && git checkout draft/weekly-burn-stiiizy-purple-nightmare`
2. Rename: `git mv content/reviews/_2026-12-07-stiiizy-purple-nightmare.json content/reviews/2026-12-07-stiiizy-purple-nightmare.json`
3. In that file set `"publish": true`.
4. Build: `node scripts/build.js` (must end with "Built ... → dist/"). Check `dist/reviews/2026/12/07/stiiizy-purple-nightmare/index.html` exists.
5. Commit: `git commit -am "Publish The Weekly Burn: STIIIZY Purple Nightmare"`
6. Merge: `git checkout main && git pull --ff-only && git merge --no-ff draft/weekly-burn-stiiizy-purple-nightmare`
7. Rebuild on main (`node scripts/build.js`), then `git push origin main`. Never run `git checkout -- .` on uncommitted work.
8. Verify (box DNS is hijacked, so pin the GitHub Pages IP), after the Pages action finishes:
   `curl -s --resolve thestonerpost.com:443:185.199.108.153 -o /dev/null -w "%{http_code}\n" https://thestonerpost.com/reviews/2026/12/07/stiiizy-purple-nightmare/` should print 200, and
   `curl -s --resolve thestonerpost.com:443:185.199.108.153 https://thestonerpost.com/reviews/ | grep -c stiiizy-purple-nightmare` should be at least 1.
   Also check the share image: `.../images/articles/stiiizy-purple-nightmare-og.jpg` returns 200.
9. Only then post the approved X and Facebook text.

## If Sean's photos arrive (before step 4)
1. Put the originals on the box. Apply EXIF rotation (`PIL.ImageOps.exif_transpose`).
2. Label shot: crop, or blur with a strong Gaussian blur, so the UID, batch number and phone number are unreadable. Check the result by eye.
3. Save web copies to `assets/images/` as `stiiizy-purple-nightmare-bag.webp`, `-label.webp`, `-buds.webp`: about 1200 px wide, webp quality ~80, each under 300 KB (the build fails over 300 KB).
4. Add a `photos` array to the review JSON, same shape as the SomaRosa review: `image` (e.g. `images/stiiizy-purple-nightmare-bag.webp`), `alt`, `caption`, `credit: "Sean Burns"`, `width`, `height` (actual pixels).
5. Build and preview, then continue at step 5 above.
