"""
FOOTBALL ELITE 2027 — gerador do jogador 3D (Blender 5.x, rodando como módulo `bpy`).

Gera `assets/models/player.glb` contendo:
  * malha humana única (corpo via modificador Skin + Subdivision, cabeça, rosto,
    7 estilos de cabelo) com zonas de uniforme codificadas na cor de vértice
    (camisa, calção, meião, chuteira, pele, luva...) — o jogo pinta cada zona
    em tempo real, então 1 malha = 1 draw call por jogador;
  * esqueleto com 25 ossos e pesos de skinning calculados por distância;
  * 18 animações com keyframes (corrida, trote, caminhada, chute, passe,
    carrinho, desarme, cabeceio, comemorações, goleiro, arremesso, queda...).

Uso:  python3 tools/blender/build_player.py  [saida.glb]
"""
import math
import sys
import os

import bpy
import bmesh
from mathutils import Vector, Quaternion, Matrix

OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].endswith('.glb') else os.path.join(
    os.path.dirname(__file__), '..', '..', 'assets', 'models', 'player.glb')
FPS = 30

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS

# ---------------------------------------------------------------------------
# 1. Pontos-chave do corpo (Blender: Z para cima, personagem olha para -Y,
#    lado esquerdo do personagem = +X). Altura base 1,80 m.
# ---------------------------------------------------------------------------
J = {
    'pelvis': (0, 0.005, 0.965),
    'waist': (0, 0.0, 1.10),
    'chest': (0, -0.005, 1.27),
    'uchest': (0, 0.0, 1.40),
    'neck': (0, 0.0, 1.50),
    'neck2': (0, 0.0, 1.57),
}
for s, sx in (('L', 1), ('R', -1)):
    J[f'hip.{s}'] = (0.092 * sx, 0.0, 0.93)
    J[f'thighmid.{s}'] = (0.10 * sx, -0.008, 0.72)
    J[f'knee.{s}'] = (0.104 * sx, 0.0, 0.50)
    J[f'calf.{s}'] = (0.105 * sx, 0.022, 0.35)
    J[f'ankle.{s}'] = (0.106 * sx, 0.018, 0.095)
    J[f'ball.{s}'] = (0.11 * sx, -0.10, 0.042)
    J[f'toe.{s}'] = (0.112 * sx, -0.165, 0.040)
    J[f'shoulder.{s}'] = (0.19 * sx, 0.0, 1.425)
    J[f'elbow.{s}'] = (0.352 * sx, 0.012, 1.198)
    J[f'wrist.{s}'] = (0.505 * sx, -0.008, 0.998)
    J[f'hand.{s}'] = (0.552 * sx, -0.016, 0.938)

# ---------------------------------------------------------------------------
# 2. Corpo com modificador Skin (raios elípticos) + Subdivision
# ---------------------------------------------------------------------------
skin_nodes = [
    # nome, raio x, raio y
    ('pelvis', 0.150, 0.112),
    ('waist', 0.132, 0.098),
    ('chest', 0.160, 0.112),
    ('uchest', 0.168, 0.100),
    ('neck', 0.064, 0.064),
    ('neck2', 0.058, 0.06),
]
for s in ('L', 'R'):
    skin_nodes += [
        (f'hip.{s}', 0.086, 0.088),
        (f'thighmid.{s}', 0.076, 0.080),
        (f'knee.{s}', 0.054, 0.056),
        (f'calf.{s}', 0.058, 0.062),
        (f'ankle.{s}', 0.038, 0.042),
        (f'ball.{s}', 0.044, 0.030),
        (f'toe.{s}', 0.034, 0.024),
        (f'shoulder.{s}', 0.056, 0.056),
        (f'elbow.{s}', 0.040, 0.040),
        (f'wrist.{s}', 0.029, 0.026),
        (f'hand.{s}', 0.034, 0.022),
    ]
names = [n[0] for n in skin_nodes]
idx = {n: i for i, n in enumerate(names)}
edges = [('pelvis', 'waist'), ('waist', 'chest'), ('chest', 'uchest'), ('uchest', 'neck'), ('neck', 'neck2')]
for s in ('L', 'R'):
    edges += [('pelvis', f'hip.{s}'), (f'hip.{s}', f'thighmid.{s}'), (f'thighmid.{s}', f'knee.{s}'),
              (f'knee.{s}', f'calf.{s}'), (f'calf.{s}', f'ankle.{s}'), (f'ankle.{s}', f'ball.{s}'),
              (f'ball.{s}', f'toe.{s}'), ('uchest', f'shoulder.{s}'), (f'shoulder.{s}', f'elbow.{s}'),
              (f'elbow.{s}', f'wrist.{s}'), (f'wrist.{s}', f'hand.{s}')]

skel_mesh = bpy.data.meshes.new('skel')
skel_mesh.from_pydata([J[n] for n in names], [(idx[a], idx[b]) for a, b in edges], [])
skel_obj = bpy.data.objects.new('SkinBody', skel_mesh)
scene.collection.objects.link(skel_obj)
skin_mod = skel_obj.modifiers.new('Skin', 'SKIN')
skin_mod.branch_smoothing = 0.6
skin_mod.use_smooth_shade = True
for i, (n, rx, ry) in enumerate(skin_nodes):
    sv = skel_obj.data.skin_vertices[0].data[i]
    sv.radius = (rx, ry)
    sv.use_root = (n == 'pelvis')
sub = skel_obj.modifiers.new('Sub', 'SUBSURF')
sub.levels = 1
sub.render_levels = 1
deps = bpy.context.evaluated_depsgraph_get()
body_mesh = bpy.data.meshes.new_from_object(skel_obj.evaluated_get(deps))

