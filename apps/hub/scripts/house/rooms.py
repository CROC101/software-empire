"""What stands in the twelve rooms. Every function gets the width of its room and builds in room space:
x from -w/2 to w/2, y from 0 (open front) to 3 (back wall), z from the floor up to 2.5."""
from props import *
from croc import croc

GOLD = lambda: paint("#d9a441", 0.25, 1.0)
CLOTH = lambda c: paint(c, 0.9, sheen=0.5, grit=0.2)


def commerce(w):
    cream, red, green, oak = paint("#f4ecd9", 0.55), paint("#b4472f", 0.55), paint("#2f5d50", 0.4, coat=0.4), wood(*OAK)
    n = 13
    for color, first in ((cream, 0), (red, 1)):
        with merged(color):
            for i in range(first, n, 2):
                x = -w / 2 + w * (i + 0.5) / n
                box(w / n, 0.8, 0.02, None, x, 0.1, 2.33, lean=26, r=0.004, seg=1)
                box(w / n, 0.02, 0.1, None, x, -0.262, 2.08, r=0.004, seg=1)  # behind the round end: faces in one plane render black
                cyl(w / n / 2, 0.02, None, x, -0.255, 2.085, lean=90, b=0.003, seg=24)
    # counter
    with at(-0.62, 1.05):
        box(1.9, 0.5, 0.86, green, r=0.02)
        for i in range(4):
            box(0.4, 0.02, 0.62, paint("#3b7565", 0.4, coat=0.4), -0.69 + 0.46 * i, -0.255, 0.12, r=0.01)
        box(2.06, 0.64, 0.06, paint("#efe5cf", 0.25, coat=0.6), z=0.86, r=0.02)
        monitor(shot("home-commerce"), 0.5, -0.62, -0.02, 0.92, 1.3, 0.08, turn=-12)
        with at(0.12, 0, 0.92):  # scales: what is paid waits here until both sides agree
            m = GOLD()
            cyl(0.1, 0.025, m), tube([(0, 0, 0), (0, 0, 0.42)], 0.012, m, False), ball(0.022, m, z=0.43)
            tube([(-0.24, 0, 0.4), (0, 0, 0.42), (0.24, 0, 0.4)], 0.009, m)
            for s in (-1, 1):
                for k in (-0.07, 0.07):
                    tube([(s * 0.24, 0, 0.4), (s * 0.24 + k, 0, 0.17)], 0.003, m, False)
                lathe([(0, 0.13), (0.07, 0.145), (0.1, 0.175), (0.092, 0.175), (0, 0.145)], m, s * 0.24)
            parcel(0.1, 0.08, 0.07, 0.24, 0, 0.145)
            for i in range(3):
                cyl(0.035, 0.012, m, -0.24, 0, 0.145 + 0.012 * i, b=0.003, seg=24)
        parcel(0.32, 0.24, 0.2, 0.68, 0.02, 0.92, 9)
        parcel(0.2, 0.18, 0.12, 0.66, 0, 1.12, -12, tape="#b4472f")
    # goods
    for z in shelf(w - 0.3, 1.16, 0.34, 2, oak, 0, 2.72, 1.12)[:2]:
        x = -w / 2 + 0.32
        while x < w / 2 - 0.36:
            k = rnd.random()
            if k < 0.45:
                b = rnd.uniform(0.2, 0.32)
                parcel(b, 0.24, rnd.uniform(0.16, 0.36), x + b / 2, 2.68, z, tape=rnd.choice(["#e0b06a", "#b4472f", "#f4ecd9"]))
                x += b + 0.05
            elif k < 0.8:
                c = rnd.choice(["#d8a23c", "#a4432f", "#7b8f6a", "#e8dcc0"])
                lathe([(0, 0), (0.07, 0), (0.08, 0.02), (0.08, 0.19), (0.06, 0.22), (0.06, 0.235), (0, 0.235)], paint(c, 0.25, coat=0.8), x + 0.08, 2.66, z)
                cyl(0.066, 0.04, oak, x + 0.08, 2.66, z + 0.23)
                x += 0.2
            else:
                books(0.24, x, 2.68, z, 0.3)
                x += 0.3
    for a in ((0.62, 0.5, 0.5, 1.28, 1.55, 0, 6), (0.5, 0.42, 0.36, 1.26, 1.55, 0.5, -7), (0.34, 0.3, 0.24, 1.3, 1.52, 0.86, 14), (0.4, 0.34, 0.3, 1.5, 0.92, 0, 12)):
        parcel(*a)
    with at(1.32, 0.42, 1.42):
        for s in (-1, 1):
            tube([(s * 0.2, 0, 0.26), (s * 0.2, 0, 0.66)], 0.006, ink())
        box(0.56, 0.02, 0.265, wood(*WALNUT), y=0.012)
        picture(label("open"), 0.54, 0.253, z=0.006)
    pendant(-1.1, 1.1, 2.5, 0.5, "#b4472f")
    pendant(0.35, 1.1, 2.5, 0.5, "#b4472f")


def hall(w):
    cream, green, oak = paint("#f1e8d4", 0.6), paint("#1f4a3c", 0.35, coat=0.6), wood(*OAK)
    n, up, run = 12, 0.205, (w - 0.08) / 12
    for i in range(n):  # stairs to the next floor
        x = -w / 2 + 0.04 + run * (i + 0.5)
        box(run, 0.8, up * (i + 1) - 0.035, cream, x, 2.55, r=0.002, seg=1)
        box(run + 0.03, 0.86, 0.035, oak, x - 0.012, 2.53, up * (i + 1) - 0.035, r=0.008)
        box(run + 0.034, 0.46, 0.006, cloth("#a4432f"), x - 0.012, 2.55, up * (i + 1), r=0.002, seg=1)
        tube([(x, 2.14, up * (i + 1)), (x, 2.14, up * (i + 1) + 0.62)], 0.012, cream, False)
    tube([(-w / 2 + 0.08, 2.14, up + 0.62), (w / 2 - 0.08, 2.14, up * n + 0.62)], 0.028, wood(*WALNUT), False)
    with at(0.6, 2.1):  # the door under the stairs
        with at(z=0):
            poly([(-0.46, 0), (0.46, 0), (0.46, 1.2)] + [(0.46 * math.cos(math.radians(g)), 1.2 + 0.4 * math.sin(math.radians(g))) for g in range(10, 171, 10)] + [(-0.46, 1.2)], 0.06, oak, y=-0.03, r=0.012)
            poly([(-0.38, 0), (0.38, 0), (0.38, 1.18)] + [(0.38 * math.cos(math.radians(g)), 1.18 + 0.34 * math.sin(math.radians(g))) for g in range(10, 171, 10)] + [(-0.38, 1.18)], 0.06, green, y=-0.06, r=0.01)
        cyl(0.15, 0.02, lit("#ffc27d", 3.2), 0, -0.05, 1.14, lean=90), ring(0.15, 0.02, GOLD(), 0, -0.075, 1.14)
        box(0.3, 0.012, 0.07, GOLD(), 0, -0.07, 0.72, r=0.005), ball(0.035, GOLD(), 0.29, -0.1, 0.66)
        box(0.8, 0.46, 0.018, cloth("#6b4426"), 0, -0.36, 0.03, r=0.006)
    # one key for eleven doors
    with at(-0.36, 2.93, 1.62):
        box(1.02, 0.03, 0.62, wood(*WALNUT), r=0.02)
        m = GOLD()
        for i in range(11):
            x, z = -0.4 + 0.16 * (i % 6) + (0.08 if i > 5 else 0), 0.46 if i < 6 else 0.21
            cyl(0.008, 0.03, m, x, -0.015, z, lean=90, b=0.002, seg=12), ring(0.028, 0.007, m, x, -0.04, z - 0.03)
            box(0.01, 0.01, 0.09, m, x, -0.04, z - 0.145, r=0.002, seg=1), box(0.03, 0.01, 0.012, m, x + 0.012, -0.04, z - 0.143, r=0.002, seg=1)
    with at(-0.72, 1.35):  # umbrella stand
        lathe([(0, 0), (0.13, 0), (0.15, 0.46), (0.135, 0.46), (0.12, 0.03), (0, 0.03)], paint("#c9704a", 0.5, coat=0.4))
        for x, g, c in ((-0.03, 7, "#23395b"), (0.05, -9, "#d8a23c")):
            with at(x, 0, 0.05, roll=g):
                lathe([(0, 0), (0.012, 0.02), (0.05, 0.35), (0.058, 0.62), (0.03, 0.7), (0, 0.72)], CLOTH(c), seg=14, sharp=20)
                tube([(0, 0, 0.7), (0, 0, 0.88), (0.03, 0, 0.94), (0.08, 0, 0.92), (0.085, 0, 0.86)], 0.013, oak)
    rug(1.5, 0.9, 0.05, 0.95, "#23395b", "#b65c42", "#e8dcc0")
    lantern_ = paint("#8a6a35", 0.35, 1.0)
    tube([(0.05, 1.0, 2.5), (0.05, 1.0, 2.12)], 0.007, lantern_, False)
    lathe([(0, 2.12), (0.03, 2.11), (0.16, 2.0), (0.16, 1.98), (0, 1.98)], lantern_, 0.05, 1.0, seg=8)
    lathe([(0, 1.98), (0.12, 1.98), (0.09, 1.74), (0, 1.74)], lit("#ffc27d", 7), 0.05, 1.0, seg=8)
    shine("POINT", 18, "#ffc27d", 0.05, 0.9, 1.62, shadow_soft_size=0.1)


