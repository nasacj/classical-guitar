#!/usr/bin/env python3
"""Build the site: src/*.html fragments -> docs/, served by GitHub Pages from docs/.

    python3 tools/build.py

A chapter is an HTML fragment in src/ whose first line is a comment with its title
and a one-line summary:  <!-- title | summary -->
A tool is a complete, standalone page in its own folder, such as src/keys/index.html;
it is copied as it is and served at its folder, such as /keys/.
src/assets/ is copied as it is. NAV below is the one list of pages, in reading order.
"""
import hashlib
import html
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, "src"), os.path.join(ROOT, "docs")
SITE = "古典吉他笔记"

# (section, [(page, label) or (page, label, [children])]); a page ending in "/" is a
# standalone tool folder. Children show as a sub-tree under their parent in the sidebar.
NAV = [
    ("开始", [("index", "首页"), ("log", "学习记录")]),
    ("乐理", [
        ("theory", "乐理基础：从零开始", [
            ("theory-pitch", "1 声音和音高"),
            ("theory-keyboard", "2 键盘上的 12 个音"),
            ("theory-staff", "3 五线谱"),
            ("theory-intervals", "4 音程"),
            ("theory-consonance", "5 协和与不协和"),
            ("theory-temperament", "6 十二平均律"),
            ("theory-scales", "7 大调与小调"),
        ]),
        ("keys-basics", "调号基础"),
        ("keys/", "调号指板（互动工具）"),
    ]),
    ("尤克里里", [("ukulele-keys/", "尤克里里调号指板")]),
]

TEMPLATE = """<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · {site}</title>
<meta name="description" content="{summary}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@600;800&family=Noto+Music&family=Noto+Sans+SC:wght@400;500;700&display=swap">
<link rel="stylesheet" href="assets/style.css?v={version}">
</head>
<body>
<header class="top">
  <a class="brand" href="index.html">{site}</a>
</header>
<div class="layout">
<nav class="side" aria-label="目录">
<details open><summary>目录</summary>
{nav}
</details>
</nav>
<script>if(matchMedia("(max-width:860px)").matches)document.querySelector(".side details").open=false</script>
<main>
<article>
{body}
</article>
{pager}
<footer>{site} · 一边学一边写的古典吉他学习笔记。</footer>
</main>
</div>
</body>
</html>
"""


def read(name):
    path = os.path.join(SRC, name + ".html")
    if not os.path.exists(path):
        sys.exit(f"src/{name}.html is listed in NAV but missing")
    text = open(path, encoding="utf-8").read()
    m = re.match(r"\s*<!--\s*(.*?)\s*\|\s*(.*?)\s*-->\s*", text, re.S)
    if not m:
        sys.exit(f"src/{name}.html: the first line must be <!-- title | summary -->")
    return m.group(1), m.group(2), text[m.end():]


def href(page):
    return page if page.endswith("/") else page + ".html"


def flat(items):
    """Every (page, label) in reading order, children right after their parent."""
    for item in items:
        yield item[0], item[1]
        if len(item) > 2:
            yield from flat(item[2])


def nav_list(items, current):
    out = ["<ul>"]
    for item in items:
        page, label = item[0], item[1]
        here = ' aria-current="page"' if page == current else ""
        out.append(f'<li><a href="{href(page)}"{here}>{html.escape(label)}</a>')
        if len(item) > 2:
            out.append(nav_list(item[2], current))
        out.append("</li>")
    out.append("</ul>")
    return "".join(out)


def nav_html(current):
    return "\n".join(f"<h2>{html.escape(section)}</h2>" + nav_list(items, current) for section, items in NAV)


def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    shutil.copytree(os.path.join(SRC, "assets"), os.path.join(OUT, "assets"))
    for _, items in NAV:
        for page, _ in flat(items):
            if page.endswith("/"):
                shutil.copytree(os.path.join(SRC, page), os.path.join(OUT, page))
    open(os.path.join(OUT, ".nojekyll"), "w").close()
    version = hashlib.sha1(open(os.path.join(OUT, "assets", "style.css"), "rb").read()).hexdigest()[:8]

    order = [pl for _, items in NAV for pl in flat(items)]
    for i, (page, label) in enumerate(order):
        if page.endswith("/"):
            if not os.path.exists(os.path.join(OUT, page, "index.html")):
                sys.exit(f"src/{page}index.html is listed in NAV but missing")
            continue
        title, summary, body = read(page)
        prev = order[i - 1] if i > 0 else None
        nxt = order[i + 1] if i + 1 < len(order) else None
        pager = '<nav class="pager">'
        pager += f'<a class="prev" href="{href(prev[0])}"><small>上一篇</small>{html.escape(prev[1])}</a>' if prev else "<span></span>"
        pager += f'<a class="next" href="{href(nxt[0])}"><small>下一篇</small>{html.escape(nxt[1])}</a>' if nxt else "<span></span>"
        pager += "</nav>"
        page_html = TEMPLATE.format(title=html.escape(title), summary=html.escape(summary), site=SITE,
                                    version=version, nav=nav_html(page), body=body.strip(), pager=pager)
        with open(os.path.join(OUT, page + ".html"), "w", encoding="utf-8") as f:
            f.write(page_html)
    print(f"built {len(order)} pages into docs/")


if __name__ == "__main__":
    main()
