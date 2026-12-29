/**
 * Free course (16 Dec 2026, Allan: "add a page under dailyscalper.net for these course and embedding the youtube videos").
 * /course/ (landing) and /course/<lesson-slug>/ (one page per lesson), from data/course.json (scripts/import-course.py).
 *
 * Design notes from the 16 Dec research (competitors: Babypips School of Pipsology, TradingwithRayner, CS50; NN/g on
 * accordions; Chrome/web.dev on YouTube facades; Google Search Central on Course + Video structured data):
 * - Nothing gated: no signup, no email wall. Progress lives in localStorage only ("saved on this device").
 * - Curriculum grouped by week (4 x 7), the current week open; every title visible on desktop.
 * - The player is a facade (thumbnail + play button); the youtube-nocookie iframe loads only on a tap.
 * - Under each video: chapters (tap to jump), the lesson's own recap, one action, its tools, a full transcript.
 * - No autoplay into the next lesson; a clear "Next" button instead.
 * - Soft offers (tools, brokers, hire) sit after the curriculum and are labelled; no performance claims.
 * - Structured data: Course + ItemList on /course/, VideoObject (+ Clip chapters) only on lessons already out.
 *   Google retired the Course info rich result (Sep 2025), so this describes the pages rather than chasing a result.
 * Lessons go out daily at 14:00 UTC (10 PM PH). A lesson that is not out yet shows its date and no player; the
 * transcript and VideoObject appear on the first site build after release (builds run several times a day).
 */
import { readFileSync } from 'node:fs';
import { LINKS } from './config.mjs';
import { esc, head, masthead, footer, metaDescription } from './templates.mjs';

const HIRE = 'https://www.allanninal.dev/hire/';
const SELLER = 'https://www.mql5.com/en/users/allanninal/seller';
const PLAYLIST = 'PLajZtH4r5A90';
const PLAYLIST_URL = `https://www.youtube.com/playlist?list=${PLAYLIST}`;

const WEEKS = [
  { n: 1, name: 'Foundations', blurb: 'Pips, lots and leverage, the real cost of a trade, position size, expectancy, sessions, stops, and three days when stops did not stop.' },
  { n: 2, name: 'Reading price', blurb: 'Candles, market structure, support and resistance zones, breakouts and fakeouts, pullbacks, liquidity sweeps, and why size beats being right.' },
  { n: 3, name: 'Indicators, tested', blurb: 'Moving averages, RSI, MACD, Bollinger squeezes, Fibonacci, trailing stops and repainting, each tested on almost 12 years of real gold prices.' },
  { n: 4, name: 'Process & automation', blurb: 'Psychology, losing streaks and drawdown maths, honest backtesting, prop-firm rules, news days, turning rules into an EA, and your two-page plan.' },
];

const OUTCOMES = [
  'Size every trade from your stop, so one loss is a small, planned number.',
  'Know what a trade really costs before you click: spread, commission, swap, slippage.',
  'Read price in zones and structure instead of guessing from single candles.',
  'Judge an indicator by tested results with real costs, not by a screenshot.',
  'Finish with a one-page trading plan and a journal you will actually keep.',
];

const FAQ = [
  ['Is it really free?', 'Yes. Every lesson is a free YouTube video, and this page adds the notes and transcripts. There is no signup and nothing to pay. Some links on the page are an affiliate link for a VPS or the author’s own MetaTrader tools; they are labelled, and you never need them to finish the course.'],
  ['Do I need an account to save my progress?', 'No. Ticking a lesson saves it in this browser only. Nothing is sent anywhere, so it will not follow you to another phone or computer, and clearing your browser data resets it.'],
  ['When do new lessons come out?', 'One a day at 14:00 UTC (10 PM in the Philippines), from 15 December 2026 to 11 January 2027. Lessons that are not out yet show their release time in your own time zone.'],
  ['I am a complete beginner. Is this for me?', 'Yes. Week 1 starts from pips and lot sizes. If you already trade, skim week 1 and start at week 2 or 3; every lesson stands on its own.'],
  ['Where do the backtest numbers come from?', 'Week 3 tests each indicator on Dukascopy XAUUSD prices from January 2015 to September 2026, with real spread, a $7 per lot commission and slippage on every fill. Swap is not included. The rules and results are shown in each lesson, including the ones that lost.'],
  ['Is this financial advice?', 'No. It is education. Trading CFDs and forex carries a high risk of losing money, and past results, including every backtest here, do not promise future ones.'],
];

