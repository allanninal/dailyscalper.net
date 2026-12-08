/**
 * Guides (8 Dec 2026, Allan: "start the guides"): step-by-step how-tos with real phone screenshots.
 * Screenshots: assets/guides/*.webp, taken 8 Dec 2026 at 390px wide (iPhone size) from the public pages, no account
 * logged in, cookie banners declined. RoboForex serves Filipino to visitors in the Philippines; the captions translate.
 * Never screenshot mql5.com (Allan: "please do not scrape mql5.com"): MQL5 steps are text only.
 * Broker/VPS facts are "as of" GUIDE_DATE; re-check the pages before changing a figure.
 */
import { LINKS } from './config.mjs';
import { esc, head, masthead, footer } from './templates.mjs';

export const GUIDE_DATE = '8 December 2026';
const HIRE = 'https://www.allanninal.dev/hire/';
const out = (href, text, sponsored = true) =>
  `<a href="${esc(href)}" target="_blank" rel="${sponsored ? 'sponsored nofollow ' : ''}noopener">${text}</a>`;
const DISCLOSE =
  'Some links in this guide are affiliate links: if you open an account or buy through them, DailyScalper may earn a commission at no extra cost to you. It never changes which strategies are ranked or how.';

export const GUIDES = [
  {
    slug: 'follow-our-setups',
    title: 'How to follow our daily setups (and only the pairs you trade)',
    short: 'Follow our setups',
    lead: 'Where each setup is posted, how to read the entry zone, stop and targets, how to check how it ended, and how to follow one pair with a hashtag.',
    minutes: 3,
    steps: [
      {
        h: 'Open today’s setups',
        img: 'ds-home',
        alt: 'DailyScalper home page on a phone with the Today’s open setups button and the running totals',
        html: `<p>The <a href="/">home page</a> lists every setup we posted for the Tokyo, London and New York sessions, plus the weekly ideas. The boxes underneath are the running totals on our $1,500 demo account: setups published, wins, losses, break-evens and the net result in R (multiples of the risk).</p>`,
      },
      {
        h: 'Read one setup',
        img: 'ds-setup',
        alt: 'A gold sell setup page showing sell zone, stop, TP1, TP2 and the status Open · in the zone',
        html: `<p>Every setup has the same four numbers:</p>
<ul><li><b>Entry zone</b>: the price area where the order goes in (here, sell between 3,795 and 3,825).</li>
<li><b>Stop</b>: where the trade is closed if we are wrong.</li>
<li><b>TP1 and TP2</b>: the two targets.</li></ul>
<p>The yellow badge shows the status right now (waiting, in the zone, triggered, closed). “Watch on YouTube” is a short video of the reasoning; “Original post &amp; live updates” opens the Facebook post where each change is posted as it happens.</p>`,
      },
      {
        h: 'Check how every setup ended',
        img: 'ds-results',
        alt: 'The results page listing all 73 setups with wins, losses and cancelled ones',
        html: `<p><a href="/setups/">Results</a> lists every setup we ever posted, newest first, with how it ended. Losses and cancelled setups stay on the list. Results are on a demo account at 0.01 lot and include the spread and swap.</p>`,
      },
      {
        h: 'Follow only one pair with its hashtag',
        img: 'hashtag-card',
        alt: 'Card listing the hashtags: #DailyScalperXAUUSD for gold, #DailyScalperEURUSD, #DailyScalperForex, #DailyScalperStocks, #DailyScalperCrypto',
        wide: true,
        html: `<p>On Facebook, Instagram and X every setup and trade update ends with <b>#DailyScalper + the symbol</b>, for example <b>#DailyScalperXAUUSD</b> for gold or <b>#DailyScalperEURUSD</b>. Tap the hashtag, or search it, to see only that pair. For a whole market use <b>#DailyScalperForex</b> (forex, gold, silver, oil), <b>#DailyScalperStocks</b> (US stocks and indices) or <b>#DailyScalperCrypto</b>.</p>`,
      },
    ],
    after: `<p>The setups are education, not advice. Use them to learn how a trade is planned, and test any idea on a demo account first.</p>`,
  },
  {
    slug: 'copy-a-trader-on-roboforex',
    title: 'How to copy a trader on RoboForex, step by step',
    short: 'Copy a trader on RoboForex',
    lead: 'Pick a strategy from our screened list, read its risk on the broker’s own page, open a RoboForex account and start copying, with what to check before you put money in.',
    minutes: 6,
    affiliate: true,
    steps: [
      {
        h: 'Pick a strategy from the screened list',
        img: 'ds-rankings-rf',
        alt: 'DailyScalper rankings on a phone: Top 10 RoboForex with yield, max drawdown, trades, copiers, minimum deposit, fee and a Copy button',
        html: `<p>Open <a href="/rankings/">Copy trading</a>. Every strategy on it has already passed our gates: at least 90 days of history, 50 or more trades, real copiers, no martingale pattern and a maximum drawdown under 40% (<a href="/methodology/">how the screening works</a>). On the Weekly and Monthly tabs that 40% limit also applies to the strategy’s whole history. The broker page still shows more than our list, which is why step 3 matters. Note the <b>Min dep.</b> (smallest deposit) and <b>Fee</b> (the trader’s share of your profit), then tap <b>Copy</b>.</p>`,
      },
      {
        h: 'Read the strategy page on RoboForex',
        img: 'rf-strategy-top',
        alt: 'RoboForex strategy page in Filipino showing the subscription conditions: 20% of profit commission, payout every 4 weeks, 200 USD minimum deposit',
        html: `<p>Copy opens the strategy on RoboForex’s own site. In the Philippines RoboForex shows the page in Filipino. The key box is <b>“Mga kundisyon ng subscription”</b> (subscription conditions):</p>
<ul><li><b>Komisyon</b>: the commission, here 20% of the profit made for you.</li>
<li><b>Dalas ng payout</b>: how often the commission is paid, here every 4 weeks.</li>
<li><b>Min deposit, USD</b>: the least you can copy with, here 200 USD.</li></ul>
<p>The tabs <b>Lahat / Linggo / Buwan</b> switch the chart between all time, week and month.</p>`,
      },
      {
        h: 'Check the full history, not only the last weeks',
        img: 'rf-strategy-copy',
        alt: 'RoboForex yield chart for the whole history with 197.75% yield and a maximum drawdown of minus 46.34%, plus the Kopyahin ngayon (Copy now) button',
        html: `<p>Set the chart to <b>Lahat</b> (all) and read <b>Max drawdown</b>, the deepest fall from a peak. This example (shown for the steps only, not as a recommendation) looked calm in its recent weeks, yet its whole history shows a −46.34% drawdown; since 8 December our weekly and monthly lists reject it for exactly that reason. Ask yourself whether you could sit through a fall that size. Below the chart, <b>“Mga instrumento”</b> shows what it trades; here more than half is gold (XAUUSD).</p>`,
      },
      {
        h: 'Open a RoboForex account',
        html: `<p>Tap <b>“Kopyahin ngayon”</b> (Copy now). If you have no account yet, RoboForex asks you to register: you can also start from ${out(LINKS.roboforexSignup(), 'the RoboForex sign-up page')}. RoboForex may first show a “verify you are human” check. Register with your email or phone, then verify your identity in the Members Area (a photo ID and a proof of address), which RoboForex needs before you can deposit and withdraw.</p>`,
      },
      {
        h: 'Fund the account and start copying',
        html: `<p>Deposit at least the strategy’s minimum (200 USD in this example) in the Members Area, go back to the strategy page and tap <b>“Kopyahin ngayon”</b> again. RoboForex then asks which account to copy into and how much. From then on every trade the trader opens is opened in your account in proportion to your money, and the commission is taken only from profit.</p>`,
      },
      {
        h: 'Watch it, and know how to stop',
        html: `<p>Your copied trades show in the Members Area under copy trading. You can stop copying at any time from there; open trades are then closed or left to you depending on the option you choose. Check the strategy against <a href="/rankings/">our list</a> each week: if it drops off because it failed a gate, find out why before you leave money in it.</p>`,
      },
    ],
    after: `<p>Copy trading is still trading: past results do not repeat on demand, and you can lose the money you put in. Start with an amount you can afford to lose.</p>`,
  },
  {
    slug: 'copy-a-trader-on-litefinance',
    title: 'How to copy a trader on LiteFinance, step by step',
    short: 'Copy a trader on LiteFinance',
    lead: 'Find a screened LiteFinance trader, read the risk score, the trader’s own money at stake and the monthly results, then register and copy.',
    minutes: 5,
    affiliate: true,
    steps: [
      {
        h: 'Pick a trader from the screened list',
        img: 'ds-rankings-lf',
        alt: 'DailyScalper Top 10 LiteFinance with all-time yield, derived drawdown, risk 5 of 10, copiers, money managed and a Copy button',
        html: `<p>On <a href="/rankings/">Copy trading</a>, scroll to <b>Top 10 · LiteFinance</b>. LiteFinance publishes all-time yield and its own 1–10 risk score but no drawdown, so our drawdown is worked out from the published curve and shown as a minimum (“≥”). Tap <b>Copy</b>.</p>`,
      },
      {
        h: 'Read the trader page',
        img: 'lf-trader-top',
        alt: 'LiteFinance trader page with all-time profitability of 1904.47% and commission fees of 50%',
        html: `<p>The page opens on <b>Info about trader</b>. The big number is the all-time profitability. Under it, <b>commission fees</b> is the share of your profit the trader takes (here 50%, which is high). The tabs <b>Portfolio</b> and <b>Trading history</b> show what the trader holds and every closed trade.</p>`,
      },
      {
        h: 'Check the risk and the trader’s own money',
        img: 'lf-trader-summary',
        alt: 'LiteFinance summary: 562 days in ranking, about 285 USD personal assets, about 12,000 USD of copiers’ assets, 8 copiers, risk 5, and the monthly profitability list',
        html: `<p>In <b>Summary</b>, compare <b>personal assets</b> (the trader’s own money) with <b>copying traders’ assets</b>. In this example the trader has about 285 USD of their own in the account while copiers have about 12,000 USD, so copiers carry most of the risk. <b>Risk</b> is LiteFinance’s score: 5 or more is aggressive on its scale. The <b>Profitability</b> list shows every month: look for the losing months and how deep they were.</p>`,
      },
      {
        h: 'Register and verify',
        html: `<p>Tap <b>Registration</b> at the top of the trader page, or start from ${out(LINKS.litefinanceSignup(), 'LiteFinance social trading')}. Sign up with your email or phone and complete the identity check in your client profile so you can deposit and withdraw.</p>`,
      },
      {
        h: 'Deposit and copy',
        html: `<p>Deposit in the client area, open the same trader page while signed in and start copying, choosing how much of your balance to give this trader. Keep it to money you can afford to lose, and spread it over more than one trader if you can.</p>`,
      },
    ],
    after: `<p>LiteFinance yield is all-time, so it is not comparable with RoboForex’s 3-month figure. Past results are not a promise of future results.</p>`,
  },
  {
    slug: 'forex-vps-for-your-ea',
    title: 'How to get a forex VPS for your Expert Advisor',
    short: 'Get a forex VPS',
    lead: 'Why an EA needs a computer that never sleeps, the free RoboForex VPS and its conditions, a paid FXVM server, and how to put MetaTrader on it.',
    minutes: 6,
    affiliate: true,
    steps: [
      {
        h: 'Why a VPS',
        html: `<p>An Expert Advisor only trades while its MetaTrader is open and online. A laptop that sleeps, loses Wi-Fi or restarts for updates stops the EA, sometimes in the middle of a trade. A VPS (virtual private server) is a Windows computer in a data centre that stays on 24/7; you connect to it from your phone or PC and leave MetaTrader running there.</p>`,
      },
      {
        h: 'Option 1: the free VPS from RoboForex',
        img: 'inf-vps-top',
        alt: 'RoboForex free VPS server page with the Open an account and enable VPS button',
        html: `<p>RoboForex offers a ${out(LINKS.roboforexFreeVps(), 'free VPS server')} to its clients. It is a small machine (1 CPU core, 1 GB RAM, 30 GB disk, Windows Server 2019, connected by Remote Desktop), enough for one MetaTrader with a few EAs.</p>`,
      },
      {
        h: 'Read the conditions before you count on it',
        img: 'inf-vps-tc',
        alt: 'RoboForex free VPS terms: equity above 300 USD and at least 3 standard lots traded a month, otherwise 5 USD a month',
        html: `<p>As of ${GUIDE_DATE} the terms say the VPS stays free only while your account <b>equity is above 300 USD</b> (bonuses excluded) <b>and</b> you trade <b>at least 3 standard lots a month</b> (trades on CFDs, including US stocks, do not count). If you trade less, it costs 5 USD a month, taken from your wallet if you chose “Renew automatically”, otherwise the server is switched off. The banner at the top of the same page still shows an older offer (deposit 500 USD, free until 31 December 2025), so trust the terms section.</p>`,
      },
      {
        h: 'Apply in the Members Area',
        img: 'inf-vps-how',
        alt: 'Three steps on the RoboForex page: open and verify an account, apply for free VPS, get the details by email',
        html: `<p>Open and verify a RoboForex account, keep at least 300 USD on it, then apply in the <b>“Your VPS 2.0 server”</b> section of the Members Area. The server address, login and password arrive by email.</p>`,
      },
      {
        h: 'Option 2: a paid VPS from FXVM',
        img: 'fxvm-home',
        alt: 'FXVM home page with the Launch VPS now button',
        html: `<p>If you are not with RoboForex, or you run several terminals, a paid server is simpler: no trading-volume conditions and it works with any broker. ${out(LINKS.fxvm(), 'FXVM')} is a forex-only VPS host with servers next to the brokers’ own (Equinix data centres in London, New York and others), which keeps the delay between your EA and the broker low.</p>`,
      },
      {
        h: 'Choose a plan',
        img: 'fxvm-plans',
        alt: 'FXVM Lite VPS plan: 25 USD a month with a winter discount, 2 CPU cores, 1.5 GB RAM, 60 GB SSD, Windows Server',
        html: `<p>The smallest plan, <b>Lite VPS</b> (2 cores, 1.5 GB RAM, 60 GB SSD), is enough for one or two terminals; as of ${GUIDE_DATE} it lists at 25 USD a month, with a 30% discount running. Pick the location nearest your broker’s server, then tap <b>Launch Now</b>. FXVM states a 7-day money-back guarantee.</p>`,
      },
      {
        h: 'Connect and install MetaTrader',
        html: `<ol><li>Open Remote Desktop: on Windows press Start and type <b>Remote Desktop Connection</b>; on a Mac, iPhone or Android install Microsoft’s <b>Windows App</b>.</li>
<li>Enter the server address, user name and password from the email.</li>
<li>On the server, download MetaTrader 4 or 5 from your broker’s website, install it and log in to your trading account.</li>
<li>Add your EA to the chart, switch on <b>Algo Trading</b> (MT5) or <b>AutoTrading</b> (MT4), and check the smiley or the EA name in the chart corner.</li>
<li>Close the Remote Desktop window with the X. Do not sign out of Windows, or MetaTrader closes with it.</li></ol>`,
      },
    ],
    after: `<p>Check on the VPS once a day at first: that MetaTrader is connected (bottom-right corner) and the EA is still active.</p>`,
  },
  {
    slug: 'install-mql5-indicators-and-eas',
    title: 'How to buy, try and install our MT4/MT5 tools from the MQL5 Market',
    short: 'Install our EAs and indicators',
    lead: 'Find a tool on this site, try it free in the Strategy Tester, buy or download it on the MQL5 Market, and put it on a chart in MetaTrader.',
    minutes: 5,
    steps: [
      {
        h: 'Find the tool',
        img: 'ds-tools',
        alt: 'The DailyScalper tools page listing 125 tools, 63 of them free, grouped into Expert Advisors, Indicators and Utilities',
        html: `<p><a href="/tools/">EAs &amp; Indicators</a> lists all 125 tools, 63 of them free, grouped into Expert Advisors, Indicators and Utilities. Each one comes in an MT4 and an MT5 edition: pick the one that matches your MetaTrader.</p>`,
      },
      {
        h: 'Read the page and the backtest',
        img: 'ds-product',
        alt: 'A product page with the logo, MetaTrader 4 and Paid tags, the Buy on MQL5 button and screenshots',
        html: `<p>The product page explains what it does, shows screenshots and the inputs. <b>Buy on MQL5</b> (or <b>Download free on MQL5</b>) opens the product on the MQL5 Market, MetaTrader’s own store, which handles payment, licences and updates.</p>`,
      },
      {
        h: 'Try it free first',
        html: `<p>On the MQL5 product page choose <b>Free Demo</b>. The demo downloads into MetaTrader’s <b>Strategy Tester</b> (Ctrl+R in MetaTrader), where you can run it on past prices for any symbol and timeframe. Do this before buying a paid tool.</p>`,
      },
      {
        h: 'Buy or download, signed in to MQL5',
        html: `<p>You need a free MQL5.com account. Sign in to it in MetaTrader as well: <b>Tools → Options → Community</b>, enter the same login. Then buy or download on the product page; MQL5 sends it straight to the terminal that is signed in. Each purchase includes several activations (one per computer or VPS).</p>`,
      },
      {
        h: 'Install and add it to a chart',
        html: `<ol><li>Open the <b>Toolbox</b> (Ctrl+T), tab <b>Market</b> → <b>Purchased</b>, and click <b>Install</b> if it is not installed yet.</li>
<li>In the <b>Navigator</b> (Ctrl+N), open <b>Indicators → Market</b> or <b>Expert Advisors → Market</b>.</li>
<li>Drag the tool onto a chart, set the inputs and click OK.</li>
<li>For an Expert Advisor, tick <b>Allow Algo Trading</b> in its settings and switch on <b>Algo Trading</b> in the toolbar. To keep it running all day, put it on a <a href="/guides/forex-vps-for-your-ea/">VPS</a>.</li></ol>`,
      },
    ],
    after: `<p>Stuck on a step? Every product page on MQL5 has a Comments tab where the author answers.</p>`,
  },
  {
    slug: 'hire-a-developer',
    title: 'How to hire a developer for a custom EA, indicator or API integration',
    short: 'Hire a developer',
    lead: 'What to write down before you order a custom MetaTrader robot or indicator, or an API integration for your website, and how the order and payment work.',
    minutes: 3,
    steps: [
      {
        h: 'Decide what you need',
        html: `<p>The author of this site, Allan Ninal, builds custom <b>Expert Advisors and indicators for MT4 and MT5</b> (your strategy turned into rules a robot follows, alerts, dashboards, trade managers, MT4 to MT5 conversions) and <b>API integrations for websites</b> (connecting a site to payment, booking, messaging or other services).</p>`,
      },
      {
        h: 'Write the rules down',
        html: `<p>A one-page brief saves days of back-and-forth. For a trading robot include:</p>
<ul><li>Platform (MT4 or MT5), broker and symbols.</li>
<li>Entry rules, exactly: which indicator, which settings, which candle.</li>
<li>Exit rules: stop loss, take profit, trailing, time exits.</li>
<li>Money management: fixed lot or % risk, maximum trades.</li>
<li>Two or three chart screenshots of a trade it should take.</li></ul>
<p>For an API integration: the website platform, the service to connect, what should happen and when, and who owns the API keys.</p>`,
      },
      {
        h: 'Send the order',
        html: `<p>Open ${out(HIRE, 'Hire a developer', false)}. It opens an order on MQL5 Freelance addressed to Allan. Paste your brief, set a budget and a deadline. MQL5 Freelance holds the payment and releases it only when you accept the finished work, with source code if you ask for it.</p>`,
      },
    ],
    after: `<p>Not sure it can be done? Send the brief anyway: you get an answer on whether and how before anything is paid.</p>`,
  },
];

