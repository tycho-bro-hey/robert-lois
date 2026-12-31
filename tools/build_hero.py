# Builds the modelled desk objects for the 3D board: telephone, cup and saucer, scram button.
#
#   blender --background --python tools/build_hero.py
#
# Writes assets/hero.glb (geometry) and assets/hero_bake.jpg (one shared atlas):
#   red   = ambient occlusion        -> aoMap
#   green = roughness, with smudges  -> roughnessMap
# The two "contact" planes hold the soft shadow each object leaves on the desk, in every channel.
#
# Everything is modelled in the coordinates js/scene3d.js uses for the matching group
# (x right, y up, z toward the viewer), so the parts drop straight into the scene.

import bpy, bmesh, os, sys
from math import sin, cos, pi, radians, copysign
from mathutils import Matrix, Vector
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets")
os.makedirs(OUT, exist_ok=True)
SIZE = 2048

# scene (y up) -> Blender (z up)
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------------------------------------------------------------- mesh helpers
def sup(c, n):
    return copysign(abs(c) ** (2.0 / n), c)


def ring(f, seg=64, n=2.0):
    """Points of a superellipse; f(a, b) places unit coordinates in space."""
    return [f(sup(cos(2 * pi * i / seg), n), sup(sin(2 * pi * i / seg), n)) for i in range(seg)]


def loft(bm, rings, cap0=True, cap1=True):
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    for a, b in zip(vs, vs[1:]):
        n = len(a)
        for j in range(n):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    if cap0:
        bm.faces.new(vs[0])
    if cap1:
        bm.faces.new(vs[-1])


def spin(bm, profile, f, seg=96, mod=None):
    """Lathe. profile is (radius, height) pairs; f(x, y, h) places a point; mod(i, r, h) may alter the radius."""
    rows = []
    for r, h in profile:
        if r < 1e-6:
            rows.append([bm.verts.new(f(0, 0, h))])
        else:
            row = []
            for i in range(seg):
                a = 2 * pi * i / seg
                rr = mod(i, r, h) if mod else r
                row.append(bm.verts.new(f(rr * cos(a), rr * sin(a), h)))
            rows.append(row)
    for a, b in zip(rows, rows[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        if len(a) == 1:
            for j in range(seg):
                bm.faces.new((a[0], b[j], b[(j + 1) % seg]))
        elif len(b) == 1:
            for j in range(seg):
                bm.faces.new((a[j], a[(j + 1) % seg], b[0]))
        else:
            for j in range(seg):
                bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]))


def about_y(c=(0, 0, 0)):
    return lambda x, y, h: (c[0] + x, c[1] + h, c[2] + y)


def about_z(c=(0, 0, 0)):
    return lambda x, y, h: (c[0] + x, c[1] + y, c[2] + h)


def make(name, build, subsurf=0, sharp=40):
    bm = bmesh.new()
    build(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    if subsurf:
        m = ob.modifiers.new("sub", "SUBSURF")
        m.levels = m.render_levels = subsurf
        freeze(ob)
    ob.data.set_sharp_from_angle(angle=radians(sharp))
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    return ob


def freeze(ob):
    """Apply the object's modifiers."""
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    bpy.data.meshes.remove(old)


def bez2(p0, p1, p2, t):
    return tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c for a, b, c in zip(p0, p1, p2))


