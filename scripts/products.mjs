/**
 * Product pages, /tools/<slug>/ (Allan, 7 Dec 2026: "improve/enhance the contents here on the site, but still using
 * the mql5 link when buying"). Content comes from data/products.json, which scripts/import-products.py builds from the
 * LOCAL listing bundles (never from mql5.com). Every buy/download button goes to the product on the MQL5 Market.
 *
 * A catalogue entry (scripts/catalog.mjs TOOLS, from the allanninal.dev catalogue) without a local bundle has no page: its
 * card links straight to its store (MQL5 Market, or Gumroad for TradingView products).
 */
import { readFile } from 'node:fs/promises';
import { head, masthead, footer, esc, metaDescription, shareImage } from './templates.mjs';
import { TOOLS } from './catalog.mjs';
import { familyOf, familyPages } from './families.mjs';
import { upsellBlock, withoutStoreUpsell } from './upsell.mjs';

export const GROUPS = [
  { key: 'ea', title: 'Expert Advisors', test: (t) => /expert advisor/i.test(t.kind) },
  { key: 'indicator', title: 'Indicators', test: (t) => /indicator/i.test(t.kind) },
  { key: 'utility', title: 'Utilities', test: (t) => /utility/i.test(t.kind) },
];

const platform = (t) => (t.platform === 'TV' ? 'TradingView' : t.platform);
const family = (t) => t.name.replace(/ (MT4|MT5)$/, '').replace(/ for TradingView$/, '');
const osName = (t) => (t.platform === 'TV' ? 'TradingView (Pine Script v6)' : `MetaTrader ${t.platform.slice(2)}`);
/** The name of the platform as a person writes it: "MetaTrader 5", "MetaTrader 4", "TradingView". */
const platLong = (t) => (t.platform === 'TV' ? 'TradingView' : `MetaTrader ${t.platform.slice(2)}`);

/** Cut at a word boundary (never mid-word), with an ellipsis only when something was dropped. */
export const clip = (s, n) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim().replace(/…$/, '');
  if (t.length <= n) return t;
  const dot = Math.max(t.lastIndexOf('. ', n - 1), t.lastIndexOf('? ', n - 1));
  if (dot >= n * 0.6) return t.slice(0, dot + 1); // a whole sentence, no ellipsis
  const cut = t.slice(0, n - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\-–]+$/, '') + '…';
};
/** For JSON-LD: whole sentences up to n characters, no trailing ellipsis. */
export const sentences = (s, n) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim().replace(/…$/, '');
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '));
  if (dot > 60) return cut.slice(0, dot + 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\-–]+$/, '');
};
const isPineStrategy = (t) => t.platform === 'TV' && t.kindKey === 'ea';
export const STRATEGY_NOTE = 'Strategy script: its default settings and presets are recommended starting settings (not validated). No results are promised.';
const kindWord = (t) => (isPineStrategy(t) ? 'strategy' : /expert advisor|strategy/i.test(t.kind) ? 'EA' : /utility|tool/i.test(t.kind) ? 'utility' : 'indicator');
const platShort = (t) => (t.platform === 'TV' ? 'TradingView' : t.platform);
/** Keyword-first title, about 60-65 characters with the brand. */
export const titleFor = (t) => `${clip(`${t.price === 'Free' ? 'Free ' : ''}${family(t)} ${kindWord(t)} for ${platShort(t)}`, 50)} | DailyScalper`;
/** Platform facts generated from the data: platform, file type, where it installs (every edition gets its own). */
const factsLine = (t) =>
  t.platform === 'TV'
    ? 'Platform: TradingView · File: Pine Script v6 source (.pine) · Install: paste it into the Pine Editor and add it to the chart; it also works on the free Basic plan.'
    : `Platform: ${platLong(t)} · File: ${t.platform === 'MT4' ? '.ex4' : '.ex5'} compiled ${/expert advisor/i.test(t.kind) ? 'Expert Advisor' : /utility/i.test(t.kind) ? 'utility' : 'indicator'} · Install: from the MQL5 Market inside MetaTrader ${t.platform.slice(2)}; it then appears in the Navigator's Market folder.`;

