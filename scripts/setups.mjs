/**
 * The setups pages (Allan, 7 Dec 2026): the home page, /setups/ (every setup and its result) and one page per setup
 * with its step-by-step YouTube Short. Data: data/setups.json (scripts/fetch-setups.mjs). Facts only, no AI text:
 * levels from the setup files, states and results from the tracker, every setup counted (cancelled ones too).
 */
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { slugify } from './course.mjs';
import { head, masthead, footer, esc } from './templates.mjs';
import { LINKS, SOCIAL } from './config.mjs';

const SITE = 'https://www.dailyscalper.net';
const YT_CHANNEL = 'https://www.youtube.com/@dailyscalperfx';
const HIRE = 'https://www.allanninal.dev/hire/';

const NAMES = {
  XAUUSD: 'Gold', XAGUSD: 'Silver', BTCUSD: 'Bitcoin', ETHUSD: 'Ethereum', SOLUSD: 'Solana', XRPUSD: 'XRP',
  NAS100: 'Nasdaq 100', US30: 'Dow Jones', SPX500: 'S&P 500', GER40: 'DAX 40', NVDA: 'Nvidia', TSLA: 'Tesla',
  AAPL: 'Apple', IBM: 'IBM', CMCSA: 'Comcast',
};
const FX = /^[A-Z]{6}$/;
export const marketName = (sym) => NAMES[sym] ?? (FX.test(sym) ? `${sym.slice(0, 3)}/${sym.slice(3)}` : sym);

const OPEN = new Set(['pending', 'watching', 'triggered', 'tp1', 'breakeven']);
const isOpen = (s) => OPEN.has(s.state);
const isClosed = (s) => s.state === 'closed' && s.result_r != null;

export const slug = (s) => `${s.folder.replace(/^(\d{4}-\d{2}-\d{2})-(daily-)?/, '$1-')}-${s.key}`.toLowerCase();
const url = (s) => `/setups/${slug(s)}/`;

const price = (s, v) => Number(v).toLocaleString('en-US', { minimumFractionDigits: s.digits, maximumFractionDigits: s.digits });
const when = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso.length === 16 ? `${iso}:00Z` : iso);
  return `${d.getUTCDate()} ${d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })} ${d.getUTCFullYear()}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
};
const day = (iso) => (iso ? when(iso).split(',')[0] : '—');
const r = (v) => (v == null ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(2)}R`);
const usd = (v) => (v == null ? '—' : `${v < 0 ? '−' : '+'}$${Math.abs(v).toFixed(2)}`);

function status(s, short = false) {
  if (short && s.state === 'cancelled') return '<span class="dim">Cancelled</span>';
  if (short && isClosed(s)) return `<span class="${s.result_r > 0 ? 'pos' : s.result_r < 0 ? 'neg' : 'dim'}">${{ tp2: 'TP2', sl: 'Stop', be: 'Breakeven', news_cut: 'News cut', expiry: 'Expiry' }[s.how] ?? 'Closed'} ${r(s.result_r)}</span>`;
  if (isClosed(s)) {
    const cls = s.result_r > 0 ? 'pos' : s.result_r < 0 ? 'neg' : 'dim';
    const how = { tp2: 'TP2 hit', sl: 'stopped out', be: 'breakeven', news_cut: 'closed before news', expiry: 'closed at expiry' }[s.how] ?? 'closed';
    return `<span class="${cls}">Closed · ${esc(how)} · ${r(s.result_r)}</span>`;
  }
  return {
    pending: '<span class="tag">Waiting for entry</span>',
    watching: '<span class="tag">Waiting for entry</span>',
    triggered: '<span class="tag tag--warn">Open · in the zone</span>',
    tp1: '<span class="tag tag--warn">TP1 hit · running to TP2</span>',
    breakeven: '<span class="tag tag--warn">Open · stop at breakeven</span>',
    cancelled: `<span class="dim">Cancelled · ${{ tp1_first: 'TP1 reached before entry', sl_first: 'stop level reached before entry' }[s.how] ?? 'no entry in time'}</span>`,
    closed: '<span class="dim">Closed</span>',
  }[s.state] ?? `<span class="dim">${esc(s.state)}</span>`;
}

