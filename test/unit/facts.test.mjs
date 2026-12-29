// Product page facts (29 Dec 2026): titles, descriptions, result figures and structured data as published.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { titleFor, descriptionFor, labelResults } from '../../scripts/facts.mjs';
import { TOOLS } from '../../scripts/catalog.mjs';

const pages = readdirSync('tools', { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => [e.name, readFileSync(`tools/${e.name}/index.html`, 'utf8')])
  .filter(([, s]) => !/content="noindex/.test(s));

test('titles keep the platform, fit 60 characters and are unique', () => {
  const titles = TOOLS.map(titleFor);
  titles.forEach((x, i) => {
    assert.ok(x.length <= 60 && !x.includes('…'), x);
    assert.match(x, TOOLS[i].platform === 'TV' ? /TradingView/ : new RegExp(TOOLS[i].platform), x);
  });
  assert.equal(new Set(titles).size, titles.length);
});

test('descriptions are complete, unique and at most 160 characters', () => {
  const all = TOOLS.map((t) => descriptionFor(t));
  for (const d of all) assert.ok(d.length <= 160 && d.endsWith('.') && !d.includes('…'), d);
  assert.equal(new Set(all).size, all.length);
});

test('MetaTrader pages say Market install, never a file download', () => {
  for (const t of TOOLS.filter((x) => x.platform !== 'TV')) assert.doesNotMatch(descriptionFor(t), /\.ex[45]|compiled|\bfile from\b/i, t.name);
  for (const [name, s] of pages) assert.doesNotMatch(s, /Download free on MQL5|\.ex[45], compiled|Compiled \.ex[45] file/, name);
});

test('a result figure in copied text keeps its method beside it', () => {
  const out = labelResults('breakout-atlas', '<ul><li>Profit factor 1.13.</li><li>No figure here.</li></ul>');
  assert.match(out, /Profit factor 1\.13\. <small class="method-note">Past results \(.*\), not a forecast\./);
  assert.equal(out.match(/method-note/g).length, 1);
});

test('product pages: snippet limits, no ratings or FAQ markup, and no broken tool links', () => {
  for (const [name, s] of pages) {
    assert.match(s, /content="max-snippet:-1, max-image-preview:large"/, name);
    assert.doesNotMatch(s, /aggregateRating|ratingValue|"FAQPage"|"HowTo"/, name);
    for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
    for (const [, l] of s.matchAll(/href="(\/tools\/[^"#?]*\/)"/g)) assert.ok(existsSync(`.${l}index.html`), `${name}: ${l}`);
  }
});
