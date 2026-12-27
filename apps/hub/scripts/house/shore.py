"""The shore every place stands on: canal, hills, houses, palms, sky light, camera, and what the page needs to move the picture.
A place may change HOME and CAMS when it is imported; it writes its doors into SPOTS and its boats into AT."""
import json, os, sys
from contextlib import contextmanager

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from canal import *
import rooms
from bpy_extras.object_utils import world_to_camera_view
from mathutils import noise
from props import *

LIGHT = {  # sky light; sun or moon: power, colour, where it stands; soft light from the viewer
    "night": (("#4a68a8", 0.16), (1.3, "#a9c2ff", (-24, -14, 26)), (420, "#8fb2ff")),
    "dawn": (("#c3b7dc", 0.42), (2.8, "#ffc7a0", (-34, 30, 11)), (1100, "#e6d6ff")),
    "day": (("#dcebff", 0.85), (4.0, "#fff0d6", (-18, -14, 26)), (500, "#ffffff")),
    "dusk": (("#8f86c4", 0.26), (3.0, "#ff9455", (-36, 28, 8)), (620, "#b9a2f0")),
}
HAZE = {"night": "#2b3c69", "dawn": "#f0cdb4", "day": "#cfe3f0", "dusk": "#d98a6a"}

HOME = [2.8, 36, 7.6]  # x, y and width of the crocodile house at the end of the canal

CAMS = {  # where it stands, where it looks, lens in mm, width : height
    "wide": ((-0.6, -12.5, 3.1), (0.4, 6, 2.5), 32, 2.0),
    "phone": ((3.2, -13.5, 3.2), (4.1, 4, 4.5), 62, 0.72),
}
PLACE, CAM, WIDTH = arg("place", "commerce"), arg("cam", "wide"), arg("width", 1200)
OUT = os.path.abspath(arg("out", "place.png"))
NEAR, FAR = 5.0, 90.0
AT = {}  # name of a boat: x, y, turn
SPOTS = {}
LAMPS_ON = LAMPS and SUN != "day"


def wave(x, y, size, seed=0.0):
    return noise.fractal(Vector((x / size, y / size, seed)), 1.0, 2.0, 5)


@contextmanager
def spot(name, x, y, turn=0, z=-0.03):
    """Everything made inside is one door of the page."""
    old = set(bpy.data.objects)
    with at(x, y, z, turn=turn):
        yield
    SPOTS[name], AT[name] = set(bpy.data.objects) - old, (x, y, turn)


def web(rows, mat=None, sharp=60):
    """Surface through a grid of points."""
    bm = bmesh.new()
    grid = [[bm.verts.new(p) for p in row] for row in rows]
    for a, b in zip(grid, grid[1:]):
        for i in range(len(a) - 1):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    return mesh(bm, mat, sharp)


def shape(build):
    """One mesh for many places: build(bm) once, then `place` it as often as needed."""
    bm = bmesh.new()
    build(bm)
    me = bpy.data.meshes.new("shape")
    bm.to_mesh(me)
    bm.free()
    return me


# ---- flat pieces, sawn along an outline (x, z) ----
def bar(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def round_(x, z, r, n=16, turn=0.0, star=1.0):
    return [(x + r * (star if i % 2 else 1) * sin(turn + math.tau * i / n), z + r * (star if i % 2 else 1) * cos(turn + math.tau * i / n)) for i in range(n)]


def flip(points):
    return [(-x, z) for x, z in points]


def sawn(pieces, mat, deep=0.02):
    """Mesh of several outlines, all of the same thickness."""

    def build(bm):
        for points in pieces:
            a, b = [[bm.verts.new((x, y, z)) for x, z in points] for y in (-deep / 2, deep / 2)]
            bm.faces.new(a), bm.faces.new(b)
            for i in range(len(a)):
                bm.faces.new((a[i - 1], a[i], b[i], b[i - 1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    me = shape(build)
    me.materials.append(mat)
    return me


def blade(bm, base, tip, width, bend, steps=5):
    """Flat blade from base to tip that hangs through by `bend`."""
    base, tip = Vector(base), Vector(tip)
    side = (tip - base).cross(Vector((0, 0, 1)))
    side = (side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))) * width / 2
    old = None
    for i in range(steps + 1):
        t = i / steps
        p, w = base.lerp(tip, t) - Vector((0, 0, bend * t * t)), side * (1 - t) ** 0.6 * (0.6 + 0.8 * t if t < 0.5 else 1)
        row = (bm.verts.new(p - w), bm.verts.new(p + w))
        if old:
            bm.faces.new((old[0], old[1], row[1], row[0]))
        old = row


def green(color, rough=0.5):
    return paint(color, rough, vary=0.35, sheen=0.2)


def crown(bm):
    """Tree top: leaves on a lumpy ball."""
    for _ in range(900):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0.15, 1))).normalized()
        p = d * (0.72 + 0.62 * noise.noise(d * 1.9) + rnd.uniform(-0.12, 0.05))
        p.z *= 0.82
        a = d.cross(Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1)))).normalized()
        c, s = d.cross(a) * 0.5 + a * 0.2, rnd.uniform(0.07, 0.13)
        bm.faces.new([bm.verts.new(p + q * s) for q in (-a, c * 0.8, a, -c * 0.8)])


