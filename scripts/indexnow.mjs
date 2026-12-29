/**
 * IndexNow: tell Bing and the other participating engines which URLs were added, changed or removed by a push.
 *   node scripts/indexnow.mjs <base-rev> [head-rev] [--dry-run]
 * The key is a public verification value: the same string is served at /<key>.txt. https://www.indexnow.org/documentation
 */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const KEY = 'f310817c1e6aabd4e4962df983c0ec51'; // gitleaks:allow (public IndexNow key, served at the site root)
const HOST = 'www.dailyscalper.net';

/** A repo path of a built page -> its URL, or null when it is not a page we announce. */
export function urlFor(path) {
  if (!path.endsWith('.html') || path === '404.html' || path.startsWith('test/') || path.startsWith('scripts/')) return null;
  return `https://${HOST}/${path.replace(/(^|\/)index\.html$/, '$1')}`;
}

/** The page without the footer's build stamp, so a rebuild alone is not a change. */
export const meaningful = (html) => html.replace(/<h4>Updated<\/h4>\s*<ul>[\s\S]*?<\/ul>/g, '');
const noindex = (html) => /<meta name="robots" content="noindex/.test(html);

/** changes: [{ status: 'A' | 'M' | 'D', path, before, after }] -> the URLs to announce. */
export function changedUrls(changes) {
  return changes.flatMap(({ status, path, before = '', after = '' }) => {
    const url = urlFor(path);
    if (!url) return [];
    if (status === 'D') return noindex(before) ? [] : [url];
    if (noindex(after) && (status === 'A' || noindex(before))) return [];
    if (status === 'M' && meaningful(before) === meaningful(after)) return [];
    return [url];
  });
}

async function main(base, head, dry) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 26 });
  const rows = git('diff', '--name-status', '--no-renames', base, head, '--', '*.html').trim().split('\n').filter(Boolean);
  const urlList = changedUrls(
    rows.map((r) => {
      const [status, path] = r.split('\t');
      return {
        status,
        path,
        before: status === 'A' ? '' : git('show', `${base}:${path}`),
        after: status === 'D' ? '' : git('show', `${head}:${path}`),
      };
    })
  );
  if (!urlList.length) return console.log('IndexNow: nothing changed');
  if (dry) return console.log(`IndexNow (dry run): ${urlList.length} URLs\n${urlList.join('\n')}`);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urlList.slice(0, 10000) }),
    signal: AbortSignal.timeout(20_000),
  });
  console.log(`IndexNow: ${urlList.length} URLs, HTTP ${res.status}`);
  if (res.status !== 200 && res.status !== 202) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2).filter((a) => a !== '--dry-run');
  if (!args[0]) throw new Error('usage: node scripts/indexnow.mjs <base-rev> [head-rev] [--dry-run]');
  await main(args[0], args[1] ?? 'HEAD', process.argv.includes('--dry-run'));
}