/** Free Expert Advisor editions taken off the site 2026-12-22 (only the paid EAs are live on MQL5): their old URLs. */
export const RETIRED = {
  'gold-breakout-sentinel': 'gold-breakout-sentinel-pro',
  'gold-breakout-sentinel-mt4': 'gold-breakout-sentinel-pro-mt4',
  'gold-trend-sentinel': 'gold-trend-sentinel-pro',
  'gold-trend-sentinel-mt4': 'gold-trend-sentinel-pro-mt4',
  'prior-day-breakout': 'prior-day-breakout-pro',
  'prior-day-breakout-mt4': 'prior-day-breakout-pro-mt4',
  'signal-trader': 'signal-trader-pro',
  'signal-trader-mt4': 'signal-trader-pro-mt4',
  'indicator-arrow-trader': 'indicator-arrow-trader-pro',
  'indicator-arrow-trader-mt4': 'indicator-arrow-trader-pro-mt4',
};

/** A tiny noindex page for each retired URL, linking to the paid edition (the host serves static files: no 301 is possible). */
export function retiredPages({ SITE, ORG, graph, breadcrumbs }) {
  return Object.entries(RETIRED).map(([old, paid]) => {
    const target = `/tools/${paid}/`;
    const html = `${head({
      title: 'This edition is no longer listed | DailyScalper',
      description: 'The free edition of this Expert Advisor is no longer sold. The paid edition is live on the MQL5 Market.',
      canonical: `${SITE}${target}`,
      noindex: true,
      jsonLd: [],
    })}
${masthead('tools')}
<section class="hero" style="padding-block:clamp(2rem,6vw,4rem) 1.5rem">
  <div class="wrap">
    <h1>This edition is no longer listed</h1>
    <p class="lede">Only the paid edition of this Expert Advisor is live on the MQL5 Market now.</p>
    <div class="btn-row"><a class="btn btn--primary" href="${target}">Go to the paid edition</a><a class="btn btn--ghost" href="/tools/">All tools</a></div>
  </div>
</section>
${footer('')}`;
    return { path: `tools/${old}/index.html`, html, url: `/tools/${old}/` };
  });
}
const absLogo = (SITE, t) => (t.logoSrc.startsWith('http') ? t.logoSrc : `${SITE}${t.logoSrc}`);
const priceLabel = (t) => (t.amount ? `${t.amount} USD` : 'Free');
const storeName = (t) => (t.store === 'Gumroad' ? 'Gumroad' : 'MQL5');
/** Family key and the allanninal.dev catalogue anchor for a product (cross-links both ways). */
const catalogueLink = (t) =>
  t.platform === 'TV'
    ? { href: `https://www.allanninal.dev/tradingview/#${String(t.id).replace(/^tv-/, '').replace(/-pine$/, '')}`, label: 'All TradingView scripts on allanninal.dev' }
    : { href: `https://www.allanninal.dev/mql5/#${t.family}`, label: 'All MQL5 products on allanninal.dev' };
const buyLabel = (t) => (t.price === 'Free' ? `Download free on ${storeName(t)}` : `Buy on ${storeName(t)}`);

/** data-* attributes the /tools/ filters read (js/tools-filter.js). */
const attrs = (t) =>
  ` data-platform="${t.platform === 'TV' ? 'tradingview' : t.platform.toLowerCase()}" data-kind="${t.kindKey}" data-price="${t.amount}"` +
  ` data-types="${esc(t.types.map((x) => x.toLowerCase()).join('|'))}" data-seq="${t.seq}" data-name="${esc(t.name.toLowerCase())}"`;

export async function loadProducts() {
  try {
    return JSON.parse(await readFile('data/products.json', 'utf8')).products;
  } catch {
    return {};
  }
}

export const pageUrl = (products, t) => (products[String(t.id)] ? `/tools/${products[String(t.id)].slug}/` : null);

/** One card on /tools/. The name links to the page on this site when there is one. */
export function productCard(products, t) {
  const url = pageUrl(products, t);
  const name = url ? `<a href="${url}">${esc(t.name)}</a>` : esc(t.name);
  return `
      <article class="product"${attrs(t)}>
        <div style="display:flex;gap:0.9rem;align-items:center">
          <img src="${esc(t.logoSrc)}" alt="" width="56" height="56" loading="lazy" style="border-radius:12px;flex:0 0 auto">
          <div>
            <h3 style="margin:0;font-size:1.05rem">${name}</h3>
            <div class="product__meta" style="margin-top:0.3rem"><span class="tag">${platform(t)}</span><span class="tag${t.price === 'Free' ? ' tag--buy' : ''}">${esc(priceLabel(t))}</span>${t.types
              .map((x) => `<span class="tag tag--type">${esc(x)}</span>`)
              .join('')}</div>
          </div>
        </div>
        <p style="margin:0">${esc(t.text)}</p>
        <div class="btn-row" style="margin-top:auto">${
          url ? `<a class="btn btn--primary" href="${url}">Details</a>` : ''
        }<a class="btn btn--ghost" href="${esc(t.url)}" target="_blank" rel="noopener">${buyLabel(t)}</a></div>
      </article>`;
}

