# 2026-12-29: one-time search fixes on the /tools/ generator

Why: ordinary search and AI-answer hygiene on every tool page (the "(a) one-time fixes" of the 29 December search
standards review). No content was rewritten per product.

**Deploy:** pushed to main (GitHub Pages) on 2026-12-29 13:59 PST.

**For the Opening Range pilot read (late January to February 2027):** the pilot pages changed on this date too (robots
snippet directive, fact table, platform in the H1 of the edition pages, a fixed link). Treat 29 December 2026 as a
second change point, on top of the 24 December pilot and the same day's copy-trading retirement.

## Changed

| Area | Change |
|---|---|
| Sitemap | `lastmod` of the tool pages is the product's own "Updated" date, not the build date |
| Titles | 60 characters at most, the platform is never cut; MT4 and MT5 twins no longer share a title |
| Meta descriptions | composed from name, platform, price, catalogue blurb and store; no ellipsis |
| H1 and facts | "<name> for <platform>", a fact table (platform, file type, price, version, updated, store) and a sentence placing the edition in its family |
| Result figures | copied store text on Signal Trader Pro, Breakout Atlas and Prior Day Breakout Pro keeps a "past results, method, not a forecast" note beside each figure |
| Versions | `data/live-versions.json` (MetaTrader) and `data/pine-versions.json` (version line in the zip Gumroad delivers) |
| Robots meta | `max-snippet:-1, max-image-preview:large` on every indexable page |
| Structured data | `SoftwareApplication` + `Product` on five edition pages as a test; no ratings, FAQ or HowTo markup |
| Links | the broken anchored VWAP link on the Opening Range page |
| IndexNow | key file at the root, `scripts/indexnow.mjs`, called by all four update scripts after a push |
| llms.txt, /tools/ | every product page listed; shorter hub description |
| Images | the importer can make an AVIF copy of each page's first screenshot (`<picture>`); encoded later the same day, see "AVIF images" below |

## Before and after (232 indexable tool pages)

| Measure | Before | After |
|---|---|---|
| Titles over 60 characters | 70 | 0 |
| Titles with an ellipsis / without the platform | 21 / 21 | 0 / 0 |
| Duplicate titles | 3 | 0 |
| Descriptions with an ellipsis | 98 (3 after the same-day retirement commit) | 0 |
| H1 without a platform word | 73 | 1 (the Opening Range family page) |
| `softwareVersion` missing | 92 | 29 |
| Product pages listed in llms.txt | 0 | 232 |
| Broken /tools/ links | 1 | 0 |

## Not done

- 29 editions, mostly first Pine releases, have no version line in the delivered file, so none is shown.
- Pine pages keep their current source text.

## AVIF images (finished later on 2026-12-29)

- 140 tool pages now serve an AVIF copy of their first screenshot through `<picture>`, with the original WebP as the
  fallback. Together those files went from 5,470,566 to 4,559,954 bytes: 910,612 bytes (16.6%) less.
- The other 42 products with screenshots keep WebP only, because the AVIF copy was not at least 10% smaller.
- `assets/site.css`: the rule that makes image links full-size tap areas now also covers a link around a `<picture>`.
- Checks: 140 of 140 files decode at the stated size, every page pairs the right AVIF and WebP, no broken image in the
  495 built pages. Unit tests: 50 pass, 0 fail, 1 skip, the same as before.
- Browser layout tests (Chromium: Android, desktop, wide desktop): 35 pass and 22 fail, with the same 22 failures and
  messages on the commit before this change. They report the side-scrolling menu, screenshot strips and tables. The iPhone
  and iPad projects did not run: the WebKit browser they need is not installed.

## Rollback

Revert the commit and push; nothing outside this repository changed, apart from the IndexNow ping.
