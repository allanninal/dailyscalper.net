/**
 * Shared HTML partials. Everything user-visible is generated from these so the
 * head (consent mode, CSP, analytics) can never drift between pages.
 */
import { existsSync } from 'node:fs';
import { SOCIAL, LINKS } from './config.mjs';

/** The share image made for a tool page by scripts/make-share-images.mjs, else the tools card (a new product). */
export const shareImage = (slug) => (existsSync(`assets/og/tool-${slug}.jpg`) ? `/assets/og/tool-${slug}.jpg` : '/assets/og/tools.jpg');

// Link-preview image (og-image.png, source scripts/og-image.html). Bump after re-rendering it so Facebook/X refetch.
const OG_VERSION = '20261208';

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const GA_ID = 'G-M52H10GCH6';
const ADSENSE = 'ca-pub-3474747237489350';

/**
 * `jsonLd` takes an array of schema.org objects. They are emitted in one
 * <script type="application/ld+json"> block so search and AI answer engines can
 * read the pages as structured data.
 */
export const CONSENT_HEAD = `    <!-- Google Consent Mode v2 (7 Dec 2026): denied by default in the EEA, UK and Switzerland, granted elsewhere;
         a stored choice from the cookie banner (/js/consent.js) overrides both -->
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      var DENY = {'ad_storage': 'denied', 'ad_user_data': 'denied', 'ad_personalization': 'denied', 'analytics_storage': 'denied'};
      var ALLOW = {'ad_storage': 'granted', 'ad_user_data': 'granted', 'ad_personalization': 'granted', 'analytics_storage': 'granted'};
      gtag('consent', 'default', Object.assign({}, DENY, {'wait_for_update': 500, 'region': ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']}));
      gtag('consent', 'default', ALLOW);
      var choice = null;
      try { choice = localStorage.getItem('cookie_consent'); } catch (e) {}
      if (choice === 'granted') gtag('consent', 'update', ALLOW);
      if (choice === 'denied') gtag('consent', 'update', DENY);
    </script>`;

/**
 * A meta description of at most `max` characters that ends on a whole sentence. When the first sentence alone is
 * longer, it ends at the last clause break (with a full stop); failing that, at a whole word with an ellipsis.
 */
export function metaDescription(text, max = 160) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  let end = 0;
  for (const m of t.matchAll(/[.!?](?=\s)/g)) if (m.index < max) end = m.index + 1;
  if (end) return t.slice(0, end);
  const cut = t.slice(0, max - 1);
  const clause = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf('; '), cut.lastIndexOf(': '));
  if (clause >= 60) return `${cut.slice(0, clause)}.`;
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\-–]+$/, '')}…`;
}

/** An <img> with its AVIF copy in a <picture> when the importer made one (shot.avif). */
export const picture = (shot, img) =>
  shot.avif ? `<picture><source type="image/avif" srcset="${esc(shot.avif)}">${img}</picture>` : img;

export function head({ title, description, canonical, jsonLd = [], image = null, noindex = false, type = 'website' }) {
  // image: { src (site path), width, height, alt } for a per-page link preview; default is the shared og-image.png
  const og = image
    ? { src: `https://www.dailyscalper.net${image.src}`, w: image.width, h: image.height, alt: image.alt }
    : { src: `https://www.dailyscalper.net/og-image.png?v=${OG_VERSION}`, w: 1200, h: 630, alt: 'DailyScalper: free trade setups, explained step by step. Example sell setup with zone, stop and two targets.' };
  const ld = jsonLd.length
    ? `\n    <script type="application/ld+json">${JSON.stringify(
        jsonLd.length === 1 ? jsonLd[0] : jsonLd
      ).replace(/</g, '\\u003c')}</script>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <!-- Google Consent Mode v2 (7 Dec 2026): denied by default in the EEA, UK and Switzerland, granted elsewhere;
         a stored choice from the cookie banner (/js/consent.js) overrides both -->
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      var DENY = {'ad_storage': 'denied', 'ad_user_data': 'denied', 'ad_personalization': 'denied', 'analytics_storage': 'denied'};
      var ALLOW = {'ad_storage': 'granted', 'ad_user_data': 'granted', 'ad_personalization': 'granted', 'analytics_storage': 'granted'};
      gtag('consent', 'default', Object.assign({}, DENY, {'wait_for_update': 500, 'region': ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']}));
      gtag('consent', 'default', ALLOW);
      var choice = null;
      try { choice = localStorage.getItem('cookie_consent'); } catch (e) {}
      if (choice === 'granted') gtag('consent', 'update', ALLOW);
      if (choice === 'denied') gtag('consent', 'update', DENY);
    </script>

    <meta http-equiv="Content-Security-Policy" content="
        default-src 'self';
        script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://pagead2.googlesyndication.com https://partner.googleadservices.com https://tpc.googlesyndication.com https://www.googletagservices.com https://adservice.google.com;
        style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
        font-src 'self' https://fonts.gstatic.com;
        img-src 'self' data: https: blob:;
        frame-src https://www.youtube-nocookie.com https://www.youtube.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://www.google.com;
        connect-src 'self' https://www.google-analytics.com https://www.googletagmanager.com https://region1.google-analytics.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net;
    ">

    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <link rel="canonical" href="${esc(canonical)}">

    <meta property="og:type" content="${type}">
    <meta property="og:site_name" content="DailyScalper">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${esc(canonical)}">
    <meta property="og:image" content="${esc(og.src)}">
    <meta property="og:image:width" content="${og.w}">
    <meta property="og:image:height" content="${og.h}">
    <meta property="og:image:alt" content="${esc(og.alt)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image" content="${esc(og.src)}">
    <meta name="robots" content="${noindex ? 'noindex, follow' : 'max-snippet:-1, max-image-preview:large'}">

    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}" crossorigin="anonymous"></script>
    <script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
    <script>
      gtag('js', new Date());
      gtag('config', '${GA_ID}');
    </script>

    <meta name="theme-color" content="#f7f5f0">
    <link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
    <link rel="stylesheet" href="/assets/site.css">${ld}
</head>
<body>`;
}

