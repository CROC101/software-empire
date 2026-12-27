"""Versus: a long-boat race between two computers as big as houses, with the scoreboard on the bridge between them."""
from mathutils import Matrix

from shore import *
from croc import croc

WIDE = CAM == "wide"
DECK, SIZE = 0.5, 1.1  # height of the landings, size of the machines
PCS = ((1.75, 5.2, 10), (7.7, 4.7, -12)) if WIDE else ((1.0, 8.0, 10), (6.5, 7.6, -12))
BOATS = ((1.9, 0.0, 40), (4.3, -1.0, 40)) if WIDE else ((2.3, 2.0, 62), (4.8, 1.9, 62))
AMBER, JADE = "#ff9d2e", "#2fd08a"

oak, teak, dark = wood(*OAK), wood(*WALNUT), wood("#2c1a10", "#5a3820")
ink, ivory, soot = paint("#14181a", 0.3, coat=0.6), paint("#ece4d0", 0.38, coat=0.5, vary=0.05), paint("#070909", 0.25, coat=0.6)
gold, red = paint("#c9973f", 0.3, 1.0), paint("#8f2f22", 0.35, coat=0.5)
SHELL, LAMP = (ivory, ink), [glow(c, 1.3 if LAMPS_ON else 0.9) for c in (AMBER, JADE)]
DYE = (paint("#e08a1e", 0.6, vary=0.12), paint("#1f8a5c", 0.6, vary=0.12))

# A crocodile that looks at the other machine, one mark per pixel
FACE = """
..###......###..
.#####....#####.
.##..#....##..#.
.##..#....##..#.
.##############.
################
##.##########.##
################
#.##.##.##.##.##
.##############.
"""


# ---------- the machines ----------
def pier():
    """The keyboard is the landing: its keys lead down to the water."""
    with at(0, -1.32, 0.3, lean=13):
        box(2.7, 1.12, 0.12, SHELL[TEAM], 0, 0, -0.12, r=0.05, seg=4)
        keys, bright = [], []
        for row in range(4):
            y, x = 0.38 - row * 0.25, -1.25
            for w in ((0.2,) * 12, (0.28,) + (0.2,) * 10 + (0.2,), (0.34,) + (0.2,) * 9 + (0.3,), (0.3, 0.24, 1.2, 0.24, 0.3))[row]:
                (bright if (row, len(keys)) in ((1, 17), (2, 26)) or w > 1 else keys).append((w - 0.03, x + w / 2, y))
                x += w + 0.018
        for some, mat in ((keys, (paint("#cfc5ac", 0.45, coat=0.3), paint("#2a3032", 0.4, coat=0.4))[TEAM]), (bright, LAMP[TEAM])):
            with merged(mat):
                for w, x, y in some:
                    box(w, 0.2, 0.075, None, x, y, 0, r=0.022, seg=3)


def tower():
    """Rack beside the screen: a unit for each plugin, its lamps show what is switched on."""
    side = -1 if TEAM == 0 else 1
    with at(side * 1.62, 0.35, 0):
        box(0.62, 0.95, 2.05, ink if TEAM else teak, 0, 0, 0.05, r=0.04)
        for i in range(9):
            z = 0.16 + i * 0.205
            box(0.52, 0.04, 0.18, SHELL[1 - TEAM] if i % 4 == 2 else SHELL[TEAM], 0, -0.485, z, r=0.018)
            box(0.16, 0.03, 0.022, gold, -0.11, -0.52, z + 0.08, r=0.008)
            for k in range(3):
                on = (i * 5 + k * 3 + TEAM * 4) % 7 < 4
                ball(0.018, LAMP[TEAM] if on else soot, 0.08 + k * 0.06, -0.508, z + 0.09, seg=12)
        for k in range(3):  # cables from the rack into the machine
            tube([(-side * 0.1, 0.1 + k * 0.16, 2.1), (-side * (0.2 + k * 0.04), 0.1 + k * 0.16, 2.42 + k * 0.07), (-side * 0.62, 0.1 + k * 0.14, 2.2 + k * 0.05)], 0.032, (red, DYE[TEAM], gold)[k])


