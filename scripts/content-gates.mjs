/**
 * Build gates for hand-written product pages (SEO pilot, 24 Dec 2026): a page must not be a copy of the store text.
 * overlap = share of the page's 5-word runs that also occur in any source text (MQL5 listing / Gumroad description).
 * unique words = words that sit in no shared 5-word run, against the sources and the sibling pages.
 */
export const MAX_OVERLAP = 0.3;
export const MIN_UNIQUE = { family: 1500, edition: 150 };

export const words = (html) =>
  String(html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .toLowerCase()
    .match(/[\p{L}\p{N}]+(?:['.,][\p{L}\p{N}]+)*/gu) ?? [];

const gramsOf = (w, n = 5) => w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(' '));

export function shingleSet(texts, n = 5) {
  return new Set(texts.flatMap((t) => gramsOf(words(t), n)));
}

export function overlap(page, sources) {
  const grams = gramsOf(words(page));
  if (!grams.length) return 0;
  const src = shingleSet(sources);
  return grams.filter((g) => src.has(g)).length / grams.length;
}

export function uniqueWords(page, others) {
  const w = words(page);
  const src = shingleSet(others);
  const covered = new Uint8Array(w.length);
  gramsOf(w).forEach((g, i) => {
    if (src.has(g)) covered.fill(1, i, i + 5);
  });
  return covered.reduce((n, c) => n + (c ? 0 : 1), 0);
}

/** pages: [{ path, kind: 'family' | 'edition', text, sources: [], siblings: [] }] -> measurements and failures. */
export function checkPages(pages) {
  const results = pages.map((p) => ({
    path: p.path,
    kind: p.kind,
    words: words(p.text).length,
    overlap: overlap(p.text, p.sources),
    unique: uniqueWords(p.text, [...p.sources, ...(p.siblings ?? [])]),
  }));
  const failures = results.flatMap((r) => [
    ...(r.overlap > MAX_OVERLAP ? [`${r.path}: ${(r.overlap * 100).toFixed(0)}% of its 5-word runs match the store text (limit ${MAX_OVERLAP * 100}%)`] : []),
    ...(r.unique < MIN_UNIQUE[r.kind] ? [`${r.path}: ${r.unique} unique words (${r.kind} minimum ${MIN_UNIQUE[r.kind]})`] : []),
  ]);
  return { results, failures };
}