def wrench(x, z, h, y=2.84, turn=0):
    m = steel()
    with at(x, y, z, roll=turn):
        box(h * 0.13, 0.016, h * 0.8, m, z=h * 0.1, r=0.006), ring(h * 0.1, h * 0.045, m, 0, 0, h * 0.06)
        poly([(-0.17, 0), (0.17, 0), (0.2, 0.2), (0.08, 0.26), (0.08, 0.1), (-0.08, 0.1), (-0.08, 0.26), (-0.2, 0.2)], 0.02, m, y=-0.01, z=h * 0.84, r=0.004, size=h * 0.8)


def toolboxes(w):
    oak, red, yellow = wood(*OAK), paint("#b7331f", 0.28, coat=0.8), paint("#e0a72e", 0.4, coat=0.4)
    with at(-0.38, 2.9, 1.06):
        box(2.3, 0.03, 1.3, paint("#d9c6a0", 0.8, grit=0.3), r=0.008)
        with merged(ink(0.8)):
            for i in range(25):
                for j in range(14):
                    cyl(0.009, 0.004, None, -1.08 + 0.09 * i, -0.0135, 0.065 + 0.09 * j, lean=90, b=0, seg=8)
    for x, h in ((-1.36, 0.62), (-1.17, 0.52), (-1.0, 0.43), (-0.85, 0.35)):
        wrench(x, 1.6, h)
    for i, c in enumerate(("#b7331f", "#e0a72e", "#2f5d50", "#23395b", "#b7331f")):  # screwdrivers
        with at(-0.62 + 0.13 * i, 2.84, 1.98 - 0.0 * i):
            lathe([(0, 0), (0.022, 0.01), (0.03, 0.05), (0.024, 0.09), (0.03, 0.14), (0.018, 0.16), (0, 0.16)], paint(c, 0.25, coat=0.8))
            cyl(0.008, 0.2 - 0.02 * i, steel(), z=-0.2 + 0.02 * i, b=0.001, seg=12)
    with at(0.28, 2.84, 1.62):  # hammer
        cyl(0.018, 0.5, oak, b=0.005), box(0.26, 0.05, 0.075, steel(), z=0.46, r=0.012), cyl(0.045, 0.05, steel(), -0.13, 0, 0.497, roll=-90)
    with at(-0.55, 2.85, 1.3):  # saw
        poly([(0, 0), (0.72, 0.1), (0.72, 0.17), (0, 0.24)], 0.008, steel())
        poly([(-0.2, -0.02), (0, -0.02), (0.03, 0.26), (-0.16, 0.26)], 0.03, oak, y=-0.012, r=0.012)
    ring(0.13, 0.012, yellow, 0.52, 2.84, 1.45), cyl(0.12, 0.04, ink(), 0.52, 2.87, 1.45, lean=90)
    # bench
    table(2.2, 0.72, 0.86, oak, -0.42, 2.3, top=0.09, leg=0.11)
    with at(-1.28, 2.02, 0.86):
        m = paint("#23395b", 0.35, 0.3, coat=0.4)
        box(0.2, 0.26, 0.09, m), box(0.24, 0.06, 0.17, m, y=0.09, z=0.07), box(0.24, 0.06, 0.17, m, y=-0.08, z=0.07)
        cyl(0.02, 0.2, steel(), 0, -0.1, 0.12, lean=90), tube([(-0.12, -0.28, 0.12), (0.12, -0.28, 0.12)], 0.01, steel(), False)
    monitor(shot("home-toolboxes"), 0.72, -0.8, 2.36, 0.86, 1.2, 0.14)
    desk_lamp(0.42, 2.3, 0.86, "#b7331f", -1)
    for i, c in enumerate(("#a07a52", "#d8b07a", "#6b4426")):
        box(0.5 - 0.06 * i, 0.1, 0.03, wood(c, "#d8b07a"), -0.1 + 0.03 * i, 2.12, 0.86 + 0.031 * i, turn=6 * i - 5)
    # chest of drawers, one drawer for each kind of tool
    with at(1.08, 1.75):
        box(0.86, 0.52, 1.0, red, z=0.1, r=0.02)
        for i, h in enumerate((0.1, 0.1, 0.13, 0.13, 0.18, 0.2)):
            z = 0.99 - sum((0.1, 0.1, 0.13, 0.13, 0.18, 0.2)[: i + 1]) - 0.012 * i
            box(0.78, 0.03, h, paint("#c9402a", 0.25, coat=0.9), y=-0.27, z=z + 0.06, r=0.01), box(0.6, 0.03, 0.018, steel(), y=-0.295, z=z + 0.04 + h, r=0.006)
        for a in (-1, 1):
            cyl(0.05, 0.05, ink(), a * 0.34 - 0.025, -0.16, 0.05, roll=90)
        box(0.62, 0.3, 0.2, yellow, z=1.1, r=0.02), tube([(-0.22, 0, 1.3), (-0.2, 0, 1.4), (0.2, 0, 1.4), (0.22, 0, 1.3)], 0.014, ink())
        for a in (-0.18, 0.18):
            box(0.06, 0.02, 0.07, steel(), a, -0.155, 1.22, r=0.006)
    with merged(paint("#efe5cf", 0.5, coat=0.3)):  # small drawers
        for i in range(4):
            for j in range(5):
                box(0.165, 0.2, 0.145, None, 0.94 + 0.18 * i, 2.8, 1.62 + 0.16 * j, r=0.012, seg=1)
    with merged(GOLD()):
        for i in range(4):
            for j in range(5):
                ball(0.013, None, 0.94 + 0.18 * i, 2.69, 1.68 + 0.16 * j, seg=10)
    stool(-0.95, 1.25, 0.56, 0.18, CLOTH("#b7331f"), ink())
    pendant(-0.5, 1.5, 2.5, 0.42, "#e0a72e", 0.22, 20)


def fan(x, y, z, r, color="#ffb45e", power=5):
    with at(x, y, z):
        ring(r, 0.009, lit(color, power)), cyl(r * 0.28, 0.02, ink(), y=0.01, lean=90)
        with merged(paint("#3a4448", 0.4)):
            for i in range(9):
                box(r * 0.62, 0.006, r * 0.3, None, r * 0.52 * math.cos(math.tau * i / 9), 0, r * 0.52 * math.sin(math.tau * i / 9) - r * 0.15, roll=-40 * i + 25, r=0.002, seg=1)


def board(w, h, x, y, z, color="#1f5a45", **way):
    """Circuit board with chips and gold tracks."""
    with at(x, y, z, **way):
        box(w, 0.01, h, paint(color, 0.35, coat=0.6), r=0.004)
        with merged(ink(0.3)):
            for _ in range(9):
                a, b = rnd.uniform(0.05, 0.16) * w, rnd.uniform(0.05, 0.14) * h
                box(a, 0.014, b, None, rnd.uniform(-0.38, 0.38) * w, -0.008, rnd.uniform(0.06, 0.8) * h, r=0.002, seg=1)
        with merged(GOLD()):
            for i in range(16):
                box(w * 0.018, 0.012, h * 0.05, None, (-0.42 + 0.056 * i) * w, -0.004, 0.012 * h, r=0, seg=1)
                box(rnd.uniform(0.1, 0.3) * w, 0.002, 0.004, None, rnd.uniform(-0.3, 0.3) * w, -0.0065, rnd.uniform(0.1, 0.92) * h, r=0, seg=1)


