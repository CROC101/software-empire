"""The film behind /crocbyte: one camera, from a school desk at night to the whole house at dusk, in 240 frames.
blender -b --factory-startup -P story.py -- --sun dusk --frames 0-239 --shape wide|tall --width 1600 --samples 48 --out dir
Dates of the rooms: src/lib/milestones.json and, for the last three, the first commit of each app."""
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from house import *
from croc import croc
from props import WALNUT, books, cup_of_pens, desk_lamp, mug, table

LAST = 239
TALL = arg("shape", "wide") == "tall"
DESK = (1.2, -1.75, 0.46)
S = bpy.context.scene
ROOT = {}


def key(thing, path, **at_frame):
    """key(o, "location", f0=(...), f12=(...))"""
    for f, v in at_frame.items():
        setattr(thing, path, v)
        thing.keyframe_insert(path, frame=int(f[1:]))


def group(name):
    """One handle for everything in a part."""
    if name not in ROOT:
        o = ROOT[name] = bpy.data.objects.new(name, None)
        S.collection.objects.link(o)
        for child in things(name):
            child.parent = o
    return ROOT[name]


def things(name):
    """A plain list: the live collection view goes stale while keys are written."""
    return [o for o in bpy.data.collections[name].objects if o]


def seen(name, start=0, end=LAST + 1):
    for o in things(name):
        for f, off in ((0, start > 0), (start, False), (end, True)):
            if f <= LAST:
                o.hide_render = off
                o.keyframe_insert("hide_render", frame=f)


def move(name, start, *steps):
    """steps = (frames after start, offset)"""
    o = group(name)
    for after, offset in steps:
        o.location = offset
        o.keyframe_insert("location", frame=start + after)
    seen(name, start)


def pop(name, start, end=LAST + 1, pivot=DESK):
    """Jumps up from the desk, and shrinks away at the end."""
    o = group(name)
    p = Vector(pivot)
    marks = [(start, 0.01), (start + 4, 1.1), (start + 6, 1)] if start else [(0, 1)]
    if end <= LAST:
        marks += [(end - 3, 1), (end, 0.01)]
    for f, k in marks:
        o.scale, o.location = (k, k, k), p * (1 - k)
        o.keyframe_insert("scale", frame=f), o.keyframe_insert("location", frame=f)
    seen(name, start, end)


# ---------- the world: a painted sky, hills, a lake ----------
SKY = {  # zenith, middle, just over the hills, horizon; then the lake
    0: ("#050a1c", "#0b1838", "#16305c", "#1f3f6e", "#04101a"),
    78: ("#070e26", "#122248", "#294472", "#456090", "#061420"),
    104: ("#243766", "#6a6a9c", "#d68f86", "#f6bd8c", "#1b3642"),
    134: ("#2f7fc4", "#63b0e0", "#bfe2ea", "#fdeccb", "#3e7a80"),
    204: ("#2a78c0", "#5aaadd", "#b4dcea", "#f6efd6", "#3c7f86"),
    224: ("#2b3568", "#7a5a8c", "#e0805f", "#ffb964", "#23404e"),
    239: ("#141c44", "#3f3a70", "#b55c60", "#ff9a52", "#14303e"),
}
SUNS = {  # power, colour, where it stands; soft light from the viewer
    0: (0.55, "#8fb2ff", (-14, -12, 20), 260, "#9db6e8"),
    78: (0.6, "#9db6ff", (-16, -12, 18), 300, "#9db6e8"),
    104: (2.0, "#ffb58a", (-24, -12, 6), 330, "#e6d6ff"),
    134: (3.9, "#ffe9c8", (-18, -18, 20), 820, "#ffffff"),
    204: (4.0, "#fff0d6", (6, -20, 26), 860, "#ffffff"),
    224: (3.0, "#ff9455", (24, -15, 7), 620, "#b9a2f0"),
    239: (2.4, "#ff8f58", (22, -18, 7), 700, "#a79af0"),
}


