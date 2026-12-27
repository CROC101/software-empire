"""Community: the long pier on the night of the lanterns. Every door of the app is a thing on the pier."""
from shore import *
from croc import croc
from props import tripod

WIDE = CAM == "wide"
CAMS["phone"] = ((2.3, -15.0, 3.2), (3.2, 4, 4.4), 58, 0.72)
PX, PY, PW, PD, DECK = 3.0, 0.7, 5.8, 3.5, 0.55  # the platform where the friends sit
SX, SY = (5.6 if WIDE else 4.6), 9.4  # the pavilion at the far end
FIRE = {"night": 2.1, "dusk": 1.8, "dawn": 1.1, "day": 0.05}[SUN]
gold, dark, oak, pine = paint("#c9973f", 0.3, 1.0), paint("#16191b", 0.45), wood(*WALNUT), wood(*PINE)
red, cream, jade, rope = paint("#8f2f22", 0.5, coat=0.4), paint("#f1e6cf", 0.7), paint("#2f6d5e", 0.6), paint("#d8c9a4", 0.85)


def room(name):
    return os.path.join(PUBLIC, "house", f"night-{name}.webp")


def fire(low, high, power):
    """Thin paper with a flame below: bright at the mouth, deep red at the top."""

    def build(m, nodes, wire, b):
        c, s, r = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeSeparateXYZ"), nodes.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*rgb(low), 1), (*rgb(high), 1)
        wire(c.outputs["Generated"], s.inputs[0]), wire(s.outputs["Z"], r.inputs[0])
        wire(r.outputs[0], b.inputs["Emission Color"]), wire(r.outputs[0], b.inputs["Base Color"])
        b.inputs["Emission Strength"].default_value, b.inputs["Roughness"].default_value = power, 0.9

    return material(("fire", low, high, power), build)


def balloon(bm):
    """Paper lantern that flies: open mouth, slightly creased sides."""
    rows, n = ((0.27, 0), (0.33, 0.2), (0.38, 0.5), (0.37, 0.74), (0.3, 0.92), (0.15, 1.01), (0.0, 1.03)), 24
    ring_ = [[bm.verts.new((r * (1 + 0.02 * (-1) ** k) * cos(math.tau * k / n), r * (1 + 0.02 * (-1) ** k) * sin(math.tau * k / n), z)) for k in range(n)] for r, z in rows]
    for a, b in zip(ring_, ring_[1:]):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))


def flock():
    """A river of lanterns that climbs from the end of the pier; the calm part of the sky keeps only far ones."""
    eye, _, _, _ = CAMS[CAM]
    side, up, tilt = (0.5625, 0.281, 0.033) if WIDE else (0.2235, 0.31, -0.063)
    drift = 1 / 18.5 if WIDE else 0.0474
    spots = []
    for i in range(150 if WIDE else 90):
        t = rnd.random() ** 1.25  # 0 at the water, 1 at the top edge
        far = rnd.uniform(30, 80) if i % 4 else rnd.uniform(20, 30)  # the near ones fly in the page
        u = (0.36 if WIDE else 0.2) + 0.3 * math.sin(2.3 * t) * t + rnd.gauss(0, 0.05 + 0.2 * t)
        if i % 5 == 0:  # single ones over the whole sky, small and far
            u, far = rnd.uniform(-1, 1), rnd.uniform(45, 85)
        if abs(u) > 1.05 or (WIDE and u < 0.0 and far < 42):
            continue
        v = 0.06 + 0.98 * t  # height over the middle, 1 = top edge
        spots.append((eye[0] + far * (drift + u * side), eye[1] + far, eye[2] + far * (v * up - tilt), rnd.uniform(0.85, 1.15)))
    grow(shape(balloon), fire("#ffae40", "#c9500c", FIRE), spots)


