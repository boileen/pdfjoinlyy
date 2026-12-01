#!/usr/bin/env python3
"""Convert PDFJoinly SEO article DOCX files to Markdown with frontmatter.

Usage:
  python scripts/convert_articles.py            # convert pilot batch (001-010)
  python scripts/convert_articles.py --all      # convert all articles
  python scripts/convert_articles.py --ids 001 002 003
"""
from __future__ import annotations

import argparse
import json
import os
import re
import zipfile
import xml.etree.ElementTree as ET
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SRC = os.path.join(
    os.path.dirname(ROOT),
    "PDFJoinly_100_SEO_Articles",
    "PDFJoinly_100_SEO_Articles",
)
OUT_DIR = os.path.join(ROOT, "content", "blog")
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

TOOL_ROUTE_MAP = {
    "/merge-pdf": "/merge-pdf",
    "/split-pdf": "/split-pdf",
    "/compress-pdf": "/tools/compress",
    "/extract-pdf-pages": "/split-pdf",
    "/organize-pdf": "/tools/organize",
    "/jpg-to-pdf": "/tools/image",
    "/word-to-pdf": "/tools/word-in",
    "/powerpoint-to-pdf": "/tools/slides-in",
    "/excel-to-pdf": "/tools/sheet-in",
    "/html-to-pdf": "/tools/html",
    "/pdf-to-jpg": "/tools/jpg",
    "/pdf-to-word": "/tools/word-out",
    "/pdf-to-powerpoint": "/tools/slides-out",
    "/pdf-to-excel": "/tools/sheet-out",
    "/pdf-to-pdfa": "/tools/pdfa",
    "/rotate-pdf": "/tools/rotate",
    "/add-page-numbers": "/tools/number",
    "/watermark-pdf": "/tools/watermark",
    "/crop-pdf": "/tools/crop",
    "/edit-pdf": "/tools/edit",
    "/unlock-pdf": "/tools/unlock",
    "/protect-pdf": "/tools/protect",
    "/sign-pdf": "/tools/sign",
    "/redact-pdf": "/tools/redact",
    "/compare-pdf": "/tools/compare",
    "/repair-pdf": "/tools/repair",
    "/ocr-pdf": "/tools/ocr",
    "/scan-to-pdf": "/tools/scan",
}

PILOT_IDS = {f"{i:03d}" for i in range(1, 11)}


def text_of(node) -> str:
    return "".join(t.text for t in node.iter(W + "t") if t.text)


def para_style(p) -> str:
    ppr = p.find(W + "pPr")
    if ppr is None:
        return ""
    ps = ppr.find(W + "pStyle")
    return ps.get(W + "val", "") if ps is not None else ""


def para_text(p) -> str:
    return re.sub(r"\s+", " ", text_of(p)).strip()


def iter_blocks(doc_xml: bytes):
    root = ET.fromstring(doc_xml)
    body = root.find(W + "body")
    if body is None:
        return
    for child in body:
        if child.tag == W + "p":
            yield ("p", child)
        elif child.tag == W + "tbl":
            yield ("tbl", child)


def table_rows(tbl):
    rows = []
    for tr in tbl.iter(W + "tr"):
        cells = []
        for tc in tr.iter(W + "tc"):
            cell_text = " ".join(para_text(p) for p in tc.iter(W + "p") if para_text(p)).strip()
            cells.append(cell_text)
        if any(cells):
            rows.append(cells)
    return rows


