"""Modelling kit of the crocodile house. Metres; x to the right, y into the house, z up."""
import contextlib, math, os, random

import bmesh, bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.abspath(os.path.join(HERE, "../../public")).replace("\\", "/")
rnd = random.Random(11)
stack, parts, sink, cache = [Matrix.Identity(4)], [], [], {}
CREAM, INK, BRASS_, GREEN = "#efe6d2", "#16181a", "#b98a3e", "#1d5a45"


@contextlib.contextmanager
def at(x=0, y=0, z=0, turn=0, lean=0, roll=0, size=1):
    """Everything made inside starts from this point: turn about z, lean about x, roll about y (degrees)."""
    r = [Matrix.Rotation(math.radians(v), 4, a) for v, a in ((turn, "Z"), (lean, "X"), (roll, "Y"))]
    stack.append(stack[-1] @ Matrix.Translation((x, y, z)) @ r[0] @ r[1] @ r[2] @ Matrix.Scale(size, 4))
    yield
    stack.pop()


@contextlib.contextmanager
def part(name):
    """Objects made inside go to one collection, so a render pass can hide it."""
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    parts.append(c)
    yield c
    parts.pop()


@contextlib.contextmanager
def merged(mat, sharp=40):
    """Everything made inside becomes one mesh; the material can still tell the pieces apart (random per island)."""
    sink.append((bmesh.new(), stack[-1].inverted(), mat))
    yield
    bm = sink.pop()[0]
    mesh(bm, mat, sharp, False)


def place(data, mat=None):
    mat = mat or (sink[-1][2] if sink else None)  # a curve inside merged() stays its own object
    if mat:
        data.materials.append(mat)
    o = bpy.data.objects.new("o", data)
    parts[-1].objects.link(o)
    o.matrix_world = stack[-1]
    return o


def mesh(bm, mat, sharp=40, normals=True):
    if normals:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("m")
    if sink:
        bm.transform(sink[-1][1] @ stack[-1])
        bm.to_mesh(me)
        sink[-1][0].from_mesh(me)
        bpy.data.meshes.remove(me)
        bm.free()
        return None
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(sharp))
    return place(me, mat)