def palm(bm):
    """Head of a coconut palm: fronds with their leaflets."""
    for i in range(17):
        g, up, l = math.tau * i / 17 + rnd.uniform(-0.15, 0.15), rnd.uniform(-0.1, 1.15), rnd.uniform(1.5, 2.0)
        ribs = curve([(0, 0, 0), (cos(g) * l * 0.4, sin(g) * l * 0.4, up * 0.55), (cos(g) * l * 0.8, sin(g) * l * 0.8, up * 0.45 - 0.2), (cos(g) * l, sin(g) * l, up * 0.2 - 0.75)], 8)
        for k in range(2, len(ribs) - 1):
            d = (ribs[k + 1] - ribs[k]).normalized()
            for s in (-1, 1):
                n = d.cross(Vector((0, 0, 1))).normalized() * s
                m = 0.5 * math.sin(math.pi * min(1, 0.12 + k / len(ribs)))
                blade(bm, ribs[k], ribs[k] + n * m + d * m * 0.55 - Vector((0, 0, m * 0.5)), 0.06, 0.05, 2)


def reed(bm):
    for _ in range(18):
        g, r, h = rnd.uniform(0, math.tau), rnd.uniform(0, 0.22), rnd.uniform(0.6, 1.5)
        x, y = cos(g) * r, sin(g) * r
        blade(bm, (x, y, 0), (x + cos(g) * h * 0.32, y + sin(g) * h * 0.32, h), 0.035, h * 0.16)


def grow(me, mat, spots):
    """Instances of one mesh: (x, y, z, size)."""
    me.materials.append(mat)
    with part("leaves"):
        for x, y, z, s in spots:
            with at(x, y, z, turn=rnd.uniform(0, 360), size=s):
                place(me)


def land(left, right, front, back, nx, ny, high, mat):
    web([[(x, y, high(x, y)) for x in [left + (right - left) * i / nx for i in range(nx + 1)]] for y in [front + (back - front) * j / ny for j in range(ny + 1)]], mat, 180)


