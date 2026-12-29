/**
 * The blog was retired on 7 Dec 2026. This writes ONLY the redirect stubs: each old article points at the course
 * lesson that now covers it (29 Dec 2026). It deliberately cannot rebuild the old articles, which carried a
 * copy-trading call to action.
 *
 *   node scripts/build-blog.mjs
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { slugify } from './course.mjs';

const SITE = 'https://www.dailyscalper.net';
// blog day number -> course lesson; days not listed go to the course landing page
const LESSON = {
  1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 20: 1, 21: 1, 22: 1, 23: 1, 24: 1, 25: 1,
  7: 2, 8: 2, 15: 2, 16: 2, 17: 2,
  27: 4, 9: 5, 10: 5, 12: 6, 13: 6, 18: 6, 11: 13, 26: 23, 28: 28,
};
const { lessons } = JSON.parse(readFileSync('data/course.json', 'utf8'));
const lessonUrl = (n) => {
  const l = lessons.find((x) => x.n === n);
  return l ? `/course/lesson-${String(n).padStart(2, '0')}-${slugify(l.title)}/` : '/course/';
};

const stub = (target, text) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Moved | DailyScalper</title>
<meta name="robots" content="noindex"><link rel="canonical" href="${SITE}${target}">
<meta http-equiv="refresh" content="0; url=${target}"></head>
<body><p>This article was retired. ${text} <a href="${target}">Go there now</a>.</p></body></html>
`;

for (const dir of readdirSync('blog', { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const day = Number((dir.name.match(/^day-(\d+)/) || [])[1]);
  const target = LESSON[day] ? lessonUrl(LESSON[day]) : '/course/';
  writeFileSync(`blog/${dir.name}/index.html`, stub(target, LESSON[day] ? 'The free course lesson on this topic replaces it.' : 'The free course replaces it.'));
}
writeFileSync('blog/index.html', stub('/course/', 'The free course replaces the blog.'));
