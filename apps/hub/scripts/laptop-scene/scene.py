# The crocwork desk: one laptop, two lights (day, night), one camera move. Everything is modelled here.
#   blender -b --factory-startup -P scene.py -- --theme night --frames 1,54 --width 960 --samples 48 --out out
# The last frame also writes screen.json: the numbers that put live HTML on the laptop's display.
import json, math, os, random, sys

import bmesh, bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import keys as K

ARGS = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(ARGS[ARGS.index("--" + name) + 1]) if "--" + name in ARGS else default


THEME, WIDTH, SAMPLES = arg("theme", "night"), arg("width", 960), arg("samples", 48)
OUT, BLUR, N = arg("out", HERE + "/out"), arg("blur", 0), 54
WANT = []
for part in arg("frames", "1,54").split(","):
    a, _, b = part.partition("-")
    WANT += range(int(a), int(b or a) + 1)
NIGHT = THEME == "night"
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
link = scene.collection.objects.link


# ---------- materials ----------
def principled(name, color, rough=0.5, metal=0.0, **more):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    for k, v in more.items():
        b.inputs[k.replace("_", " ")].default_value = v
    return m


def node(m, kind, **props):
    n = m.node_tree.nodes.new(kind)
    for k, v in props.items():
        setattr(n, k, v)
    return n


def bsdf(m):
    return m.node_tree.nodes["Principled BSDF"]


def noise(m, scale, detail=4.0, stretch=(1, 1, 1), distortion=0.0):
    c, mp, n = node(m, "ShaderNodeTexCoord"), node(m, "ShaderNodeMapping"), node(m, "ShaderNodeTexNoise")
    mp.inputs["Scale"].default_value = stretch
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, detail
    n.inputs["Distortion"].default_value = distortion
    m.node_tree.links.new(c.outputs["Object"], mp.inputs["Vector"])
    m.node_tree.links.new(mp.outputs["Vector"], n.inputs["Vector"])
    return n


def ramp(m, src, a, b, lo=0.35, hi=0.65):
    r = node(m, "ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = lo, hi
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*a, 1), (*b, 1)
    m.node_tree.links.new(src, r.inputs["Fac"])
    return r


def bump(m, src, strength, distance):
    b = node(m, "ShaderNodeBump")
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = strength, distance
    m.node_tree.links.new(src, b.inputs["Height"])
    m.node_tree.links.new(b.outputs["Normal"], bsdf(m).inputs["Normal"])


