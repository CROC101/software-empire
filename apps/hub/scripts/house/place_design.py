"""Design registry: the tile works. The kiln is a crocodile; what the potter fires in its mouth are the parts of a page."""
from mathutils import Matrix

from shore import *
from croc import croc

WIDE = CAM == "wide"
CAMS["phone"] = ((2.3, -15.0, 3.2), (3.2, 4, 4.4), 58, 0.72)
DECK, BASE, K = 0.5, 0.45, 1.25  # quay, plinth of the kiln, size of the kiln
KX, KY, TURN = (3.7, 3.6, 33) if WIDE else (3.3, 3.6, 56)
GX, GL = (6.6, 9.0) if WIDE else (3.7, 8.0)  # middle and length of the glasshouse
X0, X1, Y0, Y1 = (-1.5, 12.2, 0.6, 10.2) if WIDE else (-1.4, 10.5, 0.6, 10.2)
L, A0 = 2.3, math.asin(0.486 ** (4 / 3))  # length of the snout, angle at which the bricks end and the tiles begin

oak, teak, straw, bamboo = wood(*OAK), wood(*WALNUT), paint("#d9b868", 0.75, vary=0.15), paint("#b99a55", 0.5, coat=0.2, vary=0.25)
brick, clay, stone, soot = paint("#8a4532", 0.9, vary=0.25), paint("#9a5238", 0.42, vary=0.25), paint("#c8b794", 0.8, vary=0.12), paint("#1a1210", 0.95)
leafy, ivory, amber = paint("#1f5a43", 0.22, coat=0.8), paint("#efe3c4", 0.35, coat=0.5), paint("#d8892b", 0.25, coat=0.8, vary=0.2)
iron = paint("#24463b", 0.35, 0.5, coat=0.4)
GLAZE = {k: paint(c, 0.16, coat=0.9, vary=0.08) for k, c in dict(ink="#1c2a2a", cream="#efe6d0", jade="#2f7d5c", amber="#e0972f", brick="#a8482f", blue="#2c5c86").items()}


# ---------- the kiln ----------
def jaw(l):
    """Half width and height of the snout at the distance l from the hinge; it runs out round at the tip."""
    q = max(0.0, (l / L - 0.8) / 0.2)
    e = math.sqrt(max(0.0, 1 - q * q))
    return (1.2 - 0.5 * max(0.0, l / L) ** 0.9) * e, (1.08 - 0.55 * l / L + 0.16 * math.exp(-(((l / L - 0.84) / 0.09) ** 2))) * e


def snout(t, v, out=0.0):
    l = L * (1 - v)
    w, h = jaw(l)
    return Vector((-l, -t * (w + out), (h + out) * (1 - abs(t) ** 2.4)))


def rim(t):
    """Edge of the lower jaw: near hinge, tip, far hinge."""
    l = L * math.sin((1 - abs(t)) * math.pi / 2)
    return Vector((-1.05 * l, math.copysign(jaw(l)[0] * 1.03, t), 0))


def body(s):
    """Half width and height at the distance s behind the hinge."""
    k = min(1, max(0, (s - 3) / 2.6))
    k = k * k * (3 - 2 * k)
    return 1.25 - 0.7 * k, 2.1 - 1.1 * k


def flank(s, a, out=0.0, side=-1):
    w, h = body(s)
    return Vector((s, side * (w + out) * math.cos(a), (h + out) * math.sin(a) ** 0.75))


SPINE = [Vector(p) for p in curve([(5.2, 0, 0.5), (6.1, 0.05, 0.72), (6.72, 0.1, 1.45), (6.5, 0.1, 2.5), (6.3, 0.1, 3.3), (6.55, 0.1, 4.1)], 12)]


def tail(t, v):
    """The tail curls up and is the chimney: v = 0 at its tip, 1 at the body."""
    u = min(1.0, max(-0.05, 1 - v)) * (len(SPINE) - 1)
    i = min(max(int(u), 0), len(SPINE) - 2)
    p, way = SPINE[i].lerp(SPINE[i + 1], u - i), (SPINE[i] - SPINE[i + 1]).normalized()
    side = Vector((0, 1, 0))
    r = 0.2 + 0.34 * min(1, max(0, v)) ** 1.1
    return p + r * (math.cos(math.pi * t) * side.cross(way) + math.sin(math.pi * t) * side)


