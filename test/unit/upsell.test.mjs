import test from 'node:test';
import assert from 'node:assert/strict';
import { proFor, upsellBlock, withoutStoreUpsell } from '../../scripts/upsell.mjs';
import { TOOLS } from '../../scripts/catalog.mjs';

test('every block is on a Free non-EA edition and offers a paid one on the same platform', () => {
  const offered = TOOLS.map((t) => [t, proFor(t)]).filter(([, up]) => up);
  assert.ok(offered.length >= 90, `only ${offered.length} Free editions have a block`);
  for (const [t, { pro, extras }] of offered) {
    assert.equal(t.price, 'Free', t.name);
    assert.notEqual(t.kindKey, 'ea', t.name);
    assert.equal(pro.platform, t.platform, t.name);
    assert.ok(pro.amount > 0 && pro.url.startsWith('https://'), t.name);
    assert.ok(extras.length >= 3 && extras.length <= 5, `${t.name}: ${extras.length} extras`);
    const html = upsellBlock({}, t);
    assert.ok(html.includes(`${pro.amount} USD`) && html.includes(pro.url), t.name);
  }
});

test('paid editions get no block', () => {
  for (const t of TOOLS.filter((o) => o.price !== 'Free')) assert.equal(upsellBlock({}, t), '', t.name);
});

test('the store text upsell is removed once', () => {
  const html = '<p>a</p><h3>Want more? X</h3><p>b</p><ul><li>c</li></ul><h3>Maker</h3><p>d</p><p><b>Need more?</b> e</p>';
  assert.equal(withoutStoreUpsell(html), '<p>a</p><h3>Maker</h3><p>d</p>');
});