// Shape + word, never colour alone (colour-blind safe): solid ▲ BUY, outlined ▼ SELL.
// Session folder codes to words: tokyo/london/ny/crypto by name, the numbered extra slots (s2…, x2…) are daily setups.
const sessionName = (c) => ({ tokyo: 'Tokyo', london: 'London', ny: 'New York', crypto: 'crypto' })[c] ?? 'daily';
const sideTag = (s) => `<span class="side side--${s.side}">${s.side === 'buy' ? '▲ BUY' : '▼ SELL'}</span>`;
const label = (s) => `${marketName(s.sym)} ${s.kind === 'weekly' ? 'weekly' : 'daily'} ${s.side} setup`;

const levels = (s) => `
      <dl class="levels">
        <div><dt>${s.side === 'buy' ? 'Buy' : 'Sell'} zone</dt><dd class="num">${price(s, s.entry[0])} – ${price(s, s.entry[1])}</dd></div>
        <div><dt>Stop</dt><dd class="num neg">${price(s, s.sl)}</dd></div>
        <div><dt>TP1</dt><dd class="num pos">${price(s, s.tp1)}</dd></div>
        <div><dt>TP2</dt><dd class="num pos">${price(s, s.tp2)}</dd></div>
      </dl>`;

// A Short is 9:16. Click-to-play (7 Dec 2026 redesign): a poster button until tapped, then js/shorts.js swaps in the
// youtube-nocookie player, so no YouTube code loads with the page (phones on mobile data). The poster is YouTube's
// hqdefault frame, cropped to 9:16 by CSS. Without JavaScript the button is a plain link to the Short.
const player = (s, eager = false) =>
  s.video
    ? `<div class="short"><a class="short__btn" href="https://www.youtube.com/shorts/${esc(s.video.id)}" data-yt="${esc(s.video.id)}" aria-label="Play video: ${esc(s.video.title || label(s))}"><img src="https://i.ytimg.com/vi/${esc(s.video.id)}/hqdefault.jpg" alt="" width="480" height="360" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}><span class="short__play"></span><span class="short__label">▶ Step by step, ${esc(marketName(s.sym))}</span></a></div>`
    : '';

function card(s) {
  return `
    <article class="setup-card${s.video ? '' : ' setup-card--plain'}">
      <div class="setup-card__body">
        <p class="eyebrow">${sideTag(s)} ${s.kind === 'weekly' ? 'Weekly' : 'Daily'} · ${esc(s.tf ?? '')} · ${esc(day(s.posted_utc))}</p>
        <h3><a href="${url(s)}">${esc(marketName(s.sym))} <span class="dim">${esc(s.sym)}</span></a></h3>
        ${levels(s)}
        <p class="setup-card__status">${status(s)}</p>
        <p><a href="${url(s)}">${s.video ? 'Why this setup, step by step →' : 'Setup details →'}</a></p>
      </div>
      ${player(s)}
    </article>`;
}

function table(list) {
  return `
    <div class="table-scroll setups-table">
    <table class="ledger ledger--setups">
      <thead><tr><th>Posted</th><th>Market</th><th>Zone</th><th>Stop</th><th>TP1</th><th>TP2</th><th>Status</th><th>Demo result</th></tr></thead>
      <tbody>
${list
  .map(
    (s) => `        <tr>
          <td class="num" data-col="posted">${esc(day(s.posted_utc))}</td>
          <td data-col="market">${sideTag(s)} <a href="${url(s)}">${esc(marketName(s.sym))}</a> <span class="dim">${s.kind === 'weekly' ? 'weekly' : esc(sessionName(s.session))}</span>${s.video ? ' <span class="dim" title="Step-by-step video">▶</span>' : ''}</td>
          <td class="num" data-col="lvl">${price(s, s.entry[0])} – ${price(s, s.entry[1])}</td>
          <td class="num" data-col="lvl">${price(s, s.sl)}</td>
          <td class="num" data-col="lvl">${price(s, s.tp1)}</td>
          <td class="num" data-col="lvl">${price(s, s.tp2)}</td>
          <td data-col="status">${status(s, true)}</td>
          <td data-col="result" class="num ${s.usd > 0 ? 'pos' : s.usd < 0 ? 'neg' : ''}">${isClosed(s) ? usd(s.usd) : '—'}</td>
        </tr>`
  )
  .join('\n')}
      </tbody>
    </table>
    </div>`;
}

