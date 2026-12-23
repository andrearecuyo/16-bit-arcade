"""Cuts docs/reference/player1.webp into body parts for PLAYER 1's sprite.
Run from the repository root (needs Pillow and numpy): python packages/sprites/scripts/cut-player1.py [preview.png]
Coordinates are pixels of the reference picture. Every pixel is stored with the material it belongs to, so costumes can recolour it."""
import sys
import numpy as np
from PIL import Image, ImageDraw

SRC, OUT, STEP = "docs/reference/player1.webp", "packages/sprites/src/player1art.ts", 2.5
img = np.asarray(Image.open(SRC).convert("RGB")).astype(int).copy()
H, W = img.shape[:2]
MATS = ["ink", "skin", "hair", "top", "trim", "pants", "gloves", "boots", "accent", "white", "mouth"]

PARTS = {
  "head": [(512,254),(562,254),(592,270),(608,293),(620,316),(620,346),(613,362),(607,385),(598,400),(580,408),(566,419),(545,419),(525,410),(508,394),(500,402),(480,412),(458,402),(450,372),(455,335),(468,310),(476,285),(495,264)],
  "hairBack": [(520,280),(476,290),(460,322),(425,346),(414,360),(414,388),(385,405),(374,438),(362,455),(366,485),(382,512),(400,540),(424,560),(446,585),(470,600),(500,585),(520,560),(530,420)],
  "hairFront": [(585,340),(618,362),(642,379),(664,381),(678,398),(678,425),(680,470),(692,500),(688,525),(676,548),(658,560),(640,545),(622,560),(597,562),(588,500),(572,420)],
  "torso": [(508,385),(530,405),(552,418),(572,412),(574,450),(582,470),(596,470),(606,474),(602,492),(596,500),(594,520),(598,545),(594,566),(590,582),(502,582),(498,558),(488,530),(482,520),(462,512),(455,495),(455,440),(468,424),(486,418),(504,410)],
  "armUpper": [(568,425),(584,407),(620,403),(650,416),(694,418),(694,476),(650,472),(632,470),(610,462),(590,466),(572,462)],
  "armLower": [(652,417),(694,417),(734,419),(793,416),(793,482),(694,482),(652,476)],
  "palm": [(784,418),(800,402),(820,382),(842,354),(864,352),(864,378),(852,392),(880,384),(888,388),(888,402),(860,418),(842,427),(834,442),(828,455),(844,466),(847,494),(822,494),(815,482),(784,482)],
  "fist": [(366,452),(380,442),(414,440),(424,450),(425,482),(414,490),(412,514),(376,516),(370,496)],
  "guardArm": [(362,452),(378,440),(416,440),(426,450),(426,484),(436,500),(444,480),(454,482),(458,505),(470,518),(468,545),(456,566),(440,578),(420,576),(404,560),(384,540),(368,520),(362,490)],
  "thighBack": [(560,585),(500,590),(480,582),(462,592),(428,602),(396,622),(364,656),(348,694),(302,732),(288,762),(310,800),(370,818),(410,800),(440,772),(476,752),(520,720),(570,704),(592,640)],
  "shinBack": [(344,700),(302,730),(263,775),(263,802),(266,812),(246,846),(300,886),(325,870),(355,875),(372,860),(396,832),(416,800),(444,766),(424,720),(384,700)],
  "shoeBack": [(234,850),(250,838),(286,838),(302,850),(303,876),(295,890),(294,944),(285,947),(196,947),(196,905),(216,882),(234,870)],
  "thighFront": [(600,580),(636,568),(662,602),(716,618),(742,642),(740,688),(768,714),(800,745),(822,778),(804,812),(750,832),(696,826),(655,790),(636,775),(604,752),(588,704),(580,640)],
  "shinFront": [(704,684),(772,712),(815,764),(845,790),(862,825),(866,846),(862,864),(830,880),(806,872),(778,862),(752,875),(724,875),(706,850),(690,822),(664,792),(652,742)],
  "shoeFront": [(824,878),(850,868),(854,850),(868,834),(890,840),(902,860),(912,880),(932,896),(946,912),(958,926),(958,950),(836,950),(836,900)],
  "pelvis": [(476,580),(504,566),(560,572),(592,568),(612,552),(636,564),(650,596),(652,640),(640,700),(610,748),(596,740),(560,706),(520,712),(494,690),(476,640)],
  "tail": [(574,586),(600,586),(608,640),(616,700),(612,735),(592,762),(570,772),(568,700),(570,630)],
}
HAIR, LEGS = {"head", "hairBack", "hairFront"}, {"thighBack", "shinBack", "thighFront", "shinFront", "pelvis", "tail"}

