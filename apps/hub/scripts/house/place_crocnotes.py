"""The paper island of CrocNotes.

Terraces of ruled sheets: the blue lines run like contour lines, one red margin line climbs over every step.
A pond of ink on the top sheet falls down the steps into the canal. The crocodile writes with a brush as long as a boat pole.
"""
from shore import *
from croc import croc

WIDE = CAM == "wide"
N, STEP, LOW = 6, 0.28, 0.22
# Centre and radii of the lowest and of the top sheet
RIM = ((4.9, 4.2, 4.9, 4.0), (5.4, 7.0, 2.9, 1.9)) if WIDE else ((3.6, 4.8, 4.4, 4.0), (3.9, 7.2, 2.7, 1.8))
POND = (5.3, 5.95) if WIDE else (3.9, 6.25)
FALL, MARGIN, RULER = -84, -150, -108
KEYS = ("kanban", "kwl", "swot", "week", "mind", "time", "venn")

teak, dark, pine = wood(*WALNUT), wood("#2c1a10", "#5a3820"), wood(*PINE)
paper, cream = paint("#f4ecd8", 0.8), paint("#e0d3b3", 0.85)
blue, red, rope = paint("#6f9cc9", 0.6), paint("#c23f2c", 0.45), paint("#b79a68", 0.9)
ink, gold, bamboo = paint("#0a0c0f", 0.04, coat=1.0), paint("#c9973f", 0.3, 1.0), paint("#c39a52", 0.45, coat=0.3)
MARK = [paint(c, 0.7) for c in ("#ffd93b", "#9bdc80", "#ffa3c2")]
COVER = [paint(c, 0.5, coat=0.3) for c in ("#8f2f22", "#1f5c4a", "#23456e", "#b8862b")]
LAMP = glow("#ffb765", 1.5 if LAMPS_ON else 0.35)

def rim(i, a, k=1.0):
    """Point on the edge of sheet i; angle in degrees, -90 = towards the viewer."""
    cx, cy, rx, ry = (p + (q - p) * i / (N - 1) for p, q in zip(*RIM))
    w = math.radians(a)
    k *= 1 + 0.035 * sin(3 * w + 0.7) + 0.025 * sin(5 * w + 1.9) + 0.012 * sin(11 * w + i)
    return Vector((cx + rx * k * cos(w), cy + ry * k * sin(w), LOW + STEP * i))

def tread(i, a, t, up=0.006):
    p, q = rim(i, a), rim(i + 1, a)
    return Vector((p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + up))

def ground(x, y):
    """Height of the highest sheet under a point."""
    for i in reversed(range(N)):
        cx, cy, rx, ry = (p + (q - p) * i / (N - 1) for p, q in zip(*RIM))
        if math.hypot((x - cx) / rx, (y - cy) / ry) < 0.95:
            return LOW + STEP * i
    return -0.03

def island():
    for i in range(N):
        sheets = 8 if i == 0 else 4
        for s in range(sheets):
            mat = MARK[(i + 1) % 3] if s == sheets - 3 else (cream, paper)[s % 2]
            line = [rim(i, a, 1 + 0.007 * sin(i * 5 + s * 2.4)) for a in range(0, 360, 4)]
            poly([(p.x, -p.y) for p in line], 0.064, mat, 0, 0, LOW + STEP * i - 0.07 * (sheets - s) + 0.006, lean=90)
    for i in range(N - 1):
        for t in (0.3, 0.64):
            tube([tread(i, a, t) for a in range(168, 373, 5)], 0.011, blue)
    for i, a, b, m in ((0, -134, -114, 0), (2, -56, -34, 2), (3, -142, -116, 1)):
        web([[tread(i, w, t, 0.004) for t in (0.36, 0.58)] for w in range(a, b + 1, 3)], MARK[m])
    line = []
    for i in range(N):
        p = rim(i, MARGIN, 1.006)
        line += [(p.x, p.y, p.z - STEP + 0.01), (p.x, p.y, p.z + 0.008)]
    tube(line, 0.015, red, smooth=False)

