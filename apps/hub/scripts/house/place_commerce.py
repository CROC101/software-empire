"""Commerce: the floating market. Every boat sells one craft and is the door to its category."""
from shore import *


def development():
    monitor(shot("home-toolboxes"), 0.82, -0.12, 0.12, 0, 1.6, 0.1)
    keyboard(-0.1, -0.2, 0, 0.9)
    books(0.3, 0.62, 0.02, 0)


def design():
    framed(0.6, 0.72, -0.4, 0.14, 0.02, fill="#f4ecd9", lean=-6)
    for r, c, x, z in ((0.13, "#b4472f", -0.5, 0.5), (0.1, "#2f5d50", -0.3, 0.42), (0.08, "#d8a23c", -0.42, 0.24)):
        cyl(r, 0.012, paint(c, 0.6), x, 0.075, z, lean=90, seg=40)
    cup_of_pens(0.24, -0.02, 0, 7, 2.3)
    for i, c in enumerate(("#b4472f", "#d8a23c", "#2f5d50", "#33424a")):  # a fan of colour cards
        box(0.16, 0.012, 0.42, paint(c, 0.5), 0.66 + 0.02 * i, -0.1 - 0.014 * i, 0, roll=-24 + 15 * i)


def writing():
    tube([(-0.95, -0.1, 0.98), (0, -0.1, 0.9), (0.95, -0.1, 0.98)], 0.006, paint("#d9cdb4", 0.8))
    for i, x in enumerate((-0.62, -0.12, 0.38)):
        sheet(0.36, 0.48, x, -0.11, 0.42 - 0.02 * (i == 1), lines=7, roll=(-3, 2, 4)[i])
    books(0.44, -0.5, 0.05, 0), books(0.3, 0.1, 0.05, 0)
    lathe([(0, 0), (0.11, 0), (0.12, 0.03), (0.12, 0.13), (0.05, 0.18), (0.05, 0.23), (0, 0.23)], paint("#1c2c48", 0.12, coat=1.0), 0.6, -0.12, 0)


def marketing():
    red, cream = paint("#b4472f", 0.35, coat=0.6), paint("#f4ecd9", 0.4, coat=0.4)
    cyl(0.05, 0.42, brass(), -0.1, 0.05, 0), cyl(0.2, 0.04, brass(), -0.1, 0.05, 0)
    with at(-0.1, 0.05, 0.5, turn=-34), at(lean=80, size=1.15):
        lathe([(0.05, -0.36), (0.09, -0.34), (0.1, -0.1), (0.14, 0.12), (0.13, 0.12)], cream)
        lathe([(0.12, 0.08), (0.2, 0.3), (0.34, 0.46), (0.37, 0.48), (0.35, 0.47), (0.18, 0.28), (0, 0.1)], red)
    for i in range(3):
        sheet(0.3, 0.4, 0.52 + 0.05 * i, 0.12 - 0.05 * i, 0.0, ("#d8a23c", "#f4ecd9", "#e6b8a0")[i], lines=4, roll=-8 + 8 * i)


def video():
    dark, metal = paint(INK, 0.4, coat=0.3), steel("#b9bec4")
    tripod(-0.1, 0.05, 0.42)
    with at(-0.1, 0.05, 0.42, turn=22):
        box(0.5, 0.24, 0.3, dark, r=0.03)
        for x, r in ((-0.15, 0.19), (0.17, 0.16)):
            cyl(r, 0.07, metal, x, 0.035, 0.3 + r, lean=90), cyl(r * 0.3, 0.08, dark, x, 0.04, 0.3 + r, lean=90)
        cyl(0.09, 0.26, metal, 0.06, -0.12, 0.15, r2=0.12, lean=90), cyl(0.085, 0.02, glass(), 0.06, -0.375, 0.15, lean=90)
    box(0.42, 0.04, 0.3, paint("#f4ecd9", 0.5), 0.6, -0.08, 0, lean=-12), box(0.42, 0.05, 0.07, dark, 0.6, -0.02, 0.31, lean=-12, roll=-9)


def ai():
    m = brass()
    lathe([(0, 0), (0.2, 0), (0.18, 0.05), (0.05, 0.1), (0.035, 0.24), (0, 0.24)], m, -0.05)
    with at(-0.05, 0, 0.6):
        ball(0.12, glow("#ffca7a", 6 if LAMPS_ON else 1.2))
        for r, l, t in ((0.36, 90, 0), (0.33, 62, 40), (0.3, 24, -30), (0.38, 0, 0)):
            ring(r, 0.012, m, lean=l, turn=t)
    for i in range(5):
        box(0.34, 0.2, 0.012, paint("#efe0bd", 0.7), 0.62, -0.02, 0.013 * i, turn=rnd.uniform(-9, 9))


