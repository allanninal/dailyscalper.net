/**
 * Renders the static site: the trade setups (home), the free course, guides and the author's tools.
 *   node scripts/build-site.mjs
 *
 * 29 Dec 2026: the copy-trading rankings, methodology and partner pages were retired. Their URLs serve a short noindex
 * page. fetch-rankings.mjs is kept (npm run rankings) but nothing here reads or publishes its output.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { head, masthead, footer, esc, stackTables } from './templates.mjs';
import { journalPage } from './build-journal.mjs';
import { loadProducts, productCard, productPages, retiredPages, GROUPS } from './products.mjs';
import { guidePages, GUIDES, RETIRED_GUIDES } from './guides.mjs';
import { coursePages } from './course.mjs';
import { LINKS, BOARDS } from './config.mjs';
import { TOOLS, TYPE_COUNTS, CATALOG_SOURCE, MT_COUNT, TV_COUNT, FREE_COUNT } from './catalog.mjs';

const SITE = 'https://www.dailyscalper.net';
// Since 7 Dec 2026 the home page is the trade setups (scripts/setups.mjs).
const setups = await (await import('./setups.mjs')).setupsSite();
const readJson = async (path, fallback) => {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return fallback;
    throw e;
  }
};
// Written by fetch-journal.mjs; the journal is retired, so normally absent.
const journal = await readJson('data/journal.json', null);
const journalNotes = await readJson('data/journal-notes.json', {});

/* ----------------------------------------------------------------- schema.org */

/** The author, one stable entity on every page (SEO/AI-search audit, 2026-12-22). The profile URLs are the ones allanninal.dev links. */
const PERSON_ID = `${SITE}/#allan`;
const AUTHOR_PROFILES = [
  'https://www.allanninal.dev/',
  'https://www.linkedin.com/in/allanninal/',
  'https://github.com/allanninal',
  'https://www.mql5.com/en/users/allanninal/seller',
  'https://thecalmdeskco.gumroad.com/',
];
const PERSON = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Allan Niñal',
  url: 'https://www.allanninal.dev/',
  sameAs: AUTHOR_PROFILES,
};

const ORG = {
  '@type': 'Organization',
  '@id': `${SITE}/#org`,
  name: 'DailyScalper',
  url: `${SITE}/`,
  logo: `${SITE}/og-image.png`,
  description:
    'Free trading education (a 28-lesson video course and step-by-step guides), daily educational trade setups with every result tracked, and MT4, MT5 and Pine Script indicators and tools.',
  founder: { '@id': PERSON_ID },
  sameAs: AUTHOR_PROFILES,
};

const WEBSITE = {
  '@type': 'WebSite',
  '@id': `${SITE}/#site`,
  url: `${SITE}/`,
  name: 'DailyScalper',
  publisher: { '@id': `${SITE}/#org` },
};

const graph = (...nodes) => ({ '@context': 'https://schema.org', '@graph': nodes });

const breadcrumbs = (trail) => ({
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, url], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: `${SITE}${url}`,
  })),
});

/* ------------------------------------------------------------ retired pages */

/** A page for a URL whose section was retired: noindex, not in the sitemap, one way on. */
const retiredSection = (path) => `${head({
  title: 'This section was retired | DailyScalper',
  description: 'This section of DailyScalper was retired. The free course covers the basics.',
  canonical: `${SITE}${path}`,
  noindex: true,
})}
${masthead()}
<section class="hero">
  <div class="wrap">
    <h1>This section was retired</h1>
    <p class="lede"><a href="/course/">Learn the basics in the free course →</a></p>
  </div>
</section>
${footer()}`;

/* ------------------------------------------------------------ tools page */

const products = await loadProducts();
console.log(`  catalogue: ${TOOLS.length} products from ${CATALOG_SOURCE}`);
const nPlat = (p) => TOOLS.filter((t) => t.platform === p).length;
const check = (name, value, label, count) =>
  `<label class="cat-opt"><input type="checkbox" name="${name}" value="${value}"> ${label}${count === undefined ? '' : ` <span class="dim">(${count})</span>`}</label>`;
