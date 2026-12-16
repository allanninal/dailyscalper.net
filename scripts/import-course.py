#!/usr/bin/env python3
"""Course import (16 Dec 2026, Allan: a page on dailyscalper.net for the free 28-lesson YouTube course).

Reads the long-form episodes in ~/Projects/trading-ideas/longform/episodes/epNN (script.json, build/description.txt,
build/chapters.txt, build/epNN.srt, build/thumb.png) and writes:
  data/course.json          lessons: title, summary, chapters, tools, transcript, YouTube id, release time (UTC)
  assets/course/epNN.webp   1280x720 thumbnails (v2), via cwebp
Re-run after an episode changes, then `node scripts/build-site.mjs`.
"""
import json, re, subprocess, pathlib, datetime

SRC = pathlib.Path.home() / 'Projects/trading-ideas/longform/episodes'
OUT = pathlib.Path(__file__).resolve().parent.parent

# YouTube ids, from the uploads (memory youtube-account.md, 15-16 Dec 2026). Ep N goes public Dec 14+N 2026, 14:00 UTC.
YT = {1: '0rqSRr6qz-w', 2: 'EXwUYIRcLec', 3: 'c-yE3ihjiMc', 4: 'PK7QeyUh0VE', 5: 'GjifGAOrEXs', 6: 'eon_roqHHbA',
      7: '4EyIY5_dzLE', 8: '_DRAuvCfRuc', 9: 'S0TzN0I0TTA', 10: 'i3e-lkNT5dk', 11: 'qurMfe_NoiY', 12: 'xLGECM4vx7Y',
      13: 'HAE1PV7Nqhc', 14: 'sOQSz8oXZBM', 15: 'kaeROb5EuSE', 16: 'BUxUNyuS1EE', 17: '6mMiR-3YoPE', 18: '2ILVF9egAwc',
      19: 'r-40NvaJA7k', 20: 'bvnhXxIzCPs', 21: 'YhCL9DWCJXA', 22: 'cyO2rGLMpZ8', 23: 'FkL_r-LmIXA', 24: 'qS32iFZYv5g',
      25: 'rNItdCNN398', 26: 'cHst2kbHbEc', 27: 'zo28E4XOTro', 28: 'opu-Xa2xl2w'}

def secs(ts):
    p = [int(x) for x in ts.split(':')]
    return p[0] * 60 + p[1] if len(p) == 2 else p[0] * 3600 + p[1] * 60 + p[2]

def transcript(srt):
    lines = []
    for block in re.split(r'\n\s*\n', srt.strip()):
        rows = block.strip().splitlines()
        if len(rows) >= 3:
            lines.append(' '.join(r.strip() for r in rows[2:]))
    text = ' '.join(lines)
    sents = re.split(r'(?<=[.!?])\s+', text)
    paras, cur = [], []
    for s in sents:
        cur.append(s)
        if len(' '.join(cur)) > 450:
            paras.append(' '.join(cur)); cur = []
    if cur: paras.append(' '.join(cur))
    return paras

def duration(mp4):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(mp4)],
                       capture_output=True, text=True)
    return round(float(r.stdout.strip()))

YEARS = {'Twenty ten': '2010', 'Twenty fifteen': '2015', 'Twenty twenty': '2020', 'twenty ten': '2010',
         'twenty fifteen': '2015', 'twenty twenty': '2020'}

def written(t):
    for k, v in YEARS.items():
        t = t.replace(k, v)
    return t

def recap(sj):
    # The lesson's own closing recap (scene 'recap'): its spoken lines minus the lead-in; 'One action…' is the homework.
    sc = next((s for s in sj['scenes'] if s.get('id') == 'recap'), None)
    if not sc:
        return [], ''
    says = [written(i['say'].strip()) for i in sc['items'] if i.get('say')][1:]
    act = next((x for x in says if x.lower().startswith('one action')), '')
    pts = [x for x in says if x != act]
    if act:
        act = re.sub(r'^One action( for (today|this week)| before your next trade)?\.\s*', '', act)
    return pts, act

lessons = []
for n in range(1, 29):
    d = SRC / f'ep{n:02d}'
    sj = json.loads((d / 'script.json').read_text())
    b = d / 'build'
    desc = (b / 'description.txt').read_text()
    summary = desc.split('\n\n')[0].strip()
    chapters = []
    for line in (b / 'chapters.txt').read_text().strip().splitlines():
        ts, _, name = line.partition(' ')
        chapters.append({'t': secs(ts), 'ts': ts, 'name': name.strip()})
    tools = []
    m = re.search(r'🧰[^\n]*\n(.*?)\n\n', desc, re.S)
    if m:
        for item in re.findall(r'• (.+?)\n\s+MT5 (\S+)(?: · MT4 (\S+))?', m.group(1) + '\n'):
            name, mt5, mt4 = item
            nm, _, what = name.partition(': ')
            price = 'free' if '(free)' in nm else ('paid' if '(paid)' in nm else '')
            tools.append({'name': re.sub(r'\s*\((free|paid)\)', '', nm).strip(), 'what': what.strip(), 'price': price,
                          'mt5': mt5, 'mt4': mt4 or None})
    release = datetime.datetime(2026, 12, 14, 14, tzinfo=datetime.timezone.utc) + datetime.timedelta(days=n)
    webp = OUT / 'assets/course' / f'ep{n:02d}.webp'
    subprocess.run(['cwebp', '-quiet', '-q', '82', '-resize', '960', '540', str(b / 'thumb.png'), '-o', str(webp)], check=True)
    lessons.append({
        'n': n, 'title': (b / 'title.txt').read_text().strip(), 'summary': summary, 'tomorrow': sj.get('tomorrow', ''),
        'yt': YT[n], 'release': release.strftime('%Y-%m-%dT%H:%M:%SZ'), 'seconds': duration(b / f'ep{n:02d}.mp4'),
        'chapters': chapters, 'takeaways': recap(sj)[0], 'action': recap(sj)[1], 'tools': tools, 'transcript': transcript((b / f'ep{n:02d}.srt').read_text()),
    })

(OUT / 'data/course.json').write_text(json.dumps({'lessons': lessons}, ensure_ascii=False, indent=1))
print(f'wrote data/course.json: {len(lessons)} lessons, {sum(l["seconds"] for l in lessons)//60} min total')