function offers() {
  return `
<section class="block rule-top" id="trade">
  <div class="wrap">
    <p class="eyebrow">Trade it, automate it</p>
    <h2>Where the author trades, and the tools behind the setups</h2>
    <div class="grid-3 offers">
      <div class="panel">
        <h3>RoboForex</h3>
        <p>The broker the demo results are priced on: MT5 contract sizes, live spreads and swaps, Pro account (no commission).</p>
        <p><a class="btn btn--primary" href="${LINKS.roboforexSignup()}" rel="sponsored nofollow" target="_blank">Open a RoboForex account</a></p>
      </div>
      <div class="panel">
        <h3>LiteFinance</h3>
        <p>An MT4/MT5 broker with social trading built in: follow and copy other traders from the same account.</p>
        <p><a class="btn btn--ghost" href="${LINKS.litefinanceSignup()}" rel="sponsored nofollow" target="_blank">Open a LiteFinance account</a></p>
      </div>
      <div class="panel">
        <h3>FXVM forex VPS</h3>
        <p>Keep MetaTrader and your EAs running 24/5 on a VPS close to the broker's servers, even with your computer off.</p>
        <p><a class="btn btn--ghost" href="${LINKS.fxvm()}" rel="sponsored nofollow" target="_blank">Get an FXVM VPS</a></p>
      </div>
      <div class="panel">
        <h3>EAs &amp; indicators</h3>
        <p>The author's MetaTrader 4/5 Expert Advisors and indicators on the MQL5 Market, many of them free.</p>
        <p><a class="btn btn--ghost" href="${LINKS.authorTools()}" target="_blank" rel="noopener">Browse the MQL5 products</a></p>
      </div>
      <div class="panel">
        <h3>Your own robot</h3>
        <p>Need an EA, indicator or script built for your strategy? The author codes custom MQL4/MQL5 tools to order.</p>
        <p><a class="btn btn--primary" href="${HIRE}" target="_blank" rel="noopener">Hire the developer</a></p>
      </div>
      <div class="panel">
        <h3>Every video</h3>
        <p>Each setup gets a short step-by-step video: the trend, the zone, the stop and both targets, one at a time.</p>
        <p><a class="btn btn--ghost" href="${YT_CHANNEL}" target="_blank" rel="noopener">Watch on YouTube</a></p>
      </div>
    </div>
  </div>
</section>`;
}

// Course banner (Allan, 16 Dec 2026: "add a course banner on the home page"): the newest lesson of the free course, under
// the builder board and above the hero. Built from data/course.json; lessons go out at 14:00 UTC, and the home page is
// rebuilt several times a day, so "out today" can lag a few hours. Clicks -> GA4 board_click with cta_id course_*.
function courseBanner() {
  let lessons;
  try { ({ lessons } = JSON.parse(readFileSync(new URL('../data/course.json', import.meta.url)))); } catch { return ''; }
  const now = Date.now();
  const out = lessons.filter((l) => Date.parse(l.release) <= now);
  const l = out[out.length - 1] || lessons[0];
  const url = (x) => `/course/lesson-${String(x.n).padStart(2, '0')}-${slugify(x.title)}/`;
  const today = out.length && now - Date.parse(l.release) < 86400000;
  const done = out.length === lessons.length;
  const kicker = done ? 'Free course · all 28 lessons out' : today ? `Free course · lesson ${l.n} of 28 out today` : `Free course · lesson ${l.n} of 28`;
  return `
<section class="wrap course-banner-wrap" aria-label="Free trading course">
  <a class="course-banner" href="${url(l)}" data-cta="course_banner_lesson">
    <img src="/assets/course/ep${String(l.n).padStart(2, '0')}.webp" alt="" width="960" height="540" loading="lazy">
    <span class="course-banner__text">
      <span class="eyebrow">${kicker}</span>
      <strong>${done ? 'Learn to trade gold and forex in 28 short video lessons' : esc(l.title)}</strong>
      <span class="dim">Free, no signup. About 8 minutes a day: risk, price action, indicators tested on real gold data, psychology and automation.</span>
    </span>
    <span class="course-banner__go btn btn--primary">${done ? 'Start lesson 1' : `Watch lesson ${l.n}`} →</span>
  </a>
  <p class="course-banner__all"><a href="/course/" data-cta="course_banner_all">See all 28 lessons</a></p>
</section>`;
}