// 29 Dec 2026: the copy-trading rankings, methodology and partner pages were retired (education and own tools only).
// Light redesign, 7 Dec 2026: phone/tablet get a bottom tab bar (Allan chose it), desktop a top menu.
const HIRE = 'https://www.allanninal.dev/hire/';
const NAV = [
  ['/', 'Setups', 'home'],
  ['/setups/', 'Results', 'setups'],
  ['/course/', 'Free course', 'course'],  // 16 Dec 2026: the 28-lesson YouTube course
  ['/guides/', 'Guides', 'guides'],  // published 8 Dec 2026
  ['/tools/', 'EAs &amp; Indicators', 'tools'],
  [HIRE, 'Hire a developer', 'hire'],
];
const ICON = {
  home: '<path d="M4 18 9 12l4 3 7-9"/><path d="M15 6h5v5"/>',
  setups: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  tools: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3.5"/>',
  guides: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7M8 11h7"/>',
  hire: '<path d="m8 9-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
};
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

export function masthead(active = '') {
  const cur = (key) => (active === key ? ' aria-current="page"' : '');
  const top = NAV.map(([href, label, key]) => `<a href="${href}"${cur(key)}>${label}</a>`).join('\n      ');
  const tab = (href, label, key) => `<a href="${href}"${cur(key)}>${svg(key)}<span>${label}</span></a>`;
  const more = NAV.filter(([, , k]) => !['home', 'setups', 'tools', 'hire'].includes(k))
    .map(([href, label, key]) => `<a href="${href}"${cur(key)}>${label}</a>`).join('\n        ');
  return `
<header class="masthead">
  <div class="wrap masthead__inner">
    <a class="wordmark" href="/">Daily<span>Scalper</span></a>
    <nav class="masthead__nav" aria-label="Main">
      ${top}
    </nav>
  </div>
</header>
<nav class="tabbar" aria-label="Main">
  ${tab('/', 'Setups', 'home')}
  ${tab('/setups/', 'Results', 'setups')}
  ${tab('/tools/', 'EAs', 'tools')}
  ${tab(HIRE, 'Hire', 'hire')}
  <details>
    <summary>${svg('more')}<span>More</span></summary>
    <div class="sheet">
        ${more}
        <a href="/#follow">Follow the setups</a>
    </div>
  </details>
</nav>`;
}