# ---------------------------------------------------------------------------
# 3. Monta tudo num único BMesh, guardando zona (cor) e osso fixo por vértice
# ---------------------------------------------------------------------------
Z_SKIN, Z_SHIRT, Z_SHORTS, Z_SOCKS, Z_BOOTS, Z_HAIR, Z_EYES, Z_HANDS, Z_SOLE, Z_SLEEVE, Z_EYEWHITE = range(11)

bm = bmesh.new()
lay_fix = bm.verts.layers.int.new('fixbone')     # -1 = pesos por distância
lay_zone = bm.verts.layers.int.new('fixzone')    # -1 = zona automática
BONE_IDS = {}


def bone_id(name):
    if name not in BONE_IDS:
        BONE_IDS[name] = len(BONE_IDS)
    return BONE_IDS[name]


vmap = []
for v in body_mesh.vertices:
    bv = bm.verts.new(v.co)
    bv[lay_fix] = -1
    bv[lay_zone] = -1
    vmap.append(bv)
bm.verts.ensure_lookup_table()
for p in body_mesh.polygons:
    try:
        bm.faces.new([vmap[i] for i in p.vertices])
    except ValueError:
        pass


def add_part(create_fn, zone, fixbone=None, transform=None):
    """Cria uma primitiva no bmesh e marca zona/osso. Retorna os vértices."""
    before = set(bm.verts)
    create_fn()
    new = [v for v in bm.verts if v not in before]
    for v in new:
        if transform is not None:
            v.co = transform(v.co)
        v[lay_zone] = zone
        v[lay_fix] = bone_id(fixbone) if fixbone else -1
    return new


def ellipsoid(center, radii, segs=(16, 10), zone=Z_SKIN, fixbone='head', cut=None, deform=None):
    def mk():
        bmesh.ops.create_uvsphere(bm, u_segments=segs[0], v_segments=segs[1], radius=1.0)

    def tf(co):
        c = Vector((co.x * radii[0], co.y * radii[1], co.z * radii[2]))
        if deform:
            c = deform(c)
        return c + Vector(center)
    verts = add_part(mk, zone, fixbone, tf)
    if cut:
        # cut = (ponto, normal): remove o que estiver do lado da normal
        geom = list(set(verts) | {e for v in verts for e in v.link_edges} | {f for v in verts for f in v.link_faces})
        res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(cut[0]), plane_no=Vector(cut[1]), clear_outer=True)
        for g in res['geom_cut']:
            if isinstance(g, bmesh.types.BMVert):
                g[lay_zone] = zone
                g[lay_fix] = bone_id(fixbone) if fixbone else -1
    return verts


# --- Cabeça: crânio + mandíbula + nariz + orelhas -----------------------------
HEAD_C = (0.0, -0.008, 1.685)


def skull_deform(c):
    # achata a nuca levemente e afina o queixo
    if c.z < 0:
        c.x *= 1.0 + c.z * 0.9
    if c.y > 0.02:
        c.y *= 0.94
    return c


ellipsoid(HEAD_C, (0.090, 0.104, 0.118), (18, 12), Z_SKIN, 'head', deform=skull_deform)
ellipsoid((0.0, -0.040, 1.612), (0.060, 0.058, 0.050), (12, 8), Z_SKIN, 'head')            # mandíbula
ellipsoid((0.0, -0.108, 1.668), (0.016, 0.022, 0.028), (8, 6), Z_SKIN, 'head')             # nariz
for sx in (1, -1):
    ellipsoid((0.088 * sx, 0.0, 1.680), (0.014, 0.024, 0.032), (8, 6), Z_SKIN, 'head')    # orelhas
    ellipsoid((0.034 * sx, -0.094, 1.700), (0.017, 0.010, 0.010), (8, 6), Z_EYEWHITE, 'head')  # olho
    ellipsoid((0.034 * sx, -0.101, 1.700), (0.0085, 0.006, 0.0085), (8, 6), Z_EYES, 'head')    # pupila
    # sobrancelha
    def brow(sx=sx):
        bmesh.ops.create_cube(bm, size=1.0)
    add_part(brow, Z_HAIR, 'head', lambda co, sx=sx: Vector((co.x * 0.036 + 0.034 * sx, co.y * 0.010 - 0.097, co.z * 0.008 + 1.722)))

# --- Cabelos: cada estilo preso ao seu próprio osso (escala 0 = escondido) ----
HAIR_STYLES = ['curto', 'raspado', 'black', 'medio', 'moicano', 'coque', 'cacheado']
hc = Vector(HEAD_C)


def hair_cap(name, radii, offset=(0, 0.004, 0.006), cut_z=-0.01, front_cut=-0.05, segs=(18, 12)):
    c = (hc.x + offset[0], hc.y + offset[1], hc.z + offset[2])
    vs = ellipsoid(c, radii, segs, Z_HAIR, name,
                   cut=((0, 0, hc.z + cut_z), (0, 0, -1)))
    # corta a franja na testa (plano inclinado)
    geom = [v for v in bm.verts if v[lay_fix] == bone_id(name)]
    geom = list(set(geom) | {e for v in geom for e in v.link_edges} | {f for v in geom for f in v.link_faces})
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector((0, hc.y + front_cut, hc.z + 0.04)),
                           plane_no=Vector((0, -0.85, -0.55)).normalized(), clear_outer=True)
    return vs


hair_cap('hair_curto', (0.097, 0.110, 0.125))
hair_cap('hair_raspado', (0.0925, 0.1065, 0.1205), cut_z=0.0)
# black power
ellipsoid((hc.x, hc.y + 0.02, hc.z + 0.045), (0.128, 0.135, 0.125), (18, 12), Z_HAIR, 'hair_black',
          cut=((0, 0, hc.z - 0.015), (0, 0, -1)))