def machine():
    with merged(dark):
        for x in (-1.75, -0.6, 0.6, 1.75):
            for y in (-0.65, 1.35):
                cyl(0.075, 1.3, None, x, y, -1.3, seg=16)
    with merged(oak):
        for i in range(17):
            box(4.1, 0.128, 0.06, None, 0, -0.75 + i * 0.137, -0.06, r=0.008)
    shell = SHELL[TEAM]
    box(2.5, 1.7, 2.16, shell, 0, 0.45, 0.06, r=0.17, seg=6)
    box(2.16, 0.12, 1.5, shell, 0, -0.42, 0.6, r=0.06, seg=5)
    box(1.98, 0.1, 1.32, soot, 0, -0.46, 0.69, r=0.05, seg=4)
    rows = FACE.split()
    with merged(LAMP[TEAM]):
        for j, row in enumerate(rows):
            for i, c in enumerate(row if TEAM == 0 else row[::-1]):
                if c == "#":
                    box(0.1, 0.02, 0.1, None, (i - 7.5) * 0.112, -0.52, 1.79 - j * 0.112, r=0.012)
    box(0.62, 0.03, 0.05, soot, 0.55, -0.405, 0.36, r=0.01), box(0.12, 0.03, 0.03, ink if TEAM == 0 else ivory, 0.55, -0.42, 0.29, r=0.006)
    cyl(0.055, 0.03, LAMP[TEAM], 1.02, -0.4, 0.38, lean=90)
    words(str(TEAM + 1), 0.36, ink if TEAM == 0 else ivory, -0.95, -0.41, 0.26, 0.02)
    with merged(soot):
        for s in (-1, 1):
            for i in range(6):
                box(0.03, 0.9, 0.04, None, s * 1.25, 0.5, 1.2 + i * 0.12, r=0.008)
    gable(3.2, -0.95, 2.3, 0.45, 3.3, 9)
    tower(), pier()
    if LAMPS_ON:
        light("AREA", 75, (AMBER, JADE)[TEAM], 0, -0.62, 1.35, to=(0, -3.2, 0.2), size=1.5)
    old = set(bpy.data.objects)  # the page sends a beam of light into the sky from here
    s = 1 if TEAM == 0 else -1
    with at(s * 1.05, -0.3, 3.0, roll=s * 28, lean=12):
        cyl(0.05, 0.3, ink, 0, 0, -0.3), cyl(0.2, 0.36, ink, 0, 0, 0, r2=0.24), cyl(0.2, 0.012, lit((AMBER, JADE)[TEAM], 9), 0, 0, 0.36)
    SPOTS[f"x-beam-{TEAM + 1}"] = set(bpy.data.objects) - old


# ---------- the bridge ----------
def bridge():
    (ax, ay, _), (bx, by, _) = PCS
    a, b = Vector((ax + 1.55 * SIZE, ay + 0.55, 0)), Vector((bx - 1.55 * SIZE, by + 0.55, 0))
    w, mid = (b - a).length, (a + b) / 2
    arc = lambda t: DECK + 1.0 * (1 - t * t)  # t from -1 to 1
    with spot("score", mid.x, mid.y, math.degrees(math.atan2(b.y - a.y, b.x - a.x)), 0):
        n = round(w / 0.15)
        slope = lambda t: math.degrees(math.atan2(-2.0 * t, w / 2))
        with merged(oak):
            for i in range(n + 1):
                t = -1 + 2 * i / n
                box(w / n * 0.94, 1.25, 0.05, None, t * w / 2, 0, arc(t) - 0.02, r=0.008, roll=-slope(t))
        for y in (-0.6, 0.6):
            line = lambda z: [Vector((i / 12 * w / 2, y, arc(i / 12) + z)) for i in range(-12, 13)]
            tube(line(-0.09), 0.07, teak), tube(line(0.62), 0.045, red), tube(line(0.34), 0.024, teak)
            with merged(red):
                for i in range(-5, 6):
                    cyl(0.032, 0.66, None, i / 5 * w / 2, y, arc(i / 5) - 0.04, seg=16)
            for s in (-1, 1):
                cyl(0.07, 2.6, dark, s * w * 0.27, y, -1.3, seg=16)
        top = arc(0)
        for x in (-0.98, 0.98):
            cyl(0.07, 2.35, teak, x, 0.42, top - 0.1, seg=24), ball(0.05, gold, x, 0.42, top + 2.3)
        with at(0, 0.42, top + 1.95):
            gable(2.5, -0.5, 0.05, 0.0, 0.6, 4, 0.3)
        with at(0, 0.3, top + 1.18):
            box(1.8, 0.1, 0.78, dark, 0, 0, 0, r=0.03), box(1.68, 0.04, 0.66, soot, 0, -0.045, 0.06, r=0.02)
            for team, x in ((0, -0.55), (1, 0.55)):
                box(0.48, 0.05, 0.56, DYE[team], x, -0.07, 0.11, r=0.03)
                words(str(team + 1), 0.52, ivory, x, -0.1, 0.2, 0.02)
            words("VS", 0.24, glow("#fff1d6", 2 if LAMPS_ON else 0.9), 0, -0.075, 0.3, 0.02)
            for x in (-0.7, 0.7):
                tube([(x, 0, 0.78), (x, 0, 1.0)], 0.016, gold)
        with at(0, -0.12, top + 0.03, size=0.78):
            croc(left=(-0.42, -0.42, 0.72), right=(0.6, -0.22, 1.3), look=8, wear=lambda: hat(ink, red))
            flag()
    # reeds behind the arch: without them the mirror of the croc and the flag stands there like two legs
    grow(shape(reed), green("#3f5a30", 0.8), [(mid.x - 1 + i * 0.16, mid.y + 1.3 + i * 0.53 % 0.6, 0, 1.0 + i * 0.17 % 0.4) for i in range(13)])
    for (px, py, turn), s in zip(PCS, (1, -1)):  # lamps from both roofs to the roof of the scoreboard
        bulbs((px + s * 1.7, py - 0.6, DECK + 2.62 * SIZE), (mid.x - s * 1.25, mid.y - 0.1, top + 2.05), 0.28, 11)


