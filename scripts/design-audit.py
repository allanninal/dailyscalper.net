#!/usr/bin/env python3
"""Design audit for www.dailyscalper.net (7 Dec 2026, light redesign). Phone first, then tablet, then desktop.

  python3 scripts/design-audit.py [BASE_URL] [OUT_DIR]      default http://localhost:8899  .logs/audit

For every page type at 360/390/768/820/1024/1440 px it reports:
  overflow   elements wider than the viewport (sideways scrolling on phones)
  tap        links/buttons smaller than 24x24 CSS px (WCAG 2.5.8), excluding links inside running text
  small-text visible text under 12 px
  images     broken images or images without width/height (layout shift)
  console    JavaScript errors
and saves a viewport screenshot per page and width. Exit code 1 when any page has overflow or a console error.
Uses the system Chrome (channel="chrome"), so no browser download is needed.
"""
import json, sys, pathlib
from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8899").rstrip("/")
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else ".logs/audit"); OUT.mkdir(parents=True, exist_ok=True)
PAGES = ["/", "/setups/", "/setups/2026-12-07-weekly-xauusd/", "/tools/", "/rankings/", "/rankings/weekly/",
         "/methodology/", "/partners/", "/privacy/", "/terms/", "/404.html", "/course/"]
PAGES += [p for p in sys.argv[3:]]
WIDTHS = [(360, 780), (390, 844), (768, 1024), (820, 1180), (1024, 768), (1440, 900)]

PROBE = r"""() => {
  const vw = document.documentElement.clientWidth, out = {overflow: [], tap: [], small: [], images: []};
  const name = (el) => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')).slice(0, 70);
  const visible = (el) => { if (el.closest('details:not([open]) > :not(summary)')) return false; const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0; };
  const scrollParent = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return p; } return null; };
  for (const el of document.body.querySelectorAll('*')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !scrollParent(el) && getComputedStyle(el).position !== 'fixed') out.overflow.push(name(el) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
  }
  for (const el of document.querySelectorAll('a[href], button, summary, input, select')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    const inText = el.tagName === 'A' && el.closest('p, li, td, dd, figcaption, .lede, .risk-note') && !el.classList.contains('btn');
    if (!inText && (r.width < 24 || r.height < 24)) out.tap.push(name(el) + ' "' + (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30) + '" ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode; if (!t.textContent.trim()) continue;
    const el = t.parentElement; if (!el || seen.has(el) || !visible(el)) continue; seen.add(el);
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 12) out.small.push(name(el) + ' ' + fs + 'px "' + t.textContent.trim().slice(0, 25) + '"');
  }
  for (const img of document.images) {
    if (img.complete && img.naturalWidth === 0 && img.loading !== 'lazy') out.images.push('broken ' + img.src.slice(-60));
    if (!img.getAttribute('width') || !img.getAttribute('height')) out.images.push('no size ' + img.src.slice(-60));
  }
  out.pageWidth = document.scrollingElement.scrollWidth; out.vw = vw;
  return out;
}"""

report, bad = {}, 0
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    for w, h in WIDTHS:
        ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 900, has_touch=w < 900, device_scale_factor=1)
        ctx.add_init_script("try { localStorage.setItem('cookie_consent', 'denied'); } catch (e) {}")  # hide the banner
        for path in PAGES:
            page = ctx.new_page(); errors = []
            page.on("pageerror", lambda e: errors.append(str(e)[:120]))
            page.on("console", lambda m: errors.append(m.text[:120]) if m.type == "error" and "googletagmanager" not in m.text and "googlesyndication" not in m.text and "doubleclick" not in m.text else None)
            page.goto(BASE + path, wait_until="load"); page.wait_for_timeout(300)
            r = page.evaluate(PROBE); r["console"] = errors
            slug = (path.strip("/").replace("/", "_") or "home")
            page.screenshot(path=str(OUT / f"{w}-{slug}.png"))
            page.close()
            key = f"{w} {path}"
            issues = {k: v[:8] for k, v in r.items() if isinstance(v, list) and v}
            if r["pageWidth"] > r["vw"] + 1: issues["page_scroll"] = [f"page {r['pageWidth']}px wide in a {r['vw']}px viewport"]
            if issues: report[key] = issues
            if issues.get("overflow") or issues.get("page_scroll") or issues.get("console"): bad += 1
        ctx.close()
    b.close()
(OUT / "report.json").write_text(json.dumps(report, indent=1, ensure_ascii=False))
print(json.dumps(report, indent=1, ensure_ascii=False)[:12000])
print(f"\n{len(report)} page/width combinations with notes, {bad} with overflow or console errors. Screenshots: {OUT}")
sys.exit(1 if bad else 0)
