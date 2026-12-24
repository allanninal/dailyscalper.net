/**
 * Renders the static site from data/rankings.json.
 * Run after fetch-rankings.mjs:  node scripts/build-site.mjs
 *
 * Every number that reaches a page comes from the JSON. Nothing is hand-written,
 * so the site cannot claim a figure the screening did not actually produce.
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { head, masthead, footer, sparkline, esc, stackTables } from './templates.mjs';
import { journalPage, journalTeaser } from './build-journal.mjs';
import { loadProducts, productCard, productPages, retiredPages, GROUPS } from './products.mjs';
import { guidePages, GUIDES } from './guides.mjs';
import { coursePages } from './course.mjs';
import { GATES, LINKS, AFFILIATE, MARTINGALE, BOARDS, AUTHOR_STRATEGY, PARTNERS } from './config.mjs';
import { TOOLS, TYPE_COUNTS, CATALOG_SOURCE } from './catalog.mjs';

const SITE = 'https://www.dailyscalper.net';
const data = JSON.parse(await readFile('data/rankings.json', 'utf8'));
// Since 7 Dec 2026 the home page is the trade setups (scripts/setups.mjs); the rankings live on /rankings/.
const setups = await (await import('./setups.mjs')).setupsSite();
const readJson = async (path, fallback) => {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return fallback;
    throw e;
  }
};
// Written hourly by fetch-journal.mjs; absent until the first sync.
const journal = await readJson('data/journal.json', null);
const journalNotes = await readJson('data/journal-notes.json', {});
const rf = data.brokers.roboforex;
const lf = data.brokers.litefinance;

const fmt = (n, dp = 2, suffix = '') =>
  n === null || n === undefined ? '<span class="dim">—</span>' : `${Number(n).toFixed(dp)}${suffix}`;
const int = (n) => (n === null || n === undefined ? '<span class="dim">—</span>' : String(n));

const totalScreened = rf.screened + lf.screened;
const totalFlagged = rf.rejectedForMartingale + lf.rejectedForMartingale;
const totalPublished = rf.ranked.length + lf.ranked.length;

const updated = new Date(data.generatedAt).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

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
    'Independent screening of public copy-trading strategies on RoboForex and LiteFinance.',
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

/**
 * The ranking table as an ItemList. This is the part answer engines quote, so
 * every published figure is repeated here in machine-readable form rather than
 * left for them to scrape out of the <td>s.
 */
const rankingItemList = ({ id, name, description, rows, brokerName, url }) => ({
  '@type': 'ItemList',
  '@id': `${SITE}${url}#${id}`,
  name,
  description,
  numberOfItems: rows.length,
  itemListOrder: 'https://schema.org/ItemListOrderDescending',
  itemListElement: rows.map((r) => ({
    '@type': 'ListItem',
    position: r.rank,
    name: r.strategy || r.trader,
    item: {
      '@type': 'FinancialProduct',
      name: r.strategy || r.trader,
      description: `Copy-trading strategy on ${brokerName}. Yield ${r.yieldPct}%, maximum drawdown ${r.drawdownPct}%, ${r.copiers} copiers.`,
      provider: { '@type': 'Organization', name: brokerName },
      ...(r.commissionPct != null
        ? { feesAndCommissionsSpecification: `${r.commissionPct}% performance fee` }
        : {}),
    },
  })),
});

const faq = (pairs) => ({
  '@type': 'FAQPage',
  mainEntity: pairs.map(([question, answer]) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
});

/* ------------------------------------------------------------------ tables */

function roboforexTable(rows, yieldLabel = 'Yield 3mo') {
  return `
<div class="table-scroll">
<table class="ledger">
  <thead><tr>
    <th></th><th>Strategy</th><th>Curve</th><th>${yieldLabel}</th>
    <th>Max DD</th><th>Trades</th><th>Copiers</th><th>Min dep.</th>
    <th>Fee</th><th>Score</th><th></th>
  </tr></thead>
  <tbody>
  ${rows
    .map(
      (r) => `<tr>
    <td class="rank">${r.rank}</td>
    <td>
      <div class="trader-name">${esc(r.strategy || r.trader)}</div>
      <div class="trader-sub">${esc(r.trader)} · ${r.trackDays ?? '—'}d live</div>
    </td>
    <td>${sparkline(r.curve)}</td>
    <td class="pos">${fmt(r.yieldPct, 1, '%')}</td>
    <td class="neg">${fmt(r.drawdownPct, 1, '%')}</td>
    <td>${int(r.trades)}</td>
    <td>${int(r.copiers)}</td>
    <td>$${int(r.minDepositUsd)}</td>
    <td>${int(r.commissionPct)}%</td>
    <td><strong>${fmt(r.score, 2)}</strong></td>
    <td><a class="btn btn--ghost" style="padding:.5rem .9rem" href="${esc(LINKS.roboforexStrategy(r.sourceId, r.login))}" rel="sponsored nofollow" target="_blank">Copy</a></td>
  </tr>`
    )
    .join('')}
  </tbody>
</table>
</div>`;
}

function litefinanceTable(rows) {
  return `
<div class="table-scroll">
<table class="ledger">
  <thead><tr>
    <th></th><th>Trader</th><th>Curve</th><th>Yield all-time</th>
    <th>Drawdown</th><th>Risk</th><th>Copiers</th><th>Managed</th>
    <th>Score</th><th></th>
  </tr></thead>
  <tbody>
  ${rows
    .map(
      (r) => `<tr>
    <td class="rank">${r.rank}</td>
    <td><div class="trader-name">${esc(r.trader)}</div>
        <div class="trader-sub">${esc(r.strategy || '')}</div></td>
    <td>${sparkline(r.curve)}</td>
    <td class="pos">${fmt(r.yieldPct, 1, '%')}</td>
    <td class="neg">≥${fmt(r.drawdownPct, 1, '%')}</td>
    <td>${int(r.riskScore)}/10</td>
    <td>${int(r.copiers)}</td>
    <td>${esc(r.managedUsd ?? '—')}</td>
    <td><strong>${fmt(r.score, 2)}</strong></td>
    <td><a class="btn btn--ghost" style="padding:.5rem .9rem" href="${esc(LINKS.litefinanceTrader(r.id))}" rel="sponsored nofollow" target="_blank">Copy</a></td>
  </tr>`
    )
    .join('')}
  </tbody>
</table>
</div>`;
}

function rejectionList(rows) {
  if (!rows.length) return '<p class="dim">Nothing was flagged in this run.</p>';
  return `<ul class="reject-list">${rows
    .map(
      (r) => `<li>
      <span class="who">${esc(r.strategy || r.trader)}</span>
      <span class="num pos">${fmt(r.yieldPct, 0, '%')}</span>
      <span class="why">${esc(r.reasons[0] ?? 'failed screening')}</span>
    </li>`
    )
    .join('')}</ul>`;
}

/* ------------------------------------------------------------------- pages */

const lfWarning = AFFILIATE.litefinanceUid
  ? ''
  : `<p class="tag tag--warn" style="display:inline-block;margin-bottom:1.5rem">LiteFinance partner ID not configured — links are untracked</p>`;

const indexPage = `${head({
  title: 'DailyScalper — Copy trading rankings, screened weekly',
  description: `Every week we screen ${totalScreened} live copy-trading strategies on RoboForex and LiteFinance, throw out the martingale accounts, and publish the ${totalPublished} that survive. Methodology published in full.`,
  canonical: `${SITE}/`,
  jsonLd: [
    graph(
      ORG,
      WEBSITE,
      {
        '@type': 'CollectionPage',
        '@id': `${SITE}/#page`,
        url: `${SITE}/`,
        name: 'Copy trading rankings, screened weekly',
        isPartOf: { '@id': `${SITE}/#site` },
        dateModified: data.generatedAt,
      },
      rankingItemList({
        id: 'roboforex',
        name: `Top ${rf.ranked.length} screened RoboForex copy-trading strategies`,
        description: `${rf.screened} RoboForex strategies screened, ${rf.rejectedForMartingale} flagged as martingale, top ${rf.ranked.length} ranked by return per unit of drawdown.`,
        rows: rf.ranked,
        brokerName: 'RoboForex',
        url: '/',
      }),
      rankingItemList({
        id: 'litefinance',
        name: `Top ${lf.ranked.length} screened LiteFinance copy-trading strategies`,
        description: `${lf.screened} LiteFinance strategies screened, top ${lf.ranked.length} ranked by return per unit of drawdown.`,
        rows: lf.ranked,
        brokerName: 'LiteFinance',
        url: '/',
      })
    ),
  ],
})}
${masthead('home')}

