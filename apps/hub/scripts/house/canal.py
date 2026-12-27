"""What the house and the places on the canal share: time of day, roof tiles, lamps, boats, what grows and swims on the water."""
import sys

from kit import *

bpy.ops.wm.read_factory_settings(use_empty=True)
from props import WALNUT, leaf, parcel

sin, cos = math.sin, math.cos
ARGV = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(ARGV[ARGV.index("--" + name) + 1]) if "--" + name in ARGV else default


SUN, LAMPS = arg("sun", "night"), arg("lamps", "on") == "on"
NIGHT = SUN == "night"
TILE = "#1d5c46", "#4a9c72"


def walk(line, gap, start=0.0):
    """Places at equal distance along line(t): (t, point, direction)."""
    n, out, run, want = 700, [], 0.0, start
    p = line(-1)
    for i in range(1, n + 1):
        t = -1 + 2 * i / n
        q = line(t)
        run += (q - p).length
        if run >= want and (q - p).length > 0:
            out.append((t, q, (q - p).normalized()))
            want += gap
        p = q
    return out


def frame(p, right, up):
    """Matrix at p: x along the row, z up the surface, -y to the outside."""
    back = up.cross(right).normalized()
    right = back.cross(up).normalized()
    return Matrix.Translation(p) @ Matrix((right, back, up)).transposed().to_4x4()


def tile(m, w, h, thick=0.035):
    bm = bmesh.new()
    edge = [(-0.5, 0.05), (-0.5, -0.62), (-0.36, -0.86), (0, -1), (0.36, -0.86), (0.5, -0.62), (0.5, 0.05)]
    low = [bm.verts.new((x * w, 0, z * h)) for x, z in edge]
    top = [bm.verts.new((x * w * 0.94, -thick, z * h * 0.97)) for x, z in edge]
    a, b = bm.verts.new((0, -thick * 2.6, 0.05 * h)), bm.verts.new((0, -thick * 2.9, -0.7 * h))
    for i in range(6):
        bm.faces.new((low[i], low[i + 1], top[i + 1], top[i]))
    for f in ((top[0], top[1], b, a), (top[1], top[2], b), (top[2], top[3], b), (top[3], top[4], b), (top[4], top[5], b), (top[5], top[6], a, b)):
        bm.faces.new(f)
    stack.append(stack[-1] @ m @ Matrix.Rotation(math.radians(-7), 4, "X"))
    mesh(bm, None)
    stack.pop()


def tiles(surface, rows, w, keep=lambda p: True, blocked=lambda p: False):
    """Rows of glazed tiles on surface(t, v): t = -1 left to 1 right, v = 0 eave to 1 ridge."""
    h = (surface(0, 1) - surface(0, 0)).length / rows * 1.75
    for j in range(rows + 1):
        v = j / rows
        for t, p, d in walk(lambda s: surface(s, v), w, w / 2 * (j % 2)):
            if keep(p):
                up = (surface(t, min(v + 0.02, 1.02)) - surface(t, v)).normalized()
                n = h
                while n > 0.1 and blocked(p - up * n):  # no tip hangs into a room under the roof
                    n *= 0.8
                tile(frame(p, d, up), w * 0.97, n)


def lantern(x, y, z, size=1.0, power=30, color="#ffb45e"):
    """Hangs from (x, y, z)."""
    gold = paint("#8a6a35", 0.35, 1.0)
    with at(x, y, z, size=size):
        tube([(0, 0, 0), (0, 0, -0.16)], 0.012, gold, False)
        lathe([(0, -0.14), (0.05, -0.16), (0.2, -0.28), (0.2, -0.31), (0, -0.31)], gold, seg=8)
        lathe([(0, -0.31), (0.15, -0.31), (0.17, -0.45), (0.12, -0.66), (0, -0.66)], glow(color, 7 if LAMPS else 0.02), seg=24)
        for i in range(6):
            g = math.tau * i / 6
            tube([(0.17 * cos(g), 0.17 * sin(g), -0.3), (0.19 * cos(g), 0.19 * sin(g), -0.46), (0.13 * cos(g), 0.13 * sin(g), -0.67)], 0.01, gold)
        cyl(0.15, 0.05, gold, z=-0.71)
        if LAMPS:
            light("POINT", power, color, 0, -0.1, -0.86, shadow_soft_size=0.12)


def hull(paintwork=None):
    """Canal boat, 3.8 m long, bow and stern along x, the water at z = 0.03."""
    bm, last = bmesh.new(), None
    for i in range(33):
        t = -1 + i / 16
        w, top, low = 0.5 * max(0.03, 1 - abs(t) ** 2.8) ** 0.75, 0.4 + 0.34 * abs(t) ** 3, 0.42 * abs(t) ** 3.5
        half = [math.pi * a / 10 for a in range(11)]
        ring_ = [(w * cos(a), top - (top - low) * sin(a) ** 0.7) for a in half] + [(w * 0.9 * cos(a), top - (top - low - 0.06) * sin(a) ** 0.7) for a in reversed(half)]
        now = [bm.verts.new((1.9 * t, p, q)) for p, q in ring_]
        if last:
            for a in range(22):
                bm.faces.new((last[a], last[(a + 1) % 22], now[(a + 1) % 22], now[a]))
        else:
            bm.faces.new(now)
        last = now
    bm.faces.new(last)
    mesh(bm, paintwork or wood(*WALNUT), 40)
    for k in (-1.1, 0.95):
        box(0.24, 0.8, 0.035, wood(), k, 0, 0.3)