/** The pages, as [{ path, html, url }]. `ctx` carries SITE, ORG, graph, breadcrumbs and generatedAt from build-site. */
export function productPages(products, ctx) {
  const { SITE, ORG, PERSON, graph, breadcrumbs, generatedAt } = ctx;
  const out = [];
  for (const t of TOOLS) {
    const p = products[String(t.id)];
    if (!p || familyOf(t.id)) continue; // hand-written families are built below
    const url = `/tools/${p.slug}/`;
    const twins = TOOLS.filter((o) => o.id !== t.id && family(o) === family(t) && o.platform !== t.platform);
    // Free <-> Pro of the same family and platform
    const editions = TOOLS.filter((o) => o.id !== t.id && o.family === t.family && o.platform === t.platform && (o.price === 'Free') !== (t.price === 'Free'));
    const ds = (iso) => String(iso || '').slice(0, 10);
    const updated = ds(p.updated || p.listed) || ds(generatedAt);
    const alts = (s) => {
      const label = (s.alt || '').trim();
      const theme = /dark/i.test(label) ? 'dark' : /light/i.test(label) ? 'light' : '';
      const what = label.replace(/\b(dark|light)\b/gi, '').replace(/\s+/g, ' ').trim();
      return `${t.name}${theme ? ` on a ${theme} chart` : ''}${what ? `: ${what}` : ''}`.slice(0, 160);
    };
    const siblings = TOOLS.filter(
      (o) => o.id !== t.id && !twins.includes(o) && o.logo.replace(/-mt[45]/, '') === t.logo.replace(/-mt[45]/, '')
    );
    const others = [...editions, ...twins, ...siblings].filter((o, i, a) => a.indexOf(o) === i).slice(0, 4);
    const buy = `<a class="btn btn--primary" href="${esc(t.url)}" target="_blank" rel="noopener">${buyLabel(t)}</a>`;
    const shots = p.shots.length
      ? `
<section class="block rule-top" aria-label="Screenshots">
  <div class="wrap">
    <h2>Screenshots</h2>
    <div class="shots" tabindex="0">${p.shots
      .map(
        (s, i) => `
      <figure><a href="${esc(s.src)}"><img src="${esc(s.src)}" alt="${esc(alts(s))}" width="${s.w}" height="${s.h}" loading="${i ? 'lazy' : 'eager'}"></a>${
          s.alt ? `<figcaption>${esc(s.alt)}</figcaption>` : ''
        }</figure>`
      )
      .join('')}
    </div>
  </div>
</section>`
      : '';
    const more = upsellBlock(products, t);
    const html = `${head({
      title: titleFor(t),
      description: metaDescription(p.lead),
      canonical: `${SITE}${url}`,
      image: { src: p.og || shareImage(p.slug), width: 1200, height: 630, alt: `${t.name}: ${t.kind} for ${platLong(t)}` },
      jsonLd: [
        graph(
          ORG,
          PERSON,
          breadcrumbs([
            ['Home', '/'],
            ['Tools', '/tools/'],
            [t.name, url],
          ]),
          {
            '@type': 'SoftwareApplication',
            '@id': `${SITE}${url}#app`,
            name: t.name,
            description: sentences(p.lead, 300),
            applicationCategory: 'FinanceApplication',
            applicationSubCategory: isPineStrategy(t) ? 'Strategy' : /expert advisor|strategy/i.test(t.kind) ? 'Expert Advisor' : /utility|tool/i.test(t.kind) ? 'Utility' : 'Indicator',
            operatingSystem: osName(t),
            ...(p.version ? { softwareVersion: p.version } : {}),
            ...(p.listed ? { datePublished: ds(p.listed) } : {}),
            dateModified: updated,
            author: { '@id': `${SITE}/#allan` },
            publisher: { '@id': `${SITE}/#org` },
            downloadUrl: t.url,
            offers: {
              '@type': 'Offer',
              price: String(t.amount || 0),
              priceCurrency: 'USD',
              availability: 'https://schema.org/InStock',
              url: t.url,
            },
            image: absLogo(SITE, t),
            ...(p.shots[0] ? { screenshot: `${SITE}${p.shots[0].src}` } : {}),
            url: `${SITE}${url}`,
          }
        ),
      ],
    })}
