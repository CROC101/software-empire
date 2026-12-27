"""Toolboxes: the boat shed on the slipway. One tool on the wall for every tool of the app, one drawer for every group."""
from shore import *
from croc import croc
from props import desk_lamp, mug, pendant

WIDE = CAM == "wide"
CAMS["phone"] = ((2.3, -15.0, 3.2), (3.2, 4, 4.4), 58, 0.72)
SX, SW = (4.9, 7.2) if WIDE else (3.4, 6.2)  # middle and width of the shed
FRONT, BACK, DECK, EAVE = 1.7, 6.6, 0.5, 4.2
LEFT, RIGHT = SX - SW / 2, SX + SW / 2
GROUPS = "developer text calculator converter generator network seo security identity finance time reference image document".split()
oak, pine, fresh, brass_ = wood(*WALNUT), wood(*PINE), wood(*OAK), paint("#c9973f", 0.3, 1.0)
blade_, iron, cream, rope = paint("#b9c0c2", 0.28, 1.0), paint("#30353a", 0.42, 0.9), paint("#f1e6cf", 0.7), paint("#d8c9a4", 0.85)
red, jade, blue, sun = paint("#a5382a", 0.45, coat=0.4), paint("#2f6d5e", 0.5, coat=0.4), paint("#2c5c86", 0.45, coat=0.4), paint("#d8a23c", 0.45, coat=0.4)