const catalogFilters = `
    <form class="cat-filters" id="cat-form" role="search" aria-label="Filter the products" hidden>
      <div class="cat-search">
        <label for="cat-q">Search</label>
        <input id="cat-q" name="q" type="search" placeholder="Name, family or category" autocomplete="off">
      </div>
      <button type="button" class="btn btn--ghost cat-toggle" aria-expanded="false" aria-controls="cat-panel">Filters</button>
      <div class="cat-panel" id="cat-panel">
        <fieldset><legend>Platform</legend>${check('platform', 'mt5', 'MetaTrader 5', nPlat('MT5'))}${check('platform', 'mt4', 'MetaTrader 4', nPlat('MT4'))}${check('platform', 'tradingview', 'TradingView', nPlat('TV'))}</fieldset>
        <fieldset><legend>Product type</legend>${GROUPS.map((g) => check('kind', g.key, g.title, TOOLS.filter(g.test).length)).join('')}</fieldset>
        <fieldset><legend>Price</legend>
          <label class="cat-opt"><input type="radio" name="price" value="" checked> Any</label>
          <label class="cat-opt"><input type="radio" name="price" value="free"> Free <span class="dim">(${FREE_COUNT})</span></label>
          <label class="cat-opt"><input type="radio" name="price" value="paid"> Paid <span class="dim">(${TOOLS.length - FREE_COUNT})</span></label>
          ${check('band', 'lt40', 'Under 40 USD')}${check('band', '40-59', '40–59 USD')}${check('band', '60plus', '60 USD and up')}
        </fieldset>
        <fieldset><legend>Indicator category</legend>${TYPE_COUNTS.map(([ty, n]) => check('type', ty.toLowerCase(), esc(ty), n)).join('')}</fieldset>
      </div>
      <div class="cat-bar">
        <label for="cat-sort">Sort</label>
        <select id="cat-sort" name="sort">
          <option value="">Featured</option><option value="new">Newest</option><option value="price-asc">Price, low to high</option>
          <option value="price-desc">Price, high to low</option><option value="az">Name, A–Z</option>
        </select>
        <p id="cat-count" aria-live="polite" role="status">${TOOLS.length} products</p>
        <button type="button" class="btn btn--ghost" id="cat-reset">Reset</button>
      </div>
    </form>
    <p id="cat-empty" class="panel" hidden>No product matches these filters. <a href="/tools/#catalog">Reset the filters</a>.</p>`;



const toolsPage = `${head({
  title: 'MetaTrader and TradingView tools from the author | DailyScalper',
  description:
    `${TOOLS.length} tools by the author: MetaTrader indicators and Expert Advisors on the MQL5 Market and TradingView scripts on Gumroad, ${FREE_COUNT} free.`,
  canonical: `${SITE}/tools/`,
  image: { src: '/assets/og/tools.jpg', width: 1200, height: 630, alt: 'MetaTrader and TradingView tools' },
  jsonLd: [
    graph(
      ORG,
      breadcrumbs([
        ['Home', '/'],
        ['Tools', '/tools/'],
      ]),
      {
        '@type': 'ItemList',
        '@id': `${SITE}/tools/#list`,
        name: 'MetaTrader tools by the author of DailyScalper',
        numberOfItems: TOOLS.length,
        itemListElement: TOOLS.map((t, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'SoftwareApplication',
            name: t.name,
            applicationCategory: 'FinanceApplication',
            operatingSystem: { MT5: 'MetaTrader 5', MT4: 'MetaTrader 4', TV: 'TradingView (Pine Script v6)' }[t.platform],
            offers: { '@type': 'Offer', price: String(t.amount), priceCurrency: 'USD', url: t.url },
            url: products[String(t.id)] ? `${SITE}/tools/${products[String(t.id)].slug}/` : t.url,
          },
        })),
      }
    ),
  ],
})}
${masthead('tools')}

<section class="hero" style="padding-block:clamp(3rem,7vw,5rem) 2rem">
  <div class="wrap hero__inner">
    <p class="eyebrow">From the author</p>
    <h1>Tools for the traders who run their own</h1>
    <p class="lede">
      One rule applies to all of them: show the risk, show
      the bad years, and never hide a loss behind averaging down. Every Expert Advisor puts a stop loss
      on every trade; every indicator signals on closed bars only and is checked bar by bar against an
      independent calculation. The MetaTrader editions are on the MQL5 Market, MetaTrader's own store; the
      TradingView scripts are on Gumroad.
    </p>
    <div class="btn-row">
      <a class="btn btn--primary" href="${esc(LINKS.authorTools())}" target="_blank" rel="noopener">Details and backtests</a>
      <a class="btn btn--ghost" href="#vps">Keep MetaTrader running 24/7</a>
    </div>
  </div>
