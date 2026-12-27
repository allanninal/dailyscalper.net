/**
 * "Want more?" block on Free edition pages (Allan, 27 Dec 2026: MQL5 does not allow a Free listing to name its paid
 * edition, so this site does). Name, price and links come from the catalogue; the list of extras comes from the
 * family's pro_extras / pine_extras there (allanninal.dev tools/mql5/families.json). Never on Expert Advisors, and
 * nothing for a Free product without a paid edition.
 */
import { esc } from './templates.mjs';
import { TOOLS, FAMILY_INFO } from './catalog.mjs';

export function proFor(t) {
  const f = FAMILY_INFO[t.family];
  if (!f || t.price !== 'Free' || t.kindKey === 'ea') return null;
  const tv = t.platform === 'TV';
  const extras = tv ? f.pine_extras : f.pro_extras;
  const pro = tv ? TOOLS.find((o) => o.id === f.pine_pro) : TOOLS.find((o) => o.family === t.family && o.platform === t.platform && o.price !== 'Free');
  return pro && extras?.length ? { pro, extras } : null;
}

/** The store text's own "Want more?" / "Need more?" part, dropped where the block takes its place. */
export const withoutStoreUpsell = (html) =>
  html
    .replace(/<h3>\s*Want more\?[\s\S]*?(?=<h[23]>|$)/, '')
    .replace(/<p>\s*(?:<(?:b|strong)>)?\s*(?:Want|Need) more\?[\s\S]*?<\/p>/g, '');

export function upsellBlock(products, t) {
  const up = proFor(t);
  if (!up) return '';
  const { pro, extras } = up;
  const name = pro.name.replace(' for TradingView', '');
  const store = pro.store === 'Gumroad' ? 'Gumroad' : 'MQL5';
  const page = products[String(pro.id)] ? `<a class="btn btn--ghost" href="/tools/${products[String(pro.id)].slug}/">Details on this site</a>` : '';
  return `
<section class="block rule-top" id="more" aria-label="Paid edition">
  <div class="wrap">
    <div class="panel">
      <h2 style="margin-top:0">Want more? ${esc(name)}</h2>
      <p>${esc(name)} is the paid edition. It adds:</p>
      <ul>${extras.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p><b>${pro.amount} USD</b> on ${store}.</p>
      <div class="btn-row"><a class="btn btn--primary" href="${esc(pro.url)}" target="_blank" rel="noopener">${esc(name)} on ${store}</a>${page}</div>
    </div>
  </div>
</section>`;
}