GLYPHS = {
    "play": [[(-0.06, -0.075), (0.08, 0), (-0.06, 0.075)]],
    "coin": [round_(0, 0, 0.075, 20)],
    "gear": [round_(0, 0, 0.085, 20, 0, 0.72)],
    "gem": [[(0, -0.085), (0.075, 0.02), (0.04, 0.07), (-0.04, 0.07), (-0.075, 0.02)]],
    "team": [round_(-0.04, 0.03, 0.035), round_(0.045, 0.03, 0.035), [(-0.09, -0.07), (0.0, -0.07), (-0.01, -0.02), (-0.07, -0.02)], [(0.01, -0.07), (0.095, -0.07), (0.075, -0.02), (0.02, -0.02)]],
    "arrow": [[(-0.08, -0.02), (0.01, -0.02), (0.01, -0.065), (0.085, 0), (0.01, 0.065), (0.01, 0.02), (-0.08, 0.02)]],
    "page": [[(-0.055, -0.08), (0.055, -0.08), (0.055, 0.04), (0.015, 0.08), (-0.055, 0.08)]],
    "star": [round_(0, 0, 0.09, 10, 0, 0.42)],
    "bolt": [[(0.02, 0.09), (-0.055, -0.012), (-0.008, -0.012), (-0.02, -0.09), (0.055, 0.016), (0.008, 0.016)]],
    "home": [[(-0.055, -0.075), (0.055, -0.075), (0.055, 0.005), (0.085, 0.005), (0, 0.085), (-0.085, 0.005), (-0.055, 0.005)]],
    "plus": [[(-0.025, -0.08), (0.025, -0.08), (0.025, -0.025), (0.08, -0.025), (0.08, 0.025), (0.025, 0.025), (0.025, 0.08), (-0.025, 0.08), (-0.025, 0.025), (-0.08, 0.025), (-0.08, -0.025), (-0.025, -0.025)]],
    "drop": [[(0, 0.09)] + [(0.06 * sin(a), -0.025 + 0.06 * cos(a)) for a in (0.9, 1.3, 1.8, 2.3, 2.8, 3.14, 3.5, 4.0, 4.5, 5.0, 5.4)]],
}
TOOLS = [  # hangs from (0, 0); one line per tool, wood and steel apart
    {fresh: [bar(-0.014, 0.014, -0.36, -0.02)], blade_: [[(-0.1, -0.07), (-0.03, -0.045), (0.0, -0.055), (0.085, -0.05), (0.085, 0.0), (0.02, 0.012), (-0.06, 0.0)]]},  # hammer
    {pine: [[(-0.03, 0.0), (0.08, 0.01), (0.09, -0.1), (-0.03, -0.1)]], blade_: [[(-0.022, -0.1), (0.078, -0.1), (0.045, -0.4), (0.005, -0.4)]]},  # saw
    {blade_: [bar(-0.014, 0.014, -0.33, -0.06), [(-0.045, -0.07), (0.045, -0.07), (0.05, -0.01), (0.022, 0.02), (0.018, -0.025), (-0.018, -0.025), (-0.022, 0.02), (-0.05, -0.01)], round_(0, -0.345, 0.035)]},  # spanner
    {red: [bar(-0.02, 0.02, -0.12, 0)], blade_: [bar(-0.006, 0.006, -0.32, -0.12)]},  # screwdriver
    {fresh: [bar(-0.018, 0.018, -0.13, 0)], blade_: [[(-0.012, -0.13), (0.012, -0.13), (0.022, -0.31), (-0.022, -0.31)]]},  # chisel
    {blade_: [[(-0.026, -0.1), (0.026, -0.1), (0.014, 0), (-0.014, 0)]], blue: [[(-0.024, -0.09), (0, -0.1), (-0.032, -0.2), (-0.028, -0.32), (-0.055, -0.32), (-0.06, -0.2)], flip([(-0.024, -0.09), (0, -0.1), (-0.032, -0.2), (-0.028, -0.32), (-0.055, -0.32), (-0.06, -0.2)])]},  # pliers
    {pine: [bar(-0.075, -0.035, -0.3, 0)], blade_: [bar(-0.035, 0.11, -0.04, 0)]},  # square
    {fresh: [bar(-0.016, 0.016, -0.11, 0)], iron: [[(-0.013, -0.11), (0.013, -0.11), (0.007, -0.36), (-0.007, -0.36)]]},  # file
    {pine: [bar(-0.015, 0.015, -0.38, 0.02)], blade_: [[(-0.02, 0.0), (0.03, 0.0), (0.11, 0.03), (0.12, -0.11), (0.03, -0.07), (-0.02, -0.07)]]},  # axe
    {pine: [[(-0.04, 0), (0.04, 0), (0.045, -0.3), (-0.045, -0.3)]], iron: [bar(-0.026, 0.026, -0.17, -0.07)], brass_: [round_(0, -0.24, 0.024)]},  # plane
    {sun: [bar(-0.026, 0.026, -0.38, 0)], cream: [round_(0, -0.19, 0.017), bar(-0.012, 0.012, -0.07, -0.03), bar(-0.012, 0.012, -0.35, -0.31)]},  # level
    {fresh: [[(-0.012, 0), (0.012, 0), (0.02, -0.16), (-0.02, -0.16)]], brass_: [bar(-0.036, 0.036, -0.2, -0.16)], cream: [bar(-0.035, 0.035, -0.28, -0.2)]},  # brush
    {iron: [bar(-0.05, -0.028, -0.36, 0), bar(-0.05, 0.07, -0.026, 0), bar(-0.05, 0.07, -0.24, -0.214)], red: [bar(0.045, 0.068, -0.35, -0.24)]},  # clamp
    {blade_: [[(0, 0), (-0.016, -0.01), (-0.06, -0.17), (-0.012, -0.31), (-0.034, -0.17), (0, -0.05)], flip([(0, 0), (-0.016, -0.01), (-0.06, -0.17), (-0.012, -0.31), (-0.034, -0.17), (0, -0.05)])]},  # calliper
    {pine: [round_(0, -0.33, 0.04, 14), round_(0, -0.02, 0.034, 14)], blade_: [bar(-0.007, 0.007, -0.12, -0.03), bar(-0.007, 0.075, -0.13, -0.115), bar(0.062, 0.076, -0.22, -0.12), bar(-0.007, 0.075, -0.225, -0.21), bar(-0.007, 0.007, -0.32, -0.21)]},  # brace
]


