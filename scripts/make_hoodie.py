import sys, random, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB"); W, H = im.size
S = 3  # supersample
def P(pts): return [(x*S, y*S) for x, y in pts]
# body silhouette (a bit bigger than the suit) and neckline
body = [(34,640),(44,540),(62,488),(108,458),(176,432),(210,402),(240,438),(270,448),(306,432),(336,372),(372,392),(430,425),(498,458),(538,500),(554,560),(562,640)]
L = Image.new("L", (W*S, H*S), 0); d = ImageDraw.Draw(L); d.polygon(P(body), fill=255)
body_mask = L.resize((W, H), Image.LANCZOS)
# fabric: crimson with vertical shading + noise
fab = Image.new("RGB", (W, H)); px = fab.load(); random.seed(4)
for y in range(H):
    for x in range(W):
        t = (x - 300) / 300; shade = 1 - 0.28 * t*t - 0.10 * max(0, (y - 450) / 190)
        n = random.uniform(-6, 6)
        px[x, y] = (max(0,min(255,int(165*shade+n))), max(0,min(255,int(28*shade+n*0.3))), max(0,min(255,int(48*shade+n*0.4))))
# folds
F = Image.new("L", (W, H), 0); fd = ImageDraw.Draw(F)
for a, b in [((110,640),(170,500)), ((470,640),(420,505)), ((70,560),(130,470)), ((520,560),(470,470))]:
    fd.line([a, b], fill=90, width=14)
F = F.filter(ImageFilter.GaussianBlur(9)); fab = Image.composite(Image.new("RGB",(W,H),(70,8,18)), fab, F)
# hood: a thick rolled collar around the neckline
hood = Image.new("L", (W*S, H*S), 0); hd = ImageDraw.Draw(hood)
outer = [(150,452),(168,412),(190,392),(204,384),(232,412),(270,428),(312,408),(330,372),(348,364),(392,392),(420,440),(372,478),(300,488),(236,488),(180,478)]
inner = [(186,396),(214,370),(262,356),(304,354),(330,368),(331,382),(329,430),(316,452),(272,462),(226,455),(200,440),(186,414)]
hd.polygon(P(outer), fill=255); hd.polygon(P(inner), fill=0)
hood = hood.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1))
hoodcol = Image.new("RGB", (W, H), (128, 18, 36))
fab = Image.composite(hoodcol, fab, hood)
# hood inner shadow line
sh = Image.new("L", (W*S, H*S), 0); sd = ImageDraw.Draw(sh); sd.line(P(inner + [inner[0]]), fill=170, width=7*S)
sh = sh.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(4))
fab = Image.composite(Image.new("RGB",(W,H),(60,6,16)), fab, sh)
# drawstrings
cords = Image.new("RGBA", (W*S, H*S), (0,0,0,0)); cd = ImageDraw.Draw(cords)
for x0, x1 in [(252, 246), (292, 300)]:
    cd.line(P([(x0,466),(x0-1,500),(x1,528)]), fill=(245,240,235,255), width=6*S, joint="curve")
    cd.rounded_rectangle(P([(x1-5,526),(x1+5,548)]), radius=3*S, fill=(235,232,228,255))
cords = cords.resize((W, H), Image.LANCZOS)
fab.paste(cords, (0, 0), cords)
# HARVARD across the chest
font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf", 58*S)
T = Image.new("L", (W*S, H*S), 0); td = ImageDraw.Draw(T)
word = "HARVARD"; widths = [td.textlength(c, font=font) for c in word]; total = sum(widths) + 6*S*(len(word)-1)
cx, cy, R = 290*S, 1210*S, 600*S  # arc centre far below: gentle arch
x = cx - total/2
for c, w in zip(word, widths):
    mid = x + w/2; ang = math.asin((mid - cx) / R)
    g = Image.new("L", (int(w)+20*S, 80*S), 0); ImageDraw.Draw(g).text((10*S, 0), c, font=font, fill=255)
    g = g.rotate(-math.degrees(ang), resample=Image.BICUBIC, expand=True)
    gx = cx + R*math.sin(ang) - g.width/2; gy = cy - R*math.cos(ang) - g.height/2
    T.paste(255, (int(gx), int(gy)), g); x += w + 6*S
T = T.resize((W, H), Image.LANCZOS)
fab = Image.composite(Image.new("RGB",(W,H),(250,246,240)), fab, T)
OM = Image.new("L", (W*S, H*S), 0); od = ImageDraw.Draw(OM); od.polygon(P(body), fill=255); od.polygon(P(outer), fill=255); od.polygon(P(inner), fill=0)
OM = OM.resize((W, H), Image.LANCZOS)
out_im = Image.composite(fab, im, OM)
out_im.save(out, quality=90)
