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
  version      "Version:" from title.txt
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

catalogue = [int(e["id"]) for e in json.loads((SITE / "data" / "catalog.json").read_text())["editions"] if e["platform"] != "TV"]


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


# names come from the same catalogue (config.mjs no longer lists products since the allanninal.dev catalogue)
names = {int(e["id"]): e["name"] for e in json.loads((SITE / "data" / "catalog.json").read_text())["editions"] if e["platform"] != "TV"}
slugs = {i: slugify(n.replace("'", "")) for i, n in names.items()}

# ------------------------------------------------------------------ bundles
bundles = {}
for t in HOME.glob("*/dist/*/*/title.txt"):
    txt = t.read_text(errors="ignore"); m = re.search(r"MQL5 ID:?\s*(\d+)", txt)
    if not m: continue
    d = t.parent; date = (re.search(r"(\d{4}-\d{2}-\d{2})", d.parent.name) or [None, "0000-00-00"])[1]
    # the version being published: "new version X" / "update to X" beat "Live version: <old>" lines
    ver = next((m2.group(1) for pat in (r"new version:?\s*([\d.]*\d)", r"update to\s*([\d.]*\d)", r"^Version:?\s*([\d.]*\d)",
                                        r"(?:Live )?[Vv]ersion:?\s*([\d.]*\d)")
                for m2 in [re.search(pat, txt, re.M)] if m2), None)
    bundles.setdefault(int(m.group(1)), []).append({"dir": d, "date": date, "version": ver})


# ids that get a page here (catalogue entry + a local listing description); other product links stay on MQL5
pages = {i for i in catalogue if any((b["dir"] / "listing-description.html").exists() for b in bundles.get(i, []))}


# ------------------------------------------------------------ sanitizer
ALLOWED = {"p", "b", "i", "u", "ul", "ol", "li", "h2", "h3", "table", "tr", "th", "td", "a", "div", "br"}


class Clean(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.out = []; self.stack = []

    def handle_starttag(self, tag, attrs):
        if tag not in ALLOWED: return
        a = dict(attrs); extra = ""
        if tag == "a":
            href = a.get("href") or ""
            m = re.search(r"mql5\.com/en/market/product/(\d+)", href)
            if m and int(m.group(1)) in pages: href = f"/tools/{slugs[int(m.group(1))]}/"
            elif "mql5.com/en/job/new" in href: href = HIRE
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


def first_text(src, n=200):
    t = re.sub(r"<[^>]+>", " ", src); t = html.unescape(re.sub(r"\s+", " ", t)).strip()
    return t[:n].rsplit(" ", 1)[0] + "…" if len(t) > n else t


# ----------------------------------------------------------------- import
products, missing, extra = {}, [], sorted(set(bundles) - set(catalogue))
OUT_IMG.mkdir(parents=True, exist_ok=True)
for pid in catalogue:
    # same-day bundles (upload-2026-12-20 and upload-1.1-2026-12-20): the higher version wins, then the folder name
    vkey = lambda v: tuple(int(x) for x in re.findall(r"\d+", v or "")) or (0,)
    bl = sorted(bundles.get(pid, []), key=lambda b: (b["date"], vkey(b["version"]), b["dir"].parent.name))
    if not bl: missing.append(pid); continue
    newest = next((b for b in reversed(bl) if (b["dir"] / "listing-description.html").exists()), None)
    if not newest: missing.append(pid); continue
    desc = clean((newest["dir"] / "listing-description.html").read_text(errors="ignore"))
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
    products[str(pid)] = {"id": pid, "slug": slugs.get(pid) or str(pid), "version": newest["version"],
                          "listed": newest["date"], "lead": first_text(desc), "html": desc, "shots": outs}

(SITE / "data" / "products.json").write_text(json.dumps({"products": products}, indent=1, ensure_ascii=False) + "\n")
print(json.dumps({"catalogue": len(catalogue), "imported": len(products), "no_local_bundle": missing,
                  "local_not_in_catalogue": extra, "screenshots": sum(len(p["shots"]) for p in products.values())}))
