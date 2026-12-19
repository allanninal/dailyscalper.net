/**
 * Product pages, /tools/<slug>/ (Allan, 7 Dec 2026: "improve/enhance the contents here on the site, but still using
 * the mql5 link when buying"). Content comes from data/products.json, which scripts/import-products.py builds from the
 * LOCAL listing bundles (never from mql5.com). Every buy/download button goes to the product on the MQL5 Market.
 *
 * A catalogue entry (scripts/catalog.mjs TOOLS, from the allanninal.dev catalogue) without a local bundle has no page: its
 * card links straight to its store (MQL5 Market, or Gumroad for TradingView products).
 */
import { readFile } from 'node:fs/promises';
import { head, masthead, footer, esc } from './templates.mjs';
import { TOOLS } from './catalog.mjs';

export const GROUPS = [
  { key: 'ea', title: 'Expert Advisors', test: (t) => /expert advisor/i.test(t.kind) },
  { key: 'indicator', title: 'Indicators', test: (t) => /indicator/i.test(t.kind) },
  { key: 'utility', title: 'Utilities', test: (t) => /utility/i.test(t.kind) },
];

const platform = (t) => (t.platform === 'TV' ? 'TradingView' : t.platform);
const family = (t) => t.name.replace(/ (MT4|MT5)$/, '');
const absLogo = (SITE, t) => (t.logoSrc.startsWith('http') ? t.logoSrc : `${SITE}${t.logoSrc}`);
const priceLabel = (t) => (t.amount ? `${t.amount} USD` : 'Free');
const storeName = (t) => (t.store === 'Gumroad' ? 'Gumroad' : 'MQL5');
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
  const { SITE, ORG, graph, breadcrumbs, generatedAt } = ctx;
  const out = [];
  for (const t of TOOLS) {
    const p = products[String(t.id)];
    if (!p) continue;
    const url = `/tools/${p.slug}/`;
    const twins = TOOLS.filter((o) => o.id !== t.id && family(o) === family(t));
    const siblings = TOOLS.filter(
      (o) => o.id !== t.id && !twins.includes(o) && o.logo.replace(/-mt[45]/, '') === t.logo.replace(/-mt[45]/, '')
    );
    const others = [...twins, ...siblings].slice(0, 4);
    const buy = `<a class="btn btn--primary" href="${esc(t.url)}" target="_blank" rel="noopener">${buyLabel(t)}</a>`;
    const shots = p.shots.length
      ? `
<section class="block rule-top" aria-label="Screenshots">
  <div class="wrap">
    <h2>Screenshots</h2>
    <div class="shots" tabindex="0">${p.shots
      .map(
        (s, i) => `
      <figure><a href="${esc(s.src)}"><img src="${esc(s.src)}" alt="${esc(s.alt || t.name)}" width="${s.w}" height="${s.h}" loading="${i ? 'lazy' : 'eager'}"></a>${
          s.alt ? `<figcaption>${esc(s.alt)}</figcaption>` : ''
        }</figure>`
      )
      .join('')}
    </div>
  </div>
</section>`
      : '';
    const html = `${head({
      title: `${t.name}: ${t.kind}${t.price === 'Free' ? ', free' : ''} for MetaTrader ${platform(t).slice(2)} | DailyScalper`,
      description: p.lead.slice(0, 158),
      canonical: `${SITE}${url}`,
      jsonLd: [
        graph(
          ORG,
          breadcrumbs([
            ['Home', '/'],
            ['Tools', '/tools/'],
            [t.name, url],
          ]),
          {
            '@type': 'SoftwareApplication',
            '@id': `${SITE}${url}#app`,
            name: t.name,
            description: p.lead,
            applicationCategory: 'FinanceApplication',
            operatingSystem: `MetaTrader ${platform(t).slice(2)}`,
            ...(p.version ? { softwareVersion: p.version } : {}),
            image: absLogo(SITE, t),
            ...(p.shots[0] ? { screenshot: `${SITE}${p.shots[0].src}` } : {}),
            url: `${SITE}${url}`,
            sameAs: t.url,
          }
        ),
      ],
    })}
${masthead('tools')}

<section class="hero" style="padding-block:clamp(2rem,6vw,4rem) 1.5rem">
  <div class="wrap">
    <p class="eyebrow"><a href="/tools/">Tools</a> · ${esc(t.kind)}</p>
    <div style="display:flex;gap:1rem;align-items:center;margin-top:0.5rem">
      <img src="${esc(t.logoSrc)}" alt="${esc(t.name)} logo" width="80" height="80" style="border-radius:16px;flex:0 0 auto">
      <h1 style="margin:0">${esc(t.name)}</h1>
    </div>
    <div class="product__meta" style="margin-top:1rem"><span class="tag">MetaTrader ${platform(t).slice(2)}</span><span class="tag${
      t.price === 'Free' ? ' tag--buy' : ''
    }">${esc(priceLabel(t))}</span>${p.version ? `<span class="tag">Version ${esc(p.version)}</span>` : ''}</div>
    <p class="lede" style="margin-top:1rem">${esc(t.text)}</p>
    <div class="btn-row">${buy}${
      twins.length
        ? twins
            .map((o) => {
              const u = pageUrl(products, o);
              return u ? `<a class="btn btn--ghost" href="${u}">${platform(o)} edition</a>` : '';
            })
            .join('')
        : ''
    }</div>
    <p class="dim" style="margin-top:0.75rem;font-size:0.95rem">Sold and delivered by the MQL5 Market, MetaTrader's own store${
      t.price === 'Free' ? '' : '; paid products there can be tried free in the Strategy Tester first'
    }.</p>
  </div>
</section>
${shots}
<section class="block rule-top">
  <div class="wrap prose product-body">
    ${p.html}
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <div class="panel">
      <h2 style="margin-top:0">Get ${esc(t.name)}</h2>
      <p>Installation, updates and licences are handled by the MQL5 Market inside MetaTrader.</p>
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
      This is the author's own product: buying a paid one pays the author through MQL5. Indicators and Expert
      Advisors describe or act on past prices; no result shown is a promise of future results. Trading CFDs and
      forex carries a high risk of losing money.
    </p>
  </div>
</section>

${footer(generatedAt)}`;
    out.push({ path: `tools/${p.slug}/index.html`, html, url });
  }
  return out;
}