def pond():
    x, y = POND
    z = LOW + STEP * (N - 1)
    bank = [(1.25 * cos(w) * (1 + 0.08 * sin(3 * w)), 0.52 * sin(w) * (1 + 0.1 * sin(2 * w + 1))) for w in (i * math.tau / 48 for i in range(48))]
    poly([(u, -v) for u, v in bank], 0.02, ink, x, y, z, lean=90)
    tube([(x + u, y + v, z + 0.012) for u, v in bank + bank[:1]], 0.03, cream)
    a, end, up = Vector((x + 0.3, y - 0.42, z + 0.024)), rim(0, FALL, 1.12), Vector((0, 0, 1))
    d = Vector((end.x - a.x, end.y - a.y, 0)).normalized()
    n, path = Vector((-d.y, d.x, 0)), [a]
    for i in reversed(range(N)):
        p = rim(i, FALL)
        low = p.z - STEP if i else -0.05
        path += [p - d * 0.08 + up * 0.02, p + d * 0.02 + up * 0.01]
        path += [Vector((q.x, q.y, h)) for q, h in ((p + d * 0.05, p.z - 0.07), (p + d * 0.055, low + 0.06), (p + d * 0.11, low + 0.02))]
    web([[p + n * u * (0.27 + 0.08 * sin(j * 1.3)) - up * 0.012 * u * u for u in (-1, -0.6, 0, 0.6, 1)] for j, p in enumerate(path)], ink)
    old, foot = set(bpy.data.objects), rim(0, FALL, 1.04)
    for r in (0.34, 0.6, 0.92):
        ring(r, 0.012, ink, foot.x, foot.y - 0.15, -0.025, lean=90)
    SPOTS["x-ink"] = set(bpy.data.objects) - old

def pencil(x, y, h, mat):
    cyl(0.085, h + 0.6, mat, x, y, -0.6, seg=6)
    cyl(0.085, 0.24, pine, x, y, h, r2=0.028, seg=6)
    cyl(0.028, 0.08, ink, x, y, h + 0.24, r2=0.004, seg=6)

def fence():
    """Pencils as mooring posts and a ruler as landing."""
    posts = []
    for j, a in enumerate((-163, -142, -122, -96, -66, -42, -18)):
        p, h = rim(0, a, 1.05), 0.55 + 0.12 * (j % 3)
        pencil(p.x, p.y, h, (COVER[0], COVER[3], COVER[1], COVER[2])[j % 4])
        posts.append(Vector((p.x, p.y, h - 0.08)))
    for a, b in ((0, 1), (1, 2), (4, 5), (5, 6)):
        tube([posts[a], (posts[a] + posts[b]) / 2 - Vector((0, 0, 0.16)), posts[b]], 0.014, rope)
    p = rim(0, RULER)
    with at(p.x, p.y + 0.3, LOW + 0.008, turn=-6):
        box(0.64, 2.3, 0.045, COVER[3], 0, -1.05, 0, r=0.008)
        for i in range(23):
            w = 0.14 if i % 5 else 0.26
            box(w, 0.012, 0.003, ink, -0.32 + w / 2, -2.15 + i * 0.1, 0.045)
        for i in range(4):
            words(str(i + 1), 0.17, ink, 0.12, -2.1 + i * 0.5, 0.047, deep=0.002, lean=-90)
        for s in (-1, 1):
            pencil(s * 0.42, -2.0, 0.3, COVER[1])

def beret():
    lathe([(0, 0.17), (0.2, 0.165), (0.34, 0.11), (0.37, 0.05), (0.27, 0.0), (0, 0.0)], red, 0.03, 0.04, 0.2, lean=-8, roll=6)
    cyl(0.014, 0.06, red, 0.03, 0.06, 0.365)

def writing():
    x, y, turn, w = (2.1, 2.5, 5, 2.8) if WIDE else (1.35, 2.7, 8, 2.3)
    h, base = w * 9 / 14, ground(x, y - 0.35)
    with spot("write", x, y, turn, base):
        for s in (-1, 1):
            tube([(s * w * 0.44, 0.04, -0.4), (s * w * 0.3, 0.54, h + 0.62)], 0.045, teak, smooth=False)
        box(w + 0.3, 0.16, 0.07, teak, 0, -0.1, 0.2)
        with at(0, -0.06, 0.28, lean=-9):
            box(w + 0.12, 0.05, h + 0.12, dark, 0, 0.05, -0.06, r=0.015)
            picture(label("crocnotes-page"), w, h, emit=0.28 if LAMPS_ON else 0)
        tip = Vector((w * 0.425, -0.04, 0.28 + h * 0.2))
        end = tip + Vector((2.75, -0.5, 2.15)) * (1 if WIDE else 0.85)
        c, a, k = Vector((w / 2 + 0.78, 0.3, ground(x + w / 2 + 0.78, y + 0.3) - base)), -12, 1.25 if WIDE else 1.1
        own = (Matrix.Translation(c) @ Matrix.Rotation(math.radians(a), 4, "Z") @ Matrix.Scale(k, 4)).inverted()
        with at(*c, turn=a, size=k):
            croc(left=tuple(own @ tip.lerp(end, 0.24)), right=tuple(own @ tip.lerp(end, 0.5)), look=-14, nod=4, swing=1, wear=beret)
        tube([tip.lerp(end, 0.13), end], 0.036, bamboo)
        tube([tip.lerp(end, t) for t in (0, 0.03, 0.07, 0.11, 0.135)], 0.1, ink, ends=[0.05, 0.6, 1, 0.9, 0.55])
        tube([tip.lerp(end, 0.13), tip.lerp(end, 0.165)], 0.055, brass())

