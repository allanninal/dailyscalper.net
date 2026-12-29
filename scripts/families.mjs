/**
 * Hand-written product families (content/families/*.mjs): one evidence page per family at /tools/<slug>/ and a compact
 * spec page per edition at its existing URL. These pages never use the listing text in data/products.json, which is
 * read only by the duplicate gate. Dates come from the family's changelog.
 */
import { readdirSync } from 'node:fs';
import { head, masthead, footer, esc, shareImage, picture } from './templates.mjs';
import { factTable, h1For } from './facts.mjs';
import { checkPages } from './content-gates.mjs';
import { upsellBlock } from './upsell.mjs';

const DIR = new URL('../content/families/', import.meta.url);
export const FAMILIES = await Promise.all(
  readdirSync(DIR).filter((f) => f.endsWith('.mjs')).sort().map(async (f) => (await import(new URL(f, DIR))).default)
);
export const familyOf = (id) => FAMILIES.find((f) => f.editions.includes(id));

/** Newest changelog date for any of the editions: the only source of "Updated", dateModified and sitemap lastmod. */
export function lastChanged(family, ids = family.editions) {
  const dates = family.changelog.filter((c) => c.editions.some((id) => ids.includes(id))).map((c) => c.date).sort();
  if (!dates.length) throw new Error(`${family.slug}: no changelog entry for ${ids.join(', ')}`);
  return dates.at(-1);
}
const firstDate = (family, ids) => family.changelog.filter((c) => c.editions.some((id) => ids.includes(id))).map((c) => c.date).sort()[0];

const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const platLong = (t) => (t.platform === 'TV' ? 'Pine Script v6' : `MetaTrader ${t.platform.slice(2)}`);
const osName = (t) => (t.platform === 'TV' ? 'TradingView' : platLong(t));
const price = (t) => (t.amount ? `${t.amount} USD` : 'Free');
const buyLabel = (t) => `${t.price === 'Free' ? 'Get it free' : `Buy for ${t.amount} USD`} on ${t.store === 'Gumroad' ? 'Gumroad' : 'MQL5'} (${platLong(t)})`;
const ext = (url) => `href="${esc(url)}" target="_blank" rel="noopener"`;
const LINKEDIN = 'https://www.linkedin.com/in/allanninal/';

const figure = (s, caption, alt, eager) => `
      <figure><a href="${esc(s.src)}">${picture(s, `<img src="${esc(s.src)}" alt="${esc(alt.slice(0, 160))}" width="${s.w}" height="${s.h}" loading="${eager ? 'eager' : 'lazy'}">`)}</a><figcaption>${esc(caption)}</figcaption></figure>`;

const changelogList = (family, ids) =>
  `<ul>${family.changelog
    .filter((c) => c.editions.some((id) => ids.includes(id)))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((c) => `<li><time datetime="${c.date}">${day(c.date)}</time>: ${esc(c.text)}</li>`)
    .join('')}</ul>`;

/** Tables in hand-written bodies get the site's table style and a scroll wrapper. */
const styled = (html) => html.replace(/<table>/g, '<div class="table-scroll"><table class="ledger table-text product-table">').replace(/<\/table>/g, '</table></div>');

const tail = (store) => `
    <p>Questions or a bug: <a ${ext(LINKEDIN)}>message me on LinkedIn</a>.</p>
    <p class="risk-note" style="margin-top:2rem">This is my own product and a paid sale through ${store} pays me. The figures
    on this page are tests of the code and of past prices, partly hypothetical, with no trading costs; they are not a
    record of trading and promise nothing. Trading CFDs and forex carries a high risk of losing money.</p>`;