geom = [v for v in bm.verts if v[lay_fix] == bone_id('hair_black')]
geom = list(set(geom) | {e for v in geom for e in v.link_edges} | {f for v in geom for f in v.link_faces})
bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector((0, hc.y - 0.06, hc.z + 0.05)),
                       plane_no=Vector((0, -0.8, -0.6)).normalized(), clear_outer=True)
# médio (cobre nuca)
hair_cap('hair_medio', (0.100, 0.114, 0.128), cut_z=-0.075, front_cut=-0.045)
# moicano
ellipsoid((hc.x, hc.y + 0.01, hc.z + 0.07), (0.026, 0.105, 0.075), (10, 8), Z_HAIR, 'hair_moicano')
hair_cap('hair_moicano', (0.0915, 0.105, 0.119), cut_z=0.0)
# coque
hair_cap('hair_coque', (0.096, 0.109, 0.124))
ellipsoid((hc.x, hc.y + 0.105, hc.z + 0.075), (0.042, 0.040, 0.040), (10, 8), Z_HAIR, 'hair_coque')
# cacheado (vários tufos)
hair_cap('hair_cacheado', (0.100, 0.112, 0.127))
for i in range(9):
    a = i / 9 * math.tau
    ellipsoid((hc.x + math.cos(a) * 0.07, hc.y + math.sin(a) * 0.08 + 0.01, hc.z + 0.085 - abs(math.sin(a)) * 0.01),
              (0.034, 0.034, 0.03), (8, 6), Z_HAIR, 'hair_cacheado')

bm.verts.ensure_lookup_table()
bm.faces.ensure_lookup_table()

# ---------------------------------------------------------------------------
# 4. Esqueleto
# ---------------------------------------------------------------------------
BONES = [
    # nome, cabeça, cauda, pai
    ('hips', (0, 0, 0.93), (0, 0, 1.05), None),
    ('spine', (0, 0, 1.05), (0, 0, 1.25), 'hips'),
    ('chest', (0, 0, 1.25), (0, 0, 1.46), 'spine'),
    ('neck', (0, 0, 1.46), (0, 0, 1.575), 'chest'),
    ('head', (0, 0, 1.575), (0, 0, 1.80), 'neck'),
]
for s, sx in (('L', 1), ('R', -1)):
    BONES += [
        (f'shoulder.{s}', (0.035 * sx, 0, 1.415), J[f'shoulder.{s}'], 'chest'),
        (f'upperarm.{s}', J[f'shoulder.{s}'], J[f'elbow.{s}'], f'shoulder.{s}'),
        (f'forearm.{s}', J[f'elbow.{s}'], J[f'wrist.{s}'], f'upperarm.{s}'),
        (f'hand.{s}', J[f'wrist.{s}'], (J[f'hand.{s}'][0] + 0.02 * sx, J[f'hand.{s}'][1], J[f'hand.{s}'][2] - 0.03), f'forearm.{s}'),
        (f'thigh.{s}', J[f'hip.{s}'], J[f'knee.{s}'], 'hips'),
        (f'shin.{s}', J[f'knee.{s}'], J[f'ankle.{s}'], f'thigh.{s}'),
        (f'foot.{s}', J[f'ankle.{s}'], J[f'toe.{s}'], f'shin.{s}'),
    ]
for hs in HAIR_STYLES:
    BONES.append((f'hair_{hs}', (0, -0.01, 1.66), (0, -0.01, 1.72), 'head'))

arm_data = bpy.data.armatures.new('Rig')
arm_obj = bpy.data.objects.new('PlayerRig', arm_data)
scene.collection.objects.link(arm_obj)
bpy.context.view_layer.objects.active = arm_obj
arm_obj.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
ebs = {}
for name, h, t, parent in BONES:
    eb = arm_data.edit_bones.new(name)
    eb.head = Vector(h)
    eb.tail = Vector(t)
    eb.roll = 0.0
    if parent:
        eb.parent = ebs[parent]
        eb.use_connect = False
    ebs[name] = eb
bpy.ops.object.mode_set(mode='OBJECT')

DEFORM = [b[0] for b in BONES if not b[0].startswith('hair_')]
SEG = {b[0]: (Vector(b[1]), Vector(b[2])) for b in BONES}


def seg_dist(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return (p - (a + ab * t)).length, t


def dist_weights(p):
    cands = []
    for bn in DEFORM:
        if p.x > 0.025 and bn.endswith('.R'):
            continue
        if p.x < -0.025 and bn.endswith('.L'):
            continue
        d, _ = seg_dist(p, *SEG[bn])
        cands.append((1.0 / (d + 0.012) ** 4, bn))
    cands.sort(reverse=True)
    top = cands[:3]
    s = sum(w for w, _ in top)
    return [(bn, w / s) for w, bn in top if w / s > 0.02]


# ---------------------------------------------------------------------------
# 5. Cortes horizontais para separar bem as zonas do uniforme
# ---------------------------------------------------------------------------
body_geom_verts = [v for v in bm.verts if v[lay_fix] == -1]


def bisect_body(co, no, filt=None):
    vs = [v for v in bm.verts if v[lay_fix] == -1 and (filt is None or filt(v.co))]
    geom = list(set(vs) | {e for v in vs for e in v.link_edges if all(x[lay_fix] == -1 for x in e.verts)}
                | {f for v in vs for f in v.link_faces})
    res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(co), plane_no=Vector(no))
    for g in res['geom_cut']:
        if isinstance(g, bmesh.types.BMVert):
            g[lay_fix] = -1
            g[lay_zone] = -1