def landscape():
    water(-150, 150, -30, 220, (900, 900))
    with part("land"):
        for y, h, color, seed in ((70, 9, "#2f4d3f", 3), (100, 17, "#37564e", 8), (140, 30, "#42605f", 15)):  # hills, the far ones higher
            land(-y * 1.1, y * 1.1, y, y + 30, 150, 14, lambda x, v: -0.5 + math.sin(math.pi * (v - y) / 30) * h * (0.55 + 0.75 * wave(x, v, 26, seed)), green(color, 0.9))
        shore = lambda x: 33 + 5 * wave(x, 0, 30, 4)
        land(-75, 75, 26, 66, 150, 30, lambda x, y: min(1.4, max(-0.6, (y - shore(x)) * 0.5)) + 0.35 * wave(x, y, 6, 2), green("#3d5a34", 0.95))
        for i in range(9):  # houses on stilts, lamps in the windows
            x = -34 + 8.6 * i + rnd.uniform(-2, 2)
            if abs(x - HOME[0]) < 4.6:
                continue
            w, h, y = rnd.uniform(3.6, 5.4), rnd.uniform(2.2, 3.0), shore(x) + rnd.uniform(-1.5, 2.5)
            with at(x, y, 1.1, turn=rnd.uniform(-14, 14)):
                box(w, 3.2, h, wood("#4a2f20", "#7d5535"), y=1.6)
                for s in (-1, 1):
                    box(w + 1.1, 2.5, 0.12, scales("#4d2f2a", "#86513f"), 0, 1.6 + s * 0.98, h + 0.62, lean=s * -34)
                    cyl(0.1, 2.0, wood(*WALNUT), s * w * 0.4, 0.1, -1.7)
                for k in range(2 + (w > 4.4)):
                    box(0.55, 0.05, 0.8, glow("#ffb45e", 5 if LAMPS_ON else 0.05), (k - 0.5 - 0.5 * (w > 4.4)) * 1.35, -0.02, h * 0.38)
    trunk = wood("#4b3a2a", "#75604a", "z")
    tops, palms = [], []
    for i in range(74):
        x = rnd.uniform(-66, 66)
        y, s = shore(x) + rnd.uniform(2.5, 20), rnd.uniform(1.9, 3.8)
        if abs(x - HOME[0]) < 4.6 and y < 46:
            continue
        with part("land"):
            cyl(0.16, s * 1.1, trunk, x, y, 0.6)
        tops.append((x, y, 0.8 + s * 1.35, s))
    for i in range(30):
        x = rnd.uniform(-62, 62) if i > 6 else rnd.choice((-1, 1)) * rnd.uniform(14, 26)
        y, h = shore(x) + rnd.uniform(0.5, 9), rnd.uniform(5.5, 9)
        if abs(x - HOME[0]) < 5.6:
            continue
        b = rnd.uniform(-1.4, 1.4)
        with part("land"):
            tube([(x, y, 0.4), (x + b * 0.2, y, h * 0.5), (x + b, y, h)], 0.14, trunk)
        palms.append((x + b, y, h, rnd.uniform(1.3, 1.8)))
    grow(shape(crown), green("#35592f"), tops[::2]), grow(shape(crown), green("#4a6b35"), tops[1::2]), grow(shape(palm), green("#4f7a3c"), palms)
    grow(shape(reed), green("#66803f"), [(x, shore(x) - rnd.uniform(0.6, 2.4), -0.1, rnd.uniform(0.8, 1.5)) for x in [rnd.uniform(-46, 46) for _ in range(230)]])
    home()


def home():
    """The crocodile house at the end of the canal: every place shows the way back to it."""
    f = os.path.join(PUBLIC, "house", SUN + ".webp")

    def build(m, nodes, wire, b):
        t, e, x, k = [nodes.new("ShaderNode" + s) for s in ("TexImage", "Emission", "MixShader", "BsdfTransparent")]
        t.image = bpy.data.images.load(f, check_existing=True)
        e.inputs["Strength"].default_value = 1.5 if SUN in ("night", "dusk") else 1.1
        for a, z in ((t.outputs["Color"], e.inputs[0]), (t.outputs["Alpha"], x.inputs["Fac"]), (k.outputs[0], x.inputs[1]), (e.outputs[0], x.inputs[2]), (x.outputs[0], nodes["Material Output"].inputs["Surface"])):
            wire(a, z)

    x, y, w = HOME
    h = w * 1835 / 2400
    old = set(bpy.data.objects)
    with part("home"):
        me = bpy.data.meshes.new("home")
        me.from_pydata([(x - w / 2, y, -h * 0.13), (x + w / 2, y, -h * 0.13), (x + w / 2, y, h * 0.87), (x - w / 2, y, h * 0.87)], [], [(0, 1, 2, 3)])
        for loop, uv in zip(me.uv_layers.new().data, ((0, 0), (1, 0), (1, 1), (0, 1))):
            loop.uv = uv
        place(me, material(("home", SUN), build))
    SPOTS["home"] = set(bpy.data.objects) - old


def canopy(a, b, long=2.3, wide=1.2, top=1.78, n=9):
    """Striped cloth over a boat, with a round hem."""
    with part("cloth"):
        for first, color in enumerate((a, b)):
            with merged(rooms.CLOTH(color)):
                for i in range(first, n, 2):
                    rows = []
                    for k in range(5):
                        u, hem = -1 + 2 * (i + k / 4) / n, 0.05 + 0.1 * math.sin(math.pi * k / 4)
                        arch = [(u * long / 2, v * wide / 2, top - 0.34 * abs(v) ** 2.3 - 0.05 * (1 - u * u)) for v in [j / 6 - 1 for j in range(13)]]
                        rows.append([(arch[0][0], arch[0][1] - 0.01, arch[0][2] - hem), *arch, (arch[-1][0], arch[-1][1] + 0.01, arch[-1][2] - hem)])
                    web(rows)


