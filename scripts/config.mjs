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

/**
 * The author's own MetaTrader tools on the MQL5 Market (shown on /tools/). These are plain links, not
 * affiliate links: MQL5 pays the seller for a purchase, which the page states. Keep in step with
 * https://www.allanninal.dev/mql5/ — add a row when a product is published.
 */
export const TOOLS = [
  { name: 'Gold Breakout Sentinel', id: 200385, price: 'Free', kind: 'Expert Advisor', logo: 'gold-breakout-sentinel.png',
    text: 'XAUUSD H1. Stop orders at yesterday\'s high and low when a stochastic turn and a Bollinger filter agree; fixed stop and target on every trade; a panel that shows the risk before it is placed.' },
  { name: 'Gold Breakout Sentinel MT4', id: 211630, price: 'Free', kind: 'MT4 expert advisor', logo: 'gold-breakout-sentinel.png',
    text: 'Places pending stop orders at yesterday\'s high or low on XAUUSD H1 when a stochastic turn and a Bollinger Band filter agree; fixed 0.01 lot, fixed stop and target. Rules-based, no proven edge claimed.' },
  { name: 'Gold Breakout Sentinel Pro MT4', id: 211631, price: 'Paid', kind: 'MT4 expert advisor', logo: 'gold-breakout-sentinel-pro.png',
    text: 'Trades XAUUSD on the H1 chart around the free edition\'s daily breakout entry, adding risk-based position sizing, account protection, news, time and spread filters, trade management, panel buttons and push alerts. Rules-based, no proven edge claimed.' },
  { name: 'Gold Trend Sentinel MT4', id: 211637, price: 'Free', kind: 'MT4 expert advisor', logo: 'gold-trend-sentinel.png',
    text: 'Trades a trend rule on XAUUSD H4 with a fixed 0.01 lot (or the broker\'s minimum), a stop on every order and a trailing stop. Rules-based gold trend follower; no profit promised.' },
  { name: 'Gold Trend Sentinel PRO MT4', id: 211645, price: 'Paid', kind: 'MT4 expert advisor', logo: 'gold-trend-sentinel-pro.png',
    text: 'An XAUUSD Expert Advisor for MetaTrader 4 that sizes each trade from a risk level, stops itself on daily loss or drawdown and can pause around high-impact USD news. Optional three trades per signal (TP1, TP2 and a trailing third trade), off by default. Rules-based; no profit promised.' },
  { name: 'Prior Day Breakout MT4', id: 211652, price: 'Free', kind: 'MT4 expert advisor', logo: 'prior-day-breakout.png',
    text: 'Trades the previous-day high and low breakout on XAUEUR with a fixed 0.01 lot, deciding on closed bars; presets for H1 and M15. Rules-based; no profit promised.' },
  { name: 'Prior Day Breakout Pro MT4', id: 211671, price: 'Paid', kind: 'MT4 expert advisor', logo: 'prior-day-breakout-pro.png',
    text: 'Trades the previous-day high and low breakout on XAUEUR for MetaTrader 4, sizing each trade by a fixed lot or a risk percent, with an optional pause around high-impact news; six tested presets. Optional three trades per signal (TP1, TP2 and a trailing third trade), off by default. Rules-based; no profit promised.' },
  { name: 'Gold Breakout Sentinel Pro', id: 200903, price: 'Paid', kind: 'Expert Advisor', logo: 'gold-breakout-sentinel-pro.png',
    text: 'The same strategy and defaults, plus risk-based lot sizing, daily loss and drawdown limits, news and time filters and alerts.' },
  { name: 'Gold Trend Sentinel', id: 200427, price: 'Free', kind: 'Expert Advisor', logo: 'gold-trend-sentinel.png',
    text: 'XAUUSD H4 trend follower: UT Bot entries confirmed by the daily 200 EMA and Supertrend, with a 3 x ATR trailing stop.' },
  { name: 'Gold Trend Sentinel PRO', id: 201334, price: 'Paid', kind: 'Expert Advisor', logo: 'gold-trend-sentinel-pro.png',
    text: 'The same rule and defaults, plus risk sizing, account protection, break-even and partial close, filters and alerts. Optional three trades per signal (TP1, TP2 and a trailing third trade), off by default; it needs a hedging account.' },
  { name: 'Prior Day Breakout', id: 201959, price: 'Free', kind: 'Expert Advisor', logo: 'prior-day-breakout.png',
    text: 'XAUEUR H1 and M15. Trades the first close beyond yesterday\'s high or low, stop at the other side of the range, flat at 23:00; ships only the presets that passed both the Python backtest and the MT5 Strategy Tester.' },
  { name: 'Prior Day Breakout Pro', id: 201963, price: 'Paid', kind: 'Expert Advisor', logo: 'prior-day-breakout-pro.png',
    text: 'The same rule with all six validated XAUEUR presets, plus risk sizing, news pause modes, spread and Friday filters, break-even and the Prop Rules Guard lock. Optional three trades per signal (TP1, TP2 and a trailing third trade), off by default; it needs a hedging account.' },
  { name: 'Signal Trader', id: 201967, price: 'Free', kind: 'Expert Advisor', logo: 'signal-trader.png',
    text: 'Trades the closed-bar signals of UT Bot, SuperTrend, Range Filter or Half Trend with an ATR stop and 0.01 lot; live it trades only the preset that passed both backtests (SuperTrend, XAUUSD H4).' },
  { name: 'Signal Trader MT4', id: 205343, price: 'Free', kind: 'MT4 expert advisor', logo: 'signal-trader.png',
    text: 'Trades the closed-bar signals of UT Bot, SuperTrend, Range Filter, Half Trend or Price Action Levels, one source at a time, with an ATR stop and a fixed 0.01 lot on MetaTrader 4. It takes entries on any chart by default; the tested presets are listed on the product page.' },
  { name: 'Signal Trader Pro', id: 201969, price: 'Paid', kind: 'Expert Advisor', logo: 'signal-trader-pro.png',
    text: 'The same signals and validated preset, plus risk sizing, a confirmation source, break-even, partial close and trailing, news, spread and time filters and the Prop Rules Guard lock. Optional three trades per signal (TP1, TP2 and a trailing third trade), off by default; it needs a hedging account.' },
  { name: 'Signal Trader Pro MT4', id: 205541, price: 'Paid', kind: 'MT4 expert advisor', logo: 'signal-trader-pro.png',
    text: 'Signal Trader\'s closed-bar signals on MetaTrader 4, plus risk-based lot sizing, a confirmation source, break-even, partial close and trailing, news, spread and time filters and the optional Prop Rules Guard lock. Optional three trades per signal (TP1, TP2 and a trailing third trade), off by default.' },
  { name: 'UT Bot Signal Alerts', id: 201607, price: 'Free', kind: 'Indicator', logo: 'ut-bot-signal-alerts.png',
    text: 'The UT Bot ATR trailing-stop signals on one chart, on closed bars only, with pop-up, push and e-mail alerts.' },
  { name: 'UT Bot Signal Alerts MT4', id: 202304, price: 'Free', kind: 'MT4 indicator', logo: 'ut-bot-signal-alerts.png',
    text: 'The UT Bot ATR trailing-stop signals for MetaTrader 4: a buy or sell arrow on the closed bar where price crosses the stop line, with pop-up, sound, push and e-mail alerts.' },
  { name: 'UT Bot Scanner MT5', id: 201600, price: 'Paid', kind: 'Indicator', logo: 'ut-bot-scanner-mt5.png',
    text: 'The same UT Bot calculation across many symbols and timeframes in one panel, with one alert for new signals.' },
  { name: 'UT Bot Scanner Pro MT4', id: 202391, price: 'Paid', kind: 'MT4 indicator', logo: 'ut-bot-scanner-mt5.png',
    text: 'The UT Bot calculation across many symbols and timeframes in one panel for MetaTrader 4: buy or sell side, closed bars since the last signal, alerts, and a click on a cell opens that chart.' },
  { name: 'Half Trend ADX', id: 201564, price: 'Paid', kind: 'Indicator', logo: 'half-trend-adx.png',
    text: 'A Half Trend line with arrows where the trend turns and an ADX filter that skips weak trends.' },
  { name: 'Half Trend ADX MT4', id: 202401, price: 'Paid', kind: 'MT4 indicator', logo: 'half-trend-adx.png',
    text: 'The Half Trend line for MetaTrader 4 with buy and sell arrows where the trend turns, an optional ATR channel, an ADX filter for weak trends and alerts on closed bars.' },
  { name: 'Candlestick Signal Alerts', id: 201775, price: 'Free', kind: 'Indicator', logo: 'candlestick-signal-alerts.png',
    text: 'Thirteen classic candlestick patterns on one chart, marked on the closed bar that completes them, with alerts.' },
  { name: 'Candlestick Signal Alerts MT4', id: 202358, price: 'Free', kind: 'MT4 indicator', logo: 'candlestick-signal-alerts.png',
    text: 'Thirteen classic candlestick patterns for MetaTrader 4, marked on closed bars with optional trend and location filters, with pop-up, sound, push and e-mail alerts.' },
  { name: 'Candlestick Scanner MT5', id: 201779, price: 'Paid', kind: 'Indicator', logo: 'candlestick-scanner-mt5.png',
    text: 'Twenty-one candlestick patterns across many symbols and timeframes, with alerts and an honest statistics table.' },
  { name: 'Candlestick Scanner MT4', id: 202406, price: 'Paid', kind: 'MT4 indicator', logo: 'candlestick-scanner-mt5.png',
    text: 'Twenty-one candlestick patterns across many symbols and timeframes in one panel for MetaTrader 4, with an optional filter for patterns at the low or high of the last bars, alerts, and a click on a cell opens that chart.' },
  { name: 'Divergence Signal Alerts', id: 201785, price: 'Free', kind: 'Indicator', logo: 'divergence-signal-alerts.png',
    text: 'Divergences between price and RSI, MACD, Stochastic, CCI, Awesome Oscillator and Momentum on one chart, marked on the closed bar where they became known, with alerts.' },
  { name: 'Divergence Signal Alerts MT4', id: 202356, price: 'Free', kind: 'MT4 indicator', logo: 'divergence-signal-alerts.png',
    text: 'Divergences between price and RSI, MACD, Stochastic, CCI, Awesome Oscillator and Momentum for MetaTrader 4: a line between the two price pivots and an arrow on the closed bar where the divergence became known, with alerts.' },
  { name: 'Divergence Scanner MT5', id: 201796, price: 'Paid', kind: 'Indicator', logo: 'divergence-scanner-mt5.png',
    text: 'Divergences on up to ten sources (RSI, MACD, Stochastic, CCI, OBV, Awesome Oscillator, Momentum, MFI, CMF and a volume-weighted MACD) across many symbols and timeframes in one panel, with alerts.' },
  { name: 'Divergence Scanner MT4', id: 202403, price: 'Paid', kind: 'MT4 indicator', logo: 'divergence-scanner-mt5.png',
    text: 'The latest divergence on up to ten sources (RSI, MACD, Stochastic, CCI, OBV, Awesome Oscillator, Momentum, MFI, CMF and a volume-weighted MACD) across many symbols and timeframes in one panel for MetaTrader 4, regular or hidden, from confirmed pivots on closed bars, with alerts.' },
  { name: 'EA Health Monitor', id: 201797, price: 'Free', kind: 'Utility', logo: 'ea-health-monitor.png',
    text: 'One row per Expert Advisor on your account: trades, net, win rate, profit factor, drawdown and floating P/L.' },
  { name: 'EA Health Monitor MT4', id: 202428, price: 'Free', kind: 'MT4 utility', logo: 'ea-health-monitor.png',
    text: 'One table row per Expert Advisor by magic number for MetaTrader 4, plus manual trades and a total: closed trades, net result, win rate, profit factor, drawdown, today, open trades and floating.' },
  { name: 'EA Health Monitor Pro', id: 201799, price: 'Paid', kind: 'Utility', logo: 'ea-health-monitor-pro.png',
    text: 'The per-EA table by period, with result curves, drawdown and silence alarms, and an HTML/CSV report.' },
  { name: 'EA Health Monitor Pro MT4', id: 202431, price: 'Paid', kind: 'MT4 utility', logo: 'ea-health-monitor-pro.png',
    text: 'The per-EA table for MetaTrader 4 with periods, result curves, alarms for a floating loss or drawdown over your limit or an EA gone silent, and an HTML report.' },
  { name: 'Gann HiLo Swing', id: 201806, price: 'Free', kind: 'Indicator', logo: 'gann-hilo-swing.png',
    text: 'Gann HiLo Activator and 2-bar swings on one chart, with an arrow and alert when a new trend starts.' },
  { name: 'Gann HiLo Swing MT4', id: 202367, price: 'Free', kind: 'MT4 indicator', logo: 'gann-hilo-swing.png',
    text: 'W.D. Gann\'s HiLo Activator line and 2-bar swing chart for MetaTrader 4: a swing line through confirmed swing highs and lows, and an arrow and alert on the closed bar where a new trend starts.' },
  { name: 'Gann Toolkit MT5', id: 201807, price: 'Paid', kind: 'Indicator', logo: 'gann-toolkit-mt5.png',
    text: 'Gann Square of 9, fan angles and box from confirmed swings, with a multi-symbol HiLo trend table.' },
  { name: 'Gann Toolkit MT4', id: 202424, price: 'Paid', kind: 'MT4 indicator', logo: 'gann-toolkit-mt5.png',
    text: 'W.D. Gann\'s Square of 9 price levels, fan angles and box for MetaTrader 4, anchored to confirmed swings on closed bars, with the HiLo Activator, a multi-symbol HiLo trend table and alerts.' },
  { name: 'Harmonic Signal Alerts', id: 201811, price: 'Free', kind: 'Indicator', logo: 'harmonic-signal-alerts.png',
    text: 'ABCD, Gartley and Bat harmonic patterns with their reversal zone, drawn when price reaches it, with alerts.' },
  { name: 'Harmonic Signal Alerts MT4', id: 202361, price: 'Free', kind: 'MT4 indicator', logo: 'harmonic-signal-alerts.png',
    text: 'ABCD, Gartley and Bat harmonic patterns for MetaTrader 4 from confirmed swings: XABCD lines, the reversal zone and an arrow on the closed bar where the pattern completes, with alerts.' },
  { name: 'Harmonic Scanner MT5', id: 201814, price: 'Paid', kind: 'Indicator', logo: 'harmonic-scanner-mt5.png',
    text: 'Eight harmonic patterns across many symbols and timeframes, with zone alerts and an outcome table.' },
  { name: 'Harmonic Scanner Pro MT4', id: 202421, price: 'Paid', kind: 'MT4 indicator', logo: 'harmonic-scanner-mt5.png',
    text: 'Eight harmonic patterns (ABCD, Gartley, Bat, Alternate Bat, Butterfly, Crab, Deep Crab, Cypher) on a symbols x timeframes panel for MetaTrader 4: completed and forming patterns near their reversal zone, with alerts.' },
  { name: 'Prop Rules Monitor', id: 201817, price: 'Free', kind: 'Utility', logo: 'prop-rules-monitor.png',
    text: 'Live daily loss and max loss of a prop-firm account, with the firm\'s reset clock and alerts.' },
  { name: 'Prop Rules Monitor MT4', id: 202433, price: 'Free', kind: 'MT4 utility', logo: 'prop-rules-monitor.png',
    text: 'Live distance to a prop firm\'s daily loss limit and max loss for MetaTrader 4, measured on equity with the firm\'s reset time and zone, with warning and breach alerts. Never trades.' },
  { name: 'Prop Rules Guard MT5', id: 201823, price: 'Paid', kind: 'Utility', logo: 'prop-rules-guard-mt5.png',
    text: 'Prop-firm rules enforced: daily and max loss on equity, 22 firm presets, and a lock before a limit.' },
  { name: 'Prop Rules Guard MT4', id: 202436, price: 'Paid', kind: 'MT4 utility', logo: 'prop-rules-guard-mt5.png',
    text: 'Keeps a prop-firm account inside its rules on MetaTrader 4: it measures the daily and max loss on equity like the firm, and at a safety buffer it closes trades and keeps the account flat until the reset. 22 dated firm presets; news alerts from a built-in USD list. A Next trade panel section shows the room left before the lock, the room after your open stops, and the largest lot a new trade can take; it only shows a number and never places or blocks an order. Never opens a trade. Version 1.3.' },
  { name: 'Risk Position Tool', id: 201865, price: 'Free', kind: 'Utility', logo: 'risk-position-tool.png',
    text: 'Drag entry, stop and target lines to get the lot for your risk, reward:risk and margin. Never trades.' },
  { name: 'Risk Position Tool MT4', id: 211717, price: 'Free', kind: 'MT4 utility', logo: 'risk-position-tool.png',
    text: 'Free position size calculator for MetaTrader 4: drag the entry, stop-loss and take-profit lines to read the lot for your risk, the money at the stop and target, reward:risk and margin. It only calculates and never places an order.' },
  { name: 'Risk Trade Manager MT5', id: 201867, price: 'Paid', kind: 'Utility', logo: 'risk-trade-manager-mt5.png',
    text: 'Sizes the lot from your lines, sends the order when you press OPEN, then partial close, break-even and trailing.' },
  { name: 'Risk Trade Manager MT4', id: 211719, price: 'Paid', kind: 'MT4 utility', logo: 'risk-trade-manager-mt4.png',
    text: 'Utility (Expert Advisor) for MetaTrader 4: drag the entry, stop-loss and take-profit lines, read the lot for your risk and press OPEN for a correctly sized market or pending order, then partial close, break-even and trailing stop manage it. No strategy, no signals.' },
  { name: 'Range Filter Signals', id: 201871, price: 'Free', kind: 'Indicator', logo: 'range-filter-signals.png',
    text: 'A range filter line that ignores chop, with buy and sell arrows where it turns. Closed bars only.' },
  { name: 'Range Filter Signals MT4', id: 202329, price: 'Free', kind: 'MT4 indicator', logo: 'range-filter-signals.png',
    text: 'The range filter line for MetaTrader 4: it moves only when price travels further than its smoothed average range, with buy and sell arrows where it turns and alerts. Closed bars only.' },
  { name: 'Range Filter Scanner MT5', id: 201873, price: 'Paid', kind: 'Indicator', logo: 'range-filter-scanner-mt5.png',
    text: 'The range filter on many symbols and timeframes in one table, with higher-timeframe agreement and alerts.' },
  { name: 'Range Filter Scanner MT4', id: 202402, price: 'Paid', kind: 'MT4 indicator', logo: 'range-filter-scanner-mt5.png',
    text: 'The range-filter engine of Range Filter Signals run over many symbols and timeframes in one table for MetaTrader 4: direction and bars since the turn, with alerts. Closed bars only.' },
  { name: 'Sequential Countdown', id: 201875, price: 'Free', kind: 'Indicator', logo: 'sequential-countdown.png',
    text: 'The 9-13 sequential count with perfected 9s and alerts on 9 and 13. Closed bars only, rules stated.' },
  { name: 'Sequential Countdown MT4', id: 202363, price: 'Free', kind: 'MT4 indicator', logo: 'sequential-countdown.png',
    text: 'The 9-13 sequential count for MetaTrader 4: setup 1-9 with perfected 9s marked, countdown 1-13 with the cancel rules stated in full, and alerts on 9 and 13. Closed bars only.' },
  { name: 'Sequential Scanner MT5', id: 201877, price: 'Paid', kind: 'Indicator', logo: 'sequential-scanner-mt5.png',
    text: 'The 9-13 sequential count on many symbols and timeframes in one table, with alerts on 9 and 13.' },
  { name: 'Sequential Scanner MT4', id: 202422, price: 'Paid', kind: 'MT4 indicator', logo: 'sequential-scanner-mt5.png',
    text: 'The 9-13 sequential count for MetaTrader 4 on a symbols x timeframes panel: setup and countdown progress with perfected marks, alerts on completed counts, and a click on a cell opens that chart.' },
  { name: 'SMC Session Scanner MT5', id: 201879, price: 'Paid', kind: 'Indicator', logo: 'smc-session-scanner-mt5.png',
    text: 'BOS, CHoCH, sweeps, order blocks, fair value gaps and session breaks on many symbols in one panel.' },
  { name: 'SMC Session Scanner MT4', id: 202425, price: 'Paid', kind: 'MT4 indicator', logo: 'smc-session-scanner-mt5.png',
    text: 'One panel over many symbols and timeframes for MetaTrader 4: fresh breaks of structure (BOS) and changes of character (CHoCH), liquidity sweeps, price inside a live order block or fair value gap, and session levels, with alerts.' },
  { name: 'SMC Zones', id: 201880, price: 'Free', kind: 'Indicator', logo: 'smc-zones.png',
    text: 'BOS, CHoCH, liquidity sweeps, order blocks and fair value gaps on the chart, with alerts. Closed bars only.' },
  { name: 'SMC Zones MT4', id: 202375, price: 'Free', kind: 'MT4 indicator', logo: 'smc-zones.png',
    text: 'Smart-money concepts for MetaTrader 4: swing structure with BOS and CHoCH, liquidity sweeps, order blocks and fair value gaps as zones until mitigated, with alerts. Closed bars only.' },
  { name: 'Session Levels', id: 201881, price: 'Free', kind: 'Indicator', logo: 'session-levels.png',
    text: 'Asia, London and New York session ranges, London and New York killzones in each city\'s own time, a 50% midline, previous day and week highs and lows and a time panel, with break alerts. Version 1.3.' },
  { name: 'Session Levels MT4', id: 202384, price: 'Free', kind: 'MT4 indicator', logo: 'session-levels.png',
    text: 'The Asia, London and New York session ranges, the London and New York killzones (each in its own city\'s time, daylight saving included), today\'s open and the previous day and week highs and lows for MetaTrader 4, with a 50% midline in every box, "Fakeout up" and "Fakeout down" labels and alerts on the first close beyond a level. A time panel shows your local time and the next killzone. Closed bars only; it places no trades. Version 1.3.' },
  { name: 'SuperTrend Signal Alerts', id: 201882, price: 'Free', kind: 'Indicator', logo: 'supertrend-signal-alerts.png',
    text: 'SuperTrend line with buy and sell arrows on each flip, optional EMA and RSI filters, and alerts.' },
  { name: 'SuperTrend Signal Alerts MT4', id: 202324, price: 'Free', kind: 'MT4 indicator', logo: 'supertrend-signal-alerts.png',
    text: 'The SuperTrend line with buy and sell arrows on each flip for MetaTrader 4, optional EMA and RSI filters, closed bars only, with pop-up, sound, push and e-mail alerts.' },
  { name: 'Squeeze Momentum Signals', id: 211681, price: 'Free', kind: 'Indicator', logo: 'squeeze-momentum-signals.png',
    text: 'Shows when volatility is compressed (Bollinger Bands inside the Keltner Channel) and when it releases, with a momentum histogram, fired arrows on closed bars and alerts; a port of LazyBear\'s Squeeze Momentum Indicator.' },
  { name: 'Squeeze Momentum Signals MT4', id: 211682, price: 'Free', kind: 'MT4 indicator', logo: 'squeeze-momentum-signals.png',
    text: 'The MetaTrader 4 edition of Squeeze Momentum Signals. Shows when volatility is compressed (Bollinger Bands inside the Keltner Channel) and when it releases, with a momentum histogram, fired arrows on closed bars and alerts.' },
  { name: 'Squeeze Momentum Scanner MT5', id: 211684, price: 'Paid', kind: 'Indicator', logo: 'squeeze-momentum-scanner-mt5.png',
    text: 'The squeeze of Squeeze Momentum Signals on many symbols and timeframes in one panel: in a squeeze and for how many bars, or which way the latest squeeze fired and how many bars ago, with an alert when a squeeze fires. Closed bars only.' },
  { name: 'Squeeze Momentum Scanner Pro MT4', id: 211686, price: 'Paid', kind: 'MT4 indicator', logo: 'squeeze-momentum-scanner-pro-mt4.png',
    text: 'One panel shows, for many symbols and timeframes, whether price is in a squeeze and for how many bars, or which way the latest squeeze fired and how many bars ago, with alerts when a squeeze fires. Closed bars only; it places no orders.' },
  { name: 'Confluence Signal Alerts', id: 211688, price: 'Free', kind: 'Indicator', logo: 'confluence-signal-alerts.png',
    text: 'Up to eight checks (EMA, ADX, MACD, RSI, SuperTrend, UT Bot, Half Trend, Range Filter) vote BUY or SELL on one chart; a small card shows every vote and the verdict, an arrow marks the closed bar where it turns, with alerts.' },
  { name: 'Confluence Signal Alerts MT4', id: 211690, price: 'Free', kind: 'MT4 indicator', logo: 'confluence-signal-alerts.png',
    text: 'Free MetaTrader 4 edition of Confluence Signal Alerts. Up to eight checks (EMA, ADX, MACD, RSI, SuperTrend, UT Bot, Half Trend, Range Filter) vote BUY or SELL on one chart; a small card shows every vote and the verdict (BUY, SELL or WAIT), an arrow marks the closed bar where the verdict turns, with alerts. Closed bars only, no repaint.' },
  { name: 'Confluence Dashboard', id: 201895, price: 'Paid', kind: 'Indicator', logo: 'confluence-dashboard.png',
    text: 'Up to eight indicator checks per symbol and a BUY, SELL or WAIT verdict when enough agree, with alerts.' },
  { name: 'Confluence Dashboard MT4', id: 202396, price: 'Paid', kind: 'MT4 indicator', logo: 'confluence-dashboard.png',
    text: 'One row per symbol for MetaTrader 4: up to eight checks (EMA, ADX, MACD, RSI, SuperTrend, UT Bot, Half Trend, Range Filter) and a BUY, SELL or WAIT verdict when enough of them agree, with alerts. Closed bars only.' },
  { name: 'Vitals MT5', id: 205865, price: 'Free', kind: 'Utility', logo: 'vitals-mt5.png',
    text: 'Your whole account on one card: equity, floating drawdown journal, positions, risk at stops, exposure, results and stats.' },
  { name: 'Breakout Atlas', id: 209767, price: 'Paid', kind: 'Expert Advisor', logo: 'breakout-atlas.png',
    text: 'Three breakout entry models with four built-in presets (XAUEUR H1, USDJPY H1, SOLUSD H4, SOLUSD D1) that passed a Python backtest and the MT5 Strategy Tester on 1-minute OHLC and real ticks. Optional three trades per signal (TP1, TP2 and a trailing third trade), off by default; it needs a hedging account.' },
  { name: 'WaveTrend Signals', id: 211786, price: 'Free', kind: 'Indicator', logo: 'wavetrend-signals.png',
    text: 'Free MetaTrader 5 indicator. The WaveTrend oscillator (LazyBear’s method) with overbought and oversold zones; a BUY or SELL dot and a price arrow when the two lines cross inside a zone, with alerts. Closed bars only, no repaint.' },
  { name: 'WaveTrend Signals MT4', id: 211787, price: 'Free', kind: 'MT4 indicator', logo: 'wavetrend-signals.png',
    text: 'The free MetaTrader 4 edition of WaveTrend Signals: the WaveTrend oscillator (LazyBear\'s method) with overbought and oversold zones, a BUY or SELL dot and a price arrow when the two lines cross inside a zone, with alerts. Closed bars only; it never repaints.' },
  { name: 'WaveTrend Scanner MT5', id: 211789, price: 'Paid', kind: 'Indicator', logo: 'wavetrend-scanner-mt5.png',
    text: 'The WaveTrend signal on many symbols and timeframes in one panel: latest BUY or SELL and how many bars ago, overbought or oversold zone, next-timeframe agreement and divergences, with alerts. Closed bars only.' },
  { name: 'WaveTrend Scanner MT4', id: 211790, price: 'Paid', kind: 'MT4 indicator', logo: 'wavetrend-scanner-mt5.png',
    text: 'The MetaTrader 4 edition of WaveTrend Scanner MT5: one panel shows, for many symbols and timeframes, the latest WaveTrend BUY or SELL and how many bars ago, the overbought or oversold zone, a \'+\' when the next timeframe agrees and DIV for a divergence, with alerts. Closed bars only; it places no orders.' },
  { name: 'MACD Multi Timeframe Signal Alerts', id: 212129, price: 'Free', kind: 'Indicator', logo: 'macd-multi-timeframe-signal-alerts.png',
    text: 'Free MetaTrader 5 indicator. MACD from the chart’s timeframe or any higher one, with a four-colour histogram; BUY or SELL marks on signal-line crosses, zero-line cross marks and alerts. Closed bars only, no repaint.' },
  { name: 'MACD Multi Timeframe Signal Alerts MT4', id: 212131, price: 'Free', kind: 'MT4 indicator', logo: 'macd-multi-timeframe-signal-alerts.png',
    text: 'The MetaTrader 4 edition of MACD Multi Timeframe Signal Alerts: MACD from the chart\'s timeframe or any higher one with a four-colour histogram, BUY or SELL marks on signal-line crosses, zero-line cross marks and alerts. Closed bars only, no repaint.' },
  { name: 'MACD Multi Timeframe Scanner MT5', id: 212132, price: 'Paid', kind: 'Indicator', logo: 'macd-multi-timeframe-scanner-mt5.png',
    text: 'MACD signal-line crosses on many symbols and timeframes in one panel: latest BUY or SELL and how many bars ago, next-timeframe agreement and divergences on its own chart, with alerts. Closed bars only.' },
  { name: 'MACD Multi Timeframe Scanner MT4', id: 212133, price: 'Paid', kind: 'MT4 indicator', logo: 'macd-multi-timeframe-scanner-mt5.png',
    text: 'The MetaTrader 4 edition of MACD Multi Timeframe Scanner MT5: MACD signal-line crosses on many symbols and timeframes in one panel, the latest BUY or SELL and how many bars ago, a mark when the next timeframe agrees and divergences on its own chart, with alerts. Closed bars only; it places no orders.' },
  { name: 'Vix Fix Signal Alerts', id: 212134, price: 'Free', kind: 'Indicator', logo: 'vix-fix-signal-alerts.png',
    text: 'Free MetaTrader 5 indicator. The Williams Vix Fix fear gauge and its mirror for tops, from the chart’s timeframe or a higher one; BUY or SELL when a spike ends, with alerts. Closed bars only, no repaint.' },
  { name: 'Vix Fix Signal Alerts MT4', id: 212135, price: 'Free', kind: 'MT4 indicator', logo: 'vix-fix-signal-alerts.png',
    text: 'The MetaTrader 4 edition of Vix Fix Signal Alerts: the Williams Vix Fix fear gauge and its mirror for tops, from the chart\'s timeframe or a higher one, BUY or SELL on the closed bar where a spike ends, with alerts. Closed bars only, no repaint.' },
  { name: 'Vix Fix Scanner MT5', id: 212136, price: 'Paid', kind: 'Indicator', logo: 'vix-fix-scanner-mt5.png',
    text: 'Williams Vix Fix signals on many symbols and timeframes in one panel: latest ended spike and how many bars ago, next-timeframe agreement, a building-spike mark, spike-length and trend filters, with alerts. Closed bars only.' },
  { name: 'Vix Fix Scanner MT4', id: 212137, price: 'Paid', kind: 'MT4 indicator', logo: 'vix-fix-scanner-mt5.png',
    text: 'The MetaTrader 4 edition of Vix Fix Scanner MT5: Williams Vix Fix signals on many symbols and timeframes in one panel, the latest ended fear or top spike and how many bars ago, a mark when the next timeframe agrees and when a new spike is building, spike-length and trend filters, with alerts. Closed bars only; it places no orders.' },
  { name: 'Indicator Arrow Trader', id: 212140, price: 'Free', kind: 'Expert Advisor', logo: 'indicator-arrow-trader.png',
    text: 'Free MT5 EA that trades the closed-bar signals of an indicator you name (arrows, line or level crosses, value changes), with a stop loss and a fixed 0.01 lot. Not a strategy: test your indicator in the Strategy Tester first.' },
  { name: 'Indicator Arrow Trader MT4', id: 212218, price: 'Free', kind: 'MT4 expert advisor', logo: 'indicator-arrow-trader.png',
    text: 'Free MT4 Expert Advisor that trades the closed-bar buy and sell signals of an indicator you name (arrows, line or level crosses, value changes), with a stop loss and a fixed 0.01 lot, and margin and volume checks before every order. Not a strategy: test your indicator in the Strategy Tester first.' },
  { name: 'Indicator Arrow Trader Pro', id: 212217, price: 'Paid', kind: 'Expert Advisor', logo: 'indicator-arrow-trader-pro.png',
    text: 'Paid MT5 EA that trades the closed-bar signals of up to three indicators you name when they agree, with risk-based lot sizing, break-even and a trailing stop. Not a strategy: test your indicators in the Strategy Tester first.' },
  { name: 'Indicator Arrow Trader Pro MT4', id: 212220, price: 'Paid', kind: 'MT4 expert advisor', logo: 'indicator-arrow-trader-pro.png',
    text: 'Paid MT4 Expert Advisor that trades the closed-bar signals of up to three indicators you name when they agree, with risk-based lot sizing, break-even, a trailing stop and a trading-hours filter, and margin and volume checks before every order. Not a strategy: test your indicators in the Strategy Tester first.' },
  { name: 'Repaint and Signal Scorecard', id: 212312, price: 'Free', kind: 'Indicator', logo: 'repaint-and-signal-scorecard.png',
    text: 'Free MT5 indicator that checks another indicator\'s signals: does it repaint (signals that appear, vanish or flip after the bar closed), and how did its signals score on history in ATR units after the spread. Places no trades.' },
  { name: 'Repaint and Signal Scorecard Pro', id: 212316, price: 'Paid', kind: 'Indicator', logo: 'repaint-and-signal-scorecard-pro.png',
    text: 'Paid MT5 edition of the repaint check and signal scorecard: your own spread and commission off every result, first versus second half, other symbols and timeframes in one table, and CSV export. Places no trades.' },
  { name: 'Repaint and Signal Scorecard Pro MT4', id: 212317, price: 'Paid', kind: 'MT4 indicator', logo: 'repaint-and-signal-scorecard-pro.png',
    text: 'Checks another indicator\'s signals on MetaTrader 4 for repainting and scores them on history in ATR units, plus your own spread and commission off every result, a first-half versus second-half comparison, other symbols and timeframes in one table, and CSV export. Places no trades; history is not a forecast.' },
  { name: 'Repaint and Signal Scorecard MT4', id: 212314, price: 'Free', kind: 'MT4 indicator', logo: 'repaint-and-signal-scorecard.png',
    text: 'Checks another indicator\'s buy and sell signals on MetaTrader 4: whether they repaint (signals that appear, vanish or flip after the bar closed) and how they scored on the last 2000 closed bars in ATR units after the spread. Places no trades; a good score on history is not a forecast.' },
  { name: 'Character Band', id: 208722, price: 'Free', kind: 'Indicator', logo: 'character-band.png',
    text: 'Free MT5 indicator: market structure (swings, breaks of structure, changes of character) with a volatility trend band, a buy or sell arrow on every change of character and marked pullbacks, with alerts. Places no orders.' },
  { name: 'Character Band Pro', id: 208725, price: 'Paid', kind: 'Indicator', logo: 'character-band-pro.png',
    text: 'Paid MT5 edition of Character Band: signals filtered by higher timeframes, trend strength and volatility, a 0-10 score, stop and three targets on the chart, and a multi-timeframe panel. Places no orders.' },
  { name: 'Touch Strength Zones', id: 212352, price: 'Free', kind: 'Indicator', logo: 'touch-strength-zones.png',
    text: 'Free MT5 indicator: support and resistance zones from swing points with the number of touches as each zone\'s strength, plus horizontal levels and Reclaim / Retest / Rejection setups, with alerts. Closed bars only, no repaint.' },
  { name: 'Touch Strength Zones MT4', id: 212354, price: 'Free', kind: 'MT4 indicator', logo: 'touch-strength-zones.png',
    text: 'Support and resistance zones from swing points for MetaTrader 4, with the number of touches as each zone\'s strength; also horizontal levels and Reclaim / Retest / Rejection setups, with alerts. Closed bars only, no repaint.' },
  { name: 'Touch Strength Zones Pro', id: 212353, price: 'Paid', kind: 'Indicator', logo: 'touch-strength-zones-pro.png',
    text: 'Touch Strength Zones plus tick-volume weighted zone strength, zones from a higher timeframe, a volume-spike marker at a zone, and alerts when price enters or breaks a zone. Closed bars only, no repaint.' },
  { name: 'Touch Strength Zones Pro MT4', id: 212356, price: 'Paid', kind: 'MT4 indicator', logo: 'touch-strength-zones-pro.png',
    text: 'Touch Strength Zones Pro for MetaTrader 4: touch-counted support and resistance zones plus tick-volume weighted zone strength, zones from a higher timeframe, a volume-spike marker at a zone, and alerts when price enters or breaks a zone. Closed bars only, no repaint.' },
  { name: 'HTF Candle Sweep Signals', id: 212733, price: 'Free', kind: 'Indicator', logo: 'htf-candle-sweep-signals.png',
    text: 'Free MT5 indicator: higher-timeframe candles on your chart, the previous candle\'s high and low, and sweep arrows when price goes beyond them and closes back inside, once the higher-timeframe candle is complete. No repaint, no orders.' },
  { name: 'HTF Candle Sweep Signals Pro', id: 212739, price: 'Paid', kind: 'Indicator', logo: 'htf-candle-sweep-signals-pro.png',
    text: 'Paid MT5 edition: candles and sweeps on up to three higher timeframes, a change-of-delivery mark, a candle statistics panel and a scanner for sweeps on other symbols. No repaint, no orders.' },
  { name: 'HTF Candle Sweep Signals Pro MT4', id: 212742, price: 'Paid', kind: 'MT4 indicator', logo: 'htf-candle-sweep-signals-pro.png',
    text: 'HTF Candle Sweep Signals Pro for MetaTrader 4: higher-timeframe candles and sweeps on up to three timeframes, a change-of-delivery mark, a candle statistics panel and a scanner for sweeps on other symbols, with alerts. No repaint; places no orders.' },
  { name: 'HTF Candle Sweep Signals MT4', id: 212737, price: 'Free', kind: 'MT4 indicator', logo: 'htf-candle-sweep-signals.png',
    text: 'Higher-timeframe candles on your MetaTrader 4 chart, the previous candle\'s high and low, and sweep arrows when price goes beyond them and closes back inside, once the higher-timeframe candle is complete, with alerts. Arrows do not move afterwards; places no orders.' },
  { name: 'Session Value Area Profile', id: 212743, price: 'Free', kind: 'Indicator', logo: 'session-value-area-profile.png',
    text: 'Free MT5 indicator: a volume profile for each trading session with the point of control and the value area high and low, with alerts. Final when the session ends; places no trades.' },
  { name: 'Session Value Area Profile Pro', id: 212746, price: 'Paid', kind: 'Indicator', logo: 'session-value-area-profile-pro.png',
    text: 'Paid MT5 edition: profiles for a session, a fixed range, a rolling window or several sessions, the developing POC, untouched POCs, session statistics and a scanner of other symbols against their previous value area. Places no trades.' },
  { name: 'Session Value Area Profile Pro MT4', id: 212748, price: 'Paid', kind: 'MT4 indicator', logo: 'session-value-area-profile-pro.png',
    text: 'Session Value Area Profile Pro for MetaTrader 4: volume profiles for a session, a fixed range, a rolling window or several sessions, the developing POC, untouched POCs, session statistics and a scanner of other symbols against their previous value area, with alerts. Not a signal system; places no trades.' },
  { name: 'Session Value Area Profile MT4', id: 212744, price: 'Free', kind: 'MT4 indicator', logo: 'session-value-area-profile.png',
    text: 'A volume profile for each trading session on MetaTrader 4, with the point of control and the value area high and low, and alerts. Final when the session ends; the session in progress is labelled forming. Not a signal system; places no trades.' },
  { name: 'Vitals', id: 194597, price: 'Free', kind: 'MT4 utility', logo: 'vitals.png',
    text: 'An account panel for MetaTrader 4: balance and margin, live risk, open positions and prop-firm-style statistics.' },
  { name: 'Anchored VWAP Bands Signals', id: 213786, price: 'Free', kind: 'Indicator', logo: 'anchored-vwap-bands-signals.png',
    text: 'The volume-weighted average price from the last confirmed swing, the day, week or month open, or a line you drag, with standard-deviation bands; final on bar close, with alerts. Never trades.' },
  { name: 'Anchored VWAP Bands Signals MT4', id: 213787, price: 'Free', kind: 'MT4 indicator', logo: 'anchored-vwap-bands-signals.png',
    text: 'Anchored VWAP with standard-deviation bands for MetaTrader 4: from the last swing, the day, week or month open, or a line you drag; final on bar close, with alerts. Never trades.' },
  { name: 'Anchored VWAP Bands Scanner', id: 213789, price: 'Paid', kind: 'Indicator', logo: 'anchored-vwap-bands-scanner.png',
    text: 'Up to nine VWAP anchors at once (swings, period opens, structure break, higher-timeframe swing, four dragged lines) with 1, 2 and 3 deviation bands, pinch and confluence detection, a stretch-and-return alert and a scanner. Free demo in the Strategy Tester.' },
  { name: 'Anchored VWAP Bands Scanner MT4', id: 213791, price: 'Paid', kind: 'MT4 indicator', logo: 'anchored-vwap-bands-scanner.png',
    text: 'The nine-anchor VWAP scanner for MetaTrader 4: 1, 2 and 3 deviation bands, pinch and confluence detection, a stretch-and-return alert and a scanner of other symbols and timeframes. Free demo in the Strategy Tester.' },
  { name: 'Smooth MA Signals', id: 214481, price: 'Free', kind: 'Indicator', logo: 'smooth-ma-signals.png',
    text: 'One smooth moving average of your choice (Hull, TMA, McGinley, ALMA, T3, ZLEMA, VIDYA and more; Hull 55 by default), green while rising and red while falling, with a dot and an alert where it turns. Never trades.' },
  { name: 'Smooth MA Signals MT4', id: 214482, price: 'Free', kind: 'MT4 indicator', logo: 'smooth-ma-signals.png',
    text: 'A smooth moving average for MetaTrader 4 (Hull, TMA, McGinley, ALMA, T3, ZLEMA, VIDYA and more), coloured by slope, with a dot and an alert where it turns; final on bar close. Never trades.' },
  { name: 'Smooth MA Scanner', id: 214485, price: 'Paid', kind: 'Indicator', logo: 'smooth-ma-scanner.png',
    text: 'Up to three smooth moving averages, each on its own timeframe, coloured by slope with strength shades and a flat zone, plus a band, cross arrows, a dashboard and a slope scanner of other symbols and timeframes. Free demo in the Strategy Tester.' },
  { name: 'Smooth MA Scanner MT4', id: 214486, price: 'Paid', kind: 'MT4 indicator', logo: 'smooth-ma-scanner.png',
    text: 'Three multi-timeframe smooth moving averages for MetaTrader 4 with slope strength shades, a flat zone, a band, cross arrows, a dashboard and a slope scanner. Free demo in the Strategy Tester.' },
  { name: 'Chandelier Exit Signals', id: 214620, price: 'Free', kind: 'Indicator', logo: 'chandelier-exit-signals.png',
    text: 'The Chandelier Exit trailing stop: 3 ATRs from the 22-bar extreme close, green under price while long and red above while short, with an arrow and an alert where it flips; final on bar close. Never trades.' },
  { name: 'Chandelier Exit Signals MT4', id: 214619, price: 'Free', kind: 'MT4 indicator', logo: 'chandelier-exit-signals.png',
    text: 'The Chandelier Exit trailing stop for MetaTrader 4, with an arrow and an alert where it flips between long and short; every value is final on bar close. Never trades.' },
  { name: 'Chandelier Exit Scanner', id: 214626, price: 'Paid', kind: 'Indicator', logo: 'chandelier-exit-scanner.png',
    text: 'The Chandelier Exit with a choice of ATR average, a higher-timeframe stop (closed bars only), a near-stop warning, an optional trend filter, flip statistics next to their chance level and a scanner. Free demo in the Strategy Tester.' },
  { name: 'Chandelier Exit Scanner MT4', id: 214622, price: 'Paid', kind: 'MT4 indicator', logo: 'chandelier-exit-scanner.png',
    text: 'The Chandelier Exit scanner for MetaTrader 4: higher-timeframe stop, near-stop warning, optional trend filter, flip statistics and a scanner of other symbols and timeframes. Free demo in the Strategy Tester.' },
  { name: 'SuperTrend Adaptive Scanner', id: 214827, price: 'Paid', kind: 'Indicator', logo: 'supertrend-adaptive-scanner.png',
    text: 'SuperTrend in three modes (Classic, Adaptive with a volatility-following multiplier, Pivot), a higher-timeframe SuperTrend (closed bars only), a near-line warning, flip statistics and a scanner. Free demo in the Strategy Tester.' },
  { name: 'SuperTrend Adaptive Scanner MT4', id: 214828, price: 'Paid', kind: 'MT4 indicator', logo: 'supertrend-adaptive-scanner.png',
    text: 'The three-mode SuperTrend (Classic, Adaptive, Pivot) for MetaTrader 4 with a higher-timeframe line, a near-line warning, flip statistics and a scanner. Free demo in the Strategy Tester.' },
];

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