def parse_index(index_path: str):
    """Return dict keyed by article number string '001'."""
    if not os.path.exists(index_path):
        return {}
    with zipfile.ZipFile(index_path) as z:
        xml = z.read("word/document.xml")
    lines = []
    for kind, node in iter_blocks(xml):
        if kind == "p":
            t = para_text(node)
            if t:
                lines.append(t)
    items = {}
    i = 0
    pat = re.compile(r"^(\d{3})\s+(.*)$")
    while i < len(lines):
        m = pat.match(lines[i])
        if not m:
            i += 1
            continue
        num, title = m.group(1), m.group(2).strip()
        meta = lines[i + 1] if i + 1 < len(lines) else ""
        slug_line = lines[i + 2] if i + 2 < len(lines) else ""
        km = re.search(r"Keyword:\s*(.*?)\s*\|", meta)
        im = re.search(r"Intent:\s*(.*?)\s*\|", meta)
        cm = re.search(r"Market:.*?\|\s*(.*)$", meta)
        sm = re.search(r"Proposed slug:\s*(/blog/[^\s|]+)", slug_line)
        tm = re.search(r"Tool:\s*(/[^\s|]+)", slug_line)
        raw_tool = tm.group(1).strip() if tm else ""
        items[num] = {
            "title": title,
            "keyword": km.group(1).strip() if km else "",
            "intent": im.group(1).strip() if im else "",
            "category": cm.group(1).strip() if cm else "",
            "slug": sm.group(1).strip().replace("/blog/", "") if sm else "",
            "tool": TOOL_ROUTE_MAP.get(raw_tool, raw_tool),
            "raw_tool": raw_tool,
        }
        i += 3
    return items


def parse_linking_map(path: str):
    if not os.path.exists(path):
        return {}
    with zipfile.ZipFile(path) as z:
        xml = z.read("word/document.xml")
    lines = []
    for kind, node in iter_blocks(xml):
        if kind == "p":
            t = para_text(node)
            if t:
                lines.append(t)
    related = {}
    current = None
    src_pat = re.compile(r"^Source:\s*(/blog/[^\s]+)")
    rel_pat = re.compile(r"Related reading.*?:\s*(.*?)\s*\u2192\s*(/blog/[^\s#]+)")
    num_pat = re.compile(r"^(\d{3})\s+")
    for line in lines:
        sm = src_pat.match(line)
        if sm:
            slug = sm.group(1).replace("/blog/", "")
            current = slug
            related.setdefault(slug, [])
            continue
        nm = num_pat.match(line)
        if nm and not sm:
            # new article header in linking map; keep current until Source appears
            pass
        rm = rel_pat.search(line)
        if rm and current:
            target = rm.group(2).replace("/blog/", "").strip()
            if target and target not in related[current]:
                related[current].append(target)
    return related


