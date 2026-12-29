import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stackTables, masthead, footer, esc, head, metaDescription } from '../../scripts/templates.mjs';
import { LINKS, AFFILIATE } from '../../scripts/config.mjs';

test('stackTables labels every cell with its column header', () => {
  const out = stackTables(
    '<table class="ledger"><thead><tr><th></th><th>Strategy</th><th>Max <b>DD</b></th></tr></thead><tbody><tr><td>1</td><td>A</td><td>5%</td></tr></tbody></table>'
  );
  assert.match(out, /class="ledger ledger--stack"/);
  assert.match(out, /<td data-label="">1<\/td><td data-label="Strategy">A<\/td><td data-label="Max DD">5%<\/td>/);
});

test('stackTables leaves header-less and journal tables alone', () => {
  const kv = '<table class="ledger"><tbody><tr><td>a</td><td>b</td></tr></tbody></table>';
  const journal = '<table class="ledger journal-trades"><thead><tr><th>x</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>';
  assert.equal(stackTables(kv), kv);
  assert.equal(stackTables(journal), journal);
});

// 7 Dec 2026: the setups lead the nav; Journal moved to the footer with the other secondary pages.
test('masthead has the desktop nav and the phone tab bar, both with Setups and Results', () => {
  const html = masthead('setups');
  assert.equal((html.match(/href="\/"/g) ?? []).length, 3); // wordmark + top nav + tab bar
  assert.equal((html.match(/href="\/setups\/"/g) ?? []).length, 2);
  assert.match(html, /href="\/guides\/"/); // Guides published 8 Dec 2026
  assert.match(html, /<nav class="tabbar"/);
  assert.match(html, /<details>\s*<summary>/); // More sheet works without JavaScript
  assert.equal((html.match(/aria-current="page"/g) ?? []).length, 2);
});

// 29 Dec 2026: copy trading retired. Neither the menus nor the footer may offer it, or a broker.
test('menus and footer carry no copy-trading, partner or broker links', () => {
  const html = masthead('home') + footer('2026-12-29T00:00:00Z');
  assert.doesNotMatch(html, /rankings|methodology|partner|copy[- ]trad|roboforex|litefinance/i);
  for (const path of ['/tools/', '/course/', '/setups/', '/guides/']) assert.match(html, new RegExp(`href="${path}"`));
  assert.doesNotMatch(footer(), /Updated|not yet generated/);
});

test('meta descriptions end on a whole sentence, never mid-word', () => {
  const long = 'A first sentence that is complete. ' + 'Another one that runs on and on '.repeat(8);
  assert.equal(metaDescription(long), 'A first sentence that is complete.');
  assert.equal(metaDescription('Short.'), 'Short.');
  const one = 'One very long sentence with a clause break after sixty characters of plain words, ' + 'and then more words '.repeat(8);
  assert.equal(metaDescription(one), 'One very long sentence with a clause break after sixty characters of plain words.');
});

test('head sets the site name, and article type when asked', () => {
  const base = { title: 't', description: 'd', canonical: 'https://www.dailyscalper.net/x/' };
  assert.match(head(base), /og:type" content="website"/);
  assert.match(head({ ...base, type: 'article' }), /og:type" content="article"/);
  assert.match(head(base), /og:site_name" content="DailyScalper"/);
});

test('every RoboForex link builder carries the partner code', () => {
  assert.equal(AFFILIATE.roboforex, 'vbes');
  for (const url of [
    LINKS.roboforexSignup(),
    LINKS.roboforexStrategy('bbba', 1),
    LINKS.roboforexFreeVps(),
    LINKS.roboforexPage('https://roboforex.com/promo/full-swap-free/'),
    LINKS.roboforexPage('https://roboforex.com/x/?lang=en'),
    LINKS.roboforexPartner(),
    LINKS.roboforexCopyPartner(),
  ]) {
    assert.match(url, /[?&]a=vbes(&|$)/, url);
  }
});

test('esc neutralises markup', () => {
  assert.equal(esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
});

test('every LiteFinance link builder carries the partner uid', () => {
  for (const url of [LINKS.litefinanceSignup(), LINKS.litefinancePartner(), LINKS.litefinanceTrader(1)]) {
    assert.match(url, new RegExp(`[?&]uid=${AFFILIATE.litefinanceUid}(&|$)`), url);
  }
});