<section class="hero">
  <div class="wrap hero__inner">
    <p class="eyebrow">Updated ${esc(updated)}</p>
    <h1>Ten strategies a week.<br>The other <em>${totalScreened - totalPublished}</em> didn't qualify.</h1>
    <p class="lede">
      Broker leaderboards sort by profit, which puts martingale accounts on top — the ones
      showing 5,000% gains right up until they return nothing. We screen every public strategy
      on RoboForex and LiteFinance against fixed rules, discard anything with that signature,
      and rank what's left by return per unit of drawdown.
    </p>
    <div class="btn-row">
      <a class="btn btn--primary" href="/rankings/">See this week's top 10 →</a>
      <a class="btn btn--ghost" href="/methodology/">How the screening works</a>${
        journal ? '\n      <a class="btn btn--ghost" href="/journal/">See the live demo journal</a>' : ''
      }
    </div>
    <dl class="hero__meta">
      <div><dt>Strategies screened</dt><dd>${totalScreened}</dd></div>
      <div><dt>Martingale-flagged</dt><dd class="neg">${totalFlagged}</dd></div>
      <div><dt>Published</dt><dd class="pos">${totalPublished}</dd></div>
    </dl>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">What we threw out</p>
    <div class="grid-2" style="align-items:start">
      <div>
        <h2>The highest number on the board is usually the trap.</h2>
        <p class="lede" style="margin-top:1.25rem">
          These are real strategies from this week's screening, sorted the way a broker's own
          leaderboard would sort them. Each one advertises a spectacular return. Each one was
          rejected, and the reason is printed next to it.
        </p>
        <p class="lede">
          A martingale account averages down into losing positions, so its equity curve climbs
          smoothly until the pyramid unwinds in a single day. We detect that shape directly from
          the published curve rather than trusting the headline yield.
        </p>
      </div>
      <div class="panel">
        <p class="eyebrow" style="margin-bottom:.5rem">Rejected · RoboForex</p>
        ${rejectionList(rf.notableRejections)}
        <p class="eyebrow" style="margin:1.75rem 0 .5rem">Rejected · LiteFinance</p>
        ${rejectionList(lf.notableRejections)}
      </div>
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">This week · RoboForex</p>
    <h2>Top ${rf.ranked.length} by return per unit of drawdown</h2>
    <p class="lede" style="margin:1.25rem 0 2.5rem">
      ${rf.screened} strategies screened · ${rf.rejectedForMartingale} martingale-flagged ·
      ${rf.eligibleCount} cleared every gate, including an all-time drawdown of ${GATES.roboforex.maxDrawdownPct}% or less.
    </p>
    ${roboforexTable(rf.ranked)}
    <div class="btn-row">
      <a class="btn btn--primary" href="${esc(LINKS.roboforexSignup())}" rel="sponsored nofollow" target="_blank">Open a RoboForex account</a>
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">This week · LiteFinance</p>
    <h2>Top ${lf.ranked.length}, scored on thinner evidence</h2>
    <p class="lede" style="margin:1.25rem 0 2rem">
      LiteFinance publishes a risk score and copier count but no drawdown figure and no trade
      count, so drawdown here is derived from the equity curve they do publish and is a
      <strong>lower bound</strong>, not an official number. The two lists are not scored on
      identical evidence and should not be compared head to head.
    </p>
    ${lfWarning}
    ${litefinanceTable(lf.ranked)}
    <div class="btn-row">
      <a class="btn btn--primary" href="${esc(LINKS.litefinanceSignup())}" rel="sponsored nofollow" target="_blank">Open a LiteFinance account</a>
    </div>
  </div>
</section>

${journal ? journalTeaser(journal) : ''}

<section class="block rule-top">
  <div class="wrap">
    <div class="grid-2" style="align-items:center">
      <div>
        <p class="eyebrow">From the author</p>
        <h3>MetaTrader tools, tested the same way</h3>
        <p class="lede" style="margin-top:1rem">
          DailyScalper is built by Allan Niñal, who also publishes Expert Advisors and indicators on the
          MQL5 Market: stop losses on every trade, signals on closed bars only, results shown with the bad
          years in. ${TOOLS.length} editions in all (MetaTrader on the MQL5 Market, TradingView on Gumroad), ${TOOLS.filter((t) => t.price === 'Free').length} of them free. Running an EA also needs MetaTrader on 24/7, which is what a
          forex VPS is for.
        </p>
        <div class="btn-row"><a class="btn btn--primary" href="/tools/">See the tools and VPS options</a></div>
      </div>
      <div>
        <a href="/tools/"><img src="/assets/tools/fxvm-ea-vps.jpg" alt="A forex VPS keeps your EAs running 24/7" width="1200" height="675" loading="lazy" style="width:100%;height:auto;border-radius:12px"></a>
      </div>
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <div class="grid-2">
      <div>
        <p class="eyebrow">Start copying</p>
        <h3>You don't need to trade</h3>
        <p class="lede" style="margin-top:1rem">
          Copy trading mirrors a chosen strategy into your own account automatically. You keep
          custody of your funds at the broker, you can stop at any time, and the trader is paid a
          performance fee out of profits — the fee percentage is listed against every strategy above.
        </p>
        <div class="btn-row"><a class="btn btn--primary" href="/rankings/">Browse the rankings</a></div>
      </div>
      <div>
        <p class="eyebrow">Or earn instead</p>
        <h3>Earn without depositing or trading</h3>
        <p class="lede" style="margin-top:1rem">
          Both brokers run partner programmes that pay a share of the spread on every trade your
          referrals make — RoboForex up to ${PARTNERS.roboforex.spreadSharePct}%, LiteFinance ${PARTNERS.litefinance.revenueShareLowPct}–${PARTNERS.litefinance.revenueSharePct}%,
          both with ${PARTNERS.roboforex.subPartnerPct}% from sub-partners. It's a second income path that doesn't require you to deposit or trade at all.
        </p>
        <div class="btn-row"><a class="btn btn--ghost" href="/partners/">How partners earn</a></div>
      </div>
    </div>
  </div>
</section>

${footer(data.generatedAt)}`;

/* --------------------------------------------------------- rankings page */

const rankingsPage = `${head({
  title: `Top 10 copy trading strategies — week of ${updated} | DailyScalper`,
  description: `This week's screened top 10 on RoboForex and LiteFinance. ${totalScreened} strategies checked, ${totalFlagged} flagged as martingale, ${totalPublished} published.`,
  canonical: `${SITE}/rankings/`,
  jsonLd: [
    graph(
      ORG,
      breadcrumbs([
        ['Home', '/'],
        ['Rankings', '/rankings/'],
      ]),
      rankingItemList({
        id: 'roboforex',
        name: `Top ${rf.ranked.length} RoboForex copy-trading strategies`,
        description: `Screened ${rf.screened} strategies; ranked by yield divided by maximum drawdown.`,
        rows: rf.ranked,
        brokerName: 'RoboForex',
        url: '/rankings/',
      }),
      rankingItemList({
        id: 'litefinance',
        name: `Top ${lf.ranked.length} LiteFinance copy-trading strategies`,
        description: `Screened ${lf.screened} strategies; drawdown derived from the published equity curve.`,
        rows: lf.ranked,
        brokerName: 'LiteFinance',
        url: '/rankings/',
      })
    ),
  ],
})}
${masthead('rankings')}

