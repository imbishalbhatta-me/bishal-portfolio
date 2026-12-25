"""Gives every published article its own page and lists it in the sitemap.

Run it from the website folder after publishing or changing an article:

    py tools/article_pages.py

It reads the published articles from the database (with the public key in
js/content.js) and writes writing/<slug>/index.html for each: the full text,
its title, description, picture and author, so Google and the sites where
links are shared can read them. js/writing-pages.js then draws the same page
with the book on top. The markup below follows Markdown() in js/writing.js
and articlePage() in js/writing-pages.js; change them together.
"""
import json
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from html import escape
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
HOME = "https://bishalbhatta.name.np/"
MADE = "<!-- made by tools/article_pages.py -->"
NEPAL = timezone(timedelta(hours=5, minutes=45))
# the first three share pictures have short names; later ones are assets/img/share/<slug>.jpg
SHARE = {"where-you-start-shouldnt-decide-how-far-you-can-go": "where-you-start",
         "are-students-really-not-interested-in-learning": "learning",
         "sometimes-you-just-have-to-start-building": "start-building"}
esc = lambda t: escape(str(t or ""), quote=True).replace("&#x27;", "&#39;")


def stop(why):
    sys.exit("STOP: " + why + " No page was changed. Tell Claude.")


def published():
    content = (SITE / "js/content.js").read_text(encoding="utf-8")
    found = re.search(r'supabase:\s*\{\s*url:\s*"([^"]+)",\s*anonKey:\s*"([^"]+)"', content)
    if not found:
        stop("the database address is not in js/content.js.")
    ask = "/rest/v1/articles?select=*,categories(name)&status=eq.published&order=published_at.desc"
    try:
        request = urllib.request.Request(found[1] + ask, headers={"apikey": found[2]})
        with urllib.request.urlopen(request, timeout=30) as answer:
            rows = json.load(answer)
    except (OSError, ValueError) as error:
        stop("the articles could not be read from the database (%s)." % error)
    now = datetime.now(timezone.utc)
    rows = [a for a in rows if when(a["published_at"]) <= now]
    if not rows:
        stop("the database answered with no published articles.")
    for a in rows:
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", a["slug"]) or a["slug"] == "article":
            stop("an article has an address that can't be used: " + a["slug"] + ".")
    return rows


def when(iso):
    # older Pythons only read three or six decimals of a second
    return datetime.fromisoformat(re.sub(r"\.\d+", "", iso).replace("Z", "+00:00"))


# ---------- Markdown, as in js/writing.js ----------
def inline(text):
    def link(m):
        url = m[2].replace("&amp;", "&")
        if not re.match(r"(https?://|mailto:|/|assets/|#)", url, re.I):
            return m[1]
        out = ' target="_blank" rel="noopener"' if re.match(r"https?:", url, re.I) else ""
        return '<a href="%s"%s>%s</a>' % (esc(local(url)), out, m[1])
    s = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, esc(text))
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(^|[^*])\*([^*\s][^*]*)\*", r"\1<em>\2</em>", s)
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", s)


def local(url):
    return "/" + url if url.startswith("assets/") else url


