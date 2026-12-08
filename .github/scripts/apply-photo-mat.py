#!/usr/bin/env python3
"""Remove the grey placeholder mat behind the journey photos.

Run once from the temporary workflow that ships this change; the workflow and
this script delete themselves in the same commit.
"""
import sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
pages = [
    "index.html",
    "europareise-1.html",
    "europareise-2.html",
    "europareise-3.html",
    "europareise-4.html",
]

css_path = root / "css/style.css"
css = css_path.read_text(encoding="utf-8")
old_media = (
    ".stop-media {\n"
    "  position: relative; overflow: hidden; border-radius: var(--r);\n"
    "  background: var(--line);\n"
    "}"
)
new_media = ".stop-media { position: relative; overflow: hidden; border-radius: var(--r); }"
if old_media not in css:
    raise SystemExit("css: .stop-media block not found")
css = css.replace(old_media, new_media, 1)

old_fade = "  transform: scale(1.06); transition: opacity .55s var(--ease);"
new_fade = "  transform: scale(1.06);"
if old_fade not in css:
    raise SystemExit("css: image fade not found")
css = css.replace(old_fade, new_fade, 1)
css_path.write_text(css, encoding="utf-8")

js_path = root / "js/app.js"
js = js_path.read_text(encoding="utf-8")
old_js = (
    "    observeOnce(els, function (el) {\n"
    "      var kind = el.getAttribute(\"data-reveal\");\n"
    "      /* Show the mat at once; fade the bitmap in when it is available. */\n"
    "      if (kind === \"mask\" || kind === \"wipe\") {\n"
    "        var img = el.querySelector(\"img\");\n"
    "        if (img && !img.complete) {\n"
    "          img.style.opacity = \"0\";\n"
    "          img.addEventListener(\"load\", function () { img.style.opacity = \"\"; }, { once: true });\n"
    "          img.addEventListener(\"error\", function () { img.style.opacity = \"0\"; }, { once: true });\n"
    "        }\n"
    "      }\n"
    "      el.classList.add(\"is-in\");\n"
    "    }, { threshold: 0, rootMargin: \"0px 0px -8% 0px\" });"
)
new_js = (
    "    observeOnce(els, function (el) {\n"
    "      el.classList.add(\"is-in\");\n"
    "    }, { threshold: 0, rootMargin: \"0px 0px -8% 0px\" });"
)
if old_js not in js:
    raise SystemExit("js: reveal block not found")
js = js.replace(old_js, new_js, 1)
js_path.write_text(js, encoding="utf-8")

for name in pages:
    page = root / name
    text = page.read_text(encoding="utf-8")
    if "?v=4" not in text:
        raise SystemExit(name + ": no ?v=4 to bump")
    page.write_text(text.replace("?v=4", "?v=5"), encoding="utf-8")

print("patched", root)