</section>

<section class="block rule-top" id="catalog">
  <div class="wrap">
    <p class="eyebrow">MetaTrader 5, MetaTrader 4 and TradingView</p>
    <h2>${TOOLS.length} editions, ${FREE_COUNT} of them free</h2>
    <p class="dim">${nPlat('MT5')} MetaTrader 5 and ${nPlat('MT4')} MetaTrader 4 editions on the MQL5 Market, ${TV_COUNT} TradingView scripts on Gumroad. Expert Advisors are paid; the free ones are indicators and utilities.</p>${catalogFilters}
    <nav class="chips" aria-label="Tool types" style="margin-top:1rem">${GROUPS.map(
      (g) => `<a href="#${g.key}">${g.title} (${TOOLS.filter(g.test).length})</a>`
    ).join('')}</nav>${GROUPS.map(
      (g) => `
    <div class="cat-group" data-group="${g.key}">
    <h3 id="${g.key}" style="margin-top:2.5rem;font-size:1.35rem">${g.title}</h3>
    <div class="product-grid" style="margin-top:1rem">${TOOLS.filter(g.test)
      .map((t) => productCard(products, t))
      .join('')}
    </div>
    </div>`
    ).join('')}
    <p class="risk-note" style="margin-top:2rem">
      These are the author's own products: buying a paid one pays the author through MQL5 or Gumroad. Backtests
      describe the past on broker history, weak years included, and do not predict the future.
    </p>
  </div>
</section>

<script src="/js/tools-filter.js" defer></script>

<section class="block rule-top" id="vps">
  <div class="wrap">
    <div class="grid-2" style="align-items:center">
      <div>
        <p class="eyebrow">Keep MetaTrader running</p>
        <h2>A forex VPS</h2>
        <p class="lede" style="margin-top:1rem">
          An Expert Advisor, the trailing stops it manages and every alert work only while the terminal is
          running. A forex VPS is a small Windows server close to the broker that keeps it on when your own
          computer is off.
        </p>
        <p class="lede">
          <a href="${esc(LINKS.fxvm())}" rel="sponsored nofollow" target="_blank">FXVM</a> is a VPS made for
          MetaTrader.
        </p>
        <div class="btn-row">
          <a class="btn btn--primary" href="${esc(LINKS.fxvm())}" rel="sponsored nofollow" target="_blank">FXVM forex VPS</a>
        </div>
      </div>
      <div>
        <a href="${esc(LINKS.fxvm())}" rel="sponsored nofollow" target="_blank"><img src="/assets/tools/fxvm-ea-vps.jpg" alt="FXVM forex VPS: your EAs always working" width="1200" height="675" loading="lazy" style="width:100%;height:auto;border-radius:12px"></a>
      </div>
    </div>
    <p class="risk-note" style="margin-top:2rem">
      The FXVM link is an affiliate link: if you sign up through it we may earn a commission,
      at no extra cost to you. Check the plan, location and price against your broker before you buy.
    </p>
  </div>
</section>

${footer()}`;

/* ------------------------------------------------------------------- 404 */

const notFoundPage = `${head({
  title: 'Page not found | DailyScalper',
  description: 'That page does not exist. Try the free trading course or the latest trade setups.',
  canonical: `${SITE}/404.html`,
})}
${masthead()}
<section class="hero">
  <div class="wrap hero__inner">
    <p class="eyebrow">Error 404</p>
    <h1>This page isn't in the ledger.</h1>
    <p class="lede">The link may be stale.</p>
    <div class="btn-row">
      <a class="btn btn--primary" href="/course/">The free course</a>
      <a class="btn btn--ghost" href="/">Home</a>
    </div>
  </div>