def world(x, y, z):
    return Vector((KX, KY, DECK + BASE)) + K * (Matrix.Rotation(math.radians(TURN), 3, "Z") @ Vector((x, y, z)))


HOLES = (1.5, 2.4, 3.3, 4.2)


def belly():
    """Brick flank with the stoke holes, glazed back, two rows of horns."""
    with merged(brick):
        for j in range(9):
            for i in range(23):
                s = i * 0.26 + 0.13 * (j % 2)
                w, h = body(s)
                z = j * 0.125
                if s > 5.5 or z + 0.06 > 0.5 * h or any(math.hypot(s - o, z + 0.06 - 0.55) < 0.36 for o in HOLES):
                    continue
                y = lambda q: -body(q)[0] * math.cos(math.asin(min(1, z / body(q)[1]) ** (4 / 3)))
                box(0.245, 0.16, 0.115, None, s, y(s) + 0.08, z, turn=math.degrees(math.atan2(y(s + 0.1) - y(s - 0.1), 0.2)))
        for o in HOLES:
            for i in range(14):
                with at(o, -1.2, 0.55, roll=i * 360 / 14):
                    box(0.13, 0.24, 0.17, None, 0, 0, 0.27, r=0.02)
    web([[flank(i * 0.28, j * math.pi / 16, -0.15) for i in range(21)] for j in range(9)], soot)
    for o in HOLES:
        cyl(0.3, 0.05, coals(), o, -1.02, 0.55, lean=90)
        light("POINT", 14, "#ff7a2e", o, -1.42, 0.5, shadow_soft_size=0.16)
    near = lambda t, v: flank(2.8 + 2.85 * t, A0 - 0.05 + (math.pi / 2 - A0 + 0.05) * v, 0.05)
    with merged(scales(*TILE)):
        tiles(near, 11, 0.25)
    web([[flank(i * 0.28, A0 + j * (math.pi / 2 - A0) / 8, 0.02) for i in range(21)] for j in range(9)], leafy)
    web([[flank(i * 0.28, j * math.pi / 16, 0.03, 1) for i in range(21)] for j in range(9)], leafy)
    for i in range(17):
        s = 0.1 + i * 0.34
        for side in (-1, 1):
            k = 1.15 - 0.03 * i
            cyl(0.15 * k, 0.4 * k, amber, s, side * 0.24 * body(s)[0], body(s)[1] - 0.03, r2=0.012, seg=4, turn=45, roll=14)


def head():
    """Upper jaw, lifted off the fire: glazed tiles, teeth, amber eyes."""
    with at(0, 0, 1.0, roll=26):
        with merged(scales(*TILE)):
            tiles(snout, 13, 0.24)
        web([[snout(t / 12, v / 24, -0.035) for t in range(-12, 13)] for v in range(25)], leafy)
        web([[Vector((-L * (1 - v / 24), t * jaw(L * (1 - v / 24))[0] / 6, 0.03 + 0.12 * (1 - (t / 6) ** 2))) for t in range(-6, 7)] for v in range(25)], paint("#4a1a14", 0.6, coat=0.3))
        for side in (-1, 1):
            edge = [Vector((-L * math.sin(i / 24 * math.pi / 2), side * jaw(L * math.sin(i / 24 * math.pi / 2))[0], 0.02)) for i in range(25)]
            tube(edge, 0.055, leafy)
            for i in range(9):
                l = 0.4 + i * 0.215
                k = 1.25 if i in (2, 6) else 0.85 + 0.2 * (i % 2)
                cyl(0.075 * k, 0.27 * k, ivory, -l, side * jaw(l)[0] * 0.95, 0.03, r2=0.008, seg=20, roll=180)
            with at(-0.42, side * 0.6, 0.86, turn=-43 if side < 0 else -58):
                ball(0.35, leafy)
                ball(0.26, glow("#ffa11f", 1.2 if LAMPS_ON else 0.9), 0, -0.165, 0.03)
                ball(0.075, soot, 0, -0.4, 0.04, sx=0.5, sy=0.4, sz=2.5)
                ball(0.31, leafy, 0, -0.075, 0.2, sy=1.05, sz=0.55)
            ball(0.13, leafy, -L * 0.86, side * 0.21, 0.6, sx=1.25, sz=0.7)
            ball(0.06, soot, -L * 0.86 - 0.05, side * 0.22 - 0.04, 0.66, sx=1.3, sz=0.6)
        for i in range(6):
            for side in (-1, 1):
                l = 0.75 + i * 0.2
                cyl(0.06, 0.13, amber, -l, side * 0.17, jaw(l)[1] * 0.96, r2=0.008, seg=4, turn=45)


