"""Stream: the cinema on the water. Every tool of the app is a thing in the scene and the door to its page."""
from shore import *
from croc import croc

WIDE = CAM == "wide"
CAMS["phone"] = ((2.6, -15.0, 3.2), (3.5, 4, 4.4), 58, 0.72)
W, H, LOW, DECK = 6.4, 3.6, 1.45, 0.5  # size and lower edge of the cloth, height of the raft
X, Y = (6.2 if WIDE else 4.2), 7.0  # the cloth
RX, RY = (0.5 if WIDE else 1.75), 1.1  # the raft
PX, PY = RX + 0.55, RY + 0.2  # the projector
TURN = math.degrees(math.atan2(Y - PY, X - PX))
SHINE = {"night": 2.4, "dusk": 1.9, "dawn": 1.0, "day": 0.4}[SUN]
EARTH, LANTERNS = [os.path.join(HERE, "labels", f"film-{n}.jpg") for n in ("earth", "lanterns")]
gold, dark, oak, pine = paint("#c9973f", 0.3, 1.0), paint("#16191b", 0.45), wood(*WALNUT), wood(*PINE)
bamboo, red, cream, rope = paint("#b8975a", 0.45), paint("#8f2f22", 0.6), paint("#f1e6cf", 0.7), paint("#d8c9a4", 0.85)
vinyl = paint("#101012", 0.25, coat=0.8)

def hook():
    """Lantern at the bow, as on the market boats."""
    tube([(1.42, 0, 0.25), (1.5, 0, 1.2), (1.62, 0, 1.5), (1.78, 0, 1.52)], 0.022, oak)
    lantern(1.78, 0, 1.52, 0.72, 24)

def reel(r, x=0, y=0, z=0, full=0.72, **way):
    rim = steel("#c3c6c6", 0.28)
    with at(x, y, z, **way):
        cyl(r * full, 0.05, paint("#1d1512", 0.3, coat=0.7), 0, 0.025, 0, b=0.003, lean=90)
        for s in (-1, 1):
            ring(r, 0.011, rim, 0, s * 0.032), ring(r * 0.27, 0.014, rim, 0, s * 0.032)
            for i in range(5):
                with at(roll=72 * i):
                    box(r * 0.2, 0.008, r * 0.74, rim, 0, s * 0.032, r * 0.26, r=0.003, seg=1)

def projector():
    """Lens towards +x, two reels on top."""
    body = paint("#2f5d50", 0.32, coat=0.7)
    with at(0, 0, DECK):
        cyl(0.3, 0.05, dark), cyl(0.07, 0.95, dark), box(0.4, 0.28, 0.05, dark, z=0.94)
        box(0.5, 0.26, 0.5, body, 0, 0, 0.98, r=0.05), box(0.36, 0.32, 0.44, body, -0.42, 0, 1.01, r=0.06)
        with at(0.24, 0, 1.25, roll=90):
            lathe([(0, 0), (0.07, 0), (0.07, 0.1), (0.09, 0.12), (0.09, 0.26), (0.07, 0.26), (0.06, 0.2), (0, 0.2)], gold)
            cyl(0.056, 0.01, glow("#fff0cf", 40 if LAMPS_ON else 2), z=0.205)
        for x, z in ((0.24, 1.95), (-0.48, 1.98)):
            tube([(x * 0.6, 0, 1.45), (x, 0, z)], 0.022, dark, False), reel(0.33, x, 0, z, 0.8 if x > 0 else 0.45, turn=0 if WIDE else -50)
        tube([(0.1, -0.13, 1.2), (0.1, -0.2, 1.2), (0.1, -0.2, 1.05), (0.1, -0.27, 1.05)], 0.012, gold, False)

def beam():
    """The light in the mist from the lens to the cloth."""
    g = math.radians(TURN)
    a = Vector((PX + 0.46 * cos(g), PY + 0.46 * sin(g), DECK + 1.25))
    to = [Vector((X + s * W / 2, Y - 0.08, LOW + t * H)) for s, t in ((-1, 0), (1, 0), (1, 1), (-1, 1))]
    shaft([a + (p - a) * 0.015 for p in to], to, "#ffe2b4", 0.1, 0.95, -0.9)


