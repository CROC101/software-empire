"""The mascot: the same crocodile as in the house, alone on a transparent ground, for public/mascot.
blender -b --factory-startup -P mascot.py -- --out x/%.png --pose all --width 960 --samples 64"""
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

bpy.ops.wm.read_factory_settings(use_empty=True)
import rooms
from croc import croc
from props import WALNUT

ARGV = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(ARGV[ARGV.index("--" + name) + 1]) if "--" + name in ARGV else default


def umbrella():
    """Eight panels like the shop awning, held over the head in his right hand."""
    with at(-0.5, -0.26, 1.02, roll=-7):
        cyl(0.016, 1.24, wood(*WALNUT), z=-0.12), ball(0.024, brass(), z=1.15)
        tube([(0, 0, -0.1), (0, 0, -0.2), (0.05, 0, -0.25), (0.1, 0, -0.2)], 0.018, wood(*WALNUT))
        for i in range(8):
            bm, rows = bmesh.new(), []
            for j in range(9):
                t = j / 8
                row = []
                for n in range(7):
                    u = n / 6
                    a = math.radians(45 * (i + u))
                    dip = math.sin(math.pi * u) * t
                    r = 0.78 * math.sin(t * 1.35) / math.sin(1.35) * (1 - 0.05 * dip)
                    row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), 1.1 - 0.36 * t**2.1 + 0.03 * dip)))
                rows.append(row)
            for p, q in zip(rows, rows[1:]):
                for n in range(6):
                    bm.faces.new((p[n], q[n], q[n + 1], p[n + 1])) if p is not rows[0] else bm.faces.new((p[n], q[n], q[n + 1]))
            mesh(bm, cloth("#a8321d" if i % 2 else "#f4ecd9"))


REST = dict(sit=True, left=(-0.4, -0.42, 0.44), right=(0.4, -0.42, 0.44))
POSES = {  # turn, pose, what he holds; "top" is seen from above
    **{f"turn-{i}": (45 * i, REST, None) for i in range(8)},
    "wave": (16, dict(left=(-0.62, -0.25, 1.5), right=(0.42, -0.32, 0.6), tilt=-4, nod=3), None),
    "point": (24, dict(left=(-0.4, -0.34, 0.66), right=(0.8, -0.16, 0.98), look=10, tilt=3), None),
    "type": (22, dict(sit=True, left=(-0.18, -0.46, 0.4), right=(0.18, -0.46, 0.4), nod=6), rooms.lap_laptop),
    "top": (0, dict(sit=True, left=(-0.62, -0.3, 0.5), right=(0.62, -0.3, 0.5)), None),
    "umbrella": (14, dict(left=(-0.5, -0.26, 1.02), right=(0.42, -0.3, 0.62), look=6), umbrella),
}

s = bpy.context.scene
s.world = bpy.data.worlds.new("w")
s.world.use_nodes = True
s.world.node_tree.nodes["Background"].inputs["Color"].default_value = (*rgb("#dfe6ee"), 1)
s.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.42
with part("lights"):
    light("AREA", 330, "#fff1dc", -3.2, -4.2, 4.6, (0, 0, 0.9), size=2.4)
    light("AREA", 120, "#cfe0ff", 4.0, -3.4, 1.8, (0, 0, 0.8), size=3.0)
    light("AREA", 250, "#ffd9a0", 2.6, 3.4, 3.4, (0, 0, 1.0), size=1.6)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
s.collection.objects.link(cam)
s.camera = cam
cam.location = 0, -9, 1.5
cam.rotation_euler = (Vector((0, 0, 0.98)) - cam.location).to_track_quat("-Z", "Y").to_euler()
cam.data.sensor_width, cam.data.lens = 36, 36 * 9 / 2.9
s.render.resolution_x, s.render.resolution_y = arg("width", 960), arg("width", 960)

names = arg("pose", "all")
for name in POSES if names == "all" else names.split(","):
    old = set(bpy.data.objects)
    turn, pose, things = POSES[name]
    with part("croc"), at(0, 0, 0.55, lean=62) if name == "top" else at(turn=turn):
        croc(**pose)
        if things:
            things()
    shoot(arg("out", "%.png").replace("%", name), arg("samples", 64))
    for o in set(bpy.data.objects) - old:
        bpy.data.objects.remove(o)