def screen():
    """Folding screen, one panel for each layout of the app."""
    x, y, w = (3.3, 7.2, 1.0) if WIDE else (1.9, 7.5, 0.78)
    h = w * 72 / 55
    with spot("template", x, y, 0, LOW + STEP * (N - 1)):
        px, py = -3.12 * w, 0.0
        for i, key in enumerate(KEYS):
            old, t = set(bpy.data.objects), 27 if i % 2 else -27
            with at(px, py, 0.34, turn=t):
                box(w, 0.05, h + 0.2, dark, w / 2, 0, -0.1, r=0.012)
                picture(label(f"crocnotes-{key}"), w - 0.1, (w - 0.1) * 72 / 55, w / 2, -0.03, 0.03, emit=0.5 if LAMPS_ON else 0)
                for s in (0.07, w - 0.07):
                    cyl(0.035, 1.5, dark, s, 0, -1.55)
            SPOTS[f"template-{key}"] = set(bpy.data.objects) - old
            px, py = px + w * cos(math.radians(t)), py + w * sin(math.radians(t))

def library():
    """House of giant books under an open book."""
    x, y, turn = (7.35, 5.7, -12) if WIDE else (5.9, 6.6, -12)
    with spot("library", x, y, turn, ground(x - 0.6, y - 0.95)), at(size=1 if WIDE else 0.9):
        for i, (w, d, h) in enumerate(((2.75, 2.1, 0.24), (2.5, 1.95, 0.2))):
            box(w, d, h, COVER[i], 0, 0.9, i * 0.24, r=0.04)
            for s in (-0.38, 0.38):
                box(0.05, 0.02, h + 0.004, gold, s * w, 0.9 - d / 2 - 0.004, i * 0.24)
        b = 0.44
        for bx, bw, bh, c in ((-1.0, 0.3, 1.5, 2), (-0.73, 0.24, 1.62, 3), (-0.5, 0.22, 1.46, 0), (0.51, 0.24, 1.6, 1), (0.78, 0.3, 1.48, 0), (1.04, 0.22, 1.58, 2)):
            box(bw - 0.012, 1.6, bh, COVER[c], bx, 0.85, b, r=0.03)
            for z in (0.18, bh - 0.24):
                box(bw - 0.008, 0.02, 0.035, gold, bx, 0.045, b + z)
        box(0.8, 0.03, 1.4, LAMP, 0, 0.62, b)
        for z in (0.42, 0.84):
            box(0.78, 0.22, 0.03, teak, 0, 0.45, b + z)
            for i in range(8):
                box(0.06, 0.16, 0.2 + i * 0.37 % 0.12, COVER[i % 4], -0.3 + i * 0.085, 0.45, b + z + 0.03)
        box(1.0, 0.34, 0.22, COVER[0], 0, 0.02, b + 1.36, r=0.03)
        words("คลัง", 0.16, gold, 0, -0.165, b + 1.42, deep=0.01, font="LeelaUIb.ttf")
        top = b + 2.57
        poly([(-1.1, 0), (1.1, 0), (0, 0.72)], 0.06, cream, 0, 0.06, b + 1.6)
        cyl(0.19, 0.03, LAMP, 0, 0.05, b + 1.9, lean=90), ring(0.2, 0.028, gold, 0, 0.02, b + 1.9)
        for s in (-1, 1):
            with at(0, 0.85, top, roll=s * 33):
                box(1.72, 2.15, 0.05, COVER[0], s * 0.86, 0, 0, r=0.015)
                for i in range(5):
                    box(1.6 - i * 0.02, 2.02, 0.026, (paper, cream)[i % 2], s * 0.8, 0, -0.034 * (i + 1))
            lantern(s * 0.62, -0.12, b + 1.2, 0.42, 12)
        tube([(0, -0.24, top + 0.02), (0, 1.94, top + 0.02)], 0.07, COVER[0])
        web([[Vector((u * 0.07 + 0.04 * sin(j * 0.9), -0.27, top - 0.1 * j)) for u in (-1, 1)] for j in range(8)], red)

