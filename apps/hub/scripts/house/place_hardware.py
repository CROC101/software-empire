"""Hardware: the water works. A computer case stands on the canal: the pump lifts the coolant to the radiator on the roof, from there it falls on the big fan wheel."""
from shore import *
from croc import croc

WIDE = CAM == "wide"
X, Y, TURN, SIZE = (4.15, 4.9, 4, 1.0) if WIDE else (2.75, 7.6, 12, 1.15)
DECK = 0.5  # height of the landing
LOW = -DECK / SIZE  # the water, seen from the landing
W, H, DEEP = 4.6, 4.2, 1.9  # the case
HOT, COLD = "#ff7a45", "#38c9b4"  # coolant before and after the radiator
oak, teak, dark = wood(*OAK), wood(*WALNUT), wood("#2c1a10", "#5a3820")
ink, ivory, soot = paint("#14181a", 0.3, coat=0.6), paint("#ece4d0", 0.38, coat=0.5, vary=0.05), paint("#070909", 0.25, coat=0.6)
gold, red, fins = paint("#c9973f", 0.3, 1.0), paint("#8f2f22", 0.35, coat=0.5), steel("#98a3a7", 0.32)
lamp = lambda color, k=1.0: glow(color, (1.25 if LAMPS_ON else 0.85) * k)
flow = lambda c: fluid("#" + "".join(f"{round(255 * v ** (1 / 2.2)):02x}" for v in c))  # from linear light
fluid = lambda color: paint(color, 0.1, coat=1.0, emit=0.9 if LAMPS_ON else 0.3)


@contextmanager
def door(name, x=0, y=0, z=0, own=True):
    """Everything made inside is one door of the page; with `own` it also gets a picture of its own."""
    old = set(bpy.data.objects)
    with at(x, y, z):
        p = stack[-1].translation
        if own:
            AT[name] = (p.x, p.y, TURN)
        yield
    SPOTS[name] = set(bpy.data.objects) - old


