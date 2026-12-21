"""Builds the web preview of REZ Homes into ./preview/ (served at https://vidmarshdrck.github.io/rez-homes/preview/).

Run it from a checkout of the preview branch, pointing at a checkout of main:
    python3 tools/build_preview.py /path/to/main-checkout

The preview copy turns demo logins on, keeps its browser data apart from the live site (STORAGE_PREFIX "rezpv_"),
and asks search engines not to list it. The live site at the root of main is not touched.
"""
import os, re, shutil, sys

src = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dst = os.path.join(os.path.abspath(sys.argv[1]), "preview")
FILES = ["index.html", "app.js", "data.js", "config.js", "styles.css", "templates.js", "logo.svg"]
DIRS = ["img", "vendor"]

os.makedirs(dst, exist_ok=True)
for f in FILES:
    shutil.copy(os.path.join(src, f), os.path.join(dst, f))
for d in DIRS:
    target = os.path.join(dst, d)
    shutil.copytree(os.path.join(src, d), target, dirs_exist_ok=True)

cfg = open(os.path.join(dst, "config.js")).read()
for old, new in [("DEMO_LOGINS: false", "DEMO_LOGINS: true"), ('STORAGE_PREFIX: "rez_"', 'STORAGE_PREFIX: "rezpv_"')]:
    assert cfg.count(old) == 1, old
    cfg = cfg.replace(old, new)
open(os.path.join(dst, "config.js"), "w").write(cfg)

page = open(os.path.join(dst, "index.html")).read()
page = page.replace("<title>REZ Homes:", '<meta name="robots" content="noindex"><title>Preview · REZ Homes:', 1)
open(os.path.join(dst, "index.html"), "w").write(page)
print("preview built in", dst)
