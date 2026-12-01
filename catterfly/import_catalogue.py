"""
LOCATION: project root (next to convert_to_webp.py)
Usage:    python import_catalogue.py "C:\\path\\to\\Catalogue_pictures"
          (the folder that contains COTTON, COTTON SILK and LINEN)

Finds every CAT-*.png / .jpeg in those folders, converts it to .webp (width capped at 1400px)
and writes it into assets/images/, then checks that all 60 files imageMap.ts needs now exist.
Needs: pip install pillow
"""
import os, re, sys
from PIL import Image

if len(sys.argv) < 2:
    sys.exit('Give the path to the Catalogue_pictures folder, e.g.  python import_catalogue.py "C:\\Users\\me\\Catalogue_pictures"')

SRC = sys.argv[1]
OUT = os.path.join("assets", "images")
MAP = os.path.join("src", "lib", "imageMap.ts")
MAX_W, QUALITY = 1400, 85
os.makedirs(OUT, exist_ok=True)

n = 0
for root, _, files in os.walk(SRC):
    for f in files:
        stem, ext = os.path.splitext(f)
        if not stem.startswith("CAT-") or ext.lower() not in (".png", ".jpg", ".jpeg"):
            continue
        with Image.open(os.path.join(root, f)) as im:
            im = im.convert("RGB")
            if im.width > MAX_W:
                im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
            im.save(os.path.join(OUT, stem + ".webp"), "WEBP", quality=QUALITY, method=6)
        n += 1
print(f"converted {n} catalogue pictures -> {OUT}")

src = open(MAP, encoding="utf-8").read()
paths = re.findall(r"require\('(\.\./\.\./assets/[^']+)'\)", src)
base = os.path.dirname(MAP)
missing = [p for p in paths if not os.path.exists(os.path.normpath(os.path.join(base, p)))]
print(f"{len(paths)} requires in imageMap.ts; missing: {len(missing)}")
for m in missing:
    print("  MISSING", m)
sys.exit(1 if missing else 0)