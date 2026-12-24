import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { words, overlap, uniqueWords, checkPages, MAX_OVERLAP } from '../../scripts/content-gates.mjs';
import { FAMILIES, lastChanged } from '../../scripts/families.mjs';

const listing = '<p>The opening range is the highest and lowest price of the first minutes after a market opens in London.</p>';
const own = 'I wrote these rules twice, once in MQL and once in Python, then compared every bar they produced for me.';

test('words ignores tags and entities', () => {
  assert.deepEqual(words('<p>One&nbsp;two, <b>58.6%</b></p>'), ['one', 'two', '58.6']);
});

test('a copied page has full overlap and no unique words; an original one the reverse', () => {
  assert.equal(overlap(listing, [listing]), 1);
  assert.equal(uniqueWords(listing, [listing]), 0);
  assert.equal(overlap(own, [listing]), 0);
  assert.equal(uniqueWords(own, [listing]), words(own).length);
});

test('the gate fails a copy and a thin page, and passes original text', () => {
  const long = Array.from({ length: 200 }, (_, i) => `w${i}`).join(' ');
  const { failures } = checkPages([
    { path: '/copy/', kind: 'edition', text: listing, sources: [listing] },
    { path: '/ok/', kind: 'edition', text: long, sources: [listing] },
    { path: '/twin/', kind: 'edition', text: long, sources: [listing], siblings: [long] },
  ]);
  assert.ok(failures.some((f) => f.startsWith('/copy/') && f.includes(`limit ${MAX_OVERLAP * 100}%`)));
  assert.ok(failures.some((f) => f.startsWith('/twin/') && f.includes('unique words')));
  assert.ok(!failures.some((f) => f.startsWith('/ok/')));
});

test('family dates come from the changelog, and an edition without an entry is an error', () => {
  const family = { slug: 'x', editions: [1, 2], changelog: [{ date: '2026-01-02', editions: [1], text: 'a' }, { date: '2026-03-04', editions: [2], text: 'b' }] };
  assert.equal(lastChanged(family), '2026-03-04');
  assert.equal(lastChanged(family, [1]), '2026-01-02');
  assert.throws(() => lastChanged(family, [3]), /no changelog entry/);
});

test('built family pages: no store text, parsable JSON-LD, lengths, sitemap dates from the changelog', () => {
  const products = JSON.parse(readFileSync('data/products.json', 'utf8')).products;
  const sitemap = readFileSync('sitemap.xml', 'utf8');
  for (const family of FAMILIES) {
    const slugs = [family.slug, ...family.editions.map((id) => products[String(id)].slug)];
    const dates = [lastChanged(family), ...family.editions.map((id) => lastChanged(family, [id]))];
    slugs.forEach((slug, i) => {
      const html = readFileSync(`tools/${slug}/index.html`, 'utf8');
      const title = html.match(/<title>(.*?)<\/title>/)[1];
      assert.ok(title.length <= 60, `${slug}: title ${title.length}`);
      assert.ok(html.match(/<meta name="description" content="(.*?)"/)[1].length <= 160, `${slug}: description`);
      const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
      assert.ok(!JSON.stringify(ld).includes('aggregateRating'), `${slug}: no ratings in markup`);
      assert.ok(ld['@graph'].some((n) => n['@type'] === 'SoftwareApplication' && n.dateModified === dates[i]));
      const main = html.match(/<main>(.*?)<\/main>/s)[1];
      assert.doesNotMatch(main, /mailto:|\/Users\/|~\/Projects/);
      assert.ok(overlap(main, family.editions.map((id) => products[String(id)].html)) <= MAX_OVERLAP, `${slug}: overlap`);
      assert.match(sitemap, new RegExp(`/tools/${slug}/</loc><lastmod>${dates[i]}<`));
    });
  }
});
