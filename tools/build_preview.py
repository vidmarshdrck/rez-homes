"""Builds the web preview of REZ Homes into ./preview/ (served at https://vidmarshdrck.github.io/rez-homes/preview/).

Run it from a checkout of the preview branch, pointing at a checkout of main:
    python3 tools/build_preview.py /path/to/main-checkout

The preview copy turns demo logins on, keeps its browser data apart from the live site (STORAGE_PREFIX "rezpv_"),
and asks search engines not to list it. The live site at the root of main is not touched.
"""
import os, re, shutil, sys

src = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dst = os.path.join(os.path.abspath(sys.argv[1]), "preview")
FILES = ["index.html", "app.js", "data.js", "config.js", "styles.css", "templates.js", "logo.svg", "shared-db.js"]
DIRS = ["img", "vendor"]

os.makedirs(dst, exist_ok=True)
for f in FILES:
    shutil.copy(os.path.join(src, f), os.path.join(dst, f))
for d in DIRS:
    target = os.path.join(dst, d)
    shutil.copytree(os.path.join(src, d), target, dirs_exist_ok=True)

cfg = open(os.path.join(dst, "config.js")).read()
# The preview keeps its data in the shared Supabase database "rez-homes" (one row per record in rez_rows).
# The anon key is public by design: only the four demo accounts can read or change rows.
SHARED = ('SHARED_DB: { url: "https://vqqiphmgwuktbmhnxyxc.supabase.co", ref: "vqqiphmgwuktbmhnxyxc", '
          'key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxcWlwaG1nd3VrdGJtaG54eXhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwMDAyOTksImV4cCI6MjExMzU3NjI5OX0.lkXH76qo6_coaK_0VQThIXjZ1Vbds0UzsNvg2HGLo7Q" },')
for old, new in [("DEMO_LOGINS: false", "DEMO_LOGINS: true"), ('STORAGE_PREFIX: "rez_"', 'STORAGE_PREFIX: "rezpv_"'), ("SHARED_DB: null,", SHARED)]:
    assert cfg.count(old) == 1, old
    cfg = cfg.replace(old, new)
open(os.path.join(dst, "config.js"), "w").write(cfg)

page = open(os.path.join(dst, "index.html")).read()
m = re.search(r'<script src="data\.js(\?v=\d+)?"></script>', page)
assert m, "data.js tag"
page = page.replace(m.group(0), '<script src="shared-db.js%s"></script>' % (m.group(1) or "") + m.group(0), 1)
page = page.replace("<title>REZ Homes:", '<meta name="robots" content="noindex"><title>Preview · REZ Homes:', 1)
open(os.path.join(dst, "index.html"), "w").write(page)
print("preview built in", dst)