export function slugify(s) {
  return s.toLowerCase().replace(/&/g, ' and ').replace(/[’'"]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-[^-]*$/, (m) => (m.length < 4 ? '' : m));
}
const withScript = (f) => f.replace('</body>', '<script src="/js/course.js" defer></script>\n</body>');
const mins = (s) => `${Math.round(s / 60)} min`;
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const iso = (s) => `PT${Math.floor(s / 60)}M${s % 60}S`;
const hm = (total) => `${Math.floor(total / 3600)} h ${Math.round((total % 3600) / 60)} min`;
const fmtUTC = (t) =>
  new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';

/** The lesson's own recap lines, tidied for reading: no leading "And", no sign-off sentence after the point. */
function tidy(t) {
  t = t.replace(/^And /, '');
  t = t.charAt(0).toUpperCase() + t.slice(1);
  return t.replace(/\s+Thank you for learning[^.]*\.$/, '');
}

function loadProducts() {
  try {
    const p = JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url))).products;
    return p || {};
  } catch {
    return {};
  }
}

export function coursePages({ SITE, ORG, graph, breadcrumbs, generatedAt }) {
  const { lessons } = JSON.parse(readFileSync(new URL('../data/course.json', import.meta.url)));
  const products = loadProducts();
  const now = Date.now();
  for (const l of lessons) {
    l.slug = `lesson-${String(l.n).padStart(2, '0')}-${slugify(l.title)}`;
    l.url = `/course/${l.slug}/`;
    l.week = Math.ceil(l.n / 7);
    l.out = Date.parse(l.release) <= now;
    l.thumb = `/assets/course/ep${String(l.n).padStart(2, '0')}.webp`;
  }
  const total = lessons.reduce((a, l) => a + l.seconds, 0);
  const released = lessons.filter((l) => l.out).length;
  const currentWeek = Math.max(1, Math.ceil(Math.max(released, 1) / 7));
  const COURSE_NAME = 'Trading Class: the 28-Day Course';
  const COURSE_DESC =
    'A free 28-lesson video course on trading gold and forex: risk and position size, reading price, indicators tested on real gold data, psychology, backtesting, prop firms, news and automation.';
  const pages = [];

  const status = (l) =>
    `<span class="lesson-row__status" data-status>${l.out ? '' : `<span class="pill pill--soon" data-release="${l.release}">Out ${esc(fmtUTC(l.release))}</span>`}</span>`;

  const lessonRow = (l, cur) => `
        <li class="lesson-row${cur === l.n ? ' is-current' : ''}" data-lesson="${l.n}" data-release="${l.release}">
          <a href="${l.url}"${cur === l.n ? ' aria-current="page"' : ''}>
            <span class="lesson-row__check" aria-hidden="true"></span>
            <span class="lesson-row__n">${l.n}</span>
            <span class="lesson-row__title">${esc(l.title)}</span>
            <span class="lesson-row__len">${mins(l.seconds)}</span>
            ${status(l)}
          </a>
        </li>`;

  /* ------------------------------------------------------------------ lesson pages */
  for (const l of lessons) {
    const prev = lessons[l.n - 2];
    const next = lessons[l.n];
    const week = WEEKS[l.week - 1];
    const chapters = l.chapters
      .map((c) => `<li><button type="button" class="chap" data-t="${c.t}"><span class="num">${c.ts}</span> ${esc(c.name)}</button></li>`)
      .join('');
    const takeaways = l.takeaways.map((t) => `<li>${esc(tidy(t))}</li>`).join('');
    const tools = l.tools
      .map((t) => {
        const id = (t.mt5.match(/product\/(\d+)/) || [])[1];
        const local = id && products[id] ? `/tools/${products[id].slug}/` : null;
        return `
          <li class="course-tool">
            <div><strong>${esc(t.name)}</strong>${t.price ? ` <span class="pill${t.price === 'free' ? ' pill--free' : ''}">${t.price}</span>` : ''}
            <p>${esc(t.what.charAt(0).toUpperCase() + t.what.slice(1))}.</p></div>
            <div class="course-tool__links">${local ? `<a href="${local}">Details</a>` : ''}<a href="${esc(t.mt5)}" target="_blank" rel="noopener">MT5</a>${
              t.mt4 ? `<a href="${esc(t.mt4)}" target="_blank" rel="noopener">MT4</a>` : ''
            }</div>
          </li>`;
      })
      .join('');
    const outline = WEEKS.map(
      (w) => `
      <details class="outline-week"${w.n === l.week ? ' open' : ''}>
        <summary>Week ${w.n} · ${esc(w.name)}</summary>
        <ol class="lesson-list">${lessons.filter((x) => x.week === w.n).map((x) => lessonRow(x, l.n)).join('')}
        </ol>
      </details>`
    ).join('');
    const video = l.out
      ? {
          '@type': 'VideoObject',
          '@id': `${SITE}${l.url}#video`,
          name: l.title,
          description: l.summary,
          thumbnailUrl: [`${SITE}${l.thumb}`, `https://i.ytimg.com/vi/${l.yt}/maxresdefault.jpg`],
          uploadDate: l.release,
          duration: iso(l.seconds),
          embedUrl: `https://www.youtube-nocookie.com/embed/${l.yt}`,
          url: `${SITE}${l.url}`,
          inLanguage: 'en',
          isAccessibleForFree: true,
          publisher: { '@id': `${SITE}/#org` },
          hasPart: l.chapters.map((c, i) => ({
            '@type': 'Clip',
            name: c.name,
            startOffset: c.t,
            ...(l.chapters[i + 1] ? { endOffset: l.chapters[i + 1].t } : { endOffset: l.seconds }),
            url: `https://www.youtube.com/watch?v=${l.yt}&t=${c.t}s`,
          })),
          ...(l.transcript.length ? { transcript: l.transcript.join(' ') } : {}),
        }
      : null;
    const html = `${head({
      title: `Lesson ${l.n}: ${l.title} | Free Trading Course | DailyScalper`,
      description: metaDescription(l.summary),
      type: 'article',
      image: { src: `/assets/og/lesson-${String(l.n).padStart(2, '0')}.jpg`, width: 1200, height: 630, alt: `Lesson ${l.n}: ${l.title}` },
      canonical: `${SITE}${l.url}`,
      jsonLd: [
        graph(
          ORG,
          breadcrumbs([
            ['Home', '/'],
            ['Free course', '/course/'],
            [`Lesson ${l.n}`, l.url],
          ]),
          ...(video ? [video] : [])
        ),
      ],
    })}
${masthead('course')}

<div class="wrap course-lesson" data-course-lesson="${l.n}">
  <div class="course-main">
    <p class="eyebrow"><a href="/course/">Free course</a> · Week ${l.week}: ${esc(week.name)} · Lesson ${l.n} of 28</p>
    <h1 class="course-h1">${esc(l.title)}</h1>
    <p class="course-meta"><span>${mins(l.seconds)}</span><span data-release-label="${l.release}">${l.out ? 'Out now' : `Out ${esc(fmtUTC(l.release))}`}</span><span class="course-meta__done" hidden>✓ Completed</span></p>

    <div class="player${l.out ? '' : ' is-soon'}" data-yt="${l.yt}" data-release="${l.release}">
      <button type="button" class="player__btn" aria-label="Play lesson ${l.n}: ${esc(l.title)}"${l.out ? '' : ' disabled'}>
        <img src="${l.thumb}" alt="Lesson ${l.n} thumbnail: ${esc(l.title)}" width="960" height="540" fetchpriority="high">
        <span class="player__play" aria-hidden="true"></span>
      </button>
      <div class="player__soon" aria-live="polite">
        <strong>Out <span data-local-time="${l.release}">${esc(fmtUTC(l.release))}</span></strong>
        <span data-countdown="${l.release}"></span>
        ${prev ? `<a class="btn btn--primary" href="${prev.url}">Meanwhile: lesson ${prev.n}</a>` : ''}
      </div>
    </div>

    <div class="lesson-actions">
      <button type="button" class="btn btn--ghost lesson-done" data-done="${l.n}" aria-pressed="false"><span class="lesson-done__box" aria-hidden="true"></span><span class="lesson-done__label">Mark lesson complete</span></button>
      <div class="lesson-nav">
        ${prev ? `<a class="btn btn--ghost" href="${prev.url}" rel="prev">← Previous</a>` : ''}
        ${next ? `<a class="btn btn--primary" href="${next.url}" rel="next" aria-label="Next: lesson ${next.n}">Next lesson →</a>` : `<a class="btn btn--primary" href="/course/">Back to the course</a>`}
      </div>
    </div>
    <p class="dim small">Your progress is saved on this device only. <a href="https://www.youtube.com/watch?v=${l.yt}&list=${PLAYLIST}" target="_blank" rel="noopener">Watch on YouTube</a> for comments and full-screen on TV.</p>

    <section class="lesson-sec">
      <h2>What this lesson covers</h2>
      <p>${esc(l.summary)}</p>
      <ol class="chapters">${chapters}</ol>
      <p class="dim small">Tap a chapter to jump to it.</p>
    </section>

    ${takeaways ? `<section class="lesson-sec">
      <h2>Key takeaways</h2>
      <ul class="takeaways">${takeaways}</ul>
      ${l.action ? `<div class="action-card"><span class="eyebrow">Your one action</span><p>${esc(l.action)}</p></div>` : ''}
    </section>` : ''}

    ${tools ? `<section class="lesson-sec">
      <h2>Tools used in this lesson</h2>
      <p class="dim small">The author’s own MetaTrader 5 / 4 tools on the MQL5 Market. You do not need them to follow the lesson.</p>
      <ul class="course-tools">${tools}
      </ul>
    </section>` : ''}

    ${l.out && l.transcript.length ? `<section class="lesson-sec">
      <details class="transcript">
        <summary><h2>Transcript</h2><span class="dim small">${l.transcript.join(' ').split(/\s+/).length.toLocaleString('en')} words</span></summary>
        ${l.transcript.map((p) => `<p>${esc(p)}</p>`).join('\n        ')}
      </details>
    </section>` : ''}

    ${next ? `<a class="next-card" href="${next.url}">
      <img src="${next.thumb}" alt="Lesson ${next.n} thumbnail: ${esc(next.title)}" width="320" height="180" loading="lazy">
      <span><span class="eyebrow">Up next · lesson ${next.n}</span><strong>${esc(next.title)}</strong>${l.tomorrow ? `<span class="dim">${esc(l.tomorrow)}</span>` : ''}</span>
    </a>` : `<div class="action-card"><span class="eyebrow">You finished the course</span><p>Thank you for learning with us. Keep your two pages next to your platform, and come back to any lesson when a rule needs a refresh. The <a href="/">daily setups</a> show the same process applied to live charts.</p></div>`}

    <p class="risk-note">Education only, not financial advice. Trading CFDs and forex carries a high risk of losing money. Charts marked “illustration” in the videos are not real sessions. The voice-over is AI-generated; the visuals are made with code.</p>
  </div>

  <aside class="course-side" aria-label="Course outline">
    <div class="course-side__head">
      <a href="/course/"><strong>Trading Class</strong></a>
      <div class="progress" data-progress><span class="progress__bar"><span></span></span><span class="progress__text">0 of 28 done</span></div>
    </div>
    ${outline}
  </aside>
</div>

${withScript(footer(generatedAt))}`;
    pages.push({ path: `course/${l.slug}/index.html`, html, url: l.url, out: l.out, lastmod: l.out ? l.release : undefined });
  }

  /* ------------------------------------------------------------------ landing page */
  const first = lessons[0];
  const curriculum = WEEKS.map((w) => {
    const ls = lessons.filter((x) => x.week === w.n);
    const wsec = ls.reduce((a, x) => a + x.seconds, 0);
    return `
      <details class="week"${w.n === currentWeek ? ' open' : ''} data-week="${w.n}">
        <summary>
          <span class="week__n">Week ${w.n}</span>
          <span class="week__name">${esc(w.name)}</span>
          <span class="week__meta">7 lessons · ${mins(wsec)} <span class="week__done" data-week-done="${w.n}"></span></span>
        </summary>
        <p class="week__blurb">${esc(w.blurb)}</p>
        <ol class="lesson-cards">${ls
          .map(
            (x) => `
          <li class="lesson-card" data-lesson="${x.n}" data-release="${x.release}">
            <a href="${x.url}">
              <span class="lesson-card__img"><img src="${x.thumb}" alt="Lesson ${x.n} thumbnail: ${esc(x.title)}" width="960" height="540" loading="lazy"><span class="lesson-card__len">${clock(x.seconds)}</span></span>
              <span class="lesson-card__body">
                <span class="lesson-card__n">Lesson ${x.n} <span class="lesson-row__check" aria-hidden="true"></span></span>
                <strong>${esc(x.title)}</strong>
                ${status(x)}
              </span>
            </a>
          </li>`
          )
          .join('')}
        </ol>
      </details>`;
  }).join('');

  const landing = `${head({
    title: 'Free Trading Course: 28 Video Lessons on Gold & Forex | DailyScalper',
    description:
      'Free, no signup: 28 short video lessons on trading gold and forex. Risk and position size, price action, indicators tested on 12 years of gold data, psychology and automation.',
    canonical: `${SITE}/course/`,
    image: { src: '/assets/og/course.jpg', width: 1200, height: 630, alt: 'Free 28-lesson trading course' },
    jsonLd: [
      graph(
        ORG,
        breadcrumbs([
          ['Home', '/'],
          ['Free course', '/course/'],
        ]),
        {
          '@type': 'Course',
          '@id': `${SITE}/course/#course`,
          name: COURSE_NAME,
          description: COURSE_DESC,
          url: `${SITE}/course/`,
          provider: { '@id': `${SITE}/#org` },
          inLanguage: 'en',
          isAccessibleForFree: true,
          educationalLevel: 'Beginner',
          timeRequired: iso(total),
          teaches: OUTCOMES,
          hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: 'Online',
            courseSchedule: { '@type': 'Schedule', repeatFrequency: 'P1D', repeatCount: 28, startDate: '2026-12-15', endDate: '2027-01-11' },
          },
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD', category: 'Free' },
        },
        {
          '@type': 'ItemList',
          name: `${COURSE_NAME}: lessons`,
          itemListElement: lessons.map((x) => ({ '@type': 'ListItem', position: x.n, url: `${SITE}${x.url}`, name: x.title })),
        }
      ),
    ],
  })}
