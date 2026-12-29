/**
 * The author's product catalogue for /tools/: every MetaTrader edition on the MQL5 Market and every TradingView
 * (Pine Script) product on Gumroad. The single source is https://www.allanninal.dev/mql5/catalog.json, built by
 * allanninal.dev's tools/catalog/build_catalog.py. The build fetches it (10 s timeout) and keeps the last good copy in
 * data/catalog.json, which it uses when the fetch fails, so the site still builds offline.
 *
 * TOOLS keeps the shape the pages already used (name, id, price 'Free'/'Paid', kind, logo, text) and adds the
 * catalogue fields the filters need (platform, kindKey, amount, types, seq, url, store).
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

export const CATALOG_URL = 'https://www.allanninal.dev/mql5/catalog.json';
const VENDORED = 'data/catalog.json';

/** A usable catalogue: an edition list with the fields the pages read. */
export function validCatalog(c) {
  return (
    c &&
    Array.isArray(c.editions) &&
    c.editions.length >= 100 &&
    c.editions.every((e) => e.id && e.name && e.platform && e.kind && e.url && typeof e.price === 'number')
  );
}

async function fetchCatalog() {
  try {
    const res = await fetch(CATALOG_URL, {
      signal: AbortSignal.timeout(10_000),
      headers: { 'User-Agent': 'DailyScalper site build' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const c = await res.json();
    if (!validCatalog(c)) throw new Error('catalogue failed validation');
    return c;
  } catch (err) {
    return { error: String(err.message || err) };
  }
}

export async function loadCatalog({ offline = process.env.CATALOG_OFFLINE === '1' } = {}) {
  const fetched = offline ? { error: 'offline (CATALOG_OFFLINE=1)' } : await fetchCatalog();
  if (!fetched.error) {
    await writeFile(VENDORED, JSON.stringify(fetched, null, 1) + '\n');
    return { catalog: fetched, source: CATALOG_URL };
  }
  const vendored = JSON.parse(await readFile(VENDORED, 'utf8'));
  if (!validCatalog(vendored)) throw new Error(`${VENDORED} is not a valid catalogue`);
  console.warn(`  catalogue: fetch failed (${fetched.error}); using ${VENDORED}`);
  return { catalog: vendored, source: VENDORED };
}

const KIND = {
  MT5: { ea: 'Expert Advisor', indicator: 'Indicator', utility: 'Utility' },
  MT4: { ea: 'MT4 expert advisor', indicator: 'MT4 indicator', utility: 'MT4 utility' },
  TV: { ea: 'TradingView strategy', indicator: 'TradingView indicator', utility: 'TradingView tool' },
};

/** Logo path: the copy in assets/tools when this site has it, otherwise the catalogue site's copy. */
export function logoSrc(logo) {
  const file = `${logo}.png`;
  return existsSync(`assets/tools/${file}`) ? `/assets/tools/${file}` : `https://www.allanninal.dev/mql5/assets/${file}`;
}

export function toTool(e) {
  return {
    id: e.platform === 'TV' ? e.id : Number(e.id),
    name: e.name,
    price: e.free ? 'Free' : 'Paid',
    amount: e.price,
    kind: KIND[e.platform][e.kind],
    kindKey: e.kind,
    platform: e.platform,
    logo: `${e.logo}.png`,
    logoSrc: logoSrc(e.logo),
    text: e.text,
    url: e.url,
    store: e.store,
    types: e.types || [],
    family: e.family,
    seq: e.seq,
  };
}

const { catalog, source } = await loadCatalog();
export const CATALOG_SOURCE = source;
export const TOOLS = catalog.editions.map(toTool);
/** The counts every page quotes, so they cannot disagree. */
export const TV_COUNT = TOOLS.filter((t) => t.platform === 'TV').length;
export const MT_COUNT = TOOLS.length - TV_COUNT;
export const FREE_COUNT = TOOLS.filter((t) => t.price === 'Free').length;
/** Catalogue families by id (they carry the paid edition's extras, see upsell.mjs). */
export const FAMILY_INFO = Object.fromEntries((catalog.families || []).map((f) => [f.id, f]));
/** Indicator categories in the catalogue's order, with how many editions carry each. */
export const TYPE_COUNTS = (() => {
  const counts = new Map();
  for (const t of TOOLS) for (const ty of t.types) counts.set(ty, (counts.get(ty) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
})();