def boat(x, y, turn):
    """A canal boat with today's deliveries."""
    with part("boat"), at(x, y, -0.03, turn=turn):
        hull()
        parcel(0.52, 0.42, 0.34, -0.42, 0.02, 0.1, 6), parcel(0.36, 0.34, 0.28, 0.12, -0.04, 0.1, -9, tape="#b4472f"), parcel(0.3, 0.28, 0.2, -0.4, 0.0, 0.44, -14, tape="#f4ecd9")
        for a, b, c in ((0.52, -0.1, 0.2), (0.7, 0.08, 0.2), (0.6, 0.0, 0.36)):
            ball(0.12, paint("#6f9a3c", 0.45), a, b, c, sz=0.94)
        tube([(1.3, 0, 0.2), (1.33, 0, 1.1), (1.24, 0, 1.42), (1.02, 0, 1.46)], 0.025, wood(*WALNUT))
        lantern(1.0, 0, 1.45, 0.8, 26)


def lotus(x, y, r, flower=0.0, turn=0):
    with part("lotus"), at(x, y, 0.012, turn=turn):
        with at(lean=-90):
            poly([(0, 0), *[(r * cos(math.radians(g)), r * sin(math.radians(g))) for g in range(14, 347, 14)]], 0.02, paint("#2f7d4a", 0.35, coat=0.5, vary=0.2), r=0.004)
        if flower:
            with at(-r * 0.3, r * 0.2, 0.05, size=flower):
                for n, out, size in ((9, 58, 0.17), (8, 34, 0.16), (5, 12, 0.13)):
                    for i in range(n):
                        with at(turn=360 / n * i + out, lean=-out):
                            ball(size, paint("#f2b8c6", 0.4, sheen=0.3), z=size * 0.9, sx=0.42, sy=0.16)
                ball(0.05, paint("#e9b44c", 0.5), z=0.07)


def duck(x, y, size, turn):
    yellow = paint("#f0bd3a", 0.28, coat=0.7)
    with part("duck"), at(x, y, 0.02, turn=turn, size=size):
        ball(0.24, yellow, z=0.1, sx=1.2, sz=0.72), ball(0.1, yellow, 0.25, 0, 0.2, sx=0.9, sz=0.6, roll=30), ball(0.155, yellow, -0.15, 0, 0.36)
        ball(0.075, paint("#d9622b", 0.35, coat=0.5), -0.3, 0, 0.335, sy=0.9, sz=0.4)
        for k in (-1, 1):
            ball(0.022, paint("#14100c", 0.2, coat=1), -0.25, k * 0.085, 0.4)


def banana(x, y, h, k):
    with part("banana"), at(x, y, 0):
        tube([(0, 0, 0), (0.05, 0, h * 0.5), (0, 0, h)], 0.17 * k, paint("#6f8f3f", 0.5, vary=0.3))
        for i in range(9):
            g, l, up = math.radians(40 * i + 12), k * rnd.uniform(1.7, 2.3), k * rnd.uniform(0.8, 1.5)
            a, b = cos(g) * l, sin(g) * l * 0.6
            leaf([(0, 0, h - 0.15), (a * 0.25, b * 0.25, h + up * 0.8), (a * 0.62, b * 0.62, h + up), (a, b, h + up * 0.35)], 0.62 * k, paint("#3f8a3d" if i % 2 else "#5a9c46", 0.42, coat=0.3))


def water(left=-14, right=15, front=-9, back=6, fade=(12.2, 7.6)):
    """Still canal; it fades out as an ellipse of `fade` metres, so a page can go on around it."""

    def build(m, nodes, wire, b):
        c, n, u, g, k, t, x = [nodes.new("ShaderNode" + s) for s in ("TexCoord", "TexNoise", "Bump", "VectorMath", "MapRange", "BsdfTransparent", "MixShader")]
        p = nodes.new("ShaderNodeMapping")
        p.inputs["Scale"].default_value = (0.8, 2.6, 1)
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = 1.6, 3
        u.inputs["Strength"].default_value, u.inputs["Distance"].default_value = 0.2, 0.12
        b.inputs["Base Color"].default_value = (*rgb("#0a1a1c" if NIGHT else "#5d8a86"), 1)
        b.inputs["Roughness"].default_value, b.inputs["IOR"].default_value = 0.06, 1.6
        q = nodes.new("ShaderNodeMapping")
        q.inputs["Location"].default_value, q.inputs["Scale"].default_value = (-0.06, 0.02, 0), (1 / fade[0], 1 / fade[1], 0)
        g.operation = "LENGTH"
        k.interpolation_type = "SMOOTHERSTEP"
        k.inputs["From Min"].default_value, k.inputs["From Max"].default_value = 0.5, 1.0
        k.inputs["To Min"].default_value, k.inputs["To Max"].default_value = 1, 0
        for a, z in ((c.outputs["Object"], p.inputs[0]), (p.outputs[0], n.inputs["Vector"]), (n.outputs["Fac"], u.inputs["Height"]), (u.outputs["Normal"], b.inputs["Normal"]), (c.outputs["Object"], q.inputs[0]), (q.outputs[0], g.inputs[0]), (g.outputs["Value"], k.inputs["Value"]), (k.outputs["Result"], x.inputs["Fac"]), (t.outputs[0], x.inputs[1]), (b.outputs[0], x.inputs[2]), (x.outputs[0], nodes["Material Output"].inputs["Surface"])):
            wire(a, z)

    with part("water"):
        me = bpy.data.meshes.new("water")
        me.from_pydata([(left, front, 0), (right, front, 0), (right, back, 0), (left, back, 0)], [], [(0, 1, 2, 3)])
        with at(z=0):
            place(me, material(("water", fade), build))
