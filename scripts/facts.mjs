/**
 * Page facts composed from the catalogue and product data (29 Dec 2026): the title, meta description, H1, the fact
 * table and the one sentence that places an edition in its family. Nothing here is hand-written per product.
 */
import { esc } from './templates.mjs';
import { TOOLS, FAMILY_INFO } from './catalog.mjs';

export const MAX_TITLE = 60;
export const MAX_DESCRIPTION = 160;

export const family = (t) => t.name.replace(/ (MT4|MT5)$/, '').replace(/ for TradingView$/, '');
export const platLong = (t) => (t.platform === 'TV' ? 'TradingView' : `MetaTrader ${t.platform.slice(2)}`);
export const platShort = (t) => (t.platform === 'TV' ? 'TradingView' : t.platform);
export const isPineStrategy = (t) => t.platform === 'TV' && t.kindKey === 'ea';
export const kindWord = (t) => (isPineStrategy(t) ? 'strategy' : /expert advisor|strategy/i.test(t.kind) ? 'EA' : /utility|tool/i.test(t.kind) ? 'utility' : 'indicator');

/** About 60 characters. The platform is never cut; the brand goes first, then the kind word, then words of the name. */
export function titleFor(t) {
  const free = t.price === 'Free' ? 'Free ' : '';
  const name = family(t);
  const on = ` for ${platShort(t)}`;
  const forms = [
    `${free}${name} ${kindWord(t)}${on} | DailyScalper`,
    `${free}${name} ${kindWord(t)}${on}`,
    `${free}${name}${on} | DailyScalper`,
    `${free}${name}${on}`,
    `${name}${on}`,
  ];
  const fit = forms.find((x) => x.length <= MAX_TITLE);
  if (fit) return fit;
  const words = name.split(' ');
  while (words.length > 1 && `${words.join(' ')}${on}`.length > MAX_TITLE) words.pop();
  return `${words.join(' ')}${on}`;
}

/** Sentences of the catalogue blurb that are whole and carry no result claim. */
const blurb = (t) =>
  String(t.text ?? '')
    .split(/(?<=[a-z0-9)%][.!?])\s+(?=[A-Z])/)
    .filter((s) => !/backtest|passed|profit factor/i.test(s))
    .map((s) => s.trim())
    .filter(Boolean);

/** A description of at most `max` characters from facts: name, platform, price, what it draws or does, where it is sold. */
export function descriptionFor(t, max = MAX_DESCRIPTION) {
  const price = t.price === 'Free' ? 'free' : `${t.amount} USD`;
  const head = `${family(t)} for ${platLong(t)}: ${price} ${kindWord(t)}.`;
  const store =
    t.platform === 'TV' ? 'Pine Script v6 source, sold through Gumroad.' : `Installs from the MQL5 Market inside ${platLong(t)}.`;
  let out = head;
  const [first, ...rest] = blurb(t);
  if (first) {
    if (!first.endsWith('…') && `${out} ${first}`.length <= max) {
      out += ` ${first}`;
      for (const s of rest) {
        if (s.endsWith('…') || `${out} ${s}`.length > max) break;
        out += ` ${s}`;
      }
    } else {
      // the longest run of whole clauses that fits, closed with a full stop
      const room = max - out.length - 2;
      const cut = first.replace(/…$/, '').slice(0, room + 1);
      let end = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf('; '), cut.lastIndexOf(': '), cut.lastIndexOf(' ('));
      if (end < 25) end = first.length <= room ? first.length : cut.replace(/\s+\S*$/, '').replace(/(\s+(and|or|with|a|an|the|of|to|on|in|for|by|at|its|that))+$/i, '').length;
      let part = first.slice(0, end).replace(/[,;:\-–.\s]+$/, '');
      if ((part.match(/\(/g) ?? []).length > (part.match(/\)/g) ?? []).length) part = part.slice(0, part.lastIndexOf('(')).trim();
      out += ` ${part}.`;
    }
  }
  if (`${out} ${store}`.length <= max) out += ` ${store}`;
  else if (t.platform !== 'TV' && `${out} From the MQL5 Market.`.length <= max) out += ' From the MQL5 Market.';
  const install = t.platform === 'TV' ? 'Works on the free TradingView Basic plan.' : 'No file to download or copy.';
  if (out.length < 110 && `${out} ${install}`.length <= max) out += ` ${install}`;
  return out;
}

