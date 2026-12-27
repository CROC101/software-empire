"""Furniture and small things for the rooms of the crocodile house. Everything stands on (x, y, z), front to -y."""
from kit import *

SHOTS = os.path.join(PUBLIC, "previews")
LABELS = os.path.join(HERE, "labels")
OAK, WALNUT, PINE = ("#6b4426", "#b07c45"), ("#33201a", "#694430"), ("#a67c4e", "#d8b07a")
DARK = "#1c2022"
ON = [True]  # are the lamps burning?
shot = lambda name: os.path.join(SHOTS, name + ".webp")
label = lambda name: os.path.join(LABELS, name + ".png")
ink = lambda r=0.4: paint(DARK, r, coat=0.2)
lit = lambda color, power: glow(color, power if ON[0] else 0.03)


def shine(*a, **k):
    """A light that goes out with the lamps."""
    if ON[0]:
        light(*a, **k)


def table(w, d, h, mat, x=0, y=0, z=0, top=0.055, leg=0.07, inset=0.06, **way):
    with at(x, y, z, **way):
        box(w, d, top, mat, z=h - top, r=0.016)
        box(w - inset * 2 - leg, d - inset * 2, 0.07, mat, z=h - top - 0.07, r=0.004)
        for a in (-1, 1):
            for b in (-1, 1):
                box(leg, leg, h - top, mat, a * (w / 2 - inset - leg / 2), b * (d / 2 - inset - leg / 2), r=0.01)


def stool(x, y, h=0.46, r=0.2, seat=None, mat=None):
    mat = mat or wood(*OAK)
    with at(x, y):
        cyl(r, 0.06, seat or mat, z=h - 0.06, b=0.018)
        for i in range(4):
            g = math.radians(45 + 90 * i)
            tube([(0.62 * r * math.cos(g), 0.62 * r * math.sin(g), h - 0.05), (0.95 * r * math.cos(g), 0.95 * r * math.sin(g), 0)], 0.018, mat)


def shelf(w, h, d, rows, mat, x=0, y=0, z=0, back=None, side=0.035):
    """Open cupboard; returns the heights of its boards."""
    out = []
    with at(x, y, z):
        box(w, 0.02, h, back or mat, y=d / 2 - 0.01, r=0)
        for s in (-1, 1):
            box(side, d, h, mat, s * (w / 2 - side / 2), r=0.005)
        for i in range(rows + 1):
            hz = i * (h - side) / rows
            box(w, d, side, mat, z=hz, r=0.005)
            out.append(z + hz + side)
    return out[:-1]


BOOKS = ["#a4432f", "#d8a23c", "#2f5d50", "#e8dcc0", "#33424a", "#7b8f6a", "#c97b4a", "#5b2c38", "#8fa3ab", "#1f2a2c"]


def books(w, x, y, z, tall=0.26, d=0.19, colors=BOOKS):
    """A row of books from x to x + w."""
    run = 0.0
    while run < w - 0.03:
        t, h = rnd.uniform(0.022, 0.055), tall * rnd.uniform(0.74, 1)
        if run + t > w:
            break
        c = rnd.choice(colors)
        if rnd.random() < 0.08 and run + 0.12 < w:  # one leans
            box(t, d, h, paint(c, 0.6), x + run + t / 2 + 0.05, y, z, r=0.004, roll=-14)
            run += t + 0.09
            continue
        box(t, d, h, paint(c, 0.6), x + run + t / 2, y + rnd.uniform(-0.01, 0.01), z, r=0.004)
        if t > 0.032:
            for k in (0.2, 0.8):
                box(t + 0.002, d, 0.008, paint("#d9b56a", 0.35, 0.8), x + run + t / 2, y - 0.0015, z + h * k, r=0, seg=1)
        run += t + 0.002


def parcel(w, d, h, x=0, y=0, z=0, turn=0, mat=None, tape="#e0b06a"):
    with at(x, y, z, turn):
        box(w, d, h, mat or paint("#b98a57", 0.8, vary=0.08, grit=0.3), r=0.008)
        box(0.055, d + 0.004, h + 0.004, paint(tape, 0.35, coat=0.4), z=-0.002, r=0.002)
        box(w * 0.34, 0.004, h * 0.3, paint("#f7f2e6", 0.6), -w * 0.26, -d / 2 - 0.001, h * 0.5, r=0.001)
        for i in range(3):
            box(w * 0.26 - 0.03 * i, 0.002, 0.008, ink(), -w * 0.27, -d / 2 - 0.0035, h * (0.72 - 0.07 * i), r=0, seg=1)


