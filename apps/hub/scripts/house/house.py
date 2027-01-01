"""The crocodile house of the hub: roof = head, eave = upper jaw, pier = lower jaw, the open mouth holds one room per app.
blender -b --factory-startup -P house.py -- --sun night|dawn|day|dusk --lamps on --width 1200 --samples 64 --out x.png"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from canal import *
import rooms
from props import label, plant

ROOM, LIDS = arg("room", ""), arg("lids", "open")
DEEP, HIGH, EAVE = 3.0, 2.5, 8.9
FLOOR = [0.6, 3.3, 6.0, 10.0]
ROOMS = {  # left, right, floor, wall colour
    "commerce": (-6.6, -2.8, 0, "#c58a3f"),
    "hall": (-2.8, -0.5, 0, "#e7dcc3"),
    "toolboxes": (-0.5, 2.9, 0, "#6b7f86"),
    "hardware": (2.9, 6.6, 0, "#33424a"),
    "community": (-6.6, -2.9, 1, "#b65c42"),
    "versus": (-2.9, 0.2, 1, "#5b2c38"),
    "stream": (0.2, 3.3, 1, "#2d3d38"),
    "design": (3.3, 6.6, 1, "#ece6d8"),
    "crocnotes": (-6.6, -2.4, 2, "#8da189"),
    "crocbyte": (-2.4, 2.5, 2, "#31524c"),
    "canva": (2.5, 6.6, 2, "#d9cdb8"),
    "tarot": (-1.5, 1.5, 3, "#4b1e2c"),
}
IVORY, TRIM = paint("#f4ecd9", 0.26, coat=0.6), paint("#e9dfc8", 0.45, grit=0.2)


def hide(color="#256a4c", size=5.0):
    """Crocodile skin: small plates, darker in the grooves."""

    def build(m, nodes, wire, b):
        c, v, r, u, n = [nodes.new("ShaderNode" + k) for k in ("TexCoord", "TexVoronoi", "ValToRGB", "Bump", "TexNoise")]
        v.feature, v.inputs["Scale"].default_value = "DISTANCE_TO_EDGE", size
        n.inputs["Scale"].default_value = 3
        e = r.color_ramp.elements
        e[0].position, e[1].position = 0.0, 0.16
        e[0].color, e[1].color = (*[x * 0.45 for x in rgb(color)], 1), (*rgb(color), 1)
        u.inputs["Strength"].default_value, u.inputs["Distance"].default_value = 0.7, 0.05
        wire(c.outputs["Object"], v.inputs["Vector"])
        wire(v.outputs["Distance"], r.inputs["Fac"])
        wire(r.outputs["Color"], b.inputs["Base Color"])
        wire(r.outputs["Color"], u.inputs["Height"])
        wire(u.outputs["Normal"], b.inputs["Normal"])
        b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = 0.42, 0.35, 0.2

    return material(("hide", color, size), build)


# ---------- the head ----------
def jaw(a, b, t, cy=1.7):
    """Jaw line seen from above: t = -1 left side, 0 front middle, 1 right side."""
    g = math.radians(-90 + 118 * t)
    r = (abs(cos(g)) ** 4 + abs(sin(g)) ** 4) ** -0.25
    return a * r * cos(g), cy + b * r * sin(g)


def roof(t, v):
    x, y = jaw(7.55 - 2.5 * v**2.4, 3.9 - 1.9 * v**1.7, t)
    y -= 1.25 * math.exp(-((x / 2.1) ** 2)) * max(0, 1 - (v / 0.42) ** 2)
    smile = 0.17 * math.exp(-(((abs(x) - 3.3) / 1.2) ** 2)) - 0.3 * math.exp(-((x / 1.7) ** 2)) - 0.3 * math.exp(-(((abs(x) - 6.1) / 0.9) ** 2))
    return Vector((x, y, EAVE + 3.9 * v + smile * max(0, 1 - v * 1.6) ** 2))


def cheek(t, v):
    x, y = jaw(7.25, 2.6, t)
    return Vector((x, y, 0.6 + 8.4 * v))


def chin(t, z=0.42):
    return Vector((*jaw(7.85, 4.4, t), z))


def tooth(size, x, y, z, up=False, turn=0, tilt=0):
    s = size * (1 if up else -1)
    with at(x, y, z, turn, tilt):
        lathe([(0, s), (0.1 * size, 0.94 * s), (0.24 * size, 0.62 * s), (0.33 * size, 0.24 * s), (0.36 * size, -0.12 * s), (0, -0.12 * s)], IVORY, seg=16, sharp=80)


def arch(w, straight, round_, n=20):
    """Outline of a window with a round top, half width w."""
    return [(w, 0), *[(w * cos(math.pi * i / n), straight + round_ * sin(math.pi * i / n)) for i in range(n + 1)], (-w, 0)]


def in_attic(p):
    return -0.1 <= p.y < 5.3 and abs(p.x) < 1.75 and p.z < FLOOR[3] + 2.6 or -2.3 < p.y < 0 and in_window(p, 0.03)


def in_window(p, grow=0.0):
    x, z = abs(p.x), p.z - FLOOR[3]
    if 0 <= p.y < 5.3 and x < 1.75 and z < 2.5:
        return True
    return p.y < 0 and x < 1.7 + grow and -0.25 < z < 1.15 + 1.25 * math.sqrt(max(0, 1 - (x / (1.7 + grow)) ** 2)) + grow


def head():
    skin_, gold = hide(), brass()
    with part("head"):
        with merged(scales(*TILE)):
            tiles(lambda t, v: roof(t, 0.12 + 0.88 * v), 12, 0.62, blocked=in_attic, keep=lambda p: not in_window(p, 0.12) and (p.y > 1 or (p.x / 1.95) ** 2 + ((p.z - EAVE - 0.2) / 0.95) ** 2 > 1))
            tiles(cheek, 27, 0.5, lambda p: abs(p.x) > 6.86, blocked=in_attic)
        # under the tiles
        bm = bmesh.new()
        grid = [[bm.verts.new(roof(-1 + i / 60, j / 12) + Vector((0, 0.07, -0.05))) for i in range(121)] for j in range(13)]
        for a, b in zip(grid, grid[1:]):
            for i in range(120):
                if not in_window((a[i].co + b[i + 1].co) / 2, 0.05):
                    bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        bm.faces.new(grid[-1])
        mesh(bm, paint("#0e2c24", 0.6))
        # soffit, lip, gutter, teeth
        bm = bmesh.new()
        out = [roof(-1 + i / 60, 0) for i in range(121)]
        bm.faces.new([bm.verts.new((p.x, p.y, p.z - 0.06)) for p in out])
        mesh(bm, paint("#b7a27e", 0.6))
        tube([(p.x, p.y, p.z - 0.05) for p in out], 0.21, skin_, False)
        tube([(p.x * 1.012, p.y - 0.15, p.z + 0.15) for p in out], 0.05, gold, False)
        for x, size in ((0.42, 0.62), (1.12, 0.68), (1.85, 0.6), (2.5, 0.46), (3.1, 0.4), (3.7, 0.46), (4.3, 0.58), (5.0, 0.8), (5.85, 1.35), (6.55, 0.8), (7.05, 0.5)):
            for s in (-1, 1):
                p = min(out, key=lambda q: abs(q.x - s * x) + (9 if q.y > 1.7 else 0))
                tooth(size * 1.05, p.x, p.y + 0.02, p.z - 0.17, turn=s * (55 if x > 6 else 20 if x > 5 else 0), tilt=rnd.uniform(-5, 5))
        # the end of the snout with its two nostrils
        p = roof(0, 0.05)
        skin([(0, p.y + 0.12, EAVE + 0.36, 0.5, 2.1, 0.9, 0.86), *[(s * 0.98, p.y + 0.04, EAVE + 0.42, 0.5, 1.3, 0.95, 0.98) for s in (-1, 1)]], skin_, 0.035, 8)
        for s in (-1, 1):
            with at(s * 0.98, p.y - 0.36, EAVE + 0.5, turn=s * 16, lean=74):
                lathe([(0.0, -0.02), (0.17, -0.02), (0.2, 0.06), (0.25, 0.1), (0.31, 0.06), (0.36, -0.08)], skin_, sharp=80)
                cyl(0.175, 0.02, paint("#050606", 0.9), z=0.0)
        eyes(skin_, gold)
        # crest
        for i in range(7):
            x = -1.65 + 0.55 * i
            s = 0.62 + 0.42 * cos((i - 3) / 3 * 1.35)
            poly([(-0.27 * s, 0), (0.27 * s, 0), (0.06, 0.78 * s), (-0.06, 0.78 * s)], 0.16, scales(*TILE), x, 0.5, EAVE + 3.82, 0.03)
        window(gold)


def eyes(skin_, gold):
    for s in (-1, 1):
        with at(s * 3.35, 0, 12.72, turn=s * 7):
            skin([(0, 0.1, 0, 1.5), (0, 0.9, -0.5, 1.7), (s * 0.5, 0.3, -0.9, 1.35), (-s * 0.5, 0.3, -0.8, 1.2)], skin_, 0.05)
            with at(y=-0.62):
                eye(1.12)
                for i in range(9):  # brow plates
                    g = math.radians(24 + 16.5 * i)
                    with at(1.36 * cos(g), 0.12, 1.36 * sin(g), roll=90 - math.degrees(g)):
                        box(0.36, 0.5, 0.2, scales(*TILE), r=0.07)
                tube([(1.2 * cos(math.radians(g)), -0.28, 1.2 * sin(math.radians(g))) for g in range(0, 361, 6)], 0.085, gold, False)
                lid(1.19, 0.4 if LIDS == "open" else -0.35, scales("#1a5a45", "#2c7a59"))
                lid(1.17, -0.8 if LIDS == "open" else -0.35, scales("#1a5a45", "#2c7a59"), False)


def lid(r, cut, mat, upper=True):
    """Part of a ball shell above (or below) the height cut * r, open to the back."""
    bm = bmesh.new()
    n, rows = 40, 12
    a0 = math.asin(cut)
    a1 = math.pi / 2 if upper else -math.pi / 2
    grid = []
    for j in range(rows + 1):
        a = a0 + (a1 - a0) * j / rows * 0.985
        grid.append([bm.verts.new((r * cos(a) * sin(g), -r * cos(a) * cos(g), r * sin(a))) for g in [math.radians(-100 + 200 * i / n) for i in range(n + 1)]])
    for p, q in zip(grid, grid[1:]):
        for i in range(n):
            bm.faces.new((p[i], p[i + 1], q[i + 1], q[i]))
    o = mesh(bm, mat, 80)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness, s.offset = 0.07, 1


def eye(r):
    """Glowing ball; the pupil is a separate object, so the page can move its own."""

    def build(m, nodes, wire, b):
        c, g, d, k = [nodes.new("ShaderNode" + n) for n in ("TexCoord", "SeparateXYZ", "CombineXYZ", "ValToRGB")]
        l = nodes.new("ShaderNodeVectorMath")
        l.operation = "LENGTH"
        e = k.color_ramp.elements
        e[0].position, e[0].color = 0.0, (*rgb("#ffd45e"), 1)
        e[1].position, e[1].color = 1.0, (*rgb("#f3e7c4"), 1)
        for pos, col in ((0.45, "#f5a623"), (0.62, "#b8570f"), (0.68, "#5a2a08"), (0.72, "#f0dfb4")):
            k.color_ramp.elements.new(pos).color = (*rgb(col), 1)
        wire(c.outputs["Object"], g.inputs[0])
        wire(g.outputs["X"], d.inputs["X"])
        wire(g.outputs["Z"], d.inputs["Y"])
        wire(d.outputs[0], l.inputs[0])
        wire(l.outputs["Value"], k.inputs["Fac"])
        wire(k.outputs["Color"], b.inputs["Base Color"])
        wire(k.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = (1.7 if NIGHT else 0.25) if LAMPS or ROOM else 0.9
        b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = 0.2, 1.0, 0.03

    ball(r, material(("eye", LAMPS), build), seg=48)
    if arg("pupil", "on") == "on":
        ball(1, paint("#060606", 0.12, coat=1), y=-r * 0.72, sx=0.15, sy=0.35, sz=0.6)


def window(gold):
    """The attic window between the eyes."""
    z, front = FLOOR[3], -2.75
    outer, inner = arch(1.86, 1.15, 1.42), arch(1.5, 1.05, 1.1)
    bm = bmesh.new()
    a, b = [bm.verts.new((x, front, h - 0.18)) for x, h in outer], [bm.verts.new((x, front, h)) for x, h in inner]
    c, d = [bm.verts.new((x, 0.9, h - 0.18)) for x, h in outer], [bm.verts.new((x, 2.6, h)) for x, h in inner]
    for p, q in ((a, b), (a, c), (b, d)):
        for i in range(len(p) - 1):
            bm.faces.new((p[i], p[i + 1], q[i + 1], q[i]))
    with at(z=z):
        mesh(bm, TRIM)
        tube([(x * 1.02, front - 0.02, h - 0.16) for x, h in outer], 0.09, gold, False)
        box(3.9, 0.5, 0.16, TRIM, y=front + 0.12, z=-0.2, r=0.04)


# ---------- the lower jaw: pier, paws, tail ----------
def pier():
    skin_ = hide()
    with part("pier"):
        with merged(wood("#5b4330", "#a07a52", "y", 0.6)):
            for i in range(66):
                x = -7.6 + 15.2 * i / 65
                y = 1.7 - 4.4 * (1 - min(abs(x) / 7.85, 1) ** 4) ** 0.25
                back = 0.05 if abs(x) < 6.7 else 2.4
                box(0.215, back - y, 0.07, None, x, (back + y) / 2, 0.38 + rnd.uniform(-0.006, 0.006), r=0.008, seg=1)
        with merged(paint("#e8dcc0", 0.42, coat=0.3, vary=0.08, grit=0.25)):
            for row, (z, gap) in enumerate(((0.02, 0.78), (-0.42, 0.78))):
                for t, p, d in walk(lambda s: chin(s, z), gap, gap / 2 * (row % 2)):
                    with at(p.x, p.y + 0.12, p.z, turn=math.degrees(math.atan2(d.y, d.x))):
                        box(gap * 0.96, 0.3, 0.4, None, r=0.07, seg=2)
        line = [chin(-1 + i / 90) for i in range(181)]
        door = [p for p in line if p.x < -2.75], [p for p in line if p.x > -0.55]
        for piece in door:
            tube([(p.x, p.y, p.z) for p in piece], 0.16, skin_, False)
        for k, (t, p, d) in enumerate(walk(chin, 0.62, 0.2)):
            if not -3.1 < p.x < -0.2 and not 4.7 < abs(p.x) < 7.2 and p.y < 1.4:
                tooth([0.4, 0.28, 0.5, 0.32][k % 4], p.x, p.y - 0.02, p.z + 0.1, True, math.degrees(math.atan2(d.y, d.x)), rnd.uniform(-4, 4))
        for i in range(3):
            box(2.0, 0.42, 0.07, wood("#5b4330", "#a07a52", "x", 0.6), -1.65, -2.75 - 0.36 * i, 0.27 - 0.16 * i, seg=1)
        for s in (-1, 1):
            paw(s, skin_)


def paw(s, mat):
    with at(s * 5.95, -2.62, 0.55):
        balls = chain([(s * 2.6, 2.4, -0.1), (s * 1.5, 1.0, 0.25), (0, 0, 0.1)], 0.62, 0.46)
        tips = []
        for i in range(4):
            x = -0.62 + 0.42 * i
            pts = [(x * 0.6, 0, 0.05), (x, -0.42, 0.12), (x * 1.15, -0.66, -0.18), (x * 1.2, -0.7, -0.46)]
            balls += chain(pts, 0.23, 0.15)
            tips.append(pts[-1])
        skin(balls, mat, 0.035)
        for x, y, z in tips:
            with at(x, y - 0.06, z - 0.02, lean=-12):
                lathe([(0, -0.36), (0.03, -0.3), (0.09, -0.12), (0.115, 0.03), (0, 0.06)], IVORY, seg=14, sharp=80)


def tail():
    skin_ = hide()
    way = curve([(6.0, 5.8, 0.2), (8.7, 4.3, 0.4), (10.0, 2.4, 1.2), (10.5, 1.2, 2.9), (10.1, 0.8, 5.0), (9.75, 0.6, 6.7), (10.25, 0.45, 8.1), (11.15, 0.4, 8.45), (11.75, 0.4, 7.75)], 14)
    n = len(way) - 1
    size = lambda i: 1.2 * (1 - i / n) ** 0.85 + 0.13
    with part("tail"):
        skin([(*p, size(i)) for i, p in enumerate(way)], skin_, 0.05, 4)
        run, want = 0.0, 1.6
        for i in range(1, n):
            run += (way[i] - way[i - 1]).length
            if run < want:
                continue
            r, d = size(i), (way[i + 1] - way[i - 1]).normalized()
            want = run + max(0.24, r * 0.62)
            up = Vector((-d.z, 0, d.x)).normalized()
            h = 0.22 + 0.62 * r
            stack.append(frame(way[i] + up * (r * 0.86), d, up))
            poly([(-h * 0.42, -0.1), (h * 0.42, -0.1), (h * 0.02, h), (-h * 0.16, h * 0.98)], 0.1 + 0.08 * r, scales(*TILE), y=-0.05 - 0.04 * r, r=0.02)
            stack.pop()
        x, y, z = way[-1]
        lantern(x, y, z - 0.12, 1.25, 90)


# ---------- the mouth: floors, walls, rooms ----------
def shell():
    dark = paint("#5d4630", 0.6)
    with part("shell"):
        for z in (0.6, 3.3, 6.0, 8.7):
            box(13.4, DEEP + 0.1, 0.2, dark, 0, DEEP / 2 + 0.02, z - 0.21, r=0)
            if z > 1:
                box(13.6, 0.16, 0.24, TRIM, 0, -0.06, z - 0.22, r=0.03)
                box(13.7, 0.24, 0.05, TRIM, 0, -0.08, z + 0.005, r=0.02)
        for z, floor in ((0.6, 0), (3.3, 1), (6.0, 2)):
            edges = sorted({e for a, b, f, _ in ROOMS.values() if f == floor for e in (a, b)})
            for x in edges:
                outer = abs(x) > 6.5
                w = 0.34 if outer else 0.16
                cx = x + (0.1 if x > 0 else -0.1) if outer else x
                box(w, DEEP, HIGH, TRIM, cx, DEEP / 2, z, r=0)
                box(w + 0.1, 0.16, HIGH, TRIM, cx, -0.02, z, r=0.025)
                for s in (-1, 1) if not outer else (-1 if x > 0 else 1,):  # brackets
                    with at(cx + s * (w / 2 + 0.05), -0.05, z + HIGH):
                        poly([(0, 0), (s * 0.42, 0), (s * 0.3, -0.07), (s * 0.13, -0.17), (s * 0.06, -0.32), (0, -0.44)], 0.07, TRIM, r=0.008)


def plain_room(name):
    a, b, f, color = ROOMS[name]
    w, x, z = b - a - 0.16, (a + b) / 2, FLOOR[f]
    deep = DEEP if f < 3 else 5.2
    with part(name), at(x, 0 if f < 3 else -2.5, z):
        box(w, 0.1, HIGH if f < 3 else 2.3, paint(color, 0.75, grit=0.3), y=deep - 0.05, r=0)
        for s in (-1, 1) if f < 3 else ():
            box(0.03, deep, HIGH, paint(color, 0.75, grit=0.3), x=s * (w / 2 - 0.01), y=deep / 2, r=0)
        with merged(wood("#6b4426", "#a9753f", "y", 0.38)):
            n = max(6, round(w / 0.2))
            for i in range(n):
                box(w / n - 0.006, deep, 0.03, None, -w / 2 + w * (i + 0.5) / n, deep / 2, 0, r=0.004, seg=1)


def lamps(name):
    a, b, f, _ = ROOMS[name]
    if LAMPS:
        with part(name), at((a + b) / 2, 0 if f < 3 else -2.0, FLOOR[f]):
            power = 42 * (b - a) / 3.5
            light("AREA", power, "#ffc98f", 0, 0.75, HIGH - 0.12 if f < 3 else 1.95, (0, 1.5, 0.4), size=1.2)


# ---------- outside ----------
def yard():
    boat(3.35, -4.4, 5)
    for a in ((-4.9, -4.3, 0.42, 1.0, 20), (-4.2, -4.75, 0.3, 0, 160), (-5.5, -4.8, 0.32, 0, 250), (0.5, -5.0, 0.34, 0.85, 70), (1.05, -4.7, 0.24, 0, 200), (6.0, -4.9, 0.4, 0.95, 120), (6.6, -4.5, 0.28, 0, 10), (5.6, -5.25, 0.25, 0, 300)):
        lotus(*a)
    duck(-3.1, -4.6, 1.0, 12), duck(-2.55, -4.85, 0.62, 5), duck(-2.15, -4.7, 0.55, 22)
    with part("jar"):
        for x, y, k in ((-6.0, -1.0, 1.0), (-5.35, -1.35, 0.72)):
            lathe([(0, 0), (0.2 * k, 0), (0.35 * k, 0.2 * k), (0.4 * k, 0.44 * k), (0.32 * k, 0.68 * k), (0.23 * k, 0.76 * k), (0.28 * k, 0.82 * k), (0.2 * k, 0.82 * k)], paint("#6b3a22", 0.3, coat=0.6, vary=0.3), x, y, 0.45)
            cyl(0.25 * k, 0.04, wood(), x, y, 0.45 + 0.82 * k)
    with part("pots"):
        plant(5.9, -1.1, 0.45, 1.15), plant(5.2, -1.45, 0.45, 0.8, color="#4c8a4a")
    # name board over the door
    with part("sign"), at(-1.65, -0.34, 2.8):
        box(1.98, 0.07, 0.5, paint("#0f1213", 0.4, coat=0.4), r=0.03)
        for z in (0.0, 0.47):
            box(1.98, 0.09, 0.03, brass(), z=z, y=-0.005, r=0.01)
        picture(label("house"), 1.8, 0.39, 0, -0.045, 0.055, emit=0.5 if LAMPS else 0)
    for s in (-1, 1):
        with part("lamp"):
            tube([(s * 6.8, 0.1, 3.5), (s * 7.05, -0.35, 3.62), (s * 7.12, -0.6, 3.5)], 0.03, brass()), lantern(s * 7.12, -0.6, 3.48, 0.9, 24)
    # banana plants beside the house
    banana(-8.0, 1.6, 2.7, 1.0), banana(-8.75, 2.4, 1.7, 0.75)


MOOD = {  # sky light, then the sun: power, colour, where it stands; then the soft light from the viewer
    "night": (("#5a78b8", 0.05), None, None),
    "dawn": (("#c3b7dc", 0.34), (3.0, "#ffc7a0", (-24, -15, 8)), (420, "#e6d6ff")),
    "day": (("#dcebff", 0.75), (4.2, "#fff0d6", (-14, -18, 26)), (900, "#ffffff")),
    "dusk": (("#8f86c4", 0.2), (3.4, "#ff9455", (24, -15, 6.5)), (260, "#b9a2f0")),
}


def sky():
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    (color, power), sun, soft = MOOD[SUN]
    bg.inputs["Color"].default_value, bg.inputs["Strength"].default_value = (*rgb(color), 1), power
    with part("sky"):
        if sun:
            light("SUN", sun[0], sun[1], *sun[2], (0, 0, 4), angle=0.03)
            light("AREA", *soft, 6, -26, 14, (0, 0, 6), size=18)
        else:
            light("AREA", 5200, "#8fb2ff", -15, -9, 24, (0, 1, 9), size=7)
            light("AREA", 2600, "#7aa0ff", 17, 12, 20, (2, 1, 9), size=6)
            light("AREA", 620, "#9db6e8", 2, -26, 11, (0, 0, 6), size=16)
        if LAMPS and SUN in ("night", "dusk"):  # the pier shines up on the face
            for x in (-4.6, 4.6):
                light("AREA", 520 if NIGHT else 300, "#ffb46a", x, -6.5, 1.0, (x * 0.5, 0, 10.5), size=1.6)


# ---------- picture ----------
FRAME = (-9.7, 12.4, -2.3, 14.6)  # left, right, bottom, top in the plane y = 0
EYE = Vector((0.0, -26.0, 7.6))


def camera(shot, width):
    l, r, b, t = FRAME
    s = bpy.context.scene
    cam = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", cam)
    s.collection.objects.link(o)
    s.camera = o
    o.location, o.rotation_euler = EYE, (math.pi / 2, 0, 0)
    cam.sensor_fit, cam.sensor_width, cam.lens = "HORIZONTAL", 36, 36 * -EYE.y / (r - l)
    cam.shift_x, cam.shift_y = ((l + r) / 2 - EYE.x) / (r - l), ((b + t) / 2 - EYE.z) / (r - l)
    s.render.use_border = s.render.use_crop_to_border = shot != "house"
    if shot != "house":
        x, y, w, h = [v / 100 for v in boxes()[shot][1]]
        width = round(width / w)
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = x, x + w, 1 - y - h, 1 - y
    s.render.resolution_x, s.render.resolution_y = width, round(width * (t - b) / (r - l))
    s.render.resolution_percentage = 100


def percent(x, y, z):
    """Where a point lands in the picture, in percent from the left and the top."""
    k = -EYE.y / (y - EYE.y)
    l, r, b, t = FRAME
    return round((EYE.x + (x - EYE.x) * k - l) / (r - l) * 100, 3), round((t - EYE.z - (z - EYE.z) * k) / (t - b) * 100, 3)


def boxes():
    """Per room its opening and its close-up (8:5, a little of the frame around it): left, top, width, height in percent."""
    out, flat = {}, (FRAME[3] - FRAME[2]) / (FRAME[1] - FRAME[0])
    for name, (a, b, f, _) in ROOMS.items():
        y, top = (0, HIGH) if f < 3 else (-2.75, 2.2)
        (l, t), (r, d) = percent(a, y, FLOOR[f] + top), percent(b, y, FLOOR[f])
        w = max(r - l, (d - t) * flat * 1.6) * 1.04
        h = w / 1.6 / flat
        out[name] = [[round(v, 3) for v in q] for q in ((l, t, r - l, d - t), ((l + r - w) / 2, (t + d - h) / 2, w, h))]

    def around(x, r):
        (l, t), (e, d) = percent(x - r, -1.4, 12.72 + r), percent(x + r, -1.4, 12.72 - r)
        return [l, t, round(e - l, 3), round(d - t, 3)]

    # the two irises, for the page's own pupils; "lids" = strip with both eyes, rendered with --lids closed for the blink
    out["eyes"] = [around(-3.52, 0.72), around(3.52, 0.72)]
    a, b = around(-3.5, 1.4), around(3.5, 1.4)
    out["lids"] = [[a[0], a[1], round(b[0] + b[2] - a[0], 3), a[3]]] * 2
    out["face"] = [[10, 0, 68, 34]] * 2  # what the intro shows while its camera is close
    return out


def spot(name):
    a, b, f, _ = ROOMS[name]
    return at((a + b) / 2, 0 if f < 3 else -2.5, FLOOR[f])


if __name__ == "__main__":
    sky()
    water()
    shell()
    head()
    pier()
    tail()
    yard()
    for room in ROOMS:
        plain_room(room)
        lamps(room)
        with part(room), spot(room):
            rooms.furnish(room, ROOMS[room][1] - ROOMS[room][0] - 0.16, LAMPS)
    if arg("boxes", ""):
        json.dump(boxes(), open(arg("boxes", ""), "w"), indent=1)
    # "house" = all of it with the croc at the door; a room = its close-up with the croc at work there
    shots = list(ROOMS) if ROOM == "all" else (ROOM or "house").split(",")
    for shot in shots:
        old = set(bpy.data.objects)
        if shot not in ("lids", "face"):
            with part("croc"), spot(shot) if shot in ROOMS else at(-1.65, -1.5, 0.45):
                rooms.work(arg("act", "") or shot)
        camera(shot, arg("width", 1200))
        shoot(arg("out", "house.png").replace("%", shot), arg("samples", 48), arg("exposure", 0.0))
        for o in set(bpy.data.objects) - old:
            bpy.data.objects.remove(o)