const img = (slug, g, s, i) =>
  s.img
    ? `<figure class="guide-shot${s.wide ? ' guide-shot--wide' : ''}"><img src="/assets/guides/${s.img}.webp" alt="${esc(s.alt)}" width="${
        s.wide ? 720 : 600
      }" height="${s.wide ? 900 : 1169}" loading="${i ? 'lazy' : 'eager'}" decoding="async"></figure>`
    : '';

export function guidePages({ SITE, ORG, graph, breadcrumbs, generatedAt }) {
  const pages = [];
  for (const g of GUIDES) {
    const url = `/guides/${g.slug}/`;
    const others = GUIDES.filter((o) => o !== g);
    const steps = g.steps
      .map(
        (s, i) => `
    <li class="guide-step" id="step-${i + 1}">
      <h2><span class="guide-step__n">${i + 1}</span>${esc(s.h)}</h2>
      ${s.html}
      ${img(g.slug, g, s, i)}
    </li>`
      )
      .join('');
    const html = `${head({
      title: `${g.title} | DailyScalper`,
      description: g.lead.slice(0, 158),
      canonical: `${SITE}${url}`,
      jsonLd: [
        graph(
          ORG,
          breadcrumbs([
            ['Home', '/'],
            ['Guides', '/guides/'],
            [g.short, url],
          ]),
          {
            '@type': 'HowTo',
            '@id': `${SITE}${url}#howto`,
            name: g.title,
            description: g.lead,
            totalTime: `PT${g.minutes}M`,
            step: g.steps.map((s, i) => ({
              '@type': 'HowToStep',
              position: i + 1,
              name: s.h,
              url: `${SITE}${url}#step-${i + 1}`,
              text: s.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
              ...(s.img ? { image: `${SITE}/assets/guides/${s.img}.webp` } : {}),
            })),
          }
        ),
      ],
    })}