def clean_md(text: str) -> str:
    text = text.replace("\u2019", "'").replace("\u2018", "'")
    text = text.replace("\u201c", '"').replace("\u201d", '"')
    text = text.replace("\u2013", "-").replace("\u2014", "-")
    text = text.replace("\u00a0", " ")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def extract_article(docx_path: str, index_meta: dict, related_map: dict):
    with zipfile.ZipFile(docx_path) as z:
        xml = z.read("word/document.xml")

    meta = {
        "title": "",
        "seoTitle": "",
        "description": "",
        "keyword": "",
        "secondaryKeywords": [],
        "category": "",
        "slug": "",
        "canonical": "",
        "featuredImage": "",
        "featuredAlt": "",
    }
    body_parts = []
    in_meta = False
    meta_rows = []

    for kind, node in iter_blocks(xml):
        if kind == "tbl":
            rows = table_rows(node)
            # detect metadata table
            flat = " ".join(c for r in rows for c in r).lower()
            if "seo title" in flat and "meta description" in flat:
                in_meta = True
                meta_rows.extend(rows)
            continue
        t = clean_md(para_text(node))
        if not t:
            continue
        style = para_style(node)
        if style == "Title":
            meta["title"] = t
            continue
        if style == "Heading1" and t.lower() == "seo metadata":
            in_meta = True
            continue
        if in_meta and style == "Heading1":
            in_meta = False
            # this is the article H1 body heading; skip, we'll render from title
            continue
        if in_meta:
            continue
        if style == "Heading1":
            # skip duplicate H1
            continue
        if style == "Heading2":
            # skip Related resources and CTA section from body; we render CTA from meta
            if "related resources" in t.lower() or t.lower().startswith("related resources"):
                # consume until end - mark sentinel
                body_parts.append(("SKIP", t))
                continue
            body_parts.append(("h2", t))
            continue
        if style == "Heading3":
            body_parts.append(("h3", t))
            continue
        # skip editorial/publish-gate/internal notes
        if t.lower().startswith("article 0") and "editorial draft" in t.lower():
            continue
        if t.lower().startswith("publish gate"):
            continue
        if t.lower().startswith("proposed cta"):
            continue
        body_parts.append(("p", t))

    # parse metadata rows
    for row in meta_rows:
        if len(row) < 2:
            continue
        key = row[0].strip().lower()
        val = clean_md(row[1])
        if key == "seo title":
            meta["seoTitle"] = val.replace(" | PDFJoinly", "").strip()
        elif key == "meta description":
            meta["description"] = val
        elif key == "primary keyword":
            meta["keyword"] = val
        elif key == "secondary keywords":
            meta["secondaryKeywords"] = [s.strip() for s in re.split(r"[;,]", val) if s.strip()]
        elif key == "category":
            meta["category"] = val
        elif key == "proposed url slug":
            meta["slug"] = val.replace("/blog/", "").strip()
        elif key == "canonical (proposed)":
            meta["canonical"] = val
        elif key == "featured image filename":
            meta["featuredImage"] = val
        elif key == "featured image alt text":
            meta["featuredAlt"] = val

    # merge index metadata (index is authoritative for slug/tool/category/keyword)
    slug = meta["slug"] or index_meta.get("slug", "")
    tool = index_meta.get("tool", "/tools")
    category = index_meta.get("category") or meta["category"]
    keyword = index_meta.get("keyword") or meta["keyword"]
    title = index_meta.get("title") or meta["title"]

    # trim body after SKIP sentinel (Related resources section)
    trimmed = []
    skipping = False
    for kind, text in body_parts:
        if kind == "SKIP":
            skipping = True
            continue
        if not skipping:
            trimmed.append((kind, text))

    # build markdown
    md_lines = []
    for kind, text in trimmed:
        if kind == "h2":
            md_lines.append(f"\n## {text}\n")
        elif kind == "h3":
            md_lines.append(f"\n### {text}\n")
        else:
            md_lines.append(f"{text}\n")

    body = "\n".join(md_lines).strip() + "\n"
    related = related_map.get(slug, [])

    fm = {
        "title": title,
        "description": meta["description"],
        "keyword": keyword,
        "category": category,
        "slug": slug,
        "primaryTool": tool,
        "related": related,
        "pilot": True,
        "draft": False,
        "publishedAt": "2026-12-01",
        "updatedAt": "2026-12-01",
    }
    return fm, body


def yaml_scalar(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, list):
        if not value:
            return "[]"
        items = ", ".join(json.dumps(v) for v in value)
        return f"[{items}]"
    return json.dumps(value)


def write_markdown(fm: dict, body: str):
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, fm["slug"] + ".md")
    front = ["---"]
    for key in ["title", "description", "keyword", "category", "slug", "primaryTool", "related", "pilot", "draft", "publishedAt", "updatedAt"]:
        front.append(f"{key}: {yaml_scalar(fm[key])}")
    front.append("---")
    content = "\n".join(front) + "\n\n" + body
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(content)
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=DEFAULT_SRC)
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--ids", nargs="*")
    args = ap.parse_args()

    src = args.src
    index = parse_index(os.path.join(src, "Master_Article_Index.docx"))
    relmap = parse_linking_map(os.path.join(src, "Master_Internal_Linking_Map.docx"))

    files = sorted(f for f in os.listdir(src) if re.match(r"Article_\d{3}_.*\.docx$", f))
    selected = []
    for f in files:
        num = f.split("_")[1]
        if args.ids:
            if num in args.ids:
                selected.append(f)
        elif args.all:
            selected.append(f)
        else:
            if num in PILOT_IDS:
                selected.append(f)

    written = []
    for f in selected:
        num = f.split("_")[1]
        fm, body = extract_article(os.path.join(src, f), index.get(num, {}), relmap)
        if not fm.get("slug"):
            print("skip (no slug):", f)
            continue
        path = write_markdown(fm, body)
        written.append(path)
        print("wrote", os.path.relpath(path, ROOT))

    print(f"\n{len(written)} articles written to {os.path.relpath(OUT_DIR, ROOT)}")


if __name__ == "__main__":
    main()