def picture(name, file, emit=None, rough=0.4):
    """A printed picture with its alpha; `emit` makes it glow instead (key legends, the display)."""
    m = principled(name, (1, 1, 1), rough)
    t = node(m, "ShaderNodeTexImage", image=bpy.data.images.load(HERE + "/tex/" + file))
    l, b = m.node_tree.links, bsdf(m)
    l.new(t.outputs["Alpha"], b.inputs["Alpha"])
    if emit is None:
        l.new(t.outputs["Color"], b.inputs["Base Color"])
    else:
        b.inputs["Base Color"].default_value = (0, 0, 0, 1)
        l.new(t.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = emit
    return m


alu = principled("aluminium", (0.74, 0.75, 0.77), 0.32, 1.0)
n = noise(alu, 14, 3)
r = ramp(alu, n.outputs["Fac"], (0.28,) * 3, (0.37,) * 3)
alu.node_tree.links.new(r.outputs["Color"], bsdf(alu).inputs["Roughness"])
black = principled("black", (0.012, 0.012, 0.013), 0.42)
glass = principled("glass", (0.004, 0.004, 0.005), 0.07, Coat_Weight=0.6)
rubber = principled("rubber", (0.015, 0.015, 0.016), 0.8)
pad = principled("trackpad", (0.70, 0.71, 0.73), 0.24, 1.0)
enamel = principled("enamel", (0.016, 0.016, 0.018), 0.22, Coat_Weight=0.5)
white = principled("ceramic", (0.80, 0.79, 0.77), 0.35)
coffee = principled("coffee", (0.022, 0.010, 0.005), 0.08)
paper = principled("paper", (0.80, 0.79, 0.76), 0.8)

wood = principled("ash wood", (0.7, 0.6, 0.5), 0.5)
broad = noise(wood, 2.6, 6, (0.9, 13, 1), 0.9)
fine = noise(wood, 5.0, 8, (3.0, 150, 1), 0.2)
mix = node(wood, "ShaderNodeMath", operation="MULTIPLY_ADD")
mix.inputs[1].default_value = 0.38
wood.node_tree.links.new(fine.outputs["Fac"], mix.inputs[0])
half = node(wood, "ShaderNodeMath", operation="MULTIPLY")
half.inputs[1].default_value = 0.62
wood.node_tree.links.new(broad.outputs["Fac"], half.inputs[0])
wood.node_tree.links.new(half.outputs["Value"], mix.inputs[2])
r = ramp(wood, mix.outputs["Value"], (0.47, 0.36, 0.25), (0.71, 0.60, 0.46), 0.34, 0.62)
wood.node_tree.links.new(r.outputs["Color"], bsdf(wood).inputs["Base Color"])
bump(wood, fine.outputs["Fac"], 0.12, 0.0006)

plaster = principled("plaster", (0.80, 0.79, 0.77), 0.92)
n = noise(plaster, 26, 10)
bump(plaster, n.outputs["Fac"], 0.22, 0.004)

leafy = principled("leaf", (0.05, 0.16, 0.04), 0.38, Subsurface_Weight=0.12)
n = noise(leafy, 9, 2)
r = ramp(leafy, n.outputs["Fac"], (0.022, 0.085, 0.025), (0.085, 0.22, 0.05))
leafy.node_tree.links.new(r.outputs["Color"], bsdf(leafy).inputs["Base Color"])


# ---------- shapes ----------
def ring(w, d, r, seg):
    r = max(r, 1e-5)
    out = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (r - w / 2, d / 2 - r, 90), (r - w / 2, r - d / 2, 180), (w / 2 - r, r - d / 2, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out


def soft(h, b, z0=0.0, steps=4):
    """Side profile of a slab with rounded top and bottom edges: (inset, z) from bottom to top."""
    q = [math.pi / 2 * i / steps for i in range(steps + 1)]
    return [(b * (1 - math.sin(a)), z0 + b * (1 - math.cos(a))) for a in q] + [(b * (1 - math.cos(a)), z0 + h - b * (1 - math.sin(a))) for a in q]


def stack(bm, rings):
    for a, b in zip(rings, rings[1:]):
        for k in range(len(a)):
            j = (k + 1) % len(a)
            bm.faces.new((a[k], a[j], b[j], b[k]))


def slab(bm, w, d, r, profile, seg=8, ox=0.0, oy=0.0):
    rings = [[bm.verts.new((ox + x, oy + y, z)) for x, y in ring(w - 2 * i, d - 2 * i, r - i, seg)] for i, z in profile]
    stack(bm, rings)
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])


def make(name, bm, mat, parent=None, loc=(0, 0, 0), sharp=38):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(sharp))
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    link(o)
    o.location, o.parent = loc, parent
    return o


def box(name, w, d, r, profile, mat, parent=None, loc=(0, 0, 0), seg=10):
    bm = bmesh.new()
    slab(bm, w, d, r, profile, seg)
    return make(name, bm, mat, parent, loc)