def commerce():
    """Floating market: the crocodile weighs what was made before it is handed over."""
    deck, x0, y0 = 0.5, 4.35, 1.6
    oak = wood("#5d3b24", "#a2703f", "x")
    with part("landing"):
        with merged(oak):  # planks
            for i in range(27):
                box(7.4 + rnd.uniform(-0.12, 0.12), 0.2, 0.06, None, x0 + 0.5 + rnd.uniform(-0.05, 0.05), -0.55 + 0.215 * i, deck - 0.06, r=0.008, seg=1)
            for k in range(4):  # steps down to the water
                box(1.5, 0.3, 0.05, None, x0 - 2.1, -0.85 - 0.3 * k, deck - 0.16 - 0.16 * k, r=0.008, seg=1)
        for x in (0.75, 2.6, 4.5, 6.4, 8.35):
            for y in (-0.45, 2.2, 4.9):
                cyl(0.09, 1.6, wood(*WALNUT), x, y, deck - 1.6)
        for x, y, h in ((0.85, -0.4, 2.7), (8.3, -0.4, 2.2)):  # posts for the strings of lamps
            cyl(0.05, h, wood(*WALNUT), x, y, deck), ball(0.08, paint("#c9973f", 0.3, 1.0), x, y, deck + h + 0.04)
    with part("stall"), at(x0, y0, deck):
        w = 3.9
        for x in (-w / 2 - 0.12, w / 2 + 0.12):
            for y in (0.02, 3.05):
                cyl(0.075, 2.9, paint("#8f2f22", 0.35, coat=0.5), x, y), cyl(0.12, 0.12, paint("#c9973f", 0.3, 1.0), x, y)
        with merged(wood("#6b4a30", "#b5834f", "z")):
            for i in range(19):
                box(w / 19 - 0.008, 0.04, 2.8, None, -w / 2 + w * (i + 0.5) / 19, 2.98, 0, r=0.004, seg=1)
        for s in (-1, 1):
            box(0.04, 1.5, 2.6, wood("#6b4a30", "#b5834f", "z"), s * (w / 2 + 0.02), 2.2, 0)
        rooms.furnish("commerce", w - 0.16, LAMPS_ON)
        if LAMPS_ON:
            light("AREA", 60, "#ffc98f", 0, 0.75, 2.5, (0, 1.6, 0.4), size=1.4)
        gable(5.2, -0.75, 2.72, 0.95, 3.62, 6), gable(4.1, 0.35, 3.42, 1.6, 4.75, 8, 0.6)
    with part("croc"), at(x0, y0, deck):
        rooms.work("commerce")
    with part("landing"):
        lantern(x0 - 2.3, y0 - 0.65, deck + 2.62, 1.0, 34), lantern(x0 + 2.3, y0 - 0.65, deck + 2.62, 1.0, 34)
        plant(1.35, 0.4, deck, 1.0, tall=1.2), plant(7.6, 0.5, deck, 1.15, pot="#2f5d50", tall=1.3), plant(8.1, 1.2, deck, 0.8)
        for a in ((0.5, 0.42, 0.4, 2.0, 0.7, deck, 8), (0.34, 0.3, 0.26, 1.98, 0.7, deck + 0.4, -10), (0.46, 0.4, 0.34, 7.0, 0.6, deck, -6)):
            parcel(*a)
    banana(8.6, 3.4, 3.0, 1.0), banana(9.6, 2.4, 2.2, 0.8)
    post = deck + 2.7
    bulbs((0.85, -0.4, post), (x0 - 2.5, y0 - 0.7, deck + 2.75), 0.22, 9), bulbs((x0 + 2.5, y0 - 0.7, deck + 2.75), (8.3, -0.4, deck + 2.2), 0.16, 7), bulbs((x0 - 2.0, y0 + 1.6, deck + 4.8), (0.85, -0.4, post), 0.5, 13)
    trade("DESIGN", 3.6, -2.5, 8, None, None, design)  # open, so that the stall stays in sight
    trade("DEVELOPMENT", -1.7, -0.4, -12, "#2f5d50", "#f4ecd9", development)
    trade("VIDEO", -0.3, 6.4, -8, "#33424a", "#e8dcc0", video)
    trade("WRITING", -5.6, 3.4, 10, "#d8a23c", "#f4ecd9", writing)
    trade("MARKETING", -4.4, 8.8, -9, "#b65c42", "#f4ecd9", marketing)
    trade("AI", -9.2, 10.8, 7, "#5b2c38", "#e8dcc0", ai)
    old = set(bpy.data.objects)
    boat(-0.6, 14.4, 12)
    SPOTS["OTHER"], AT["OTHER"] = set(bpy.data.objects) - old, (-0.6, 14.4, 12)
    for x, y, r, f, t in ((-6.2, -4.6, 0.42, 1, 0), (-5.5, -5.3, 0.34, 0, 60), (-6.9, -5.4, 0.36, 0, 140), (-5.2, -4.1, 0.26, 0, 20), (-7.4, -3.4, 0.4, 0.7, 200), (5.4, -6.2, 0.34, 0, 90), (6.1, -5.8, 0.28, 0.9, 10)):
        lotus(x, y, r, f, t)
    for x, y, s in ((-3.6, -2.2, 1.0), (-5.6, 0.6, 0.95), (-4.4, -4.4, 1.1), (-7.4, 3.6, 0.95), (0.6, -5.4, 1.05)):
        krathong(x, y, s)
    duck(-2.9, -4.9, 0.9, 20), duck(-2.2, -5.4, 0.55, 40)
    grow(shape(reed), green("#5f7d3d"), [(rnd.uniform(9.2, 13), rnd.uniform(-1, 9), -0.1, rnd.uniform(0.8, 1.4)) for _ in range(46)] + [(rnd.uniform(-9.6, -8.2), rnd.uniform(-5.5, -3.2), -0.15, rnd.uniform(0.5, 0.8)) for _ in range(9)])
    if CAM == "wide":  # on a phone the calm sky above the roof belongs to the text
        branch()