export const h1For = (t) => `${family(t)} for ${platLong(t)}`;

/** Pine editions are a source file; MetaTrader editions are installed by the terminal from the MQL5 Market. */
const delivery = (t) =>
  t.platform === 'TV'
    ? 'Pine Script v6 source (.pine)'
    : `${/expert advisor/i.test(t.kind) ? 'Expert Advisor' : /utility/i.test(t.kind) ? 'Utility' : 'Indicator'}, installed from the MQL5 Market inside ${platLong(t)}`;
const storeName = (t) => (t.store === 'Gumroad' ? 'Gumroad' : 'MQL5 Market');

export function factTable(t, version, updated) {
  const rows = [
    ['Platform', platLong(t)],
    [t.platform === 'TV' ? 'File type' : 'Install', delivery(t)],
    ['Price', t.price === 'Free' ? 'Free' : `${t.amount} USD`],
    ...(version ? [['Version', version]] : []),
    ['Updated', `<time datetime="${esc(updated)}">${esc(updated)}</time>`],
    ['Store', `<a href="${esc(t.url)}" target="_blank" rel="noopener">${storeName(t)}</a>`],
  ];
  return `<div class="table-scroll facts"><table class="ledger table-text product-table fact-table"><tbody>${rows
    .map(([k, v]) => `<tr><th scope="row">${k}</th><td>${k === 'Updated' || k === 'Store' ? v : esc(v)}</td></tr>`)
    .join('')}</tbody></table></div>`;
}

const listed = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/** One sentence or two that are true of this edition only: its place in the family, from the catalogue. */
export function placeSentence(t) {
  const fam = FAMILY_INFO[t.family]?.name ?? family(t);
  const same = TOOLS.filter((o) => o.family === t.family && o.id !== t.id);
  const other = same.find((o) => o.platform === t.platform && (o.price === 'Free') !== (t.price === 'Free'));
  const platforms = [...new Set(same.filter((o) => o.platform !== t.platform).map(platLong))];
  const first = `This is the ${t.price === 'Free' ? 'free' : 'paid'} ${platLong(t)} edition of the ${fam} family.`;
  const second = [
    other ? `The ${other.price === 'Free' ? 'free' : 'paid'} one on the same platform is ${family(other)}${other.price === 'Free' ? '' : ` at ${other.amount} USD`}.` : '',
    platforms.length ? `The family is also made for ${listed(platforms)}.` : '',
  ].filter(Boolean);
  return [first, ...second].join(' ');
}

/** Result figures in copied store text keep their method beside them (no profit claims or promises). */
const METHOD = {
  'signal-trader-pro': 'Strategy Tester or Python backtest of XAUUSD H4 and SOLUSD D1; later period July 2023 to October 2026 unless stated',
  'signal-trader-pro-mt4': 'Strategy Tester or Python backtest of XAUUSD H4 and SOLUSD D1; later period July 2023 to October 2026 unless stated',
  'breakout-atlas': 'Strategy Tester or Python backtest on the symbol, timeframe and dates stated in this section',
  'breakout-atlas-mt4': 'Strategy Tester or Python backtest on the symbol, timeframe and dates stated in this section',
  'prior-day-breakout-pro': 'Strategy Tester, XAUEUR H1 and M15, 1 July 2023 to 8 October 2026',
  'prior-day-breakout-pro-mt4': 'Strategy Tester, XAUEUR H1 and M15, 1 July 2023 to 8 October 2026',
};
export const RESULT_FIGURE = /profit factor[\s\S]{0,400}?\d\.\d|\d\.\d[\s\S]{0,40}?profit factor|[+-]\d+(\.\d+)? R\b|\bnet \d/i;
const BLOCK = /<div class="table-scroll">[\s\S]*?<\/table><\/div>|<(p|li)>(?:(?!<\/?\1>)[\s\S])*<\/\1>/g;

export function labelResults(slug, html) {
  const method = METHOD[slug];
  if (!method) return html;
  const note = `Past results (${method}), not a forecast.`;
  return html.replace(BLOCK, (block, tag) => {
    const text = block.replace(/<[^>]+>/g, ' ');
    if (!RESULT_FIGURE.test(text) || /profit factor must/i.test(text)) return block;
    return tag ? block.replace(new RegExp(`</${tag}>$`), ` <small class="method-note">${note}</small></${tag}>`) : `${block}<p class="method-note"><small>${note}</small></p>`;
  });
}