<section class="hero" style="padding-block:clamp(3rem,7vw,5rem) 2rem">
  <div class="wrap hero__inner">
    <p class="eyebrow">Week of ${esc(updated)}</p>
    <h1>This week's rankings</h1>
    ${boardNav(null)}
    <p class="lede">
      Rebuilt every Monday from the brokers' public data. Ranked by yield divided by maximum
      drawdown — return per unit of pain — after every strategy has cleared the eligibility gates.
    </p>
    <dl class="hero__meta">
      <div><dt>Screened</dt><dd>${totalScreened}</dd></div>
      <div><dt>Flagged</dt><dd class="neg">${totalFlagged}</dd></div>
      <div><dt>Eligible</dt><dd>${rf.eligibleCount + lf.eligibleCount}</dd></div>
      <div><dt>Published</dt><dd class="pos">${totalPublished}</dd></div>
    </dl>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow"><span class="tag tag--rf">RoboForex</span></p>
    <h2>Top ${rf.ranked.length} · RoboForex</h2>
    <p class="lede" style="margin:1.25rem 0 2.5rem">
      Yield is over a rolling 3-month window. Max drawdown, trade count and copier count are
      published by the broker.
      Any strategy whose all-time drawdown is over ${GATES.roboforex.maxDrawdownPct}% is left out, even if its last three months were calm.
    </p>
    ${roboforexTable(rf.ranked)}
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow"><span class="tag tag--lf">LiteFinance</span></p>
    <h2>Top ${lf.ranked.length} · LiteFinance</h2>
    <p class="lede" style="margin:1.25rem 0 2.5rem">
      Yield is all-time, so it is not comparable with the RoboForex column. Drawdown is derived
      from the published curve and shown as a lower bound.
    </p>
    ${lfWarning}
    ${litefinanceTable(lf.ranked)}
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">Rejected this week</p>
    <h2>The ones that looked best</h2>
    <div class="grid-2" style="margin-top:2rem">
      <div class="panel"><p class="eyebrow" style="margin-bottom:.5rem">RoboForex</p>${rejectionList(rf.notableRejections)}</div>
      <div class="panel"><p class="eyebrow" style="margin-bottom:.5rem">LiteFinance</p>${rejectionList(lf.notableRejections)}</div>
    </div>
  </div>
</section>

${footer(data.generatedAt)}`;

/* ------------------------------------------------------ methodology page */

const gateRow = (label, detail) =>
  `<div class="gate"><span class="gate__mark">▸</span><div class="gate__body"><strong>${label}</strong><span>${detail}</span></div></div>`;

const methodologyPage = `${head({
  title: 'How we screen copy trading strategies | DailyScalper',
  description:
    'The full ranking methodology: eligibility gates, martingale detection, scoring, data sources and known limitations.',
  canonical: `${SITE}/methodology/`,
  jsonLd: [
    graph(
      ORG,
      breadcrumbs([
        ['Home', '/'],
        ['Methodology', '/methodology/'],
      ]),
      faq([
        [
          'How are the copy trading strategies ranked?',
          `Each strategy is scored as yield divided by maximum drawdown — return per unit of drawdown — after clearing every eligibility gate. A strategy that returned 40% through a 3% decline ranks above one that returned 160% through a 40% decline.`,
        ],
        [
          'What is martingale and how is it detected?',
          `A martingale strategy adds to losing positions instead of closing them, so losses stay off the equity curve until the position is forced out. We reject a strategy when its worst period is at least ${MARTINGALE.cliffRatio}x the typical move and at least ${MARTINGALE.minCliffDropPct}% deep, or when a win rate above ${Math.round(MARTINGALE.suspiciousWinRate * 100)}% coincides with a drawdown over ${MARTINGALE.withDrawdownPct}%.`,
        ],
        [
          'Why are the RoboForex and LiteFinance lists not comparable?',
          'RoboForex publishes an official maximum drawdown, trade count and copier count over a rolling 3-month window. LiteFinance publishes an all-time return and a 1-10 risk score but no drawdown and no trade count, so drawdown there is derived from the published equity curve and is a lower bound. The two lists are scored on different evidence.',
        ],
        [
          'How is DailyScalper paid?',
          'Through broker affiliate links. The eligibility gates are mechanical and applied identically to every strategy, and the full methodology is published, but you should weigh the incentive yourself.',
        ],
        [
          'How often are the rankings updated?',
          'The screening is re-run and the site rebuilt every week from each broker\u2019s public data.',
        ],
      ])
    ),
  ],
})}
${masthead('methodology')}

<section class="hero" style="padding-block:clamp(3rem,7vw,5rem) 2rem">
  <div class="wrap hero__inner">
    <p class="eyebrow">Methodology · version ${data.methodologyVersion}</p>
    <h1>Every rule, in full</h1>
    <p class="lede">
      We have no copiers to point to and we publish no testimonials. The only thing that should
      persuade you is the method — so here it is, including what it cannot do.
    </p>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap grid-2" style="align-items:start">
    <div>
      <p class="eyebrow">Step 1 — Eligibility</p>
      <h3>RoboForex gates</h3>
      <div style="margin-top:1.25rem">
        ${gateRow(`At least ${GATES.roboforex.minTrackRecordDays} days live`, 'Shorter records are indistinguishable from luck.')}
        ${gateRow(`Max drawdown ≤ ${GATES.roboforex.maxDrawdownPct}%`, "Uses the broker's own published dd_max figure.")}
        ${gateRow(`All-time drawdown ≤ ${GATES.roboforex.maxDrawdownPct}% too`, "A calm few weeks or months can hide a deep fall earlier in the strategy's life, so the 3-month, monthly and weekly lists also check the broker's all-time figure (added 8 December 2026).")}
        ${gateRow(`At least ${GATES.roboforex.minDeals} trades`, 'A handful of wins is not a strategy.')}
        ${gateRow(`At least ${GATES.roboforex.minCopiers} copiers`, 'Someone else already has real money at stake.')}
        ${gateRow(`Yield between ${GATES.roboforex.minYieldPct}% and ${GATES.roboforex.maxYieldPct}%`, 'Above the ceiling, returns are a red flag rather than an achievement.')}
      </div>
      <h3 style="margin-top:2.5rem">LiteFinance gates</h3>
      <p class="dim" style="font-size:.88rem;margin-top:.75rem">
        Different, because LiteFinance publishes different fields.
      </p>
      <div style="margin-top:1rem">
        ${gateRow(`Broker risk score ≤ ${GATES.litefinance.maxRiskScore}/10`, "LiteFinance's own risk rating; we do not recompute it.")}
        ${gateRow(`Derived drawdown ≤ ${GATES.litefinance.maxDrawdownPct}%`, 'Calculated from the published equity curve — a lower bound, not official.')}
        ${gateRow(`At least ${GATES.litefinance.minCopiers} copiers`, 'Same test as RoboForex.')}
        ${gateRow(`At least ${GATES.litefinance.minCurvePoints} curve points`, 'Too few samples to judge otherwise.')}
        ${gateRow(`Yield up to ${GATES.litefinance.maxYieldPct}%`, 'Higher ceiling than RoboForex because this figure is all-time, not 3-month.')}
      </div>
    </div>
    <div>
      <p class="eyebrow">Step 2 — Martingale detection</p>
      <div class="panel">
        <p>
          A martingale or grid strategy adds to losing positions instead of closing them. Losses stay
          off the equity curve until the position is finally forced out, so the curve shows a long run
          of small, unusually consistent gains and then a cliff.
        </p>
        <p>We reject a strategy when either signature appears:</p>
        ${gateRow('A cliff', 'The worst single period is at least 12× the typical move and at least 8% deep — the pyramid unwinding.')}
        ${gateRow('Losses that never show', 'A 90%+ win rate combined with a 20%+ drawdown. The losses exist; they were simply averaged down until they detonated.')}
        <p style="margin-top:1.25rem" class="dim">
          This run flagged <strong class="neg">${totalFlagged}</strong> of ${totalScreened} screened strategies.
        </p>
      </div>

      <p class="eyebrow" style="margin-top:2.5rem">Step 3 — Scoring</p>
      <div class="panel">
        <p style="font-family:var(--mono);font-size:.95rem">score = yield ÷ max drawdown</p>
        <p>
          Return per unit of drawdown. A strategy that made 40% while asking you to sit through a 3%
          decline scores higher than one that made 160% through a 40% decline — because most people
          stop copying during the decline, and a copier who quits at the bottom never sees the recovery.
        </p>
        <p class="dim" style="font-size:.88rem">
          For LiteFinance the divisor is floored at 5% — its curve is sampled too sparsely to resolve
          smaller dips, and unmeasurable risk must not score as no risk.
        </p>
      </div>
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">Limitations</p>
    <h2>What this method cannot tell you</h2>
    <div class="grid-3" style="margin-top:2rem">
      <div class="panel"><h3>It is backward-looking</h3><p class="dim">Every input describes the past. A clean history is not a forecast, and a strategy can change behaviour the day after it is ranked.</p></div>
      <div class="panel"><h3>We cannot audit the brokers</h3><p class="dim">The figures are whatever RoboForex and LiteFinance publish. We check them for internal consistency, not for truth.</p></div>
      <div class="panel"><h3>Detection is not perfect</h3><p class="dim">A martingale account that has not yet blown up may show a clean curve. The screen removes the obvious cases, not every case.</p></div>
      <div class="panel"><h3>The two lists differ</h3><p class="dim">Different fields, different windows, different gates. Rank 1 on one board is not equivalent to rank 1 on the other.</p></div>
      <div class="panel"><h3>The pool is limited</h3><p class="dim">LiteFinance exposes roughly ${lf.screened} strategies publicly. We can only rank what is published without a login.</p></div>
      <div class="panel"><h3>We are paid by referral</h3><p class="dim">Affiliate links fund the site. The gates are mechanical and identical for every strategy, but you should weigh the incentive yourself.</p></div>
    </div>
  </div>