def mouth():
    """Lower jaw as a brick hearth: embers, flames, and piles of tiles in the fire."""
    with merged(brick):
        for j in range(5):
            for t, p, d in walk(rim, 0.255, 0.127 * (j % 2)):
                box(0.245, 0.16, 0.115, None, p.x, p.y, j * 0.125, turn=math.degrees(math.atan2(d.y, d.x)))
    tube([rim(i / 40) + Vector((0, 0, 0.65)) for i in range(-40, 41)], 0.075, stone)
    for i, (t, p, d) in enumerate(walk(rim, 0.3, 0.3)):
        k = 0.8 + 0.35 * (i % 2)
        cyl(0.07 * k, 0.24 * k, ivory, p.x * 0.99, p.y * 0.97, 0.69, r2=0.008, seg=20)
    bed = lambda x, y: Vector((x, y * jaw(min(L, max(0.0, -x)))[0], 0.46 + 0.1 * noise.noise(Vector((x * 2.1, y * 2.3, 3)))))
    web([[bed(0.6 - i * 0.125, y / 8) for i in range(24)] for y in range(-8, 9)], coals(), 20)
    cyl(1.05, 0.05, coals(), 0.62, 0, 0.95, roll=90)  # the glow deep in the throat
    colors = list(GLAZE.values())
    for i, (x, y, n) in enumerate(((-0.25, -0.62, 9), (-0.2, -0.05, 12), (-0.15, 0.55, 10), (-0.75, 0.5, 7), (-0.95, 0.0, 5))):
        for j in range(n):
            hot = j > n - 3 or (i + j) % 4 == 0
            box(0.36, 0.36, 0.042, lit("#ff7a30", 3.5) if hot else colors[(i * 2 + j) % 6], x, y, 0.5 + j * 0.052, r=0.006, turn=rnd.uniform(-9, 9))
    for i in range(20):
        x, y, k = -0.1 - i * 0.37 % 1.9, -0.75 + i * 0.61 % 1.5, rnd.uniform(3.2, 6.4)
        with at(x, y * jaw(-x)[0], 0.48, size=k):
            lathe([(0, 0), (0.014, 0.02), (0.017, 0.04), (0.008, 0.075), (0, 0.1)], lit("#ff9a3c" if i % 3 else "#ff6a1c", 7), seg=16)
    light("POINT", 260, "#ff7a2e", -1.2, -0.1, 1.2, shadow_soft_size=0.35)
    light("POINT", 18, "#ff9a4a", -2.5, -0.5, 1.0, shadow_soft_size=0.3)


def kiln():
    with merged(stone):
        for x in range(12):  # two steps under the whole animal
            for z, y in ((0, 2.1), (1, 1.78)):
                box(0.86, 2 * y, BASE / K / 2 - 0.004, None, -2.9 + z * 0.1 + x * 0.87, 0, -BASE / K + z * BASE / K / 2, r=0.025)
    belly(), head(), mouth()
    with merged(scales(*TILE)):
        tiles(tail, 25, 0.2)
    web([[tail(t / 12, v / 60) for t in range(-12, 13)] for v in range(61)], leafy)
    for i in range(12):
        v = 0.98 - i * 0.078
        p, q = tail(0, v), tail(1, v)
        n = (p - q).normalized()
        cyl(0.1 - 0.004 * i, 0.26 - 0.011 * i, amber, p.x, p.y, p.z, r2=0.01, seg=4, turn=0, roll=math.degrees(math.atan2(n.x, n.z)))
    top = SPINE[-1]
    ring(0.24, 0.05, amber, top.x, top.y, top.z + 0.02, lean=90), cyl(0.2, 0.02, soot, top.x, top.y, top.z + 0.02)
    for s in (0.7, 4.95):
        ball(0.52, leafy, s, -1.18, 0.4, sx=1.1, sy=0.62, sz=1.0), ball(0.34, leafy, s - 0.3, -1.52, 0.12, sx=1.45, sy=0.85, sz=0.5)
        for k in range(4):
            cyl(0.055, 0.2, ivory, s - 0.68, -1.7 + k * 0.12, 0.08, r2=0.006, seg=16, roll=-90)


