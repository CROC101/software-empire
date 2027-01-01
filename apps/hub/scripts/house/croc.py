"""The one resident of the house: a chubby crocodile with a handlebar moustache, soft vinyl, about 1.6 m tall."""
from kit import *

SLATE, BELLY, BROWN = "#5d7587", "#f2dfb8", "#4a2417"


def vinyl(color, bands=0.0, spots=False):
    """Soft toy plastic; `bands` = grooves across the belly, `spots` = darker plates on the back."""

    def build(m, nodes, wire, b):
        b.inputs["Base Color"].default_value, b.inputs["Roughness"].default_value = (*rgb(color), 1), 0.46
        b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = 0.25, 0.25
        b.inputs["Subsurface Weight"].default_value, b.inputs["Subsurface Scale"].default_value = 0.12, 0.03
        c = nodes.new("ShaderNodeTexCoord")
        if bands:
            w, r = nodes.new("ShaderNodeTexWave"), nodes.new("ShaderNodeValToRGB")
            w.bands_direction = "Z"
            w.inputs["Scale"].default_value = bands
            e = r.color_ramp.elements
            e[0].position, e[1].position = 0.0, 0.11
            e[0].color, e[1].color = (*[x * 0.62 for x in rgb(color)], 1), (*rgb(color), 1)
            wire(c.outputs["Object"], w.inputs["Vector"])
            wire(w.outputs["Fac"], r.inputs["Fac"])
            wire(r.outputs["Color"], b.inputs["Base Color"])
        if spots:
            v, r = nodes.new("ShaderNodeTexVoronoi"), nodes.new("ShaderNodeValToRGB")
            v.inputs["Scale"].default_value = 9
            e = r.color_ramp.elements
            e[0].position, e[1].position = 0.22, 0.34
            e[0].color, e[1].color = (*[x * 0.62 for x in rgb(color)], 1), (*rgb(color), 1)
            wire(c.outputs["Object"], v.inputs["Vector"])
            wire(v.outputs["Distance"], r.inputs["Fac"])
            wire(r.outputs["Color"], b.inputs["Base Color"])

    return material(("vinyl", color, bands, spots), build)


def bend(a, b, l, side):
    """Elbow or knee between a and b (bones of length l), pushed towards `side`; returns joint and reached end."""
    a, d, side = Vector(a), Vector(b) - Vector(a), Vector(side)
    if d.length > 1.96 * l:
        d = d.normalized() * 1.96 * l
    s = side - side.project(d)
    return a + d / 2 + s.normalized() * math.sqrt(max(l * l - d.length_squared / 4, 0)), a + d


