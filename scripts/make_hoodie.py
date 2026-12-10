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
# no thin strip of hood up the left side of the face
clip = Image.new("L", (W, H), 255); ImageDraw.Draw(clip).rectangle([0, 0, 214, 372], fill=0)
lm = ImageChops.multiply(lm, clip.filter(ImageFilter.GaussianBlur(4)))
# hood seen from the front: a soft, symmetric roll either side of the neck, topping
# out around chin height (it doesn't stand up behind the head)
def top(x):
    neckroll = 352 + 0.0029 * (x - 266) ** 2
    # sloping shoulders, a touch above the suit's so the hoodie still covers it
    sh = 395 + (x - 360) * 0.37 if x > 360 else 400 + (172 - x) * 0.42 if x < 172 else 0
    return min(neckroll, max(sh, 352)) if sh else neckroll
roll = Image.new("L", (W, H), 0); rd = ImageDraw.Draw(roll)
for x in range(W): rd.line([(x, int(top(x))), (x, H)], fill=255)
lm = ImageChops.multiply(lm, roll.filter(ImageFilter.GaussianBlur(2.5)))
# shade the roll: a soft fold line just under its top edge, lighter crest above it
fold = Image.new("L", (W, H), 0); fd2 = ImageDraw.Draw(fold)
for side in ((150, 222), (312, 420)):
    pts = [(x, top(x) + 15) for x in range(side[0], side[1])]
    fd2.line(pts, fill=150, width=7)
fold = fold.filter(ImageFilter.GaussianBlur(5))
layer = Image.composite(Image.new("RGB", (W, H), (58, 6, 16)), layer, fold)
crest = Image.new("L", (W, H), 0); cd2 = ImageDraw.Draw(crest)
for side in ((150, 222), (312, 420)):
    cd2.line([(x, top(x) + 4) for x in range(side[0], side[1])], fill=70, width=4)
crest = crest.filter(ImageFilter.GaussianBlur(3))
layer = Image.composite(Image.new("RGB", (W, H), (196, 70, 88)), layer, crest)
S = 3
def poly(pts, blur):
    mk = Image.new("L", (W*S, H*S), 0); ImageDraw.Draw(mk).polygon([(x*S, y*S) for x, y in pts], fill=255)
    return mk.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))
out = base.copy()
# 1) inside of the hood: deep maroon shadow, darkest just under the chin
opening = [(196,380),(300,352),(348,346),(356,420),(310,462),(266,472),(226,462),(200,428)]
shadow = Image.new("RGB", (W, H)); sd = ImageDraw.Draw(shadow)
for y in range(H):
    u = min(1, max(0, (y - 380) / 90)); sd.line([(0, y), (W, y)], fill=(int(38 + 52 * u), int(6 + 8 * u), int(14 + 12 * u)))
out = Image.composite(shadow, out, poly(opening, 2))
# 2) Daniel's neck, disappearing into the shadow at the bottom
neck = [(221,378),(318,370),(316,432),(298,458),(266,466),(234,458),(219,432)]
nm = poly(neck, 1.5)
fade = Image.new("L", (W, H), 255); fdd = ImageDraw.Draw(fade)
for y in range(H): fdd.line([(0, y), (W, y)], fill=255 if y < 425 else 0 if y > 462 else int(255 * (462 - y) / 37))
out = Image.composite(base, out, ImageChops.multiply(nm, fade))
# 3) the hoodie itself, wrapping the neck
out = Image.composite(layer, out, lm)
# 4) face on top (down to the chin, which sits in front of the hood)
head = [(150,300),(140,200),(170,130),(255,100),(345,125),(380,200),(372,300),(362,322),(345,350),(322,378),(300,398),(266,406),(232,398),(206,384),(178,352),(160,330)]
out = Image.composite(base, out, poly(head, 1.5))
out.save(sys.argv[3], quality=90)
