#!/usr/bin/env python3
"""Build the IndexNow submission for the pages that changed (SEO, Dec. 14, 2026).

Usage: python3 scripts/indexnow-payload.py dist > indexnow.json

Reads dist/sitemap.xml and keeps every URL whose <lastmod> is today or yesterday (Pacific), plus the homepage.
The key comes from the key file the build publishes at the site root (a 32-character hex name whose content is the
same key). The deploy job POSTs the JSON to https://api.indexnow.org/indexnow after a successful deploy, which tells
Bing and the other IndexNow engines to recrawl those pages. The site build never runs this file.
"""
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone

ORIGIN = "https://thestonerpost.com"

dist = sys.argv[1] if len(sys.argv) > 1 else "dist"

key = None
for name in sorted(os.listdir(dist)):
    m = re.fullmatch(r"([0-9a-f]{32})\.txt", name)
    if m and open(os.path.join(dist, name), encoding="utf-8").read().strip() == m.group(1):
        key = m.group(1)
        break
if not key:
    sys.exit("No IndexNow key file found in " + dist)

try:
    from zoneinfo import ZoneInfo
    today = datetime.now(ZoneInfo("America/Los_Angeles")).date()
except Exception:
    today = (datetime.now(timezone.utc) - timedelta(hours=8)).date()
since = (today - timedelta(days=1)).isoformat()

sitemap = open(os.path.join(dist, "sitemap.xml"), encoding="utf-8").read()
urls = [ORIGIN + "/"]
for block in re.findall(r"<url>(.*?)</url>", sitemap, re.S):
    loc = re.search(r"<loc>([^<]+)</loc>", block)
    mod = re.search(r"<lastmod>([0-9-]{10})", block)
    if loc and mod and mod.group(1) >= since and loc.group(1) not in urls:
        urls.append(loc.group(1))

json.dump({
    "host": "thestonerpost.com",
    "key": key,
    "keyLocation": f"{ORIGIN}/{key}.txt",
    "urlList": urls[:10000],
}, sys.stdout, indent=1)
print(f"{len(urls)} URLs changed since {since}", file=sys.stderr)
