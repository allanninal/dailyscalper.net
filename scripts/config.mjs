/**
 * Single source of truth for affiliate links and ranking rules.
 * Change values here — nothing else in the codebase hardcodes them.
 */

export const AFFILIATE = {
  // RoboForex partner code, appended as ?a=<code>
  roboforex: 'vbes',

  // LiteFinance partner id, appended as ?uid=<id>.
  litefinanceUid: '135262069',

  // FXVM forex VPS affiliate id, appended as ?aff=<id> (10% of payments).
  fxvm: '30702',
};

// Where to follow the setups (7 Dec 2026). Every post goes to all of them.
export const SOCIAL = [
  ['YouTube', 'https://www.youtube.com/@dailyscalperfx', '@dailyscalperfx', 'Step-by-step setup videos'],
  ['Facebook', 'https://www.facebook.com/61582503606992', 'Daily Scalper', 'Setups first, live status in the comments'],
  ['Facebook group', 'https://www.facebook.com/groups/1856560345417571/', 'Daily Scalper group', 'Ask questions, share charts'],
  ['Instagram', 'https://www.instagram.com/dailyscalper.fx/', '@dailyscalper.fx', 'Setups and Reels'],
  ['Threads', 'https://www.threads.com/@dailyscalper.fx', '@dailyscalper.fx', 'Setups and updates'],
  ['TikTok', 'https://www.tiktok.com/@dailyscalper.fx', '@dailyscalper.fx', 'Short setup videos'],
  ['X', 'https://x.com/dailyscalperfx', '@dailyscalperfx', 'Setups and trade updates'],
];

export const LINKS = {
  roboforexStrategy: (sourceId, login) =>
    `https://roboforex.com/ph/copy-trading/rating/${sourceId}/${login}/?a=${AFFILIATE.roboforex}`,
  roboforexSignup: () => `https://my.roboforex.com/en/?a=${AFFILIATE.roboforex}`,
  // Any other roboforex.com page, always carrying the partner code.
  roboforexPage: (url) => `${url}${url.includes('?') ? '&' : '?'}a=${AFFILIATE.roboforex}`,
  litefinanceTrader: (id) =>
    `https://my.litefinance.org/traders/info?id=${id}` +
    (AFFILIATE.litefinanceUid ? `&uid=${AFFILIATE.litefinanceUid}` : ''),
  roboforexFreeVps: () => `https://rinfinity.com/en/free-vps-server?a=${AFFILIATE.roboforex}`,
  fxvm: () => `https://fxvm.net/?aff=${AFFILIATE.fxvm}`,
  mql5Product: (id) => `https://www.mql5.com/en/market/product/${id}`,
  authorTools: () => 'https://www.allanninal.dev/mql5/',
  // Partner (IB) programmes. The partner code makes a new partner the author's
  // sub-partner, which is how the site earns from this page.
  roboforexPartner: () => `https://roboforex.com/partner-program/?a=${AFFILIATE.roboforex}`,
  roboforexCopyPartner: () =>
    `https://roboforex.com/partner-program/copy-trading-partner-program/?a=${AFFILIATE.roboforex}`,
  litefinancePartner: () =>
    `https://www.litefinance.org/partners/` + (AFFILIATE.litefinanceUid ? `?uid=${AFFILIATE.litefinanceUid}` : ''),
  litefinanceSignup: () =>
    `https://www.litefinance.org/social-trading/` +
    (AFFILIATE.litefinanceUid ? `?uid=${AFFILIATE.litefinanceUid}` : ''),
};

/**
 * Eligibility gates. A strategy must clear EVERY gate for its broker to be ranked.
 * These are published on the site verbatim — if you change them, the page changes too.
 *
 * The two brokers are gated DIFFERENTLY because they publish different fields:
 *   RoboForex   — authoritative max drawdown, deal count, subscriber count, account age.
 *   LiteFinance — a 1-10 risk score, copier count and funds managed, but NO drawdown
 *                 and NO deal count, so drawdown is derived from the equity curve.
 * Never present the two lists as scored on identical evidence.
 */
