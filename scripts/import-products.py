#!/usr/bin/env python3
"""Product pages from Allan's LOCAL listing bundles (7 Dec 2026: "get/review all my published mql5 products and
improve/enhance the contents here on the site, but still using the mql5 link when buying"; never scrape mql5.com).

  python3 scripts/import-products.py            reads ~/Projects/*/dist/<bundle>/<edition>/{title.txt,listing-description.html,screenshots/}
                                                writes data/products.json and assets/products/<id>/*.webp

Per MQL5 product id (from title.txt "MQL5 ID: n"):
  description  the newest bundle's listing-description.html (bundle folder names start upload-YYYY-MM-DD), reduced to
               safe tags; links to the author's other products point at their page on this site when it has one;
               MQL5 freelance-job links become https://www.allanninal.dev/hire/
  screenshots  newest copy of each screenshot name across that product's bundles, up to 8, resized to 1200 px wide WebP;
               a bundle whose screenshots/ holds a ".replace" file (media refresh) drops all older screenshots
  version      "Version:" from title.txt, else data/live-versions.json (MetaTrader) or data/pine-versions.json (Pine: the
               version line inside the delivered zip, refreshed by --fetch-live)
  avif         an AVIF copy of each product's first screenshot, kept only when it is at least 10% smaller than the WebP
  --enrich     versions and AVIF copies only, on the existing data/products.json (no listing text is re-read)
  --no-avif    skip the AVIF encoding (with --enrich it takes seconds)
  --new-pine   add only the Pine products that have no entry in data/products.json yet; every existing entry stays as it is
Pine Script products (TradingView, sold on Gumroad) are a second source, same page template (SEO audit 2026-12-22):
  description  this site's own text, data/pine-own/<slug>.html, when there is one (every Pine page added since 2026-12-29: the page
               must not repeat the store text); older pages: the Gumroad listing text, ~/Projects/gumroad-products/pine/descriptions/src/<slug>.html; when a listing has no local
               copy, data/pine-live/<slug>.html (a read-only copy of the live Gumroad description, refresh with --fetch-live)
  screenshots  covers/out/<slug>/cover-NN.png (up to 8), with each cover's caption from covers/specs/<slug>.json as alt text
  updated      the newer of the Gumroad created_at date and the description file's date
               (own text: the date in its optional first line, <!-- updated YYYY-MM-DD -->, for a new version of the product)
The site's catalogue (data/catalog.json, the allanninal.dev catalogue that scripts/catalog.mjs fetches) stays the source
of which products are listed; ids found locally but missing from it are reported, not published.
"""
import json, re, pathlib, subprocess, html, sys
from html.parser import HTMLParser

HOME = pathlib.Path.home() / "Projects"
SITE = pathlib.Path(__file__).resolve().parent.parent
OUT_IMG = SITE / "assets" / "products"
HIRE = "https://www.allanninal.dev/hire/"
MAX_SHOTS = 8

CAT = json.loads((SITE / "data" / "catalog.json").read_text())
catalogue = [int(e["id"]) for e in CAT["editions"] if e["platform"] != "TV"]
tv_editions = [e for e in CAT["editions"] if e["platform"] == "TV"]  # id "tv-<gumroad slug>"


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


# names come from the same catalogue (config.mjs no longer lists products since the allanninal.dev catalogue)
names = {int(e["id"]): e["name"] for e in json.loads((SITE / "data" / "catalog.json").read_text())["editions"] if e["platform"] != "TV"}
slugs = {i: slugify(n.replace("'", "")) for i, n in names.items()}
tv_slugs = {e["url"].rsplit("/", 1)[1]: e["id"] for e in tv_editions}  # Gumroad slug -> catalogue id

# ------------------------------------------------------------------ bundles
# Bundles whose title.txt still says "MQL5 ID: pending" / "new product": bundle folder (relative to the projects root) -> the published id.
ID_OVERRIDES = {"mt5-donchian-turtle/dist/upload-2026-12-14/free-mt5": 216707,
                "mt5-donchian-turtle/dist/upload-2026-12-14/free-mt4": 216706,
                "mt5-ma-ribbon/dist/upload-2026-12-05/free-mt5": 214288,
                "mt5-ma-ribbon/dist/upload-2026-12-05/free-mt4": 214291}