def leaf(points, width, mat):
    """Bent blade along the points, folded a little on its middle line."""
    pts = curve(points, 6)
    bm, rows = bmesh.new(), []
    for i, p in enumerate(pts):
        t = i / (len(pts) - 1)
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        side = d.cross(Vector((0, 0, 1)))
        side = side.normalized() if side.length > 0.05 else Vector((1, 0, 0))
        k = width * math.sin(math.pi * min(t * 0.94 + 0.06, 1)) ** 0.8 / 2
        rows.append([bm.verts.new(p + side * s * k + side.cross(d) * abs(s) * k * 0.28) for s in (-1, 0, 1)])
    for a, b in zip(rows, rows[1:]):
        for i in (0, 1):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    o = mesh(bm, mat, 60)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness = 0.006


def plant(x, y, z=0, size=1.0, pot="#c9704a", n=11, tall=1.0, color="#3f7d52"):
    with at(x, y, z, size=size):
        lathe([(0, 0), (0.13, 0), (0.175, 0.24), (0.195, 0.24), (0.195, 0.29), (0.165, 0.29), (0.155, 0.25), (0, 0.25)], paint(pot, 0.7, grit=0.3))
        for i in range(n):
            g, k = math.tau * i * 0.382, 0.55 + 0.45 * i / n
            c, s, h = math.cos(g), math.sin(g), tall * (1.15 - 0.45 * k)
            r = 0.16 + 0.42 * k
            leaf([(0, 0, 0.24), (c * r * 0.35, s * r * 0.35, 0.24 + h * 0.6), (c * r * 0.8, s * r * 0.8, 0.24 + h * 0.86), (c * r * 1.25, s * r * 1.25, 0.24 + h * 0.6)], 0.17, paint(color, 0.45, coat=0.25, vary=0.2))


def monitor(file, w, x=0, y=0, z=0, power=1.5, stand=0.16, crop=(0, 0, 1, 1), ratio=0.6, **way):
    h = w * ratio
    with at(x, y, z, **way):
        with at(z=stand):
            box(w + 0.05, 0.035, h + 0.05, ink(0.35), r=0.012)
            picture(file, w, h, y=-0.0185, z=0.025, emit=power if ON[0] else 0.0, crop=crop)
        if stand:
            box(0.06, 0.04, stand + h * 0.3, ink(), y=0.035)
            box(w * 0.36, 0.2, 0.014, ink(), y=0.03, r=0.006)


def keyboard(x, y, z, w=0.42, turn=0, color="#ece6d8"):
    with at(x, y, z, turn, 4):
        box(w, 0.15, 0.016, ink(), r=0.006)
        with merged(paint(color, 0.5)):
            for j in range(4):
                for i in range(12):
                    box(w / 12 - 0.007, 0.027, 0.012, None, -w / 2 + w * (i + 0.5) / 12, -0.05 + 0.034 * j, 0.014, r=0.003, seg=1)


def framed(w, h, x=0, y=0, z=0, file=None, fill="#e8dcc0", rim=None, crop=(0, 0, 1, 1), mat=0.03, emit=0.0, **way):
    """Picture in a frame on the wall, bottom edge at z."""
    with at(x, y, z, **way):
        t = 0.028
        box(w, 0.018, h, paint("#f5f0e4", 0.7), y=0.0, r=0)
        for s in (-1, 1):
            box(t, 0.035, h + t, rim or wood(*WALNUT), s * w / 2, z=-t / 2, r=0.006)
            box(w + t, 0.035, t, rim or wood(*WALNUT), z=(-t / 2 if s < 0 else h - t / 2), r=0.006)
        if file:
            picture(file, w - 2 * mat, h - 2 * mat, y=-0.0105, z=mat, crop=crop, emit=emit)
        elif fill:
            box(w - 2 * mat, 0.004, h - 2 * mat, paint(fill, 0.7), y=-0.01, z=mat, r=0)


def mug(x, y, z, color="#ece6d8", turn=0, size=1.0):
    with at(x, y, z, turn, size=size):
        m = paint(color, 0.3, coat=0.6)
        lathe([(0, 0), (0.036, 0), (0.042, 0.012), (0.042, 0.095), (0.037, 0.095), (0.036, 0.02), (0, 0.02)], m, sharp=60)
        tube([(0.04, 0, 0.078), (0.07, 0, 0.074), (0.074, 0, 0.04), (0.04, 0, 0.024)], 0.007, m)
        cyl(0.037, 0.004, paint("#3a2214", 0.2), z=0.08, b=0)


def pendant(x, y, top, drop, color="#2f5d50", r=0.19, power=16, warm="#ffc27d"):
    """Lamp on a cable from the ceiling."""
    with at(x, y, top):
        tube([(0, 0, 0), (0, 0, -drop)], 0.006, ink())
        with at(z=-drop):
            lathe([(0.025, 0.05), (0.035, 0.0), (0.09, -0.03), (r * 0.9, -0.12), (r, -0.17), (r * 0.96, -0.17), (r * 0.82, -0.115), (0.03, -0.02), (0, -0.02)], paint(color, 0.3, coat=0.7), sharp=70)
            ball(0.05, lit(warm, 14), z=-0.11)
            shine("POINT", power, warm, 0, 0, -0.2, shadow_soft_size=0.08)


