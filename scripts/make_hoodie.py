# Put the real Harvard hoodie (from a product photo) on Daniel's headshot.
# usage: composite.py headshot.jpg hoodie.webp out.jpg
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
base = Image.open(sys.argv[1]).convert("RGB"); W, H = base.size
src = Image.open(sys.argv[2]).convert("RGB"); SW, SH = src.size
# 1) hoodie mask from colour: maroon fabric, plus everything it encloses (letters, crest)
r, g, b = [c.point(lambda v: v) for c in src.split()]
px = src.load(); m = Image.new("L", src.size, 0); mp = m.load()
for y in range(SH):
    for x in range(SW):
        R, G, B = px[x, y]
        if R > 55 and R > 2.0 * G and R > 1.45 * B: mp[x, y] = 255
m = m.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
ff = m.copy(); ImageDraw.floodfill(ff, (2, 2), 128, thresh=0)
hood = ff.point(lambda v: 0 if v == 128 else 255)
hood = hood.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
# 2) scale/position: model's hood V (685,730) -> Daniel's neck base; model shoulders ~700px wide
s = float(sys.argv[4]) if len(sys.argv) > 4 else 0.77
ax, ay = (685, 730); tx, ty = (266, int(sys.argv[5]) if len(sys.argv) > 5 else 412)
sw, sh = int(SW * s), int(SH * s)
srcS = src.resize((sw, sh), Image.LANCZOS); hoodS = hood.resize((sw, sh), Image.LANCZOS)
ox, oy = int(tx - ax * s), int(ty - ay * s)
layer = Image.new("RGB", (W, H)); lm = Image.new("L", (W, H), 0)
layer.paste(srcS, (ox, oy)); lm.paste(hoodS, (ox, oy))
# keep the hood low: it only shows around the neck, not beside the ears
fade = Image.new("L", (W, H), 0); fd = ImageDraw.Draw(fade)
for y in range(H): fd.line([(0, y), (W, y)], fill=0 if y < 215 else 255)
lm = ImageChops.multiply(lm, fade)
out = Image.composite(layer, base, lm)
# 3) Daniel's own head and neck back on top (from the same photo, so edges stay clean)
S = 3
head = [(150,300),(140,200),(170,130),(255,100),(345,125),(380,200),(372,300),(362,322),(345,350),(320,378),(316,400),(320,436),(300,446),(266,450),(232,446),(218,436),(222,398),(205,385),(178,352),(160,330)]
hm = Image.new("L", (W*S, H*S), 0); ImageDraw.Draw(hm).polygon([(x*S, y*S) for x, y in head], fill=255)
hm = hm.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.5))
out = Image.composite(base, out, hm)
out.save(sys.argv[3], quality=90)
