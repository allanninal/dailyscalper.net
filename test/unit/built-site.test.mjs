// The built pages as published: no retired content, one set of tool counts, a picture for every share image.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const html = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? html(`${dir}/${e.name}`) : e.name.endsWith('.html') ? [`${dir}/${e.name}`] : []);
const PAGES = ['index.html', '404.html', ...['blog', 'course', 'guides', 'journal', 'methodology', 'partners', 'privacy', 'rankings', 'setups', 'terms', 'tools'].flatMap(html)];
const RETIRED = ['rankings/index.html', 'rankings/daily/index.html', 'rankings/weekly/index.html', 'rankings/monthly/index.html',
  'rankings/all-time/index.html', 'methodology/index.html', 'partners/index.html',
  'guides/copy-a-trader-on-roboforex/index.html', 'guides/copy-a-trader-on-litefinance/index.html'];

test('no built page links a broker, or offers copy trading or partner earnings', () => {
  for (const f of [...PAGES, 'llms.txt']) {
    const s = readFileSync(f, 'utf8');
    assert.doesNotMatch(s, /href="[^"]*(roboforex|litefinance|rinfinity)\.[a-z]+/i, f);
    assert.doesNotMatch(s, /copy[- ]trad|copiers\b|href="\/(rankings|partners|methodology)\/|partner (link|programme)/i, f);
  }
});

test('retired pages are noindex, point at the course and stay out of the sitemap', () => {
  const sitemap = readFileSync('sitemap.xml', 'utf8');
  for (const f of RETIRED) {
    const s = readFileSync(f, 'utf8');
    assert.match(s, /name="robots" content="noindex, follow"/, f);
    assert.match(s, /This section was retired/, f);
    assert.match(s, /href="\/course\/"/, f);
    assert.ok(!sitemap.includes(`/${f.replace('index.html', '')}<`), f);
  }
});

test('every share image on the site exists', () => {
  for (const f of PAGES) {
    const m = readFileSync(f, 'utf8').match(/property="og:image" content="https:\/\/www\.dailyscalper\.net(\/[^"?]+)/);
    if (m) assert.ok(existsSync(`.${m[1]}`), `${f}: ${m[1]}`);
  }
});

test('lessons and guides have their own share image, article type and a whole-sentence description', () => {
  for (const f of PAGES.filter((p) => /^(course\/lesson-|guides\/)/.test(p) && !RETIRED.includes(p) && p !== 'guides/index.html')) {
    const s = readFileSync(f, 'utf8');
    assert.match(s, /og:type" content="article"/, f);
    assert.match(s, /og:image" content="[^"]*\/assets\/og\//, f);
    const d = s.match(/name="description" content="([^"]*)"/)[1].replace(/&[a-z]+;/g, 'x');
    assert.ok(d.length <= 160 && /[.!?…]$/.test(d), `${f}: ${d}`);
  }
});

test('pages quote the tool counts the catalogue has', () => {
  const { editions } = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
  const total = editions.length, free = editions.filter((e) => e.free).length;
  assert.match(readFileSync('tools/index.html', 'utf8'), new RegExp(`${total} editions, ${free} of them free`));
  assert.match(readFileSync('guides/install-mql5-indicators-and-eas/index.html', 'utf8'), new RegExp(`all ${total} editions, ${free} of them free`));
  assert.match(readFileSync('index.html', 'utf8'), new RegExp(`${free} of the ${total} are free`));
});