def gift():
    x, y, turn = (8.5, 4.3, -20) if WIDE else (6.9, 4.7, -18)
    with spot("card", x, y, turn, ground(x, y - 0.4)):
        box(0.92, 0.92, 0.7, COVER[1], 0, 0.1, 0, r=0.02), box(0.99, 0.99, 0.18, COVER[1], 0, 0.1, 0.66, r=0.02)
        box(0.16, 1.01, 0.85, red, 0, 0.1, 0), box(1.01, 0.16, 0.85, red, 0, 0.1, 0)
        for s in (-1, 1):
            tube([(0, 0.1, 0.86), (s * 0.2, 0.06, 1.12), (s * 0.42, 0.1, 1.08), (s * 0.36, 0.1, 0.9), (0, 0.1, 0.86)], 0.045, red, ends=[0.5, 1.2, 1.3, 1, 0.5])
        with at(-0.78, -0.3, 0, turn=12):
            with at(lean=-12):
                box(0.62, 0.02, 0.8, paper, 0, 0.012, 0), picture(label("crocnotes-card"), 0.6, 0.76, 0, 0, 0.02, emit=0.2 if LAMPS_ON else 0)
            box(0.62, 0.02, 0.8, paper, 0, 0.34, 0, lean=12)

def stones():
    x, y, turn = (7.15, 3.0, -12) if WIDE else (6.0, 3.2, -12)
    with spot("learn", x, y, turn, ground(x, y - 0.2)), at(size=0.92 if WIDE else 0.85):
        for t, px, z, s, m, f in (("ก", -0.72, 0, 0.7, 0, "LeelaUIb.ttf"), ("A", 0.02, 0, 0.66, 1, "segoeuib.ttf"), ("あ", 0.74, 0, 0.68, 2, "YuGothB.ttc"), ("한", -0.34, 0.7, 0.6, 2, "malgunbd.ttf"), ("Ж", 0.36, 0.68, 0.56, 0, "segoeuib.ttf")):
            box(s, 0.5, s, MARK[m], px, 0, z, r=0.08)
            words(t, s * 0.62, ink, px, -0.262, z + s * 0.27, deep=0.02, font=f)

def desk():
    """Brush stand with the visitor's own letters in front of it."""
    x, y, turn = (6.45, 1.35, -5) if WIDE else (5.0, 1.8, -6)
    with spot("hand", x, y, turn, ground(x, y - 0.2)), at(size=0.82 if WIDE else 0.78):
        for s in (-1, 1):
            cyl(0.04, 1.15, dark, s * 0.62, 0.1, 0), box(0.1, 0.42, 0.07, dark, s * 0.62, 0.1, 0, r=0.015)
        tube([(-0.86, 0.1, 1.24), (-0.6, 0.1, 1.14), (0, 0.1, 1.12), (0.6, 0.1, 1.14), (0.86, 0.1, 1.24)], 0.042, dark)
        for i, (l, r) in enumerate(((0.5, 0.05), (0.62, 0.07), (0.44, 0.045), (0.56, 0.06), (0.4, 0.04))):
            px, z = -0.44 + i * 0.22, 1.08 - l
            tube([(px, 0.1, 1.1), (px, 0.1, z)], 0.02, bamboo), cyl(0.028, 0.06, brass(), px, 0.1, z - 0.02)
            lathe([(0, 0), (r * 0.5, 0.05), (r, 0.13), (r * 0.85, 0.2), (r * 0.45, 0.24), (0, 0.24)], ink if i % 2 else cream, px, 0.1, z - 0.24)
        with at(-0.1, -0.5, 0.02, lean=-52):
            box(0.9, 0.02, 0.6, dark, 0, 0.015, -0.02), picture(label("crocnotes-hand"), 0.86, 0.553, emit=0.25 if LAMPS_ON else 0)
        lathe([(0.1, 0), (0.14, 0.03), (0.14, 0.13), (0.07, 0.17), (0.07, 0.2), (0.05, 0.2), (0, 0.14)], ink, 0.55, -0.4, 0)