</section>

${footer(data.generatedAt)}`;

/* --------------------------------------------------------- partners page */

const RFP = PARTNERS.roboforex;
const LFP = PARTNERS.litefinance;
/** $50, $8.80, $1,500 — cents shown only when there are any. */
const money = (n) => {
  const dp = Number.isInteger(n) ? 0 : 2;
  return `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}`;
};

// Worked examples: arithmetic on the brokers' own published rates, nothing more.
const EXAMPLES = {
  rfLots: 10,
  lfLots: 10,
  copyProfit: 1000,
  copyTraderPct: 20,
  copyPartnerPct: 30,
  cpsReferrals: 5,
};
const ex = {
  rf: EXAMPLES.rfLots * RFP.perLot.XAUUSD,
  lfLow: EXAMPLES.lfLots * LFP.eurusdCompanyProfitPerLot * (LFP.revenueShareLowPct / 100),
  lfHigh: EXAMPLES.lfLots * LFP.eurusdCompanyProfitPerLot * (LFP.revenueSharePct / 100),
  copy: EXAMPLES.copyProfit * (EXAMPLES.copyTraderPct / 100) * (EXAMPLES.copyPartnerPct / 100),
  cps: EXAMPLES.cpsReferrals * LFP.cpsUsd,
};

const partnerFaq = [
  [
    'Do I need to deposit or trade to become a partner?',
    `No deposit or trading requirement appears on either broker's partner pages. You register, open a partner account and share your link. LiteFinance asks you to verify your client profile (ID and proof of address) before your referral link appears.`,
  ],
  [
    'What exactly am I paid for?',
    `For the trading of the people you refer. RoboForex pays up to ${RFP.spreadSharePct}% of the spread on their closed trades and ${RFP.swapSharePct}% of the swap on their open positions. LiteFinance pays ${LFP.revenueShareLowPct}–${LFP.revenueSharePct}% of its profit from their trades, or a flat ${money(LFP.cpsUsd)} per qualifying referral on its CPS plan. If your referrals do not trade, you earn nothing.`,
  ],
  [
    'Can I earn from copy trading without being a trader?',
    `Yes. On RoboForex, a partner whose referral copies a strategy receives a share of that strategy's performance fee: investor profit × trader's fee × partner's share. The trader pays it, not the investor on top. LiteFinance describes the same idea: you earn part of a trader's profit when your referral copies a trader who has set a partner percentage.`,
  ],
  [
    'What are sub-partners?',
    `People you refer who become partners themselves. Both brokers pay you ${RFP.subPartnerPct}% of what your sub-partners earn, on top of your own referrals.`,
  ],
  [
    'Can I refer myself or my family?',
    `No. LiteFinance states that neither a partner nor relatives or affiliated entities may act as a referral. Treat the same as true everywhere: self-referral is the fastest way to have a partner account closed.`,
  ],
  [
    'Which accounts count on RoboForex?',
    `RoboForex states that partner commission is calculated on ${RFP.countedAccounts}. Its partner pages do not mention cent (ProCent) accounts, so confirm in the partner cabinet before steering referrals to them.`,
  ],
];