# ---------- shapes ----------
def box(w, d, h, mat=None, x=0, y=0, z=0, r=0.012, turn=0, lean=0, roll=0, seg=2):
    """Stands on (x, y, z), centred in x and y."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, 0, h / 2)) @ Matrix.Diagonal((w, d, h, 1)))
    r = min(r, w * 0.49, d * 0.49, h * 0.49)
    if r > 0.0005:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=0.5, affect="EDGES")
    with at(x, y, z, turn, lean, roll):
        return mesh(bm, mat)


def lathe(profile, mat=None, x=0, y=0, z=0, seg=40, turn=0, lean=0, roll=0, sharp=40):
    """Turned shape: profile is [(radius, height)]."""
    bm = bmesh.new()
    rings = []
    for r, h in profile:
        n = 1 if r < 1e-4 else seg
        rings.append([bm.verts.new((r * math.cos(math.tau * k / seg), r * math.sin(math.tau * k / seg), h)) for k in range(n)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            q = [a[k % len(a)], a[(k + 1) % len(a)], b[(k + 1) % len(b)], b[k % len(b)]]
            q = list(dict.fromkeys(q))
            if len(q) > 2:
                bm.faces.new(q)
    with at(x, y, z, turn, lean, roll):
        return mesh(bm, mat, sharp)


def cyl(r, h, mat=None, x=0, y=0, z=0, r2=None, b=0.008, seg=40, **way):
    r2 = r if r2 is None else r2
    b = min(b, r * 0.4, max(r2, 0.001) * 0.9, h * 0.4)
    return lathe([(0, 0), (r - b, 0), (r, b), (r2, h - b), (r2 - b, h), (0, h)], mat, x, y, z, seg, **way)


def ball(r, mat=None, x=0, y=0, z=0, sx=1, sy=1, sz=1, seg=32, **way):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r, matrix=Matrix.Diagonal((sx, sy, sz, 1)))
    with at(x, y, z, **way):
        return mesh(bm, mat, 80)


def poly(points, depth, mat=None, x=0, y=0, z=0, r=0.0, **way):
    """Flat shape drawn in x and z, `depth` thick towards the back."""
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((px, 0, pz)) for px, pz in points])
    out = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[v for v in out["geom"] if isinstance(v, bmesh.types.BMVert)])
    if r:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=1, affect="EDGES")
    with at(x, y, z, **way):
        return mesh(bm, mat, 30)


def curve(points, steps=8):
    """Smooth line through the points (Catmull-Rom)."""
    p = [Vector(q) for q in points]
    p = [p[0] * 2 - p[1], *p, p[-1] * 2 - p[-2]]
    line = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(steps):
            t = i / steps
            line.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return [*line, p[-2]]


def tube(points, r, mat=None, smooth=True, ends=None):
    """Round bar along the points; `ends` = radius factors spread evenly from start to end."""
    pts = curve(points) if smooth and len(points) > 2 else [Vector(q) for q in points]
    c = bpy.data.curves.new("c", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", r, 4, True
    s = c.splines.new("POLY")
    s.points.add(len(pts) - 1)
    for i, (p, q) in enumerate(zip(s.points, pts)):
        p.co = (*q, 1)
        if ends:
            t = i / (len(pts) - 1) * (len(ends) - 1)
            k = min(int(t), len(ends) - 2)
            p.radius = ends[k] + (ends[k + 1] - ends[k]) * (t - k)
    s.use_smooth = True
    return place(c, mat)


def skin(balls, mat, voxel=0.018, smooth=6):
    """One soft skin over many balls [(x, y, z, r, sx, sy, sz, matrix)]: how every body in the house is made."""
    bm = bmesh.new()
    for b in balls:
        x, y, z, r, sx, sy, sz = (*b[:7], 1, 1, 1)[:7]
        m = b[7] if len(b) > 7 else Matrix.Identity(4)
        bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r, matrix=m @ Matrix.Translation((x, y, z)) @ Matrix.Diagonal((sx, sy, sz, 1)))
    me = bpy.data.meshes.new("skin")
    bm.to_mesh(me)
    bm.free()
    o = place(me, mat)
    a, b = o.modifiers.new("a", "REMESH"), o.modifiers.new("b", "SMOOTH")
    a.mode, a.voxel_size, a.use_smooth_shade = "VOXEL", voxel, True
    b.iterations, b.factor = smooth, 0.6
    return o


def chain(points, r0, r1, step=0.35):
    """Balls along a smooth line, from radius r0 to r1, for skin()."""
    pts, out, last = curve(points, 14), [], None
    for i, p in enumerate(pts):
        r = r0 + (r1 - r0) * i / (len(pts) - 1)
        if last is None or (p - last).length > r * step:
            out.append((*p, r))
            last = p
    return out


# ---------- materials ----------
def rgb(h):
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def material(key, build):
    if key not in cache:
        m = bpy.data.materials.new(str(key)[:60])
        m.use_nodes = True
        build(m, m.node_tree.nodes, m.node_tree.links.new, m.node_tree.nodes["Principled BSDF"])
        cache[key] = m
    return cache[key]


def paint(color, rough=0.5, metal=0.0, coat=0.0, emit=0.0, vary=0.0, sheen=0.0, grit=0.0):
    """One colour; `vary` = brightness from piece to piece, `grit` = fine relief."""

    def build(m, nodes, wire, b):
        b.inputs["Base Color"].default_value = (*rgb(color), 1)
        b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value = rough, metal
        b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = coat, 0.12
        b.inputs["Sheen Weight"].default_value = sheen
        if emit:
            b.inputs["Emission Color"].default_value, b.inputs["Emission Strength"].default_value = (*rgb(color), 1), emit
        if vary:
            g, h, k = nodes.new("ShaderNodeNewGeometry"), nodes.new("ShaderNodeHueSaturation"), nodes.new("ShaderNodeMapRange")
            k.inputs["To Min"].default_value, k.inputs["To Max"].default_value = 1 - vary, 1 + vary
            h.inputs["Color"].default_value = (*rgb(color), 1)
            wire(g.outputs["Random Per Island"], k.inputs["Value"])
            wire(k.outputs["Result"], h.inputs["Value"])
            wire(h.outputs["Color"], b.inputs["Base Color"])
        if grit:
            c, n, u = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeTexNoise"), nodes.new("ShaderNodeBump")
            n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = 90, 3
            u.inputs["Strength"].default_value, u.inputs["Distance"].default_value = grit, 0.004
            wire(c.outputs["Object"], n.inputs["Vector"])
            wire(n.outputs["Fac"], u.inputs["Height"])
            wire(u.outputs["Normal"], b.inputs["Normal"])

    return material(("paint", color, rough, metal, coat, emit, vary, sheen, grit), build)


def cloth(color):
    return paint(color, 0.92, sheen=0.35, grit=0.5)


def brass():
    return paint(BRASS_, 0.24, 1.0)


def steel(color="#b9bdc2", rough=0.3):
    return paint(color, rough, 1.0)


def wood(dark="#5a3820", light="#9a6a3f", along="x", rough=0.42, vary=0.16):
    def build(m, nodes, wire, b):
        c, p, n, r = [nodes.new("ShaderNode" + k) for k in ("TexCoord", "Mapping", "TexNoise", "ValToRGB")]
        g, h, k, u = [nodes.new("ShaderNode" + k) for k in ("NewGeometry", "HueSaturation", "MapRange", "Bump")]
        p.inputs["Scale"].default_value = [1.1 if a == along else 15 for a in "xyz"]
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Distortion"].default_value = 2.2, 7, 0.7
        n.noise_dimensions = "4D"
        e = r.color_ramp.elements
        e[0].position, e[1].position, e[0].color, e[1].color = 0.3, 0.68, (*rgb(dark), 1), (*rgb(light), 1)
        k.inputs["To Min"].default_value, k.inputs["To Max"].default_value = 1 - vary, 1 + vary
        u.inputs["Strength"].default_value, u.inputs["Distance"].default_value = 0.25, 0.004
        w = nodes.new("ShaderNodeMath")
        w.operation, w.inputs[1].default_value = "MULTIPLY", 40
        for a, z in ((c.outputs["Object"], p.inputs["Vector"]), (p.outputs["Vector"], n.inputs["Vector"]), (g.outputs["Random Per Island"], w.inputs[0]), (w.outputs[0], n.inputs["W"]), (n.outputs["Fac"], r.inputs["Fac"]), (r.outputs["Color"], h.inputs["Color"]), (g.outputs["Random Per Island"], k.inputs["Value"]), (k.outputs["Result"], h.inputs["Value"]), (h.outputs["Color"], b.inputs["Base Color"]), (n.outputs["Fac"], u.inputs["Height"]), (u.outputs["Normal"], b.inputs["Normal"])):
            wire(a, z)
        b.inputs["Roughness"].default_value = rough

    return material(("wood", dark, light, along, rough, vary), build)


def scales(a="#123f33", b_="#2f7d5c", rough=0.3):
    """Glazed roof tile: every tile its own green."""

    def build(m, nodes, wire, b):
        g, r = nodes.new("ShaderNodeNewGeometry"), nodes.new("ShaderNodeValToRGB")
        e = r.color_ramp.elements
        e[0].color, e[1].color = (*rgb(a), 1), (*rgb(b_), 1)
        wire(g.outputs["Random Per Island"], r.inputs["Fac"])
        wire(r.outputs["Color"], b.inputs["Base Color"])
        b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = rough, 0.6, 0.15

    return material(("scales", a, b_, rough), build)


def glow(color, power):
    def build(m, nodes, wire, b):
        e = nodes.new("ShaderNodeEmission")
        e.inputs["Color"].default_value, e.inputs["Strength"].default_value = (*rgb(color), 1), power
        wire(e.outputs[0], nodes["Material Output"].inputs["Surface"])

    return material(("glow", color, power), build)


def glass(shine=0.1):
    def build(m, nodes, wire, b):
        t, g, x = nodes.new("ShaderNodeBsdfTransparent"), nodes.new("ShaderNodeBsdfGlossy"), nodes.new("ShaderNodeMixShader")
        g.inputs["Roughness"].default_value, x.inputs["Fac"].default_value = 0.03, shine
        wire(t.outputs[0], x.inputs[1])
        wire(g.outputs[0], x.inputs[2])
        wire(x.outputs[0], nodes["Material Output"].inputs["Surface"])

    return material(("glass", shine), build)


def picture(file, w, h, x=0, y=0, z=0, emit=0.0, rough=0.35, crop=(0, 0, 1, 1), **way):
    """A picture on a flat card that looks at the viewer, bottom edge at z; crop = left, bottom, right, top."""

    def build(m, nodes, wire, b):
        t = nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(file, check_existing=True)
        t.extension = "EXTEND"
        wire(t.outputs["Color"], b.inputs["Base Color"])
        b.inputs["Roughness"].default_value = rough
        if emit:
            wire(t.outputs["Color"], b.inputs["Emission Color"])
            b.inputs["Emission Strength"].default_value = emit

    me = bpy.data.meshes.new("card")
    me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate(((0, 1), (2, 1), (2, 3), (0, 3))):
        uv.data[i].uv = (crop[c[0]], crop[c[1]])
    with at(x, y, z, **way):
        return place(me, material(("picture", file, emit, rough), build))


def words(text, size, mat, x=0, y=0, z=0, deep=0.01, font="segoeuib.ttf", **way):
    c = bpy.data.curves.new("t", "FONT")
    c.body, c.size, c.extrude, c.align_x = text, size, deep, "CENTER"
    c.font = bpy.data.fonts.load("C:/Windows/Fonts/" + font, check_existing=True)
    with at(x, y, z, **way), at(lean=90):
        return place(c, mat)


# ---------- light ----------
def light(kind, power, color, x, y, z, to=None, **props):
    l = bpy.data.lights.new("l", kind)
    l.energy, l.color = power, rgb(color)
    for k, v in props.items():
        setattr(l, k, v)
    o = place(l)
    aim = Matrix.Identity(4)
    if to:
        aim = (Vector(to) - Vector((x, y, z))).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    o.matrix_world = stack[-1] @ Matrix.Translation((x, y, z)) @ aim
    o.visible_camera = False
    return o


def cycles(samples, exposure=0.0):
    s, c = bpy.context.scene, bpy.context.scene.cycles
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = "GPU", samples, True, 0.02
    c.use_denoising, c.denoiser, c.denoising_use_gpu = True, "OPENIMAGEDENOISE", True
    c.max_bounces, c.transparent_max_bounces, c.sample_clamp_indirect, c.caustics_reflective, c.caustics_refractive = 7, 12, 6, False, False
    s.render.film_transparent = True
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGBA"
    s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
    s.view_settings.exposure = exposure


def shoot(path, samples, exposure=0.0):
    cycles(samples, exposure)
    s = bpy.context.scene
    s.render.filepath = os.path.abspath(path)
    bpy.ops.render.render(write_still=True)