bundles = {}
for t in HOME.glob("*/dist/*/*/title.txt"):
    txt = t.read_text(errors="ignore"); m = re.search(r"MQL5 ID:?\s*(\d+)", txt)
    pid = ID_OVERRIDES.get(t.parent.relative_to(HOME).as_posix()) or (int(m.group(1)) if m else None)
    if not pid: continue
    d = t.parent; date = (re.search(r"(\d{4}-\d{2}-\d{2})", d.parent.name) or [None, "0000-00-00"])[1]
    # the version being published: "new version X" / "update to X" beat "Live version: <old>" lines
    ver = next((m2.group(1) for pat in (r"new version:?\s*([\d.]*\d)", r"update to\s*([\d.]*\d)", r"^Version:?\s*([\d.]*\d)",
                                        r"(?:Live )?[Vv]ersion:?\s*([\d.]*\d)")
                for m2 in [re.search(pat, txt, re.M)] if m2), None)
    bundles.setdefault(pid, []).append({"dir": d, "date": date, "version": ver})


# ids that get a page here (catalogue entry + a local listing description); other product links stay on MQL5
# Free Expert Advisor editions taken off the site 2026-12-22 (only the paid EAs are live on MQL5): free id -> paid edition id.
# Their pages are replaced by noindex stubs (products.mjs STUBS); links to them now point at the paid edition, and sentences
# that talk about "the free edition" are dropped from the paid EA pages (see strip_free_ea).
REMOVED_FREE_EAS = {200385: 200903, 211630: 211631, 200427: 201334, 211637: 211645, 201959: 201963, 211652: 211671,
                    201967: 201969, 205343: 205541, 212140: 212217, 212218: 212220}
pine_pages = set()  # Gumroad slugs that get a page here (filled below, before any description is cleaned)
pages = {i for i in catalogue if any((b["dir"] / "listing-description.html").exists() for b in bundles.get(i, []))}


# ------------------------------------------------------------ sanitizer
ALLOWED = {"p", "b", "i", "u", "strong", "em", "code", "ul", "ol", "li", "h2", "h3", "table", "thead", "tbody", "tr", "th", "td", "a", "div", "br"}