${masthead('course')}

<section class="hero course-hero">
  <div class="wrap course-hero__grid">
    <div>
      <p class="eyebrow">Free course · no signup</p>
      <h1>Learn to trade gold and forex <em>in 28 short lessons</em></h1>
      <p class="lede">One video a day, about eight minutes each. Risk first, then price, then indicators tested on real gold data, then the process that keeps you in the game.</p>
      <dl class="course-facts">
        <div><dt>Lessons</dt><dd>28</dd></div>
        <div><dt>Each</dt><dd>~8 min</dd></div>
        <div><dt>Total</dt><dd>${hm(total)}</dd></div>
        <div><dt>Cost</dt><dd>Free</dd></div>
      </dl>
      <div class="course-cta">
        <a class="btn btn--primary" href="${first.url}" data-resume>Start lesson 1</a>
        <a class="btn btn--ghost" href="${PLAYLIST_URL}" target="_blank" rel="noopener">Playlist on YouTube</a>
      </div>
      <div class="progress progress--hero" data-progress hidden><span class="progress__bar"><span></span></span><span class="progress__text">0 of 28 done</span><span class="dim small">· saved on this device only</span></div>
    </div>
    <div class="player" data-yt="${first.yt}" data-release="${first.release}">
      <button type="button" class="player__btn" aria-label="Play lesson 1: ${esc(first.title)}">
        <img src="${first.thumb}" alt="Lesson 1 thumbnail: ${esc(first.title)}" width="960" height="540" fetchpriority="high">
        <span class="player__play" aria-hidden="true"></span>
      </button>
      <p class="player__cap">Lesson 1 · ${esc(first.title)} · ${clock(first.seconds)}</p>
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap">
    <h2>By the end you will be able to</h2>
    <ul class="outcomes">${OUTCOMES.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
  </div>
</section>

<section class="block rule-top" id="lessons">
  <div class="wrap">
    <div class="section-head">
      <h2>All 28 lessons</h2>
      <p class="dim">A new lesson every day at <span data-local-time="2026-12-15T14:00:00Z" data-time-only>14:00 UTC</span>, 15 Dec 2026 to 11 Jan 2027. ${released} of 28 out now.</p>
    </div>
    <div class="weeks">${curriculum}
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap course-method">
    <div>
      <h2>How the lessons are made</h2>
      <ul class="takeaways">
        <li>Every indicator in week 3 is tested on Dukascopy gold prices from January 2015 to September 2026, with real spread, commission and slippage. Losing results are shown too.</li>
        <li>Figures from studies are named in the video (for example the New York Fed order study in lesson 10) so you can check them.</li>
        <li>Charts marked “illustration” are drawn to explain an idea; they are not real sessions.</li>
        <li>The visuals are made with code and the voice-over is AI-generated, so each lesson can be corrected and re-rendered when something is wrong.</li>
      </ul>
      <p class="dim small">Last updated ${esc(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }))}.</p>
    </div>
    <div class="builder-note">
      <span class="eyebrow">Optional, after the course</span>
      <h3>Tools and help</h3>
      <ul class="soft-links">
        <li><a href="${SELLER}" target="_blank" rel="noopener">The MetaTrader indicators and EAs used in the lessons</a><span class="dim small">Many are free on the MQL5 Market</span></li>
        <li><a href="${HIRE}" target="_blank" rel="noopener">Turn your rules into an EA</a><span class="dim small">Custom MT4/MT5 robots, indicators and trading APIs</span></li>
        <li><a href="/guides/">Step-by-step guides</a><span class="dim small">Forex VPS, installing tools</span></li>
        <li class="partners"><a href="${LINKS.fxvm()}" target="_blank" rel="sponsored nofollow noopener">FXVM VPS</a><span class="dim small">Affiliate link: we may earn a commission at no extra cost to you</span></li>
      </ul>
    </div>
  </div>
</section>

<section class="block rule-top">
  <div class="wrap guide">
    <h2>Questions</h2>
    <div class="faqs">${FAQ.map(([q, a]) => `
      <details class="faq rule-top"><summary><h3>${esc(q)}</h3></summary><p>${esc(a)}</p></details>`).join('')}
    </div>
    <p class="risk-note" style="margin-top:2rem">Education only, not financial advice. Trading CFDs and forex carries a high risk of losing money; most retail accounts lose money. Past results, including backtests, do not promise future ones.</p>
  </div>
</section>

${withScript(footer(generatedAt))}`;
  pages.push({ path: 'course/index.html', html: landing, url: '/course/' });
  return { pages, lessons };
}