const partnersPage = `${head({
  title: 'Earn without depositing: RoboForex and LiteFinance partner programmes | DailyScalper',
  description: `How to earn from forex without depositing or trading: refer traders and copiers to RoboForex (up to ${RFP.spreadSharePct}% of spread) or LiteFinance (${LFP.revenueShareLowPct}–${LFP.revenueSharePct}% revenue share or ${money(LFP.cpsUsd)} per referral). Steps, worked examples, rules and sources.`,
  canonical: `${SITE}/partners/`,
  jsonLd: [
    graph(
      ORG,
      breadcrumbs([
        ['Home', '/'],
        ['Partners', '/partners/'],
      ]),
      faq(partnerFaq)
    ),
  ],
})}
${masthead('partners')}

<section class="hero" style="padding-block:clamp(3rem,7vw,5rem) 2rem">
  <div class="wrap hero__inner">
    <p class="eyebrow">Second income path</p>
    <h1>Earn without depositing or <em>trading</em></h1>
    <p class="lede">
      Copying a strategy is the main way to use this site, and it needs money in an account. This is the other
      way: become a broker partner and get paid a share of what the people you refer generate. Neither broker asks
      a partner to fund an account or place a trade.
    </p>
    <dl class="hero__meta">
      <div><dt>RoboForex spread share</dt><dd>up to ${RFP.spreadSharePct}%</dd></div>
      <div><dt>LiteFinance revenue share</dt><dd>${LFP.revenueShareLowPct}–${LFP.revenueSharePct}%</dd></div>
      <div><dt>From sub-partners</dt><dd>${RFP.subPartnerPct}%</dd></div>
      <div><dt>Deposit needed</dt><dd class="pos">$0</dd></div>
    </dl>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">How it works</p>
    <h2>Four steps, no deposit</h2>
    <div class="grid-4" style="margin-top:2rem">
      ${[
        ['1 · Register as a partner', 'Open a free partner account with the broker. LiteFinance also asks you to verify your profile with ID and proof of address before your link appears.'],
        ['2 · Get your links', 'The partner cabinet gives you a referral link, plus a separate link for each copy-trading strategy on RoboForex. LiteFinance adds banners, landing pages and a partner app.'],
        ['3 · Share them honestly', 'Write, post or explain trading to people who already want to trade or copy. Every person who signs up through your link is tied to you.'],
        ['4 · Get paid on their activity', 'When your referrals trade, or copy a strategy that profits, the broker credits you a share. You never touch their money and they pay nothing extra.'],
      ]
        .map(([t, d]) => `<div class="panel"><h3>${t}</h3><p style="margin:.75rem 0 0;color:var(--text-dim)">${d}</p></div>`)
        .join('')}
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">Ways to earn</p>
    <h2>What you can be paid for</h2>
    <div class="grid-3" style="margin-top:2rem">
      <div class="panel">
        <p class="eyebrow">Trading referrals</p>
        <h3>A share of spread and swap</h3>
        <p style="margin:.75rem 0 0;color:var(--text-dim)">
          RoboForex pays up to ${RFP.spreadSharePct}% of the spread on your referrals' closed trades — about
          ${money(RFP.perLot.XAUUSD)} per lot of gold or EURUSD — and ${RFP.swapSharePct}% of the swap on positions they hold
          overnight. LiteFinance pays ${LFP.revenueSharePct}% of its profit from their trades once they trade
          ${LFP.tierLots}+ lots or deposit ${money(LFP.tierDepositUsd)}+ in a month, ${LFP.revenueShareLowPct}% below that.
        </p>
      </div>
      <div class="panel">
        <p class="eyebrow">Copy-trading referrals</p>
        <h3>A share of the trader's fee</h3>
        <p style="margin:.75rem 0 0;color:var(--text-dim)">
          Refer someone who copies a strategy, and when that strategy earns its performance fee you receive part of
          it. On RoboForex: investor profit × trader's fee (${RFP.copyTraderFeePct[0]}–${RFP.copyTraderFeePct.at(-1)}%) ×
          partner share (${RFP.copyPartnerPct[0]}–${RFP.copyPartnerPct.at(-1)}%), paid by the trader, credited as soon as the
          trader is paid.
        </p>
      </div>
      <div class="panel">
        <p class="eyebrow">Per sign-up · and partners of partners</p>
        <h3>Flat fees and sub-partners</h3>
        <p style="margin:.75rem 0 0;color:var(--text-dim)">
          LiteFinance's CPS plan pays ${money(LFP.cpsUsd)} per referral who deposits ${money(LFP.cpsMinDepositUsd)}+ and then
          makes ${LFP.cpsTrades} trades totalling ${LFP.cpsLots}+ lots. On both brokers, anyone you refer who becomes a
          partner is your sub-partner, and you earn ${RFP.subPartnerPct}% of what they earn.
        </p>
      </div>
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">Side by side</p>
    <h2>The two programmes compared</h2>
    <div class="table-scroll table-text" style="margin-top:2rem">
    <table class="ledger">
      <thead><tr><th>Term</th><th style="text-align:left">RoboForex</th><th style="text-align:left">LiteFinance</th></tr></thead>
      <tbody>
        <tr><td style="text-align:left">Deposit to join</td><td style="text-align:left">None stated</td><td style="text-align:left">None stated; profile verification required</td></tr>
        <tr><td style="text-align:left">Revenue share</td><td style="text-align:left">Up to ${RFP.spreadSharePct}% of spread</td><td style="text-align:left">${LFP.revenueSharePct}% of broker profit (${LFP.revenueShareLowPct}% under ${LFP.tierLots} lots and ${money(LFP.tierDepositUsd)} a month)</td></tr>
        <tr><td style="text-align:left">Swap share</td><td style="text-align:left">${RFP.swapSharePct}% on open positions</td><td style="text-align:left" class="dim">Not published</td></tr>
        <tr><td style="text-align:left">Per lot</td><td style="text-align:left">${money(RFP.perLot.XAUUSD)} XAUUSD · ${money(RFP.perLot.EURUSD)} EURUSD · ${money(RFP.perLot.GBPUSD)} GBPUSD</td><td style="text-align:left">${LFP.revenueSharePct}% of ~${money(LFP.eurusdCompanyProfitPerLot)} on EURUSD (its example)</td></tr>
        <tr><td style="text-align:left">Flat fee per referral</td><td style="text-align:left" class="dim">Not offered</td><td style="text-align:left">${money(LFP.cpsUsd)} (CPS plan)</td></tr>
        <tr><td style="text-align:left">Copy trading</td><td style="text-align:left">Share of the trader's fee, set per strategy</td><td style="text-align:left">Share of a copied trader's profit, if the trader sets one</td></tr>
        <tr><td style="text-align:left">Sub-partners</td><td style="text-align:left">${RFP.subPartnerPct}%</td><td style="text-align:left">${LFP.subPartnerPct}%</td></tr>
        <tr><td style="text-align:left">Accounts counted</td><td style="text-align:left">${RFP.countedAccounts}</td><td style="text-align:left">Classic, ECN and Cent</td></tr>
        <tr><td style="text-align:left">Payouts</td><td style="text-align:left">Copy-trading share credited when the trader is paid</td><td style="text-align:left">Daily; automatic withdrawals up to ${money(LFP.autoWithdrawUsdPerDay)} a day</td></tr>
        <tr><td style="text-align:left">Tools</td><td style="text-align:left">Referral and per-strategy links, real-time dashboard, loyalty rewards</td><td style="text-align:left">Links, banners, landing pages, partner app, campaign stats</td></tr>
      </tbody>
    </table>
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">Worked examples</p>
    <h2>What the published rates add up to</h2>
    <p class="lede" style="margin:1rem 0 2rem">Arithmetic on each broker's own figures for one month — not a forecast. Real results depend entirely on how much your referrals trade, and most months most referrals trade little.</p>
    <div class="grid-4">
      ${[
        [`RoboForex · ${EXAMPLES.rfLots} lots of gold`, `${EXAMPLES.rfLots} lots × ${money(RFP.perLot.XAUUSD)}`, money(ex.rf)],
        [`LiteFinance · ${EXAMPLES.lfLots} lots of EURUSD`, `${EXAMPLES.lfLots} × ${money(LFP.eurusdCompanyProfitPerLot)} × ${LFP.revenueShareLowPct}% (small month) or ${LFP.revenueSharePct}%`, `${money(ex.lfLow)} – ${money(ex.lfHigh)}`],
        [`Copy trading · ${money(EXAMPLES.copyProfit)} investor profit`, `${money(EXAMPLES.copyProfit)} × ${EXAMPLES.copyTraderPct}% trader fee × ${EXAMPLES.copyPartnerPct}% partner share`, money(ex.copy)],
        [`LiteFinance CPS · ${EXAMPLES.cpsReferrals} qualifying referrals`, `${EXAMPLES.cpsReferrals} × ${money(LFP.cpsUsd)}`, money(ex.cps)],
      ]
        .map(([t, how, total]) => `<div class="panel"><p class="eyebrow">${t}</p><h3 class="num">${total}</h3><p class="trader-sub" style="margin-top:.5rem">${how}</p></div>`)
        .join('')}
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">Before you start</p>
    <h2>Rules and honest limits</h2>
    <div style="margin-top:2rem">
      ${gateRow('No self-referral', 'You, your relatives and your own companies cannot be your referrals. LiteFinance says so outright; assume every broker enforces it.')}
      ${gateRow('Country restrictions', 'RoboForex and its partners do not target clients in the EU/EEA/UK, the USA, Canada, Japan, Australia and other listed countries; LiteFinance does not serve the EEA, USA, Israel, Russia and others. Check where your audience lives.')}
      ${gateRow('Which accounts pay', `RoboForex calculates partner commission on ${RFP.countedAccounts}. LiteFinance counts Classic, ECN and Cent. Hedged positions can reduce LiteFinance commission.`)}
      ${gateRow('Earnings follow their trading', 'No trades, no income. Rates are “up to”, can differ by region and can change without notice; confirm them in the partner cabinet.')}
      ${gateRow('The conflict of interest', 'You are paid when people trade, and most retail traders lose money. Recommend only what you would use yourself, show the risks, and never promise returns.')}
    </div>
  </div>
</section>

<section class="block rule-top" id="faq">
  <div class="wrap">
    <p class="eyebrow">Questions</p>
    <h2>Partner FAQ</h2>
    <div style="margin-top:2rem">
      ${partnerFaq
        .map(([q, a]) => `<details class="panel faq"><summary><h3>${esc(q)}</h3></summary><p style="margin:1rem 0 0;color:var(--text-dim)">${esc(a)}</p></details>`)
        .join('')}
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <p class="eyebrow">Join</p>
    <h2>Open a partner account</h2>
    <div class="btn-row">
      <a class="btn btn--primary" href="${esc(LINKS.roboforexPartner())}" rel="sponsored nofollow" target="_blank">RoboForex partner programme</a>
      <a class="btn btn--ghost" href="${esc(LINKS.roboforexCopyPartner())}" rel="sponsored nofollow" target="_blank">RoboForex copy-trading partners</a>
      <a class="btn btn--ghost" href="${esc(LINKS.litefinancePartner())}" rel="sponsored nofollow" target="_blank">LiteFinance partner programme</a>
    </div>
    <p class="risk-note" style="margin-top:2.5rem">
      <strong>Sources, checked ${esc(PARTNERS.checked)}.</strong>
      RoboForex: ${RFP.sources.map((u) => `<a href="${esc(LINKS.roboforexPage(u))}" rel="sponsored nofollow" target="_blank">${esc(u.replace('https://', ''))}</a>`).join(' · ')}.
      LiteFinance: ${LFP.sources.map((u) => `<a href="${esc(u + (AFFILIATE.litefinanceUid ? `?uid=${AFFILIATE.litefinanceUid}` : ''))}" rel="sponsored nofollow" target="_blank">${esc(u.replace('https://', ''))}</a>`).join(' · ')}.
      Examples are arithmetic on these published rates. These are affiliate links: if you join through them, the
      author may earn as your upline partner, at no cost to you.
    </p>
  </div>
</section>

${footer(data.generatedAt)}`;