${masthead('guides')}

<section class="hero" style="padding-block:clamp(2rem,6vw,4rem) 1rem">
  <div class="wrap">
    <p class="eyebrow"><a href="/guides/">Guides</a> · ${g.steps.length} steps · ${g.minutes} min read</p>
    <h1>${esc(g.title)}</h1>
    <p class="lede">${esc(g.lead)}</p>
    <p class="dim" style="font-size:0.95rem">Screenshots taken ${GUIDE_DATE} on a phone. Sites change: if a button has moved, the step still applies.</p>${
      g.affiliate ? `\n    <p class="dim" style="font-size:0.95rem">${esc(DISCLOSE)}</p>` : ''
    }
  </div>
</section>

<section class="block rule-top">
  <div class="wrap guide">
    <ol class="guide-steps">${steps}
    </ol>
    <div class="prose">${g.after}</div>
    <h2 style="margin-top:2.5rem">More guides</h2>
    <ul class="guide-list">${others.map((o) => `<li><a href="/guides/${o.slug}/">${esc(o.short)}</a></li>`).join('')}</ul>
    <p class="risk-note" style="margin-top:2rem">Education only, not financial advice. Trading CFDs and forex carries a high risk of losing money.</p>
  </div>
</section>

${footer(generatedAt)}`;
    pages.push({ path: `guides/${g.slug}/index.html`, html, url });
  }

  const index = `${head({
    title: 'Guides: copy trading, forex VPS, MT4/MT5 tools, our setups | DailyScalper',
    description:
      'Step-by-step guides with phone screenshots: follow our setups, copy a trader on RoboForex or LiteFinance, get a forex VPS, install MT4/MT5 tools, hire a developer.',
    canonical: `${SITE}/guides/`,
    jsonLd: [
      graph(
        ORG,
        breadcrumbs([
          ['Home', '/'],
          ['Guides', '/guides/'],
        ]),
        {
          '@type': 'ItemList',
          itemListElement: GUIDES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/guides/${g.slug}/`, name: g.title })),
        }
      ),
    ],
  })}
${masthead('guides')}

<section class="hero" style="padding-block:clamp(2rem,6vw,4rem) 1rem">
  <div class="wrap">
    <p class="eyebrow">Guides</p>
    <h1>Step by step, with screenshots</h1>
    <p class="lede">Short how-tos for the things readers ask us most, each with real phone screenshots of every screen.</p>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <div class="guide-cards">${GUIDES.map(
      (g) => `
      <a class="guide-card" href="/guides/${g.slug}/">
        <h2>${esc(g.title)}</h2>
        <p>${esc(g.lead)}</p>
        <span class="dim">${g.steps.length} steps · ${g.minutes} min</span>
      </a>`
    ).join('')}
    </div>
  </div>
</section>

${footer(generatedAt)}`;
  pages.push({ path: 'guides/index.html', html: index, url: '/guides/' });
  return pages;
}