def screen():
    """White cloth with a light wave between two bamboo poles, the film on it."""
    w, h = W * 1.03, H * 1.04
    bend = lambda u, v: 0.035 * math.sin(u * 9 + v * 2) * (1 - v) + 0.02 * math.sin(u * 23)
    with part("screen"):
        web([[((u / 40 - 0.5) * w, 0.04 + bend(u / 40, v / 12), LOW - 0.02 * H + v / 12 * h) for u in range(41)] for v in range(13)], cloth("#efe8da"), 80)
        picture(LANTERNS, W - 0.24, H - 0.14, 0, -0.05, LOW + 0.07, emit=SHINE)
        for z in (LOW - 0.1, LOW + H + 0.1):
            cyl(0.05, W + 1.0, bamboo, -W / 2 - 0.5, 0.03, z, roll=90)
        for s in (-1, 1):
            tube([(s * (W / 2 + 0.4), 0.03, LOW + H + 0.1), (s * (W / 2 + 0.95), 0.1, LOW + H + 0.5)], 0.018, rope, False)
            tube([(s * (W / 2 + 0.4), 0.03, LOW - 0.1), (s * (W / 2 + 0.8), 0.1, 0.5)], 0.018, rope, False)

def palms():
    """Two palms on small islands hold the cloth."""
    for s in (-1, 1):
        x = X + s * (W / 2 + 0.85)
        land(x - 1.7, x + 1.7, Y - 0.9, Y + 1.5, 24, 16, lambda a, b, x=x: 0.55 * max(0, 1 - ((a - x) / 1.6) ** 2 - ((b - Y - 0.3) / 1.1) ** 2) - 0.12, green("#4d7040", 0.9))
        tube([(x, Y + 0.1, 0.1), (x + s * 0.12, Y + 0.12, 2.6), (x + s * 0.5, Y + 0.2, 6.4)], 0.15, paint("#6d5a45", 0.85), ends=(1.3, 1.0, 0.75))
        grow(shape(palm), green("#3f6a33", 0.6), [(x + s * 0.5, Y + 0.2, 6.4, 1.0)])

def raft():
    plank = wood("#5b4330", "#a5835b")
    with at(RX, RY, 0):
        for i in range(12):
            box(3.7 + 0.08 * math.sin(i * 2.3), 0.2, 0.06, plank, 0.03 * math.sin(i * 5.1), (i - 5.5) * 0.215, DECK - 0.06)
        for x in (-1.65, 0, 1.65):
            for y in (-1.1, 1.1):
                cyl(0.07, 1.1, oak, x, y, DECK - 1.15)
        for x in (-1.72, 1.72):
            cyl(0.05, 2.5, oak, x, 1.15, DECK - 0.05), ball(0.07, gold, x, 1.15, DECK + 2.5)
        for i in range(3):  # film cans
            cyl(0.21 - i * 0.01, 0.055, steel("#b9bcbb", 0.35), 1.35, -0.6, DECK + i * 0.06)
        reel(0.3, *((1.45, 0.35) if WIDE else (-1.5, -0.45)), DECK + 0.31, lean=-12), plant(-1.4, 0.8, DECK, 0.9)
        lantern(-1.72, 1.0, DECK + 2.3, 0.8, 26)
    if LAMPS_ON or SUN == "day":
        bulbs((RX - 1.72, RY + 1.15, DECK + 2.45), (RX + 1.72, RY + 1.15, DECK + 2.45), 0.35, 9)
        bulbs((RX + 1.72, RY + 1.15, DECK + 2.45), (X - W / 2 - 0.9, Y + 0.1, 4.4), 0.7, 13)

def cap():
    cyl(0.19, 0.15, red, 0, 0.02, 0.24, r2=0.2), cyl(0.206, 0.04, gold, 0, 0.02, 0.25)

def popcorn(x, y, z):
    with at(x, y, z):
        cyl(0.07, 0.17, cream, r2=0.095), cyl(0.084, 0.05, red, 0, 0, 0.055, r2=0.09)
        for i in range(16):
            r = 0.075 * (i / 16) ** 0.5
            ball(0.026, paint("#f7e7b4", 0.8), r * cos(i * 2.4), r * sin(i * 2.4), 0.185 + 0.02 * math.sin(i * 3.7), seg=10)

def friends():
    with spot("room", *((6.3, 3.5, 5) if WIDE else (3.7, 4.2, 4))):
        hull(), hook(), box(1.7, 0.36, 0.05, oak, 0, 0, 0.34), popcorn(0, 0.12, 0.4)
        for x, turn in ((-0.42, 188), (0.42, 172)):
            with at(x, 0, 0.36, turn=turn, size=0.7):
                croc(sit=True)