/* ------------------------------------------------------------ tools page */

const products = await loadProducts();
console.log(`  catalogue: ${TOOLS.length} products from ${CATALOG_SOURCE}`);
const nFree = TOOLS.filter((t) => t.price === 'Free').length;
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
          <label class="cat-opt"><input type="radio" name="price" value="free"> Free <span class="dim">(${nFree})</span></label>
          <label class="cat-opt"><input type="radio" name="price" value="paid"> Paid <span class="dim">(${TOOLS.length - nFree})</span></label>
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



const author = data.author;
const authorSection = !author
  ? ''
  : `
<section class="block rule-top" id="strategy">
  <div class="wrap">
    <p class="eyebrow">The author's own strategy · shown for transparency</p>
    <h2>${esc(author.strategy || author.trader)}, screened like everyone else</h2>
    <p class="lede" style="margin:1.25rem 0 2rem">
      This is the author's own public RoboForex strategy. It is <strong>not</strong> in the rankings and is not
      recommended by them: it goes through exactly the same gates and martingale check as every other strategy,
      and the result is printed below as the screening produced it on ${esc(updated)}.
    </p>
    <div class="grid-2" style="align-items:start">
      <div class="panel">
        <div class="table-scroll">
        <table class="ledger">
          <tbody>
            <tr><td style="text-align:left">Yield, rolling 3 months</td><td>${fmt(author.yieldPct, 2, '%')}</td></tr>
            <tr><td style="text-align:left">Max drawdown (broker-published)</td><td class="neg">${fmt(author.drawdownPct, 2, '%')}</td></tr>
            <tr><td style="text-align:left">Track record</td><td>${int(author.trackDays)} days</td></tr>
            <tr><td style="text-align:left">Trades</td><td>${int(author.trades)}</td></tr>
            <tr><td style="text-align:left">Copiers</td><td>${int(author.copiers)}</td></tr>
            <tr><td style="text-align:left">Leverage</td><td>${author.leverage ? '1:' + esc(author.leverage) : '<span class="dim">—</span>'}</td></tr>
            <tr><td style="text-align:left">Performance fee</td><td>${fmt(author.commissionPct, 0, '%')}</td></tr>
          </tbody>
        </table>
        </div>
      </div>
      <div>
        ${
          author.eligible
            ? `<p class="tag">Passes every gate</p><p class="lede" style="margin-top:1rem">It clears every eligibility gate and the martingale check; whether it reaches the top 10 depends on its score against the others.</p>`
            : `<p class="tag tag--warn">Does not pass this site's gates</p>
        <ul class="reject-list" style="margin-top:1rem">${author.rejections.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        <p class="lede" style="margin-top:1rem">By the rules this site applies to every strategy, it would not be published. High returns with a drawdown of this size are exactly the pattern the homepage warns about.</p>`
        }
        <div class="btn-row">
          <a class="btn btn--ghost" href="${esc(LINKS.roboforexStrategy(author.sourceId, author.login))}" rel="sponsored nofollow" target="_blank">View it on RoboForex</a>
        </div>
      </div>
    </div>
    <p class="risk-note" style="margin-top:2rem">
      A short, high-drawdown track record says very little about the future, and copying it can lose the whole
      amount copied. The link is an affiliate link. Never copy with money you cannot afford to lose.
    </p>
  </div>
</section>`;

const toolsPage = `${head({
  title: 'MetaTrader tools and forex VPS from the author | DailyScalper',
  description:
    `${TOOLS.length} editions by the author of DailyScalper (${nPlat('MT5') + nPlat('MT4')} MetaTrader on the MQL5 Market, ${nPlat('TV')} TradingView on Gumroad), ${nFree} free: indicators, scanners and paid Expert Advisors, plus forex VPS options.`,
  canonical: `${SITE}/tools/`,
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
      The same rule this site applies to copy-trading strategies applies to these: show the risk, show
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
    <h2>${TOOLS.length} editions, ${nFree} of them free</h2>
    <p class="dim">${nPlat('MT5')} MetaTrader 5 and ${nPlat('MT4')} MetaTrader 4 editions on the MQL5 Market, ${nPlat('TV')} TradingView scripts on Gumroad. Expert Advisors are paid; the free ones are indicators and utilities.</p>${catalogFilters}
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
${authorSection}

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
          MetaTrader. RoboForex also offers a <a href="${esc(LINKS.roboforexFreeVps())}" rel="sponsored nofollow" target="_blank">free VPS</a>
          to clients who meet its conditions; read them on its page first.
        </p>
        <div class="btn-row">
          <a class="btn btn--primary" href="${esc(LINKS.fxvm())}" rel="sponsored nofollow" target="_blank">FXVM forex VPS</a>
          <a class="btn btn--ghost" href="${esc(LINKS.roboforexFreeVps())}" rel="sponsored nofollow" target="_blank">RoboForex free VPS</a>
        </div>
      </div>
      <div>
        <a href="${esc(LINKS.fxvm())}" rel="sponsored nofollow" target="_blank"><img src="/assets/tools/fxvm-ea-vps.jpg" alt="FXVM forex VPS: your EAs always working" width="1200" height="675" loading="lazy" style="width:100%;height:auto;border-radius:12px"></a>
      </div>
    </div>
    <p class="risk-note" style="margin-top:2rem">
      FXVM and RoboForex links are affiliate links: if you sign up through them we may earn a commission,
      at no extra cost to you. Check the plan, location and price against your broker before you buy.
    </p>
  </div>
</section>

${footer(data.generatedAt)}`;

/* ------------------------------------------------------------------- 404 */

const notFoundPage = `${head({
  title: 'Page not found | DailyScalper',
  description: 'That page does not exist. Jump to this week’s screened copy-trading rankings.',
  canonical: `${SITE}/404.html`,
})}
${masthead()}
<section class="hero">
  <div class="wrap hero__inner">
    <p class="eyebrow">Error 404</p>
    <h1>This page isn't in the ledger.</h1>
    <p class="lede">The link may be stale — the site was restructured around the weekly rankings.</p>
    <div class="btn-row">
      <a class="btn btn--primary" href="/rankings/">This week's top 10</a>
      <a class="btn btn--ghost" href="/">Home</a>
    </div>
  </div>
</section>
${footer(data.generatedAt)}`;

/* ------------------------------------------------------- period board pages */

// Function declaration, not a const: the rankings page template literal above
// is evaluated before this point in the module and would otherwise hit the TDZ.
function boardNav(activeKey) {
  return `<nav class="board-nav" aria-label="Ranking period">
    <a href="/rankings/"${activeKey === null ? ' aria-current="page"' : ''}>3-month <span>flagship</span></a>
    ${BOARDS.map(
      (b) =>
        `<a href="${b.slug}"${activeKey === b.key ? ' aria-current="page"' : ''}>${b.label}</a>`
    ).join('')}
  </nav>`;
}

const movementRow = (e) => {
  const arrow =
    e.isNew || e.rankDelta === null
      ? '<span class="tag">new</span>'
      : e.rankDelta > 0
        ? `<span class="pos">▲ ${e.rankDelta}</span>`
        : e.rankDelta < 0
          ? `<span class="neg">▼ ${Math.abs(e.rankDelta)}</span>`
          : '<span class="dim">—</span>';
  const yd =
    e.yieldDelta === null
      ? '<span class="dim">—</span>'
      : `<span class="${e.yieldDelta >= 0 ? 'pos' : 'neg'}">${e.yieldDelta >= 0 ? '+' : ''}${e.yieldDelta}%</span>`;
  return `<tr>
    <td class="rank">${e.rank}</td>
    <td><div class="trader-name">${esc(e.strategy || e.trader)}</div>
        <div class="trader-sub">${e.broker === 'roboforex' ? 'RoboForex' : 'LiteFinance'}</div></td>
    <td>${arrow}</td>
    <td>${fmt(e.yieldPct, 1, '%')}</td>
    <td>${yd}</td>
  </tr>`;
};

function dailyBody() {
  const d = data.daily ?? { since: null, entries: [] };
  if (!d.since || !d.entries.length) {
    return `<div class="panel">
      <h3>Tracking starts today</h3>
      <p class="lede" style="margin-top:1rem">
        Neither RoboForex nor LiteFinance publishes a one-day return window, so a daily board
        cannot be taken from their data. This one is built from our own dated snapshots instead:
        each run records where every screened strategy stood, and this page reports what moved
        since the previous run.
      </p>
      <p class="lede">
        The first snapshot was taken on <strong>${esc(data.generatedAt.slice(0, 10))}</strong>.
        There is nothing to compare it against yet, so this board stays empty until the next run.
        We would rather show you nothing than invent a number.
      </p>
      <div class="btn-row"><a class="btn btn--primary" href="/rankings/">See the 3-month rankings</a></div>
    </div>`;
  }
  return `
  <p class="lede" style="margin:1.25rem 0 2.5rem">
    Movement since <strong>${esc(d.since)}</strong>. Rank change is against our own snapshot of
    that date, not a figure either broker publishes.
  </p>
  <div class="table-scroll">
  <table class="ledger">
    <thead><tr><th></th><th>Strategy</th><th>Rank move</th><th>Yield</th><th>Yield change</th></tr></thead>
    <tbody>${d.entries.map(movementRow).join('')}</tbody>
  </table>
  </div>`;
}

function boardPage(board) {
  const b = data.boards?.[board.key];
  const isDaily = board.source === 'snapshot';
  const rfRows = b?.roboforex?.ranked ?? [];
  const lfRows = b?.litefinance?.ranked ?? [];

  const body = isDaily
    ? dailyBody()
    : !rfRows.length
      ? `<div class="panel"><h3>This board did not build</h3><p class="lede" style="margin-top:1rem">The last run could not fetch the ${esc(board.label.toLowerCase())} window from RoboForex, so nothing is published here rather than showing stale figures.</p></div>`
      : `
    <p class="lede" style="margin:1.25rem 0 2.5rem">
      ${b.roboforex.screened} strategies screened · ${b.roboforex.rejectedForMartingale} martingale-flagged ·
      ${b.roboforex.eligibleCount} cleared every gate${board.allTimeDrawdownGate ? `, including an all-time drawdown of ${GATES.roboforex.maxDrawdownPct}% or less` : ''}. ${esc(board.rankLabel)}.
    </p>
    ${roboforexTable(rfRows, board.yieldLabel)}
    ${
      lfRows.length
        ? `<h2 style="margin-top:4rem">Top ${lfRows.length} · LiteFinance</h2>
    <p class="lede" style="margin:1.25rem 0 2.5rem">
      LiteFinance publishes no period filter at all — every window returns the same board — so these
      are all-time figures and belong on this page only. Drawdown is derived from the published
      curve and is a lower bound.
    </p>
    ${litefinanceTable(lfRows)}`
        : `<p class="risk-note" style="margin-top:2.5rem">
      LiteFinance is absent from this board on purpose. It exposes no period parameter, so the only
      figure it publishes is all-time — putting it here would mean labelling an all-time return as a
      ${esc(board.label.toLowerCase())} one.
    </p>`
    }`;

  const ld = [
    graph(
      ORG,
      breadcrumbs([
        ['Home', '/'],
        ['Rankings', '/rankings/'],
        [board.label, board.slug],
      ]),
      ...(rfRows.length
        ? [
            rankingItemList({
              id: 'roboforex',
              name: `${board.label} top ${rfRows.length} RoboForex copy-trading strategies`,
              description: board.rankLabel,
              rows: rfRows,
              brokerName: 'RoboForex',
              url: board.slug,
            }),
          ]
        : []),
      ...(lfRows.length
        ? [
            rankingItemList({
              id: 'litefinance',
              name: `All-time top ${lfRows.length} LiteFinance copy-trading strategies`,
              description: 'Ranked on all-time return per unit of derived drawdown.',
              rows: lfRows,
              brokerName: 'LiteFinance',
              url: board.slug,
            }),
          ]
        : [])
    ),
  ];

  return `${head({
    title: `${board.label} copy trading rankings | DailyScalper`,
    description: isDaily
      ? 'Day-over-day movement in the screened copy-trading rankings, measured from our own dated snapshots. Neither broker publishes a daily return window.'
      : `${board.label} top ${rfRows.length} screened copy-trading strategies on RoboForex, ranked by return per unit of drawdown. ${board.rankLabel}.`,
    canonical: `${SITE}${board.slug}`,
    jsonLd: ld,
  })}
${masthead('rankings')}

<section class="hero" style="padding-block:clamp(3rem,7vw,5rem) 2rem">
  <div class="wrap hero__inner">
    <p class="eyebrow">Rankings · ${esc(board.label)}</p>
    <h1>${esc(board.label)} rankings</h1>
    ${boardNav(board.key)}
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    ${body}
    ${
      isDaily
        ? ''
        : `<div class="btn-row"><a class="btn btn--primary" href="${esc(LINKS.roboforexSignup())}" rel="sponsored nofollow" target="_blank">Open a RoboForex account</a></div>`
    }
  </div>
</section>

${footer(data.generatedAt)}`;
}

/* ------------------------------------------------------------------ write */

async function emit(path, html) {
  const dir = path.split('/').slice(0, -1).join('/');
  if (dir) await mkdir(dir, { recursive: true });
  const out = path.endsWith('.html') ? stackTables(html) : html;
  await writeFile(path, out);
  console.log(`  wrote ${path} (${(out.length / 1024).toFixed(1)} KB)`);
}

for (const p of setups.pages) await emit(p.path, p.html); // index.html, /setups/, /setups/<slug>/
void indexPage; // the old rankings home, kept in the source for reference
await emit('rankings/index.html', rankingsPage);
await emit('methodology/index.html', methodologyPage);
await emit('partners/index.html', partnersPage);
await emit('tools/index.html', toolsPage);
const toolPages = productPages(products, { SITE, ORG, PERSON, graph, breadcrumbs, generatedAt: data.generatedAt });
for (const p of toolPages) await emit(p.path, p.html);
for (const p of retiredPages({ SITE, ORG, graph, breadcrumbs })) await emit(p.path, p.html);  // noindex stubs for the removed free EAs, not in the sitemap
const guides = guidePages({ SITE, ORG, graph, breadcrumbs, generatedAt: data.generatedAt });
for (const p of guides) await emit(p.path, p.html);
const course = coursePages({ SITE, ORG, graph, breadcrumbs, generatedAt: data.generatedAt });
for (const p of course.pages) await emit(p.path, p.html);
await emit('404.html', notFoundPage);
if (journal) await emit('journal/index.html', journalPage(journal, journalNotes));

for (const board of BOARDS) {
  await emit(`${board.slug.slice(1)}index.html`, boardPage(board));
}

/* --------------------------------------------------- sitemap + llms.txt */

// The blog was removed on 7 Dec 2026 (Allan: "let us remove the /blog"); blog/ holds redirect stubs only.

const generated = [
  ...setups.sitemap,
  { url: '/rankings/', freq: 'weekly', priority: '0.9' },
  ...(journal ? [{ url: '/journal/', freq: 'hourly', priority: '0.8', lastmod: journal.syncedAt }] : []),
  { url: '/methodology/', freq: 'monthly', priority: '0.7' },
  { url: '/partners/', freq: 'monthly', priority: '0.6' },
  { url: '/tools/', freq: 'monthly', priority: '0.6' },
  ...toolPages.map((p) => ({ url: p.url, freq: 'monthly', priority: '0.5', lastmod: p.lastmod })),
  ...guides.map((p) => ({ url: p.url, freq: 'monthly', priority: p.url === '/guides/' ? '0.7' : '0.6' })),
  { url: '/course/', freq: 'daily', priority: '0.9' },
  ...course.pages.filter((p) => p.out).map((p) => ({ url: p.url, freq: 'monthly', priority: '0.7', lastmod: p.lastmod })),
  ...BOARDS.map((b) => ({ url: b.slug, freq: b.key === 'daily' ? 'daily' : 'weekly', priority: '0.8' })),
];

await emit(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${generated
  .map(
    (u) =>
      `  <url><loc>${SITE}${u.url}</loc><lastmod>${(u.lastmod ?? data.generatedAt).slice(
        0,
        10
      )}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}
</urlset>
`
);

/**
 * llms.txt — the curated entry point for AI answer engines. Same facts as the
 * pages, but stated once, in order, without the markup they would otherwise
 * have to strip. Crucially it states the limitations too: an engine that quotes
 * the rankings should also be able to quote what they do not prove.
 */
const llms = `# DailyScalper

> Independent weekly screening of public copy-trading strategies on RoboForex and
> LiteFinance. ${totalScreened} strategies screened, ${totalFlagged} flagged as martingale,
> ${totalPublished} published. Last updated ${data.generatedAt.slice(0, 10)}.

DailyScalper ranks copy-trading strategies by return per unit of drawdown
(yield divided by maximum drawdown) rather than by headline profit, because
broker leaderboards sorted by profit place martingale accounts at the top.

## Method

- Eligibility gates, RoboForex: at least ${GATES.roboforex.minTrackRecordDays} days live,
  max drawdown at or below ${GATES.roboforex.maxDrawdownPct}%, at least ${GATES.roboforex.minDeals} trades,
  at least ${GATES.roboforex.minCopiers} copiers, yield between ${GATES.roboforex.minYieldPct}% and ${GATES.roboforex.maxYieldPct}%.
- Eligibility gates, LiteFinance: broker risk score at or below ${GATES.litefinance.maxRiskScore}/10,
  derived drawdown at or below ${GATES.litefinance.maxDrawdownPct}%, at least ${GATES.litefinance.minCopiers} copiers,
  at least ${GATES.litefinance.minCurvePoints} curve points.
- Martingale rejection: a worst period at least ${MARTINGALE.cliffRatio}x the typical move and at least
  ${MARTINGALE.minCliffDropPct}% deep, or a win rate above ${Math.round(MARTINGALE.suspiciousWinRate * 100)}% alongside a drawdown over ${MARTINGALE.withDrawdownPct}%.
- Score: yield divided by maximum drawdown. For LiteFinance the divisor is floored
  at 5% because its published curve is too sparse to resolve smaller dips.

## Current rankings

### RoboForex (yield over a rolling 3-month window, broker-published drawdown)
${rf.ranked
  .map(
    (r) =>
      `${r.rank}. ${r.strategy || r.trader} — yield ${r.yieldPct}%, max drawdown ${r.drawdownPct}%, ${r.trades} trades, ${r.copiers} copiers, score ${r.score}`
  )
  .join('\n')}

### LiteFinance (yield all-time, drawdown derived from the published curve, lower bound)
${lf.ranked
  .map(
    (r) =>
      `${r.rank}. ${r.trader} — yield ${r.yieldPct}%, drawdown at least ${r.drawdownPct}%, risk ${r.riskScore}/10, ${r.copiers} copiers, score ${r.score}`
  )
  .join('\n')}

## Limitations (please quote these alongside the rankings)

- Every input is backward-looking. A clean history is not a forecast.
- Figures are whatever the brokers publish; we check internal consistency, not truth.
- Martingale detection removes obvious cases, not every case.
- The two broker lists use different fields, windows and gates and are NOT comparable.
- LiteFinance exposes only about ${lf.screened} strategies publicly.
- The site is funded by broker and VPS affiliate links. Gates are mechanical and identical
  for every strategy, but the incentive exists and should be weighed.
- Most retail traders lose money. Copy trading does not remove that risk.

## Pages

- [Rankings](${SITE}/rankings/): the current screened top 10 for both brokers.
- [Methodology](${SITE}/methodology/): every gate, threshold and known limitation.${
  journal
    ? `
- [Journal](${SITE}/journal/): the author's RoboForex MT5 demo account (amounts in US dollars),
  synced hourly from the terminal: daily P&L calendar, performance and risk statistics and every trade.`
    : ''
}
- [Partners](${SITE}/partners/): RoboForex and LiteFinance affiliate programmes compared.
- [Tools](${SITE}/tools/): the author's own MetaTrader Expert Advisors, indicators and utilities on the MQL5 Market
  and TradingView scripts on Gumroad (${TOOLS.length}, ${TOOLS.filter((t) => t.price === 'Free').length} free, filterable by platform, type, price
  and indicator category; details at ${LINKS.authorTools()}; data ${CATALOG_SOURCE.startsWith('http') ? CATALOG_SOURCE : 'https://www.allanninal.dev/mql5/catalog.json'}) and forex VPS options.
  The page also shows the author's own RoboForex strategy, screened with the same gates; it is never ranked by hand${
    data.author ? (data.author.eligible ? ' (it currently passes every gate)' : ` and currently fails: ${data.author.rejections.join(', ')}`) : ''
  }.
- [Free course](${SITE}/course/): 28 short video lessons on trading gold and forex (risk, price action, indicators tested on gold 2015–2026, psychology, automation), one a day from 15 Dec 2026:
${course.lessons.map((l) => `  - [Lesson ${l.n}: ${l.title}](${SITE}${l.url})`).join('\n')}
- [Guides](${SITE}/guides/): step-by-step how-tos with phone screenshots:
${GUIDES.map((g) => `  - [${g.short}](${SITE}/guides/${g.slug}/): ${g.lead}`).join('\n')}
`;
await emit('llms.txt', llms);


console.log('Build complete.');
