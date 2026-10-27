"""
Run from project root:  python convert_to_webp.py
Converts assets/images/*.png|jpg -> .webp (spaces -> underscores),
then verifies every require() in src/lib/imageMap.ts resolves.
Needs: pip install pillow
"""
import os, re, sys
from PIL import Image

IMG_DIR = os.path.join("assets", "images")
MAP_FILE = os.path.join("src", "lib", "imageMap.ts")
QUALITY = 85
DELETE_ORIGINALS = False  # set True once you've confirmed the app bundles

# prefer files that already use underscores when two names collide
files = sorted(os.listdir(IMG_DIR), key=lambda f: (" " in f, f))
done = set()
for f in files:
    stem, ext = os.path.splitext(f)
    if ext.lower() not in (".png", ".jpg", ".jpeg"):
        continue
    out = stem.replace(" ", "_") + ".webp"
    if out in done:
        print(f"skip (name collision): {f}")
        continue
    done.add(out)
    dst = os.path.join(IMG_DIR, out)
    with Image.open(os.path.join(IMG_DIR, f)) as im:
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        im.save(dst, "WEBP", quality=QUALITY, method=6)
    if DELETE_ORIGINALS:
        os.remove(os.path.join(IMG_DIR, f))

# verify imageMap
src = open(MAP_FILE, encoding="utf-8").read()
paths = re.findall(r"require\('(\.\./\.\./assets/[^']+)'\)", src)
base = os.path.dirname(MAP_FILE)
missing = [p for p in paths if not os.path.exists(os.path.normpath(os.path.join(base, p)))]
print(f"converted {len(done)} files; {len(paths)} requires; missing: {len(missing)}")
for m in missing:
    print("  MISSING", m)
sys.exit(1 if missing else 0)