def trade(name, x, y, turn, a, b, goods):
    """A boat that sells one craft; the page makes it a door to its category."""
    old = set(bpy.data.objects)
    with part("boats"), at(x, y, -0.03, turn=turn):
        hull()
        oak = wood(*WALNUT)
        if a:
            for s in (-1, 1):
                for d in (-0.46, 0.46):
                    tube([(s * 1.02, d, 0.2), (s * 1.02, d, 1.5)], 0.02, oak, False)
            canopy(a, b)
            if LAMPS_ON:
                light("AREA", 16, "#ffd2a0", 0, 0, 1.5, (0, 0, 0), size=0.9)
        box(1.7, 0.62, 0.24, wood("#6b4426", "#b07c45"), z=0.1)
        with at(z=0.34):
            goods()
        tube([(1.42, 0, 0.25), (1.5, 0, 1.2), (1.62, 0, 1.5), (1.78, 0, 1.52)], 0.022, oak)
        lantern(1.78, 0, 1.52, 0.72, 24)
    SPOTS[name], AT[name] = set(bpy.data.objects) - old, (x, y, turn)


def coals():
    """Bed of embers."""
    def build(m, nodes, wire, b):
        n, r = nodes.new("ShaderNodeTexNoise"), nodes.new("ShaderNodeValToRGB")
        n.inputs["Scale"].default_value = 14
        r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.42, (0.02, 0.004, 0.0, 1)
        r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.68, (1, 0.24, 0.03, 1)
        wire(n.outputs[0], r.inputs[0]), wire(r.outputs[0], b.inputs["Emission Color"])
        b.inputs["Base Color"].default_value, b.inputs["Emission Strength"].default_value = (0.02, 0.018, 0.016, 1), 5

    return material("coals", build)


def krathong(x, y, s=1.0):
    """Banana-leaf float with a candle."""
    with part("water things"), at(x, y, 0.02, size=s):
        cyl(0.2, 0.07, paint("#b9a06a", 0.7))
        for r, n, h, c in ((0.24, 14, 0.16, "#3f7d3c"), (0.18, 11, 0.2, "#5d9a45"), (0.12, 9, 0.17, "#e79ab0")):
            for i in range(n):
                g = math.tau * i / n
                leaf([(cos(g) * r * 0.7, sin(g) * r * 0.7, 0.03), (cos(g) * r, sin(g) * r, h * 0.6), (cos(g) * r * 1.12, sin(g) * r * 1.12, h)], 0.09, green(c))
        cyl(0.025, 0.16, paint("#f7efdc", 0.5), z=0.06), ball(0.03, glow("#ffc066", 30 if LAMPS_ON else 2), z=0.26, sz=1.7)
        if LAMPS_ON:
            light("POINT", 5, "#ffb45e", 0, 0, 0.36, shadow_soft_size=0.04)