def paper(x, y, z, color="#ffd9a0", size=1.0):
    """Paper lantern with ribs and a tail that hangs from (x, y, z)."""
    with at(x, y, z, size=size):
        lathe([(0, 0), (0.09, 0), (0.1, -0.03), (0.17, -0.12), (0.2, -0.24), (0.17, -0.36), (0.1, -0.45), (0.09, -0.48), (0, -0.48)], glow(color, 3.2 if LAMPS_ON else 0.25), seg=24)
        for h in (-0.01, -0.47):
            cyl(0.1, 0.03, gold, z=h - 0.015)
        for i in range(5):
            tube([(0.05 * cos(i * 1.257), 0.05 * sin(i * 1.257), -0.48), (0.06 * cos(i * 1.257), 0.06 * sin(i * 1.257), -0.72)], 0.006, red, False)


def string(a, b, sag, n):
    """Paper lanterns in four colours on a line."""
    a, b = Vector(a), Vector(b)
    line = [a.lerp(b, i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]
    tube(line, 0.008, rope, False)
    for i, p in enumerate(line[1:-1]):
        paper(p.x, p.y, p.z, ("#ffd9a0", "#ff9d6b", "#ffe9c2", "#f7a8a0")[i % 4], 0.72)
        if LAMPS_ON and i % 2 == 0:
            light("POINT", 12, "#ffbd78", p.x, p.y - 0.25, p.z - 0.3, shadow_soft_size=0.2)


def pier():
    """Platform in front, a narrow way behind it to the pavilion."""
    plank = wood("#6b5038", "#a88a64")
    with at(PX, PY, 0):
        for i in range(17):
            box(PW + 0.1 * math.sin(i * 2.3), PD / 17 - 0.018, 0.07, plank, 0.04 * math.sin(i * 5.1), (i - 8) * PD / 17, DECK - 0.07)
        for y in (-PD / 2 + 0.15, 0, PD / 2 - 0.15):
            box(PW - 0.2, 0.14, 0.16, oak, 0, y, DECK - 0.24)
            for x in (-PW / 2 + 0.25, -0.9, 0.9, PW / 2 - 0.25):
                cyl(0.09, 1.5, oak, x, y, DECK - 1.55)
    n = 44
    for i in range(n):  # the way to the pavilion
        t = (i + 0.5) / n
        x, y = 4.3 + (SX - 4.3) * t, PY + PD / 2 + (SY - 1.3 - PY - PD / 2) * t
        box(1.45 + 0.05 * math.sin(i * 3.1), 0.13, 0.06, plank, x + 0.02 * math.sin(i * 4.7), y, DECK - 0.06)
        if i % 11 == 5:
            for s in (-0.72, 0.72):
                cyl(0.06, 2.75, oak, x + s, y, -0.5), ball(0.075, gold, x + s, y, 2.27)
                lantern(x + s * 1.02, y - 0.1, 2.1, 0.7, 14)
    for x in (PX - PW / 2 + 0.12, PX + PW / 2 - 0.12):  # masts of the platform with paper lanterns between them
        cyl(0.06, 3.3, oak, x, PY + PD / 2 - 0.1, DECK - 0.1), ball(0.085, gold, x, PY + PD / 2 - 0.1, DECK + 3.22)
    string((PX - PW / 2 + 0.12, PY + PD / 2 - 0.1, DECK + 3.1), (PX + PW / 2 - 0.12, PY + PD / 2 - 0.1, DECK + 3.1), 0.45, 10)


def flower():
    with at(0.17, -0.02, 0.2, lean=60, roll=30):
        for i in range(5):
            ball(0.05, paint("#f6d9dd", 0.7), 0.05 * cos(i * 1.257), 0.05 * sin(i * 1.257), 0, sz=0.35, seg=12)
        ball(0.026, gold, 0, 0, 0.02, seg=12)


def scarf():
    for i, m in enumerate((red, cream, red)):
        ring(0.205 - i * 0.004, 0.035, m, 0, 0.02, -0.2 - i * 0.045, lean=90)


def friends():
    """The mat, the low table with tea and fruit, and three friends who talk."""
    with spot("chat", PX + 0.15, PY - 0.15, z=DECK):
        for i in range(38):  # woven mat
            box(0.082, 2.3, 0.012, (cream, jade, cream, red, cream, paint("#d8b25a", 0.7))[i % 6], (i - 18.5) * 0.083, 0, 0, r=0.002, seg=1)
        cyl(0.62, 0.05, red, z=0.31), cyl(0.63, 0.02, gold, z=0.322)
        lathe([(0.16, 0.02), (0.14, 0.12), (0.22, 0.24), (0.42, 0.31)], red, seg=40), cyl(0.4, 0.03, red, z=0.012)
        with at(0.02, -0.02, 0.36):
            lathe([(0, 0), (0.1, 0), (0.14, 0.06), (0.13, 0.13), (0.06, 0.18), (0, 0.18)], jade, seg=32), ball(0.02, gold, 0, 0, 0.195)
            tube([(0.12, 0, 0.06), (0.2, 0, 0.1), (0.23, 0, 0.17)], 0.018, jade, ends=(1.3, 1, 0.7)), tube([(-0.12, 0, 0.12), (-0.2, 0, 0.1), (-0.13, 0, 0.03)], 0.011, gold)
            for x, y in ((-0.36, -0.12), (0.36, -0.1), (0.05, 0.36)):
                cyl(0.04, 0.05, cream, x, y, r2=0.052)
            lathe([(0, 0), (0.12, 0.0), (0.19, 0.05), (0.18, 0.05), (0, 0.015)], cream, 0.0, -0.34, seg=32)
            for i in range(7):  # mandarins
                ball(0.05, paint("#e88a2c", 0.5), 0.085 * cos(i) * (i > 0), -0.34 + 0.085 * sin(i) * (i > 0), 0.06 + 0.05 * (i == 0), sz=0.9, seg=16)
        for x, y, turn, way in (
            (-1.12, 0.05, 62, dict(left=(-0.36, -0.42, 0.62), right=(0.36, -0.44, 0.7), look=-8, smile=8, wear=scarf)),
            (1.14, 0.08, -58, dict(left=(-0.46, -0.3, 1.02), right=(0.32, -0.42, 0.6), look=10, tilt=6, smile=9)),
            (0.0, 0.98, 4, dict(left=(-0.4, -0.4, 0.66), right=(0.4, -0.4, 0.66), look=-14, tilt=-5, smile=7, wear=flower)),
        ):
            with at(x, y, 0.012, turn=turn, size=0.92):
                croc(sit=True, **way)
        if LAMPS_ON:
            light("AREA", 85, "#ffcf98", 0, -1.6, 2.9, to=(0, 0.2, 0.5), size=1.6)


def board():
    """Notice board with the photos and notes of everybody."""
    with spot("feed", PX - PW / 2 + 0.95, PY + PD / 2 - 0.55, 8, DECK):
        for x in (-0.86, 0.86):
            cyl(0.05, 2.15, oak, x, 0.04)
        box(1.72, 0.06, 1.16, paint("#b98d5b", 0.95, grit=0.5), 0, 0, 0.72), box(1.84, 0.1, 0.07, oak, 0, 0, 0.67), box(1.84, 0.1, 0.07, oak, 0, 0, 1.87)
        for s in (-1, 1):
            box(2.1, 0.34, 0.045, red, 0, s * 0.15, 2.12, lean=s * 26)
        cards = ((-0.58, 1.42, "canva", 5), (-0.1, 1.45, "hall", -4), (0.42, 1.4, "tarot", 3), (-0.42, 0.98, "stream", -6), (0.12, 0.93, "crocnotes", 4), (0.6, 0.96, "commerce", -3))
        for x, z, name, roll in cards:
            with at(x, -0.036, z, roll=roll):
                box(0.42, 0.008, 0.36, cream, 0, 0, -0.03, r=0.002, seg=1)
                picture(room(name), 0.37, 0.27, 0, -0.006, 0.035, emit=0.5 if LAMPS_ON else 0.05, crop=(0.2, 0.1, 0.8, 0.9)), ball(0.016, red, 0, -0.012, 0.315, seg=12)
        for x, z, m, roll in ((-0.72, 0.8, "#f3d06a", 6), (0.36, 1.2, "#bfe0cf", -7), (0.75, 1.55, "#f6b9a8", 5)):
            with at(x, -0.05, z, roll=roll):
                box(0.17, 0.005, 0.17, paint(m, 0.8), r=0.001, seg=1)
                for i in range(3):
                    box(0.11 - 0.02 * i, 0.003, 0.008, dark, -0.01, -0.004, 0.12 - i * 0.035, r=0, seg=1)
        if LAMPS_ON:
            light("AREA", 26, "#ffcf98", 0, -0.9, 2.1, to=(0, 0, 1.2), size=0.7)


def turner():
    """Lantern that turns: its six sides are the short films."""
    with spot("reels", PX + PW / 2 - 0.62, PY - PD / 2 + 0.72, 12, DECK):
        for i in range(4):
            tube([(0.24 * cos(i * 1.571 + 0.785), 0.24 * sin(i * 1.571 + 0.785), 0), (0.1 * cos(i * 1.571 + 0.785), 0.1 * sin(i * 1.571 + 0.785), 0.62)], 0.022, oak, False)
        with at(z=0.62):
            lathe([(0, 0), (0.4, 0), (0.43, 0.05), (0.36, 0.09), (0, 0.09)], red, seg=6)
            for i, name in enumerate(("canva", "tarot", "versus", "stream", "crocbyte", "hardware")):
                with at(turn=60 * i):
                    picture(room(name), 0.345, 0.68, 0, -0.3, 0.1, emit=1.7 if LAMPS_ON else 0.3, crop=(0.33, 0, 0.67, 1))
                    tube([(0.175, -0.303, 0.09), (0.175, -0.303, 0.79)], 0.014, gold, False)
            lathe([(0, 0.78), (0.37, 0.78), (0.46, 0.8), (0.3, 0.93), (0.1, 1.05), (0.03, 1.18), (0, 1.2)], red, seg=6), ball(0.045, gold, 0, 0, 1.22)
            for i in range(6):
                x, y = 0.45 * cos(i * 1.0472), 0.45 * sin(i * 1.0472)
                tube([(x, y, 0.8), (x, y, 0.6)], 0.012, gold, False, ends=(0.6, 1.4))
        if LAMPS_ON:
            light("POINT", 22, "#ffc489", 0, -0.55, 1.1, shadow_soft_size=0.3)


def telescope():
    """Brass telescope that follows the lanterns."""
    with spot("explore", PX - PW / 2 + 0.55, PY - PD / 2 + 0.5, -28, DECK):
        tripod(0, 0, 1.12, oak, 0.42)
        with at(0, 0, 1.18, lean=-58):
            cyl(0.075, 0.5, gold, z=0.02, r2=0.085), cyl(0.055, 0.42, red, z=-0.4), cyl(0.04, 0.2, gold, z=-0.58), cyl(0.1, 0.06, gold, z=0.5), cyl(0.085, 0.01, glass(0.02), z=0.555)
            cyl(0.066, 0.03, gold, z=-0.03)


def folded(x, y, s, turn):
    """Folded paper boat with a candle: a letter on its way."""
    with at(x, y, 0.01, turn=turn, size=s):
        w, d, h = 0.62, 0.17, 0.3
        for k in (-1, 1):
            web([[(-w, 0, h + 0.05), (-w * 0.42, k * 0.02, 0), (w * 0.42, k * 0.02, 0), (w, 0, h + 0.05)], [(-w, 0, h + 0.05), (-w * 0.36, k * d, h * 0.62), (w * 0.36, k * d, h * 0.62), (w, 0, h + 0.05)]], paint("#f7f1e2", 0.85), 5)
            web([[(-0.26, k * 0.04, h * 0.3), (0.26, k * 0.04, h * 0.3)], [(-0.02, 0, h * 1.75), (0.02, 0, h * 1.75)]], paint("#fbf6ea", 0.85), 5)
            for i in range(3):
                tube([(-0.2 + 0.03 * i, k * (0.085 + 0.045 * i), 0.09 + 0.045 * i), (0.2 - 0.03 * i, k * (0.085 + 0.045 * i), 0.09 + 0.045 * i)], 0.003, paint("#7c8fa3", 0.8), False)
        if LAMPS_ON:
            cyl(0.02, 0.06, cream, 0.2, -0.07, 0.17), ball(0.02, glow("#ffc066", 30), 0.2, -0.07, 0.26, sz=1.8, seg=12), light("POINT", 5, "#ffb866", 0.2, -0.14, 0.33, shadow_soft_size=0.05)


def letters():
    with spot("messages", *((-1.6, -0.5) if WIDE else (0.9, -2.6)), 0, 0):
        folded(0, 0, 1.0, 24), folded(-1.25, 0.75, 0.8, -12), folded(0.55, 1.35, 0.7, 40)


def pavilion():
    """The small hall at the far end: the calendar, the clock, the bench."""
    with spot("meetings", SX, SY, z=DECK):
        box(3.0, 2.5, 0.09, pine, 0, 0, -0.09)
        for x in (-1.3, 1.3):
            for y in (-1.05, 1.05):
                cyl(0.075, 2.3, oak, x, y), cyl(0.06, 1.4, oak, x, y, -1.45)
            box(0.09, 2.1, 0.12, oak, x, 0, 2.2)
            for i in range(9):
                cyl(0.022, 0.5, oak, x, -0.9 + i * 0.225, 0)
            box(0.07, 2.1, 0.05, oak, x, 0, 0.5)
        box(2.7, 0.09, 0.14, oak, 0, -1.05, 2.18), box(2.7, 0.06, 1.7, pine, 0, 1.05, 0.5)
        box(0.8, 0.02, 0.9, cream, -0.5, 1.0, 1.05), box(0.8, 0.03, 0.18, red, -0.5, 0.995, 1.78)
        for i in range(28):
            box(0.075, 0.01, 0.075, paint("#e2a23b", 0.7) if i == 16 else paint("#cfc3aa", 0.8), -0.8 + (i % 7) * 0.1, 0.985, 1.62 - i // 7 * 0.13, r=0.002, seg=1)
        cyl(0.3, 0.04, cream, 0.62, 1.0, 1.5, lean=90), ring(0.3, 0.03, gold, 0.62, 0.97, 1.5)
        for a, n in ((60, 0.17), (-20, 0.23)):
            with at(0.62, 0.945, 1.5, roll=a):
                box(0.022, 0.01, n, dark, 0, 0, 0, r=0.002, seg=1)
        box(2.0, 0.4, 0.06, oak, 0, 0.7, 0.42), lantern(0, 0, 2.3, 1.0, 40)
        gable(3.5, -1.65, 2.2, 0, 3.55, 9)


def community():
    with part("place"):
        pier(), friends(), turner(), pavilion(), letters()
        if WIDE:
            board(), telescope(), branch()
        if SUN != "day":
            flock()
            light("AREA", 160 * FIRE, "#ffb469", PX + 2, 24, 13, to=(PX - 2, 2, 0), size=14)  # the light of all lanterns on the canal
        for x, y, r, f in ((-4.9, -1.3, 0.34, 0), (-4.3, -1.9, 0.3, 0.16), (-3.7, -1.2, 0.26, 0), (-5.6, -0.5, 0.36, 0.18)):
            lotus(x, y, r, f, x * 50)
        for x, y in ((-0.6, 2.6), (-2.6, 3.8), (7.4, 1.6), (-3.4, 1.1), (0.4, 5.2)):
            krathong(x, y)
        duck(-2.9, -1.9, 1.0, 20)
        grow(shape(reed), green("#5d7d3c", 0.8), [(8.6 + i * 0.37 % 3.4, 3.4 + i * 1.3 % 5, 0, 0.9 + i * 0.17 % 0.5) for i in range(26)])
        with spot("lantern", 0, -40, z=0.35):  # one lantern alone, behind the camera: the page lets copies of it rise
            grow(shape(balloon), fire("#ffae40", "#c9500c", FIRE), [(0, 0, 0, 1)])