def bez3(p0, p1, p2, p3, t):
    return tuple((1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c + t ** 3 * d for a, b, c, d in zip(p0, p1, p2, p3))


def tangent(fn, t, e=1e-3):
    a, b = fn(max(0, t - e)), fn(min(1, t + e))
    return (Vector(b) - Vector(a)).normalized()


# ---------------------------------------------------------------- telephone
def phone_body(bm):
    def level(y, inset=0.0):
        front = 84 if y <= 22 else 84 - (y - 22) * 96 / 68
        back = -82 if y <= 60 else -82 + (y - 60) * 18 / 30
        w = 98 * (1 - 0.24 * y / 90) - 3.5 * sin(pi * min(1, y / 90))
        c, d = (front + back) / 2, (front - back) / 2
        return ring(lambda a, b: ((w - inset) * a, y, c + (d - inset) * b), 72, 4.5)

    rings = [level(0, 3), level(2.5), level(9), level(17), level(22), level(28), level(42), level(56), level(62), level(72), level(82), level(87.5, 1.5)]
    top = level(90, 7)
    rings.append(top)
    rings.append([(x * 0.8, 91.2, -38 + (z + 38) * 0.8) for x, _, z in top])
    loft(bm, rings)
    # cradle: a saddle on each side, with a pair of prongs that hold the handset
    for sx in (-1, 1):
        loft(bm, [ring(lambda a, b, y=y, k=k: (sx * 46 + (15 - k) * a, y, -35 + (27 - k) * b), 32, 5) for y, k in ((80, 0), (97, 0), (100, 1.5), (101, 4))])
        for z0 in (-57.5, -12.5):
            lean = 2.5 if z0 > -35 else -2.5
            loft(bm, [ring(lambda a, b, y=y, k=k: (sx * 46 + (12.5 - k) * a, y, z0 + lean * (y - 95) / 22 + (5.6 - k * 0.5) * b), 24, 4)
                      for y, k in ((90, 0), (104, 0.4), (112, 1.2), (116, 2.5), (117.6, 5))])
        spin(bm, [(0, 100), (5.2, 100), (5.2, 105.5), (4.4, 106.6), (0, 106.8)], about_y((sx * 46, 0, -35)), 20)
    # the raised ring the dial sits in
    rot = Matrix.Rotation(-0.955, 4, "X")
    def dial(x, y, h):
        return tuple(rot @ Vector((x, y, h)) + Vector((0, 57.2, 36.9)))
    spin(bm, [(0, -6), (53, -6), (53, 0.5), (52, 2.2), (49.5, 3.2), (48, 2.4), (47.4, 0), (47.4, -6)], dial, 72)


def phone_handset(bm):
    p0, p1, p2 = (-102, 8, 0), (0, 30, 0), (102, 8, 0)
    fn = lambda t: bez2(p0, p1, p2, t)
    rings = []
    for i in range(33):
        t = i / 32
        p, tan = Vector(fn(t)), tangent(fn, t)
        nrm = Vector((-tan.y, tan.x, 0))
        e = abs(2 * t - 1) ** 3
        a, b = 9.5 + 3.5 * e, 14.5 + 6 * e
        rings.append(ring(lambda u, v: tuple(p + nrm * (a * v) + Vector((0, 0, 1)) * (b * u)), 28, 3))
    loft(bm, rings)
    cap = [(0, 21), (10, 20.2), (20, 17), (27, 11), (30.5, 4), (31.5, -2), (31.5, -7), (30.6, -7.8), (30.6, -8.8), (31.5, -9.6),
           (31.5, -15.5), (30.4, -18.6), (28, -20), (26.4, -19.4), (25.6, -18), (16, -17.2), (0, -17)]
    for sx in (-1, 1):
        tilt = Matrix.Rotation(sx * radians(7), 4, "Z")
        spin(bm, cap, lambda x, y, h: tuple(tilt @ Vector((x, h, y)) + Vector((sx * 107, 1, 0))), 56)


def phone_wheel():
    """Finger wheel: a disc with ten finger holes, cut and bevelled by Blender."""
    def disc(bm):
        bmesh.ops.create_cone(bm, cap_ends=True, segments=96, radius1=43, radius2=43, depth=3, matrix=Matrix.Translation((0, 0, 1.5)))
    ob = make("phone_wheel", disc)
    holes = [(0, 0, 17)] + [(32 * cos(radians(55 + 30 * i)), 32 * sin(radians(55 + 30 * i)), 6.8) for i in range(10)]
    def cutters(bm):
        for x, y, r in holes:
            bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=r, radius2=r, depth=8, matrix=Matrix.Translation((x, y, 1.5)))
    cut = make("cut", cutters)
    m = ob.modifiers.new("holes", "BOOLEAN")
    m.operation = "DIFFERENCE"
    m.object = cut
    m.solver = "EXACT"
    b = ob.modifiers.new("bevel", "BEVEL")
    b.width = 0.75
    b.segments = 3
    b.limit_method = "ANGLE"
    b.angle_limit = radians(40)
    freeze(ob)
    bpy.data.objects.remove(cut)
    ob.data.set_sharp_from_angle(angle=radians(50))
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    return ob