def croc(left=(-0.5, -0.2, 0.62), right=(0.5, -0.2, 0.62), sit=False, look=0, tilt=0, nod=0, swing=1, smile=6, wear=None, grown=True):
    """Looks at the viewer (-y), feet on z = 0. left / right = where the hands go, in his own space; swing = side of the tail."""
    top, cream, claw = vinyl(SLATE, spots=True), vinyl(BELLY), paint("#e9e1cf", 0.3, coat=0.5)
    low = -0.24 if sit else 0.0
    with at(z=low):
        balls = [(0, 0.12, 0.62, 0.42, 1.04, 0.9, 1.05), (0, 0.12, 0.42, 0.42, 1.08, 0.92, 0.85), (0, 0.1, 0.98, 0.31, 1.06, 0.9, 1)]
        limbs = []
        claws, toes = [], []
        for s, hand in ((-1, left), (1, right)):
            hip, foot = ((s * 0.2, -0.1, 0.38), (s * 0.31, -0.66, 0.34)) if sit else ((s * 0.2, 0, 0.36), (s * 0.23, -0.06, 0.12))
            knee, foot = bend(hip, foot, 0.31 if sit else 0.17, (s * 0.5, -0.4, 1))
            limbs += chain([hip, knee, foot], 0.21, 0.13)
            limbs.append((foot.x, foot.y - (0.02 if sit else 0.08), foot.z - (0 if sit else 0.03), 0.13, 0.95, 0.75 if sit else 1.35, 1.2 if sit else 0.62))
            for i in (-1, 0, 1):
                p = Vector((foot.x + i * 0.075, foot.y - (0.05 if sit else 0.24), foot.z + (0.13 if sit else -0.07)))
                limbs.append((*p, 0.05))
                toes.append((p, sit))
            shoulder = Vector((s * 0.27, 0.0, 1.0))
            elbow, wrist = bend(shoulder, Vector(hand) - Vector((0, 0, low)), 0.27, (s * 1.0, 0.35, -0.8))
            limbs += chain([shoulder, elbow, wrist], 0.125, 0.08)
            d = (wrist - elbow).normalized()
            n = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized()
            limbs.append((*(wrist + d * 0.03), 0.09))
            for i in (-1, 0, 1):
                f = wrist + d * 0.115 + n * i * 0.052
                limbs.append((*f, 0.038))
                claws.append((f + d * 0.026, d))
            limbs.append((*(wrist + d * 0.03 + n * -s * 0.085 + Vector((0, 0, 0.03))), 0.036))
        spine = chain([(0, 0.26, 0.42), (swing * 0.16, 0.56, 0.22), (swing * 0.5, 0.74, 0.13 - low), (swing * 0.86, 0.62, 0.1 - low), (swing * 1.12, 0.38, 0.13 - low)], 0.25, 0.045)
        balls += spine
        h = Matrix.Translation((0, 0.0, 1.24)) @ Matrix.Rotation(math.radians(look), 4, "Z") @ Matrix.Rotation(math.radians(tilt), 4, "Y") @ Matrix.Rotation(math.radians(nod), 4, "X")
        balls += [(*b, h) for b in ((0, 0.02, 0.04, 0.26, 1.06, 0.95, 0.86), (-0.14, -0.08, -0.02, 0.15, 1, 1, 0.9), (0.14, -0.08, -0.02, 0.15, 1, 1, 0.9), (-0.135, -0.03, 0.235, 0.112, 1, 1, 1), (0.135, -0.03, 0.235, 0.112, 1, 1, 1))]
        for i in range(8):
            t = i / 7
            balls.append((0, -0.16 - 0.47 * t, 0.015 - 0.02 * t, 0.175 - 0.02 * t, 1.12, 1, 0.55, h))
        balls += [(s * 0.075, -0.715, 0.055, 0.052, 1, 1, 0.9, h) for s in (-1, 1)]
        skin(balls, top, 0.0125, 5)
        # belly and lower jaw
        skin(limbs, cream, 0.0125, 4)
        skin([(0, -0.07, 0.58, 0.43, 1.0, 0.95, 1.06), (0, -0.06, 0.42, 0.42, 1.03, 0.98, 0.84), (0, -0.05, 0.95, 0.3, 1.0, 0.92, 1.05)], vinyl(BELLY, 2.6), 0.014, 5)
        stack.append(stack[-1] @ h)
        with at(z=-0.04, y=-0.05, lean=smile):
            skin([(0, 0.03 - 0.59 * i / 8, -0.055 - 0.012 * i / 8, 0.2 - 0.055 * i / 8, 1.04, 1, 0.52) for i in range(9)], cream, 0.0125, 5)
        for s in (-1, 1):
            with at(s * 0.142, -0.078, 0.25):
                ball(0.088, paint("#fdfbf4", 0.12, coat=1))
                ball(0.06, paint("#7a4a1c", 0.1, coat=1), s * 0.006, -0.04, 0.0, sy=0.88)
                ball(0.043, paint("#120d0a", 0.08, coat=1), s * 0.008, -0.062, 0.0, sy=0.8)
                ball(0.014, glow("#ffffff", 2.2), s * 0.008 - 0.02, -0.09, 0.022)
                lathe([(0.097 * math.sin(math.radians(g)), 0.097 * math.cos(math.radians(g))) for g in range(0, 85, 6)], top, lean=-17, seg=32, sharp=80)
            cyl(0.017, 0.012, paint("#1d2830", 0.8), s * 0.078, -0.762, 0.062, lean=80, b=0.002, seg=14)
            with at(s * 0.165, -0.51, -0.045):
                lathe([(0, -0.062), (0.012, -0.045), (0.02, 0), (0, 0.01)], claw, seg=12, sharp=80)
            if grown:  # the moustache
                tube([(s * a, b, c) for a, b, c in ((0.0, -0.762, -0.018), (0.075, -0.79, -0.05), (0.18, -0.765, -0.05), (0.265, -0.71, 0.0), (0.285, -0.69, 0.075), (0.235, -0.7, 0.105), (0.205, -0.71, 0.07))], 0.052, paint(BROWN, 0.5, coat=0.3, grit=0.6), ends=(0.75, 1.15, 0.95, 0.6, 0.36, 0.24, 0.12))
        if wear:
            wear()
        stack.pop()
        for p, d in claws:
            m = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
            stack.append(stack[-1] @ Matrix.Translation(p) @ m)
            lathe([(0.017, -0.012), (0.015, 0.012), (0, 0.042)], claw, seg=10, sharp=80)
            stack.pop()
        for p, up in toes:
            with at(*p, lean=0 if up else 82):
                lathe([(0.026, 0.015), (0.022, 0.04), (0, 0.078)], claw, seg=10, sharp=80)
        # plates along the back
        for i, b in enumerate(spine[1:-1:2]):
            k = b[3]
            with at(b[0], b[1], b[2] + k * 0.86, turn=90 - swing * min(i * 14, 95)):
                poly([(-0.34 * k - 0.02, 0), (0.34 * k + 0.02, 0), (0.02, 0.62 * k + 0.02), (-0.03, 0.62 * k + 0.02)], 0.03, vinyl("#465a69"), y=-0.015, r=0.006)
        for z, y, k in ((1.45, 0.2, 0.07), (1.3, 0.27, 0.085), (1.1, 0.31, 0.1), (0.88, 0.37, 0.11), (0.64, 0.4, 0.11)):
            with at(0, y - 0.03, z, turn=90):
                poly([(0, -k * 0.7), (0, k * 0.7), (k, k * 0.2), (k, -0.02)], 0.035, vinyl("#465a69"), y=-0.017, r=0.006)
