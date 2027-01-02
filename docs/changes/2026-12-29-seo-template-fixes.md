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

## Market-install wording (later on 2026-12-29)

MetaTrader products are installed by the terminal from the MQL5 Market. Nobody downloads or copies an .ex5 or .ex4 file, but
the generated text said so. Pine wording is unchanged: Gumroad does deliver a file.

| Text | Before | After |
|---|---|---|
| "Compiled .ex5/.ex4 file from the MQL5 Market" (descriptions, llms.txt) | 129 in 44 files | 0 |
| Fact table row "File type: .ex5, compiled indicator" | 172 pages | 0; now "Install: Indicator, installed from the MQL5 Market inside MetaTrader 5" |
| Button "Download free on MQL5" | 447 in 183 files | 0; now "Get it free on MQL5" |
| "free .ex5" / "free .ex4" in the Opening Range edition descriptions | 8 in 3 files | 0 |

- `scripts/facts.mjs`, `scripts/products.mjs`: the description sentence, the fact table row and the button.
- `scripts/guides.mjs`: the install guide says where the Market tab is in MT5 and MT4, that there is no file to copy, and
  that each new computer uses one of 10 activations.
- `content/families/opening-range.mjs`: three edition meta descriptions only. The family page is unchanged.
- `test/unit/facts.test.mjs`: a new test fails if the old wording comes back. Unit tests: 51 pass, 0 fail, 1 skip (before:
  50 pass, 0 fail, 1 skip).
- Left alone: copied listing text about indicators the reader supplies (Indicator Arrow Trader, Repaint and Signal
  Scorecard), where the MQL5\Indicators folder is correct.

## Prop Rules preset counts (later on 2026-12-29)

The Prop Rules pages repeated old listing text: 10 presets for the free Monitor and 22 for the paid Guard. The products have 23
presets for 10 firms and 44 presets for 13 firms (counted in the source: list entries, rule cases and names all agree).

- `scripts/import-products.py`: `fix_facts()` corrects those sentences when an old listing is imported. A refreshed listing
  passes through unchanged.
- `data/products.json`: the same correction for MQL5 products 201817, 202433, 201823 and 202436 only.
- `data/catalog.json` and the pages come from the normal build. It also took over two lines the live catalogue had already
  changed: the Kalman filter in the Smooth MA family and the extra filters in the Squeeze family.
- Pages changed: `/tools/`, the four Prop Rules pages, and six Smooth MA and Squeeze pages.
- Old counts left in the built Prop Rules pages: 0. Unit tests: 51 pass, 0 fail, 1 skip, the same as before.
- The browser layout tests were not run: only text changed.

## Browser layout tests (later on 2026-12-29)

The 22 failing layout tests on Chromium were false alarms in the check. No page was changed. On all 14 tested pages at 360, 412,
1280 and 1920 px the document is exactly as wide as the screen and cannot be scrolled sideways.

| Reported box | Failing tests it appears in | Evidence |
|---|---|---|
| Closed "More" menu (`.sheet`) | 14 Android | inside a closed `<details>`, not rendered |
| Screenshot strip (`.shots`) | 2 per project | scrolls inside a box that fits the screen |
| Wide tables (`.table-scroll`) | 1 Android, 2 desktop, 2 wide desktop | same |
| Filter chips (`.chips`), code block (`pre`) | 1 Android each | same |

- `test/e2e/helpers.mjs`: the check skips content that is not rendered and the four named side-scrolling boxes. Any other
  side-scrolling box still fails, and so does a named one that leaves the screen. It now also tries to scroll the page sideways.
- `test/e2e/layout.spec.mjs`: three new tests: a strip wider than the screen is reported, an unknown side-scrolling box is
  reported, and the open "More" menu fits a 360 px phone.
- Layout tests: 26 pass, 22 fail before; 57 pass, 0 fail after. With the navigation tests: 66 pass, 0 fail. Unit tests: 51 pass,
  0 fail, 1 skip, the same as before. The iPhone and iPad projects did not run (WebKit is not installed).
- Open: on desktop the setups table is 16 px (home page) to 68 px (`/setups/`) wider than its box, so the "Demo result" column is
  partly hidden until the table is scrolled. Not changed here.

## Opening Range edition pages: Market-install wording (2026-12-29, 20:06 PST)

**Opening Range is the SEO pilot, so keep this time in mind when reading its search data.** Only the wording that called the
MetaTrader editions files was changed, on four edition pages. The family page and the two Pine pages did not change.