# ---------------------------------------------------------------- cup, saucer, spoon
def cup_body(bm):
    prof = [(0, 1.8), (23, 1.8), (25, 0.6), (26.5, 0), (31, 0), (33.5, 1.2), (35.8, 3), (37, 5), (46, 58), (46.6, 59.6), (46.5, 60.8), (45.7, 61.6),
            (44.7, 61.6), (43.9, 60.9), (43.5, 59), (35.6, 10), (34.4, 7.6), (32, 6.4), (0, 6)]
    spin(bm, prof, about_y(), 96)
    # handle: an oval section swept round a loop, both ends buried in the wall
    p = ((41, 48, 0), (80, 54, 0), (78, 10, 0), (37.5, 15, 0))
    fn = lambda t: bez3(*p, t)
    rings = []
    for i in range(29):
        t = i / 28
        c, tan = Vector(fn(t)), tangent(fn, t)
        nrm = Vector((-tan.y, tan.x, 0))
        k = 1 + 0.35 * abs(2 * t - 1) ** 4
        rings.append(ring(lambda u, v: tuple(c + nrm * (3.8 * k * v) + Vector((0, 0, 1)) * (6.4 * k * u)), 20, 2.6))
    loft(bm, rings)


def cup_saucer(bm):
    prof = [(0, 1.2), (35, 1.2), (37, 0.2), (38.5, 0), (44, 0), (46, 1), (48, 2.6), (80, 9.2), (84.6, 11.2), (85.8, 12.3), (85.6, 13.2), (84.6, 13.6),
            (83, 13.2), (70, 9.4), (54, 5.8), (44, 4.7), (41.5, 5.0), (39.5, 4.7), (38.5, 4.4), (0, 4.4)]
    spin(bm, prof, about_y(), 112)


def cup_spoon(bm):
    # modelled along x, bowl at the origin, then laid across the saucer rim
    rings = []
    for i in range(13):                      # bowl: a shallow shell
        t = i / 12
        x = -13 + 26 * t
        w = 9.2 * (max(0.0, 1 - (2 * t - 1) ** 2) ** 0.5) * (1 - 0.18 * t) + 0.25
        dip = 3.6 * (1 - (2 * t - 1) ** 2)
        rings.append([(x, -dip * (1 - u * u) + 0.6 * s, w * u) for s in (1, -1) for u in ([-1, -0.7, -0.35, 0, 0.35, 0.7, 1] if s > 0 else [1, 0.7, 0.35, 0, -0.35, -0.7, -1])])
    for i in range(1, 15):                   # handle
        t = i / 14
        x = 13 + 62 * t
        w = 1.9 + 3.4 * t ** 2.2
        lift = 5.5 * sin(min(1, t * 1.6) * pi / 2) - 1.5 * t
        rings.append([(x, lift + 0.6 * s, w * u) for s in (1, -1) for u in ([-1, -0.7, -0.35, 0, 0.35, 0.7, 1] if s > 0 else [1, 0.7, 0.35, 0, -0.35, -0.7, -1])])
    place = Matrix.Translation((-22, 10.4, 62)) @ Matrix.Rotation(radians(128), 4, "Y") @ Matrix.Rotation(radians(6), 4, "Z")
    loft(bm, [[tuple(place @ Vector(p)) for p in r] for r in rings])


# ---------------------------------------------------------------- scram button
def scram_button(bm):
    prof = [(0, 0), (42.6, 0), (43.5, 0.9), (43.5, 11.5), (43.1, 14.5), (41.6, 17.6), (38.6, 20.6), (33.6, 23.2), (26, 25.2), (17, 26.4), (8, 26.9), (0, 27)]
    spin(bm, prof, about_z(), 96)