def quad(name, w, d, mat, loc, parent=None, spin=0.0, down=False):
    """A flat picture. `down` faces it to -z with its top towards -y: the display of a closed lid."""
    s = -1 if down else 1
    v = [(-w / 2, -d / 2 * s, 0), (w / 2, -d / 2 * s, 0), (w / 2, d / 2 * s, 0), (-w / 2, d / 2 * s, 0)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    link(o)
    o.location, o.parent, o.rotation_euler = loc, parent, (0, 0, math.radians(spin))
    return o


def lathe(name, prof, mat, loc, seg=72):
    bm = bmesh.new()
    rings = [[bm.verts.new((max(r, 1e-5) * math.cos(2 * math.pi * k / seg), max(r, 1e-5) * math.sin(2 * math.pi * k / seg), z)) for k in range(seg)] for r, z in prof]
    stack(bm, rings)
    return make(name, bm, mat, None, loc)


def tube(name, pts, radius, mat, loc=(0, 0, 0)):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", radius, 6, True
    s = c.splines.new("POLY")
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (*q, 1)
    s.use_smooth = True
    c.materials.append(mat)
    o = bpy.data.objects.new(name, c)
    link(o)
    o.location = loc
    return o


def leaf(bm, base, heading, rise, length, width, droop):
    """One leaf: it leaves `base` at angle `rise`, bends down by `droop`, and folds along its rib."""
    p, side = Vector(base), Vector((-math.sin(heading), math.cos(heading), 0))
    prev, steps = None, 9
    for i in range(steps + 1):
        t = i / steps
        a = rise - droop * t
        half = width / 2 * math.sin(math.pi * min(1, t * 0.93 + 0.05)) ** 0.75 * (1 - 0.25 * t)
        up = Vector((-math.sin(a) * math.cos(heading), -math.sin(a) * math.sin(heading), math.cos(a)))
        row = [bm.verts.new(p + side * half * k + up * abs(k) * half * 0.32) for k in (-1, -0.5, 0, 0.5, 1)]
        if prev:
            for k in range(4):
                bm.faces.new((prev[k], prev[k + 1], row[k + 1], row[k]))
        prev = row
        p = p + Vector((math.cos(a) * math.cos(heading), math.cos(a) * math.sin(heading), math.sin(a))) * (length / steps)


# ---------- the laptop ----------
W, D, Z0, Z1 = 0.312, 0.217, 0.0018, 0.0130
SW, SH, CHIN, LID = 0.302, 0.18875, 0.0215, 0.0042
box("feet", W - 0.02, D - 0.02, 0.008, [(0, 0), (0, Z0)], rubber)
box("base", W, D, 0.0115, soft(Z1 - Z0, 0.0022, Z0), alu)
ky = D / 2 - 0.0205
box("bed", K.W + 0.004, K.H + 0.003, 0.004, [(0, Z1 - 0.0001), (0, Z1 + 0.0002)], rubber, loc=(0, ky - K.H / 2, 0), seg=6)
bm = bmesh.new()
z = Z1 + 0.0002
for x, y, w, h, _, _ in K.keys():
    slab(bm, w - K.GAP, h - (K.GAP if h > 0.01 else K.GAP / 2), 0.0019, [(0, z), (0, z + 0.0009), (0.00012, z + 0.00115), (0.0004, z + 0.0012)], 4, x + w / 2 - K.W / 2, ky - y - h / 2)
make("keys", bm, principled("keycap", (0.011, 0.011, 0.012), 0.72, Specular_IOR_Level=0.12))
quad("legends", K.W, K.H, picture("legends", "legends.png", 1.5 if NIGHT else 0.75), (0, ky - K.H / 2, z + 0.00126))
box("pad gap", 0.1262, 0.0742, 0.0052, [(0, Z1 - 0.0001), (0, Z1 + 0.00004)], rubber, loc=(0, -0.0675, 0), seg=6)
box("pad", 0.1252, 0.0732, 0.0048, [(0, Z1), (0, Z1 + 0.00012), (0.0002, Z1 + 0.00018)], pad, loc=(0, -0.0675, 0), seg=6)
tube("hinge", [(-0.128, 0, 0), (0.128, 0, 0)], 0.0042, rubber, (0, D / 2 - 0.0036, Z1 - 0.0012))

lid = bpy.data.objects.new("lid", None)
link(lid)
lid.location = (0, D / 2, Z1 + 0.0003)
box("lid shell", W, D, 0.0115, soft(LID, 0.0014, 0), alu, lid, (0, -D / 2, 0))
box("lid glass", W - 0.0034, D - 0.0034, 0.0100, [(0, -0.00012), (0, 0.0004)], glass, lid, (0, -D / 2, 0))
show = picture("display", "boot.png", 0.0)
glow_socket = bsdf(show).inputs["Emission Strength"]
quad("display", SW, SH, show, (0, -(CHIN + SH / 2), -0.0002), lid, down=True)
for file, w, h, x, y, spin in (
    ("logo", 0.078, 0.0875, 0.0, -0.112, -4),
    ("umbrella", 0.047, 0.0505, 0.108, -0.158, 11),
    ("byte", 0.046, 0.046, -0.108, -0.056, -9),
    ("pill", 0.072, 0.0176, -0.095, -0.176, 7),
):
    quad(file, w, h, picture(file, file + ".png", rough=0.33), (x, y, LID + 0.00012), lid, spin)
shine = bpy.data.lights.new("screen light", "AREA")
shine.shape, shine.size, shine.size_y, shine.color = "RECTANGLE", SW, SH, (0.86, 0.92, 1.0)
o = bpy.data.objects.new("screen light", shine)
link(o)
o.parent, o.location, o.visible_camera = lid, (0, -(CHIN + SH / 2), -0.0008), False

# ---------- the room ----------
WALL = 0.36
box("desk", 2.8, 1.12, 0.004, soft(0.036, 0.002, -0.036), wood, loc=(0, WALL - 0.56, 0))
# the wall has a real window: outside are Doi Suthep and the city
WX0, WX1, WZ0, WZ1, DEEP = -0.62, -0.205, 0.052, 0.86, 0.10
bm = bmesh.new()


def rect(*corners):
    bm.faces.new([bm.verts.new(v) for v in corners])


for x0, x1, z0, z1 in ((-3, WX0, -1, 3), (WX1, 3, -1, 3), (WX0, WX1, -1, WZ0), (WX0, WX1, WZ1, 3)):
    rect((x0, WALL, z0), (x1, WALL, z0), (x1, WALL, z1), (x0, WALL, z1))
edge = ((WX0, WZ0), (WX1, WZ0), (WX1, WZ1), (WX0, WZ1))
for (x0, z0), (x1, z1) in zip(edge, edge[1:] + edge[:1]):
    rect((x0, WALL, z0), (x1, WALL, z1), (x1, WALL + DEEP, z1), (x0, WALL + DEEP, z0))
make("wall", bm, plaster)
WM, WW = (WX0 + WX1) / 2, WX1 - WX0
box("sill", WW + 0.03, 0.135, 0.002, soft(0.013, 0.0015, WZ0 - 0.013), white, loc=(WM, WALL + 0.052, 0))
for x in (WX0 + 0.007, WX1 - 0.007):
    box("stile", 0.014, 0.022, 0.001, soft(WZ1 - WZ0, 0.001, WZ0), black, loc=(x, WALL + DEEP - 0.02, 0))
for z in (WZ0, WZ1 - 0.014):
    box("rail", WW, 0.022, 0.001, soft(0.014, 0.001, z), black, loc=(WM, WALL + DEEP - 0.02, 0))
FAR = 12.0
quad("view", 8, 11, picture("view", "view-%s.png" % THEME, 1.0 if NIGHT else 1.15), (-1, FAR, -1.64))
bpy.data.objects["view"].rotation_euler = (math.pi / 2, 0, 0)
if NIGHT:
    # the lights of the city, dense at the foot of the mountain, and the temple up on it
    for name, color, power, count in (("amber", (1.0, 0.52, 0.18), 17, 420), ("warm", (1.0, 0.76, 0.46), 14, 330), ("cool", (0.62, 0.80, 1.0), 12, 90), ("red", (1.0, 0.10, 0.05), 9, 26)):
        m = principled(name, (0, 0, 0), 1.0)
        bsdf(m).inputs["Emission Color"].default_value = (*color, 1)
        bsdf(m).inputs["Emission Strength"].default_value = power
        bm = bmesh.new()
        for i in range(count):
            down = random.random() ** 2.4
            x, z, r = random.uniform(-5, 3), -1.735 - down * 5.0, random.uniform(0.0035, 0.0075) * (1 + down * 1.8)
            if name == "amber" and i < 5:
                x, z, r = -2.12 + i * 0.012, -1.445 + 0.012 * (2 - abs(2 - i)) / 2, 0.0034
            rect((x - r, FAR - 0.05, z - r), (x + r, FAR - 0.05, z - r), (x + r, FAR - 0.05, z + r), (x - r, FAR - 0.05, z + r))
        make("city " + name, bm, m)

lathe("mug", [(0, 0), (0.036, 0), (0.0405, 0.004), (0.041, 0.012), (0.041, 0.088), (0.0402, 0.0915), (0.0388, 0.0915), (0.0375, 0.088), (0.0375, 0.01), (0.034, 0.006), (0, 0.006)], enamel, (0.262, 0.03, 0))
lathe("coffee", [(0.0374, 0.0735), (0, 0.0735)], coffee, (0.262, 0.03, 0))
tube("handle", [(0.038 + 0.03 * math.cos(a), 0, 0.047 + 0.029 * math.sin(a)) for a in [math.radians(v) for v in range(-85, 86, 10)]], 0.0046, enamel, (0.262, 0.03, 0)).rotation_euler = (0, 0, math.radians(-35))

book = box("notebook", 0.15, 0.212, 0.007, soft(0.012, 0.0012), black, loc=(0.30, -0.20, 0))
pages = box("pages", 0.146, 0.206, 0.003, [(0, 0.0016), (0, 0.0104)], paper, loc=(0.303, -0.20, 0))
for o in (book, pages):
    o.rotation_euler = (0, 0, math.radians(-13))
tube("pen", [(0.262, -0.262, 0.0165), (0.318, -0.140, 0.0165)], 0.0043, white)

lathe("pot", [(0, 0), (0.046, 0), (0.05, 0.003), (0.06, 0.092), (0.06, 0.097), (0.0555, 0.097), (0.054, 0.085), (0, 0.085)], white, (0.402, 0.135, 0))
bm = bmesh.new()
stems = []
for i in range(19):
    a, rise, ln = i * 2.39996 + random.uniform(-0.25, 0.25), math.radians(random.uniform(48, 84)), random.uniform(0.09, 0.21)
    top = Vector((math.cos(a) * math.cos(rise) * ln, math.sin(a) * math.cos(rise) * ln, 0.09 + math.sin(rise) * ln))
    stems.append([(0, 0, 0.085), tuple(top * 0.55 + Vector((0, 0, 0.045))), tuple(top)])
    leaf(bm, top, a, rise - math.radians(25), random.uniform(0.085, 0.13), random.uniform(0.05, 0.072), math.radians(random.uniform(50, 95)))
make("leaves", bm, leafy, None, (0.402, 0.135, 0), 60)
for s in stems:
    tube("stem", s, 0.0014, leafy, (0.402, 0.135, 0))

lathe("lamp foot", [(0, 0), (0.054, 0), (0.056, 0.003), (0.056, 0.009), (0.053, 0.012), (0, 0.012)], black, (0.275, 0.245, 0))
elbow, head = Vector((0.345, 0.262, 0.27)), Vector((0.158, 0.185, 0.445))
tube("lamp arm", [(0.275, 0.245, 0.01), tuple(elbow)], 0.0048, black)
tube("lamp arm 2", [tuple(elbow), tuple(head)], 0.0048, black)
lathe("lamp knob", [(0, -0.009), (0.0095, -0.009), (0.0095, 0.009), (0, 0.009)], alu, elbow)
aim = Vector((-0.01, -0.02, 0)) - head
shade = lathe("lamp shade", [(0.0, 0.052), (0.018, 0.052), (0.024, 0.046), (0.058, -0.026), (0.0572, -0.027), (0.0225, 0.043), (0, 0.047)], black, head)
shade.rotation_mode = "QUATERNION"
shade.rotation_quaternion = aim.to_track_quat("-Z", "Y")


# ---------- light ----------
def lamp(name, kind, energy, color, loc, to, **props):
    l = bpy.data.lights.new(name, kind)
    l.energy, l.color = energy, color
    for k, v in props.items():
        setattr(l, k, v)
    o = bpy.data.objects.new(name, l)
    link(o)
    o.location, o.rotation_mode = loc, "QUATERNION"
    o.rotation_quaternion = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y")
    o.visible_camera = False
    return o


world = bpy.data.worlds.new("room")
scene.world = world
world.use_nodes = True
back = world.node_tree.nodes.get("Background") or world.node_tree.nodes.new("ShaderNodeBackground")
if NIGHT:
    back.inputs["Color"].default_value, back.inputs["Strength"].default_value = (0.10, 0.15, 0.30, 1), 0.045
    lamp("desk lamp", "SPOT", 6.4, (1.0, 0.66, 0.36), head + aim.normalized() * 0.004, (-0.01, -0.02, 0), spot_size=math.radians(104), spot_blend=0.85, shadow_soft_size=0.022)
    lamp("moon", "AREA", 1.0, (0.46, 0.62, 1.0), (-1.7, -1.0, 1.5), (0, 0.1, 0.1), size=0.9)
    lamp("moonlit window", "AREA", 1.5, (0.46, 0.62, 1.0), (WM, WALL + 0.3, 0.75), (-0.2, -0.15, 0), size=0.4)
    lamp("rim", "AREA", 0.7, (0.55, 0.70, 1.0), (-0.55, 0.30, 0.75), (0, 0.05, 0.1), size=0.35)
else:
    back.inputs["Color"].default_value, back.inputs["Strength"].default_value = (0.80, 0.88, 1.0, 1), 0.72
    way = Vector((0.52, 0.66, -0.50)).normalized()
    s = lamp("sun", "SUN", 5.6, (1.0, 0.93, 0.82), (0, 0, 0), way, angle=math.radians(0.7))
    lamp("softbox", "AREA", 6, (1, 1, 1), (-0.4, -0.4, 1.5), (0, 0.1, 0), size=1.1)
    # the window the sun comes through: a wall with a hole, bars, and a branch outside
    right = way.cross(Vector((0, 0, 1))).normalized()
    up = right.cross(way).normalized()
    centre = Vector((0.02, WALL, 0.17)) - way * 4
    bm = bmesh.new()

    def pane(x0, x1, y0, y1):
        bm.faces.new([bm.verts.new(centre + right * x + up * y) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])

    hw, hh = 0.46, 0.37
    pane(-2, -hw, -2, 2), pane(hw, 2, -2, 2), pane(-hw, hw, hh, 2), pane(-hw, hw, -2, -hh)
    for x in (-0.155, 0.155):
        pane(x - 0.012, x + 0.012, -hh, hh)
    pane(-hw, hw, 0.06, 0.084)
    for _ in range(46):
        c = centre + right * random.gauss(0.24, 0.2) + up * random.gauss(-0.1, 0.22) + way * 0.4
        a, ln, wd = random.uniform(0, 6.28), random.uniform(0.08, 0.15), random.uniform(0.03, 0.05)
        ax, ay = right * math.cos(a) + up * math.sin(a), up * math.cos(a) - right * math.sin(a)
        bm.faces.new([bm.verts.new(c + ax * ln * (t - 0.5) + ay * wd * s) for t, s in ((0, 0), (0.3, 0.45), (0.6, 0.4), (1, 0), (0.6, -0.4), (0.3, -0.45))])
    make("window", bm, rubber).visible_camera = False


# ---------- the camera move ----------
def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (t * 6 - 15) + 10)