| Text | Before | After |
|---|---|---|
| Fact table row, 4 pages | "File: .ex5 (or .ex4) indicator from the MQL5 Market" | "Install: Indicator, installed from the MQL5 Market inside MetaTrader 5 (or 4)" |
| MT5 free, introduction | "a compiled .ex5 indicator" | "an indicator installed from the MQL5 Market" |
| MT5 Pro, introduction | "a 45 USD .ex5" | "a 45 USD indicator from the MQL5 Market" |
| MT4 free, introduction | "a separate .ex4 build" | "a separate MT4 build" |
| Mentions of another edition | "MT4 file", "MT5 file", "free file" | "MT4 edition", "MT5 edition", "free edition" |

- `content/families/opening-range.mjs` and the four built pages: `/tools/opening-range-levels/`, `/tools/opening-range-scanner/`,
  `/tools/opening-range-levels-mt4/` and `/tools/opening-range-scanner-mt4/`.
- Titles, meta descriptions, headings, links and the page dates are the same as before. "Updated" and the sitemap date stay at
  24 December, because no changelog entry was added.
- Unit tests: 51 pass, 0 fail, 1 skip, the same as before.

## 20 new Pine pages with their own text (2026-12-29, evening)

Twenty TradingView (Pine Script) products that went live on Gumroad on 28 and 29 December now have a page under `/tools/`:

- Paid: Linear Regression Pro, Session and Pivot Levels Pro, Range Filter Pro, Turtle Channel Pro, UT Bot Pro, Half Trend ADX Pro,
  Smooth MA Scanner, MA Ribbon Scanner, Chart Pattern Scanner, Session VA Profile Pro, Confluence Dashboard Pro.
- Free: UT Bot, Range Filter, Donchian Channel, Linear Regression Channel, Smooth MA Signals, MA Ribbon Signals, Chart Pattern
  Signal Alerts, Session VA Profile, Half Trend Signals.

How it was done:

- `data/pine-own/<slug>.html` holds text written for this site. The importer uses it before any Gumroad text, and `--fetch-live`
  skips those products. Measured with `scripts/content-gates.mjs`: at most 6.3% of the 5-word runs match the store text (limit
  30%), and at least 168 unique words per page (minimum 150).
- `scripts/import-products.py --new-pine` adds only Pine products that have no entry yet. No existing entry in
  `data/products.json` changed, so no unreleased listing text or screenshot was read in.
- `data/catalog.json` was refreshed from allanninal.dev: 253 editions, 118 free, 79 for TradingView. The free Pine pages of these
  families now show what their paid edition adds, and Session Levels points at Session and Pivot Levels Pro.
- The new pages have no version line: `data/pine-versions.json` was not refreshed.
- Unit tests: 51 pass, 0 fail, 1 skip, the same as before. The browser layout tests were not run: the page template did not change.

## Four new Pine pages and Half Trend ADX Pro 1.1 (2026-12-30, evening)

- New pages: Risk Position Tool Pro and Signal Scorecard Pro (49 USD each), Confluence Signal Alerts and Signal Scorecard (free).
- Half Trend ADX Pro: text for version 1.1 (+DI and -DI filters, new scanner views), the new covers and the date 30 December.
- Confluence Dashboard Pro: the text said there was no free Pine edition. It now names Confluence Signal Alerts.
- All six texts are in `data/pine-own/` and were measured with `scripts/content-gates.mjs`: at most 3.5% of the 5-word runs match the
  store text (limit 30%), at least 219 unique words (minimum 150).
- `scripts/import-products.py`: an own text may start with `<!-- updated YYYY-MM-DD -->`; that date becomes the page's "updated" date.
  The two changed products were imported again with `--new-pine` after their old entries were taken out. No other entry changed.
- `data/catalog.json` was refreshed from allanninal.dev: 257 editions, 120 free, 83 for TradingView.

## Two new Pine pages: Time Map and Time Map Pro (2027-01-02)

- New pages: Time Map (free) and Time Map Pro (49 USD). There is no MetaTrader edition yet; the Pro page says one is planned.
- Both texts are in `data/pine-own/`. Measured with `scripts/content-gates.mjs`: at most 1.2% of the 5-word runs match the store text
  (limit 30%), at least 377 unique words (minimum 150).
- Added with `scripts/import-products.py --new-pine`. No other entry in `data/products.json` changed.
- `data/catalog.json` was refreshed from allanninal.dev: 259 editions, 121 free, 85 for TradingView.
- The same commit carries the new footer year on every page. The setups job had built those pages on 1 January but commits only its
  own files, so the 06:15 rebuild on 2 January stopped at "uncommitted changes in generated paths".

## Rollback

Revert the commit and push; nothing outside this repository changed, apart from the IndexNow ping.
