# Etapa 11 (teste): uma peça de domínio feita no Blender, em cima da mesma célula de assets/js/montagem.js.
# Relevo grande: mapa de altura da ferramenta terrain do blender-environment-kits (.raw de 16 bits), pousado na célula;
# por cima, o detalhe de cada domínio (dunas, fendas, musgo) por ruído.
# sombra de contato assada pelo Cycles em cor por vértice (blender-texture-baking, sem imagem) e paredão até o núcleo.
# Uso: $BLENDER_EXE -b --factory-startup -P peca.py -- celulas.json <id> <nivel> saida.blend relevo.raw
# Depois: run_in_blender.py --blend saida.blend --tool export_asset -- --preset web --objects Peca --out X.glb
import bpy, bmesh, json, math, struct, sys
from mathutils import Vector, noise

celulas, ID, NIVEL, SAIDA, RAW = sys.argv[sys.argv.index('--') + 1:][:5]
NIVEL = int(NIVEL)
ALVO = [1500, 3000, 4400][NIVEL]          # triângulos do topo; com o paredão fica abaixo de 5 mil
R = 1.0

def b3(v):            # three (x, y, z; Y para cima) -> Blender (x, -z, y); o GLB volta para Y para cima
    return Vector((v[0], -v[2], v[1]))

def fbm(p, f, o=0.0, oit=4):
    return noise.fractal(p * f + Vector((o, o * .7, o * .3)), 1.0, 2.1, oit, noise_basis='PERLIN_ORIGINAL') * .5 + .5