export const GATES = {
  roboforex: {
    minTrackRecordDays: 90,
    maxDrawdownPct: 40, // uses the broker's own dd_max field
    minDeals: 50,
    minCopiers: 3,
    minYieldPct: 0,
    maxYieldPct: 1000, // above this is almost always martingale, not skill
  },
  litefinance: {
    maxRiskScore: 5, // LiteFinance's own 1-10 scale; 5+ is aggressive
    maxDrawdownPct: 40, // DERIVED from the published equity curve, not official
    minCopiers: 3,
    minYieldPct: 0,
    // LiteFinance reports ALL-TIME profitability while RoboForex here reports a
    // 3-month window, so the same cap would be nonsense. A long-running honest
    // account can legitimately clear 1000% lifetime — the drawdown and risk-score
    // gates below are what actually filter danger here.
    maxYieldPct: 5000,
    minCurvePoints: 12, // too few points = too little history to judge
  },
};

/**
 * Martingale / grid detection thresholds.
 * Martingale hides losses by averaging down, so the equity curve shows a long
 * run of small gains punctuated by a single cliff. We look for that shape.
 */
export const MARTINGALE = {
  cliffRatio: 12, // worst day vs typical day size
  minCliffDropPct: 8, // ...and the worst day must actually be large
  suspiciousWinRate: 0.9, // near-perfect win rate...
  withDrawdownPct: 20, // ...combined with a real drawdown = suppressed losses
};

export const PERIOD = {
  // RoboForex period enum: 0=all,1=week,2=month,3=3mo,4=6mo,5=year,6=? — 3mo is the
  // shortest window that still filters out lucky streaks. Verified 2026-08-23 by
  // comparing one account across every value: p1/p2/p3 returned 33.7/50.5/2290.7%.
  roboforex: 3,
};

/**
 * The ranking boards.
 *
 * Only RoboForex has a period parameter. LiteFinance ignores `period`,
 * `interval` and `sort_period` entirely — every value returns a byte-identical
 * board — so it publishes ALL-TIME figures only and can appear on the all-time
 * board alone. Putting it on a weekly board would mean labelling an all-time
 * return as a weekly one.
 *
 * The eligibility gates do NOT relax for shorter windows. A weekly board that
 * dropped the 90-day/50-trade requirement would rank whichever martingale
 * account happened to be mid-streak — precisely what this site exists to filter.
 * The window changes what we RANK by, never who is allowed on the board.
 */
export const BOARDS = [
  {
    key: 'daily',
    label: 'Daily',
    slug: '/rankings/daily/',
    // No broker exposes a daily window. This board is built from our own dated
    // snapshots and shows day-over-day movement, not a one-day return.
    source: 'snapshot',
    rankLabel: 'Movement since yesterday',
  },
  {
    key: 'weekly',
    label: 'Weekly',
    slug: '/rankings/weekly/',
    source: 'roboforex',
    roboforexPeriod: 1,
    allTimeDrawdownGate: true, // 8 Dec 2026: also reject all-time max drawdown > maxDrawdownPct
    yieldLabel: 'Yield 1w',
    rankLabel: 'Return per unit of drawdown, ranked on the last 7 days',
  },
  {
    key: 'monthly',
    label: 'Monthly',
    slug: '/rankings/monthly/',
    source: 'roboforex',
    roboforexPeriod: 2,
    allTimeDrawdownGate: true, // 8 Dec 2026: also reject all-time max drawdown > maxDrawdownPct
    yieldLabel: 'Yield 1mo',
    rankLabel: 'Return per unit of drawdown, ranked on the last 30 days',
  },
  {
    key: 'all-time',
    label: 'All-time',
    slug: '/rankings/all-time/',
    source: 'roboforex',
    roboforexPeriod: 0,
    includeLiteFinance: true,
    yieldLabel: 'Yield all-time',
    rankLabel: 'Return per unit of drawdown over the full published history',
  },
];