def is_red(c): return c[0] > 95 and c[1] < c[0] * 0.5 and c[2] < c[0] * 0.5
def is_skin(c): return c[0] > 120 and c[0] - c[2] > 45 and c[1] > c[0] * 0.36
def material(name, c, x, y):
    hi, lo = max(c), min(c)
    if name == "head":
        if 535 < x < 578 and 386 < y < 412 and (is_red(c) or (c[0] > 45 and c[1] < 30)): return "mouth"
        face = x > 505 and y > 312
        if face and lo > 165 and 345 < y < 366: return "white"
        if face and (is_skin(c) or (c[0] > 70 and c[0] - c[2] > 32)): return "skin"
        return "ink" if hi < 14 else "hair"
    if name in HAIR: return "ink" if hi < 14 else "hair"
    if name == "torso":
        if 474 < x < 536 and 464 < y < 520 and is_red(c): return "trim"
        if c[0] - c[2] > 36 and c[0] > 66: return "accent" if y > 566 else "skin"
        return "ink" if hi < 14 else "pants" if y > 562 else "top"
    if name in ("armUpper", "armLower", "palm", "fist", "guardArm"):
        if c[0] - c[2] > 36 and c[0] > 60 and not (738 < x < 788): return "skin"
        band = 738 < x < 790 or (name in ("fist", "guardArm") and y > 496)
        return "gloves" if band and hi >= 14 else "ink"
    if name.startswith("shoe"):
        if lo > 95: return "white"
        return "boots" if c[0] > 60 and c[0] - c[2] > 36 else "ink"
    if c[0] > 85 and c[0] - c[2] > 60: return "trim" if name.startswith("shin") else "accent"
    return "ink" if hi < 14 else "pants"

def background(name, c):
    """Colours that cannot belong to the part: scenery that shows at the edges and between strands of hair."""
    r, g, b = c
    if name == "head": return r > 90 and b > g * 0.85
    if name == "palm": return b > 40 and b > g * 1.15
    if name in HAIR: return b > 62 and b > g * 1.35 or (max(c) > 105 and not is_skin(c) and name != "head")
    if name in LEGS: return max(c) > 120 and not is_red(c) or (b > 95)
    if name.startswith("shoe"): return False
    return b > 80 and b > g * 1.25 and b > r * 0.75

def cut(name, poly):
    m = Image.new("1", (W, H)); ImageDraw.Draw(m).polygon(poly, fill=1); m = np.asarray(m).copy()
    x0, y0 = min(p[0] for p in poly), min(p[1] for p in poly); x1, y1 = max(p[0] for p in poly) + 1, max(p[1] for p in poly) + 1
    art = img
    if name in ("hairBack", "hairFront"):  # hair continues behind the arm and body: fill those places with hair from close by
        art = img.copy()
        for y in range(y0, y1):
            for x in range(x0, x1):
                c = img[y, x]
                if m[y, x] and (is_skin(c) or (c[0] - c[2] > 24 and c[0] > 45)):
                    s = img[334 + y % 60, 455 + (x + y // 4) % 42]; art[y, x] = s if max(s) < 80 and s[0] - s[2] < 14 else (22, 18, 24)
    if name in ("pelvis", "thighFront"):  # the hanging end of the sash is a part of its own: trousers underneath
        art = img.copy()
        for y in range(622, y1):
            for x in range(566, 618):
                if is_red(img[y, x]) or max(img[y, x]) < 14: art[y, x] = img[650 + y % 50, 620 + x % 18] * 7 // 10
    def edge(depth):
        for _ in range(depth):
            pad = np.pad(m, 1); near = ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]) & m
            for y, x in zip(*np.nonzero(near)):
                if background(name, art[y, x]): m[y, x] = False
    if name in ("hairBack", "hairFront"):
        for y in range(y0, y1):
            for x in range(x0, x1):
                if m[y, x] and background(name, art[y, x]): m[y, x] = False
    else: edge(12)
    if name.startswith("shoe") or name.startswith("shin"):  # floor boards at the rim: peel brown until the black outline
        for _ in range(14):
            pad = np.pad(m, 1); near = ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]) & m
            for y, x in zip(*np.nonzero(near)):
                c = art[y, x]
                if c[0] > 60 and c[1] > c[0] * 0.42 and c[0] - c[2] > 22 and min(c) < 95: m[y, x] = False
    w, h = int((x1 - x0) / STEP), int((y1 - y0) / STEP); cells = []
    for j in range(h):
        for i in range(w):
            X, Y = int(x0 + (i + 0.5) * STEP), int(y0 + (j + 0.5) * STEP)
            if not m[Y, X]: cells.append(None); continue
            c = art[Y, X]; cells.append((material(name, c, X, Y), tuple(int(v) for v in c)))
    return x0, y0, w, h, cells