def blocks(text):
    out = []
    for block in re.split(r"\n{2,}", (text or "").replace("\r", "")):
        t = block.strip()
        lines = t.split("\n")
        every = lambda p: all(re.match(p, l) for l in lines)
        items = lambda p: "".join("<li>" + inline(re.sub(p, "", l)) + "</li>" for l in lines)
        if not t:
            continue
        head = re.fullmatch(r"(#{1,3})\s+(.*)", t)
        video = re.fullmatch(r"@\[youtube\]\(([\w-]{11})\)", t)
        image = re.fullmatch(r'!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)', t)
        if re.fullmatch(r"-{3,}|\*{3,}", t):
            out.append("<hr>")
        elif head:
            n = len(head[1]) + 1
            out.append("<h%d>%s</h%d>" % (n, inline(head[2]), n))
        elif video:
            out.append('<figure class="md-embed"><iframe src="https://www.youtube-nocookie.com/embed/%s" title="Embedded video" loading="lazy" allowfullscreen></iframe></figure>' % video[1])
        elif image:
            note = "<figcaption>" + inline(image[3]) + "</figcaption>" if image[3] else ""
            out.append('<figure class="md-figure"><img src="%s" alt="%s" loading="lazy" decoding="async">%s</figure>' % (esc(local(image[2])), esc(image[1]), note))
        elif every(r">\s?"):
            out.append("<blockquote>" + "<br>".join(inline(re.sub(r"^>\s?", "", l)) for l in lines) + "</blockquote>")
        elif every(r"[-*]\s+"):
            out.append("<ul>" + items(r"^[-*]\s+") + "</ul>")
        elif every(r"\d+[.)]\s+"):
            out.append("<ol>" + items(r"^\d+[.)]\s+") + "</ol>")
        else:
            out.append("<p>" + "<br>".join(map(inline, lines)) + "</p>")
    return out


# ---------- one page ----------
def body(a, others):
    parts, words = blocks(a["content"]), len((a["content"] or "").split())
    plain = lambda h: re.sub(r"<[^>]+>", "", h)
    if parts and parts[0].startswith("<p>"):
        parts[0] = parts[0].replace("<p>", '<p class="%s">' % ("r-cap" if len(plain(parts[0])) > 130 else "r-first"), 1)
    # a line set in bold on its own is the big line of the page
    big = next((i for i, p in enumerate(parts) if re.fullmatch(r"<p><strong>((?!</strong>).)*</strong></p>", p) and len(plain(p)) < 180), None)
    lead = a["excerpt"] or ""
    sub = a["subtitle"] or (lead if lead and not (parts and escape(re.sub("…$", "", lead), quote=True).replace("&#x27;", "&#39;") in parts[0]) else "")
    day = when(a["published_at"]).astimezone(NEPAL)
    date = "%d %s" % (day.day, day.strftime("%B %Y"))
    minutes = a["reading_time"] or max(1, int(words / 200 + .5))
    sheet = lambda l, end="": '<div class="p-sheet b-pap">%s%s</div>' % ('<div class="prose">' + "\n".join(l) + "</div>" if l else "", end) if l or end else ""
    end = '<div class="p-end"><div><h2>What did it make you think?</h2><p>Your letter goes straight to Bishal.</p></div><div class="p-do"><a class="b-btn" href="/contact/">Write to Bishal</a></div></div>'
    if big is None:
        text = sheet(parts, end)
    else:
        text = sheet(parts[:big]) + '\n<section class="p-q"><p><span class="on">%s</span></p></section>\n' % re.sub(r"</?strong>|</?p>", "", parts[big]) + sheet(parts[big + 1:], end)
    picture = '<img src="%s" alt="%s">' % (esc(a["cover_image"]), esc(a["cover_alt"])) if a["cover_image"] else ""
    more = "".join('<li><a href="/writing/%s/">%s</a></li>' % (b["slug"], esc(b["title"])) for b in others[:2])
    more = '\n<section class="p-more container"><h2 class="d-title">Keep reading.</h2><ul>%s</ul></section>' % more if more else ""
    return """<div class="wb p-desk"><div class="p-wood"></div>
<header class="p-open container"><a class="p-back" href="/writing/">Writing</a>
<div class="p-book"><div class="p-u"></div><div class="p-l b-pap b-L"><span class="b-cat">%s</span><h1%s>%s</h1>%s<div class="p-m"><span>By Bishal Bhatta<br><time datetime="%s">%s</time><br>%d min read</span></div></div><div class="p-r b-pap b-R">%s</div></div></header>
%s%s</div>""" % (esc(category(a) or "Writing"), ' class="is-long"' if len(a["title"]) > 42 else "", esc(a["title"]), "<p>" + esc(sub) + "</p>" if sub else "",
                 esc(a["published_at"]), date, minutes, picture, text, more)


def category(a):
    return (a.get("categories") or {}).get("name")


