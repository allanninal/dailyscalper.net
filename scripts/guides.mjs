/**
 * Guides (8 Dec 2026, Allan: "start the guides"): step-by-step how-tos with real phone screenshots.
 * Screenshots: assets/guides/*.webp, taken 8 Dec 2026 at 390px wide (iPhone size) from the public pages, no account
 * logged in, cookie banners declined. RoboForex serves Filipino to visitors in the Philippines; the captions translate.
 * Never screenshot mql5.com (Allan: "please do not scrape mql5.com"): MQL5 steps are text only.
 * Broker/VPS facts are "as of" GUIDE_DATE; re-check the pages before changing a figure.
 */
import { LINKS } from './config.mjs';
import { esc, head, masthead, footer, metaDescription } from './templates.mjs';
import { TOOLS, FREE_COUNT } from './catalog.mjs';

export const GUIDE_DATE = '8 December 2026';
/** Guides retired on 29 Dec 2026 (copy trading): their URLs serve the retired page. */
export const RETIRED_GUIDES = ['copy-a-trader-on-roboforex', 'copy-a-trader-on-litefinance'];
const HIRE = 'https://www.allanninal.dev/hire/';
const out = (href, text, sponsored = true) =>
  `<a href="${esc(href)}" target="_blank" rel="${sponsored ? 'sponsored nofollow ' : ''}noopener">${text}</a>`;
const DISCLOSE =
  'Some links in this guide are affiliate links: if you buy through them, DailyScalper may earn a commission at no extra cost to you.';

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
    slug: 'forex-vps-for-your-ea',
    title: 'How to get a forex VPS for your Expert Advisor',
    short: 'Get a forex VPS',
    lead: 'Why an EA needs a computer that never sleeps, how to choose a forex VPS, and how to put MetaTrader on it.',
    minutes: 6,
    affiliate: true,
    steps: [
      {
        h: 'Why a VPS',
        html: `<p>An Expert Advisor only trades while its MetaTrader is open and online. A laptop that sleeps, loses Wi-Fi or restarts for updates stops the EA, sometimes in the middle of a trade. A VPS (virtual private server) is a Windows computer in a data centre that stays on 24/7; you connect to it from your phone or PC and leave MetaTrader running there.</p>`,
      },
      {
        h: 'A forex VPS from FXVM',
        img: 'fxvm-home',
        alt: 'FXVM home page with the Launch VPS now button',
        html: `<p>A paid forex VPS works with any broker. Some brokers also offer one to their own clients, so ask yours first and read the conditions. ${out(LINKS.fxvm(), 'FXVM')} is a forex-only VPS host with servers next to the brokers’ own (Equinix data centres in London, New York and others), which keeps the delay between your EA and the broker low.</p>`,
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
    lead: 'Find a tool on this site, try it free in the Strategy Tester, get it on the MQL5 Market, and put it on a chart in MetaTrader.',
    minutes: 5,
    steps: [
      {
        h: 'Find the tool',
        img: 'ds-tools',
        alt: 'The DailyScalper tools page on a phone, with tools grouped into Expert Advisors, Indicators and Utilities',
        html: `<p><a href="/tools/">EAs &amp; Indicators</a> lists all ${TOOLS.length} editions, ${FREE_COUNT} of them free, grouped into Expert Advisors, Indicators and Utilities. MetaTrader tools come as MT4 or MT5 editions: pick the one that matches your MetaTrader.</p>`,
      },
      {
        h: 'Read the page and the backtest',
        img: 'ds-product',
        alt: 'A product page with the logo, MetaTrader 4 and Paid tags, the Buy on MQL5 button and screenshots',
        html: `<p>The product page explains what it does, shows screenshots and the inputs. <b>Buy on MQL5</b> (or <b>Get it free on MQL5</b>) opens the product on the MQL5 Market, MetaTrader’s own store, which handles payment, licences and updates.</p>`,
      },
      {
        h: 'Try it free first',
        html: `<p>On the MQL5 product page choose <b>Free Demo</b>. The demo downloads into MetaTrader’s <b>Strategy Tester</b> (Ctrl+R in MetaTrader), where you can run it on past prices for any symbol and timeframe. Do this before buying a paid tool.</p>`,
      },
      {
        h: 'Buy or get it free, signed in to MQL5',
        html: `<p>You need a free MQL5.com account. Sign in to it in MetaTrader as well: <b>Tools → Options → Community</b>, enter the same login. Then buy the tool, or get the free one, on its product page or in the terminal’s own <b>Market</b> tab. The terminal installs it for you: there is no file to download or copy. Each new computer or VPS uses one activation; our paid tools come with 10.</p>`,
      },
      {
        h: 'Install and add it to a chart',
        html: `<ol><li>Open the <b>Toolbox</b> in MT5 or the <b>Terminal</b> window in MT4 (Ctrl+T), tab <b>Market</b> → <b>Purchased</b>, and click <b>Install</b> if it is not installed yet.</li>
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
      description: metaDescription(g.lead),
      type: 'article',
      image: { src: `/assets/og/guide-${g.slug}.jpg`, width: 1200, height: 630, alt: g.title },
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
    title: 'Guides: our setups, forex VPS, MT4/MT5 tools | DailyScalper',
    image: { src: '/assets/og/guides.jpg', width: 1200, height: 630, alt: 'DailyScalper step-by-step guides' },
    description:
      'Step-by-step guides with phone screenshots: follow our setups, get a forex VPS, install MT4/MT5 tools, hire a developer.',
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