class Clean(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.out = []; self.stack = []

    def handle_starttag(self, tag, attrs):
        if tag not in ALLOWED: return
        a = dict(attrs); extra = ""
        if tag == "a":
            href = a.get("href") or ""
            m = re.search(r"mql5\.com/en/market/product/(\d+)", href)
            if m and int(m.group(1)) in REMOVED_FREE_EAS: m = re.search(r"(\d+)$", str(REMOVED_FREE_EAS[int(m.group(1))])); href = f"https://www.mql5.com/en/market/product/{m.group(1)}"
            if m and int(m.group(1)) in pages: href = f"/tools/{slugs[int(m.group(1))]}/"
            elif "mql5.com/en/job/new" in href: href = HIRE
            else:
                g = re.match(r"https://thecalmdeskco\.gumroad\.com/l/([a-z0-9-]+)/?$", href)
                if g and g.group(1) in pine_pages: href = f"/tools/{g.group(1)}/"
            if not href.startswith(("https://", "/")): return
            ext = href.startswith("https://") and "dailyscalper.net" not in href
            extra = f' href="{html.escape(href)}"' + (' target="_blank" rel="noopener"' if ext else "")
        elif tag == "div":
            cls = a.get("class", "")
            extra = ' class="callout"' if cls == "atten" else ' class="quote"' if cls == "fquote" else ""
        elif tag == "table":
            self.out.append('<div class="table-scroll">'); extra = ' class="ledger table-text product-table"'
        self.out.append(f"<{tag}{extra}>"); self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag not in ALLOWED or tag == "br": return
        self.out.append(f"</{tag}>")
        if tag == "table": self.out.append("</div>")

    def handle_startendtag(self, tag, attrs):
        if tag == "br": self.out.append("<br>")

    def handle_data(self, data):
        self.out.append(html.escape(data, quote=False))


def clean(src):
    c = Clean(); c.feed(src); c.close()
    s = "".join(c.out)
    s = re.sub(r"<h2>", "<h2>", s)
    return s.strip()


# Facts the newest uploaded listing still states wrongly (29 Dec 2026: the live Prop Rules builds have 44 and 23 firm presets,
# counted in their preset sources; the listings said 22 and 10). Applied after cleaning. A refreshed listing that no
# longer has the old text passes through unchanged.
_GUARD = [("There are 22 presets, checked against each firm's own rule pages on 2026-10-16. FTMO: 2-Step, 1-Step, Instant. FundedNext Stellar: 2-Step, 1-Step, Lite, Instant. FundingPips: 2-Step, 2-Step Pro, 1-Step, Zero. E8: One, Signature. Alpha Capital: Pro 6%, 8%, 10%. Blue Guardian: 2-Step, 1-Step, Instant. Funded Trading Plus: 2-Step Classic. Instant Funding: Two-Phase, One-Phase Pro.",
           "There are 44 presets for 13 firms, checked against each firm's own rule pages on 2026-11-17. FTMO: 2-Step, 1-Step, Instant. FundedNext Stellar: 2-Step, 1-Step, Lite, Instant. FundingPips: 2-Step, 2-Step Pro, 1-Step, 1-Step Flex 2% and 3%, Zero. E8: One, Pro, Signature. Alpha Capital: Pro 6%, 8%, 10%, One 6, Three, Swing. Blue Guardian: 2-Step, 1-Step, Instant, 1-Step Nano, 2-Step Nano. Funded Trading Plus: 2-Step Classic, 1-Step Express, Instant. Instant Funding: Two-Phase, One-Phase Pro, Pro, Lite, Evolve. BrightFunded: 1-Step Daily, 2-Step, Instant. Aqua Funded: 1-Step, 2-Step. Fintokei: ProTrader. FXIFY: 1-Phase, 2-Phase Classic. Blueberry Funded: 1-Step."),
          ("one of the 22 presets", "one of the 44 presets")]
_MONITOR = [("one of 10 firm presets", "one of 23 presets for 10 firms"), ("one of the 10 presets", "one of the 23 presets")]
LISTING_FIXES = {201817: _MONITOR, 202433: _MONITOR, 201823: _GUARD, 202436: _GUARD}


def fix_facts(pid, h):
    for old, new in LISTING_FIXES.get(pid, []): h = h.replace(old, new)
    return h


FREE_EA = re.compile(r"\b(?:the |a )?free (?:edition|demo|version|EA|Signal Trader|Indicator Arrow Trader|Gold (?:Breakout|Trend) Sentinel|Prior Day Breakout)\b|the free edition", re.I)
FREE_HEAD = re.compile(r"<p><b>(?:What is the free edition\?|Free and Pro:?)</b>.*?</p>\s*", re.S)
SENT = re.compile(r"(?<=[.?!])\s+(?=[A-Z<])")


def strip_free_ea(h):
    """Paid EA pages: drop what talks about a free edition that is no longer sold (blocks, sentences, list items)."""
    h = FREE_HEAD.sub("", h)
    h = re.sub(r"<li>(?:(?!</li>).)*?(?:\bthe free edition\b|\bfree EA\b)(?:(?!</li>).)*?</li>\s*", "", h, flags=re.S | re.I)

    def para(m):
        body = m.group(2)
        if not FREE_EA.search(re.sub(r"<[^>]+>", "", body)): return m.group(0)
        keep = [x for x in SENT.split(body) if not FREE_EA.search(re.sub(r"<[^>]+>", "", x))]
        return f"<{m.group(1)}>{' '.join(keep)}</{m.group(1)}>" if keep else ""

    return re.sub(r"<(p)>(.*?)</\1>", para, h, flags=re.S)


def fix_free_ea_wording(h):
    """Every page: the removed free EAs were described as 'a free EA'; they link to the paid edition now."""
    h = re.sub(r"\ba separate free EA\b", "a separate EA", h)
    h = re.sub(r"\ba free EA\b", "an EA", h)
    h = h.replace("Rule inputs as in the free edition", "Rule inputs as in the strategy")
    return h


def first_text(src, n=320):
    """The page lead: whole sentences up to n characters (JSON-LD and the meta description are clipped from it)."""
    t = re.sub(r"<[^>]+>", " ", src); t = html.unescape(re.sub(r"\s+", " ", t)).strip()
    if len(t) <= n: return t
    cut = t[:n]
    dot = max(cut.rfind(". "), cut.rfind("? "), cut.rfind("! "))
    return cut[:dot + 1] if dot > 90 else cut.rsplit(" ", 1)[0]


# ------------------------------------------------------------ versions, AVIF
def vkey(v):
    return tuple(int(x) for x in re.findall(r"\d+", v or "")) or (0,)


def pine_versions():
    """Version of the .pine file in the zip each Gumroad page delivers (read-only CLI calls)."""
    import zipfile
    found = {}
    for slug, r in gumroad_rows().items():
        out = subprocess.run(["gumroad", "products", "view", "--non-interactive", "--json", "--", r["id"]], capture_output=True, text=True, check=True).stdout
        d = json.loads(out); d = d.get("product", d)
        ids = re.findall(r'"fileEmbed", "attrs": \{"id": "([^"]+)"', json.dumps(d.get("rich_content")))
        files = {f["id"]: f for f in d.get("files") or []}
        sizes = [files[i]["size"] for i in ids if i in files and files[i]["name"].endswith(".zip")]
        if len(sizes) != 1: continue
        for z in list(PINE.glob(f"{slug}/*.zip")) + list(PINE.glob(f"free/{slug}/*.zip")):
            if z.stat().st_size != sizes[0]: continue
            with zipfile.ZipFile(z) as zf:
                for n in zf.namelist():
                    if n.endswith(".pine"):
                        m = re.search(r"//@description[^\n]*?\b([1-9]\.\d)\b", zf.read(n).decode("utf8", "ignore"))
                        if m: found[slug] = m.group(1)
    return found


def avif_for(webp):
    """webp path -> avif path when it is at least 10% smaller, else None. Encoded once; a .noavif marker is not kept."""
    a = webp.with_suffix(".avif")
    if not a.exists() or a.stat().st_mtime < webp.stat().st_mtime:
        tmp = webp.with_suffix(".tmp.png")
        subprocess.run(["magick", str(webp), str(tmp)], check=True)
        subprocess.run(["avifenc", "-q", "60", "-s", "7", "-j", "2", str(tmp), str(a)], check=True, capture_output=True)
        tmp.unlink()
    if a.stat().st_size > webp.stat().st_size * 0.9:
        a.unlink(); return None
    return a


def enrich(products):
    mql = json.loads((SITE / "data" / "live-versions.json").read_text())["versions"]
    pf = SITE / "data" / "pine-versions.json"
    tv = json.loads(pf.read_text())["versions"] if pf.exists() else {}
    for key, p in products.items():
        if p.get("source") == "gumroad-pine":
            p["version"] = tv.get(p["slug"])
        elif key in mql and vkey(mql[key]) > vkey(p["version"]):
            p["version"] = mql[key]
        if "--no-avif" in sys.argv: continue
        keep = set()
        for n, shot in enumerate(p["shots"]):
            shot.pop("avif", None)
            if n: continue  # only the first screenshot loads eagerly (the largest paint)
            a = avif_for(SITE / shot["src"].lstrip("/"))
            if a: shot["avif"] = f"{shot['src'].rsplit('/', 1)[0]}/{a.name}"; keep.add(a.name)
        if p["shots"]:
            for stale in (SITE / p["shots"][0]["src"].lstrip("/")).parent.glob("*.avif"):
                if stale.name not in keep: stale.unlink()


def save(products):
    (SITE / "data" / "products.json").write_text(json.dumps({"products": products}, indent=1, ensure_ascii=False) + "\n")


# ----------------------------------------------------------------- import
def gumroad_rows():
    import csv
    rows = {}
    for name in ("free-results.tsv", "pine-results.tsv"):
        f = PINE / name
        if f.exists():
            for r in csv.DictReader(open(f, encoding="utf-8"), delimiter="\t"):
                if r.get("slug"): rows[r["slug"]] = r
    return rows


PINE = HOME / "gumroad-products" / "pine"
OWN_DIR = SITE / "data" / "pine-own"
NEW_PINE = "--new-pine" in sys.argv
if "--enrich" in sys.argv:
    existing = json.loads((SITE / "data" / "products.json").read_text())["products"]
    enrich(existing); save(existing)
    print(json.dumps({"enriched": len(existing), "no_version": sum(1 for p in existing.values() if not p["version"]),
                      "avif": sum(1 for p in existing.values() for x in p["shots"] if "avif" in x)}))
    sys.exit(0)

kept = json.loads((SITE / "data" / "products.json").read_text())["products"] if NEW_PINE else {}
products, missing, extra = dict(kept), [], sorted(set(bundles) - set(catalogue))
OUT_IMG.mkdir(parents=True, exist_ok=True)


def make_og(first, d):
    """1200x630 JPEG link-preview image from a product's first screenshot (webp is not read by every social platform)."""
    o = d / "og.jpg"
    if first is not None and (not o.exists() or o.stat().st_mtime < first.stat().st_mtime):
        subprocess.run(["magick", str(first), "-resize", "1200x630^", "-gravity", "center", "-extent", "1200x630", "-strip", "-quality", "80", str(o)], check=True)
    return f"/assets/products/{d.name}/og.jpg" if o.exists() and first is not None else None


for pid in [] if NEW_PINE else catalogue:
    # same-day bundles (upload-2026-12-20 and upload-1.1-2026-12-20): the higher version wins, then the folder name
    bl = sorted(bundles.get(pid, []), key=lambda b: (b["date"], vkey(b["version"]), b["dir"].parent.name))
    if not bl: missing.append(pid); continue
    newest = next((b for b in reversed(bl) if (b["dir"] / "listing-description.html").exists()), None)
    if not newest: missing.append(pid); continue
    desc = clean((newest["dir"] / "listing-description.html").read_text(errors="ignore"))
    if pid in REMOVED_FREE_EAS.values(): desc = strip_free_ea(desc)
    desc = fix_free_ea_wording(desc)
    desc = fix_facts(pid, desc)
    shots = {}
    for b in bl:  # oldest first, newer copies overwrite by file name
        sd = b["dir"] / "screenshots"
        if sd.is_dir():
            if (sd / ".replace").exists(): shots = {}  # a media refresh bundle replaces every older screenshot
            for f in sorted(sd.iterdir()):
                if f.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"): shots[f.name] = f
    picked = [shots[k] for k in sorted(shots)][:MAX_SHOTS]
    outs = []
    d = OUT_IMG / str(pid); d.mkdir(exist_ok=True)
    for f in picked:
        o = d / (f.stem + ".webp")
        if not o.exists() or o.stat().st_mtime < f.stat().st_mtime:
            subprocess.run(["magick", str(f), "-resize", "1200x1200>", "-quality", "82", str(o)], check=True)
        w, h = subprocess.run(["magick", "identify", "-format", "%w %h", str(o)], capture_output=True, text=True).stdout.split()
        outs.append({"src": f"/assets/products/{pid}/{o.name}", "w": int(w), "h": int(h),
                     "alt": re.sub(r"^\d+[-_ ]*", "", f.stem).replace("-", " ").replace("_", " ").strip().capitalize()})
    for stale in d.glob("*.webp"):  # drop images no longer shown (e.g. replaced by a media refresh)
        if stale.name not in {o["src"].rsplit("/", 1)[1] for o in outs}: stale.unlink()
    og = make_og(picked[0], d) if picked else None
    products[str(pid)] = {"og": og, "id": pid, "slug": slugs.get(pid) or str(pid), "version": newest["version"],
                          "listed": newest["date"], "updated": newest["date"], "lead": first_text(desc), "html": desc, "shots": outs}

# ------------------------------------------------------------------ Pine (Gumroad)
LIVE_DIR = SITE / "data" / "pine-live"


if "--fetch-live" in sys.argv:  # read-only: Gumroad CLI `products view`; only for listings with no local description
    LIVE_DIR.mkdir(exist_ok=True)
    for slug, r in gumroad_rows().items():
        if not (OWN_DIR / f"{slug}.html").exists() and not (PINE / "descriptions" / "src" / f"{slug}.html").exists():
            out = subprocess.run(["gumroad", "products", "view", "--non-interactive", "--json", "--", r["id"]], capture_output=True, text=True, check=True).stdout
            d = json.loads(out); d = d.get("product", d)
            (LIVE_DIR / f"{slug}.html").write_text(d["description"].strip() + "\n")
            print("fetched live description:", slug)
    (SITE / "data" / "pine-versions.json").write_text(json.dumps({
        "note": "Version line of the .pine file inside the zip the Gumroad page delivers (matched by file size).",
        "versions": pine_versions()}, indent=1) + "\n")


def spec_captions(slug):
    f = PINE / "covers" / "specs" / f"{slug}.json"
    if not f.exists(): return {}
    try:
        return {c["id"]: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", c.get("caption", "")))).strip() for c in json.loads(f.read_text())["covers"]}
    except (ValueError, KeyError):
        return {}


import datetime
pine_rows = gumroad_rows()
pine_missing = []
pine_pages.update(slug for slug in tv_slugs if slug in pine_rows and ((OWN_DIR / f"{slug}.html").exists() or (PINE / "descriptions" / "src" / f"{slug}.html").exists() or (LIVE_DIR / f"{slug}.html").exists()))
for slug, cid in tv_slugs.items():
    if cid in kept: continue
    if slug not in pine_pages: pine_missing.append(slug); continue
    src = OWN_DIR / f"{slug}.html"
    if not src.exists(): src = PINE / "descriptions" / "src" / f"{slug}.html"
    if not src.exists(): src = LIVE_DIR / f"{slug}.html"
    desc = clean(src.read_text(errors="ignore"))
    created = (pine_rows[slug].get("created_at") or "")[:10] or "0000-00-00"
    mtime = datetime.date.fromtimestamp(src.stat().st_mtime).isoformat() if src.parent.name == "src" else created
    noted = re.search(r"<!-- updated (\d{4}-\d{2}-\d{2}) -->", src.read_text(errors="ignore")) if src.parent == OWN_DIR else None
    if noted: mtime = noted.group(1)
    caps = spec_captions(slug)
    covers = sorted(f for f in (PINE / "covers" / "out" / slug).glob("cover-*.png"))[:MAX_SHOTS]
    d = OUT_IMG / slug; d.mkdir(exist_ok=True)
    outs = []
    for f in covers:
        o = d / (f.stem + ".webp")
        if not o.exists() or o.stat().st_mtime < f.stat().st_mtime:
            subprocess.run(["magick", str(f), "-resize", "1200x1200>", "-quality", "82", str(o)], check=True)
        w, h = subprocess.run(["magick", "identify", "-format", "%w %h", str(o)], capture_output=True, text=True).stdout.split()
        outs.append({"src": f"/assets/products/{slug}/{o.name}", "w": int(w), "h": int(h), "alt": caps.get(f.stem, "")})
    for stale in d.glob("*.webp"):
        if stale.name not in {o["src"].rsplit("/", 1)[1] for o in outs}: stale.unlink()
    og = make_og(covers[0], d) if covers else None
    products[cid] = {"og": og, "id": cid, "slug": slug, "version": None, "listed": created, "updated": max(created, mtime), "lead": first_text(desc),
                     "html": desc, "shots": outs, "source": "gumroad-pine"}

enrich({k: v for k, v in products.items() if k not in kept}); save(products)
print(json.dumps({"catalogue": len(catalogue), "imported": len(products), "no_local_bundle": missing, "pine_pages": len(pine_pages), "pine_without_description": pine_missing,
                  "no_version": sum(1 for p in products.values() if not p["version"]),
                  "local_not_in_catalogue": extra, "screenshots": sum(len(p["shots"]) for p in products.values())}))