def bulbs(a, b, sag, n):
    """Lamps on a string between two points."""
    a, b = Vector(a), Vector(b)
    line = [a.lerp(b, i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]
    with part("bulbs"):
        tube(line, 0.008, paint(INK, 0.7))
        for p in line[1:-1]:
            ball(0.045, glow("#ffc27a", 14 if LAMPS_ON else 0.4), p.x, p.y, p.z - 0.06, sz=1.25, seg=12)
        if LAMPS_ON:
            for p in line[2:-1:4]:
                light("POINT", 9, "#ffb866", p.x, p.y - 0.05, p.z - 0.16, shadow_soft_size=0.3)


def shaft(near, far, color, thin, thick, fade):
    """Light in the air from one opening to another (four corners each), with dust in it; `fade` = power of the distance."""
    start = sum(near, Vector((0, 0, 0))) / 4

    def build(m, nodes, wire, b):
        m.node_tree.links.remove(b.outputs[0].links[0])  # no surface, only what is inside
        p, way, less, dust, lift, mul, e = [nodes.new("ShaderNode" + s) for s in ("NewGeometry", "VectorMath", "Math", "TexNoise", "MapRange", "Math", "Emission")]
        way.operation, way.inputs[1].default_value = "DISTANCE", start
        less.operation, less.inputs[1].default_value, mul.operation = "POWER", fade, "MULTIPLY"
        dust.inputs["Scale"].default_value, dust.inputs["Detail"].default_value = 2.6, 5
        lift.inputs["From Min"].default_value, lift.inputs["From Max"].default_value = 0.35, 0.7
        lift.inputs["To Min"].default_value, lift.inputs["To Max"].default_value = thin, thick
        e.name = "haze"  # the name keeps it out of the lamp mask
        e.inputs["Color"].default_value = (*rgb(color), 1)
        for u, v in (
            (p.outputs["Position"], way.inputs[0]), (way.outputs["Value"], less.inputs[0]), (p.outputs["Position"], dust.inputs[0]), (dust.outputs[0], lift.inputs["Value"]),
            (less.outputs[0], mul.inputs[0]), (lift.outputs[0], mul.inputs[1]), (mul.outputs[0], e.inputs["Strength"]), (e.outputs[0], nodes["Material Output"].inputs["Volume"]),
        ):
            wire(u, v)

    def cone(bm):
        a, b = [bm.verts.new(p) for p in near], [bm.verts.new(p) for p in far]
        bm.faces.new(a), bm.faces.new(b)
        for i in range(4):
            bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    with part("beam"):
        place(shape(cone), material(("shaft", color, thin, thick, fade), build))


def gable(w, y0, z0, y1, z1, rows, ends=0.42):
    """Front slope of a Thai roof with glazed tiles, gold edge and horns at both ends."""
    with part("roof"):
        slope = lambda t, v: Vector((t * w / 2, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v**1.35))
        with merged(scales(*TILE)):
            tiles(slope, rows, 0.3)
        web([[slope(t / 10, v / 8) - Vector((0, -0.03, 0.05)) for t in range(-10, 11)] for v in range(9)], wood(*WALNUT))
        web([[(t * w / 20, y1, z1 - 0.05), (t * w / 20, 2 * y1 - y0, z0)] for t in range(-10, 11)], wood(*WALNUT))
        red, gold = paint("#8f2f22", 0.35, coat=0.5), paint("#c9973f", 0.3, 1.0)
        tube([(-w / 2 - 0.05, y1, z1 + 0.05), (w / 2 + 0.05, y1, z1 + 0.05)], 0.07, gold, False)
        for s in (-1, 1):
            edge = [slope(s, v / 8) + Vector((s * 0.04, -0.02, 0.05)) for v in range(9)]
            tube(edge, 0.06, red), tube([p + Vector((s * 0.03, 0, 0.05)) for p in edge], 0.022, gold)
            tube([edge[0], edge[0] + Vector((s * 0.05, -0.16, 0.0)), edge[0] + Vector((s * 0.08, -0.26, 0.16))], 0.05, gold, ends=[1, 0.8, 0.1])
            x = s * (w / 2 + 0.04)
            tube([(x, y1, z1), (x + s * 0.06, y1 - 0.02, z1 + ends * 0.5), (x + s * 0.2, y1 - 0.03, z1 + ends * 0.8), (x + s * 0.14, y1 - 0.03, z1 + ends * 1.35)], 0.06, gold, ends=[1.1, 1.0, 0.7, 0.1])


def branch():
    """Leaves close to the viewer frame the upper right corner."""
    bark = wood("#3d2c20", "#5e4632", "x")
    main = curve([(5.6, -4.6, 6.1), (4.3, -5.0, 5.35), (3.2, -5.2, 4.9), (2.2, -5.4, 4.8)], 10)
    with part("leaves"):
        tube(main, 0.05, bark, False, ends=[1.6, 1, 0.3])

        def build(bm):
            for p in main[4:]:
                for _ in range(9):
                    q = p + Vector((rnd.uniform(-0.45, 0.35), rnd.uniform(-0.4, 0.4), rnd.uniform(-0.55, 0.3)))
                    blade(bm, q, q + Vector((rnd.uniform(-0.22, 0.02), rnd.uniform(-0.12, 0.12), rnd.uniform(-0.2, -0.05))), 0.09, 0.03, 4)

        place(shape(build), green("#3f6b35", 0.4))


def haze(near=22, far=170, most=0.86):
    """What stands far away takes the colour of the sky; the house and the water stay clear."""
    for m in bpy.data.materials:
        out = m.use_nodes and m.node_tree.nodes.get("Material Output")
        if not out or not out.inputs["Surface"].links or any(n.type == "BSDF_TRANSPARENT" for n in m.node_tree.nodes):
            continue
        d, k, e, x = [m.node_tree.nodes.new("ShaderNode" + s) for s in ("CameraData", "MapRange", "Emission", "MixShader")]
        k.inputs["From Min"].default_value, k.inputs["From Max"].default_value = near, far
        k.inputs["To Min"].default_value, k.inputs["To Max"].default_value = 0, most
        e.name, e.inputs["Color"].default_value = "haze", (*rgb(HAZE[SUN]), 1)
        for a, z in ((out.inputs["Surface"].links[0].from_socket, x.inputs[1]), (d.outputs["View Distance"], k.inputs["Value"]), (k.outputs["Result"], x.inputs["Fac"]), (e.outputs[0], x.inputs[2]), (x.outputs[0], out.inputs["Surface"])):
            m.node_tree.links.new(a, z)


def lights():
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    (color, power), sun, soft = LIGHT[SUN]
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value, bg.inputs["Strength"].default_value = (*rgb(color), 1), power
    with part("sky"):
        light("SUN", sun[0], sun[1], *sun[2], (0, 0, 2), angle=0.03)
        light("AREA", *soft, -7, -20, 12, (2, 2, 1), size=14)


def camera():
    spot, to, lens, ratio = CAMS[CAM]
    s, cam = bpy.context.scene, bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", cam)
    s.collection.objects.link(o)
    s.camera, o.location = o, spot
    o.rotation_euler = (Vector(to) - Vector(spot)).to_track_quat("-Z", "Y").to_euler()
    cam.sensor_fit, cam.sensor_width, cam.lens, cam.clip_end = "HORIZONTAL", 36, lens, 400
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = WIDTH, round(WIDTH / ratio), 100
    return o


def data(cam, base):
    """Depth, mask and the places of lamps and boats: what the page needs to move the picture."""
    s = bpy.context.scene
    bpy.context.view_layer.update()
    see = lambda p: world_to_camera_view(s, cam, p)
    lamps, spots = [], {}
    for o in bpy.data.objects:
        kinds = [n.type for m in getattr(o.data, "materials", None) or [] if m for n in m.node_tree.nodes if n.name != "haze"]
        home = {c.name for c in o.users_collection}
        o.hide_render = o.hide_render or "beam" in home  # light in the air has no depth
        o.color = (1, 0, 0, 1) if "water" in home else (0, 1, 0, 1) if home & {"leaves", "cloth", "banana"} else (0, 0, 1, 1) if "EMISSION" in kinds and "TEX_IMAGE" not in kinds else (0, 0, 0, 1)
        if o.type == "LIGHT" and o.data.type == "POINT":
            p, c = o.matrix_world.translation, cam.location
            v, hit = see(p), s.ray_cast(bpy.context.evaluated_depsgraph_get(), c, (p - c).normalized())
            if 0 < v.x < 1 and 0 < v.y < 1 and (not hit[0] or (hit[1] - c).length > (p - c).length - 0.5):
                lamps.append([round(v.x * 100, 2), round(100 - v.y * 100, 2), round(o.data.energy * 10 / v.z, 1)])
    for name, objects in SPOTS.items():
        at_ = [see(o.matrix_world @ Vector(c)) for o in objects if o.type in ("MESH", "CURVE", "FONT") for c in o.bound_box]
        x, y = [min(1, max(0, v.x)) * 100 for v in at_], [100 - min(1, max(0, v.y)) * 100 for v in at_]
        spots[name] = [round(v, 2) for v in (min(x), min(y), max(x) - min(x), max(y) - min(y))]
    json.dump({"lamps": lamps, "spots": spots}, open(base + ".json", "w"), indent=1)

    s.view_settings.view_transform, s.view_settings.look, s.view_settings.exposure = "Raw", "None", 0
    s.cycles.samples, s.cycles.use_denoising = 12, False
    for name in ("depth", "mask"):

        def build(m, nodes, wire, b):
            e = nodes.new("ShaderNodeEmission")
            if name == "mask":
                wire(nodes.new("ShaderNodeObjectInfo").outputs["Color"], e.inputs[0])
            else:
                k, i = nodes.new("ShaderNodeCameraData"), nodes.new("ShaderNodeMapRange")
                d = nodes.new("ShaderNodeMath")
                d.operation, d.inputs[0].default_value = "DIVIDE", 1
                i.inputs["From Min"].default_value, i.inputs["From Max"].default_value = 1 / FAR, 1 / NEAR
                wire(k.outputs["View Distance"], d.inputs[1]), wire(d.outputs[0], i.inputs["Value"]), wire(i.outputs["Result"], e.inputs[0])
            wire(e.outputs[0], nodes["Material Output"].inputs["Surface"])

        bpy.context.view_layer.material_override = material("pass " + name, build)
        s.render.image_settings.color_depth = "16" if name == "depth" else "8"
        s.render.filepath = os.path.abspath(f"{base}-{name}.png")
        bpy.ops.render.render(write_still=True)


def inside(name):
    """A door in a door ("drawer-text" of "drawers", "block-hero" of "block") or a place for particles ("x-…"), but not "react-bits"."""
    kind = name.split("-")[0]
    return name != kind and (kind == "x" or any(o.startswith(kind) for o in AT if "-" not in o))

def boats(folder, sky):
    """Every door of a place alone, seen from its own front corner: once on the water, once without it, so that `place_webp.py` can fade the water out.
    `--boats on` takes every door but those inside a door ("drawer-text", "x-fan-1"), `--boats name,name` takes these."""
    s, cam, pick = bpy.context.scene, bpy.context.scene.camera, arg("boats", "on")
    cam.data.lens = 60
    s.render.resolution_x, s.render.resolution_y = WIDTH, round(WIDTH * 0.75)
    bpy.context.view_layer.update()
    water = {o for o in bpy.data.objects if "water" in {c.name for c in o.users_collection}}
    for name, (x, y, turn) in AT.items():
        if inside(name) if pick == "on" else name not in pick.split(","):
            continue
        a = math.radians(turn)
        side = 0.42 if name == "MARKETING" else -0.42  # the megaphone reads best from its side
        way = Vector((side * cos(a) + sin(a), side * sin(a) - cos(a), 0.36)).normalized()
        to, far, eye = Vector((x, y, 0.72)), 9.4, (-way).to_track_quat("-Z", "Y")
        extra = set(water)
        if PLACE != "commerce":  # the boats of the market keep one scale, elsewhere the picture fits the thing
            ends = [o.matrix_world @ Vector(c) for o in SPOTS[name] if o.type == "MESH" for c in o.bound_box]
            if min(p.z for p in ends) > 0.3:  # stands on a deck or in a wall: no water under it
                extra = set()
            ends = [eye.inverted() @ (Vector((p.x, p.y, max(p.z, 0))) - to) for p in ends]
            # place_webp.py cuts off 17 % above and 8 % at the sides, and its water lies at 0.7 of the height
            mx = (min(p.x for p in ends) + max(p.x for p in ends)) / 2
            my = (0.12 * max(p.y for p in ends) + 0.135 * min(p.y for p in ends)) / 0.255
            far = max(p.z + max(abs(p.x - mx) / 0.24, (p.y - my) / 0.135, (my - p.y) / 0.12) for p in ends)
            to = to + eye @ Vector((mx, my, 0))
            if SUN == "night":  # what has no lamp of its own would be black on the dark page
                d = 0.6 * far
                with part("boat"):
                    extra.add(light("AREA", 3 * d * d, "#ffdcb4", *(to + way * d + eye @ Vector((-0.5 * d, 0.5 * d, 0))), to=to, size=d / 2))
        cam.location = to + way * far
        cam.rotation_euler = eye.to_euler()
        for part_, seen in (("", SPOTS[name] | extra | sky), ("-dry", SPOTS[name] | sky)):
            for o in bpy.data.objects:
                o.hide_render = o not in seen
            shoot(f"{folder}/boat-{name}-{SUN}{part_}.png", arg("samples", 64) if not part_ else 8, arg("exposure", 0.0))