// Builder board (Allan, 10 Dec 2026): right under the home hero, the three ways to work with the developer behind the
// setups: ready-made MQL5 tools, a custom EA/indicator via MQL5 Freelance, or a trading app / API integration.
const MQL5_SELLER = 'https://www.mql5.com/en/users/allanninal/seller';
const MQL5_JOB = 'https://www.mql5.com/en/job/new?prefered=allanninal';
function builderBoard(nTools) {
  // Copy rules (research 10 Dec 2026): free first; say what a tool does, never what it earns; one bold button;
  // tell people the link opens MQL5.com; the escrow line in MQL5's own terms. Clicks -> GA4 "board_click" (js/analytics.js).
  return `
<section class="block board-wrap" id="build">
  <div class="wrap">
    <div class="board">
      <p class="eyebrow">From the developer behind these setups</p>
      <h2>Free MT4/MT5 tools, and custom builds when you need one</h2>
      <p class="lede">The charts, levels and videos on this site run on software I write. Start with a free tool today,
        or have the rules you already trade by turned into code.</p>
      <div class="grid-3 board__grid">
        <div class="panel board__card">
          <p class="board__tag">Free to try</p>
          <h3>Try free MT4 &amp; MT5 tools</h3>
          <p>${nTools} indicators, Expert Advisors and utilities on the official MQL5 Market, many of them free. They install
            straight into MetaTrader, with updates included.</p>
          <p><a class="btn btn--primary" data-cta="market" href="${MQL5_SELLER}" target="_blank" rel="noopener">See the free tools</a></p>
          <p class="board__more">Opens MQL5.com in a new tab · <a data-cta="tools_page" href="/tools/">or browse all ${nTools} here</a></p>
        </div>
        <div class="panel board__card">
          <p class="board__tag">Custom build · MQL4 / MQL5</p>
          <h3>Get your own rules coded</h3>
          <p>Tired of re-drawing the same levels and waiting all day for the same setup? Tell me the rules you follow and
            I'll build them as an indicator, EA or script. On MQL5 Freelance you approve the spec first, MQL5 holds the
            payment, and it is released only after you accept the work.</p>
          <p><a class="btn btn--ghost" data-cta="freelance" href="${MQL5_JOB}" target="_blank" rel="noopener">Describe my tool</a></p>
          <p class="board__more">Free to post a job · opens MQL5.com</p>
        </div>
        <div class="panel board__card">
          <p class="board__tag">Beyond MetaTrader</p>
          <h3>Bots, copiers and dashboards</h3>
          <p>Broker and exchange API connections, trade copiers, Telegram or Discord alerts, and dashboards or web apps
            for your trading accounts.</p>
          <p><a class="btn btn--ghost" data-cta="apps" href="${MQL5_JOB}" target="_blank" rel="noopener">Start a project</a></p>
          <p class="board__more">Opens an MQL5 job form · <a data-cta="hire" href="${HIRE}" target="_blank" rel="noopener">more about my work</a></p>
        </div>
      </div>
      <p class="board__note">Tools help you carry out your own rules. They don't promise results, and trading carries risk.</p>
    </div>
  </div>
</section>`;
}

function follow() {
  return `
<section class="block rule-top" id="follow">
  <div class="wrap">
    <p class="eyebrow">Follow</p>
    <h2>Get every setup the moment it's posted</h2>
    <p class="lede">The same setups, videos and trade updates go out on every account. Pick the one you already use.</p>
    <ul class="follow">${SOCIAL.map(([name, href, handle, what]) => `
      <li><a href="${href}" target="_blank" rel="noopener"><strong>${esc(name)}</strong><span class="num">${esc(handle)}</span><span class="dim">${esc(what)}</span></a></li>`).join('')}
    </ul>
  </div>
</section>`;
}

function summary(all) {
  const closed = all.filter(isClosed);
  const wins = closed.filter((s) => s.result_r > 0).length;
  const losses = closed.filter((s) => s.result_r < 0).length;
  const netR = closed.reduce((a, s) => a + s.result_r, 0);
  const netUsd = closed.reduce((a, s) => a + (s.usd ?? 0), 0);
  return { closed: closed.length, wins, losses, flat: closed.length - wins - losses, netR, netUsd,
           cancelled: all.filter((s) => s.state === 'cancelled').length, open: all.filter(isOpen).length };
}

