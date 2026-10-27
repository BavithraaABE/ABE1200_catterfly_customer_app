"""Run from project root. Fixes the V_Neck / V neck case-collision on Windows."""
import os
from PIL import Image

D = os.path.join("assets", "images")
MAP = os.path.join("src", "lib", "imageMap.ts")

def conv(src_name, dst_name):
    with Image.open(os.path.join(D, src_name)) as im:
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        im.save(os.path.join(D, dst_name), "WEBP", quality=85, method=6)

# remove the clashed output(s) so nothing stale remains
for f in os.listdir(D):
    if f.lower() == "v_neck.webp":
        os.remove(os.path.join(D, f))

conv("V_Neck.png", "V_Neck.webp")          # keeps existing mapping
conv("V neck.png", "V_neck_lower.webp")    # new unique name

s = open(MAP, encoding="utf-8").read()
old = "\"V neck.png\": require('../../assets/images/V_neck.webp')"
new = "\"V neck.png\": require('../../assets/images/V_neck_lower.webp')"
if old in s:
    open(MAP, "w", encoding="utf-8").write(s.replace(old, new))
    print("imageMap.ts updated")
else:
    print("already patched or line not found")
print("done")