def scram_collar(bm):
    prof = [(46, 0), (53, 0), (53, 2), (53, 11), (52.2, 13.4), (50.4, 14.8), (48, 15), (46.6, 14.2), (46, 12), (46, 0)]
    # knurled grip round the outside
    def knurl(i, r, h):
        return r + (0.9 if (i // 2) % 2 else 0) if (r >= 53 and 1.5 < h < 11.5) else r
    spin(bm, prof, about_z(), 240, knurl)


def quad(name, pts, facing):
    """A flat sheet whose front faces the given direction."""
    ob = make(name, lambda bm: bm.faces.new([bm.verts.new(p) for p in pts]))
    if ob.data.polygons[0].normal.dot(Vector(facing)) < 0:
        ob.data.flip_normals()
    return ob


# ---------------------------------------------------------------- build
T = Matrix.Translation
dial_frame = T((0, 57.2, 36.9)) @ Matrix.Rotation(-0.955, 4, "X")
CUP, SCRAM = T((520, 0, 0)), T((1000, 120, 0))

parts = {  # name: (object, its frame in the scene, roughness, how much edges polish)
    "phone_body": (make("phone_body", phone_body, 1), T((0, 0, 0)), 0.36, 0.16),
    "phone_handset": (make("phone_handset", phone_handset, 1), T((0, 104, -35)), 0.34, 0.18),
    "phone_wheel": (phone_wheel(), dial_frame @ T((0, 0, 5)), 0.3, 0.1),
    "cup_body": (make("cup_body", cup_body), CUP @ T((0, 4.5, 0)), 0.2, 0.0),
    "cup_saucer": (make("cup_saucer", cup_saucer), CUP, 0.2, 0.0),
    "cup_spoon": (make("cup_spoon", cup_spoon, 1), CUP, 0.24, 0.0),
    "scram_button": (make("scram_button", scram_button), SCRAM @ T((0, 0, 8)), 0.26, 0.1),
    "scram_collar": (make("scram_collar", scram_collar, 0, 30), SCRAM, 0.26, 0.12),
}
contacts = {
    "phone_contact": (quad("phone_contact", [(-170, 0.4, -150), (170, 0.4, -150), (170, 0.4, 150), (-170, 0.4, 150)], (0, 1, 0)), T((0, 0, 0))),
    "cup_contact": (quad("cup_contact", [(-125, 0.4, -125), (125, 0.4, -125), (125, 0.4, 125), (-125, 0.4, 125)], (0, 1, 0)), CUP),
}
# things that only cast occlusion during the bake
def disc_at(name, frame, r, flat_y=False):
    def build(bm):
        bmesh.ops.create_circle(bm, cap_ends=True, segments=48, radius=r, matrix=Matrix.Rotation(radians(-90), 4, "X") if flat_y else Matrix())
    return make(name, build), frame
occluders = {
    "o_dial": disc_at("o_dial", dial_frame @ T((0, 0, 4.2)), 47),
    "o_coffee": disc_at("o_coffee", CUP @ T((0, 56.5, 0)), 43, True),
    "o_panel": (quad("o_panel", [(-150, -150, -6), (150, -150, -6), (150, 150, -6), (-150, 150, -6)], (0, 0, 1)), SCRAM),
    "o_ring": (make("o_ring", lambda bm: spin(bm, [(67, -6), (67, 2), (64, 4), (52, 4), (52, -6)], about_z(), 64)), SCRAM),
}

everything = {}
everything.update({k: v[:2] for k, v in parts.items()})
everything.update(contacts)
everything.update(occluders)
for name, (ob, frame) in everything.items():
    ob.data.transform(C)
    ob.matrix_world = C @ frame @ C.inverted()

# ---------------------------------------------------------------- one shared texture layout
bake_obs = [v[0] for v in parts.values()] + [v[0] for v in contacts.values()]
for ob in bake_obs:
    ob.data.uv_layers.new(name="UVMap")
bpy.ops.object.select_all(action="DESELECT")
for ob in bake_obs:
    ob.select_set(True)
bpy.context.view_layer.objects.active = bake_obs[0]
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=radians(62), island_margin=0.0, area_weight=0.0, scale_to_bounds=False)
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode="OBJECT")
# the desk shadows are smooth, so they can live on far fewer pixels than the objects
for ob, frame in contacts.values():
    for l in ob.data.uv_layers[0].data:
        l.uv = l.uv * 0.3
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(margin=0.0035, rotate=True)
bpy.ops.object.mode_set(mode="OBJECT")

# ---------------------------------------------------------------- bake
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 96
scene.cycles.use_denoising = False
scene.render.bake.margin = 6
scene.render.bake.use_clear = False
world = bpy.data.worlds.new("w")
scene.world = world
world.light_settings.distance = 55


def image(name, alpha=0.0):
    img = bpy.data.images.new(name, SIZE, SIZE, alpha=True, is_data=True)
    img.generated_color = (0, 0, 0, alpha)
    return img