def desk_lamp(x, y, z, color="#d8a23c", flip=1, power=7, size=1.0):
    with at(x, y, z, size=size):
        m = paint(color, 0.32, coat=0.6)
        cyl(0.085, 0.022, m, b=0.008)
        tube([(0, 0, 0.02), (-flip * 0.13, 0.02, 0.27)], 0.009, steel(), False)
        tube([(-flip * 0.13, 0.02, 0.27), (flip * 0.12, 0, 0.45)], 0.009, steel(), False)
        ball(0.018, m, -flip * 0.13, 0.02, 0.27)
        with at(flip * 0.14, -0.01, 0.45, roll=flip * -38):
            lathe([(0.02, 0.06), (0.035, 0.03), (0.09, -0.06), (0.084, -0.06), (0.02, 0.02)], m, sharp=70)
            ball(0.032, lit("#ffd9a0", 16), z=-0.03)
            shine("SPOT", power * 3, "#ffc98f", 0, 0, -0.02, (0, 0, -1), spot_size=2.2, spot_blend=0.8, shadow_soft_size=0.05)


def rug(w, d, x, y, *colors):
    with at(x, y, 0.031):
        for i, c in enumerate(colors):
            k = 1 - i * 0.17
            box(w * k, d - (w - w * k), 0.008, cloth(c), z=0.002 * i, r=0.003)
        with merged(cloth("#e8dcc0")):
            for s in (-1, 1):
                for i in range(round(d / 0.035)):
                    box(0.05, 0.007, 0.004, None, s * (w / 2 + 0.022), -d / 2 + 0.018 + 0.035 * i, 0.001, r=0, seg=1)


def curtain(w, h, x, y, z, color, folds=7, deep=0.05, gather=0.0):
    """Hanging cloth; gather = how far it is pulled in at two fifths of its height."""
    bm, rows = bmesh.new(), []
    n = folds * 10
    for j in range(17):
        v = j / 16
        k = 1 - gather * math.exp(-(((v - 0.38) / 0.2) ** 2))
        rows.append([bm.verts.new(((i / n - 0.5) * w * k, math.sin(i / 10 * math.tau) * deep * (1.1 - 0.4 * v) + 0.01 * math.sin(i * 0.9 + 5 * v), h * v)) for i in range(n + 1)])
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    with at(x, y, z):
        mesh(bm, cloth(color), 80).modifiers.new("s", "SOLIDIFY").thickness = 0.008


def sheet(w, h, x, y, z, color="#fbf6e9", lines=0, line="#7c8f99", **way):
    """Paper, with a few written lines."""
    with at(x, y, z, **way):
        box(w, h, 0.003, paint(color, 0.8), r=0.001, seg=1)
        for i in range(lines):
            box(w * rnd.uniform(0.5, 0.78), h * 0.022, 0.001, paint(line, 0.7), -w * 0.04, h * (0.36 - 0.72 * i / max(lines - 1, 1)), 0.003, r=0, seg=1)


def pin(w, h, x, y, z, color, turn=0, lines=0):
    """Note on the wall."""
    with at(x, y, z, roll=turn), at(lean=90):
        sheet(w, h, 0, 0, 0, color, lines, "#5a5046")
        ball(0.012, paint("#c0392b", 0.3, coat=0.6), 0, h * 0.42, 0.012)


def cup_of_pens(x, y, z, n=6, size=1.0, color="#2f5d50"):
    with at(x, y, z, size=size):
        lathe([(0, 0), (0.045, 0), (0.05, 0.12), (0.045, 0.12), (0.042, 0.01), (0, 0.01)], paint(color, 0.4, coat=0.5))
        for i in range(n):
            g = math.tau * i / n
            c = ["#d8a23c", "#a4432f", "#ece6d8", "#33424a", "#7b8f6a"][i % 5]
            tube([(0.012 * math.cos(g), 0.012 * math.sin(g), 0.02), (0.055 * math.cos(g), 0.04 * math.sin(g), 0.2 + 0.03 * (i % 3))], 0.007, paint(c, 0.4), False)


def ring(r, t, mat, x=0, y=0, z=0, **way):
    """Closed ring that looks at the viewer."""
    with at(x, y, z, **way):
        tube([(r * math.cos(math.tau * i / 48), 0, r * math.sin(math.tau * i / 48)) for i in range(49)], t, mat, False)


def tripod(x, y, h, mat=None, spread=0.32):
    mat = mat or ink()
    with at(x, y):
        for i in range(3):
            g = math.radians(90 + 120 * i)
            tube([(0, 0, h * 0.72), (spread * math.cos(g), spread * math.sin(g), 0)], 0.013, mat, False)
        tube([(0, 0, h * 0.5), (0, 0, h)], 0.013, mat, False)