def heaven():
    w = S.world = bpy.data.worlds.new("w")
    w.use_nodes = True
    n, link = w.node_tree.nodes, w.node_tree.links.new
    co, xyz, ramp, dots, near, add = [n.new("ShaderNode" + k) for k in ("TexCoord", "SeparateXYZ", "ValToRGB", "TexVoronoi", "MapRange", "MixRGB")]
    link(co.outputs["Generated"], xyz.inputs[0]), link(xyz.outputs["Z"], ramp.inputs[0])
    e = ramp.color_ramp.elements
    e.new(0.10), e.new(0.34)
    e[0].position, e[3].position = 0.0, 0.85
    dots.inputs["Scale"].default_value = 90
    near.inputs["From Min"].default_value, near.inputs["From Max"].default_value = 0.05, 0.09
    near.inputs["To Max"].default_value = 0
    link(co.outputs["Generated"], dots.inputs["Vector"]), link(dots.outputs["Distance"], near.inputs["Value"])
    add.blend_type, add.inputs[0].default_value, add.inputs[2].default_value = "ADD", 1, (1, 1, 1, 1)
    link(ramp.outputs[0], add.inputs[1]), link(near.outputs[0], add.inputs[2])
    flat, puff, edge, low, mask, cloud = [n.new("ShaderNode" + k) for k in ("Mapping", "TexNoise", "MapRange", "MapRange", "Math", "MixRGB")]
    flat.inputs["Scale"].default_value = (1, 1, 3.4)
    puff.inputs["Scale"].default_value, puff.inputs["Detail"].default_value, puff.inputs["Roughness"].default_value = 3.1, 7, 0.52
    edge.interpolation_type = "SMOOTHSTEP"
    edge.inputs["From Min"].default_value, edge.inputs["From Max"].default_value = 0.5, 0.66
    low.inputs["From Min"].default_value, low.inputs["From Max"].default_value = 0.03, 0.14
    mask.operation = "MULTIPLY"
    link(co.outputs["Generated"], flat.inputs[0]), link(flat.outputs[0], puff.inputs["Vector"]), link(puff.outputs[0], edge.inputs["Value"])
    link(xyz.outputs["Z"], low.inputs["Value"]), link(edge.outputs[0], mask.inputs[0]), link(low.outputs[0], mask.inputs[1])
    link(mask.outputs[0], cloud.inputs[0]), link(add.outputs[0], cloud.inputs[1]), link(cloud.outputs[0], n["Background"].inputs[0])
    for f, thick, c in ((0, 0.35, "#1a2c55"), (78, 0.4, "#33487c"), (104, 0.75, "#ffc9a8"), (134, 0.95, "#fffaf0"), (204, 0.95, "#fffaf0"), (224, 0.8, "#ffb08a"), (239, 0.7, "#e8798a")):
        edge.inputs["To Max"].default_value, cloud.inputs[2].default_value = thick, (*rgb(c), 1)
        edge.inputs["To Max"].keyframe_insert("default_value", frame=f), cloud.inputs[2].keyframe_insert("default_value", frame=f)
    stars = near.inputs["To Min"]
    key(stars, "default_value", f0=0.9, f78=0.8, f106=0, f222=0, f239=0.35)
    for f, colors in SKY.items():
        for el, c in zip(reversed(e), colors):
            el.color = (*rgb(c), 1)
            el.keyframe_insert("color", frame=f)
    with part("world"):
        sun, soft = light("SUN", 1, "#ffffff", 0, 0, 10, (0, 0, 0), angle=0.03), light("AREA", 1, "#ffffff", 6, -28, 14, (0, 0, 6), size=18)
        sun.rotation_mode = "QUATERNION"
        for f, (power, color, spot_, fill, tint) in SUNS.items():
            sun.data.energy, sun.data.color, soft.data.energy, soft.data.color = power, rgb(color), fill, rgb(tint)
            sun.rotation_quaternion = (Vector((0, 0, 4)) - Vector(spot_)).to_track_quat("-Z", "Y")
            sun.keyframe_insert("rotation_quaternion", frame=f)
            for d in (sun.data, soft.data):
                d.keyframe_insert("energy", frame=f), d.keyframe_insert("color", frame=f)


def lake():
    def build(m, nodes, wire, b):
        c, p, t, u = [nodes.new("ShaderNode" + s) for s in ("TexCoord", "Mapping", "TexNoise", "Bump")]
        p.inputs["Scale"].default_value = (0.8, 2.6, 1)
        t.inputs["Scale"].default_value, t.inputs["Detail"].default_value = 1.4, 3
        u.inputs["Strength"].default_value, u.inputs["Distance"].default_value = 0.16, 0.1
        b.inputs["Roughness"].default_value, b.inputs["IOR"].default_value = 0.06, 1.6
        wire(c.outputs["Object"], p.inputs[0]), wire(p.outputs[0], t.inputs["Vector"])
        wire(t.outputs["Fac"], u.inputs["Height"]), wire(u.outputs[0], b.inputs["Normal"])
        for f, colors in SKY.items():
            b.inputs["Base Color"].default_value = (*rgb(colors[4]), 1)
            b.inputs["Base Color"].keyframe_insert("default_value", frame=f)

    with part("world"):
        bm = bmesh.new()
        bm.faces.new([bm.verts.new(p) for p in ((-400, -80, -0.04), (400, -80, -0.04), (400, 190, -0.04), (-400, 190, -0.04))])
        mesh(bm, material("lake", build))
        rnd.seed("hills")
        for y, high, color, rough in ((75, 5, "#2c5548", 1), (120, 15, "#48707c", 0), (180, 31, "#7f9db2", 0)):
            waves = [(rnd.uniform(0, 7), high * k, size) for k, size in ((0.2, 90), (0.13, 41), (0.07, 19), (0.03, 7))]
            bm, row = bmesh.new(), []
            for i in range(1400):
                x = -330 + i * 660 / 1400
                h = high * 0.58 + sum(k * math.sin(x / size * 2 + p) for p, k, size in waves)
                if rough:  # tree crowns
                    h += 0.9 * abs(math.sin(x * 0.55 + 2 * math.sin(x * 0.13))) + 0.35 * abs(math.sin(x * 1.7))
                row.append((bm.verts.new((x, y, h)), bm.verts.new((x, y, -1))))
            for a, b in zip(row, row[1:]):
                bm.faces.new((a[0], b[0], b[1], a[1]))
            mesh(bm, paint(color, 0.95), 180)