cam_data = bpy.data.cameras.new("camera")
cam = bpy.data.objects.new("camera", cam_data)
link(cam)
scene.camera = cam
cam_data.lens, cam_data.sensor_width, cam_data.clip_start = 110, 36, 0.05
cam_data.dof.use_dof = True
OPEN = 108.0
lean = math.radians(OPEN - 90)
centre_end = Vector((0, D / 2 + (CHIN + SH / 2) * math.sin(lean), Z1 + (CHIN + SH / 2) * math.cos(lean)))
START = dict(t=Vector((0.03, 0.02, 0.02)), dist=3.05, pitch=31.0, yaw=-17.0, sx=-0.165, sy=-0.012, stop=13.0)
END = dict(t=centre_end, dist=110 / 36 * SW / 0.50, pitch=9.0, yaw=0.0, sx=-0.185, sy=-0.052, stop=8.0)


def pose(f):
    k = ease((f - 1) / (N - 1))
    v = {n: START[n] + (END[n] - START[n]) * k for n in START}
    p, y = math.radians(v["pitch"]), math.radians(v["yaw"])
    cam.location = v["t"] - Vector((-math.sin(y) * math.cos(p), math.cos(y) * math.cos(p), -math.sin(p))) * v["dist"]
    cam.rotation_euler = (math.pi / 2 - p, 0, y)
    cam_data.shift_x, cam_data.shift_y = v["sx"], v["sy"]
    cam_data.dof.focus_distance, cam_data.dof.aperture_fstop = v["dist"], v["stop"]
    lid.rotation_euler = (-math.radians(OPEN) * ease((f - 4) / 42), 0, 0)
    on = ease((f - 38) / 14)
    glow_socket.default_value = on * (2.0 if NIGHT else 1.0)
    shine.energy = max(1e-6, on * (0.30 if NIGHT else 0.10))