def hexc(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return Vector([x ** 2.2 for x in c])  # cor do site (sRGB) -> linear, como o three faz

def mix(a, b, t):
    t = max(0.0, min(1.0, t)); return a.lerp(b, t)

def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

# relevo e cor de cada domínio: devolve (altura, cor linear)
def greenland(p):       # dunas ocre: cristas longas viradas para o vento, barlavento suave e sotavento curto
    vento = Vector((.35, .2, .91)).normalized()
    s = p.dot(vento) * 260 + fbm(p, 9) * 7
    f = (s / (2 * math.pi)) % 1
    perfil = ss(0, .72, f) if f < .72 else 1 - ss(.72, 1, f)
    amp = .5 + .5 * fbm(p, 5, 3)
    h = .010 + .006 * macro(p) + .011 * perfil * amp + .002 * fbm(p, 40)
    c = mix(hexc(0x9a6428), hexc(0xe3b36c), perfil * .8 + fbm(p, 30, 5) * .3)
    return h, c

def limbo(p):           # fendas de lava: basalto escuro partido em placas, lava viva nas fendas, dois cones
    d, _ = noise.voronoi(p * 11 + Vector((fbm(p, 20), fbm(p, 20, 4), 0)) * .25, distance_metric='DISTANCE')
    fenda = 1 - ss(.0, .06, d[1] - d[0])
    h = .012 + .014 * macro(p) + .002 * fbm(p, 6, 0, 3) - fenda * .008
    for cx in (Vector((.42, -.55, -.72)), Vector((.5, -.62, -.6))):
        a = p.angle(cx.normalized()); h += .02 * max(0, 1 - a / .05) ** 2
    rocha = mix(hexc(0x231c1a), hexc(0x4a3a33), fbm(p, 35, 2))
    lava = mix(hexc(0xd8380c), hexc(0xffb347), fenda ** 3)
    return h, mix(rocha, lava, ss(.35, .8, fenda))

def doomgard(p):        # planalto de pedra em degraus, paredões entre os níveis, musgo em cima
    m = macro(p)                             # os degraus vêm do --terrace da ferramenta
    h = .010 + .042 * m + .001 * fbm(p, 40)
    c = mix(hexc(0x5a6a62), hexc(0x93ab9c), fbm(p, 24, 4) * .6 + m * .4)
    return h, c

# os outros domínios, pelo tipo de terreno do data/dominios.json (as mesmas famílias de TERRENO em montagem.js)
import os
D = next(x for x in json.load(open(os.path.join(os.path.dirname(__file__), '../../../data/dominios.json')))['dominios'] if x['id'] == ID)
NUM = D['numero_no_mapa'] or 0; O = NUM * 3.7; CLIMA = D.get('clima') or ''

def lat(p): return math.degrees(math.asin(max(-1, min(1, p.y))))
def neve(p, c):         # neve perto dos polos
    l = abs(lat(p)); return mix(c, hexc(0xdfe6ea), ss(48, 60, l + fbm(p, 9) * 8)) if l > 46 else c

PAL = [[0x4b6b2f, 0x7a7d34, 0x35553a], [0x8a6a32, 0xa58a45, 0x5e5a2c], [0x5a6b3a, 0x7c8a55, 0x44503a],
       [0x6a4f45, 0x8a7055, 0x4a3c36], [0x3d5f4a, 0x5d7f5a, 0x2c4a3e]]
def retalhos(p):        # lavouras: talhões irregulares com cerca viva escura; crateras na guerra, teias nos aranhas
    pal = [0x3f6a2a, 0x6f7a2e, 0x2f5a3a] if ID == 'doomstadt' else PAL[NUM % 5]
    d, cel = noise.voronoi(p * 38 + Vector((O, 0, 0)), distance_metric='DISTANCE')
    k = int(abs(cel[0].x * 7.31 + cel[0].y * 3.17 + cel[0].z * 5.13) * 10) % 3
    borda = 1 - ss(0, .05, d[1] - d[0])
    c = mix(hexc(pal[k]), hexc(0x1f2a18), borda * .7)
    h = .010 + .010 * macro(p) + .0015 * (k - 1) * (1 - borda)
    if 'guerra' in CLIMA:
        cr = ss(.6, .7, fbm(p, 30, O)); c = mix(c, hexc(0x1c1612), cr * .85); h -= cr * .004
    if 'aranha' in CLIMA and abs(math.sin((p.x + p.z) * 140) * math.sin(p.y * 140)) < .06: c = mix(c, hexc(0xd8d8d0), .7)
    return h, neve(p, c)

def _h2(i, j):          # sorteio fixo por quarteirão (mesma semente, mesma cidade)
    return (math.sin(i * 127.1 + j * 311.7 + NUM * 74.7) * 43758.5453) % 1

def cidade(p):          # quarteirões grandes, ruas escuras entre eles e centro mais alto: lê como cidade de longe
    u = p.dot(_eu) / math.sin(_raio) * 5; v = p.dot(_ev) / math.sin(_raio) * 5   # ~10 quarteirões de lado a lado
    iu, iv = math.floor(u), math.floor(v); fu, fv = u - iu, v - iv
    base = .010 + .002 * macro(p)
    if min(fu, 1 - fu, fv, 1 - fv) < .16:                       # rua
        return base, hexc(0x181b20)
    centro = 1 - ss(0, .85, _cen.angle(p) / _raio)
    lu, lv = (fu - .16) / .68 * 2, (fv - .16) / .68 * 2         # 4 lotes por quarteirão, com vão estreito entre eles
    if min(lu % 1, 1 - lu % 1, lv % 1, 1 - lv % 1) < .07:
        return base + .003, hexc(0x22262c)
    b = _h2(iu * 2 + math.floor(lu), iv * 2 + math.floor(lv))
    alt = .006 + .055 * b ** 1.6 * (.25 + .75 * centro)         # centro denso e alto, periferia baixa
    c = mix(hexc(0x3c4552), hexc(0x5c6676), b)                  # telhado claro: o quarteirão se destaca da rua
    c = mix(c, hexc(int(D['cor'][1:], 16)), .55 if b > .8 else .08)
    return base + alt, c

def ilhas(p):           # ilhas num mar raso
    n = fbm(p, 7, O) * .6 + macro(p) * .4; ilha = max(0, n - .5) / .5
    if ilha <= 0: return .006, mix(hexc(0x1d6f80), hexc(0x0c3a4a), .5 - n * .5)
    return .008 + ilha * .045, mix(hexc(0xb59e6a), hexc(0x5d6b4a), ss(.15, .4, ilha))

def canions(p):         # degraus vermelhos (o --terrace da ferramenta); fundo verde onde o clima é selva
    m = macro(p); h = .010 + .034 * m
    c = mix(hexc(0x6e2a1c), hexc(0xc0643a), m + fbm(p, 30, O) * .15)
    if 'selva' in CLIMA: c = mix(c, hexc(0x2f5a2a), 1 - ss(.15, .3, m))
    return h, c

def morta(p):           # terra morta: cinza esverdeado, rachado
    d, _ = noise.voronoi(p * 30 + Vector((O, 0, 0)), distance_metric='DISTANCE')
    r = 1 - ss(0, .04, d[1] - d[0])
    return .010 + .010 * macro(p) - r * .003, mix(mix(hexc(0x5d6358), hexc(0x8a9086), fbm(p, 20, O)), hexc(0x1e201c), r * .8)

def muralha(p):         # o Escudo: muralha alta de blocos de pedra
    q = [math.floor(x * 80) for x in p]; b = (math.sin(q[0] * 12.9 + q[1] * 78.2 + q[2] * 37.7) * 43758.5453) % 1
    return .045 + .008 * macro(p) + (.006 if b > .5 else 0), mix(hexc(0x8a8478), hexc(0x5a564e), b * .6 + fbm(p, 25) * .4)

FAMILIA = {'dunas ocre': greenland, 'fendas de lava': limbo, 'torres de vidro e neon': cidade, 'ilhas e mar': ilhas,
           'cânions vermelhos': canions, 'terra morta cinzenta': morta}
RELEVO = {'greenland': greenland, 'limbo': limbo, 'doomgard': doomgard, 'shield': muralha}.get(ID) or FAMILIA.get(D['visual'], retalhos)

for o in list(bpy.data.objects): bpy.data.objects.remove(o)   # cena vazia (tira o cubo, a luz e a câmera)
tris = json.load(open(celulas))[str(NIVEL)][ID]
# mapa de altura: 257x257, 16 bits little-endian, linha 0 = borda -Y; pousado no plano tangente do centro da célula
_raw = open(RAW, 'rb').read(); N = int(round((len(_raw) // 2) ** .5))
ALT = struct.unpack(f'<{N * N}H', _raw[:N * N * 2])
_cen = Vector((0, 0, 0))
for t in tris:
    for v in t: _cen += Vector(v)
_cen.normalize(); _eu = _cen.cross(Vector((0, 1, 0))).normalized(); _ev = _cen.cross(_eu)
_raio = max(_cen.angle(Vector(v)) for t in tris for v in t)
def macro(p):           # 0..1, bilinear
    x = (p.dot(_eu) / math.sin(_raio) * .5 + .5) * (N - 1); y = (p.dot(_ev) / math.sin(_raio) * .5 + .5) * (N - 1)
    x = min(max(x, 0), N - 1.001); y = min(max(y, 0), N - 1.001); i, j = int(x), int(y); fx, fy = x - i, y - j
    a = ALT[j * N + i] * (1 - fx) + ALT[j * N + i + 1] * fx; b = ALT[(j + 1) * N + i] * (1 - fx) + ALT[(j + 1) * N + i + 1] * fx
    return (a * (1 - fy) + b * fy) / 65535
bm = bmesh.new(); vs = {}
def vert(v):
    k = tuple(round(x, 6) for x in v)
    if k not in vs: vs[k] = bm.verts.new(b3(v))
    return vs[k]
for t in tris:
    try: bm.faces.new([vert(v) for v in t])
    except ValueError: pass
bm.normal_update()
# a célula vem com a face para fora da esfera: subdivide até passar do alvo, projeta na esfera, aplica o relevo
while len(bm.faces) < ALVO * 3:
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
for v in bm.verts:
    d = v.co.normalized(); v.co = d * R
me = bpy.data.meshes.new('Peca'); bm.to_mesh(me); bm.free()
ob = bpy.data.objects.new('Peca', me); bpy.context.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
for v in me.vertices:
    d = v.co.normalized(); p3 = Vector((d.x, d.z, -d.y))   # de volta ao sistema do site para o ruído
    h, _ = RELEVO(p3); v.co = d * (R + h)
# reduz ao alvo (as bordas ficam como estão para encaixar nos vizinhos)
# o paredão gasta 2 triângulos por aresta de borda; a borda também encolhe ao reduzir, então reduz em passos
topo = ALVO
for _ in range(5):
    m = ob.modifiers.new('red', 'DECIMATE'); m.ratio = min(1, topo / len(me.polygons)); m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='red')
    bm = bmesh.new(); bm.from_mesh(me); nb = sum(e.is_boundary for e in bm.edges); bm.free()
    if len(me.polygons) + 2 * nb <= 4700: break
    topo = max(len(me.polygons) * .5, 4650 - 2 * nb * .8)

# paredão: cada aresta de borda desce até 0,9 do raio, como em montagem.js
bm = bmesh.new(); bm.from_mesh(me)
borda = [e for e in bm.edges if e.is_boundary]
baixo, cima = {}, {}
for e in borda:
    for v in e.verts:
        if v not in baixo:
            baixo[v] = bm.verts.new(v.co.normalized() * R * .9)
            cima[v] = bm.verts.new(v.co.normalized() * (v.co.length - 1e-6))
parede = set()
for e in borda:
    a, b = e.verts; f = e.link_faces[0]
    # mantém a mesma ordem da face do topo, para a normal do paredão apontar para fora
    la = list(f.verts); ia = la.index(a)
    if la[(ia + 1) % len(la)] is not b: a, b = b, a
    for q in ([cima[b], cima[a], baixo[a]], [cima[b], baixo[a], baixo[b]]):
        parede.add(bm.faces.new(q))
bm.verts.index_update()
PAREDE = {v.index for v in list(baixo.values()) + list(cima.values())}
bm.to_mesh(me); bm.free()

# cor: relevo no topo, rocha escura no paredão; os paredões do doomgard escurecem pela inclinação
ca = me.color_attributes.new('Cor', 'FLOAT_COLOR', 'POINT')
ao = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT')
me.calc_loop_triangles() if hasattr(me, 'calc_loop_triangles') else None
pedra = hexc(0x2a1a14)
for v in me.vertices:
    d = v.co.normalized(); r = v.co.length
    if v.index in PAREDE:                   # paredão: rocha, mais clara em cima
        c = mix(pedra, hexc(0x4a3428), ss(R * .9, R, r))
    else:
        _, c = RELEVO(Vector((d.x, d.z, -d.y)))
        if RELEVO in (doomgard, canions, muralha, cidade):   # paredes verticais escuras, topo claro
            inc = 1 - abs(v.normal.normalized().dot(d))
            c = mix(c, hexc(0x262e2a), ss(.15, .45, inc))
    ca.data[v.index].color = (*c, 1)

# sombra de contato: AO do Cycles assada direto nos vértices (nenhuma imagem)
mat = bpy.data.materials.new('Dominio'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
ncor = nt.nodes.new('ShaderNodeVertexColor'); ncor.layer_name = 'Cor'
nt.links.new(ncor.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .9
me.materials.append(mat)
# lava: as faces das fendas vão para um material que emite luz (o brilho do site pega o que passa de 1)
if RELEVO is limbo:
    lava = bpy.data.materials.new('Lava'); lava.use_nodes = True
    lb = lava.node_tree.nodes['Principled BSDF']; lc = lava.node_tree.nodes.new('ShaderNodeVertexColor'); lc.layer_name = 'Cor'
    lava.node_tree.links.new(lc.outputs['Color'], lb.inputs['Base Color'])
    lb.inputs['Emission Color'].default_value = (1, .22, .04, 1); lb.inputs['Emission Strength'].default_value = 1.6
    me.materials.append(lava)
    quente = {v.index for v in me.vertices if v.index not in PAREDE and ca.data[v.index].color[0] > .2}
    for pl in me.polygons:
        if sum(i in quente for i in pl.vertices) >= 2: pl.material_index = 1
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 64
sc.world = sc.world or bpy.data.worlds.new('W')
sc.render.bake.target = 'VERTEX_COLORS'
me.color_attributes.active_color = ao
sc.cycles.bake_type = 'AO'
# OCLUSOR (opcional): forma de um objeto feito no site (o castelo da Doomstadt) entra só numa 2ª assada. A razão entre as duas
# assadas é a sombra que só ele faz; ela é reforçada (expoente) para o pé das muralhas assentar no chão. Depois é apagado.
bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
so = [ao.data[i].color[0] for i in range(len(me.vertices))]            # oclusão só do relevo
razao = [1.0] * len(so)
ocl = os.environ.get('OCLUSOR')
if ocl and os.path.exists(ocl):
    antes = set(bpy.data.objects)
    bpy.ops.wm.obj_import(filepath=ocl)   # OBJ em Y para cima (coordenadas do site); o importador converte para Z para cima
    oclusores = [o for o in bpy.data.objects if o not in antes]
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    razao = [max(.2, min(1, ao.data[i].color[0] / max(so[i], 1e-3))) ** 2.5 for i in range(len(so))]
    for o in oclusores: bpy.data.objects.remove(o, do_unlink=True)
# junta: cor final = cor x sombra (forte nas fendas e ao pé dos paredões) x sombra do oclusor
for i, v in enumerate(me.vertices):
    c = ca.data[i].color
    k = (.35 + .65 * so[i]) * razao[i]
    ca.data[i].color = (c[0] * k, c[1] * k, c[2] * k, 1)
me.color_attributes.remove(ao)
me.color_attributes.active_color = me.color_attributes['Cor']
me.color_attributes.render_color_index = 0
for pl in me.polygons: pl.use_smooth = True   # vértices compartilhados; o site desenha facetado (flatShading) e não usa a normal
print('PECA', ID, NIVEL, 'triangulos', sum(len(p.vertices) - 2 for p in me.polygons))
bpy.ops.wm.save_as_mainfile(filepath=SAIDA)