# ---------- the desk that never moves ----------
def desk():
    wal = wood(*WALNUT)
    with part("raft"):
        with merged(wood("#5b4330", "#a07a52", "y", 0.6)):
            for i in range(17):
                box(0.19, 2.5 + rnd.uniform(-0.12, 0.12), 0.07, None, DESK[0] - 1.6 + 0.2 * i, DESK[1] + 0.15, 0.39, r=0.01, seg=1)
        for x in (-1.45, 1.45):
            for y in (-0.9, 1.2):
                cyl(0.09, 1.3, wal, DESK[0] + x, DESK[1] + y, -0.6)
    with at(*DESK):
        with part("desk"):
            table(1.5, 0.72, 0.74, wal, y=-0.1)
            desk_lamp(-0.6, 0.12, 0.74, power=26, size=1.25)
            light("AREA", 7, "#ffc68a", 0, -0.3, 0.86, (0, 0.55, 1.35), size=0.5)  # the page throws the lamp back on the face
            cup_of_pens(0.62, -0.24, 0.74)
        with part("school"):  # an open book and a small pile
            with at(0.02, -0.18, 0.742, turn=4):
                for s in (-1, 1):
                    with at(s * 0.13, roll=s * 5):
                        box(0.25, 0.34, 0.022, paint("#fbf4e2", 0.8), r=0.006)
                box(0.54, 0.37, 0.008, paint("#a4432f", 0.5), z=-0.004, r=0.004)
        with part("older"):  # the pile grows
            z = 0.74
            for i, c in enumerate(("#a4432f", "#2f5d50", "#d8a23c", "#36536b", "#ece0c4", "#7a3b4a")):
                with at(0.5, 0.12, z, turn=(-9, 7, -3, 12, -6, 4)[i]):
                    box(0.34, 0.24, 0.05, paint(c, 0.5, coat=0.2), r=0.006), box(0.33, 0.235, 0.036, paint("#f6ecd6", 0.9), x=0.008, z=0.007, r=0.002)
                z += 0.052
            mug(-0.3, -0.28, 0.74, "#a4432f", 30)
        with part("laptop"):
            rooms.laptop(0.0, -0.2, 0.745, 0.46, rooms.shot("home-crocbyte"), 180)
        for name, size, seat, pose in (
            ("kid", 0.64, 0.6, dict(look=-6, nod=16, tilt=-4, grown=False)),
            ("teen", 0.82, 0.5, dict(look=10, nod=10, tilt=5, grown=False)),
            ("man", 1.0, 0.42, dict(look=-8, nod=6)),
        ):
            with part(name), at(0, 0.62, 0):
                cyl(0.27, seat, wal, r2=0.22)
                with at(z=seat - 0.02, size=size):
                    hand = (0.78 - seat) / size
                    croc(sit=True, left=(-0.3, -0.5 / size + 0.02, hand), right=(0.3, -0.5 / size + 0.02, hand), swing=-1, **pose)


def lids():
    """A closed pair over the open eyes; they roll up when the house wakes."""
    for s in (-1, 1):
        name = "lid" + "rl"[s < 0]
        pivot = Vector((s * 3.35, 0, 12.72))
        o = ROOT[name] = bpy.data.objects.new(name, None)
        S.collection.objects.link(o)
        with part(name), at(0, -0.62, 0):
            lid(1.25, -0.5, scales("#1a5a45", "#2c7a59"))
        for child in things(name):
            child.parent = o
        o.parent, o.rotation_euler = group("head"), (0, 0, math.radians(s * 7))
        o.location = pivot
        for f, g in ((0, 0), (224, 0), (232, 72)):
            o.rotation_euler.x = math.radians(-g)
            o.keyframe_insert("rotation_euler", frame=f)
        seen(name, 168)