SHIRT_HEM, SHORTS_HEM, SOCK_TOP, BOOT_TOP, SOLE_TOP, COLLAR = 0.925, 0.645, 0.462, 0.118, 0.026, 1.478
bisect_body((0, 0, SHIRT_HEM), (0, 0, 1), lambda c: abs(c.x) < 0.3)
bisect_body((0, 0, SHORTS_HEM), (0, 0, 1))
bisect_body((0, 0, SOCK_TOP), (0, 0, 1))
bisect_body((0, 0, BOOT_TOP), (0, 0, 1))
bisect_body((0, 0, SOLE_TOP), (0, 0, 1))
bisect_body((0, 0, COLLAR), (0, 0, 1), lambda c: abs(c.x) < 0.12)
SLEEVE_T = 0.56
for s, sx in (('L', 1), ('R', -1)):
    a, b = SEG[f'upperarm.{s}']
    bisect_body(a + (b - a) * SLEEVE_T, (b - a).normalized(), lambda c, sx=sx: c.x * sx > 0.17)

bm.verts.ensure_lookup_table()
bm.faces.ensure_lookup_table()


def body_zone(p, weights):
    dom = max(weights, key=lambda x: x[1])[0]
    if dom in ('hips', 'spine', 'chest'):
        return Z_SHIRT if p.z >= SHIRT_HEM else Z_SHORTS
    if dom == 'neck':
        return Z_SHIRT if p.z < COLLAR else Z_SKIN
    if dom == 'head':
        return Z_SKIN
    if dom.startswith('shoulder'):
        return Z_SHIRT
    if dom.startswith('upperarm'):
        _, t = seg_dist(p, *SEG[dom])
        return Z_SHIRT if t < SLEEVE_T else Z_SLEEVE
    if dom.startswith('forearm'):
        return Z_SLEEVE
    if dom.startswith('hand'):
        return Z_HANDS
    if p.z < SOLE_TOP:
        return Z_SOLE
    if p.z < BOOT_TOP:
        return Z_BOOTS
    if p.z < SOCK_TOP:
        return Z_SOCKS
    if p.z < SHORTS_HEM:
        return Z_SKIN
    return Z_SHORTS


# ---------------------------------------------------------------------------
# 6. Malha final + grupos de vértices + cor (zona) por canto de face
# ---------------------------------------------------------------------------
mesh = bpy.data.meshes.new('PlayerMesh')
bm.to_mesh(mesh)
mesh.update()
obj = bpy.data.objects.new('Player', mesh)
scene.collection.objects.link(obj)
for p in mesh.polygons:
    p.use_smooth = True

bm2 = bmesh.new()
bm2.from_mesh(mesh)
bm2.verts.ensure_lookup_table()
fixl = bm2.verts.layers.int.get('fixbone')
zonel = bm2.verts.layers.int.get('fixzone')
inv_bone = {v: k for k, v in BONE_IDS.items()}

vgroups = {b[0]: obj.vertex_groups.new(name=b[0]) for b in BONES}
vert_w = {}
for v in bm2.verts:
    fb = v[fixl]
    if fb >= 0:
        w = [(inv_bone[fb], 1.0)]
    else:
        w = dist_weights(v.co)
    vert_w[v.index] = w
    for bn, ww in w:
        vgroups[bn].add([v.index], ww, 'REPLACE')

col = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
for p in mesh.polygons:
    vs = [bm2.verts[i] for i in p.vertices]
    fixed = [v[zonel] for v in vs if v[zonel] >= 0]
    if fixed:
        z = max(set(fixed), key=fixed.count)
    else:
        c = sum((v.co for v in vs), Vector()) / len(vs)
        acc = {}
        for v in vs:
            for bn, ww in vert_w[v.index]:
                acc[bn] = acc.get(bn, 0) + ww
        z = body_zone(c, list(acc.items()))
    rgb = (z / 15.0, 0.0, 0.0, 1.0)
    for li in p.loop_indices:
        col.data[li].color = rgb
mesh.color_attributes.active_color = col
mesh.color_attributes.render_color_index = 0
bm2.free()

mat = bpy.data.materials.new('Kit')
mesh.materials.append(mat)

obj.parent = arm_obj
mod = obj.modifiers.new('Armature', 'ARMATURE')
mod.object = arm_obj

# --- LOD leve para celulares: cópia decimada (mantém grupos de vértices e zonas)
low_src = bpy.data.objects.new('PlayerLowSrc', mesh.copy())
scene.collection.objects.link(low_src)
dec = low_src.modifiers.new('Dec', 'DECIMATE')
dec.ratio = 0.32
dec.use_collapse_triangulate = True
deps = bpy.context.evaluated_depsgraph_get()
low_mesh = bpy.data.meshes.new_from_object(low_src.evaluated_get(deps), preserve_all_data_layers=True, depsgraph=deps)
low_mesh.name = 'PlayerLowMesh'
bpy.data.objects.remove(low_src, do_unlink=True)
low = bpy.data.objects.new('PlayerLow', low_mesh)
scene.collection.objects.link(low)
for vg in obj.vertex_groups:
    if vg.name not in low.vertex_groups:
        low.vertex_groups.new(name=vg.name)
low.parent = arm_obj
lm = low.modifiers.new('Armature', 'ARMATURE')
lm.object = arm_obj
if low_mesh.color_attributes:
    low_mesh.color_attributes.active_color = low_mesh.color_attributes[0]
for p in low_mesh.polygons:
    p.use_smooth = True