def wall():
    """121 tools before their painted outlines. One place is empty: that hammer is at work."""
    with spot("tools", SX, BACK, z=0):
        for i in range(int(SW / 0.4)):
            box(0.39, 0.08, EAVE + 0.4 - DECK, paint("#23483f", 0.75, vary=0.12), -SW / 2 + 0.2 + i * 0.4, 0, DECK, r=0.01)
        kinds = [[sawn(p, m, 0.05 if m in (pine, fresh, red, blue, sun) else 0.02) for m, p in t.items()] for t in TOOLS]
        marks = [sawn([[(x * 1.16, z * 1.03 + 0.008) for x, z in q] for p in t.values() for q in p], paint("#86a894", 0.9), 0.004) for t in TOOLS]
        wide = (SW - 0.6) / 21
        for i in range(121):
            k = 0 if i == 72 else (i * 7 + i // 21 * 4) % len(TOOLS)
            with at(-SW / 2 + 0.3 + (i % 21 + 0.5) * wide, -0.05, EAVE - 0.1 - i // 21 * 0.43, roll=rnd.uniform(-3, 3)):
                place(marks[k])
                for me in kinds[k] if i != 72 else []:
                    with at(y=-0.04):
                        place(me)


def curl(bm):
    """A shaving from the plane."""
    rows = [[bm.verts.new(((0.05 - 0.0018 * i) * cos(i * 0.7), y + i * 0.005, (0.05 - 0.0018 * i) * sin(i * 0.7) + 0.05)) for y in (0, 0.04)] for i in range(16)]
    for a, b in zip(rows, rows[1:]):
        bm.faces.new((a[0], a[1], b[1], b[0]))


def bench():
    """The work bench: 14 drawers, the vice, the plane with its shavings, a small model of the boat."""
    w = 2.6 if WIDE else 2.3
    dw = (w - 0.2) / 7
    with spot("drawers", LEFT + 0.3 + w / 2, FRONT + 0.7, z=DECK):
        box(w + 0.08, 0.66, 0.08, fresh, 0, 0, 0.88, r=0.012), box(w - 0.06, 0.5, 0.78, oak, 0, 0.03, 0.09)
        for x in (-w / 2 + 0.05, w / 2 - 0.05):
            box(0.1, 0.56, 0.88, oak, x, 0, 0)
        for i, name in enumerate(GROUPS):
            old, out = set(bpy.data.objects), 0.2 if i == 4 else 0.07 if i in (8, 12) else 0.015
            with at(-w / 2 + 0.1 + (i % 7 + 0.5) * dw, -0.24 - out, 0.5 - i // 7 * 0.38):
                box(dw - 0.03, 0.03, 0.34, pine, 0, 0, 0, r=0.008), box(dw - 0.07, 0.2, 0.26, oak, 0, 0.11, 0.02, r=0.004)
                box(0.19, 0.012, 0.13, brass_, 0, -0.017, 0.165, r=0.004), box(0.165, 0.012, 0.105, cream, 0, -0.021, 0.177, r=0.003)
                box(0.12, 0.035, 0.028, brass_, 0, -0.03, 0.07, r=0.012)
                if out > 0.1:
                    for k in range(9):
                        cyl(0.012, 0.09, (brass_, red, blue, sun, jade)[k % 5], -0.11 + k * 0.027, 0.08 + k % 3 * 0.03, 0.24, lean=k * 7 - 20)
            SPOTS["drawer-" + name] = set(bpy.data.objects) - old
        with at(-w / 2 + 0.2, -0.12, 0.96):  # the vice
            box(0.2, 0.2, 0.05, iron), box(0.2, 0.07, 0.13, iron, 0, 0.05, 0.05), box(0.2, 0.05, 0.13, iron, 0, -0.1, 0.05), box(0.05, 0.3, 0.05, blade_, 0, -0.1, 0.05)
            cyl(0.02, 0.18, blade_, 0, -0.12, 0.1, lean=90), cyl(0.01, 0.26, blade_, -0.13, -0.28, 0.1, roll=90)
        with at(-0.3, -0.08, 0.96, turn=12):  # the plane on its board
            box(1.0, 0.17, 0.03, pine, 0.1, 0, 0), box(0.4, 0.09, 0.09, oak, 0, 0, 0.03, r=0.02), box(0.05, 0.06, 0.16, blade_, 0.02, 0, 0.09, roll=-35), ball(0.035, brass_, -0.14, 0, 0.15)
        with at(0.75, 0.08, 1.02, turn=-18, size=0.17):
            hull(red)
        mug(0.36, 0.16, 0.96, "#a5382a"), desk_lamp(w / 2 - 0.2, 0.16, 0.96, "#2f6d5e", -1)
        chip = shape(curl)
        chip.materials.append(paint("#e6c48d", 0.7))
        for i in range(150):
            on = i % 3 == 0
            with at(rnd.uniform(-0.6, 0.35) if on else rnd.gauss(0, w * 0.38), rnd.uniform(-0.25, 0.2) if on else -0.34 - abs(rnd.gauss(0, 0.3)), 0.97 if on else 0.005, turn=rnd.uniform(0, 360), size=rnd.uniform(0.5, 1.1)):
                place(chip)


def band():
    """The checked loincloth, tied around the head."""
    for i, m in enumerate((red, cream, blue)):
        ring(0.225 - i * 0.012, 0.03, m, 0, 0.03, 0.13 + i * 0.04, lean=90)
    for r in (-28, 24):
        box(0.07, 0.02, 0.2, red, 0.2 + r * 0.001, 0.14, 0.0, r=0.006, roll=r)


def smith():
    """The crocodile forges the fittings: glowing iron, sparks, the hammer that is missing on the wall."""
    with at(SX + (0.25 if WIDE else 0.55), FRONT + 1.0, DECK, turn=-10):
        croc(left=(-0.36, -0.5, 0.76), right=(0.64, -0.24, 1.14), look=-6, nod=10, wear=band)
        with at(0.64, -0.26, 1.12, roll=-24, lean=12):
            box(0.045, 0.035, 0.56, fresh, 0, 0, -0.1, r=0.012), box(0.26, 0.11, 0.11, blade_, 0, 0, 0.4, r=0.015)
        with at(0.06, -0.84):
            cyl(0.25, 0.4, oak, r2=0.23), ring(0.247, 0.016, iron, 0, 0, 0.32, lean=90)
            for me in (sawn([[(-0.17, 0.4), (0.17, 0.4), (0.17, 0.44), (0.09, 0.48), (0.09, 0.53), (0.2, 0.56), (0.42, 0.615), (0.42, 0.63), (-0.27, 0.63), (-0.27, 0.57), (-0.1, 0.53), (-0.1, 0.48), (-0.17, 0.44)]], iron, 0.17),):
                place(me)
            box(0.3, 0.045, 0.035, glow("#ff6a1a", 16), -0.03, 0, 0.632, r=0.01), box(0.12, 0.047, 0.037, glow("#ffc26b", 34), 0.03, 0, 0.632, r=0.01)
            tube([(-0.17, 0, 0.65), (-0.34, 0.14, 0.7), (-0.46, 0.36, 0.76)], 0.014, iron), tube([(-0.17, 0.02, 0.67), (-0.33, 0.17, 0.74), (-0.42, 0.38, 0.8)], 0.014, iron)
            light("POINT", 17, "#ff8a3c", 0.02, -0.1, 0.82, shadow_soft_size=0.05)
            for i in range(34):
                g, v, up, t = rnd.uniform(0, math.tau), rnd.uniform(0.7, 2.0), rnd.uniform(0.7, 3.0), rnd.uniform(0.05, 0.55)
                path = [(0.03 + v * cos(g) * s, v * sin(g) * s * 0.7 - 0.02, 0.66 + up * s - 2.8 * s * s) for s in (t, t + 0.018, t + 0.036)]
                if path[2][2] > 0.15:
                    tube(path, 0.0055, glow("#ffb04a", 30), False, ends=(0.2, 1))


def forge():
    """Brick hearth with a bed of coals under an iron hood; the pipe leaves through the roof."""
    with at(RIGHT - 1.0, BACK - 0.85, DECK):
        for z in range(6):
            for i in range(5):
                box(0.25, 0.95, 0.13, paint(("#7b3b2b", "#8a4532", "#6d3427")[(i + z * 2) % 3], 0.9, vary=0.2), -0.52 + i * 0.26 + z % 2 * 0.04, 0, z * 0.14, r=0.012)
        box(1.45, 1.05, 0.07, paint("#565049", 0.9), 0, 0, 0.84)
        web([[(x * 0.09 - 0.5, y * 0.09 - 0.36, 0.93 + 0.09 * noise.noise(Vector((x * 1.7, y * 1.7, 3))) + 0.07 * cos(x / 5.5 * 1.5 - 1.5) * cos(y / 4 * 1.5 - 1.5)) for x in range(12)] for y in range(9)], coals(), 20)
        cyl(0.74, 0.62, iron, 0, 0, 1.75, r2=0.2), cyl(0.18, 3.6, iron, 0, 0, 2.35), cyl(0.3, 0.1, iron, 0, 0, 5.95, r2=0.05)
        for x in (-0.62, 0.62):
            cyl(0.03, 0.9, iron, x, -0.4, 0.9)
        light("POINT", 60, "#ff7a2e", 0, -0.2, 1.35, shadow_soft_size=0.3)


# ---- the boat that is being built ----
def skin(t, a, out=0.0):
    """Point of the hull: t = -1 .. 1 along the keel, a = 0 .. pi from rim to rim."""
    w, top, low = 0.6 * max(0.03, 1 - abs(t) ** 2.8) ** 0.75, 0.62 + 0.36 * abs(t) ** 3, 0.46 * abs(t) ** 3.2
    return Vector((1.95 * t, (w + out) * cos(a), top - (top - low + out) * sin(a) ** 0.7))


def craft():
    """On the slipway: ribs, the first planks, a lamp inside that shines out between them."""
    x, y, turn = (5.7, -0.75, 50) if WIDE else (4.75, -1.0, 58)
    with spot("craft", x, y, turn, 0.2):
        with at(roll=-5):
            for s in (-1, 1):
                box(6.2, 0.12, 0.14, oak, 0.1, s * 0.42, -0.2)
            for i in range(9):
                cyl(0.05, 1.1, pine, -2.7 + i * 0.66, 0.55, -0.04, lean=90)
            for k in (-0.95, 0.95):
                box(0.12, 0.95, 0.14, oak, k, 0, 0.02), box(0.12, 0.12, 0.42, oak, k, -0.42, 0.1), box(0.12, 0.12, 0.42, oak, k, 0.42, 0.1)
            with at(z=0.14, size=1.18):
                line = [i / 14 for i in range(-14, 15)]
                tube([(-2.12, 0, 1.12)] + [skin(t, math.pi / 2, 0.03) for t in line] + [(2.12, 0, 1.12)], 0.042, oak)
                for i in range(13):
                    t = -0.84 + i * 0.14
                    rib = [skin(t, math.pi * k / 18) for k in range(19)]
                    tube([rib[0] + Vector((0, 0, 0.1))] + rib + [rib[-1] + Vector((0, 0, 0.1))], 0.022, fresh, False)
                for s in (-1, 1):
                    tube([skin(t, math.pi / 2 - s * 1.5, 0.022) for t in line], 0.02, pine)
                    for k in range(5 if s > 0 else 4):
                        cut = line if k < 3 else line[: 18 if s > 0 else 23]
                        web([[skin(t * 0.985, math.pi / 2 - s * (0.05 + (k + u) * 0.2), 0.026 + 0.007 * (k % 2)) for t in cut] for u in (0, 0.5, 0.97)], (pine, fresh)[k % 2])
                    for t in (-0.42, 0.14, 0.56):
                        with at(*skin(t, math.pi / 2 - s * 1.5)):
                            box(0.05, 0.1, 0.035, red, z=0.03), box(0.035, 0.035, 0.18, iron, 0, s * 0.05, -0.12)
                for t in (-0.3, 0.42):
                    box(0.13, 1.1, 0.03, pine, 1.95 * t, 0, 0.52)
                lantern(0.1, 0, 1.0, 0.62, 26), tube([(0.1, -0.58, 0.66), (0.1, -0.5, 1.02), (0.1, 0.5, 1.02), (0.1, 0.58, 0.66)], 0.016, iron)


def cargo():
    """Finished and afloat: the apps, one crate for each of their seven groups."""
    x, y, turn = (-1.5, -0.7, 14) if WIDE else (1.2, -2.7, 10)
    with spot("apps", x, y, turn):
        hull(paint("#1f5a4c", 0.35, coat=0.6))
        for i, (name, m) in enumerate(zip(("play", "coin", "gear", "gem", "team", "arrow", "page"), (red, sun, blue, jade, cream, oak, iron))):
            with at((-0.6 if i < 4 else -0.4) + i % 4 * 0.4, -0.02, 0.3 if i < 4 else 0.67, turn=(i * 53 % 9) - 4):
                box(0.36, 0.36, 0.35, m, r=0.012), box(0.38, 0.38, 0.03, fresh, z=0.0), box(0.38, 0.38, 0.03, fresh, z=0.33)
                with at(0, -0.187, 0.18):
                    place(sawn(GLYPHS[name], paint("#1d2023", 0.6) if m is cream else cream, 0.012))
        tube([(1.55, 0, 0.55), (1.6, 0, 1.45), (1.46, 0, 1.62), (1.3, 0, 1.6)], 0.022, iron), lantern(1.3, 0, 1.6, 0.8, 30)
        tube([(-1.75, 0, 0.62), (-1.95, 0.2, 0.3), (-2.3, 0.6, 0.1)], 0.014, rope)


def icons():
    """The sign maker's board: twelve enamel plates, lit from behind."""
    with spot("icons", LEFT - 0.85, FRONT + 0.35, 8, DECK):
        for x in (-0.55, 0.55):
            cyl(0.04, 2.35, oak, x)
        box(1.2, 0.05, 1.54, oak, 0, 0.02, 0.72), box(1.36, 0.22, 0.05, red, 0, 0, 2.33)
        for i, name in enumerate(GLYPHS):
            with at(-0.36 + i % 3 * 0.36, -0.02, 2.06 - i // 3 * 0.365):
                box(0.33, 0.03, 0.33, (jade, red, blue, sun, iron)[(i * 2 + i // 3) % 5], 0, 0, -0.165, r=0.03)
                with at(y=-0.022, size=1.2):
                    place(sawn(GLYPHS[name], glow("#ffe7bd", 2.6 if LAMPS_ON else 0.9), 0.01))


def plan():
    """The drawing of the boat on the slipway, hung from the eave."""
    with spot("guide", LEFT + 0.72, FRONT + 0.1, z=EAVE - 0.18):
        box(1.06, 0.012, 1.3, paint("#1f4a78", 0.85), 0, 0, -1.34), cyl(0.022, 1.2, oak, -0.6, 0, -0.03, roll=90), cyl(0.022, 1.16, oak, -0.58, 0, -1.36, roll=90)
        ink_, line = paint("#dfe9f2", 0.8), [i / 12 for i in range(-12, 13)]
        with at(0, -0.012, -0.72, size=0.24):
            side = lambda p: (p.x, 0, p.z)
            tube([side(skin(t, 0)) for t in line], 0.02, ink_), tube([side(skin(t, math.pi / 2)) for t in line], 0.02, ink_)
            for i in range(-6, 7):
                tube([side(skin(i / 7, 0)), side(skin(i / 7, math.pi / 2))], 0.011, ink_, False)
        for k, x in enumerate((-0.26, 0.26)):
            with at(x, -0.012, -1.16, size=0.3):
                for t in (0.0, 0.45, 0.7, 0.86):
                    tube([(p.y, 0, p.z) for p in (skin(t, math.pi * i / 16) for i in range(17))], 0.014, ink_)
        for z in (-0.12, -0.17):
            box(0.5 if z > -0.15 else 0.32, 0.004, 0.018, ink_, -0.2 if z > -0.15 else -0.29, -0.01, z - 0.02, r=0.001, seg=1)


def shed():
    """Posts, planks, beams, the glazed roof, the window on the side with its shaft of light."""
    left = LEFT - (1.6 if WIDE else 0.3)
    for i in range(27):
        y = FRONT - 0.3 + i * 0.196
        a = left if y < FRONT + 1.3 else LEFT - 0.2
        box(RIGHT + 0.25 - a + rnd.uniform(-0.05, 0.05), 0.188, 0.07, (pine, oak, pine)[i % 3], (RIGHT + 0.25 + a) / 2, y, DECK - 0.07, r=0.008)
    for x in (left + 0.2, LEFT, SX, RIGHT):
        for y in (FRONT, BACK) if x >= LEFT else (FRONT,):
            cyl(0.1, 1.7, oak, x, y, DECK - 1.75)
            if x != SX and x >= LEFT:
                cyl(0.1, EAVE - DECK, oak, x, y, DECK)
    for y in (FRONT, 4.1, BACK - 0.1):
        box(SW + 0.3, 0.14, 0.18, oak, SX, y, EAVE - 0.05)
    for i in range(25):  # side wall with a window
        y = FRONT + 0.2 + i * 0.196
        for low, high in ((DECK, 2.1), (3.35, EAVE)) if 6 < i < 15 else ((DECK, EAVE),):
            box(0.06, 0.19, high - low, pine, RIGHT + 0.03, y, low, r=0.006)
    for k, z in enumerate((1.25, 1.62)):  # paint tins
        box(0.24, 1.3, 0.03, oak, RIGHT - 0.14, FRONT + 0.85, z)
        for i in range(6):
            cyl(0.08, 0.17, (red, sun, blue, jade, cream, iron)[(i * 5 + k) % 6], RIGHT - 0.15, FRONT + 0.3 + i * 0.21, z + 0.03), cyl(0.083, 0.015, blade_, RIGHT - 0.15, FRONT + 0.3 + i * 0.21, z + 0.19)
    with at(SX, 0, 0):
        gable(SW + 0.8, FRONT - 0.6, EAVE + 0.02, 4.25, EAVE + 2.0, 13)
    for x, n in ((SX - 0.9, 0.75), (SX + 1.5, 0.6)):
        pendant(x, 3.4, EAVE, n, "#2f6d5e", 0.24, 46)
    if LAMPS_ON:  # the strip above the tools
        light("AREA", 150, "#ffd9a8", SX - 0.6, 4.3, EAVE - 0.15, to=(SX - 0.4, BACK, 2.7), shape="RECTANGLE", size=4.6, size_y=0.25)
    for x in (LEFT, RIGHT):
        lantern(x, FRONT - 0.42, EAVE - 0.05, 0.9, 34)
    for i in range(3):  # oars against the back post, rope on its nail
        with at(LEFT + 0.12 + i * 0.13, BACK - 0.45, DECK, lean=-6, roll=-3 + i * 2):
            cyl(0.022, 2.1, fresh, z=0.5), box(0.17, 0.02, 0.6, (red, cream, jade)[i], r=0.03)
    for i in range(5):
        ring(0.19 - i * 0.012, 0.016, rope, RIGHT, FRONT - 0.12 - i * 0.02, 2.5 - i * 0.01)
    warm, power = {"night": ("#9fc0ff", 0.05), "dawn": ("#ffcaa2", 0.13), "day": ("#fff1cf", 0.13), "dusk": ("#ff9d5c", 0.16)}[SUN]
    hole = [Vector((RIGHT - 0.02, y, z)) for y, z in ((3.05, 2.12), (4.6, 2.12), (4.6, 3.33), (3.05, 3.33))]
    shaft(hole, [p + Vector((-4.6, -0.9, -2.7)) * ((p.z - DECK) / 2.7) for p in hole], warm, power * 0.4, power * 2.2, -0.25)
    light("AREA", power * 2600, warm, RIGHT + 0.4, 3.9, 3.0, to=(SX - 0.4, 3.0, DECK), size=1.2)


def logs():
    """Raw timber waits in the water."""
    with at(-4.0, 1.6, 0.05, turn=6):
        for i in range(5):
            cyl(0.17 - i % 2 * 0.02, 2.6 + i * 37 % 5 * 0.1, paint("#7a5a3c", 0.9, vary=0.25, grit=0.4), -1.4, i * 0.33, 0, roll=90)
        for x in (-0.9, 0.7):
            tube([(x, -0.2, 0.12), (x, 0.0, 0.2), (x, 1.3, 0.2), (x, 1.5, 0.12)], 0.02, rope)


def toolboxes():
    with part("place"):
        shed(), wall(), bench(), smith(), forge(), craft(), cargo(), plan()
        if WIDE:
            icons(), logs(), branch()
        if LAMPS_ON:
            light("AREA", 60, "#ffd3a1", SX - 1.6, -4.0, 3.8, to=(SX - 0.6, FRONT + 0.6, 1.3), size=2.4)
        for x, y, r, f in ((-4.6, -1.5, 0.34, 0.17), (-4.0, -2.0, 0.28, 0), (-5.3, -1.0, 0.36, 0)):
            lotus(x, y, r, f, x * 50)
        duck(1.4, -2.0, 0.9, 200) if WIDE else duck(3.4, -3.6, 0.8, 160)
        grow(shape(reed), green("#5d7d3c", 0.8), [(RIGHT + 0.7 + i * 0.37 % 2.6, 2.4 + i * 1.3 % 5, 0, 0.9 + i * 0.17 % 0.5) for i in range(30)])