def smoke():
    """The chimney mouth at the tip of the tail. The page lets smoke and sparks rise from here: over the open sky a render has no alpha to carry them."""
    old, p = set(bpy.data.objects), world(*SPINE[-1])
    with part("place"):
        ring(0.17, 0.045, brass(), p.x, p.y, p.z + 0.02, lean=90)
        ball(0.13, glow("#ff8a34", 5 if LAMPS_ON else 1.5), p.x, p.y, p.z, sz=0.3)
    SPOTS["x-smoke"] = set(bpy.data.objects) - old


# ---------- the potter ----------
def ngop():
    """Straw hat of the canal people."""
    lathe([(0, 0.21), (0.05, 0.205), (0.2, 0.12), (0.38, 0.0), (0.385, -0.012), (0.36, -0.006), (0.2, 0.1), (0, 0.18)], straw, 0, 0.02, 0.2)
    for r, z in ((0.12, 0.17), (0.25, 0.092), (0.37, 0.006)):
        ring(r, 0.007, teak, 0, 0.02, 0.2 + z, lean=90)


def potter():
    x, y = (-0.05, 1.45) if WIDE else (0.2, 1.45)
    with merged(stone):
        box(1.5, 1.2, BASE / 2, None, x, y, DECK, r=0.025), box(1.2, 0.95, BASE / 2, None, x, y + 0.06, DECK + BASE / 2, r=0.025)
    with at(x, y, DECK + BASE, turn=38):
        croc(left=(-0.3, -0.33, 0.72), right=(0.42, -0.3, 0.81), look=32, wear=ngop)
        a, b = Vector((-0.85, -0.34, 0.65)), Vector((2.25, -0.2, 1.06))
        tube([a, b], 0.026, oak)
        with at(*b, roll=-8):
            box(0.52, 0.42, 0.025, oak, 0.2, 0, -0.01), box(0.36, 0.36, 0.05, lit("#ff8a3c", 5), 0.22, 0, 0.018)


# ---------- what the works make ----------
def ripple(z):
    top = [(-0.09 + i * 0.015, z + 0.014 * math.sin(i * 1.05)) for i in range(13)]
    return [(x, y + 0.012) for x, y in top] + [(x, y - 0.012) for x, y in reversed(top)]


def arc(r0, r1, a0, a1, n=20):
    turn = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    return [(r1 * math.cos(a), r1 * math.sin(a)) for a in turn] + [(r0 * math.cos(a), r0 * math.sin(a)) for a in reversed(turn)]


def pill(w, h):
    return [(w - h + h * math.cos(a), h * math.sin(a)) for a in [math.radians(-90 + 15 * i) for i in range(13)]] + [(-w + h + h * math.cos(a), h * math.sin(a)) for a in [math.radians(90 + 15 * i) for i in range(13)]]


SIGN = {
    "background": [ripple(0.05), ripple(0), ripple(-0.05)],
    "text": [bar(-0.075, 0.075, 0.045, 0.08), bar(-0.018, 0.018, -0.08, 0.045)],
    "button": [pill(0.095, 0.042)],
    "card": [bar(-0.075, 0.075, 0.0, 0.085), bar(-0.075, 0.03, -0.045, -0.022), bar(-0.075, 0.055, -0.085, -0.065)],
    "navigation": [bar(-0.08, 0.08, 0.045, 0.07), bar(-0.08, 0.08, -0.012, 0.012), bar(-0.08, 0.08, -0.07, -0.045)],
    "input": [bar(-0.09, 0.09, 0.035, 0.05), bar(-0.09, 0.09, -0.05, -0.035), bar(-0.09, -0.075, -0.035, 0.035), bar(0.075, 0.09, -0.035, 0.035), bar(-0.05, -0.036, -0.022, 0.022)],
    "feedback": [arc(0.055, 0.08, -30, 240)],
    "overlay": [bar(-0.02, 0.08, -0.08, 0.02), bar(-0.08, 0.02, 0.06, 0.08), bar(-0.08, -0.06, -0.02, 0.06), bar(0.0, 0.02, 0.035, 0.06), bar(-0.06, -0.035, -0.02, 0.0)],
    "data": [bar(-0.08, -0.042, -0.08, -0.01), bar(-0.019, 0.019, -0.08, 0.035), bar(0.042, 0.08, -0.08, 0.08)],
    "media": [[(-0.05, -0.075), (0.08, 0), (-0.05, 0.075)]],
    "interaction": [[(-0.05, 0.085), (-0.05, -0.055), (-0.018, -0.025), (0.008, -0.085), (0.035, -0.073), (0.01, -0.015), (0.052, -0.012)]],
    "layout": [bar(-0.08, -0.02, -0.08, 0.08), bar(0.0, 0.08, 0.01, 0.08), bar(0.0, 0.08, -0.08, -0.01)],
}