print('LOD tris~', sum(len(p.vertices) - 2 for p in low_mesh.polygons), 'groups', len(low.vertex_groups))

print('vertices:', len(mesh.vertices), 'faces:', len(mesh.polygons),
      'tris~', sum(len(p.vertices) - 2 for p in mesh.polygons))

# ---------------------------------------------------------------------------
# 7. Animações por keyframes
#    Rotações definidas em eixos do "mundo do personagem" e convertidas para o
#    espaço local de cada osso:  q_local = R_rest⁻¹ · q_mundo · R_rest
#    X = lateral (esquerda), -Y = frente, Z = cima.
#    Pernas/braços (apontando p/ baixo): ângulo NEGATIVO em X = para frente.
#    Coluna/cabeça (apontando p/ cima): ângulo POSITIVO em X = inclinar p/ frente.
# ---------------------------------------------------------------------------
REST = {pb.name: pb.bone.matrix_local.to_quaternion() for pb in arm_obj.pose.bones}
REST_M = {pb.name: pb.bone.matrix_local.to_3x3() for pb in arm_obj.pose.bones}
AX = {'x': Vector((1, 0, 0)), 'y': Vector((0, 1, 0)), 'z': Vector((0, 0, 1))}
R = math.radians


def qw(*rots):
    """rots: ('x', graus), ('z', graus)... aplicados em ordem (mundo)."""
    q = Quaternion()
    for ax, deg in rots:
        # convenção das poses: em Y, positivo*lado = abrir membro (abdução)
        q = Quaternion(AX[ax], R(-deg if ax == 'y' else deg)) @ q
    return q


def to_local(bone, q_world):
    r = REST[bone]
    return r.inverted() @ q_world @ r


def side(s):
    return 1 if s == 'L' else -1


