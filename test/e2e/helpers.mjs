import { test as base } from '@playwright/test';

export const PAGES = [
  '/', '/setups/', '/course/', '/guides/',
  '/guides/forex-vps-for-your-ea/', '/tools/', '/tools/ut-bot-signal-alerts/', '/tools/breakout-atlas/', '/tools/opening-range-levels/', '/rankings/', '/partners/', '/privacy/', '/terms/', '/404.html',
];

/** Only the local site loads: ads, analytics and fonts are blocked so runs are repeatable. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/^https?:\/\/(?!127\.0\.0\.1:4173)/, (r) => r.abort());
    await use(page);
  },
});
export { expect } from '@playwright/test';

/**
 * The only boxes meant to scroll sideways inside themselves (screenshot strip, filter chips, wide tables, code).
 * Any other side-scrolling box is still reported, and so is one of these when the box itself leaves the screen.
 */
export const SIDE_SCROLLERS = '.shots, .chips, .table-scroll, .product-body pre';

/**
 * Everything that overflows: the page itself, side-scrolling boxes, clipped boxes, off-screen elements.
 * Not reported: content inside a SIDE_SCROLLERS box, and content that is not rendered (the closed "More" menu).
 */
export function overflowReport(page) {
  return page.evaluate((sideScrollers) => {
    const vw = document.documentElement.clientWidth;
    const name = (el) => `${el.tagName.toLowerCase()}.${String(el.className || '').split(' ')[0]}`;
    const scrollsX = (el) => ['auto', 'scroll', 'hidden'].includes(getComputedStyle(el).overflowX);
    const rendered = (el) => el.checkVisibility({ visibilityProperty: true });
    const out = [];
    if (document.documentElement.scrollWidth > vw) out.push(`page ${document.documentElement.scrollWidth}px wide in ${vw}px`);
    window.scrollTo({ left: 100000, behavior: 'instant' });
    if (window.scrollX > 0) out.push(`page scrolls sideways by ${window.scrollX}px`);
    window.scrollTo({ left: 0, behavior: 'instant' });
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('ins, iframe, script, style')) continue;
      const cs = getComputedStyle(el);
      if (!rendered(el)) continue;
      if (el.scrollWidth > el.clientWidth + 1 && ['auto', 'scroll'].includes(cs.overflowX) && !el.matches(sideScrollers)) out.push(`side-scroll ${name(el)}`);
      if (el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll', 'hidden'].includes(cs.overflowY)) out.push(`clipped ${name(el)}`);
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > vw + 1 && cs.position !== 'fixed') {
        let p = el.parentElement;
        while (p && !scrollsX(p)) p = p.parentElement;
        if (!p) out.push(`off-screen ${name(el)}`);
      }
    }
    // Text itself must land on screen, whatever its boxes report.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const host = n.parentElement;
      if (!n.textContent.trim() || !host || !rendered(host) || host.closest(`ins, iframe, script, style, ${sideScrollers}`)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const b of range.getClientRects()) {
        if (b.width && (b.right > vw + 1 || b.left < -1)) out.push(`text off-screen "${n.textContent.trim().slice(0, 24)}"`);
      }
    }
    return [...new Set(out)];
  }, SIDE_SCROLLERS);
}