def falling(m, nodes, link, p):
    """Water in the air: streaks with gaps between them."""
    co, way, tex, ramp = (nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeValToRGB"))
    way.inputs["Scale"].default_value = (11, 3, 0.55)
    tex.inputs["Scale"].default_value, tex.inputs["Detail"].default_value = 1.6, 4
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.36, 0.66
    ramp.color_ramp.elements[0].color = (0.16, 0.16, 0.16, 1)
    link(co.outputs["Object"], way.inputs["Vector"]), link(way.outputs[0], tex.inputs["Vector"])
    link(tex.outputs[0], ramp.inputs[0]), link(ramp.outputs[0], p.inputs["Alpha"])
    for k in ("Base Color", "Emission Color"):
        p.inputs[k].default_value = (*rgb("#d8f3ef"), 1)
    p.inputs["Roughness"].default_value, p.inputs["Emission Strength"].default_value = 0.18, 0.22 if LAMPS_ON else 0.0


def wheel(r, mat, rim, n=9, deep=0.16):
    """Fan that looks at the viewer; it turns around its y axis."""
    for i in range(n):
        g = math.tau * i / n
        rows = []
        for k in (0, 0.25, 0.5, 0.75, 1):
            q = r * (0.2 + 0.73 * k)
            rows.append([(q * sin(g + 0.42 * k + 0.6 * t), (t - 0.5) * deep, q * cos(g + 0.42 * k + 0.6 * t)) for t in (0, 0.33, 0.67, 1)])
        web(rows, mat)
    cyl(r * 0.24, deep * 1.3, rim, 0, deep * 0.65, 0, seg=32, lean=90)
    ring(r * 0.97, r * 0.04, rim)


def horn(s, x, y, z, k=0.5):
    tube([(x, y, z), (x + s * 0.12 * k, y - 0.02, z + k), (x + s * 0.4 * k, y - 0.03, z + 1.6 * k), (x + s * 0.28 * k, y - 0.03, z + 2.7 * k)], 0.06, gold, ends=[1.1, 1.0, 0.7, 0.1])


def case():
    """Dark lacquer with brass edges, open to the canal; in front the landing."""
    with merged(ink):
        for y in (0.07, DEEP - 0.07):
            for x in (-W / 2, W / 2):
                box(0.15, 0.15, H, None, x, y, 0)
            for z in (0, H - 0.15):
                box(W, 0.15, 0.15, None, 0, y, z)
        for x in (-W / 2, W / 2):
            for z in (0, H - 0.15):
                box(0.15, DEEP, 0.15, None, x, DEEP / 2, z)
        box(W, DEEP, 0.06, None, 0, DEEP / 2, H - 0.06)
    box(W, 0.06, H, dark, 0, DEEP, 0), box(W, DEEP, 0.05, teak, 0, DEEP / 2, 0.03), box(W - 0.4, 0.05, 0.04, lamp("#ffe2bd"), 0, 0.17, H - 0.2)
    for x in (-W / 2, W / 2):
        box(0.06, DEEP, H, teak, x, DEEP / 2, 0)
    a, b = W / 2 + 0.075, H
    tube([(-a, -0.012, 0), (a, -0.012, 0), (a, -0.012, b), (-a, -0.012, b), (-a, -0.012, 0)], 0.02, brass(), False)
    with at(-W / 2 - 0.05, DEEP / 2, 0, turn=-90):  # wall of the plugs: small windows
        for x in (-0.42, 0.18):
            for z in (0.75, 1.75, 2.75):
                box(0.42, 0.04, 0.56, gold, x, 0, z), box(0.35, 0.05, 0.49, lamp("#ffc978", 0.9), x, 0, z + 0.035)
                box(0.02, 0.06, 0.49, gold, x, 0, z + 0.035), box(0.35, 0.06, 0.02, gold, x, 0, z + 0.27)
    with merged(oak):
        for i in range(11):
            box(5.65, 0.128, 0.06, None, -0.675, -0.08 - i * 0.137, -0.06, r=0.01)
        for i in range(3):
            box(1.05, 0.24, 0.05, None, -0.75, -1.64 - i * 0.22, -0.17 - i * 0.15)
    with merged(dark):
        for x in (-3.3, -1.5, 0.3, 2.0):
            for y in (-0.25, -1.36):
                cyl(0.075, 1.4, None, x, y, -1.46, seg=16)
        for x in (-2.1, 0, 2.1):
            for y in (0.2, 1.7):
                cyl(0.1, 1.5, None, x, y, -1.5, seg=16)
        for x in (-3.42, 2.08):
            cyl(0.06, 0.62, None, x, -1.46, -0.1, seg=16)
    for x in (-3.42, 2.08):
        ball(0.075, gold, x, -1.46, 0.56)


def board():
    """The wall of the hall: brass lines lead to small lit windows."""
    box(3.05, 0.07, 2.95, paint("#0f3d30", 0.38, coat=0.6), -0.6, 1.72, 1.15)
    with merged(gold):
        for _ in range(46):
            x, z, s, up = rnd.uniform(-1.95, 0.55), rnd.uniform(1.3, 3.85), rnd.choice((-1, 1)), rnd.uniform(0.06, 0.2)
            line = [(x, z), (x + s * rnd.uniform(0.15, 0.6), z)]
            line += [(line[1][0] + s * up, z + up), (line[1][0] + s * (up + rnd.uniform(0.1, 0.4)), z + up)]
            tube([(max(-2.05, min(0.85, p)), 1.68, q) for p, q in line], 0.008, None, False)
    for x, z, k in ((-1.0, 2.62, 0), (-0.3, 2.66, 1), (-0.02, 3.92, 0), (-1.05, 3.9, 1), (0.75, 1.55, 0), (0.75, 2.45, 1), (-0.62, 2.52, 1), (0.1, 2.5, 0)):
        box(0.17, 0.08, 0.21, soot, x, 1.67, z), box(0.1, 0.09, 0.13, lamp(("#ffc978", COLD)[k]), x, 1.67, z + 0.04)
    with merged(fins):  # heat sink of the board
        for i in range(12):
            box(0.52, 0.42, 0.075, None, -1.76, 1.5, 2.62 + i * 0.118)
    box(0.46, 0.36, 1.42, ink, -1.76, 1.52, 2.62)


def pump():
    """The processor is the pump house: its gauge shows how hard it works."""
    for r, deep, mat in ((0.56, 0.1, gold), (0.5, 0.42, ink), (0.44, 0.44, gold)):
        cyl(r, deep, mat, 0, 0, 0, lean=90, seg=64)
    cyl(0.41, 0.446, paint("#f1ead8", 0.4, emit=0.55 if LAMPS_ON else 0.0), lean=90, seg=64)
    ring(0.475, 0.026, lamp(COLD), 0, -0.425)
    with merged(soot):
        for i in range(-6, 7):
            with at(0, -0.449, 0, roll=i * 20):
                box(0.016 if i % 3 else 0.028, 0.008, 0.07 if i % 3 else 0.11, None, 0, 0, 0.36 - (0.07 if i % 3 else 0.11), r=0.002)
    with at(0, -0.457, 0, roll=38):
        poly([(-0.022, -0.09), (0.022, -0.09), (0.006, 0.3), (-0.006, 0.3)], 0.008, red)
    cyl(0.045, 0.465, gold, lean=90)


def memory():
    """Four towers in a row; their light runs from warm to cool."""
    for i, color in enumerate(("#ff8a5c", "#ffc46b", "#7fe0b0", "#4fb7e8")):
        x = i * 0.21
        box(0.12, 0.5, 1.34, ink, x, 0, 0), box(0.075, 0.03, 1.2, lamp(color), x, -0.252, 0.07)
        box(0.15, 0.54, 0.05, gold, x, 0, 1.33), cyl(0.05, 0.2, gold, x, -0.2, 1.38, r2=0.006, seg=16)


def graphics():
    """The long gallery with three wheels, a balcony on top and a bamboo pole that holds it up."""
    box(3.15, 0.78, 0.86, ink, 0, 0, 0, r=0.05), box(3.19, 0.8, 0.035, gold, 0, 0, 0.12), box(3.0, 0.02, 0.028, lamp(COLD), 0, -0.4, 0.055)
    for i in range(3):
        x = (i - 1) * 1.02
        cyl(0.4, 0.03, soot, x, -0.38, 0.47, lean=90, seg=48), ring(0.4, 0.028, gold, x, -0.415, 0.47)
        with door(f"x-fan-{i + 1}", x, -0.46, 0.47, own=False):
            wheel(0.37, ivory, ink, 9, 0.1)
    with merged(gold):
        for i in range(16):
            cyl(0.012, 0.24, None, -1.5 + i * 0.2, -0.36, 0.86, seg=10)
        tube([(-1.52, -0.36, 1.1), (1.52, -0.36, 1.1)], 0.02, None, False)
    for x, k, pot in ((-1.3, 0.34, "#c9704a"), (0.72, 0.3, "#d8d2c0"), (1.3, 0.38, "#c9704a")):
        plant(x, -0.12, 0.86, k, pot=pot)
    tube([(1.42, -0.2, 0.02), (1.44, -0.2, -0.72)], 0.035, paint("#9a9a4a", 0.45, vary=0.1), False)


def power():
    """The power house under the hall: the round window glows while the works run."""
    box(W - 0.2, 0.08, 0.98, ink, 0, 0.2, 0.08), box(W - 0.16, DEEP - 0.2, 0.06, ink, 0, DEEP / 2 + 0.06, 1.05)
    box(W - 0.16, 0.03, 0.04, gold, 0, 0.13, 1.06)
    with at(-0.95, 0.15, 0.57):
        cyl(0.4, 0.02, lamp("#ffb045"), lean=90, seg=48)
        for q in (0.12, 0.22, 0.32, 0.42):
            ring(q, 0.014 if q < 0.4 else 0.03, gold if q > 0.4 else ink, 0, -0.04)
        with merged(ink):
            for i in range(8):
                g = math.tau * i / 8
                tube([(0.05 * cos(g), -0.045, 0.05 * sin(g)), (0.41 * cos(g), -0.045, 0.41 * sin(g))], 0.012, None, False)
    for i in range(6):  # its cables climb to the board
        x = 1.12 + i * 0.05
        tube([(x + 0.2, 1.2, 1.1), (x + 0.24, 1.15, 1.7), (x + 0.1, 1.25, 2.5), (0.98, 1.6, 2.75 + i * 0.09)], 0.021, (ivory, red)[i % 2])


def drawers():
    for i, (out, color) in enumerate(((0.28, COLD), (0.0, "#ffc46b"))):
        z = 0.6 - i * 0.4
        box(0.92, 0.5, 0.31, teak, 0, 0.36 - out, z), box(0.5, 0.012, 0.15, ivory, -0.12, 0.106 - out, z + 0.08)
        ball(0.032, lamp(color), 0.33, 0.105 - out, z + 0.155, seg=16), ring(0.05, 0.01, gold, 0.33, 0.106 - out, z + 0.155)


def roof():
    """The radiator lies on the roof; beside it the glass tower with the coolant."""
    with merged(fins):
        for i in range(68):
            box(0.02, 1.42, 0.28, None, -W / 2 + 0.17 + i * (W - 0.34) / 67, 0, 0.07, r=0.003)
    for z in (0, 0.35):
        box(W + 0.24, 1.56, 0.07, ink, 0, 0, z)
    for s in (-1, 1):
        box(0.26, 1.6, 0.36, gold, s * W / 2, 0, 0.03, r=0.05), horn(s, s * (W / 2 + 0.1), -0.72, 0.4, 0.22), horn(s, s * (W / 2 + 0.1), 0.72, 0.4, 0.22)
    tube([(-W / 2 - 0.1, -0.79, 0.42), (W / 2 + 0.1, -0.79, 0.42)], 0.022, gold, False)
    way = [rgb(c) for c in (HOT, "#ffdc9a", COLD)]  # the coolant gives its warmth away on the way to the weir
    for i in range(16):
        k = i / 7.5
        a, b = way[int(k)], way[min(int(k) + 1, 2)]
        x, d = -1.12 + i * (W / 2 + 1.02) / 16, (W / 2 + 1.02) / 16
        tube([(x, -0.83, 0.21), (x + d, -0.83, 0.21)], 0.05, flow([p + (q - p) * (k % 1) for p, q in zip(a, b)]), False)
    with at(-1.3, 0, 0.42), door("x-tank", own=False):
        cyl(0.44, 0.07, ink), cyl(0.31, 0.44, fluid(COLD), z=0.08), cyl(0.37, 0.62, glass(), z=0.07, seg=48)
        for z in (0.09, 0.38, 0.68):
            ring(0.375, 0.018, gold, 0, 0, z, lean=90)
        lathe([(0, 0.5), (0.04, 0.42), (0.17, 0.2), (0.36, 0.05), (0.54, 0.0), (0.53, -0.03), (0, -0.01)], scales(*TILE), 0, 0, 0.7, seg=48)
        ring(0.535, 0.02, gold, 0, 0, 0.69, lean=90), cyl(0.03, 0.24, gold, z=1.17, r2=0.004), ball(0.045, gold, 0, 0, 1.19)


def weir():
    """The trough leads the cooled water over the wheel and lets it fall."""
    a = W / 2 + 0.1
    with merged(oak):
        box(1.62, 0.8, 0.06, None, a + 0.8, 0.55, H + 0.08), box(1.62, 0.06, 0.32, None, a + 0.8, 0.95, H + 0.08)
        box(0.34, 0.06, 0.32, None, a + 0.17, 0.16, H + 0.08), box(0.3, 0.06, 0.32, None, a + 1.46, 0.16, H + 0.08), box(0.06, 0.8, 0.32, None, a + 1.6, 0.55, H + 0.08)
    box(1.5, 0.74, 0.02, fluid("#8fe0d6"), a + 0.8, 0.55, H + 0.25)
    with merged(dark):
        tube([(a + 1.5, 0.9, H + 0.1), (a + 1.5, 0.9, LOW - 1)], 0.07, None, False), tube([(a + 1.5, 0.9, H - 0.55), (a + 0.95, 0.9, H + 0.08)], 0.045, None, False)
    x = a + 0.86
    with door("x-weir", own=False):
        rows = []
        for i in range(19):
            v = i / 18
            half, y, z = 0.44 - 0.06 * v, 0.15 - 0.22 * v**0.7, H + 0.28 - (H + 0.28 - LOW - 2.06) * v**1.8
            rows.append([(x + half * u / 8, y + 0.05 * noise.noise(Vector((u * 0.7, v * 2.2, 3))) * (0.3 + v), z) for u in range(-8, 9)])
        web(rows, material("falling", falling))
        with merged(material("falling", falling)):
            for _ in range(70):
                g, q = rnd.uniform(0, math.pi), rnd.uniform(0.1, 0.75)
                ball(rnd.uniform(0.01, 0.03), None, x + q * cos(g), -0.1 + rnd.uniform(-0.25, 0.25), LOW + 2.06 + q * 0.6 * sin(g), seg=8)
        with merged(paint("#eef7f4", 0.5)):
            for _ in range(26):
                ball(rnd.uniform(0.05, 0.13), None, x + rnd.gauss(0, 0.42), -0.15 + rnd.gauss(0, 0.2), LOW + 0.01, sz=0.18, seg=12)


def mill():
    """The case fan is the water wheel."""
    for s in (-1, 1):
        tube([(0, -0.36, 0.06), (s * 0.8, -0.42, -1.9)], 0.05, dark, False)
    cyl(0.06, 1.0, dark, 0, 0.55, 0, lean=90)
    with door("x-fan-4", own=False):
        wheel(0.84, ivory, ink, 9, 0.2)
        ring(0.76, 0.016, lamp(COLD), 0, -0.12)
        for y in (-0.24, 0.24):
            ring(0.92, 0.035, teak, 0, y), ring(1.06, 0.022, gold, 0, y)
        with merged(oak):
            for i in range(20):
                with at(roll=i * 18):
                    box(0.045, 0.5, 0.25, None, 0, 0, 0.85, r=0.006)


def keeper():
    """The crocodile keeps the works running: one hand on the valve, the spanner in the other."""

    def cap():
        lathe([(0, 0.15), (0.13, 0.145), (0.235, 0.09), (0.25, 0.0), (0.24, -0.02), (0, -0.01)], paint("#245a70", 0.7, vary=0.06), 0, 0.02, 0.2)
        ring(0.25, 0.018, gold, 0, 0.02, 0.2, lean=90), box(0.32, 0.22, 0.018, soot, 0, -0.29, 0.19, r=0.008, lean=8)

    croc(left=(-0.44, -0.36, 0.92), right=(0.52, -0.22, 0.86), look=8, nod=4, wear=cap)
    with at(-0.45, -0.38, 0.72, roll=-16):
        box(0.07, 0.035, 0.46, fins, r=0.012)
        place(sawn([[(-0.12, 0.44), (-0.05, 0.4), (0.05, 0.4), (0.12, 0.44), (0.15, 0.56), (0.1, 0.66), (0.055, 0.64), (0.06, 0.55), (0, 0.51), (-0.06, 0.55), (-0.055, 0.64), (-0.1, 0.66), (-0.15, 0.56)]], fins, 0.045))
    with at(0.74, 0, 0):
        cyl(0.055, 0.84, gold), cyl(0.12, 0.03, gold), tube([(0, 0, 0.45), (0, 0.9, 0.45)], 0.05, gold, False), cyl(0.09, 0.2, gold, 0, 0.02, 0.84, lean=90)
        ring(0.23, 0.028, red, 0, -0.2, 0.84), ball(0.05, red, 0, -0.2, 0.84)
        with merged(red):
            for i in range(4):
                with at(0, -0.2, 0.84, roll=i * 90 + 20):
                    box(0.03, 0.022, 0.22, None)


def mouse():
    """The keeper's boat: a computer mouse on its own cable."""
    ball(0.42, ivory, 0, 0, 0.05, sx=1.3, sy=0.8, sz=0.6, seg=48)
    with at(-0.27, 0, 0.245, roll=-12):
        cyl(0.075, 0.05, soot, 0, 0.025, 0, lean=90), ring(0.075, 0.01, lamp(COLD), 0, -0.03, 0)
    tube([(-0.52, 0, 0.1), (-0.7, 0.1, 0.2), (-0.72, 0.7, 0.35), (-0.5, 1.1, DECK + 0.25)], 0.018, soot)


def hardware():
    with part("place"):
        with at(X, Y, DECK, turn=TURN, size=SIZE):
            with door("case"):
                case()
            with door("board"):
                board()
            with door("cpu", -0.62, 1.68, 3.3):
                pump()
            with door("ram", 0.12, 1.42, 2.62):
                memory()
            with door("gpu", -0.42, 1.1, 1.42):
                graphics()
            with door("psu"):
                power()
            with door("ssd", 0.52):
                drawers()
            with door("cooler", 0, 0.95, H + 0.02):
                roof()
            with door("x-coolant", own=False):
                tube([(-0.85, 1.3, 3.62), (-1.0, 1.0, 3.85), (-1.12, 0.9, H + 0.05)], 0.07, fluid(HOT))
                tube([(-0.3, 1.35, 3.02), (-0.1, 1.05, 2.5), (0.6, 0.95, 2.44), (1.3, 0.95, 2.62), (1.42, 0.95, 3.2), (1.42, 0.95, H + 0.05)], 0.07, fluid(COLD))
            for z in (2.0, 3.25):  # the two fans in the front wall of the case
                with at(W / 2 - 0.14, 0.95, z, turn=-90):
                    cyl(0.56, 0.03, soot, 0, 0.09, 0, lean=90, seg=48), wheel(0.54, fins, ink, 9, 0.06), ring(0.5, 0.014, lamp(COLD), 0, -0.07)
            with door("weir"):
                weir()
            with door("fan", W / 2 + 0.96, 0, LOW + 1.0):
                mill()
            with door("keeper", -2.62, -0.72):
                keeper()
            with door("monitor", 1.42, -0.9):
                monitor(shot("home-hardware"), 1.25, power=0.65 if LAMPS_ON else 1.1, stand=0.3, ratio=0.625)
            plant(-3.2, -0.25, 0, 0.8), plant(2.0, -0.3, 0, 0.62, pot="#d8d2c0")
            lantern(-W / 2 - 0.32, -0.3, H - 0.1, 0.9, 22), lantern(W / 2 + 1.86, 0.1, H + 0.02, 0.8, 18)
            tube([(-W / 2, 0, H + 0.05), (-W / 2 - 0.32, -0.3, H - 0.1)], 0.025, gold, False), tube([(W / 2 + 1.7, 0.3, H + 0.1), (W / 2 + 1.86, 0.1, H + 0.02)], 0.025, gold, False)
            if LAMPS_ON:
                light("AREA", 130, "#ffe2bd", 0.1, 0.25, H - 0.25, to=(-0.4, 1.7, 2.0), size=1.6)
                light("POINT", 12, COLD, 1.5, 0.7, 3.0, shadow_soft_size=0.2)
                light("AREA", 70, "#ffd3a1", -1.6, -3.6, 3.0, to=(-1.4, -0.5, 0.6), size=2.2)
        with spot("mouse", X - 1.9, Y - 3.0, 14):
            mouse()
        for x, y, r, f in ((X + 1.2, Y - 3.4, 0.3, 0.0), (X + 1.75, Y - 3.0, 0.24, 0.9), (X - 4.4, Y - 2.6, 0.3, 0.0), (X - 4.9, Y - 2.1, 0.26, 1.0), (X - 6.6, Y - 4.4, 0.32, 0.0), (X + 3.3, Y - 3.6, 0.34, 1.0)):
            lotus(x, y, r, f, x * 50)
        duck(X - 3.4, Y - 3.7, 0.9, 150), duck(X - 4.0, Y - 3.3, 0.5, 140)
        far = [(X + 0.4, Y + 4.4), (X + 3.8, Y + 5)]
        grow(shape(crown), green("#2f5f3c", 0.8), [(x + i * 1.3 - 1, y + i % 2 * 1.6, 1.7 + i * 0.35, 1.7) for x, y in far for i in range(3)])
        grow(shape(reed), green("#5d7d3c", 0.8), [(x - 2.2 + i * 0.37, y - 1.6 + i * 0.53 % 1.4, 0, 0.8 + i * 0.17 % 0.5) for x, y in far for i in range(13)])
