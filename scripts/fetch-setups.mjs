/**
 * Snapshot of the published trade setups for the site (Allan, 7 Dec 2026: "a signal/setup page … use the youtube
 * videos … autopost to the website once the video was uploaded to YT").
 *
 * Sources, all on this Mac (the trading-ideas queue pulls them from the VPS every 5 minutes):
 *   ideas/tiktok/site-feed.json   every published buy/sell setup + its tracked state/result (VPS site_feed.py)
 *   ideas/tiktok-posted.json      the Mac posting ledger: `yt:<dir>` → "https://youtube.com/shorts/<id>" once Public
 *   ideas/tiktok/<dir>/meta.json  the setup's Facebook post id (fb_id) for that video
 * The Facebook post id is the join key. Writes data/setups.json only when a setup or a video changed (not for the
 * timestamp alone) and prints {"changed", "videos", "new_videos"} for setups-update.sh.
 */
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';

const IDEAS = process.env.DS_IDEAS ?? `${homedir()}/Projects/trading-ideas/ideas`;
const OUT = 'data/setups.json';

const feed = JSON.parse(await readFile(`${IDEAS}/tiktok/site-feed.json`, 'utf8'));
const ledger = JSON.parse(await readFile(`${IDEAS}/tiktok-posted.json`, 'utf8'));

// fb post id → { id, title, at } of the newest Public Short made for it
const videos = {};
for (const [key, rec] of Object.entries(ledger)) {
  if (!key.startsWith('yt:') || rec.status !== 'posted') continue;
  const m = String(rec.note ?? '').match(/shorts\/([A-Za-z0-9_-]{11})/);
  const dir = `${IDEAS}/tiktok/${key.slice(3)}`;
  if (!m || !existsSync(`${dir}/meta.json`)) continue;
  const meta = JSON.parse(await readFile(`${dir}/meta.json`, 'utf8'));
  if (!meta.fb_id) continue;
  const v = { id: m[1], title: String(meta.yt_title ?? '').replace(/\s*#Shorts\s*$/, ''), at: rec.at ?? '' };
  if (!videos[meta.fb_id] || videos[meta.fb_id].at < v.at) videos[meta.fb_id] = v;
}

const setups = feed.setups.map((s) => ({ ...s, video: videos[s.id] ? { id: videos[s.id].id, title: videos[s.id].title } : null }));
const doc = { generatedAt: new Date().toISOString(), feedAt: feed.generated_utc, setups };

let old = null;
// an empty/half-written file (it happened 10 Dec 2026: 0 bytes, every run failed) is treated as missing, then rewritten
if (existsSync(OUT)) { try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch { old = null; } }
const same = old && JSON.stringify(old.setups) === JSON.stringify(setups);
const had = new Set((old?.setups ?? []).filter((s) => s.video).map((s) => s.video.id));
const newVideos = setups.filter((s) => s.video && !had.has(s.video.id)).length;
if (!same) await writeFile(OUT, JSON.stringify(doc, null, 1) + '\n');
console.log(JSON.stringify({ changed: !same, setups: setups.length, videos: setups.filter((s) => s.video).length, new_videos: newVideos }));