def music():
    with spot("music", *((3.5, -0.7, -10) if WIDE else (5.2, 0.2, 72))):
        hull(), hook(), box(0.62, 0.56, 0.36, pine, -0.45, 0, 0.14), box(0.42, 0.44, 0.2, pine, 0.48, 0, 0.16)
        for i in range(4):
            cyl(0.17, 0.012, vinyl, 0.36 + i * 0.07, 0, 0.42, roll=80)
        with at(-0.45, 0, 0.5, turn=0 if WIDE else -80):  # the gramophone, its horn to the viewer
            box(0.46, 0.46, 0.22, oak, r=0.03), cyl(0.205, 0.015, vinyl, 0, 0, 0.225), cyl(0.06, 0.018, red, 0, 0, 0.225)
            tube([(0.17, 0.19, 0.2), (0.17, 0.19, 0.33), (0.1, 0.02, 0.27)], 0.011, gold)
            tube([(0, 0.2, 0.15), (0, 0.3, 0.42), (0, 0.24, 0.64)], 0.024, gold)
            with at(0, 0.25, 0.62, turn=-18, lean=48):
                r = lambda t, a: (0.025 + 0.4 * t ** 2.6) * (1 + 0.07 * t * cos(8 * a))
                web([[(r(t / 16, a) * cos(a), r(t / 16, a) * sin(a), 0.55 * t / 16) for a in (math.tau * k / 48 for k in range(49))] for t in range(17)], gold, 60)

def shorts():
    with spot("shorts", -3.4, 3.2):
        for name, x, y, z in (("canva", -0.95, 0.3, 0.7), ("tarot", 0, 0, 0.85), ("versus", 0.95, 0.35, 0.65)):
            cyl(0.045, z + 1.35, oak, x, y + 0.1, -0.2), box(0.64, 0.14, 1.1, oak, x, y, z, r=0.03), box(0.78, 0.28, 0.05, red, x, y, z + 1.1)
            picture(os.path.join(PUBLIC, "house", f"night-{name}.webp"), 0.54, 0.98, x, y - 0.075, z + 0.06, emit=1.3 if LAMPS_ON else 0.25, crop=(0.32, 0, 0.68, 1))

def television():
    with spot("tube", -2.6, -1.6, 14):
        for i in range(7):
            cyl(0.07, 1.5, bamboo, -0.75, (i - 3) * 0.14, 0.07, roll=90)
        box(0.86, 0.46, 0.62, oak, 0, 0, 0.16, r=0.05), box(0.62, 0.02, 0.5, dark, -0.09, -0.235, 0.22, r=0.04)
        picture(EARTH, 0.56, 0.44, -0.09, -0.25, 0.25, emit=1.8 if LAMPS_ON else 0.5, crop=(0.25, 0, 0.95, 1))
        for z in (0.6, 0.46):
            cyl(0.04, 0.03, gold, 0.325, -0.225, z, lean=90)
        for i in range(5):
            box(0.14, 0.01, 0.012, dark, 0.325, -0.232, 0.24 + i * 0.03, r=0.002, seg=1)
        for x, z in ((-0.28, 1.28), (0.24, 1.22)):
            tube([(0, 0, 0.77), (x, 0, z)], 0.007, steel("#c3c6c6"), False), ball(0.014, gold, x, 0, z)

def stream():
    with part("place"):
        with spot("movies", X, Y):
            screen()
        palms(), raft()
        with spot("videos", PX, PY, TURN):
            projector()
        with at(RX - 0.65, RY - 0.15, DECK, turn=6):  # the projectionist
            croc(left=(-0.52, -0.15, 0.7), right=(0.5, -0.3, 0.9), look=4, smile=7, wear=cap)
            reel(0.24, 0.42, -0.42, 1.0)
        if LAMPS_ON:
            light("AREA", 70, "#ffd3a1", 1.2, -4.2, 3.6, to=(1.4, 0.6, 1.1), size=2.2)
        if SUN != "day":
            beam()
            light("AREA", 60 * SHINE, "#ffdcae", X, Y - 0.3, LOW + H / 2, to=(X - 1.5, 0, 0.6), size=3.5)  # the picture's light on boats and water
        friends(), music()
        if WIDE:
            shorts(), television(), branch()
        for x, y, r, f in ((-4.9, -1.2, 0.34, 0), (-4.3, -1.9, 0.3, 0.16), (-3.9, -1.1, 0.26, 0), (-5.6, -0.4, 0.36, 0.18)):
            lotus(x, y, r, f, x * 50)
        for x, y in ((0.3, -1.6), (1.2, -2.0), (-0.9, -1.0), (8.4, 1.2)):
            krathong(x, y)
        duck(-0.7, -1.9, 1.0, 30)
        grow(shape(reed), green("#5d7d3c", 0.8), [(9.6 + i * 0.37 % 3.4, 4.5 + i * 1.3 % 5, 0, 0.9 + i * 0.17 % 0.5) for i in range(26)])