img_ao, img_rough, img_contact = image("ao"), image("rough"), image("contact")


def material(name, rough=None, edge=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tex = nt.nodes.new("ShaderNodeTexImage")
    if rough is None:
        sh = nt.nodes.new("ShaderNodeBsdfDiffuse")
        nt.links.new(sh.outputs[0], out.inputs[0])
    else:
        # roughness = base + large smudges + fine grain - polish on exposed edges
        co = nt.nodes.new("ShaderNodeTexCoord")
        n1 = nt.nodes.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 0.035; n1.inputs["Detail"].default_value = 4
        n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 0.6; n2.inputs["Detail"].default_value = 2
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.52; ramp.color_ramp.elements[1].position = 0.62
        nt.links.new(co.outputs["Object"], n1.inputs["Vector"]); nt.links.new(co.outputs["Object"], n2.inputs["Vector"])
        nt.links.new(geo.outputs["Pointiness"], ramp.inputs[0])
        def math(op, a, b):
            m = nt.nodes.new("ShaderNodeMath"); m.operation = op
            for i, v in enumerate((a, b)):
                if isinstance(v, (int, float)): m.inputs[i].default_value = v
                else: nt.links.new(v, m.inputs[i])
            return m.outputs[0]
        v = math("ADD", rough - 0.5 * 0.34 - 0.5 * 0.1, math("MULTIPLY", n1.outputs[0], 0.34))
        v = math("ADD", v, math("MULTIPLY", n2.outputs[0], 0.1))
        v = math("SUBTRACT", v, math("MULTIPLY", ramp.outputs[0], edge))
        em = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(v, em.inputs["Color"])
        nt.links.new(em.outputs[0], out.inputs[0])
    nt.nodes.active = tex
    return mat, tex


def bake(ob, kind, mat, tex, img):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    tex.image = img
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type=kind)


plain, plain_tex = material("plain")
for name, (ob, frame, rough, edge) in parts.items():
    print("bake", name, len(ob.data.vertices), "verts"); sys.stdout.flush()
    bake(ob, "AO", plain, plain_tex, img_ao)
    m, t = material(name + "_rough", rough, edge)
    bake(ob, "EMIT", m, t, img_rough)
    ob.data.materials.clear()
    ob.data.materials.append(plain)
for name, (ob, frame) in contacts.items():
    bake(ob, "AO", plain, plain_tex, img_contact)


def px(img):
    a = np.empty(SIZE * SIZE * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(SIZE, SIZE, 4)


ao, rough, contact = px(img_ao), px(img_rough), px(img_contact)
out = np.zeros((SIZE, SIZE, 4), dtype=np.float32)
out[..., 3] = 1
out[..., 0] = np.where(ao[..., 3] > 0, ao[..., 0], 1.0)
# dust settles where the light does not reach
out[..., 1] = np.clip(np.where(rough[..., 3] > 0, rough[..., 0], 0.5) + (1 - out[..., 0]) * 0.3, 0.04, 1)
mask = contact[..., 3] > 0
shadow = np.clip((1 - contact[..., 0]) * 1.1, 0, 1)
for ch in range(3):
    out[..., ch] = np.where(mask, shadow, out[..., ch])
final = bpy.data.images.new("hero_bake", SIZE, SIZE, alpha=False, is_data=True)
final.pixels.foreach_set(out.ravel())
final.filepath_raw = os.path.join(OUT, "hero_bake.jpg")
final.file_format = "JPEG"
final.save(quality=86)
# an uncompressed copy beside the build, for inspection only
if "--keep-png" in sys.argv:
    final.filepath_raw = os.path.join(OUT, "hero_bake.png"); final.file_format = "PNG"; final.save()

# ---------------------------------------------------------------- export
bpy.ops.object.select_all(action="DESELECT")
for ob in bake_obs:
    ob.data.materials.clear()
    ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "hero.glb"), export_format="GLB", use_selection=True, export_yup=True,
                          export_materials="NONE", export_normals=True, export_texcoords=True, export_apply=False,
                          export_animations=False, export_cameras=False, export_lights=False)
print("verts", {ob.name: len(ob.data.vertices) for ob in bake_obs})
print("done")