def page(shell, a, rows):
    url, title = HOME + "writing/" + a["slug"] + "/", a.get("seo_title") or a["title"] + " — Bishal Bhatta"
    about = a.get("seo_description") or a["excerpt"] or a["subtitle"] or "An article by Bishal Bhatta."
    cover = (a["cover_image"] or "").split("#")[0]  # a cover address may end in #top: phones then show its upper part
    card = "assets/img/share/" + SHARE.get(a["slug"], a["slug"]) + ".jpg"
    share = HOME + card if (SITE / card).exists() else cover or HOME + "assets/img/og-image.jpg"
    rest = [b for b in rows if b is not a]
    others = [b for b in rest if category(b) == category(a)] + [b for b in rest if category(b) != category(a)]
    data = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": a["title"], "description": about,
            "image": [i for i in (share, cover) if i], "datePublished": a["published_at"], "dateModified": a["updated_at"],
            "author": {"@type": "Person", "name": "Bishal Bhatta", "url": HOME + "about/"},
            "mainEntityOfPage": url, "inLanguage": "en"}
    head = "\n".join((
        '  <meta property="og:image:alt" content="%s">' % esc(a["title"]),
        '  <meta property="article:published_time" content="%s">' % esc(a["published_at"]),
        '  <meta property="article:modified_time" content="%s">' % esc(a["updated_at"]),
        '  <script type="application/ld+json">' + json.dumps(data, ensure_ascii=False).replace("<", "\\u003c") + "</script>",
        "  <!-- On a computer the text waits for the book to be drawn, at most four seconds -->",
        "  <style>@media (min-width: 900px) { .js #article[data-static] { visibility: hidden; animation: article-in 0s 4s forwards; } } @keyframes article-in { to { visibility: visible; } }</style>",
        "</head>"))
    changes = [
        (r"<title>[^<]*</title>", "<title>" + esc(title) + "</title>"),
        (r'  <meta name="claude:search"[^>]*>\n', ""),
        (r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % esc(about)),
        (r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="%s">' % url),
        (r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="%s">' % esc(title)),
        (r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="%s">' % esc(about)),
        (r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="%s">' % url),
        (r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="%s">' % esc(share)),
        (r"</head>", head),
        (r'<article class="art" id="article"></article>', '<article class="art" id="article" data-static>\n' + body(a, others) + "\n</article>")]
    for old, new in changes:
        shell, n = re.subn(old, lambda m: new, shell)
        if n != 1:
            stop("writing/article/index.html has changed (" + old + ").")
    return shell.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n" + MADE, 1)


def main():
    rows = published()
    shell = (SITE / "writing/article/index.html").read_text(encoding="utf-8")
    pages = {a["slug"]: page(shell, a, rows) for a in rows}
    sitemap = (SITE / "sitemap.xml").read_text(encoding="utf-8")
    lines = [l for l in sitemap.split("\n") if not re.search(r"/writing/[^/<]+/<", l)]
    if lines.count("</urlset>") != 1:
        stop("sitemap.xml looks different from what was expected.")
    at = lines.index("</urlset>")
    lines[at:at] = ["  <url><loc>%swriting/%s/</loc><lastmod>%s</lastmod></url>" % (HOME, a["slug"], a["updated_at"][:10]) for a in rows]

    for old in (SITE / "writing").glob("*/index.html"):
        if old.parent.name not in pages and MADE in old.read_text(encoding="utf-8"):
            old.unlink()
            if not any(old.parent.iterdir()):
                old.parent.rmdir()
            print("Taken down: /writing/%s/" % old.parent.name)
    for slug, text in pages.items():
        (SITE / "writing" / slug).mkdir(exist_ok=True)
        (SITE / "writing" / slug / "index.html").write_bytes(text.encode("utf-8"))
        print("Page ready: /writing/%s/" % slug)
    (SITE / "sitemap.xml").write_bytes("\n".join(lines).encode("utf-8"))
    print("DONE: %d article pages and the sitemap. Now push." % len(pages))


if __name__ == "__main__":
    main()
