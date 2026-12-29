/**
 * Link-preview images (1200x630 JPG) in assets/og/, so a shared lesson, guide or tool page shows its own picture
 * instead of the site-wide setup card. Run by hand after adding a lesson, guide or tool (needs ImageMagick and the
 * shared fonts), then commit the results:
 *   node scripts/make-share-images.mjs          only the missing ones
 *   node scripts/make-share-images.mjs --force  all of them
 * The build only references the files; a tool page with no image of its own falls back to assets/og/tools.jpg.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { TOOLS } from './catalog.mjs';
import { GUIDES } from './guides.mjs';
import { familyOf } from './families.mjs';

const force = process.argv.includes('--force');
const FONTS = join(homedir(), '.local/share/media-assets/fonts');
const TITLE = join(FONTS, 'bricolage-grotesque/BricolageGrotesque[opsz,wdth,wght].ttf').replace(/[[\]]/g, '\\$&');
const BODY = join(FONTS, 'inter/Inter[opsz,wght].ttf').replace(/[[\]]/g, '\\$&');
mkdirSync('assets/og', { recursive: true });

const want = (out) => force || !existsSync(out);
const run = (args) => execFileSync('magick', args);
const save = ['-strip', '-interlace', 'JPEG', '-quality', '84'];

/** A light card in the site's colours. `%` is escaped: ImageMagick expands it inside labels. */
function card(out, kicker, title, line) {
  if (!want(out)) return;
  const t = (s) => s.replace(/\\/g, '\\\\').replace(/%/g, '%%').replace(/^@/, '\\@');
  run(['-size', '1200x630', 'xc:#F7F5F0', '-fill', '#E3A72F', '-draw', 'rectangle 0,0 1200,18',
    '-font', BODY, '-pointsize', '34', '-fill', '#8A5A00', '-annotate', '+80+110', t(kicker),
    '(', '-size', '1040x300', '-pointsize', '76', '-background', 'none', '-fill', '#26231F', '-stroke', '#26231F', '-strokewidth', '1.6',
    '-font', TITLE, '-gravity', 'west', `caption:${t(title)}`, ')', '-gravity', 'northwest', '-geometry', '+80+150', '-composite',
    '-stroke', 'none', '-font', BODY, '-pointsize', '32', '-fill', '#26231F', '-annotate', '+80+510', t(line),
    '-pointsize', '38', '-fill', '#8A5A00', '-stroke', '#8A5A00', '-strokewidth', '1', '-annotate', '+80+580', 'dailyscalper.net',
    ...save, out]);
}

const { lessons } = JSON.parse(readFileSync('data/course.json', 'utf8'));
for (const l of lessons) {
  const nn = String(l.n).padStart(2, '0');
  const out = `assets/og/lesson-${nn}.jpg`;
  if (!want(out)) continue;
  // the full-size thumbnail when this Mac has it, else the copy in the site
  const full = join(homedir(), `Projects/trading-ideas/longform/episodes/ep${nn}/build/thumb.png`);
  run([existsSync(full) ? full : `assets/course/ep${nn}.webp`, '-resize', '1200x630', '-background', '#0F1420', '-gravity', 'center', '-extent', '1200x630', ...save, out]);
}

card('assets/og/course.jpg', 'Free course, no signup', 'Learn to trade gold and forex in 28 short lessons', 'Risk, price action, indicators, psychology and automation');
card('assets/og/guides.jpg', 'Guides', 'Step by step, with screenshots', 'Free how-tos for MetaTrader and our setups');
for (const g of GUIDES) card(`assets/og/guide-${g.slug}.jpg`, 'Step-by-step guide', g.title, `${g.steps.length} steps, ${g.minutes} min read`);

card('assets/og/tools.jpg', 'Tools from the author', 'MetaTrader and TradingView indicators and tools', 'MT4, MT5 and Pine Script');
const { products } = JSON.parse(readFileSync('data/products.json', 'utf8'));
const PLATFORM = { MT5: 'MetaTrader 5', MT4: 'MetaTrader 4', TV: 'TradingView (Pine Script)' };
const families = new Map();
for (const t of TOOLS) {
  const p = products[String(t.id)];
  const fam = familyOf(t.id);
  if (fam) families.set(fam.slug, fam.name);
  // names with "Signal" describe what the tool draws; the card adds no claim about results
  if (p && !p.og) card(`assets/og/tool-${p.slug}.jpg`, `${PLATFORM[t.platform]} ${t.kindKey === 'ea' ? 'Expert Advisor' : t.kindKey}`, t.name, 'By the maker of DailyScalper');
}
for (const [slug, name] of families) card(`assets/og/tool-${slug}.jpg`, 'Indicator family', name, 'MT4, MT5 and Pine Script editions');
console.log('Share images done.');
