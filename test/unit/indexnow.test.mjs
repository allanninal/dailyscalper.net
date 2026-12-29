import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { urlFor, changedUrls, KEY } from '../../scripts/indexnow.mjs';

test('the key file at the site root holds the key', () => {
  assert.equal(readFileSync(`${KEY}.txt`, 'utf8'), KEY);
});

test('built paths map to their URLs', () => {
  assert.equal(urlFor('index.html'), 'https://www.dailyscalper.net/');
  assert.equal(urlFor('tools/x/index.html'), 'https://www.dailyscalper.net/tools/x/');
  assert.equal(urlFor('404.html'), null);
});

test('only added, changed or removed indexable pages are announced', () => {
  const stamp = (t) => `<h4>Updated</h4>\n<ul><li class="num">${t}</li></ul>`;
  const gone = '<meta name="robots" content="noindex, follow">';
  const urls = changedUrls([
    { status: 'A', path: 'a/index.html', after: 'x' },
    { status: 'M', path: 'b/index.html', before: `x${stamp('Mon')}`, after: `x${stamp('Tue')}` },
    { status: 'M', path: 'c/index.html', before: 'x', after: 'y' },
    { status: 'D', path: 'd/index.html', before: 'x' },
    { status: 'M', path: 'e/index.html', before: 'x', after: gone },
    { status: 'A', path: 'f/index.html', after: gone },
  ]);
  assert.deepEqual(urls.map((u) => u.split('.net/')[1]), ['a/', 'c/', 'd/', 'e/']);
});