def rack():
    """The twelve kinds of components as relief tiles on the drying rack."""
    with spot("component", 6.45 if WIDE else 5.25, 1.7, 0, DECK):
        for x in (-1.47, 1.47):
            box(0.07, 0.07, 1.06, teak, x, 0.24, 0), box(0.07, 0.4, 0.06, teak, x, 0.08, 0.02)
        for z in (0.05, 0.54):
            box(3.0, 0.3, 0.04, teak, 0, 0.12, z)
        colors = ("jade", "cream", "amber", "blue", "cream", "brick", "blue", "amber", "cream", "jade", "brick", "cream")
        for i, (key, signs) in enumerate(SIGN.items()):
            old = set(bpy.data.objects)
            with at(-1.2 + i % 6 * 0.48, 0.02, 0.585 - i // 6 * 0.49, lean=-9):
                box(0.43, 0.045, 0.43, GLAZE[colors[i]], 0, 0.02, 0, r=0.015)
                with at(0, -0.012, 0.215, size=1.75):
                    place(sawn(signs, GLAZE["ink" if colors[i] in ("cream", "amber") else "cream"], 0.014))
            SPOTS[f"component-{key}"] = set(bpy.data.objects) - old


BLOCKS = {
    "hero": [(0.06, 0.5, 0.6, 0.76, "ink"), (0.06, 0.4, 0.44, 0.54, "ink"), (0.06, 0.26, 0.16, 0.32, "amber"), (0.56, 0.95, 0.12, 0.88, "jade")],
    "chrome": [(0.0, 1.0, 0.76, 1.0, "ink"), (0.05, 0.15, 0.82, 0.94, "amber"), (0.5, 0.62, 0.85, 0.91, "cream"), (0.66, 0.78, 0.85, 0.91, "cream"), (0.82, 0.95, 0.82, 0.94, "brick"), (0.0, 1.0, 0.0, 0.26, "blue"), (0.06, 0.28, 0.1, 0.16, "cream"), (0.38, 0.6, 0.1, 0.16, "cream"), (0.7, 0.92, 0.1, 0.16, "cream")],
    "features": [(0.24, 0.76, 0.76, 0.88, "ink"), (0.06, 0.33, 0.12, 0.62, "jade"), (0.365, 0.635, 0.12, 0.62, "amber"), (0.67, 0.94, 0.12, 0.62, "blue")],
    "proof": [(0.06, 0.48, 0.14, 0.62, "blue"), (0.52, 0.94, 0.14, 0.62, "jade"), (0.11, 0.38, 0.42, 0.5, "cream"), (0.11, 0.32, 0.27, 0.34, "cream"), (0.57, 0.84, 0.42, 0.5, "cream"), (0.57, 0.78, 0.27, 0.34, "cream")] + [(0.26 + i * 0.1, 0.33 + i * 0.1, 0.75, 0.87, "amber") for i in range(5)],
    "pricing": [(0.06, 0.33, 0.12, 0.7, "blue"), (0.365, 0.635, 0.08, 0.9, "amber"), (0.67, 0.94, 0.12, 0.7, "blue"), (0.42, 0.58, 0.7, 0.8, "ink"), (0.41, 0.59, 0.16, 0.26, "ink"), (0.12, 0.27, 0.54, 0.62, "cream"), (0.73, 0.88, 0.54, 0.62, "cream")],
    "conversion": [(0.0, 1.0, 0.2, 0.8, "brick"), (0.09, 0.6, 0.38, 0.62, "cream"), (0.65, 0.91, 0.38, 0.62, "amber")],
    "content": [(0.06, 0.46, 0.14, 0.86, "jade"), (0.53, 0.94, 0.72, 0.84, "ink"), (0.53, 0.94, 0.53, 0.6, "blue"), (0.53, 0.88, 0.4, 0.47, "blue"), (0.53, 0.92, 0.27, 0.34, "blue"), (0.53, 0.74, 0.14, 0.21, "blue")],
    "pages": [(0.12, 0.2, 0.42, 0.86, "ink"), (0.12, 0.34, 0.36, 0.48, "ink"), (0.27, 0.34, 0.24, 0.7, "ink"), (0.4, 0.6, 0.72, 0.84, "brick"), (0.4, 0.47, 0.24, 0.72, "brick"), (0.53, 0.6, 0.24, 0.72, "brick"), (0.4, 0.6, 0.24, 0.36, "brick"), (0.66, 0.74, 0.42, 0.86, "ink"), (0.66, 0.88, 0.36, 0.48, "ink"), (0.81, 0.88, 0.24, 0.7, "ink")],
}


def panel(kind, w, h):
    """One block of a page as glazed mosaic; left lower corner at 0."""
    box(w, 0.04, h, GLAZE["cream"], w / 2, 0.02, 0, r=0.01)
    for x0, x1, z0, z1, c in BLOCKS[kind]:
        box((x1 - x0) * w, 0.035, (z1 - z0) * h, GLAZE[c], (x0 + x1) / 2 * w, -0.012, z0 * h, r=0.009)


def raft():
    """Eight kinds of page blocks go out on a bamboo raft."""
    x, y = (-2.6, -0.7) if WIDE else (1.4, -1.7)
    with spot("block", x, y, 4 if WIDE else -4):
        for i in range(9):
            cyl(0.085, 3.9, bamboo, -1.95, -0.62 + i * 0.16, 0.09 + 0.012 * (i % 2), seg=16, roll=90)
        for i in (-1.4, 0, 1.4):
            tube([(i, -0.72, 0.17), (i, 0.74, 0.17)], 0.035, bamboo)
        w, h = 0.8, 0.6
        for z in (0.2, 0.22 + h + 0.04, 0.22 + 2 * h + 0.1):
            box(4 * w + 0.34, 0.09, 0.05, teak, 0, 0.12, z - 0.02)
        for i in range(5):
            box(0.05, 0.09, 2 * h + 0.2, teak, -2 * w - 0.12 + i * (w + 0.06), 0.12, 0.18)
        for i, kind in enumerate(BLOCKS):
            old = set(bpy.data.objects)
            with at(-2 * w - 0.09 + i % 4 * (w + 0.06), 0.1, 0.24 + (1 - i // 4) * (h + 0.05)):
                panel(kind, w, h)
            SPOTS[f"block-{kind}"] = set(bpy.data.objects) - old
        with at(-1.75, -0.4, 0.18):
            lantern(0, 0, 1.0, 0.62, 16), tube([(0, 0.1, 0), (0, 0.1, 1.05), (0, 0, 1.08)], 0.022, bamboo)


def mural():
    """All blocks one below the other: a whole page, as tall as the kiln."""
    with spot("template", 0.95 if WIDE else 0.25, 8.4, 6, DECK + 0.35):
        w, h = 1.85, 0.68
        for s in (-1, 1):
            box(0.14, 0.16, 4.75, teak, s * (w / 2 + 0.08), 0.06, -0.35), ball(0.1, amber, s * (w / 2 + 0.08), 0.06, 4.46)
        for z in (0.0, 4.2):
            box(w + 0.5, 0.18, 0.1, teak, 0, 0.06, z)
        for i, kind in enumerate(("content", "conversion", "pricing", "proof", "features", "hero")):
            with at(-w / 2, 0.03, 0.12 + i * h):
                panel(kind, w, h - 0.02)
        if LAMPS_ON:
            for s in (-1, 1):
                light("SPOT", 90, "#ffd9a0", s * 0.8, -1.5, -0.2, to=(s * 0.2, 0, 2.6), spot_size=1.2, shadow_soft_size=0.1)


def letters():
    """Thai and Latin letters in glaze: the fonts."""
    with spot("fonts", 3.95, 1.0, 0, DECK):
        for i, (c, k) in enumerate(zip("กฎษฟA", ("amber", "cream", "jade", "brick", "blue"))):
            words(c, 0.66, GLAZE[k], -0.94 + i * 0.47, 0.06 * (i % 2), 0.02, deep=0.055, font="LeelaUIb.ttf", turn=(-7, 5, -3, 8, -5)[i])


def basket():
    """Loose bits of glaze: React Bits."""
    with spot("react-bits", -1.0, 1.1, 0, DECK):
        lathe([(0, 0), (0.26, 0), (0.34, 0.16), (0.36, 0.34), (0.34, 0.34), (0.32, 0.17), (0.24, 0.03), (0, 0.03)], straw)
        for z, r in ((0.08, 0.31), (0.18, 0.352), (0.28, 0.366), (0.34, 0.362)):
            ring(r, 0.014, bamboo, 0, 0, z, lean=90)
        colors = list(GLAZE.values())
        for i in range(70):
            a, r = i * 2.4, 0.3 * math.sqrt((i % 24) / 24)
            box(0.085, 0.085, 0.028, colors[i % 6], r * math.cos(a), r * math.sin(a), 0.26 + 0.045 * (i // 24) + rnd.uniform(0, 0.04), r=0.006, turn=rnd.uniform(0, 90), lean=rnd.uniform(-35, 35), roll=rnd.uniform(-35, 35))


def quay():
    """Brick quay with a clay floor, sandstone edge and steps to the water."""
    box(X1 - X0, Y1 - Y0 - 0.1, DECK + 0.9, brick, (X0 + X1) / 2, (Y0 + Y1) / 2 + 0.1, -1.0)
    with merged(brick):
        for j in range(5):
            for i in range(int((X1 - X0) / 0.27) + 1):
                box(0.258, 0.12, 0.098, None, X0 + 0.13 + i * 0.27 + 0.13 * (j % 2), Y0 + 0.05, -0.14 + j * 0.105)
    with merged(clay):
        for i in range(int((X1 - X0) / 0.42)):
            for j in range(int((Y1 - Y0 - 0.3) / 0.42)):
                box(0.41, 0.41, 0.06, None, X0 + 0.21 + i * 0.42, Y0 + 0.55 + j * 0.42, DECK - 0.065 + rnd.uniform(-0.006, 0.006), r=0.008)
    with merged(stone):
        for i in range(int((X1 - X0) / 0.92) + 1):
            box(0.91, 0.42, 0.14, None, X0 + 0.45 + i * 0.92, Y0 + 0.13, DECK - 0.13, r=0.025)
        for i in range(3):
            box(1.5, 0.34, 0.6, None, 1.6 if WIDE else 5.4, Y0 - 0.2 - 0.32 * i, DECK - 0.75 - 0.15 * i, r=0.02)
    colors = list(GLAZE.values())
    for i, n in enumerate((7, 11, 5, 9)):  # finished tiles, waiting for the boat
        x, y = (0.95 + i * 0.42, 1.0 + 0.12 * (i % 2)) if WIDE else (1.6 + i * 0.42, 0.95)
        for j in range(n):
            box(0.34, 0.34, 0.045, colors[(i * 5 + j // 2) % 6], x, y, DECK + j * 0.048, r=0.006, turn=rnd.uniform(-7, 7))
    pot = paint("#7a4a22", 0.25, coat=0.7, vary=0.3)
    for x, y, k in ((-1.05, 2.5, 1.0), (-0.45, 3.1, 1.2), (-1.15, 3.7, 0.9)):
        with at(x, y, DECK, size=k):
            lathe([(0, 0), (0.26, 0), (0.42, 0.25), (0.46, 0.5), (0.38, 0.8), (0.28, 0.9), (0.32, 0.97), (0.27, 0.97), (0.24, 0.9), (0, 0.88)], pot)


# ---------- the glasshouse behind ----------
def glasshouse():
    """Palms under a glass vault; the lamps in it are the light behind the kiln."""
    y0, mid, z0, z1 = 10.2, 11.9, 0.95, 3.9
    a, b = GX - GL / 2, GX + GL / 2
    box(GL + 0.3, 3.7, 1.6, brick, GX, mid, z0 - 1.6), box(GL + 0.4, 0.3, 0.1, stone, GX, y0 - 0.02, z0)
    line = [(y0, z0 + 0.1), (y0, (z0 + z1) / 2), (y0, z1)] + [(mid - 1.7 * math.cos(math.radians(9 * i)), z1 + 2.7 * math.sin(math.radians(9 * i))) for i in range(1, 21)]
    web([[(a + i * GL / 10, y, z) for i in range(11)] for y, z in line], glass(0.1))
    for i in range(11):
        tube([(a + i * GL / 10, y, z) for y, z in line], 0.05 if i % 5 else 0.075, iron)
    for k in (1, 2, 5, 8, 12, 15):
        tube([(a, *line[k]), (b, *line[k])], 0.028 if k != 2 else 0.055, iron)
    for i in range(45):
        x = a + (i + 0.5) * GL / 45
        tube([(x, y0, z0 + 0.1), (x, y0, z1)], 0.012, iron)
    box(2.0, 1.2, 0.5, iron, GX, mid, 6.45), web([[(GX - 1.1 + i * 0.22, mid - 0.75 * math.cos(q * math.pi / 10), 6.95 + 0.42 * math.sin(q * math.pi / 10)) for i in range(11)] for q in range(11)], iron)
    tube([(GX, mid, 7.35), (GX, mid, 7.95)], 0.03, amber, ends=[1, 0.2]), ball(0.075, amber, GX, mid, 7.5)
    trunk = paint("#6d5a43", 0.9, vary=0.2)
    trees = [(a + 0.9, 11.6, 3.9, 0.78), (a + 2.6, 12.2, 5.0, 0.8), (a + 4.4, 11.5, 4.3, 0.72), (a + 6.1, 12.2, 5.2, 0.82), (a + 7.4, 11.6, 4.1, 0.76)]
    for x, y, z, k in trees:
        tube([(x + 0.15, y, z0 - 0.1), (x - 0.05, y, z / 2), (x, y, z)], 0.09, trunk, ends=[1.3, 0.9, 0.8])
    grow(shape(palm), green("#4b8a4d"), trees)
    for i in range(4):
        banana(a + 1.7 + i * (GL - 3) / 3, 11.2 + 0.5 * (i % 2), 2.2, 0.6)
    if LAMPS_ON:
        for i in range(4):
            x = a + 1.2 + i * (GL - 2.4) / 3
            tube([(x, mid - 0.6, 6.1), (x, mid - 0.6, 5.35)], 0.01, iron), ball(0.13, glow("#ffd39a", 16), x, mid - 0.6, 5.25)
            light("POINT", 75, "#ffcf92", x, mid - 0.6, 5.0, shadow_soft_size=0.4)


def design():
    with part("place"):
        quay(), glasshouse(), mural()
        with spot("exclusive", KX, KY, TURN, DECK + BASE), at(size=K):
            kiln()
        smoke(), potter(), rack(), raft()
        if WIDE:
            letters(), basket(), branch()
        if LAMPS_ON:
            light("AREA", 85, "#ffd3a1", 3.2, -4.4, 4.0, to=(5.6, 3.6, 1.8), size=2.6)
        for x, y, r, f in ((-5.6, -1.2, 0.34, 0.17), (-5.0, -1.9, 0.28, 0), (-6.1, -0.6, 0.36, 0)):
            lotus(x, y, r, f, x * 50)
        duck(1.2, -1.9, 0.9, 200) if WIDE else duck(4.6, -2.0, 0.8, 160)
        grow(shape(reed), green("#5d7d3c", 0.8), [(X0 - 0.5 - i * 0.37 % 1.6, 1.4 + i * 1.3 % 5, 0, 0.8 + i * 0.17 % 0.5) for i in range(26)])
        grow(shape(crown), green("#2f5f3c", 0.8), [(X1 + 0.4 + i * 1.1, 8.5 + i % 2 * 2.4, 2.4 + i * 0.5, 1.6) for i in range(4)] if WIDE else [])