def sm(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def env(t, a, b, c, d):
    """Envelope trapezoidal suave: 0 antes de a, sobe até b, mantém até c, desce até d."""
    if t <= a or t >= d:
        return 0.0
    if t < b:
        return sm((t - a) / (b - a))
    if t <= c:
        return 1.0
    return 1.0 - sm((t - c) / (d - c))


def lerp(a, b, t):
    return a + (b - a) * t


def keyframes(t_list):
    """t_list[i] -> dict pose"""
    return t_list


def pose_base(arm_down=0.0):
    """Pose neutra: braços relaxados junto ao corpo (a partir do A-pose)."""
    p = {}
    for s in ('L', 'R'):
        sd = side(s)
        p[f'upperarm.{s}'] = [('y', -30 * sd + arm_down * sd)]
        p[f'forearm.{s}'] = [('x', -12)]
    return p


def add(p, bone, *rots):
    p.setdefault(bone, [])
    p[bone] = p[bone] + list(rots)


def gait_pose(ph, stride, lift, lean, arm, bounce, knee_extra=0.0, elbow=70):
    """Ciclo de corrida/caminhada. ph em [0,1) ; perna L à frente em ph=0."""
    p = pose_base()
    loc = {}
    for s in ('L', 'R'):
        sd = side(s)
        phs = ph if s == 'L' else (ph + 0.5) % 1.0
        sw = math.cos(phs * math.tau)              # +1 = perna à frente
        # joelho dobra durante a recuperação (perna atrás subindo)
        rec = max(0.0, math.sin(phs * math.tau))   # fase de balanço
        hip = -stride * sw
        knee = 8 + lift * rec + knee_extra * (0.5 + 0.5 * sw)
        add(p, f'thigh.{s}', ('x', hip - lift * 0.35 * rec))
        add(p, f'shin.{s}', ('x', knee))
        add(p, f'foot.{s}', ('x', -6 + 18 * max(0, -sw) - 10 * rec))
        # braço oposto à perna
        add(p, f'upperarm.{s}', ('x', arm * sw))
        p[f'forearm.{s}'] = [('x', -elbow - 10 * max(0, sw))]
    add(p, 'spine', ('x', lean * 0.55), ('z', 7 * math.cos(ph * math.tau) * (stride / 40)))
    add(p, 'chest', ('x', lean * 0.45), ('z', -11 * math.cos(ph * math.tau) * (stride / 40)))
    add(p, 'hips', ('z', 8 * math.cos(ph * math.tau) * (stride / 40)))
    add(p, 'neck', ('x', -lean * 0.4))
    add(p, 'head', ('x', -lean * 0.3))
    loc['hips'] = Vector((0, 0, -0.03 - bounce * (0.5 + 0.5 * math.cos(ph * math.tau * 2))))
    return p, loc


ACTIONS = []


def make_action(name, frames, fn, loop=True):
    """fn(t) -> (pose_dict, loc_dict). t em [0,1]. Para loops o último quadro = primeiro."""
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm_obj.animation_data_create()
    arm_obj.animation_data.action = act
    for f in range(frames + 1):
        t = f / frames
        pose, loc = fn(t % 1.0 if loop else t)
        for pb in arm_obj.pose.bones:
            if pb.name.startswith('hair_'):
                continue
            q = qw(*pose.get(pb.name, []))
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = to_local(pb.name, q)
            pb.keyframe_insert('rotation_quaternion', frame=f + 1, group=pb.name)
            if pb.name == 'hips':
                wl = loc.get('hips', Vector())
                pb.location = REST_M['hips'].inverted() @ wl
                pb.keyframe_insert('location', frame=f + 1, group=pb.name)
    ACTIONS.append(act)
    return act


# --- Locomoção ---------------------------------------------------------------
def idle_pose(t):
    b = math.sin(t * math.tau)
    p = pose_base(arm_down=-2)
    add(p, 'thigh.L', ('x', -4), ('y', 4))
    add(p, 'thigh.R', ('x', 3), ('y', -3))
    add(p, 'shin.L', ('x', 7))
    add(p, 'shin.R', ('x', 5))
    add(p, 'spine', ('x', 2 + b * 1.2))
    add(p, 'chest', ('x', b * 1.5))
    add(p, 'head', ('x', -2), ('z', 6 * math.sin(t * math.tau)))
    for s in ('L', 'R'):
        add(p, f'upperarm.{s}', ('x', -3 + b * 2))
    return p, {'hips': Vector((0, 0, -0.012 + b * 0.004))}


make_action('idle', 60, idle_pose)
make_action('walk', 30, lambda t: gait_pose(t, stride=24, lift=28, lean=3, arm=20, bounce=0.012, elbow=25))
make_action('jog', 21, lambda t: gait_pose(t, stride=34, lift=70, lean=9, arm=34, bounce=0.03, elbow=75))
make_action('sprint', 18, lambda t: gait_pose(t, stride=46, lift=100, lean=17, arm=52, bounce=0.04, elbow=85))


def dribble_pose(t):
    p, loc = gait_pose(t, stride=28, lift=62, lean=13, arm=30, bounce=0.03, elbow=70)
    add(p, 'neck', ('x', 10))
    add(p, 'head', ('x', 12))
    return p, loc


make_action('dribble', 21, dribble_pose)


def jockey_pose(t):
    # marcação lateral: base baixa, passos curtos
    b = math.sin(t * math.tau)
    p = pose_base()
    for s in ('L', 'R'):
        sd = side(s)
        add(p, f'thigh.{s}', ('x', -28), ('y', 8 * sd + 4 * b * sd))
        add(p, f'shin.{s}', ('x', 42))
        add(p, f'foot.{s}', ('x', -12))
        add(p, f'upperarm.{s}', ('x', -18), ('y', 12 * sd))
        p[f'forearm.{s}'] = [('x', -55)]
    add(p, 'spine', ('x', 18))
    add(p, 'chest', ('x', 6))
    add(p, 'head', ('x', -16))
    return p, {'hips': Vector((0, 0.03, -0.11 + 0.012 * abs(b)))}


make_action('jockey', 24, jockey_pose)

# --- Ações com bola ----------------------------------------------------------


def kick_pose(t, power=1.0):
    """Chute com a perna direita. Contato ~ t=0.32."""
    p = pose_base()
    back = env(t, 0.0, 0.2, 0.22, 0.32)        # perna para trás
    swing = env(t, 0.22, 0.34, 0.45, 0.85)     # perna para frente
    plant = env(t, 0.0, 0.15, 0.6, 0.95)
    add(p, 'thigh.R', ('x', 38 * back * power - 78 * swing * power))
    add(p, 'shin.R', ('x', 95 * back * power + 10 * swing))
    add(p, 'foot.R', ('x', 25 * swing))
    add(p, 'thigh.L', ('x', -14 * plant), ('y', 6 * plant))
    add(p, 'shin.L', ('x', 26 * plant))
    add(p, 'spine', ('x', 4 - 12 * swing * power + 8 * back), ('z', -14 * back + 18 * swing))
    add(p, 'chest', ('z', -10 * back + 12 * swing))
    add(p, 'upperarm.L', ('x', -30 * swing), ('y', 55 * plant * power))
    add(p, 'upperarm.R', ('x', 20 * swing), ('y', -40 * plant * power))
    add(p, 'head', ('x', 14 * plant))
    return p, {'hips': Vector((0, 0, -0.05 * plant))}


make_action('kick', 30, lambda t: kick_pose(t, 1.0), loop=False)


def pass_pose(t):
    """Passe de chapa (parte interna do pé direito). Contato ~ t=0.3."""
    p = pose_base()
    back = env(t, 0.0, 0.18, 0.2, 0.3)
    swing = env(t, 0.2, 0.32, 0.45, 0.9)
    plant = env(t, 0.0, 0.12, 0.6, 0.95)
    add(p, 'thigh.R', ('x', 22 * back - 40 * swing), ('z', 35 * swing), ('y', -8 * swing))
    add(p, 'shin.R', ('x', 40 * back + 12 * swing))
    add(p, 'thigh.L', ('x', -8 * plant))
    add(p, 'shin.L', ('x', 18 * plant))
    add(p, 'spine', ('x', 6 * plant), ('z', 10 * swing))
    add(p, 'upperarm.L', ('y', 28 * plant))
    add(p, 'upperarm.R', ('y', -22 * plant))
    add(p, 'head', ('x', 10 * plant))
    return p, {'hips': Vector((0, 0, -0.035 * plant))}


make_action('pass', 22, pass_pose, loop=False)


def slide_pose(t):
    """Carrinho: cai de lado e estica a perna esquerda. Duração 1,2 s."""
    p = pose_base()
    d = env(t, 0.0, 0.22, 0.62, 1.0)
    add(p, 'hips', ('y', -62 * d), ('x', 0))
    add(p, 'thigh.L', ('x', -80 * d))
    add(p, 'shin.L', ('x', 6 * d))
    add(p, 'thigh.R', ('x', -40 * d), ('y', -10 * d))
    add(p, 'shin.R', ('x', 85 * d))
    add(p, 'spine', ('x', 10 * d), ('y', 20 * d))
    add(p, 'upperarm.R', ('y', -70 * d), ('x', 20 * d))
    add(p, 'upperarm.L', ('y', 50 * d), ('x', -40 * d))
    add(p, 'head', ('y', 25 * d), ('x', 15 * d))
    return p, {'hips': Vector((0, 0.05 * d, -0.62 * d))}


make_action('slide', 36, slide_pose, loop=False)


def tackle_pose(t):
    """Desarme em pé: avança a perna direita esticada."""
    p = pose_base()
    d = env(t, 0.0, 0.3, 0.55, 1.0)
    add(p, 'thigh.R', ('x', -55 * d), ('z', 25 * d))
    add(p, 'shin.R', ('x', 10 * d))
    add(p, 'foot.R', ('x', 20 * d))
    add(p, 'thigh.L', ('x', 18 * d))
    add(p, 'shin.L', ('x', 45 * d))
    add(p, 'spine', ('x', -6 * d), ('z', 14 * d))
    add(p, 'upperarm.L', ('y', 45 * d), ('x', -20 * d))
    add(p, 'upperarm.R', ('y', -30 * d))
    return p, {'hips': Vector((0, 0, -0.2 * d))}


make_action('tackle', 24, tackle_pose, loop=False)


def header_pose(t):
    """Cabeceio com salto: impulso, sobe, golpe de cabeça (t≈0.5), aterrissa."""
    p = pose_base()
    crouch = env(t, 0.0, 0.12, 0.14, 0.26)
    air = env(t, 0.14, 0.32, 0.62, 0.85)
    hit = env(t, 0.38, 0.5, 0.52, 0.7)
    land = env(t, 0.78, 0.86, 0.9, 1.0)
    for s in ('L', 'R'):
        add(p, f'thigh.{s}', ('x', -40 * crouch - 25 * air - 30 * land))
        add(p, f'shin.{s}', ('x', 70 * crouch + 50 * air + 55 * land))
        add(p, f'upperarm.{s}', ('x', -60 * air), ('y', 35 * air * side(s)))
        p[f'forearm.{s}'] = [('x', -50 * air - 12)]
    add(p, 'spine', ('x', 12 * crouch - 20 * air * (1 - hit) + 22 * hit))
    add(p, 'neck', ('x', -15 * air + 30 * hit))
    add(p, 'head', ('x', -10 * air + 25 * hit))
    h = math.sin(min(1, max(0, (t - 0.16) / 0.66)) * math.pi) * 0.55 if 0.16 < t < 0.82 else 0
    return p, {'hips': Vector((0, 0, -0.16 * crouch - 0.12 * land + h))}


make_action('header', 36, header_pose, loop=False)


def celebrate_pose(t):
    """Comemoração: pulos com socos no ar."""
    p = pose_base()
    b = math.sin(t * math.tau * 2)
    j = max(0, b)
    for s in ('L', 'R'):
        sd = side(s)
        add(p, f'thigh.{s}', ('x', -20 * (1 - j)))
        add(p, f'shin.{s}', ('x', 35 * (1 - j) + 10))
        add(p, f'upperarm.{s}', ('y', (115 + 25 * b) * sd), ('x', -10))
        p[f'forearm.{s}'] = [('x', -30 - 50 * (1 - j))]
    add(p, 'spine', ('x', -12))
    add(p, 'head', ('x', -25))
    return p, {'hips': Vector((0, 0, -0.08 * (1 - j) + 0.25 * j))}


make_action('celebrate', 40, celebrate_pose)


def airplane_pose(t):
    """Comemoração 'aviãozinho': braços abertos inclinando o corpo."""
    p = pose_base()
    b = math.sin(t * math.tau)
    ph, loc = gait_pose(t * 2 % 1, stride=26, lift=50, lean=6, arm=0, bounce=0.02, elbow=10)
    p.update({k: v for k, v in ph.items() if k.startswith(('thigh', 'shin', 'foot'))})
    for s in ('L', 'R'):
        sd = side(s)
        p[f'upperarm.{s}'] = [('y', 75 * sd)]
        p[f'forearm.{s}'] = [('x', -5)]
    add(p, 'spine', ('y', 18 * b), ('x', -6))
    add(p, 'chest', ('y', 10 * b))
    add(p, 'head', ('x', -18), ('y', -10 * b))
    return p, loc


make_action('celebrate2', 40, airplane_pose)


def fall_pose(t):
    """Queda após falta: tropeça, cai de frente, fica no chão e levanta."""
    p = pose_base()
    fall = env(t, 0.0, 0.25, 0.62, 0.92)
    add(p, 'hips', ('x', 78 * fall))
    add(p, 'spine', ('x', 8 * fall))
    for s in ('L', 'R'):
        sd = side(s)
        add(p, f'thigh.{s}', ('x', -6 * fall), ('y', 6 * sd * fall))
        add(p, f'shin.{s}', ('x', 20 * fall))
        add(p, f'upperarm.{s}', ('x', -95 * fall), ('y', 25 * sd * fall))
        p[f'forearm.{s}'] = [('x', -30 * fall - 10)]
    add(p, 'head', ('x', -45 * fall))
    return p, {'hips': Vector((0, -0.1 * fall, -0.78 * fall))}


make_action('fall', 66, fall_pose, loop=False)


def stepover_pose(t):
    """Pedalada: perna direita circula por cima da bola, corpo ginga."""
    p, loc = gait_pose(0.25, stride=10, lift=20, lean=10, arm=10, bounce=0.0, elbow=60)
    a = math.sin(t * math.pi)
    s2 = math.sin(t * math.tau)
    add(p, 'thigh.R', ('x', -35 * a), ('z', -40 * s2))
    add(p, 'shin.R', ('x', 50 * a))
    add(p, 'hips', ('z', 25 * s2))
    add(p, 'spine', ('y', -14 * s2))
    add(p, 'upperarm.L', ('y', 40 * a))
    add(p, 'upperarm.R', ('y', -35 * a))
    return p, {'hips': Vector((0, 0, -0.07 * a))}


make_action('stepover', 20, stepover_pose, loop=False)


def throw_pose(t):
    """Arremesso lateral / reposição com as mãos (bola sai em t≈0.55)."""
    p = pose_base()
    up = env(t, 0.0, 0.3, 0.4, 0.55)
    fwd = env(t, 0.4, 0.58, 0.7, 1.0)
    for s in ('L', 'R'):
        add(p, f'upperarm.{s}', ('x', -150 * up - 100 * fwd), ('y', 20 * side(s) * up))
        p[f'forearm.{s}'] = [('x', -70 * up - 20 * fwd)]
    add(p, 'spine', ('x', -18 * up + 22 * fwd))
    add(p, 'chest', ('x', -10 * up + 10 * fwd))
    add(p, 'thigh.L', ('x', -20))
    add(p, 'shin.L', ('x', 15))
    add(p, 'thigh.R', ('x', 15))
    return p, {'hips': Vector((0, 0, -0.04))}


make_action('throw', 30, throw_pose, loop=False)

# --- Goleiro -----------------------------------------------------------------


def gk_ready_pose(t):
    b = math.sin(t * math.tau * 2)
    p = pose_base()
    for s in ('L', 'R'):
        sd = side(s)
        add(p, f'thigh.{s}', ('x', -30), ('y', 10 * sd))
        add(p, f'shin.{s}', ('x', 48))
        add(p, f'foot.{s}', ('x', -15))
        add(p, f'upperarm.{s}', ('x', -38), ('y', 20 * sd))
        p[f'forearm.{s}'] = [('x', -45), ('z', -15 * sd)]
    add(p, 'spine', ('x', 20))
    add(p, 'chest', ('x', 4))
    add(p, 'head', ('x', -20))
    return p, {'hips': Vector((0, 0.03, -0.13 + 0.01 * b))}


make_action('gk_ready', 30, gk_ready_pose)


def gk_dive(t, sd, high=0.0):
    """Mergulho para o lado sd (+1 = esquerda do goleiro). Corpo gira para a horizontal."""
    p = pose_base()
    push = env(t, 0.0, 0.1, 0.12, 0.25)
    fly = env(t, 0.1, 0.32, 0.6, 0.85)
    ground = env(t, 0.6, 0.85, 1.0, 1.01)
    roll = 72 * fly + 80 * ground
    add(p, 'hips', ('y', -roll * sd))
    for s in ('L', 'R'):
        ss = side(s)
        add(p, f'upperarm.{s}', ('y', (150 * fly + 120 * ground) * ss), ('x', -15 * fly))
        p[f'forearm.{s}'] = [('x', -10)]
        add(p, f'thigh.{s}', ('x', -30 * push - 10 * fly), ('y', 8 * ss * fly))
        add(p, f'shin.{s}', ('x', 50 * push + 20 * fly))
    add(p, 'spine', ('y', -10 * sd * fly))
    add(p, 'head', ('y', -15 * sd * fly))
    h = math.sin(min(1, max(0, (t - 0.08) / 0.62)) * math.pi) * (0.35 + 0.5 * high) if 0.08 < t < 0.7 else 0
    lat = sm((t - 0.05) / 0.6) * 0.0
    return p, {'hips': Vector((lat, 0, -0.18 * push - 0.62 * ground + h - 0.25 * fly * (1 - high)))}


make_action('gk_dive_L', 36, lambda t: gk_dive(t, 1), loop=False)
make_action('gk_dive_R', 36, lambda t: gk_dive(t, -1), loop=False)
make_action('gk_dive_high_L', 36, lambda t: gk_dive(t, 1, 1.0), loop=False)
make_action('gk_dive_high_R', 36, lambda t: gk_dive(t, -1, 1.0), loop=False)


def gk_catch_pose(t):
    """Encaixa a bola no peito."""
    p = pose_base()
    d = env(t, 0.0, 0.25, 0.75, 1.0)
    for s in ('L', 'R'):
        sd = side(s)
        add(p, f'upperarm.{s}', ('x', -70 * d), ('y', 15 * sd * d), ('z', -25 * sd * d))
        p[f'forearm.{s}'] = [('x', -100 * d - 10), ('z', -30 * sd * d)]
        add(p, f'thigh.{s}', ('x', -18 * d))
        add(p, f'shin.{s}', ('x', 28 * d))
    add(p, 'spine', ('x', 18 * d))
    add(p, 'head', ('x', 10 * d))
    return p, {'hips': Vector((0, 0, -0.07 * d))}


make_action('gk_catch', 24, gk_catch_pose, loop=False)

# ---------------------------------------------------------------------------
# 8. Exportação glTF binária
# ---------------------------------------------------------------------------
arm_obj.animation_data.action = None
for pb in arm_obj.pose.bones:
    pb.rotation_quaternion = Quaternion()
    pb.location = Vector()
bpy.data.objects.remove(skel_obj, do_unlink=True)
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.abspath(OUT),
    export_format='GLB',
    export_yup=True,
    export_skins=True,
    export_animations=True,
    export_animation_mode='ACTIONS',
    export_force_sampling=True,
    export_optimize_animation_size=True,
    export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,
    export_texcoords=False,
    export_normals=True,
    export_materials='EXPORT',
    export_def_bones=False,
    export_reset_pose_bones=True,
    export_rest_position_armature=True,
    export_anim_slide_to_zero=True,
)
print('exportado:', os.path.abspath(OUT), os.path.getsize(OUT), 'bytes;', len(ACTIONS), 'animações')