const shell = ({ title, meta, canonical, jsonLd, image, eyebrow, h1, tags, facts = '', buttons, shots, body, generatedAt }) => `${head({
  title, description: meta, canonical, jsonLd, image,
})}
${masthead('tools')}

<main>
<section class="hero" style="padding-block:clamp(2rem,6vw,4rem) 1.5rem">
  <div class="wrap">
    <p class="eyebrow">${eyebrow}</p>
    <h1>${esc(h1)}</h1>
    ${facts || `<div class="product__meta" style="margin-top:1rem">${tags.map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</div>`}
    <div class="btn-row">${buttons}</div>
  </div>
</section>
<section class="block rule-top">
  <div class="wrap prose product-body">
    ${styled(body)}
  </div>
</section>${shots}
</main>

${footer(generatedAt)}`;

const gallery = (figs) => `
<section class="block rule-top" aria-label="Screenshots">
  <div class="wrap">
    <h2>Screenshots</h2>
    <div class="shots" tabindex="0">${figs}
    </div>
  </div>
</section>`;

/** All pages of all families; throws when a page fails the duplicate or unique-words gate. */
export function familyPages(products, tools, { SITE, ORG, PERSON, graph, breadcrumbs, generatedAt }) {
  const out = [];
  const gate = [];
  for (const family of FAMILIES) {
    const tool = (id) => tools.find((t) => t.id === id);
    const missing = family.editions.filter((id) => !tool(id) || !products[String(id)]);
    if (missing.length) throw new Error(`${family.slug}: editions missing from the catalogue or products.json: ${missing.join(', ')}`);
    const slug = (id) => products[String(id)].slug;
    if (family.editions.some((id) => slug(id) === family.slug)) throw new Error(`${family.slug}: family slug collides with an edition slug`);
    const sources = family.editions.map((id) => products[String(id)].html);
    const famUrl = `/tools/${family.slug}/`;
    const offer = (t) => ({ '@type': 'Offer', price: String(t.amount || 0), priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: t.url });
    const app = (name, ids, url, extra = {}) => ({
      '@type': 'SoftwareApplication',
      '@id': `${SITE}${url}#${ids.length > 1 ? name.toLowerCase().replace(/\W+/g, '-') : 'app'}`,
      name,
      applicationCategory: 'FinanceApplication',
      operatingSystem: [...new Set(ids.map((id) => osName(tool(id))))].join(', '),
      datePublished: firstDate(family, ids),
      dateModified: lastChanged(family, ids),
      author: { '@id': PERSON['@id'] },
      publisher: { '@id': ORG['@id'] },
      offers: ids.length > 1 ? ids.map((id) => offer(tool(id))) : offer(tool(ids[0])),
      url: `${SITE}${url}`,
      ...extra,
    });

    /* family evidence page */
    const f = family.family;
    const updated = lastChanged(family);
    const figs = f.shots.map(([id, i, caption], n) => figure(products[String(id)].shots[i], caption, `${tool(id).name}: ${caption}`, n === 0)).join('');
    const editionsList = `
<h2>Editions and downloads</h2>
<ul>${family.editions
      .map((id) => {
        const t = tool(id);
        return `<li><a href="/tools/${slug(id)}/">${esc(t.name.replace(' for TradingView', ' (Pine Script)'))}</a>, ${price(t)}: <a ${ext(t.url)}>${buyLabel(t)}</a></li>`;
      })
      .join('')}</ul>
<h2>Changelog</h2>
${changelogList(family, family.editions)}
<p>A shorter, plainer walk-through is on <a ${ext(`https://www.allanninal.dev/mql5/${family.slug}/`)}>my own site</a>. Related: ${f.related
      .map(([s, label]) => `<a href="/tools/${s}/">${esc(label)}</a>`)
      .join(', ')}.</p>${tail('MQL5 or Gumroad')}`;
    out.push({
      path: `tools/${family.slug}/index.html`,
      url: famUrl,
      lastmod: updated,
      title: f.h1,
      summary: f.meta,
      html: shell({
        title: f.title,
        meta: f.meta,
        canonical: `${SITE}${famUrl}`,
        image: products[String(f.shots[0][0])].og ? { src: products[String(f.shots[0][0])].og, width: 1200, height: 630, alt: f.h1 } : { src: shareImage(family.slug), width: 1200, height: 630, alt: f.h1 },
        jsonLd: [
          graph(
            ORG,
            PERSON,
            breadcrumbs([['Home', '/'], ['Tools', '/tools/'], [family.name, famUrl]]),
            ...f.offers.map((o) => app(o.name, o.ids, famUrl))
          ),
        ],
        eyebrow: '<a href="/tools/">Tools</a> · Indicator family · by Allan Niñal',
        h1: f.h1,
        tags: ['MT5', 'MT4', 'Pine Script v6', `Updated ${day(updated)}`],
        buttons: `<a class="btn btn--primary" href="/tools/${slug(family.editions[0])}/">Free edition</a><a class="btn btn--ghost" href="/tools/${slug(family.editions[1])}/">Pro edition</a>`,
        body: f.body + editionsList,
        shots: gallery(figs),
        generatedAt,
      }),
    });
    gate.push({ path: famUrl, kind: 'family', text: f.body, sources, siblings: family.editions.map((id) => family.pages[id].body) });

    /* edition spec pages */
    for (const id of family.editions) {
      const t = tool(id), p = products[String(id)], c = family.pages[id];
      const url = `/tools/${p.slug}/`;
      const changed = lastChanged(family, [id]);
      const name = t.name.replace(' for TradingView', ' (Pine Script)');
      const body = `${c.body}
<h2>Changelog for this edition</h2>
${changelogList(family, [id])}
<p><a href="${famUrl}">Settings, test results and limits for the whole opening range family</a></p>${tail(t.store === 'Gumroad' ? 'Gumroad' : 'MQL5')}`;
      out.push({
        path: `tools/${p.slug}/index.html`,
        url,
        lastmod: changed,
        title: h1For(t),
        summary: c.meta,
        html: shell({
          title: c.title,
          meta: c.meta,
          canonical: `${SITE}${url}`,
          image: { src: p.og || shareImage(p.slug), width: 1200, height: 630, alt: p.og ? `${name} screenshot` : name },
          jsonLd: [
            graph(
              ORG,
              PERSON,
              breadcrumbs([['Home', '/'], ['Tools', '/tools/'], [family.name, famUrl], [name, url]]),
              app(name, [id], url, {
                description: c.meta,
                ...(p.version ? { softwareVersion: p.version } : {}),
                downloadUrl: t.url,
                ...(p.shots[0] ? { screenshot: `${SITE}${p.shots[0].src}` } : {}),
              })
            ),
          ],
          eyebrow: `<a href="/tools/">Tools</a> · <a href="${famUrl}">${esc(family.name)}</a> · by Allan Niñal`,
          h1: h1For(t),
          facts: factTable(t, p.version, changed),
          buttons: `<a class="btn btn--primary" ${ext(t.url)}>${buyLabel(t)}</a><a class="btn btn--ghost" href="${famUrl}">Family page</a>`,
          body,
          shots: upsellBlock(products, t) + gallery(p.shots.slice(0, c.shots.length).map((s, n) => figure(s, c.shots[n], `${name}: ${c.shots[n]}`, false)).join('')),
          generatedAt,
        }),
      });
      gate.push({
        path: url,
        kind: 'edition',
        text: c.body,
        sources,
        siblings: [f.body, ...family.editions.filter((o) => o !== id).map((o) => family.pages[o].body)],
      });
    }
  }
  const { results, failures } = checkPages(gate);
  if (failures.length) throw new Error(`content gate failed:\n  ${failures.join('\n  ')}`);
  return { pages: out, gate: results };
}
