/**
 * Opening Range family: hand-written pages (SEO pilot, 24 Dec 2026). This file replaces the MQL5 listing and Gumroad
 * text on these pages. Every number comes from the family's own tests (parity, repaint, base-rate study of 13 Dec 2026).
 * Do not paste listing text in here: the build fails when a page shares too much with it (scripts/content-gates.mjs).
 * Change `changelog` only when something really changed; the page dates and the sitemap come from it.
 */
const MT5_FREE = 216713, MT4_FREE = 216712, MT5_PRO = 216717, MT4_PRO = 216716;
const PINE_FREE = 'tv-opening-range-pine', PINE_PRO = 'tv-opening-range-pro-pine';

const link = (slug, text) => `<a href="/tools/${slug}/">${text}</a>`;
const fam = '/tools/opening-range/';

export default {
  slug: 'opening-range',
  name: 'Opening range',
  editions: [MT5_FREE, MT5_PRO, MT4_FREE, MT4_PRO, PINE_FREE, PINE_PRO],

  changelog: [
    { date: '2026-12-13', editions: [MT5_FREE, MT5_PRO, MT4_FREE, MT4_PRO], text: 'Version 1.0 finished its tests: Python comparison, repaint probe and the MT5 validator-style runs.' },
    { date: '2026-12-14', editions: [MT5_FREE, MT5_PRO, MT4_FREE, MT4_PRO], text: 'Version 1.0 of all four MetaTrader editions went live on the MQL5 Market.' },
    { date: '2026-12-20', editions: [PINE_FREE, PINE_PRO], text: 'Pine Script v6 Free and Pro editions went on Gumroad.' },
    { date: '2026-12-24', editions: [MT5_FREE, MT5_PRO, MT4_FREE, MT4_PRO, PINE_FREE, PINE_PRO], text: 'Rewrote these pages from my test records, including the base-rate table and what the tests do not cover.' },
  ],

  family: {
    title: 'Opening range for MT5, MT4 and Pine: settings and tests',
    meta: 'My opening range indicator: London or New York open, box, break and target marks, the settings I ship, what my 2021-2026 test found, and where it falls short.',
    h1: 'Opening range indicator: settings, tests and limits',
    offers: [
      { name: 'Opening Range Levels', free: true, ids: [MT5_FREE, MT4_FREE, PINE_FREE] },
      { name: 'Opening Range Scanner', free: false, ids: [MT5_PRO, MT4_PRO, PINE_PRO] },
    ],
    // [edition id, screenshot index, caption]
    shots: [
      [MT5_PRO, 1, 'Gold, M5. Two sessions, the ladder on the newest one, and a statistics panel over 250 days. Here the New York 08:00 row reads "1x more often" (59% against 52% at other hours) while London 08:00 does not (45% against 50%).'],
      [MT5_PRO, 3, 'EURUSD, M15, Frankfurt 08:00 and New York 09:30. Frankfurt shows 73% against 57% on only 48 days. I would not lean on a sample that small.'],
      [MT5_FREE, 3, 'USDJPY, M15, the free edition on the Tokyo 09:00 open: one box, high and low, midline and a 1x target on each side.'],
    ],
    body: `
<p><b>The opening range is the high and low of the first 30 minutes after a session opens.</b> My tool draws it for MetaTrader 5, MetaTrader 4 and Pine Script, free for one session; the Pro edition is 45 USD on MQL5 and 55 USD in Pine Script, with three sessions, statistics and a scanner. Marks are set on closed bars only and do not move afterwards.</p>
<table>
<thead><tr><th>Fact</th><th>Detail</th></tr></thead>
<tbody>
<tr><td>MetaTrader version</td><td>1.0, live on the MQL5 Market since 14 December 2026</td></tr>
<tr><td>Pine Script</td><td>v6 source, on Gumroad since 20 December 2026</td></tr>
<tr><td>Default session</td><td>London 08:00 (Pro adds New York 08:00)</td></tr>
<tr><td>Default range, window, target</td><td>30 minutes, 4 hours, 1.0 x the range height</td></tr>
<tr><td>MetaTrader inputs</td><td>21 in the free edition, 39 in Pro</td></tr>
<tr><td>Timeframes</td><td>any that divides the range: M1 to M30 for 30 minutes</td></tr>
<tr><td>Trades</td><td>none; it draws, marks and alerts</td></tr>
</tbody>
</table>

<h2>What is on the chart, and how I read it</h2>
<p>A tinted box covers the bars that make the range. When the last of them closes, the box stops changing and two lines carry its high and low through the next four hours, with a dotted line halfway. A dashed line sits one range height above the high and another one the same distance below the low.</p>
<p>After that there are three things to watch. The first close outside the range gets an arrow. If price then travels a full range height in that direction before it comes back across to the other side, the day is marked 1x. If it crosses back to the far side first, it is marked failed. A day can also end with neither, when the window runs out, and that happens more than people expect (see the numbers further down).</p>
<p>The status lines in the top right corner matter more than they look. They show which UTC offset the tool believes your server uses and where it got it from: your own setting, the weekly close on the chart, the live clock, or an assumption. If that line is wrong, every box on the chart is wrong, so read it once after you attach it.</p>

<h2>Settings I ship, and when I would change them</h2>
<h3>Which open</h3>
<p>London 08:00 is the free default, chosen with currency and gold traders in mind. New York 09:30 is the stock-market open and the one I would pick for index CFDs. New York 08:00 is the odd one out: it is the quiet half hour before the 08:30 US data, and it is the Pro edition's second session because of what I measured. Frankfurt 08:00, Tokyo 09:00 and a custom time are there too. Each city follows its own daylight saving rules, so London stays at 08:00 in London all year.</p>
<h3>Range length</h3>
<p>Thirty minutes is the default. Fifteen minutes gives a narrow box that breaks almost every day. Sixty minutes gives a wide box, and then the 1x target is far away: in my study a 60-minute range reached it on only 19% to 44% of broken days within the four hours. If you want the longer range, lengthen the window as well, or accept that many days will finish with no result.</p>
<h3>Target and window</h3>
<p>The target multiple changes the marks and the statistics, not only a line on the chart. Set 1.5 and "1x first" now means the further level came first. Pro also draws a ladder at 0.5, 1, 1.5, 2 and 3 times the range; those extra lines are only drawings. The window is how long after the range a day stays open. I leave it at 240 minutes so that a London range is finished before New York is well under way.</p>
<h3>Broker clock</h3>
<p>Leave it on Auto for a normal forex account. It compares Friday closes in winter, in the weeks when only the US has changed its clocks, and in summer, and works out which daylight saving rule your server follows. Crypto has no Friday close, so there it assumes European summer time and says so. If your broker runs on something unusual, choose Fixed and type the offset.</p>

<h2>What I put next to it</h2>
<p>The partner I would add first is ${link('session-levels', 'Session Levels')}, for yesterday's high and low on the same chart, because a range break straight into the previous day's high is a different picture from a break into open space. An ${link('anchored-vwap-bands-signals', 'anchored VWAP')} from the session open is the other common partner. ${link('reach-odds', 'Reach Odds')} answers a related question for single bars. I have not tested any of these pairs for better results, and you need none of them.</p>

<h2>What my own test found</h2>
<p>Before I wrote the indicator I measured the idea on RoboForex M1 history from January 2021 to 10 December 2026, about 1,540 weekdays for each of EURUSD, GBPUSD, USDJPY, XAUUSD and BTCUSD. A break was the first one-minute close outside the range. The comparison was the same rules started at a random minute between 01:00 and 19:00 server time, one per day.</p>
<p>A 30-minute range was broken on 96% to 100% of days, and the first break went up on about half of them. So the break itself tells you very little. Here is how often the 1x level came before the far side of the range:</p>
<table>
<thead><tr><th>Market</th><th>London 08:00</th><th>New York 08:00</th><th>Random start</th></tr></thead>
<tbody>
<tr><td>EURUSD</td><td>44.2%</td><td>56.2%</td><td>48.0%</td></tr>
<tr><td>GBPUSD</td><td>45.3%</td><td>56.7%</td><td>48.3%</td></tr>
<tr><td>USDJPY</td><td>42.2%</td><td>58.6%</td><td>48.5%</td></tr>
<tr><td>XAUUSD</td><td>45.9%</td><td>54.7%</td><td>51.5%</td></tr>
<tr><td>BTCUSD</td><td>48.3%</td><td>54.6%</td><td>49.9%</td></tr>
</tbody>
</table>
<p>London 08:00 did no better than a random start. New York 08:00 did better on all five, and that is why it became a Pro default. But look closer. On the New York 08:00 range only 5% to 8% of broken days ran out of time, against 11% to 14% for random starts and 15% to 25% for London. A narrow range before a data release gets resolved quickly. Count only the days that did resolve and the lead over random shrinks to between 1.5 and 7 points. Counted the same way, London sits within 3 points of random: above it on four markets, below on gold.</p>
<p>Three more cautions. With 15-minute ranges the New York 08:00 advantage mostly disappears, and with 60-minute ranges it is gone on four of the five. I used one random draw, not thousands. And the figures ignore spread, commission and slippage, so they are not a trading result. I have not tested opening range breaks as a strategy with costs, and I make no claim that trading them pays.</p>
<p>The Pro panel repeats this comparison on your own chart. It runs the same rules from every other whole hour of the same days and only says "1x more often" or "less often" when the gap is at least two standard errors and both sides have 30 or more broken ranges. When you test several sessions on several symbols, expect the odd verdict by luck.</p>

<h2>How the code was checked</h2>
<p>I wrote the rules twice, once in MQL and once in Python, and compared the two bar by bar.</p>
<ul>
<li>MT5 free: 58,019,082 values across 54 files, 33,012 breaks, no mismatch.</li>
<li>MT5 Pro, statistics and verdict included: 122,400,102 values, no mismatch.</li>
<li>MT4: 22.8 million values for the free edition and 18.5 million for Pro, no mismatch.</li>
<li>Repaint probe: 40.7 million ticks on MT5 and 8.4 million on MT4 in every-tick mode. No closed bar changed and nothing fired on the forming bar.</li>
<li>Pine: compared in PineTS, a separate Pine runtime, on the latest 12,000 bars of eight series. 5.76 million values for the free script and 13.8 million for Pro, no mismatch.</li>
</ul>
<p>What that does not cover: alerts arriving on a live chart (the MetaTrader tester stays silent), brokers whose week does not close at 17:00 New York time, and data feeds other than the ones tested. PineTS is not TradingView's own engine.</p>

<h2>What it does not do</h2>
<p>It does not place, size or close orders. It does not forecast which side will break. It is late by design, because a break is only known once the bar has closed, and on M30 that can be a long way past the level. It draws nothing on a timeframe that does not divide the range, which with the 30-minute default rules out H1 and everything above it. A day with more than a fifth of its range bars missing is skipped. When one bar reaches both the target and the far side, I count it as failed, because bar data cannot say which came first.</p>

<h2>Free or Pro</h2>
<table>
<thead><tr><th>Feature</th><th>Free: Levels</th><th>Pro: Scanner, 45 USD (Pine 55 USD)</th></tr></thead>
<tbody>
<tr><td>Sessions on one chart</td><td>1</td><td>up to 3</td></tr>
<tr><td>Box, high, low, midline, 1x targets</td><td>yes</td><td>yes</td></tr>
<tr><td>Target ladder</td><td>no</td><td>yes</td></tr>
<tr><td>Statistics against other hours</td><td>no</td><td>yes</td></tr>
<tr><td>Multi-symbol table</td><td>no</td><td>up to 40 symbols in MetaTrader, 8 in Pine</td></tr>
<tr><td>Alerts</td><td>break</td><td>break, target, failed, scanner</td></tr>
</tbody>
</table>
<p>If you trade one open on one chart, take the free one and stop there. Pro is for someone who wants London and New York together, wants to see whether an open differs from other hours on their symbol, or watches several markets at once.</p>

<h2 id="platforms">MT5, MT4 and Pine differences</h2>
<p>The range rules are the same on all three, and so are the MetaTrader buffer numbers. The differences are practical:</p>
<ul>
<li><b>MT4</b> has no grouped headings in its inputs window, so the same settings appear as one long list. It also has no trade-server clock function: the live offset is read from the time of the last price received. If you attach it while the market is closed, check the status line or set the clock yourself.</li>
<li><b>MT5</b> reads the trade server's clock directly on a live chart.</li>
<li><b>Pine</b> takes session times from the platform's time zones, so there is no broker clock to detect. The scanner stops at 8 symbols, and the Pro statistics read the latest 1,500 bars by default, which is only about 15 days on M15. The verdict will often say there are too few cases until you raise that input.</li>
</ul>

<h2>Questions people ask</h2>
<h3>Does it repaint?</h3>
<p>No. A box grows while its bars are forming the range, then freezes. Arrows, 1x marks and failed marks are written when their bar closes.</p>
<h3>Why is my box an hour off?</h3>
<p>Nearly always the clock. Read the status line, and if the offset differs from your broker's, set Server clock to EU, New York close or Fixed.</p>
<h3>Which chart timeframe should I use?</h3>
<p>M5 or M15 for a 30-minute range. M1 works and draws the same box from finer bars, but break marks come earlier than on M15 because the close that counts is the one-minute close.</p>
<h3>Can an Expert Advisor read it?</h3>
<p>Yes, on MetaTrader. Range high and low are buffers 0 and 1, the break is buffer 5. Read them from shift 1, the last closed bar. The edition pages below show the call.</p>
<h3>Is the free edition a trial?</h3>
<p>No, it does not expire. It is a smaller tool: one session and no panel or scanner.</p>`,
    related: [['session-levels', 'Session Levels'], ['anchored-vwap-bands-signals', 'Anchored VWAP'], ['reach-odds', 'Reach Odds']],
  },

  pages: {
    [MT5_FREE]: {
      title: 'Free opening range indicator for MT5 | DailyScalper',
      meta: 'Opening Range Levels 1.0 for MetaTrader 5: free, 21 inputs, one session. How to install it from the Market, the buffers an EA can read, and what Pro adds.',
      shots: ['EURUSD M15, London 08:00: the box, the up arrow on the first close outside it, and the 1x line on each side.', 'Gold M5: price reached the upper 1x level, marked with a tick. The status lines top right show the server offset.', 'GBPUSD M15 with the New York 08:00 open: a down break that reached 1x.', 'USDJPY M15 with the Tokyo 09:00 open.'],
      body: `
<p><b>Opening Range Levels for MetaTrader 5 is a free indicator that draws one session's opening range and marks the break and its result on closed bars.</b></p>
<table><tbody><tr><td>Install</td><td>Indicator, installed from the MQL5 Market inside MetaTrader 5</td></tr><tr><td>Sessions</td><td>one; London 08:00 by default</td></tr><tr><td>Inputs</td><td>21</td></tr><tr><td>Buffers</td><td>11</td></tr><tr><td>Alerts</td><td>break, as pop-up, push, sound or e-mail</td></tr><tr><td>Published</td><td>14 December 2026</td></tr></tbody></table>
<p>This is the free MetaTrader 5 edition: an indicator installed from the MQL5 Market, version 1.0, with one opening range a day. It suits one person watching one open. The ${link('opening-range', 'family page')} has the settings advice and my test results.</p>
<h2>Install and first run on MT5</h2>
<ol>
<li>In the terminal, open the Toolbox, go to Market, and search for Opening Range Levels. Press Free.</li>
<li>Find it in the Navigator under Indicators, then Market, and drag it onto an M5 or M15 chart.</li>
<li>Read the second status line. It should name your server's offset.</li>
<li>For phone alerts, enter your MetaQuotes ID under Tools, Options, Notifications. Push is switched on by default.</li>
</ol>
<h2>Reading it from your own EA</h2>
<p>Eleven buffers are exposed. 0 to 4 hold high, low, midline, upper and lower target. 5, 6 and 7 hold the break, target and failed events as +1 or -1. 8 is the width against the 20-day average, 9 the server offset in hours and 10 the state of the day.</p>
<pre><code>int h = iCustom(_Symbol, _Period, "Market\\\\Opening Range Levels");
double brk[1];
if(CopyBuffer(h, 5, 1, 1, brk) == 1 && brk[0] == 1.0)
   Print("Upward break on the last closed bar");</code></pre>
<p>Create the handle once in OnInit. A bar with no event returns EMPTY_VALUE.</p>
<h2>Compared with the other editions</h2>
<p>The ${link('opening-range-levels-mt4', 'MT4 edition')} draws the same levels; MT5 adds grouped inputs and reads the server clock directly. Pro, the ${link('opening-range-scanner', 'Opening Range Scanner for MT5')}, adds two more sessions, the ladder, the comparison panel and the symbol table for 45 USD.</p>`,
    },
    [MT5_PRO]: {
      title: 'Opening Range Scanner for MT5, 45 USD | DailyScalper',
      meta: 'Opening Range Scanner 1.0 for MetaTrader 5: three sessions, 39 inputs, 51 buffers, statistics against other hours and a 40-symbol table. 45 USD.',
      shots: ['EURUSD M15: scanner top left, statistics bottom left. With 66 days of history neither session differs clearly from other hours.', 'Gold M5 over 250 days: New York 08:00 reads "1x more often", London 08:00 does not.', 'GBPUSD M15 with all three sessions switched on. All three verdicts say no clear difference.', 'EURUSD M15 with Frankfurt 08:00 and New York 09:30, on a light chart.'],
      body: `
<p><b>Opening Range Scanner for MetaTrader 5 draws up to three opening ranges, compares each with other hours of the same days, and watches other symbols.</b></p>
<table><tbody><tr><td>Install</td><td>Indicator, installed from the MQL5 Market inside MetaTrader 5</td></tr><tr><td>Sessions</td><td>up to three; London 08:00 and New York 08:00 on</td></tr><tr><td>Inputs</td><td>39</td></tr><tr><td>Buffers</td><td>51</td></tr><tr><td>Scanner</td><td>up to 40 symbols</td></tr><tr><td>Alerts</td><td>break, target, failed, and scanner changes</td></tr><tr><td>Published</td><td>14 December 2026</td></tr></tbody></table>
<p>The paid MetaTrader 5 edition is a 45 USD indicator from the MQL5 Market with up to 10 activations. It is a one-time price with no rental option. It is the version I would use to decide whether an open is worth watching on a particular symbol before watching it.</p>
<h2>What to set up first</h2>
<ol>
<li>Try the demo in the Strategy Tester in visual mode. It has every feature, but the table only shows the tester symbol.</li>
<li>After buying, type your symbols into the scanner list with your broker's exact names, for example a gold symbol with a suffix. Leaving it empty uses Market Watch, 12 symbols by default.</li>
<li>Scroll back or let history load before reading the panel. My screenshots show 34 to 66 days on M15 charts that had little history, and 250 on a well-loaded M5 chart. Fewer than 30 broken days gives no verdict.</li>
<li>Switch on session 3 if you want New York 09:30 as well. Two sessions are on by default.</li>
</ol>
<h2>Extra buffers for EAs</h2>
<p>Buffers 0 to 10 match the free edition. Sessions two and three repeat that layout at 11 and 22. From 33 come the statistics: days counted, up first, target first, failed, the other-hours rate and the verdict, six per session.</p>
<pre><code>int h = iCustom(_Symbol, _Period, "Market\\\\Opening Range Scanner");
double v[1];
// buffer 38: verdict for session 1 (+1 more often, -1 less often, 0 no clear difference)
if(CopyBuffer(h, 38, 1, 1, v) == 1 && v[0] != EMPTY_VALUE)
   Print("Session 1 verdict: ", v[0]);</code></pre>
<h2>Cost of the extras</h2>
<p>The panel reruns the rules from many start hours, and the table reads other symbols, so it works harder than the free edition. If your VPS is small, turn off the table or the panel; the boxes and marks do not depend on either. The same edition exists as an ${link('opening-range-scanner-mt4', 'MT4 edition')}, and the ${link('opening-range-levels', 'free edition')} covers a single session.</p>`,
    },
    [MT4_FREE]: {
      title: 'Free opening range indicator for MT4 | DailyScalper',
      meta: 'Opening Range Levels 1.0 for MetaTrader 4: free, one session, 11 buffers. Market install steps, an iCustom example and the MT4 clock caveat.',
      shots: ['EURUSD M15 in MT4, London 08:00 open.', 'Gold M5 in MT4 after the upper 1x level was reached.', 'GBPUSD M15, New York 08:00 open.', 'USDJPY M15, Tokyo 09:00 open.'],
      body: `
<p><b>Opening Range Levels MT4 is the free one-session opening range for MetaTrader 4, with the same rules and buffer numbers as the MT5 edition.</b></p>
<table><tbody><tr><td>Install</td><td>Indicator, installed from the MQL5 Market inside MetaTrader 4</td></tr><tr><td>Inputs</td><td>21, in one list</td></tr><tr><td>Chart periods</td><td>M1 to M30 for a 30-minute range</td></tr><tr><td>Days drawn</td><td>20 by default</td></tr><tr><td>Target</td><td>1.0 x the range height</td></tr><tr><td>Published</td><td>14 December 2026</td></tr></tbody></table>
<p>The free MetaTrader 4 edition is a separate MT4 build of the same rules, version 1.0. I compared its values with the Python version on its own: 22.8 million of them on MT4 history, none different.</p>
<h2>Install on MT4</h2>
<ol>
<li>Open the Terminal window at the bottom, choose the Market tab and get Opening Range Levels.</li>
<li>It appears in the Navigator under Indicators, inside Market. Drag it onto an M5, M15 or M30 chart.</li>
<li>In the Inputs tab the 21 settings are one flat list. The first six choose the open, the range and the target.</li>
<li>Check the status lines, then save a template so the setup follows you to other charts.</li>
</ol>
<h2>One thing MT4 does differently</h2>
<p>MT4 cannot ask the trade server for its time. The tool estimates the offset from the last price it received, then cross-checks the daylight saving rule against the Friday closes. When you attach it during a weekend or a quiet holiday, that last price is old, so look at the offset shown and override it with the Server clock input if it is wrong.</p>
<h2>Calling it from an MQL4 EA</h2>
<pre><code>double brk = iCustom(NULL, 0, "Market\\\\Opening Range Levels", 5, 1);  // buffer 5, last closed bar
if(brk == 1.0)  Print("Upward break");
if(brk == -1.0) Print("Downward break");</code></pre>
<p>Buffers 0 and 1 give the range high and low in the same way. Also available: the ${link('opening-range-levels', 'MT5 edition')} and the ${link('opening-range-scanner-mt4', 'Pro edition for MT4')}. Settings and test numbers are on the <a href="${fam}">family page</a>.</p>`,
    },
    [MT4_PRO]: {
      title: 'Opening Range Scanner for MT4, 45 USD | DailyScalper',
      meta: 'Opening Range Scanner 1.0 for MetaTrader 4: three sessions, a statistics panel and a multi-symbol table for 45 USD. Setup and limits on MT4.',
      shots: ['MT4: two sessions with the symbol table and the statistics panel on EURUSD M15.', 'Gold M5 in MT4 with 250 days counted.', 'Three sessions on GBPUSD M15.', 'Frankfurt and New York 09:30 on a light MT4 chart.'],
      body: `
<p><b>Opening Range Scanner MT4 is the paid MetaTrader 4 build: three sessions, a comparison panel and a symbol table.</b></p>
<table><tbody><tr><td>Install</td><td>Indicator, installed from the MQL5 Market inside MetaTrader 4</td></tr><tr><td>Inputs</td><td>39</td></tr><tr><td>Panel</td><td>250 days counted by default, 30 broken days needed</td></tr><tr><td>Table</td><td>12 symbols by default, 40 at most</td></tr><tr><td>Panel corners</td><td>table top left, statistics bottom left</td></tr><tr><td>Published</td><td>14 December 2026</td></tr></tbody></table>
<p>Opening Range Scanner for MetaTrader 4 costs 45 USD and is its own purchase: an MQL5 Market licence for the MT4 edition does not cover the MT5 one. It carries 39 inputs and 51 buffers.</p>
<h2>Getting useful statistics on MT4</h2>
<p>MT4 only calculates from the bars it has. Before trusting the panel, raise Max bars in chart under Tools, Options, Charts, scroll the chart back and wait for the history to arrive. On a fresh account you may see a few dozen days, or "few days" instead of a verdict. For the table, open each listed symbol's chart once on the same timeframe so the terminal downloads its history.</p>
<h2>What I checked on this build</h2>
<p>Across nine files from EURUSD and XAUUSD M15, 18.5 million values matched the Python reference, including 3,812 breaks and the verdict. The repaint check compared what each bar showed live with what it showed later and found no difference. Alerts on a live MT4 chart are not covered by those tests.</p>
<h2>Reading the verdict from an EA</h2>
<pre><code>double verdict = iCustom(NULL, 0, "Market\\\\Opening Range Scanner", 38, 1);
if(verdict != EMPTY_VALUE && verdict == 0.0)
   Print("This open behaves like other hours on this chart");</code></pre>
<p>Session two starts at buffer 11 and session three at 22. If you only need one box, the ${link('opening-range-levels-mt4', 'free MT4 edition')} is enough. The ${link('opening-range-scanner', 'MT5 build')} is the better choice if your broker offers both platforms, mainly for its grouped settings.</p>`,
    },
    [PINE_FREE]: {
      title: 'Free opening range Pine Script v6 source | DailyScalper',
      meta: 'Free Pine Script v6 opening range: one session, box, target and failed marks, break alert. Install from source on the free Basic plan. Test numbers included.',
      shots: ['The box, the break and the target on a chart.', 'The same on a light theme.', 'The mark sits on the bar that made the event.', 'A failed break, marked in grey.', 'The settings dialog.', 'Alerts fire on closed bars.', 'Free and Pro side by side.', 'What is drawn on the chart.'],
      body: `
<p><b>The free Pine Script v6 edition draws a session's opening range, its targets and the break or failure, from source you add yourself.</b></p>
<table><tbody><tr><td>File</td><td>one .pine file, with an install guide</td></tr><tr><td>Plan needed</td><td>any, including free Basic</td></tr><tr><td>Sessions</td><td>one, from five city presets or a custom time</td></tr><tr><td>History drawn</td><td>10 days by default</td></tr><tr><td>Licence</td><td>PolyForm Noncommercial</td></tr><tr><td>Published</td><td>20 December 2026</td></tr></tbody></table>
<p>This edition is one .pine file that you paste into the Pine Editor yourself. It is free under the PolyForm Noncommercial licence, so use it for your own trading and do not resell it.</p>
<h2>Install it</h2>
<ol>
<li>Download the zip from Gumroad and open OpeningRangeLevels.pine in a text editor.</li>
<li>Open the Pine Editor under your chart, make a new indicator and replace its contents with the file.</li>
<li>Save, then Add to chart. Use a 5 or 15 minute chart for the 30-minute default.</li>
<li>For alerts, pick "Any alert() function call" to get one message per break with the session and level in it.</li>
</ol>
<h2>What it uses of your script limits</h2>
<p>Ten plots, two alert conditions, no requests for other symbols or timeframes, and at most 40 boxes, 200 lines and 200 labels. Every plotted value is visible in the Data Window.</p>
<h2>How it was checked</h2>
<p>Six settings, from a 15-minute New York 09:30 range to a custom UTC time, gave 5,760,000 values in PineTS that matched my Python rules with no difference, including 3,651 breaks. Cutting the history short at three points changed none of 2,375,920 closed-bar values.</p>
<p>It is a separate build from the MetaTrader editions and takes its session times from the chart platform, so there is no broker clock setting. For two or three sessions and statistics there is ${link('opening-range-pro-pine', 'Opening Range Pro')}; MetaTrader users want the ${link('opening-range-levels', 'free MT5 edition')}.</p>`,
    },
    [PINE_PRO]: {
      title: 'Opening Range Pro Pine Script v6, 55 USD | DailyScalper',
      meta: 'Opening Range Pro Pine Script source: three sessions, target ladder, statistics against other hours and an 8-symbol table. 55 USD, with its real limits.',
      shots: ['Three sessions with the statistics panel and scanner table.', 'Light theme.', 'The history panel: it describes past days, not a forecast.', 'The target ladder.', 'EURUSD on M15.', 'Settings dialog.', 'Alerts on closed bars.', 'Free and Pro compared.'],
      body: `
<p><b>Opening Range Pro adds two more sessions, a target ladder, a history panel and a symbol table to the Pine Script edition.</b></p>
<table><tbody><tr><td>File</td><td>one .pine file, readable source</td></tr><tr><td>Sessions</td><td>three; London and New York 08:00 on</td></tr><tr><td>Days drawn</td><td>6 per session by default</td></tr><tr><td>Statistics</td><td>last 250 days within the bars kept</td></tr><tr><td>Symbol table</td><td>8 slots</td></tr><tr><td>Published</td><td>20 December 2026</td></tr></tbody></table>
<p>The Pro script is 55 USD once, with 12 months of updates and a personal-use licence. You receive the readable source.</p>
<h2>Set the statistics up before you judge them</h2>
<p>By default the script reads the latest 1,500 bars for its comparison, to stay quick on a free plan. That is roughly 15 days on M15 and 5 days on M5, too few for a verdict, so the panel will say n/a. Raise "Bars kept for the statistics" (up to 20,000) until the days counted pass 30 broken ranges. If the chart then reports that the script takes too long, step back down.</p>
<h2>The symbol table</h2>
<p>Eight slots, each reading its symbol's last 500 bars at your chart's timeframe. A dot in front of a cell means that session was not running on the latest bar. Symbols from a different data source may show a dash. These eight requests are the only ones the script makes.</p>
<h2>Verification</h2>
<p>48 plots and 4 alert conditions compile with no errors or warnings. In PineTS, 13,824,000 plotted values across three settings matched the Python rules, 113,027 verdicts among them, and so did 864,000 values from one scanner row run on the chart's own symbol. A truncated-history replay changed none of 11,404,416 closed-bar values. The other seven scanner rows use the same function but were not compared one by one.</p>
<p>One session is enough for many people: ${link('opening-range-pine', 'the free script')} does that. If you trade on MetaTrader, the ${link('opening-range-scanner', 'MT5 scanner')} covers up to 40 symbols.</p>`,
    },
  },
};