const HOW = `
      <p class="dim" style="font-size:0.9rem">
        How results are counted: every published setup is tracked on M15 bars until it closes. Entry is the middle of the
        zone; TP1 closes half and moves the stop to breakeven; the other half runs to TP2 or breakeven. A setup that never
        reaches its zone is cancelled and costs nothing. Dollars are a $1,500 demo account trading 0.01 lot per half,
        after spread and swap. Education only, not financial advice.
      </p>`;

export async function setupsSite() {
  const data = JSON.parse(await readFile('data/setups.json', 'utf8'));
  const all = data.setups;
  const sum = summary(all);
  const open = all.filter(isOpen);
  const withVideo = all.filter((s) => s.video);
  const updated = when(data.feedAt);
  let nTools = 125;
  try { const pr = JSON.parse(await readFile('data/products.json', 'utf8')); const v = pr.products ?? pr; nTools = Array.isArray(v) ? v.length : Object.keys(v).length; } catch {}
  const pages = [];

  const sumMeta = `
    <dl class="hero__meta">
      <div><dt>Setups published</dt><dd>${all.length}</dd></div>
      <div><dt>Open now</dt><dd>${sum.open}</dd></div>
      <div><dt>Closed: won / lost / even</dt><dd><span class="pos">${sum.wins}</span> / <span class="neg">${sum.losses}</span> / ${sum.flat}</dd></div>
      <div><dt>Net, in R</dt><dd class="${sum.netR >= 0 ? 'pos' : 'neg'}">${r(sum.netR)}</dd></div>
      <div><dt>Net, $1,500 demo</dt><dd class="${sum.netUsd >= 0 ? 'pos' : 'neg'}">${usd(sum.netUsd)}</dd></div>
    </dl>`;

  /* ------------------------------------------------------------------ home */
  const featured = [...open.filter((s) => s.video), ...open.filter((s) => !s.video)].slice(0, 12);
  const recentVideos = withVideo.filter((s) => !isOpen(s)).slice(0, 6);
  pages.push({
    path: 'index.html',
    html: `${head({
      title: 'DailyScalper — Free forex & gold trade setups, explained step by step',
      description: `Daily and weekly trade setups on gold, forex, indices and stocks, each with a zone, a stop and two targets, a step-by-step video, and its result tracked to the end. ${all.length} setups published so far.`,
      canonical: `${SITE}/`,
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'DailyScalper' }],
    })}
${masthead('home')}
${builderBoard(nTools)}
${courseBanner()}

<section class="hero">
  <div class="wrap hero__inner">
    <p class="eyebrow">Free trade setups · updated ${esc(updated)}</p>
    <h1>Every setup explained step by step.<br><em>Every result counted.</em></h1>
    <p class="lede">
      Daily setups for the Tokyo, London and New York sessions, and weekly ideas on gold, forex, indices and
      stocks. Each one has an entry zone, a stop and two targets, a short video that walks through why, and is
      tracked to the end on a demo account: wins, losses and the ones that never triggered.
    </p>
    <div class="btn-row">
      <a class="btn btn--primary" href="#open">Today's open setups →</a>
      <a class="btn btn--ghost" href="/setups/">All setups &amp; results</a>
      <a class="btn btn--ghost" href="#follow">Follow for new setups</a>
    </div>${sumMeta}
  </div>
</section>

<section class="block rule-top" id="open">
  <div class="wrap">
    <p class="eyebrow">Open now</p>
    <h2>${open.length ? `${open.length} setup${open.length === 1 ? '' : 's'} waiting or running` : 'No open setups right now'}</h2>
    <p class="lede">Waiting for entry means price has not reached the zone yet. Nothing here is a live order.</p>
    <div class="setup-grid">${featured.map(card).join('')}
    </div>
  </div>
</section>
${follow()}
${recentVideos.length ? `
<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">Recently closed</p>
    <h2>How the last setups played out</h2>
    <div class="setup-grid">${recentVideos.map(card).join('')}
    </div>
  </div>
</section>` : ''}
${offers()}

<section class="block rule-top" id="results">
  <div class="wrap">
    <p class="eyebrow">Track record</p>
    <h2>The last ${Math.min(20, all.length)} setups</h2>
    ${table(all.slice(0, 20))}
    <p><a class="btn btn--ghost" href="/setups/">All ${all.length} setups →</a></p>${HOW}
  </div>
</section>
${footer(data.generatedAt)}`,
  });

  /* ------------------------------------------------------------- /setups/ */
  pages.push({
    path: 'setups/index.html',
    html: `${head({
      title: `All trade setups and results — DailyScalper`,
      description: `Every published DailyScalper setup since 30 Nov 2026 and how it ended: ${sum.wins} won, ${sum.losses} lost, ${sum.cancelled} cancelled before entry. Net ${r(sum.netR)}.`,
      canonical: `${SITE}/setups/`,
    })}
${masthead('setups')}

<section class="hero">
  <div class="wrap hero__inner">
    <p class="eyebrow">Updated ${esc(updated)}</p>
    <h1>All ${all.length} setups, and how each one ended</h1>
    <p class="lede">Nothing is removed: cancelled setups and losses stay on the list next to the wins.</p>${sumMeta}
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    ${table(all)}${HOW}
  </div>
</section>
${offers()}
${follow()}
${footer(data.generatedAt)}`,
  });

  /* ------------------------------------------------------ one per setup */
  for (const s of all) {
    const name = marketName(s.sym);
    pages.push({
      path: `${url(s).slice(1)}index.html`,
      html: `${head({
        title: `${name} (${s.sym}) ${s.kind} ${s.side} setup, ${day(s.posted_utc)} — DailyScalper`,
        description: `${name} ${s.side} zone ${price(s, s.entry[0])} – ${price(s, s.entry[1])}, stop ${price(s, s.sl)}, TP1 ${price(s, s.tp1)}, TP2 ${price(s, s.tp2)}. ${isClosed(s) ? `Result ${r(s.result_r)}.` : s.state === 'cancelled' ? 'Cancelled, no entry.' : 'Tracked live.'}`,
        canonical: `${SITE}${url(s)}`,
        jsonLd: s.video
          ? [{ '@context': 'https://schema.org', '@type': 'VideoObject', name: s.video.title || label(s),
               description: `${label(s)}, explained step by step.`, uploadDate: `${s.posted_utc}:00Z`,
               thumbnailUrl: `https://i.ytimg.com/vi/${s.video.id}/hqdefault.jpg`,
               embedUrl: `https://www.youtube-nocookie.com/embed/${s.video.id}`, contentUrl: `https://www.youtube.com/shorts/${s.video.id}` }]
          : [],
      })}