</section>
${footer()}`;

/* ------------------------------------------------------------------ write */

async function emit(path, html) {
  const dir = path.split('/').slice(0, -1).join('/');
  if (dir) await mkdir(dir, { recursive: true });
  const out = path.endsWith('.html') ? stackTables(html) : html;
  await writeFile(path, out);
  console.log(`  wrote ${path} (${(out.length / 1024).toFixed(1)} KB)`);
}

for (const p of setups.pages) await emit(p.path, p.html); // index.html, /setups/, /setups/<slug>/
for (const path of ['rankings/', ...BOARDS.map((b) => b.slug.slice(1)), 'methodology/', 'partners/', ...RETIRED_GUIDES.map((g) => `guides/${g}/`)]) {
  await emit(`${path}index.html`, retiredSection(`/${path}`));
}
await emit('tools/index.html', toolsPage);
const toolPages = productPages(products, { SITE, ORG, PERSON, graph, breadcrumbs, generatedAt: '' });
for (const p of toolPages) await emit(p.path, p.html);
for (const p of retiredPages({ SITE, ORG, graph, breadcrumbs })) await emit(p.path, p.html);  // noindex stubs for the removed free EAs, not in the sitemap
const guides = guidePages({ SITE, ORG, graph, breadcrumbs, generatedAt: '' });
for (const p of guides) await emit(p.path, p.html);
const course = coursePages({ SITE, ORG, graph, breadcrumbs, generatedAt: '' });
for (const p of course.pages) await emit(p.path, p.html);
await emit('404.html', notFoundPage);
if (journal) await emit('journal/index.html', journalPage(journal, journalNotes));


/* --------------------------------------------------- sitemap + llms.txt */

// The blog was removed on 7 Dec 2026 (Allan: "let us remove the /blog"); blog/ holds redirect stubs only.

const generated = [
  ...setups.sitemap,
  ...(journal ? [{ url: '/journal/', freq: 'hourly', priority: '0.8', lastmod: journal.syncedAt }] : []),
  { url: '/tools/', freq: 'monthly', priority: '0.6' },
  ...toolPages.map((p) => ({ url: p.url, freq: 'monthly', priority: '0.5', lastmod: p.lastmod })),
  ...guides.map((p) => ({ url: p.url, freq: 'monthly', priority: p.url === '/guides/' ? '0.7' : '0.6' })),
  { url: '/course/', freq: 'daily', priority: '0.9' },
  ...course.pages.filter((p) => p.out).map((p) => ({ url: p.url, freq: 'monthly', priority: '0.7', lastmod: p.lastmod })),
];

await emit(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${generated
  .map(
    (u) =>
      `  <url><loc>${SITE}${u.url}</loc>${u.lastmod ? `<lastmod>${u.lastmod.slice(0, 10)}</lastmod>` : ''}<changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}
</urlset>
`
);

/** llms.txt: the curated entry point for AI answer engines. */
const llms = `# DailyScalper

> Free trading education (a 28-lesson video course and step-by-step guides), daily educational
> trade setups with every result tracked, and MT4, MT5 and Pine Script indicators and tools.
> By Allan Niñal. Education only, not financial advice.

## Trade setups

Daily and weekly setups on gold, forex, indices and stocks, each with an entry zone, a stop, two targets and a
step-by-step explanation. Every one is tracked on a demo account until it ends, including losses and the ones that
never triggered. They are examples for learning. Trading carries a high risk of loss.

## Pages

- [Setups](${SITE}/): today's open setups.
- [Setups and results](${SITE}/setups/): every setup and how it ended.${
  journal
    ? `
- [Journal](${SITE}/journal/): the author's MT5 demo account.`
    : ''
}
- [Tools](${SITE}/tools/): the author's own MetaTrader Expert Advisors, indicators and utilities on the MQL5 Market
  and TradingView scripts on Gumroad (${TOOLS.length} editions, ${FREE_COUNT} free, filterable by platform, type, price
  and indicator category; details at ${LINKS.authorTools()}; data ${CATALOG_SOURCE.startsWith('http') ? CATALOG_SOURCE : 'https://www.allanninal.dev/mql5/catalog.json'}).
- [Free course](${SITE}/course/): 28 short video lessons on trading gold and forex (risk, price action, indicators tested on gold 2015–2026, psychology, automation), one a day from 15 Dec 2026:
${course.lessons.map((l) => `  - [Lesson ${l.n}: ${l.title}](${SITE}${l.url})`).join('\n')}
- [Guides](${SITE}/guides/): step-by-step how-tos with phone screenshots:
${GUIDES.map((g) => `  - [${g.short}](${SITE}/guides/${g.slug}/): ${g.lead}`).join('\n')}

## Product pages

${toolPages.map((p) => `- [${p.title}](${SITE}${p.url}): ${p.summary}`).join('\n')}
`;
await emit('llms.txt', llms);


console.log('Build complete.');