for f in range(0, N + 2):
    pose(min(max(f, 1), N))
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_euler", frame=f)
    lid.keyframe_insert("rotation_euler", frame=f)
    for path in ("shift_x", "shift_y", "dof.focus_distance", "dof.aperture_fstop"):
        cam_data.keyframe_insert(path, frame=f)
    glow_socket.keyframe_insert("default_value", frame=f)
    shine.keyframe_insert("energy", frame=f)

# ---------- render ----------
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "OPTIX"
c = scene.cycles
c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = "GPU", SAMPLES, True, 0.015
c.use_denoising, c.denoiser = True, "OPENIMAGEDENOISE"
c.max_bounces, c.caustics_reflective, c.caustics_refractive, c.sample_clamp_indirect = 7, False, False, 5
c.use_animated_seed = True
scene.render.use_persistent_data = True
scene.render.use_motion_blur, scene.render.motion_blur_shutter = bool(BLUR), 0.5
scene.render.resolution_x, scene.render.resolution_y = WIDTH, round(WIDTH * 9 / 16)
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except TypeError as e:
    print("look", e)
scene.view_settings.exposure = -0.35 if NIGHT else 0.0


def screen_numbers():
    """The display as CSS: perspective(p) translate3d(t) matrix3d(axes), all lengths in % of the plate width."""
    scene.frame_set(N)
    bpy.context.view_layer.update()
    view = cam.matrix_world.inverted() @ lid.matrix_world
    tl, tr, bl = (view @ Vector(v) for v in ((-SW / 2, -(CHIN + SH), -0.0002), (SW / 2, -(CHIN + SH), -0.0002), (-SW / 2, -CHIN, -0.0002)))
    p = cam_data.lens / 36 * 100
    s = p / -((tr + bl) / 2).z
    css = lambda v: Vector((v.x, -v.y, v.z))
    ex, ey = css(tr - tl).normalized(), css(bl - tl).normalized()
    ez, t = ex.cross(ey), css(tl) * s + Vector((0, 0, p))
    left, top = (0.5 - cam_data.shift_x) * 100, (0.5 * 9 / 16 + cam_data.shift_y) * 100
    w, h = (tr - tl).length * s, (bl - tl).length * s
    corners = []
    for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)):
        q = ex * w * u + ey * h * v + t
        x, y = left + q.x * p / (p - q.z), top + q.y * p / (p - q.z)
        real = world_to_camera_view(scene, cam, lid.matrix_world @ Vector(((u - 0.5) * SW, -(CHIN + SH * (1 - v)), -0.0002)))
        assert abs(x - real.x * 100) < 0.01 and abs(y - (1 - real.y) * 56.25) < 0.01, (x, y, real)
        corners.append((round(x, 3), round(y, 3)))
    r = lambda v, n=4: [round(a, n) for a in v]
    return dict(perspective=round(p, 4), left=round(left, 4), top=round(top, 4), width=round(w, 4), height=round(h, 4), translate=r(t), ex=r(ex, 6), ey=r(ey, 6), ez=r(ez, 6), corners=corners)


os.makedirs(OUT, exist_ok=True)
data = screen_numbers()
json.dump(data, open(OUT + "/screen.json", "w"), indent=1)
print("SCREEN", json.dumps(data))
import time

for f in WANT:
    t = time.time()
    scene.frame_set(f)
    scene.render.filepath = "%s/%s-%03d.png" % (OUT, THEME, f)
    bpy.ops.render.render(write_still=True)
    print("FRAME", THEME, f, round(time.time() - t, 1), "s", flush=True)