${masthead('tools')}

<section class="hero" style="padding-block:clamp(2rem,6vw,4rem) 1.5rem">
  <div class="wrap">
    <p class="eyebrow"><a href="/tools/">Tools</a> · ${esc(t.kind)} · <a href="${esc(catalogueLink(t).href)}">${esc(catalogueLink(t).label)}</a></p>
    <div style="display:flex;gap:1rem;align-items:center;margin-top:0.5rem">
      <img src="${esc(t.logoSrc)}" alt="${esc(t.name)} logo" width="80" height="80" style="border-radius:16px;flex:0 0 auto">
      <h1 style="margin:0">${esc(t.name)}</h1>
    </div>
    <div class="product__meta" style="margin-top:1rem"><span class="tag">${platLong(t)}</span><span class="tag${
      t.price === 'Free' ? ' tag--buy' : ''
    }">${esc(priceLabel(t))}</span>${p.version ? `<span class="tag">Version ${esc(p.version)}</span>` : ''}<span class="tag">Updated ${esc(updated)}</span></div>
    <p class="lede" style="margin-top:1rem">${esc(t.text)}</p>
    <p class="dim" style="margin-top:0.5rem;font-size:0.95rem">${esc(factsLine(t))}</p>${
      isPineStrategy(t) ? `\n    <p class="risk-note">${esc(STRATEGY_NOTE)}</p>` : ''
    }
    <div class="btn-row">${buy}${editions
      .map((o) => {
        const u = pageUrl(products, o);
        return u ? `<a class="btn btn--ghost" href="${u}">${o.price === 'Free' ? 'Free' : 'Pro'} edition</a>` : '';
      })
      .join('')}${
      twins.length
        ? twins
            .map((o) => {
              const u = pageUrl(products, o);
              return u ? `<a class="btn btn--ghost" href="${u}">${platform(o)} edition</a>` : '';
            })
            .join('')
        : ''
    }</div>
    <p class="dim" style="margin-top:0.75rem;font-size:0.95rem">${
      t.store === 'Gumroad'
        ? 'Sold and delivered by Gumroad: you download the Pine Script source and add it in TradingView.'
        : `Sold and delivered by the MQL5 Market, MetaTrader's own store${
            t.price === 'Free' ? '' : '; paid products there can be tried free in the Strategy Tester first'
          }.`
    }</p>
  </div>
</section>${more}
${shots}
<section class="block rule-top">
  <div class="wrap prose product-body">
    ${more ? withoutStoreUpsell(p.html) : p.html}
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <div class="panel">
      <h2 style="margin-top:0">Get ${esc(t.name)}</h2>
      <p>${t.store === 'Gumroad' ? 'Delivery and updates are handled by Gumroad; the source works on every TradingView plan.' : 'Installation, updates and licences are handled by the MQL5 Market inside MetaTrader.'}</p>
      <div class="btn-row">${buy}<a class="btn btn--ghost" href="/tools/">All tools</a></div>
    </div>${
      others.length
        ? `
    <h2 style="margin-top:2.5rem">Related</h2>
    <div class="product-grid" style="margin-top:1rem">${others.map((o) => productCard(products, o)).join('')}
    </div>`
        : ''
    }
    <p class="risk-note" style="margin-top:2rem">
      This is the author's own product: buying a paid one pays the author through ${storeName(t)}. Indicators and Expert
      Advisors describe or act on past prices; no result shown is a promise of future results. Trading CFDs and
      forex carries a high risk of losing money.
    </p>
  </div>
</section>

${footer(generatedAt)}`;
    out.push({ path: `tools/${p.slug}/index.html`, html, url });
  }
  // Pages not rewritten yet print the store text as their body by design: warn in one line, do not fail.
  const copied = TOOLS.filter((t) => products[String(t.id)] && !familyOf(t.id)).length;
  if (copied) console.warn(`  content gate (warning only): ${copied} product pages outside the hand-written families still carry the store text`);
  const hand = familyPages(products, TOOLS, ctx);
  for (const r of hand.gate) console.log(`  content gate: ${r.path} ${r.words} words, ${(r.overlap * 100).toFixed(1)}% store overlap, ${r.unique} unique`);
  return [...out, ...hand.pages];
}