/** How many dated snapshots to retain for the daily-movement board. */
export const SNAPSHOT_RETENTION_DAYS = 90;

/* The /tools/ catalogue (TOOLS) moved to scripts/catalog.mjs: it is read from https://www.allanninal.dev/mql5/catalog.json. */

/**
 * The author's own public RoboForex strategy. It is screened with the same gates as every other strategy and
 * shown on /tools/ as the author's, outside the rankings, with whichever gates it fails. It is never added to
 * the rankings by hand.
 */
export const AUTHOR_STRATEGY = { sourceId: 'bbba', login: 37410742 };

/**
 * The author's live MT5 journal (/journal/). A RoboForex cent account: every
 * amount the terminal reports is US cents even though it labels them USD.
 */
export const JOURNAL = {
  goalCents: 10000, // $100 — copy trading opens on this account when the balance reaches it
  recentTrades: 50, // rows in the closed-trade table
  phoneDays: 30, // most recent trading days drawn as phone views

  // RoboForex ProCent terms quoted on /journal/. Checked 2026-11-05 on the pages
  // below; re-check before changing the copy. Live swap/commission figures on the
  // page come from the account itself, not from here.
  procent: {
    checked: '2026-11-05',
    specsUrl: 'https://roboforex.com/forex-trading/trading/specifications/',
    swapFreeUrl: 'https://roboforex.com/promo/full-swap-free/',
    // CopyFX, renamed Copy Trading Service in late 2025: any real MT5 account with
    // Hedge enabled can share a strategy, after a deposit of at least 100 USD.
    shareUrl: 'https://roboforex.com/copy-trading/share-your-strategy/',
    providerMinUsd: 100,
    goldAvgSpreadPoints: 18, // ProCent XAUUSD average spread, specifications page
    goldSwapLong: -60, // standard ProCent XAUUSD swap, points — what Swap-Free waives
    goldSwapShort: 19,
  },
};

/**
 * Partner-programme terms shown on /partners/, as each broker published them.
 * Checked 2026-11-05 on the pages in `sources`; brokers change these without
 * notice, so re-check before editing copy and bump `checked`.
 */
export const PARTNERS = {
  checked: '2026-11-05',
  roboforex: {
    spreadSharePct: 85, // "up to"
    swapSharePct: 30, // on open positions
    subPartnerPct: 10,
    perLot: { XAUUSD: 8.8, EURUSD: 8.8, GBPUSD: 9.3, USDJPY: 8.3 }, // USD per lot, payout from spread
    countedAccounts: 'MT4/MT5 Pro and R StocksTrader accounts',
    copyTraderFeePct: [10, 20, 30, 40, 50], // trader's commission options on its calculator
    copyPartnerPct: [10, 20, 30, 50], // partner's share of that commission
    sources: [
      'https://roboforex.com/partner-program/',
      'https://roboforex.com/partner-program/copy-trading-partner-program/',
      'https://roboforex.com/promo/loyalty-program/',
    ],
  },
  litefinance: {
    revenueSharePct: 70, // from 100 lots or $5,000 referral deposits in the past month
    revenueShareLowPct: 30, // below both thresholds
    tierLots: 100,
    tierDepositUsd: 5000,
    subPartnerPct: 10,
    eurusdCompanyProfitPerLot: 5, // its FAQ example, regular ECN account
    cpsUsd: 50, // per referral: $100+ deposit, then 50 trades totalling 2+ lots
    cpsMinDepositUsd: 100,
    cpsTrades: 50,
    cpsLots: 2,
    autoWithdrawUsdPerDay: 5000,
    sources: [
      'https://www.litefinance.org/partners/',
      'https://www.litefinance.org/partners/programs/revenue-share/',
      'https://www.litefinance.org/partners/programs/cps/',
      'https://www.litefinance.org/support/faq/',
    ],
  },
};