def flag():
    """The judge holds the chequered flag."""
    tube([(0.6, -0.26, 0.9), (0.72, -0.26, 2.2)], 0.018, oak)
    for odd, mat in ((0, ink), (1, ivory)):
        with merged(mat):
            for i in range(6):
                for j in range(4):
                    if (i + j) % 2 == odd:
                        box(0.112, 0.012, 0.112, None, 0.78 + i * 0.11, -0.26 + 0.05 * math.sin(i * 1.1), 1.72 + j * 0.11 - i * 0.012, r=0.002, turn=22 * math.cos(i * 1.1))


# ---------- the long boats ----------
def hat(mat, band):
    """Pointed hat of the canal people in the colour of the team."""
    lathe([(0, 0.21), (0.05, 0.205), (0.2, 0.12), (0.38, 0.0), (0.385, -0.012), (0.36, -0.006), (0.2, 0.1), (0, 0.18)], mat, 0, 0.02, 0.2)
    ring(0.37, 0.011, band, 0, 0.02, 0.206, lean=90), ring(0.2, 0.012, band, 0, 0.02, 0.322, lean=90)


def rower(side):
    """Sits with the paddle in the water on one side."""
    a, b = Vector((side * 0.06, -0.5, 1.12)), Vector((side * 1.1, -0.42, -0.35))
    grip = [a.lerp(b, 0.12), a.lerp(b, 0.42)]
    hands = grip if side > 0 else grip[::-1]
    croc(left=tuple(hands[0]), right=tuple(hands[1]), sit=True, nod=4, swing=side, wear=lambda: hat(DYE[TEAM], ivory))
    tube([a, b], 0.026, oak)
    d = (b - a).normalized()
    web([[b + d * v * 0.42 + Vector((0, 1, 0)) * u * 0.11 * math.sin(math.pi * min(1, 0.25 + v * 0.75)) ** 0.5 for u in (-1, -0.5, 0, 0.5, 1)] for v in (0, 0.2, 0.4, 0.6, 0.8, 0.97)], DYE[TEAM])


def again(objects, change):
    """The same things once more in another place; they share their mesh."""
    bpy.context.view_layer.update()
    for o in objects:
        n = o.copy()
        n.matrix_world = change @ o.matrix_world
        o.users_collection[0].objects.link(n)