def folded(points, faces):
    def build(bm):
        v = [bm.verts.new(p) for p in points]
        for f in faces:
            bm.faces.new([v[i] for i in f])
    return shape(build)

SHIP = (((-0.9, 0, 0.42), (0.9, 0, 0.42), (-0.34, 0, 0), (0.34, 0, 0), (0, -0.34, 0.25), (0, 0.34, 0.25), (0, 0, 0.82), (-0.46, -0.08, 0.2), (0.46, -0.08, 0.2), (-0.46, 0.08, 0.2), (0.46, 0.08, 0.2)),
        ((0, 2, 4), (2, 3, 4), (3, 1, 4), (0, 5, 2), (2, 5, 3), (3, 5, 1), (7, 8, 6), (9, 6, 10)))
CRANE = (((0, 0, 0.02), (0.17, 0, 0.12), (-0.17, 0, 0.12), (0, -0.09, 0.14), (0, 0.09, 0.14), (0, 0, 0.24), (0.42, 0, 0.46), (0.1, -0.03, 0.17), (0.1, 0.03, 0.17), (0.57, 0, 0.36), (0.385, -0.018, 0.41), (0.385, 0.018, 0.41),
          (-0.46, 0, 0.48), (-0.1, -0.03, 0.17), (-0.1, 0.03, 0.17), (0.02, -0.66, 0.46), (-0.17, -0.5, 0.36), (0.12, -0.05, 0.17), (-0.13, -0.05, 0.17), (0.02, 0.66, 0.46), (-0.17, 0.5, 0.36), (0.12, 0.05, 0.17), (-0.13, 0.05, 0.17)),
         ((0, 1, 3), (0, 3, 2), (0, 2, 4), (0, 4, 1), (1, 5, 3), (3, 5, 2), (2, 5, 4), (4, 5, 1), (1, 6, 7), (1, 8, 6), (7, 6, 8), (6, 9, 10), (6, 11, 9), (10, 9, 11), (2, 13, 12), (2, 12, 14), (13, 14, 12), (17, 15, 16, 18), (21, 22, 20, 19)))

def crocnotes():
    with part("place"):
        island(), pond(), fence(), writing(), screen(), library(), gift(), stones(), desk()
        ship, crane = folded(*SHIP), folded(*CRANE)
        for x, y, turn, s, m in ((-0.7, 0.3, 14, 0.62, paper), (1.3, -0.7, -10, 0.8, MARK[0]), (5.3, -0.9, 8, 0.6, MARK[2])) if WIDE else ((0.5, -0.5, 12, 0.75, paper), (5.5, -0.4, -12, 0.65, MARK[0])):
            with at(x, y, -0.05, turn=turn, size=s):
                place(ship, m)
        old = set(bpy.data.objects)
        for x, y, z, turn, s in ((1.2, 2.75, 2.35, 200, 0.7), (2.6, 7.2, 3.36, -20, 0.75), (4.9, 7.2, 3.36, 200, 0.6), (7.2, 5.0, 4.42, 160, 0.7), (4.0, 1.25, 0.24, -30, 0.6)) if WIDE else ((0.7, 2.95, 2.1, 200, 0.65), (1.4, 7.5, 3.1, -20, 0.7), (5.8, 5.9, 4.1, 160, 0.65)):
            with at(x, y, z, turn=turn, size=s):
                place(crane, paper)
        SPOTS["x-birds"] = set(bpy.data.objects) - old
        lotus(*((-2.6, -1.6, 0.3) if WIDE else (6.4, -0.9, 0.28)), True, 20)
        duck(*((-2.0, 1.2, 0.9, 150) if WIDE else (2.9, -0.6, 0.8, 160)))
        far = ((-1.5, 13), (3.5, 14), (9.5, 12.5))
        grow(shape(crown), green("#2f5f3c", 0.8), [(x + i * 1.3 - 1, y + i % 2 * 1.6, 1.7 + i * 0.35, 1.7) for x, y in far for i in range(3)])
        grow(shape(reed), green("#5d7d3c", 0.8), [(x - 2.2 + i * 0.37, y - 1.6 + i * 0.53 % 1.4, 0, 0.8 + i * 0.17 % 0.5) for x, y in far for i in range(13)])
        if LAMPS_ON:
            light("AREA", 90, "#ffd3a1", 3.0, -1.8, 4.2, to=(3.4, 3.2, 1.0), size=2.6)