def hardware(w):
    dark, oak = ink(0.35), wood(*WALNUT)
    table(2.3, 0.78, 0.78, oak, -0.5, 2.1, leg=0.09)
    monitor(shot("home-hardware"), 0.84, -1.05, 2.3, 0.78, 1.3, 0.13)
    keyboard(-1.02, 1.92, 0.78, color="#c3ccc8")
    with at(0.02, 2.12, 0.78):  # an open machine
        box(0.62, 0.3, 0.025, dark), box(0.62, 0.3, 0.025, dark, z=0.63), box(0.62, 0.012, 0.64, paint("#2a3236", 0.5), y=0.145)
        for a in (-1, 1):
            box(0.02, 0.02, 0.64, dark, a * 0.3, -0.14), box(0.02, 0.02, 0.64, dark, a * 0.3, 0.14)
        board(0.42, 0.5, -0.05, 0.12, 0.09)
        box(0.42, 0.16, 0.07, paint("#d9ddda", 0.35, 0.6), -0.05, 0.02, 0.2, r=0.012), box(0.24, 0.006, 0.012, lit("#ffb45e", 9), -0.05, -0.063, 0.23, r=0)
        for i in range(3):
            fan(0.23, 0.0, 0.14 + 0.175 * i, 0.078)
        fan(-0.1, 0.02, 0.45, 0.085)
        for i in range(4):
            box(0.012, 0.04, 0.16, dark, 0.03 + 0.024 * i, 0.09, 0.37, r=0.002), box(0.012, 0.042, 0.014, lit("#ffe0b0", 9), 0.03 + 0.024 * i, 0.09, 0.53, r=0.002)
        box(0.18, 0.2, 0.1, dark, -0.18, 0.03, 0.035)
        shine("POINT", 3.5, "#ffb45e", 0.05, -0.12, 0.32, shadow_soft_size=0.06)
    with at(0.44, 2.05, 0.78):  # soldering corner
        tube([(0.02, 0, 0), (0.02, 0, 0.12), (0.1, -0.02, 0.17)], 0.012, steel()), cyl(0.05, 0.02, dark)
        board(0.2, 0.14, 0.08, -0.2, 0.004, "#23395b", lean=-86)
    # oscilloscope on the shelf of the wall
    box(1.6, 0.3, 0.05, oak, -0.86, 2.8, 1.72)
    with at(-1.3, 2.76, 1.77):
        box(0.5, 0.26, 0.32, paint("#c9cfc6", 0.45, coat=0.2), r=0.02), box(0.3, 0.012, 0.23, paint("#0f2a22", 0.2, coat=1), -0.07, -0.13, 0.045, r=0.008)
        tube([(-0.2 + 0.26 * i / 40, -0.142, 0.16 + 0.07 * math.sin(i / 40 * math.tau * 2)) for i in range(41)], 0.004, lit("#8df0b0", 14), False)
        for i in range(6):
            cyl(0.018, 0.02, dark, 0.13 + 0.055 * (i % 2), -0.13, 0.08 + 0.08 * (i // 2), lean=90, b=0.004, seg=20)
    for i, c in enumerate(("#d8a23c", "#e8dcc0", "#7fa3a8")):
        box(0.2, 0.22, 0.26 - 0.03 * i, paint(c, 0.6), -0.72 + 0.24 * i, 2.78, 1.77, r=0.006), box(0.13, 0.004, 0.08, dark, -0.72 + 0.24 * i, 2.667, 1.86, r=0)
    for i in range(2):
        board(0.42, 0.34, 0.42, 2.92, 1.36 + 0.5 * i, ("#1f5a45", "#23395b")[i])
    # rack
    with at(1.24, 2.35):
        box(0.8, 0.7, 2.16, paint("#262d31", 0.45, coat=0.2), r=0.012)
        for i in range(11):
            z = 0.1 + 0.183 * i
            box(0.68, 0.03, 0.162, paint("#3a4448", 0.4, 0.3), y=-0.35, z=z, r=0.006)
            with merged(ink(0.7)):
                for k in range(10):
                    box(0.022, 0.01, 0.1, None, -0.08 + 0.038 * k, -0.366, z + 0.03, r=0, seg=1)
            for k in range(3):
                ball(0.011, lit(("#ffb45e", "#8df0b0", "#fff1d6")[(i + k) % 3], 12), -0.29 + 0.045 * k, -0.367, z + 0.08, seg=10)
    for i in range(4):
        tube([(0.86, 2.0, 1.2 - 0.2 * i), (0.72 - 0.04 * i, 1.95, 1.0 - 0.1 * i), (0.55, 2.3, 0.86)], 0.01, paint(("#d8a23c", "#a4432f", "#7fa3a8", "#e8dcc0")[i], 0.5))
    stool(-0.95, 1.2, 0.5, 0.2, CLOTH("#d8a23c"), ink())
    pendant(-0.5, 1.6, 2.5, 0.36, "#d8a23c", 0.2, 22)
    shine("AREA", 22, "#ffd7a3", 0.9, 0.5, 2.3, (1.2, 2.4, 1), size=0.8)


def community(w):
    oak, mustard, cream = wood(*OAK), CLOTH("#dca03a"), CLOTH("#efe3c8")
    with at(-0.55, 2.2):  # sofa
        box(1.9, 0.8, 0.26, mustard, z=0.14, r=0.08, seg=4), box(1.9, 0.28, 0.66, mustard, y=0.3, z=0.26, r=0.12, seg=4)
        for s in (-1, 1):
            box(0.26, 0.84, 0.5, mustard, s * 0.92, 0, 0.14, r=0.11, seg=4), box(0.76, 0.6, 0.18, CLOTH("#e6b04c"), s * 0.39, -0.1, 0.38, r=0.07, seg=4)
            for b in (-1, 1):
                cyl(0.03, 0.16, oak, s * 0.86, b * 0.3)
        box(0.42, 0.16, 0.42, CLOTH("#2f5d50"), -0.62, 0.05, 0.54, r=0.075, lean=-16, roll=8, seg=4), box(0.38, 0.15, 0.38, cream, 0.6, 0.06, 0.54, r=0.07, lean=-16, roll=-10, seg=4)
    with at(-0.35, 1.05):  # round table
        lathe([(0, 0), (0.24, 0), (0.24, 0.025), (0.05, 0.06), (0.045, 0.38), (0.14, 0.41), (0, 0.41)], oak), cyl(0.5, 0.045, oak, z=0.41, b=0.015, seg=64)
        for x, y, c in ((-0.24, 0.05, "#a4432f"), (0.05, -0.2, "#ece6d8"), (0.25, 0.1, "#2f5d50")):
            mug(x, y, 0.455, c, rnd.uniform(-40, 40), 1.15)
        lathe([(0, 0), (0.13, 0), (0.16, 0.02), (0, 0.012)], paint("#ece6d8", 0.3, coat=0.6), -0.02, 0.18, 0.455)
        for i in range(7):
            ball(0.034, paint("#c98a4a", 0.7, grit=0.4), -0.02 + 0.07 * math.cos(i), 0.18 + 0.07 * math.sin(i), 0.49, sz=0.6, seg=14)
    for x, y, c in ((0.62, 0.95, "#2f5d50"), (-1.35, 0.95, "#efe3c8")):
        lathe([(0, 0), (0.22, 0.0), (0.29, 0.1), (0.3, 0.22), (0.24, 0.33), (0, 0.36)], CLOTH(c), x, y, seg=48, sharp=180)
    # the feed as a mirror on the floor
    with at(1.2, 2.2, 0.05, turn=-10):
        box(0.72, 0.06, 1.5, ink(0.25), r=0.075, seg=4), picture(shot("m-community"), 0.65, 1.406, y=-0.032, z=0.045, emit=1.0 if ON[0] else 0)
    framed(0.86, 0.56, -0.95, 2.93, 1.34, shot("home-community"), mat=0.045, emit=0.25)
    for x, z, a, b, c, d in ((-0.24, 1.62, 0.34, 0.28, "#7fa3a8", "#efe3c8"), (-0.24, 1.26, 0.34, 0.28, "#2f5d50", "#dca03a"), (0.2, 1.34, 0.4, 0.5, "#dca03a", "#a4432f")):
        framed(a, b, x, 2.93, z, fill=c), cyl(b * 0.2, 0.004, paint(d, 0.7), x, 2.914, z + b * 0.55, lean=90, b=0), box(a - 0.06, 0.004, b * 0.26, paint(d, 0.7), x, 2.914, z + 0.03, r=0)
    # lamp in the shape of a word
    with at(0.8, 2.86, 1.64):
        pts = [(0.3 * math.copysign(abs(math.cos(t)) ** 0.5, math.cos(t)), 0.19 + 0.19 * math.copysign(abs(math.sin(t)) ** 0.6, math.sin(t))) for t in (math.radians(-90 + 9 * i) for i in range(40))]
        poly(pts, 0.07, lit("#ffd9a0", 3.4), r=0.012), poly([(-0.2, 0.06), (-0.05, 0.02), (-0.22, -0.13)], 0.07, lit("#ffd9a0", 3.4))
        for x in (-0.12, 0, 0.12):
            cyl(0.032, 0.02, ink(), x, 0.0, 0.19, lean=90, seg=24)
        shine("POINT", 9, "#ffc98f", 0, -0.25, 0.2, shadow_soft_size=0.2)
    row = curve([(-w / 2, 0.5, 2.42), (-0.9, 0.55, 2.2), (0, 0.5, 2.36), (0.9, 0.55, 2.2), (w / 2, 0.5, 2.42)], 6)
    tube(row, 0.007, ink())
    for i, p in enumerate(row[1:-1]):
        if i % 2 == 0:
            ball(0.034, lit("#ffc27d", 9), p.x, p.y, p.z - 0.05, seg=16)
    shine("AREA", 24, "#ffc27d", 0, 0.6, 2.2, (0, 2, 0.4), size=2, size_y=0.2, shape="RECTANGLE")
    plant(1.52, 1.2, 0, 0.92, "#ece6d8")
    rug(2.5, 1.5, -0.4, 1.1, "#2f5d50", "#efe3c8", "#dca03a")


def cabinet(x, y, turn, color, name, bars):
    """Arcade machine, front to the viewer."""
    side, body = paint(color, 0.3, coat=0.8), ink(0.4)
    shape = [(-0.36, 0), (0.36, 0), (0.36, 1.86), (-0.3, 1.86), (-0.36, 1.68), (-0.16, 1.6), (-0.06, 1.1), (-0.42, 0.98), (-0.42, 0.86), (-0.3, 0.78)]
    with at(x, y, turn=turn):
        for s in (-1, 1):
            with at(s * 0.36, turn=90):
                poly(shape, 0.04, side, y=-0.02, r=0.008)
        box(0.68, 0.56, 0.84, body, y=0.04), box(0.68, 0.3, 1.8, body, y=0.18)
        with at(0, -0.1, 1.1, lean=-10):
            box(0.62, 0.02, 0.5, lit("#16232e", 1.2), r=0.01), words(name, 0.2, lit(color, 7), 0, -0.012, 0.28, 0.004, "seguibl.ttf")
            for i, k in enumerate(bars):
                box(0.055, 0.012, 0.03 + 0.17 * k, lit(color, 5), -0.22 + 0.088 * i, -0.012, 0.05, r=0.004)
        box(0.68, 0.42, 0.04, paint("#2a2f33", 0.4), y=-0.2, z=0.92, lean=8)
        for i in range(2):
            tube([(-0.2 + 0.3 * i, -0.22, 0.95), (-0.2 + 0.3 * i, -0.24, 1.05)], 0.012, steel(), False), ball(0.034, paint("#c3301f", 0.2, coat=1), -0.2 + 0.3 * i, -0.24, 1.07)
            for k in range(3):
                cyl(0.021, 0.02, paint(("#ffb45e", "#efe3c8", "#7fa3a8")[k], 0.3, coat=0.8), -0.12 + 0.3 * i + 0.05 * k, -0.24 + 0.03 * (k % 2), 0.94, seg=20)
        box(0.68, 0.05, 0.2, lit("#ffcf8a", 3.0), y=-0.3, z=1.65, lean=-14, r=0.01)
        for k in (-1, 1):
            box(0.14, 0.012, 0.2, paint("#1b1e20", 0.5), k * 0.13, -0.245, 0.3), box(0.05, 0.02, 0.03, lit("#ffb45e", 5), k * 0.13, -0.25, 0.42)


def versus(w):
    cabinet(-0.95, 1.8, 26, "#d8a23c", "PC1", (0.5, 0.9, 0.35, 0.7, 1, 0.6))
    cabinet(0.95, 1.8, -26, "#2f8d66", "PC2", (0.8, 0.4, 1, 0.55, 0.45, 0.9))
    with at(0, 2.9, 1.42):
        with at(z=0.18):
            words("VS", 0.62, lit("#ffb45e", 5), -0.0, -0.05, 0, 0.03, "seguibl.ttf")
        for i in range(26):
            g = math.tau * i / 26
            ball(0.026, lit("#fff1d6", 9), 0.56 * math.cos(g), -0.03, 0.4 + 0.42 * math.sin(g), seg=12)
        shine("POINT", 14, "#ffb45e", 0, -0.4, 0.4, shadow_soft_size=0.25)
    box(0.86, 0.26, 0.05, wood(*WALNUT), 0, 2.84, 0.9)
    for x, k in ((-0.27, 0.8), (0, 1.1), (0.27, 0.72)):
        with at(x, 2.82, 0.95, size=k):
            lathe([(0, 0), (0.08, 0), (0.08, 0.04), (0.03, 0.06), (0.02, 0.1), (0.075, 0.15), (0.09, 0.25), (0.082, 0.25), (0.06, 0.16), (0, 0.13)], GOLD())
            for s in (-1, 1):
                tube([(s * 0.08, 0, 0.23), (s * 0.13, 0, 0.21), (s * 0.11, 0, 0.15), (s * 0.06, 0, 0.14)], 0.008, GOLD())
    box(0.5, 0.36, 0.7, ink(), 0, 2.72, r=0.02), box(0.3, 0.01, 0.12, lit("#ffcf8a", 2.4), 0, 2.535, 0.44)
    with at(0, 0.95):
        cyl(0.92, 0.012, cloth("#d8a23c"), z=0.03, seg=64), cyl(0.84, 0.014, cloth("#7a2f3e"), z=0.031, seg=64), cyl(0.42, 0.016, cloth("#efe3c8"), z=0.032, seg=64)
    for s in (-1, 1):
        stool(s * 0.72, 0.85, 0.52, 0.19, paint("#c3301f", 0.3, coat=0.6), steel())
    shine("AREA", 30, "#ffc98f", 0, 0.4, 2.35, (0, 2.2, 0.9), size=1.6)


def stream(w):
    dark = ink(0.45)
    with merged(paint("#33473f", 0.95)):
        for i in range(10):
            for j in range(6):
                cyl(0.2, 0.09, None, -w / 2 + w * (i + 0.5) / 10, 2.9, 0.82 + 0.29 * j, r2=0.02, b=0, seg=4, lean=90, turn=0, roll=0)
    table(1.6, 0.66, 0.76, wood(*OAK), 0.28, 2.2)
    monitor(shot("home-stream"), 0.92, 0.3, 2.4, 0.76, 1.3, 0.12)
    keyboard(0.26, 2.02, 0.76, 0.4)
    tube([(1.0, 2.3, 0.76), (1.0, 2.3, 1.1), (0.92, 2.1, 1.55), (0.66, 1.9, 1.42)], 0.013, dark, False)
    with at(0.63, 1.88, 1.25):
        lathe([(0, 0), (0.04, 0), (0.045, 0.02), (0.045, 0.12), (0.05, 0.13), (0.05, 0.2), (0.03, 0.235), (0, 0.24)], steel(), sharp=30), ring(0.075, 0.006, dark, z=0.1)
    for s in (-1, 1):  # speakers
        with at(0.3 + s * 0.68, 2.42, 0.76):
            box(0.2, 0.2, 0.34, wood(*WALNUT), r=0.012), cyl(0.07, 0.012, dark, 0, -0.1, 0.12, lean=90), cyl(0.035, 0.012, dark, 0, -0.1, 0.26, lean=90)
    with at(-0.98, 1.75):  # ring light
        tripod(0, 0, 1.2), ring(0.27, 0.032, lit("#fff3dd", 9), 0, -0.02, 1.5), ring(0.27, 0.036, dark, 0, 0.02, 1.5)
        box(0.09, 0.012, 0.18, dark, 0, -0.02, 1.41, r=0.01), tube([(0, 0, 1.2), (0, 0, 1.41)], 0.01, dark, False)
        shine("AREA", 16, "#fff0d8", 0, -0.1, 1.5, (0.5, -2, 1.1), size=0.5, shape="DISK")
    with at(1.0, 1.1):  # camera, seen from its side
        tripod(0, 0, 1.12, spread=0.34)
        with at(0, 0, 1.12, turn=-24):
            box(0.36, 0.18, 0.22, dark, r=0.02), box(0.16, 0.1, 0.06, dark, 0.04, 0, 0.24, r=0.01), tube([(-0.12, 0, 0.22), (-0.1, 0, 0.33), (0.12, 0, 0.33), (0.14, 0, 0.22)], 0.014, dark)
            with at(-0.18, 0, 0.11, roll=-90):
                lathe([(0, 0), (0.07, 0), (0.07, 0.12), (0.085, 0.13), (0.085, 0.2), (0.07, 0.2), (0.06, 0.15), (0, 0.15)], dark, sharp=30)
            box(0.2, 0.01, 0.13, paint("#0f1416", 0.2, coat=1), 0.05, -0.092, 0.05, r=0.006), ball(0.012, lit("#ff4a2e", 14), 0.15, -0.09, 0.19, seg=12)
    with at(0.42, 2.86, 1.76):
        box(0.82, 0.12, 0.25, dark, r=0.02), picture(label("onair"), 0.76, 0.2, y=-0.066, z=0.025, emit=2.6 if ON[0] else 0)
        shine("POINT", 5, "#ff5a3a", 0, -0.3, 0.05, shadow_soft_size=0.2)
    with at(-0.5, 1.95, 0, turn=12, lean=-14):  # clapper board
        box(0.52, 0.02, 0.38, dark, z=0.02), box(0.52, 0.026, 0.07, paint("#f4ecd9", 0.6), z=0.4)
        for i in range(5):
            poly([(0, 0), (0.05, 0), (0.09, 0.07), (0.04, 0.07)], 0.03, dark, -0.25 + 0.105 * i, -0.016, 0.4)
        box(0.52, 0.026, 0.07, paint("#f4ecd9", 0.6), 0, 0, 0.48, roll=-14)
    tube([(-0.98, 1.7, 0.03), (-0.6, 1.3, 0.04), (0.1, 1.5, 0.04), (0.3, 2.0, 0.04)], 0.012, dark)
    rug(1.7, 1.0, 0.1, 1.0, "#7a2f3e", "#33473f")
    pendant(-0.25, 1.0, 2.5, 0.3, "#efe3c8", 0.17, 14)


SWATCH = ["#1c2022", "#33424a", "#5d7587", "#7fa3a8", "#c3ccc8", "#1f4a3c", "#2f5d50", "#4a9c72", "#7b8f6a", "#b9c79a", "#5b2c38", "#a4432f", "#c9704a", "#dca03a", "#f2cf7a", "#4b1e2c", "#6b4426", "#b98a57", "#e8dcc0", "#f7f1e1"]


def design(w):
    oak = wood(*PINE)
    for i in range(10):  # every colour the house uses
        for j in range(6):
            c = SWATCH[(i * 2 + j * 7) % 20]
            box(0.155, 0.03, 0.155, paint(c, 0.35, coat=0.5), -w / 2 + 0.17 + 0.172 * i, 2.93, 1.22 + 0.172 * j, r=0.018)
    # switches as large as plates
    for i, on in enumerate((True, False)):
        with at(0.95, 2.9, 1.86 - 0.36 * i):
            box(0.58, 0.07, 0.28, lit("#ffb45e", 1.6) if on else paint("#33424a", 0.4, coat=0.5), r=0.034, seg=3)
            ball(0.115, paint("#fdfbf4", 0.25, coat=0.8), 0.14 if on else -0.14, -0.05, 0.14, sy=0.5)
    box(0.86, 0.03, 0.035, paint("#33424a", 0.4), 0.95, 2.92, 1.27, r=0.015), box(0.46, 0.034, 0.04, paint("#a4432f", 0.3, coat=0.6), 0.75, 2.918, 1.268, r=0.015), ball(0.075, paint("#fdfbf4", 0.25, coat=0.8), 0.98, 2.88, 1.288, sy=0.6)
    # drafting table
    with at(0.72, 1.85):
        for s in (-1, 1):
            tube([(s * 0.52, 0.25, 0), (s * 0.52, -0.05, 0.84)], 0.024, oak, False), tube([(s * 0.52, -0.3, 0), (s * 0.52, 0.1, 0.84)], 0.024, oak, False)
        tube([(-0.52, 0.1, 0.35), (0.52, 0.1, 0.35)], 0.02, oak, False)
        with at(0, 0, 0.88, lean=-62):
            box(1.3, 0.04, 0.84, oak, z=-0.36, r=0.01), picture(shot("home-design"), 0.98, 0.61, -0.04, -0.024, -0.24, emit=0.12)
            box(1.2, 0.02, 0.035, steel(), 0, -0.035, -0.3), box(0.035, 0.018, 0.5, paint("#dca03a", 0.4), 0.55, -0.034, -0.24)
        desk_lamp(0.6, 0.2, 1.12, "#a4432f", -1, size=0.9)
    # the parts everything is built from
    for z in shelf(1.5, 0.92, 0.36, 2, oak, -0.72, 2.7)[:2]:
        for i in range(7):
            c, x = SWATCH[(i * 3 + 6) % 20], -1.36 + 0.21 * i
            k = i % 4
            if k == 0:
                box(0.16, 0.16, 0.16, paint(c, 0.35, coat=0.5), x, 2.62, z, r=0.02)
            elif k == 1:
                cyl(0.075, 0.24, paint(c, 0.35, coat=0.5), x, 2.62, z, b=0.015)
            elif k == 2:
                ball(0.085, paint(c, 0.3, coat=0.7), x, 2.62, z + 0.085)
            else:
                box(0.17, 0.17, 0.3, paint(c, 0.35, coat=0.5), x, 2.62, z, r=0.07, seg=4)
    words("Aa", 0.42, paint("#a4432f", 0.3, coat=0.7), -1.12, 2.62, 0.925, 0.05, "georgiab.ttf")
    for i, c in enumerate(("#dca03a", "#2f5d50", "#e8dcc0")):
        box(0.42 - 0.05 * i, 0.26, 0.05, paint(c, 0.5), -0.36, 2.64, 0.925 + 0.051 * i, turn=5 * i, r=0.006)
    with at(-1.15, 1.35):  # rolls of paper
        lathe([(0, 0), (0.19, 0), (0.22, 0.42), (0.205, 0.42), (0.18, 0.02), (0, 0.02)], paint("#b98a57", 0.8, grit=0.6))
        for i in range(6):
            g = math.tau * i / 6
            with at(0.09 * math.cos(g), 0.09 * math.sin(g), 0.03, roll=9 * math.cos(g), lean=-9 * math.sin(g)):
                cyl(0.04, 0.72 + 0.09 * (i % 3), paint(("#fbf6e9", "#7fa3a8", "#f2cf7a")[i % 3], 0.8), b=0.003, seg=20), cyl(0.028, 0.004, ink(), z=0.722 + 0.09 * (i % 3), b=0, seg=20)
    stool(1.25, 1.0, 0.56, 0.19, CLOTH("#33424a"), oak)
    rug(1.7, 0.95, 0.1, 1.05, "#33424a", "#f7f1e1", "#dca03a")
    pendant(-0.55, 1.5, 2.5, 0.42, "#33424a", 0.23, 24)


def seat(x, y, color, turn=0):
    """Armchair."""
    m = CLOTH(color)
    with at(x, y, turn=turn):
        box(0.92, 0.84, 0.24, m, z=0.14, r=0.08, seg=4), box(0.92, 0.26, 0.82, m, y=0.32, z=0.2, r=0.12, seg=4), box(0.52, 0.56, 0.16, m, y=-0.08, z=0.35, r=0.07, seg=4)
        for s in (-1, 1):
            box(0.22, 0.82, 0.5, m, s * 0.39, 0, 0.14, r=0.1, seg=4)
            for b in (-1, 1):
                cyl(0.026, 0.16, wood(*OAK), s * 0.36, b * 0.32)


def fold(x, y, z, size, turn, roll, color="#fdf8ea"):
    """Paper plane on a thread."""
    nose, left, right, low, il, ir = (0, -0.5, 0), (-0.34, 0.4, 0.06), (0.34, 0.4, 0.06), (0, 0.4, -0.13), (-0.035, 0.4, 0.05), (0.035, 0.4, 0.05)
    tube([(x, y, z), (x, y, 2.5)], 0.0025, ink(), False)
    with at(x, y, z, turn=turn, roll=roll, size=size):
        bm = bmesh.new()
        for f in ((nose, left, il), (nose, il, low), (nose, low, ir), (nose, ir, right)):
            bm.faces.new([bm.verts.new(p) for p in f])
        mesh(bm, paint(color, 0.8))


def crocnotes(w):
    oak, paper = wood(*OAK), paint("#fbf6e9", 0.85)
    with at(-0.42, 1.08, turn=-5):  # the rug is a page, the pencil has just been put down
        box(2.5, 1.3, 0.012, paper, z=0.03, r=0.004)
        with merged(paint("#8fb0c4", 0.9)):
            for i in range(7):
                box(2.5, 0.013, 0.004, None, 0, -0.5 + 0.165 * i, 0.041, r=0, seg=1)
        box(0.016, 1.3, 0.004, paint("#c9402a", 0.9), -0.95, 0, 0.0415, r=0)
        for k, n in ((0, 62), (1, 78), (2, 40)):
            tube([(-0.82 + 0.021 * i, 0.36 - 0.33 * k + 0.055 * math.sin(i * 0.95) * (0.6 + 0.4 * math.sin(i * 0.37 + k)), 0.049) for i in range(n)], 0.0085, paint("#23395b", 0.5), True)
        with at(0.42, -0.42, 0.095, turn=16, roll=90):
            lathe([(0, 0), (0.045, 0), (0.045, 0.1)], paint("#d9776a", 0.6), seg=6, sharp=20), lathe([(0.047, 0.1), (0.047, 0.16)], steel(), seg=20)
            lathe([(0.045, 0.16), (0.045, 0.78)], paint("#e0a72e", 0.35, coat=0.5), seg=6, sharp=20), lathe([(0.045, 0.78), (0.014, 0.92)], wood("#d8b07a", "#ecd2a4"), seg=6, sharp=20), lathe([(0.014, 0.92), (0, 0.96)], ink(), seg=12)
    table(2.0, 0.72, 0.76, oak, -0.82, 2.34)
    monitor(shot("home-crocnotes"), 0.86, -0.72, 2.48, 0.76, 1.2, 0.09)
    with at(-1.48, 2.2, 0.79, lean=-52):  # open notebook
        for s in (-1, 1):
            sheet(0.27, 0.4, s * 0.14, 0, 0, lines=9)
        box(0.6, 0.02, 0.44, paint("#2f5d50", 0.6), y=0.016, z=-0.02, r=0.008)
    cup_of_pens(-0.12, 2.2, 0.76, 7, 1.2, "#a4432f")
    desk_lamp(0.06, 2.42, 0.76, "#dca03a", -1)
    framed(0.66, 0.836, -1.46, 2.93, 1.28, label("letters"), mat=0, emit=0.12)
    for i, (x, z, c) in enumerate(((-0.9, 1.55, "#f2cf7a"), (-0.72, 1.68, "#e9a08b"), (-0.55, 1.53, "#b9d0b0"), (-0.36, 1.66, "#f2cf7a"), (-0.18, 1.52, "#a9c6d4"), (0.02, 1.64, "#e9a08b"))):
        pin(0.15, 0.15, x, 2.93, z, c, rnd.uniform(-9, 9), 3)
    for i, z in enumerate(shelf(1.24, 1.98, 0.32, 5, oak, 1.28, 2.8)):
        if i == 4:
            break
        if i == 2:
            books(0.62, 0.72, 2.78, z, 0.27), plant(1.62, 2.76, z, 0.3, "#ece6d8", 8)
        elif i == 0:
            parcel(0.44, 0.24, 0.24, 0.98, 2.78, z), books(0.56, 1.28, 2.78, z, 0.28)
        else:
            books(1.1, 0.72, 2.78, z, 0.27)
    seat(0.86, 1.35, "#a4432f", 20)
    fold(-0.2, 1.5, 1.98, 0.42, 62, 16), fold(0.55, 1.9, 1.72, 0.34, -48, -14, "#f2cf7a"), fold(0.98, 1.0, 2.08, 0.3, 40, 12, "#a9c6d4")
    pendant(-0.95, 1.3, 2.5, 0.52, "#2f5d50", 0.24, 24)


def laptop(x, y, z, w, file, turn=0):
    with at(x, y, z, turn=turn):
        box(w, w * 0.68, 0.018, steel(), r=0.008)
        with merged(ink(0.6)):
            for i in range(13):
                for j in range(5):
                    box(w * 0.06, w * 0.06, 0.004, None, w * (-0.42 + 0.07 * i), w * (0.24 - 0.075 * j), 0.018, r=0.001, seg=1)
        box(w * 0.3, w * 0.17, 0.002, paint("#7d8a8f", 0.3, 0.6), 0, -w * 0.22, 0.018, r=0)
        with at(0, w * 0.34, 0.016, lean=-13):
            box(w, 0.012, w * 0.655, ink(0.3), r=0.01), picture(file, w * 0.95, w * 0.594, 0, -0.0075, w * 0.03, emit=1.5 if ON[0] else 0)


def chair(x, y, turn, color):
    with at(x, y, turn=turn):
        for i in range(5):
            g = math.tau * i / 5
            tube([(0, 0, 0.12), (0.3 * math.cos(g), 0.3 * math.sin(g), 0.07)], 0.02, ink(), False), ball(0.035, ink(), 0.3 * math.cos(g), 0.3 * math.sin(g), 0.035, seg=14)
        cyl(0.028, 0.28, steel(), z=0.1), box(0.54, 0.52, 0.1, CLOTH(color), z=0.37, r=0.045, seg=4)
        tube([(0, 0.2, 0.38), (0, 0.32, 0.48), (0, 0.31, 0.7)], 0.02, ink()), box(0.5, 0.09, 0.62, CLOTH(color), y=0.27, z=0.56, r=0.045, seg=4, lean=-6)


def little_house(x, y, z, size=1.0):
    """He keeps the model of the house he lives in."""
    cream, green = paint("#f1e8d4", 0.5), paint("#1f5a45", 0.4, coat=0.5)
    with at(x, y, z, size=size):
        box(0.7, 0.34, 0.03, wood(*WALNUT)), box(0.5, 0.2, 0.3, cream, z=0.03, r=0.004), box(0.6, 0.27, 0.03, green, z=0.03, r=0.01)
        for i in range(4):
            for j in range(3):
                box(0.095, 0.01, 0.07, lit("#ffc27d", 4), -0.18 + 0.12 * i, -0.101, 0.07 + 0.088 * j, r=0.002, seg=1)
        ball(0.3, green, z=0.33, sy=0.6, sz=0.52)
        for s in (-1, 1):
            ball(0.062, green, s * 0.13, -0.07, 0.47), ball(0.046, lit("#ffb45e", 5), s * 0.13, -0.094, 0.472), box(0.012, 0.01, 0.06, ink(), s * 0.13, -0.138, 0.442, r=0.004)
        with merged(paint("#f4ecd9", 0.3)):
            for i in range(9):
                lathe([(0, -0.045), (0.016, 0), (0, 0.004)], None, -0.24 + 0.06 * i, -0.15, 0.33, seg=10)
        tube([(0.24, 0.05, 0.06), (0.38, 0.03, 0.1), (0.4, 0, 0.26), (0.34, 0, 0.36), (0.42, 0, 0.42)], 0.04, green, ends=(1.2, 1.1, 0.8, 0.5, 0.2))


def crocbyte(w):
    walnut, dark, oak = wood(*WALNUT), ink(0.35), wood(*OAK)
    # the desk where the whole house is made
    with at(-0.38, 2.1):
        box(2.7, 0.86, 0.07, walnut, z=0.72, r=0.02)
        for s in (-1, 1):
            tube([(s * 1.24, -0.32, 0), (s * 1.16, -0.32, 0.72)], 0.028, dark, False), tube([(s * 1.24, 0.32, 0), (s * 1.16, 0.32, 0.72)], 0.028, dark, False)
        box(0.5, 0.66, 0.56, paint("#1f4a3c", 0.4, coat=0.3), 0.8, 0.03, 0.14, r=0.015)
        for i in range(3):
            box(0.44, 0.02, 0.16, paint("#2a6350", 0.4, coat=0.3), 0.8, -0.305, 0.165 + 0.175 * i, r=0.008), box(0.14, 0.016, 0.014, GOLD(), 0.8, -0.322, 0.28 + 0.175 * i, r=0.004)
        monitor(label("home"), 1.16, 0.12, 0.2, 0.79, 1.4, 0.13)
        with at(-0.78, 0.18, 0.79, turn=10):  # code
            box(0.26, 0.2, 0.014, dark), box(0.05, 0.04, 0.2, dark, y=0.04), box(0.5, 0.035, 0.84, dark, z=0.09, r=0.012), box(0.455, 0.004, 0.795, paint("#10171a", 0.3), y=-0.0185, z=0.112, r=0)
            for k, c in enumerate(("#ffb45e", "#dfe8e4", "#8fc7a8", "#8fb0c4")):
                with merged(lit(c, 2.4)):
                    for i in range(24):
                        if (i * 7 + 3) % 4 == k:
                            a, b = 0.03 * ((i * 5) % 4), rnd.uniform(0.08, 0.26)
                            box(b, 0.002, 0.011, None, -0.2 + a + b / 2, -0.0215, 0.86 - 0.0305 * i, r=0, seg=1)
        laptop(0.98, -0.12, 0.79, 0.56, shot("home-canva"), -14)
        keyboard(0.08, -0.2, 0.79, 0.46, color="#f1e8d4"), box(0.07, 0.11, 0.03, paint("#f1e8d4", 0.3, coat=0.5), 0.42, -0.2, 0.79, r=0.014, seg=3)
        mug(-0.36, -0.24, 0.79, "#a4432f", 40, 1.15), cup_of_pens(-1.18, 0.02, 0.79)
    for i in range(4):  # certificates
        framed(0.36, 0.27, -1.18 + 0.44 * i, 2.93, 1.7 + 0.03 * (i % 2), label("cert"), mat=0.02, emit=0.1)
    # everything he has read
    for i, z in enumerate(shelf(0.78, 2.1, 0.32, 6, walnut, -1.96, 2.8)[:5]):
        (books(0.66, -2.3, 2.78, z, 0.25) if i != 2 else plant(-1.96, 2.74, z, 0.3, "#ece6d8", 8))
    # plan of the systems, all on one account
    framed(1.24, 0.8, 1.62, 2.93, 1.04, label("plan"), rim=paint("#f1e8d4", 0.4), mat=0, emit=0.5 if ON[0] else 0.0)
    with at(1.62, 2.62):
        box(1.36, 0.46, 0.62, walnut, z=0.12, r=0.015)
        for s in (-1, 1):
            box(0.62, 0.016, 0.5, wood("#5b3a22", "#8a5a34"), s * 0.33, -0.235, 0.18, r=0.006), ball(0.018, GOLD(), s * 0.06, -0.25, 0.43, seg=14)
            for b in (-1, 1):
                cyl(0.022, 0.12, dark, s * 0.6, b * 0.17)
        little_house(-0.24, -0.02, 0.74, 0.86)
        with at(0.42, 0, 0.74):  # small server
            box(0.34, 0.3, 0.3, dark, r=0.012)
            for i in range(3):
                box(0.29, 0.01, 0.07, paint("#3a4448", 0.4, 0.3), 0, -0.152, 0.03 + 0.09 * i, r=0.004)
                for k in range(3):
                    ball(0.008, lit(("#8df0b0", "#ffb45e", "#8df0b0")[(i + k) % 3], 12), 0.06 + 0.03 * k, -0.158, 0.065 + 0.09 * i, seg=10)
    rug(2.7, 1.3, -0.2, 1.0, "#a4432f", "#efe3c8", "#23395b")
    chair(0.98, 1.05, -38, "#dca03a")
    plant(2.05, 1.5, 0, 1.0, "#c9704a")
    pendant(-0.9, 1.4, 2.5, 0.42, "#dca03a", 0.22, 22)
    pendant(0.35, 1.4, 2.5, 0.42, "#dca03a", 0.22, 22)


def splat(x, y, r, color, z=0.032):
    n, g0 = 40, rnd.uniform(0, 6)
    pts = [(r * (1 + 0.22 * math.sin(5 * a + g0) + 0.14 * math.sin(9 * a - g0)) * math.cos(a), r * 0.8 * (1 + 0.22 * math.sin(5 * a + g0) + 0.14 * math.sin(9 * a - g0)) * math.sin(a)) for a in (math.tau * i / n for i in range(n))]
    with at(x, y, z):
        poly(pts, 0.005, paint(color, 0.2, coat=0.8), lean=-90)
        for i in range(3):
            cyl(r * rnd.uniform(0.07, 0.16), 0.005, paint(color, 0.2, coat=0.8), r * 1.5 * math.cos(g0 + 2 * i), r * 1.3 * math.sin(g0 + 2 * i), b=0.001, seg=20)


def canva(w):
    oak, white = wood(*PINE), paint("#fbf6e9", 0.8)
    box(2.5, 1.35, 0.008, cloth("#efe6d2"), -0.35, 1.15, 0.03, r=0.003, turn=3)
    for a in ((-1.2, 0.8, 0.17, "#c3301f"), (-0.55, 0.72, 0.12, "#23395b"), (0.25, 0.75, 0.15, "#dca03a"), (0.55, 1.3, 0.1, "#2f7d5c"), (-1.35, 1.35, 0.1, "#dca03a"), (-0.1, 1.05, 0.08, "#c3301f")):
        splat(*a, 0.04)
    with at(-0.72, 1.75, turn=7):  # easel
        for s in (-1, 1):
            tube([(s * 0.62, -0.06, 0), (s * 0.13, 0.12, 1.94)], 0.03, oak, False)
        tube([(0, 0.8, 0), (0, 0.13, 1.8)], 0.028, oak, False), box(1.3, 0.09, 0.05, oak, 0, -0.06, 0.62, r=0.01), box(0.7, 0.05, 0.05, oak, 0, 0.09, 1.52, r=0.01)
        with at(0, -0.04, 0.67, lean=-5):
            box(1.5, 0.035, 1.0, white, r=0.006), picture(label("painting"), 1.5, 1.0, y=-0.02, emit=0.08)
        for i, c in enumerate(("#c3301f", "#dca03a", "#2f7d5c", "#23395b")):
            with at(-0.42 + 0.17 * i, -0.09, 0.67, roll=88, turn=6 * i):
                lathe([(0, 0), (0.012, 0), (0.012, 0.02), (0.026, 0.03), (0.026, 0.12), (0.002, 0.15)], paint(c, 0.35, 0.2, coat=0.4), seg=20)
    # colour wheel
    with at(-1.42, 2.9, 1.78):
        for i, c in enumerate(("#c3301f", "#d9652b", "#e08a2e", "#dca03a", "#c9c04a", "#7b9f4a", "#2f7d5c", "#2f7f86", "#2f5f8f", "#23395b", "#5b2c58", "#96304a")):
            a, b = math.radians(30 * i + 1.5), math.radians(30 * i + 28.5)
            arc = [a + (b - a) * k / 5 for k in range(6)]
            poly([(0.34 * math.cos(g), 0.34 * math.sin(g)) for g in arc] + [(0.15 * math.cos(g), 0.15 * math.sin(g)) for g in reversed(arc)], 0.03, paint(c, 0.4, coat=0.4))
    # the same picture on the screen
    table(1.5, 0.66, 0.76, oak, 1.08, 2.4)
    monitor(shot("home-canva"), 0.98, 1.02, 2.5, 0.76, 1.3, 0.12)
    keyboard(0.96, 2.18, 0.76, 0.4, color="#fbf6e9")
    cup_of_pens(1.66, 2.25, 0.76, 8, 1.35, "#23395b"), cup_of_pens(0.46, 2.3, 0.76, 6, 1.1, "#c3301f")
    row = curve([(0.2, 2.9, 1.98), (1.05, 2.9, 1.86), (1.9, 2.9, 1.98)], 8)
    tube(row, 0.004, ink())
    for i, c in enumerate(("#c3301f", "#f2cf7a", "#2f7d5c", "#a9c6d4", "#d9652b")):
        p = row[2 + 3 * i]
        sheet(0.24, 0.3, p.x, p.y - 0.01, p.z - 0.31, "#fbf6e9", roll=rnd.uniform(-4, 4)), cyl(0.07, 0.003, paint(c, 0.6), p.x, p.y - 0.018, p.z - 0.16, lean=90, b=0), box(0.18, 0.003, 0.04, paint(c, 0.6), p.x, p.y - 0.018, p.z - 0.28, r=0)
    with at(1.42, 1.3, turn=-12):  # paint cart
        red = paint("#c3301f", 0.35, coat=0.6)
        for z in (0.16, 0.44, 0.72):
            box(0.62, 0.42, 0.03, red, z=z, r=0.012)
            for a, b, c, d in ((0, -0.2, 0.62, 0.02), (0, 0.2, 0.62, 0.02), (-0.3, 0, 0.02, 0.42), (0.3, 0, 0.02, 0.42)):
                box(c, d, 0.08, red, a, b, z, r=0.006)
        for a in (-1, 1):
            for b in (-1, 1):
                tube([(a * 0.29, b * 0.19, 0.06), (a * 0.29, b * 0.19, 0.82)], 0.012, steel(), False), cyl(0.045, 0.03, ink(), a * 0.29 - 0.015, b * 0.19, 0.045, roll=90, seg=20)
        for i, c in enumerate(("#dca03a", "#2f7d5c", "#23395b", "#fbf6e9", "#96304a")):
            lathe([(0, 0), (0.05, 0), (0.05, 0.13), (0.042, 0.135), (0, 0.125)], steel(), -0.22 + 0.11 * i, -0.06, 0.75, seg=24), cyl(0.043, 0.006, paint(c, 0.15, coat=1), -0.22 + 0.11 * i, -0.06, 0.875, b=0.001, seg=24)
            lathe([(0, 0), (0.055, 0), (0.055, 0.17), (0.035, 0.2), (0.035, 0.22), (0, 0.22)], paint(c, 0.35, coat=0.5), -0.22 + 0.11 * i, 0, 0.47, seg=24)
        cup_of_pens(0.16, 0.1, 0.75, 9, 1.4, "#fbf6e9")
    for i, c in enumerate(("#fbf6e9", "#a9c6d4", "#f2cf7a")):
        cyl(0.05, 1.0 - 0.12 * i, paint(c, 0.8), -1.74 + 0.1 * i, 2.75, 0, lean=-4, roll=3 * i, b=0.004)
    stool(0.42, 1.5, 0.56, 0.18, CLOTH("#23395b"), oak)
    pendant(-0.55, 1.1, 2.5, 0.4, "#c3301f", 0.24, 26)
    shine("AREA", 14, "#ffe3bd", 1.0, 0.8, 2.2, (1.0, 2.6, 1.0), size=0.8)


def flame(x, y, z, h=0.2, r=0.035, power=3):
    lathe([(0, 0), (r, 0), (r, h), (r * 0.8, h + 0.006), (0, h - 0.01)], paint("#f7ecd2", 0.5, coat=0.3), x, y, z, seg=20)
    lathe([(0, 0), (0.014, 0.02), (0.017, 0.04), (0.008, 0.075), (0, 0.1)], lit("#ffbf66", 26), x, y, z + h + 0.012, seg=14, sharp=80)
    shine("POINT", power, "#ffae55", x, y - 0.02, z + h + 0.09, shadow_soft_size=0.03)


def stars(r, k=0.42, n=5):
    return [((r if i % 2 == 0 else r * k) * math.sin(math.pi * i / n), (r if i % 2 == 0 else r * k) * math.cos(math.pi * i / n)) for i in range(2 * n)]


def tarot(w):
    """Under the forehead, between the eyes: deeper than the others and seen a little from below."""
    velvet, gold = "#8a2a48", GOLD()
    for s in (-1, 1):
        curtain(0.6, 1.85, s * (w / 2 - 0.2), 0.42, 0.05, velvet, 5, 0.07, 0.35)
        curtain(0.5, 2.0, s * (w / 2 - 0.12), 2.9, 0.05, "#5f1c38", 5, 0.06, 0.2)
    # the night at the end of the room
    box(w, 0.05, 2.2, lit("#33306e", 0.75), y=4.6, z=0.1, r=0)
    with at(0.02, 4.5, 1.5):
        poly([(0.42 * math.cos(g), 0.42 * math.sin(g)) for g in (math.radians(60 + 10 * i) for i in range(25))] + [(0.17 + 0.33 * math.cos(g), 0.06 + 0.33 * math.sin(g)) for g in (math.radians(292 - 9.3 * i) for i in range(25))], 0.04, lit("#ffe2a6", 6))
    for _ in range(26):
        x, z = rnd.uniform(-1.3, 1.3), rnd.uniform(0.75, 2.0)
        if math.hypot(x, z - 1.5) > 0.5:
            poly(stars(rnd.uniform(0.02, 0.05)), 0.01, lit("#fff0cf", 9), x, 4.5, z)
    with at(0, 1.35):
        lathe([(0, 0.74), (0.72, 0.74), (0.76, 0.7), (0.79, 0.35), (0.86, 0.03)], CLOTH("#3b2a6b"), seg=64, sharp=80), ring(0.77, 0.014, gold, z=0.7, lean=90)
        lathe([(0, 0.745), (0.52, 0.745), (0.52, 0.752), (0, 0.752)], CLOTH("#c99a3a"), seg=64)
        # crystal ball
        lathe([(0, 0.75), (0.15, 0.75), (0.16, 0.78), (0.09, 0.82), (0.12, 0.87), (0, 0.86)], gold, 0, 0.1), ball(0.2, glass(0.05), 0, 0.1, 1.03, seg=48), ball(0.12, lit("#b9a4ff", 5), 0, 0.1, 1.03)
        shine("POINT", 16, "#a78bff", 0, -0.35, 1.15, shadow_soft_size=0.12)
        # three cards for the visitor
        for x, name, g in ((-0.42, "sun", -9), (0.42, "moon", 9)):
            with at(x, -0.32, 0.75, turn=-g * 1.4, lean=-9, roll=g * 0.6):
                box(0.312, 0.01, 0.498, gold, r=0.012), picture(label(name), 0.3, 0.48, y=-0.006, z=0.009, emit=0.25 if ON[0] else 0)
        with at(0, -0.52, 0.754, lean=-62):
            box(0.262, 0.01, 0.418, gold, r=0.012), picture(label("star"), 0.25, 0.4, y=-0.006, z=0.009, emit=0.25 if ON[0] else 0)
    for x, y, z, h in ((-0.66, 1.2, 0.75, 0.2), (0.66, 1.2, 0.75, 0.26), (-0.95, 2.0, 0.62, 0.3), (0.98, 2.0, 0.62, 0.22)):
        flame(x, y, z, h, 0.04, 6)
    for s in (-1, 1):
        lathe([(0, 0), (0.15, 0), (0.03, 0.06), (0.025, 0.55), (0.12, 0.6), (0, 0.62)], gold, s * 0.965, 2.0)
    # his mirror shows today's reading
    with at(-0.62, 3.2, 0.42, turn=9):
        box(0.56, 0.05, 1.12, gold, r=0.05, seg=4), picture(shot("m-tarot"), 0.47, 1.017, y=-0.03, z=0.05, emit=1.0 if ON[0] else 0)
    for x, y, z, r in ((-0.55, 0.9, 1.62, 0.07), (-0.2, 1.2, 1.78, 0.05), (0.22, 0.95, 1.7, 0.075), (0.6, 1.1, 1.58, 0.055)):
        tube([(x, y, z), (x, y, 2.3)], 0.003, gold, False), poly(stars(r), 0.015, gold, x, y, z - r, 0.003)
    shine("AREA", 46, "#8f6bff", 0, 3.6, 1.9, (0, 0.6, 0.8), size=1.4)
    shine("AREA", 40, "#ffb070", 0, 0.25, 1.5, (0, 2.0, 0.9), size=0.8)


def furnish(name, w, lamps):
    ON[0] = lamps
    rnd.seed(name)
    globals()[name](w)


# What he holds or wears, drawn in his own space.
def key():
    with at(-0.62, -0.3, 1.52, roll=-24):
        ring(0.085, 0.02, brass(), 0, 0, 0.13), cyl(0.017, 0.3, brass(), z=-0.24)
        for z in (-0.23, -0.16):
            box(0.09, 0.022, 0.035, brass(), 0.05, 0, z, r=0.004)


def spanner():
    with at(-0.56, -0.32, 1.2, roll=-20):
        wrench(0, 0, 0.5, 0)


def card():
    with at(-0.5, -0.42, 0.98, roll=6):
        box(0.46, 0.05, 0.2, paint("#23282b", 0.4), z=-0.1, r=0.014)
        for k in (-1, 1):
            fan(k * 0.11, -0.03, 0, 0.082)


def phone():
    with at(0.34, -0.5, 0.72, roll=8, lean=8):
        box(0.13, 0.016, 0.26, paint("#111416", 0.25, coat=0.6), z=-0.06, r=0.02)
        for z in (0.13, 0.165):
            cyl(0.013, 0.008, steel(), -0.036, -0.01, z, lean=90)


def trophy():
    with at(0, -0.52, 0.62):
        box(0.2, 0.2, 0.07, wood(*WALNUT))
        lathe([(0, 0.07), (0.08, 0.07), (0.03, 0.12), (0.025, 0.2), (0.06, 0.24), (0.14, 0.32), (0.165, 0.46), (0.15, 0.46), (0.12, 0.34), (0, 0.27)], GOLD(), sharp=60)
        for s in (-1, 1):
            ring(0.07, 0.013, GOLD(), s * 0.18, 0, 0.38)


def headphones():
    dark = paint("#16191b", 0.45)
    tube([(0.285 * math.cos(math.radians(g)), 0.05, 0.03 + 0.33 * math.sin(math.radians(g))) for g in range(0, 181, 15)], 0.024, dark)
    for s in (-1, 1):
        cyl(0.1, 0.07, dark, s * 0.255, 0.05, 0.02, roll=s * 90, b=0.02), cyl(0.06, 0.02, lit("#ff5a4d", 3), s * 0.325, 0.05, 0.02, roll=s * 90)


def mic():
    with at(0.33, -0.62, 0.98, roll=-14, lean=20):
        cyl(0.026, 0.2, paint("#16191b", 0.4), z=-0.2, r2=0.034), ball(0.058, steel(), z=0.03), ring(0.05, 0.01, paint("#c8442c", 0.4), 0, 0, 0)


def pencil_and_square():
    with at(0.7, -0.24, 1.08, roll=62):
        cyl(0.03, 0.36, paint("#d8a23c", 0.4), z=-0.18, seg=6), cyl(0.03, 0.08, paint("#efd9b4", 0.6), z=0.18, r2=0.004, seg=6), cyl(0.031, 0.05, paint("#d9756b", 0.6), z=-0.23)
    with at(-0.56, -0.4, 0.66):
        poly([(-0.24, 0), (0.2, 0), (0.2, 0.44)], 0.014, paint("#7fc9a4", 0.2, coat=0.8)), poly([(0.0, 0.06), (0.14, 0.06), (0.14, 0.2)], 0.016, paint("#f4ecd9", 0.5), y=-0.002)


def notebook():
    with at(0.0, -0.55, 0.44, lean=-28):
        for s in (-1, 1):
            box(0.25, 0.022, 0.32, paint("#1f5a45", 0.5), s * 0.125, 0, turn=s * 9, r=0.01), box(0.235, 0.03, 0.3, paint("#fdf8ea", 0.8), s * 0.12, 0.024, 0.01, turn=s * 9, r=0.008)
    with at(0.27, -0.5, 0.72, roll=28, lean=-20):
        cyl(0.012, 0.22, paint("#16191b", 0.35), z=-0.08)


def lap_laptop():
    laptop(0, -0.5, 0.3, 0.46, shot("home-crocbyte"), 180)


def brush_and_palette():
    with at(-0.62, -0.2, 1.2, roll=-52):
        cyl(0.013, 0.34, wood(*OAK), z=-0.14, r2=0.018), cyl(0.02, 0.05, steel(), z=0.2), ball(0.026, paint("#e2583a", 0.35), z=0.28, sz=1.8)
    with at(0.44, -0.5, 0.84, lean=48, roll=-8):
        cyl(0.21, 0.018, wood(*PINE), b=0.006)
        for i, c in enumerate(("#e2583a", "#e9b44c", "#2f7d5c", "#2f5f9e", "#fdf8ea")):
            ball(0.036, paint(c, 0.25, coat=0.6), 0.14 * math.cos(0.7 * i + 0.3), 0.14 * math.sin(0.7 * i + 0.3), 0.022, sz=0.45)


def beret():
    with at(-0.03, 0.09, 0.3, roll=-9, lean=-8):
        ball(0.2, cloth("#b7331f"), sz=0.36), cyl(0.012, 0.05, cloth("#b7331f"), z=0.06)


def star_hat():
    with at(0, 0.08, 0.26, lean=-8):
        lathe([(0.3, 0.0), (0.3, 0.02), (0.185, 0.04), (0.13, 0.24), (0.06, 0.46), (0.0, 0.56), (0, 0.0)], cloth("#2b2a63"), sharp=60), ring(0.182, 0.014, brass(), 0, 0, 0.05, lean=90)
        for x, z, r in ((-0.07, 0.15, 0.04), (0.055, 0.25, 0.032), (-0.015, 0.36, 0.024)):
            poly(stars(r), 0.01, lit("#ffd487", 2.2), x, -0.17 + z * 0.29, z)


# Where he works in each room: x, y, z, turn, his pose, what he holds; "house" = the pier in front of the door.
WORK = {
    "house": (0, 0, 0, 0, dict(left=(-0.62, -0.25, 1.5), right=(0.42, -0.32, 0.6), tilt=-4, nod=4), None),
    "commerce": (0.76, 0.52, 0.03, -4, dict(left=(-0.25, -0.44, 1.02), right=(0.25, -0.44, 1.02), tilt=3), lambda: parcel(0.4, 0.28, 0.26, 0, -0.5, 0.9)),
    "hall": (-0.3, 0.8, 0.03, 6, dict(left=(-0.56, -0.26, 1.34), right=(0.44, -0.24, 0.62), tilt=-3, look=-4), key),
    "toolboxes": (0.42, 1.1, 0.03, -4, dict(left=(-0.52, -0.28, 1.2), right=(0.46, -0.16, 0.66), tilt=-4), spanner),
    "hardware": (0.62, 1.1, 0.03, -6, dict(left=(-0.42, -0.34, 0.98), right=(0.42, -0.3, 0.7), look=-10), card),
    "community": (-0.55, 2.0, 0.44, 0, dict(sit=True, left=(-0.6, -0.2, 1.05), right=(0.3, -0.44, 0.7), tilt=5), phone),
    "versus": (0, 1.2, 0.03, 0, dict(left=(-0.24, -0.42, 0.86), right=(0.24, -0.42, 0.86), tilt=-3), trophy),
    "stream": (-0.36, 1.15, 0.03, 8, dict(left=(-0.6, -0.2, 1.3), right=(0.3, -0.5, 0.92), tilt=-5, wear=headphones), mic),
    "design": (-0.36, 1.1, 0.03, 4, dict(left=(-0.48, -0.32, 0.78), right=(0.56, -0.2, 1.06), look=8), pencil_and_square),
    "crocnotes": (0.83, 1.2, 0.44, 10, dict(sit=True, left=(-0.22, -0.46, 0.54), right=(0.25, -0.46, 0.6), nod=8), notebook),
    "crocbyte": (0.98, 1.0, 0.42, -12, dict(sit=True, left=(-0.18, -0.46, 0.4), right=(0.18, -0.46, 0.4), nod=5, swing=-1), lap_laptop),
    "canva": (0.24, 1.1, 0.03, 8, dict(left=(-0.54, -0.18, 1.14), right=(0.4, -0.4, 0.82), look=-8, wear=beret), brush_and_palette),
    "tarot": (0, 2.15, 0.03, 0, dict(left=(-0.42, -0.4, 1.12), right=(0.42, -0.4, 1.12), wear=star_hat), None),
    # one day in the crocbyte room (--room crocbyte --act plan): coffee, handing over, answering
    "plan": (-1.3, 0.95, 0.03, 10, dict(left=(-0.42, -0.3, 0.7), right=(0.3, -0.46, 1.0), look=6, nod=2), lambda: mug(0.3, -0.54, 0.92, "#a4432f", -60, 1.9)),
    "deliver": (1.5, 0.7, 0.03, -8, dict(left=(-0.29, -0.5, 0.82), right=(0.29, -0.5, 0.82), tilt=3, swing=-1), lambda: parcel(0.48, 0.32, 0.3, 0, -0.58, 0.68)),
    "answer": (-1.32, 0.7, 0.03, 8, dict(left=(-0.62, -0.25, 1.46), right=(0.3, -0.44, 0.7), tilt=-4, nod=3), phone),
}


def work(name):
    x, y, z, turn, pose, things = WORK[name]
    with at(x, y, z, turn=turn):
        croc(**pose)
        if things:
            things()