${masthead('setups')}

<section class="block">
  <div class="wrap setup-page">
    ${player(s, true)}
    <div>
      <p class="eyebrow">${sideTag(s)} ${s.kind === 'weekly' ? 'Weekly idea' : (sessionName(s.session) === 'daily' ? 'Daily setup' : `Daily setup · ${esc(sessionName(s.session))} session`)} · ${esc(s.tf ?? '')}</p>
      <h1>${esc(name)} <span class="dim">${esc(s.sym)}</span></h1>
      <p class="lede">${s.side === 'buy' ? 'Buy' : 'Sell'} setup posted ${esc(when(s.posted_utc))}${s.to_utc ? `, valid until ${esc(when(s.to_utc))}` : ''}.</p>
      ${levels(s)}
      <p class="setup-card__status">${status(s)}${isClosed(s) ? ` <span class="num ${s.usd > 0 ? 'pos' : s.usd < 0 ? 'neg' : ''}">${usd(s.usd)} on the demo</span>` : ''}</p>
      ${s.closed_utc ? `<p class="dim">Ended ${esc(when(s.closed_utc))}.</p>` : ''}
      <div class="btn-row">
        ${s.video ? `<a class="btn btn--ghost" href="https://www.youtube.com/shorts/${esc(s.video.id)}" target="_blank" rel="noopener">Watch on YouTube</a>` : ''}
        <a class="btn btn--ghost" href="${esc(s.fb_url)}" target="_blank" rel="noopener">Original post &amp; live updates</a>
        <a class="btn btn--ghost" href="/setups/">All setups</a>
      </div>${HOW}
    </div>
  </div>
</section>
${offers()}
${follow()}
${footer(data.generatedAt)}`,
    });
  }

  const sitemap = [
    { url: '/', freq: 'hourly', priority: '1.0', lastmod: data.generatedAt },
    { url: '/setups/', freq: 'hourly', priority: '0.9', lastmod: data.generatedAt },
    ...all.map((s) => ({ url: url(s), freq: isOpen(s) ? 'hourly' : 'monthly', priority: s.video ? '0.7' : '0.5', lastmod: data.generatedAt })),
  ];
  return { pages, sitemap, summary: sum };
}