# ---------- camera ----------
d = Vector(DESK)
WAY = [  # frame, where it stands, what it looks at
    (0, d + Vector((1.1, -3.0, 1.2)), d + Vector((0, 0.25, 0.86))),
    (40, d + Vector((0.5, -3.7, 1.35)), d + Vector((0, 0.25, 0.9))),
    (72, d + Vector((-0.5, -4.3, 1.6)), d + Vector((0, 0.2, 0.95))),
    (106, d + Vector((0.4, -9.5, 2.3)), Vector((0.7, -1.2, 1.5))),
    (134, Vector((-5.0, -23.0, 4.0)), Vector((0, 0, 4.4))),
    (160, Vector((-7.5, -26.0, 6.5)), Vector((0, 0, 5.6))),
    (182, Vector((-1.0, -30.0, 7.6)), Vector((0, 0, 6.9))),
    (212, Vector((7.0, -28.0, 8.2)), Vector((0.3, 0, 6.9))),
    (239, Vector((1.0, -35.0, 6.4)), Vector((1.2, 0, 6.3))),
]


def eye_way():
    cam = S.camera = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    goal = bpy.data.objects.new("goal", None)
    S.collection.objects.link(cam), S.collection.objects.link(goal)
    c = cam.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = goal, "TRACK_NEGATIVE_Z", "UP_Y"
    far = 0.72 if TALL else 1.0  # on a phone the house fills the width; on a wide screen it leaves room for the words
    for f, p, g in WAY:
        k = (0.78 if TALL else 1) + (far - (0.78 if TALL else 1)) * min(max((f - 90) / 44, 0), 1)
        cam.location, goal.location = g + (p - g) * k, g
        cam.location.z = max(cam.location.z, 1.2)
        cam.keyframe_insert("location", frame=f), goal.keyframe_insert("location", frame=f)
    cam.data.sensor_fit, cam.data.sensor_width, cam.data.lens, cam.data.clip_end = "HORIZONTAL", 36, 34, 900
    cam.data.shift_x, cam.data.shift_y = (0, 0.34) if TALL else (-0.17, 0.02)
    w = arg("width", 1600)
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = w, round(w * (2.0 if TALL else 9 / 16) / 2) * 2, 100


# ---------- build, then give everything its moment ----------
ROOMS_IN = {"canva": 128, "community": 132, "hall": 136, "toolboxes": 140, "commerce": 152, "crocbyte": 156, "stream": 188, "design": 192, "hardware": 205, "versus": 209, "crocnotes": 213}
heaven(), lake()
shell(), head(), pier(), tail(), yard()
for room in ROOMS:
    plain_room(room), lamps(room)
    with part(room), spot(room):
        rooms.furnish(room, ROOMS[room][1] - ROOMS[room][0] - 0.16, LAMPS)
desk()
pop("school", 0, 94), pop("older", 58), pop("laptop", 96)
pop("kid", 0, 59), pop("teen", 59, 91), pop("man", 91)
move("pier", 100, (0, (0, 0, -3.2)), (13, (0, 0, 0.1)), (16, (0, 0, 0)))
move("shell", 117, (0, (0, 0, -11)), (14, (0, 0, 0.12)), (17, (0, 0, 0)))
for room, f in ROOMS_IN.items():
    move(room, f, (0, (0, -8, 9)), (7, (0, -6, 0.06)), (12, (0, 0, 0)))
for name in ("head", "tarot"):
    move(name, 168, (0, (0, 0, 16)), (12, (0, 0, 0)), (14, (0, 0, 0.16)), (17, (0, 0, 0)))
lids()
move("tail", 216, (0, (0, 0, -11)), (13, (0, 0, 0.15)), (16, (0, 0, 0)))
move("sign", 117, (0, (0, 0, -11)), (14, (0, 0, 0.12)), (17, (0, 0, 0)))  # hangs on the shell
yard_parts = [c.name for c in bpy.data.collections if c.name not in ROOT and c.name not in ("world", "raft", "desk")]
for i, name in enumerate(yard_parts):  # the garden comes up out of the water, one thing after the other
    move(name, 108 + 2 * i, (0, (0, 0, -6)), (9, (0, 0, 0.14)), (12, (0, 0, 0)))
eye_way()
if __name__ == "__main__":
    cycles(arg("samples", 48), arg("exposure", 0.0))
    S.render.film_transparent, S.render.use_persistent_data = False, True
    S.render.image_settings.color_mode = "RGB"
    out = arg("out", "story")
    for piece in arg("frames", "0-%d" % LAST).split(","):
        a, _, b = piece.partition("-")
        for f in range(int(a), int(b or a) + 1, arg("step", 1)):
            path = os.path.abspath(os.path.join(out, "%03d.png" % f))
            if not os.path.exists(path):
                S.frame_set(f)
                S.render.filepath = path
                bpy.ops.render.render(write_still=True)