def longboat():
    """Racing boat, 6.4 m, the bow at -x, with a crew of four."""
    rows = []
    for i in range(49):
        t = -1 + i / 24
        up = abs(t) ** 5 * (1.05 if t < 0 else 0.75)
        w, top, low = 0.44 * max(0.03, 1 - abs(t) ** 3.4) ** 0.7, 0.4 + up, up * 0.96
        half = [math.pi * a / 12 for a in range(13)]
        edge = [(w * math.cos(a), top - (top - low) * math.sin(a) ** 0.7) for a in half] + [(w * 0.9 * math.cos(a), top - max(0.01, top - low - 0.05) * math.sin(a) ** 0.7) for a in reversed(half)]
        rows.append([(3.2 * t, y, z) for y, z in edge + edge[:1]])
    web(rows, teak, 40)
    for s in (-1, 1):  # painted line below the edge
        tube([(3.2 * t, s * (0.44 * max(0.03, 1 - abs(t) ** 3.4) ** 0.7 + 0.006), 0.33 + abs(t) ** 5 * (1.05 if t < 0 else 0.75)) for t in (-0.96 + i * 0.04 for i in range(49))], 0.022, DYE[TEAM])
    tube([(-3.12, 0, 1.2), (-3.3, 0, 1.62), (-3.42, 0, 2.05), (-3.36, 0, 2.4)], 0.07, teak, ends=[1.2, 1, 0.8, 0.35])
    for i, mat in enumerate((DYE[TEAM], ivory, red, gold)):  # cloths and flowers for the spirit of the boat
        ring(0.1 - i * 0.004, 0.042, mat, -3.27 - i * 0.04, 0, 1.5 + i * 0.105, lean=90)
    for s in (-1, 1):
        web([[Vector((-3.28 - 0.05 * v + 0.05 * math.sin(v * 5 + s), s * (0.07 + 0.1 * v), 1.5 - 0.62 * v)) + Vector((u * 0.07, 0, 0)) for u in (-1, 0, 1)] for v in (i / 8 for i in range(9))], DYE[TEAM])
    tube([(3.1, 0, 1.05), (3.2, 0, 2.05)], 0.018, oak)
    web([[(3.2 + 0.62 * u, 0.07 * math.sin(u * 5), 2.02 - 0.05 * u - v * 0.4 * (1 - 0.55 * u)) for u in (i / 10 for i in range(11))] for v in (0, 0.5, 1)], DYE[TEAM])
    for x in (-1.75, -0.8, 0.15, 1.1):
        box(0.22, 0.74, 0.035, oak, x + 0.12, 0, 0.27)
    old = set(bpy.data.objects)
    for side, x in ((1, -1.75), (-1, -0.8)):
        with at(x, 0, 0.29, turn=-90, size=0.62):
            rower(side)
    crew, here = set(bpy.data.objects) - old, stack[-1].copy()
    again(crew, here @ Matrix.Translation((1.9, 0, 0)) @ here.inverted())
    lantern(2.35, 0, 0.42, 0.7, 14)


def buoy(x, y, team):
    """Marks the finish."""
    with at(x, y, 0):
        lathe([(0, 0.42), (0.05, 0.4), (0.1, 0.2), (0.24, 0.08), (0.26, -0.04), (0.2, -0.14), (0, -0.16)], DYE[team])
        ring(0.17, 0.02, ivory, 0, 0, 0.14, lean=90), ball(0.055, LAMP[team], 0, 0, 0.46)


def versus():
    global TEAM
    with part("place"):
        for TEAM, (x, y, turn) in enumerate(PCS):
            with spot(f"pc{TEAM + 1}", x, y, turn, DECK), at(size=SIZE):
                machine()
        bridge()
        for TEAM, (x, y, turn) in enumerate(BOATS):
            with spot(f"boat{TEAM + 1}", x, y, turn, 0.0):
                longboat()
        if WIDE:
            buoy(-6.2, -1.0, 0), buoy(-5.0, 2.6, 1), branch()
        for x, y, r, f in ((-5.4, -2.2, 0.32, 0.17), (-4.8, -2.5, 0.26, 0)) if WIDE else ((0.5, -1.2, 0.3, 0.16), (6.1, 0.2, 0.3, 0)):
            lotus(x, y, r, f, x * 50)
        duck(-1.9, 0.9, 0.9, 150) if WIDE else duck(5.6, -0.6, 0.8, 160)
        far = [(PCS[0][0] - 0.6, PCS[0][1] + 5), (sum(p[0] for p in PCS) / 2, PCS[0][1] + 4.2), (PCS[1][0] + 0.8, PCS[1][1] + 5)]
        grow(shape(crown), green("#2f5f3c", 0.8), [(x + i * 1.3 - 1, y + i % 2 * 1.6, 1.7 + i * 0.35, 1.7) for x, y in far for i in range(3)])
        grow(shape(reed), green("#5d7d3c", 0.8), [(x - 2.2 + i * 0.37, y - 1.6 + i * 0.53 % 1.4, 0, 0.8 + i * 0.17 % 0.5) for x, y in far for i in range(13)])
        if LAMPS_ON:
            light("AREA", 80, "#ffd3a1", BOATS[0][0] - 1.5, BOATS[0][1] - 3.6, 3.6, to=(BOATS[0][0] + 1, BOATS[0][1] + 1, 0.8), size=2.6)