cuts = {n: cut(n, p) for n, p in PARTS.items()}
hurt = img.copy()  # second head: eyes squeezed shut
for (a, b, c, d) in ((517, 346, 556, 364), (572, 346, 588, 364)): hurt[b:d, a:c] = (244, 160, 104)
for x in range(520, 554): hurt[354 + abs(x - 537) // 5:359 + abs(x - 537) // 5, x] = (12, 6, 10)
for x in range(574, 588): hurt[354 + abs(x - 580) // 4:359 + abs(x - 580) // 4, x] = (12, 6, 10)
keep, img = img, hurt; cuts["headHurt"] = cut("head", PARTS["head"]); img = keep

# Palette: a few colours per material.
palette = []; index = {}
for mat in MATS:
    px = np.array([c[1] for _, _, _, _, cells in cuts.values() for c in cells if c and c[0] == mat], float)
    if not len(px): continue
    k = {"ink": 1, "skin": 9, "hair": 7, "pants": 8, "accent": 6, "trim": 5, "boots": 5, "white": 4, "mouth": 3}.get(mat, 5)
    lum = px @ [0.3, 0.59, 0.11]; cen = px[np.argsort(lum)[np.linspace(0, len(px) - 1, k).astype(int)]]
    for _ in range(24):
        near = ((px[:, None] - cen[None]) ** 2).sum(2).argmin(1); cen = np.array([px[near == i].mean(0) if (near == i).any() else cen[i] for i in range(len(cen))])
    base = len(palette); index[mat] = (base, cen)
    palette += [(mat, "#%02x%02x%02x" % tuple(int(round(v)) for v in c)) for c in cen]
CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-/:;<=>?@[]^_{|}~"
assert len(palette) <= len(CH), len(palette)
def pack(cells):
    s = "".join("." if c is None else CH[index[c[0]][0] + int(((index[c[0]][1] - np.array(c[1])) ** 2).sum(1).argmin())] for c in cells); out = ""; i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]: j += 1
        out += s[i] + (str(j - i) if j - i > 1 else ""); i = j
    return out
with open(OUT, "w", encoding="utf8", newline="\n") as f:
    f.write("// Generated by scripts/cut-player1.py from docs/reference/player1.webp. Do not edit by hand.\n")
    f.write(f"export const STEP = {STEP};\nexport const KEYS = {CH[:len(palette)]!r};\n".replace("'", '"'))
    f.write("export const PALETTE: [material: string, color: string][] = [" + ", ".join(f'["{m}", "{c}"]' for m, c in palette) + "];\n")
    f.write("/** x, y in the picture, width and height in cells, then run-length coded palette keys. */\nexport const PARTS = {\n")
    for n, (x, y, w, h, cells) in cuts.items(): f.write(f'  {n}: [{x}, {y}, {w}, {h}, "{pack(cells)}"],\n')
    f.write("} as const satisfies Record<string, readonly [number, number, number, number, string]>;\n")
if len(sys.argv) > 1:
    sheet = Image.new("RGB", (1300, 1000), (70, 160, 90)); x = y = row = 0
    for n, (_, _, w, h, cells) in cuts.items():
        k = 3
        if x + w * k > 1300: x, y, row = 0, y + row + 8, 0
        t = Image.new("RGB", (w, h), (70, 160, 90)); t.putdata([(70, 160, 90) if c is None else c[1] for c in cells]); sheet.paste(t.resize((w * k, h * k), 0), (x, y)); x += w * k + 8; row = max(row, h * k)
    sheet.save(sys.argv[1])
print(len(palette), "colours")

# The fireball: 0 empty, 1-3 shades of its colour, 4-5 the hot core. The game tints 1-3 with the fighter's energy colour.
FX, FY, FW, FH, FS = 836, 344, 66, 43, 5
rows = []
for j in range(FH):
    row = ""
    for i in range(FW):
        c = np.median(img[FY + j * FS:FY + (j + 1) * FS, FX + i * FS:FX + (i + 1) * FS].reshape(-1, 3), axis=0); r, g, b = c
        inside = ((i - 38) / 27) ** 2 + ((j - 21) / 21.5) ** 2 < 1 or i < 38
        flame = inside and r > 135 and (r > g * 1.25 or (r > 210 and g > 150)) and not (i < 9 and j < 12)
        row += "0" if not flame else "5" if g > 190 else "4" if g > 140 else "3" if g > 85 else "2" if r > 200 else "1"
    rows.append(row)
# Loose petals of the background: keep only the largest connected flame and sparks close to it.
seen = set(); best = []
for j in range(FH):
    for i in range(FW):
        if rows[j][i] == "0" or (i, j) in seen: continue
        q = [(i, j)]; seen.add((i, j))
        for x, y in q:
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    n = (x + a, y + b)
                    if 0 <= n[0] < FW and 0 <= n[1] < FH and n not in seen and rows[n[1]][n[0]] != "0": seen.add(n); q.append(n)
        if len(q) > len(best): best = q
keepers = set(best); rows = ["".join(v if (i, j) in keepers else "0" for i, v in enumerate(row)) for j, row in enumerate(rows)]
# Gaps closed in by flame belong to it.
out, q = {(0, 0)}, [(0, 0)]
for x, y in q:
    for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
        if 0 <= n[0] < FW and 0 <= n[1] < FH and n not in out and rows[n[1]][n[0]] == "0": out.add(n); q.append(n)
rows = ["".join("4" if v == "0" and (i, j) not in out else v for i, v in enumerate(row)) for j, row in enumerate(rows)]
with open(OUT, "a", encoding="utf8", newline="\n") as f: f.write("export const FLAME = [\n" + "".join(f'  "{r}",\n' for r in rows) + "];\n")
print("\n".join(r.replace("0", " ") for r in rows))