/**
 * Copies each column header of a `<table class="ledger">` onto its cells as
 * data-label and marks the table `ledger--stack`, so CSS can turn every row
 * into a labelled card on narrow screens instead of letting columns run off
 * the edge. Tables with their own small-screen layout use other classes and
 * are left alone.
 */
export function stackTables(html) {
  const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  return html.replace(/<table class="ledger">([\s\S]*?)<\/table>/g, (whole, inner) => {
    const thead = inner.match(/<thead>([\s\S]*?)<\/thead>/);
    if (!thead) return whole;
    const labels = [...thead[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) => strip(m[1]));
    const body = inner.replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g, (row, cells) => {
      if (row.includes('<th')) return row;
      let i = 0;
      return row.replace(/<td\b/g, () => `<td data-label="${esc(labels[i++] ?? '')}"`);
    });
    return `<table class="ledger ledger--stack">${body}</table>`;
  });
}

export function footer(generatedAt) {
  const stamp = generatedAt ? new Date(generatedAt).toUTCString().replace('GMT', 'UTC') : '';
  return `
<footer class="footer">
  <div class="wrap">
    <div class="footer__cols">
      <div>
        <h4>Setups</h4>
        <ul>
          <li><a href="/">Open setups</a></li>
          <li><a href="/setups/">All setups &amp; results</a></li>
          <li><a href="https://www.youtube.com/@dailyscalperfx" target="_blank" rel="noopener">Step-by-step videos</a></li>
        </ul>
      </div>
      <div>
        <h4>Learn</h4>
        <ul>
          <li><a href="/course/">Free 28-lesson course</a></li>
          <li><a href="/guides/">Step-by-step guides</a></li>
        </ul>
      </div>
      <div>
        <h4>Tools</h4>
        <ul>
          <li><a href="/tools/">MetaTrader tools</a></li>
          <li><a href="/tools/#vps">Forex VPS</a></li>
          <li><a href="${LINKS.fxvm()}" rel="sponsored nofollow" target="_blank">FXVM</a></li>
          <li><a href="https://www.allanninal.dev/hire/" target="_blank" rel="noopener">Hire an MQL developer</a></li>
        </ul>
      </div>
      <div>
        <h4>Follow</h4>
        <ul>
          ${SOCIAL.map(([name, href]) => `<li><a href="${href}" target="_blank" rel="noopener">${name}</a></li>`).join('\n          ')}
        </ul>
      </div>
${
        generatedAt
          ? `      <div>\n        <h4>Updated</h4>\n        <ul><li class="num">${esc(stamp)}</li></ul>\n      </div>\n`
          : ''
      }    </div>

    <p class="risk-note">
      <strong>Risk warning.</strong> Trading leveraged products carries a high level of risk and can
      result in the loss of all of your capital. Past performance is not indicative of future results:
      every figure on this site describes what has already happened, not what will. The trade setups are
      education, not signals or financial advice; their results come from a demo account. DailyScalper does not
      manage money or hold client funds.
    </p>
    <p class="risk-note" style="border:0;padding-top:0.75rem">
      <strong>Affiliate disclosure.</strong> Links to FXVM (forex VPS) are affiliate links: if you buy through them we
      may earn a commission, at no extra cost to you. The tools on /tools/ are the author's own products.
      &nbsp;·&nbsp; &copy; ${new Date().getUTCFullYear()} DailyScalper
      &nbsp;·&nbsp; <a href="/privacy/">Privacy</a> &nbsp;·&nbsp; <a href="/terms/">Terms</a>
      &nbsp;·&nbsp; <button type="button" class="linkish" data-cookie-choices>Cookie choices</button>
    </p>
  </div>
</footer>
<script src="/js/consent.js" defer></script>
<script src="/js/shorts.js" defer></script>
<script src="/js/analytics.js" defer></script>
</body>
</html>`;
}

/** Inline sparkline from a cumulative-return curve. */
export function sparkline(curve = []) {
  if (!curve || curve.length < 2) return '<span class="dim">—</span>';
  const pts = curve.slice(-40);
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const w = 92;
  const h = 26;
  const d = pts
    .map((v, i) => {
      const x = (i / (pts.length - 1)) * w;
      const y = h - ((v - min) / span) * (h - 3) - 1.5;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const negative = pts[pts.length - 1] < pts[0];
  return `<svg class="spark${negative ? ' is-neg' : ''}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}
