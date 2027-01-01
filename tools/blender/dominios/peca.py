# Etapa 11 (teste): uma peça de domínio feita no Blender, em cima da mesma célula de assets/js/montagem.js.
# Relevo por ruído no Blender (método do blender-environment-kits, levado da grade quadrada para a célula na esfera),
# sombra de contato assada pelo Cycles em cor por vértice (blender-texture-baking, sem imagem) e paredão até o núcleo.
# Uso: $BLENDER_EXE -b --factory-startup -P peca.py -- celulas.json <id> <nivel> saida.blend
# Depois: run_in_blender.py --blend saida.blend --tool export_asset -- --preset web --objects Peca --out X.glb
import bpy, bmesh, json, math, sys
from mathutils import Vector, noise

celulas, ID, NIVEL, SAIDA = sys.argv[sys.argv.index('--') + 1:][:4]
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
    h = .010 + .011 * perfil * amp + .002 * fbm(p, 40)
    c = mix(hexc(0x9a6428), hexc(0xe3b36c), perfil * .8 + fbm(p, 30, 5) * .3)
    return h, c

def limbo(p):           # fendas de lava: basalto escuro partido em placas, lava viva nas fendas, dois cones
    d, _ = noise.voronoi(p * 11 + Vector((fbm(p, 20), fbm(p, 20, 4), 0)) * .25, distance_metric='DISTANCE')
    fenda = 1 - ss(.0, .06, d[1] - d[0])
    h = .016 + .005 * fbm(p, 6, 0, 3) - fenda * .008
    for cx in (Vector((.42, -.55, -.72)), Vector((.5, -.62, -.6))):
        a = p.angle(cx.normalized()); h += .02 * max(0, 1 - a / .05) ** 2
    rocha = mix(hexc(0x231c1a), hexc(0x4a3a33), fbm(p, 35, 2))
    lava = mix(hexc(0xd8380c), hexc(0xffb347), fenda ** 3)
    return h, mix(rocha, lava, ss(.35, .8, fenda))

def doomgard(p):        # planalto de pedra em degraus, paredões entre os níveis, musgo em cima
    n = fbm(p, 4, 0, 3)
    k = n * 4; deg = math.floor(k) + ss(.8, 1, k - math.floor(k))
    h = .010 + deg * .011 + .001 * fbm(p, 40)
    c = mix(hexc(0x3a4640), hexc(0x6b8278), fbm(p, 24, 4) * .8)
    return h, c

RELEVO = {'greenland': greenland, 'limbo': limbo, 'doomgard': doomgard}[ID]

for o in list(bpy.data.objects): bpy.data.objects.remove(o)   # cena vazia (tira o cubo, a luz e a câmera)
tris = json.load(open(celulas))[str(NIVEL)][ID]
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
bm = bmesh.new(); bm.from_mesh(me); nb = sum(e.is_boundary for e in bm.edges); bm.free()
TOPO = min(ALVO, 4850 - 2 * nb)          # o paredão gasta 2 triângulos por aresta de borda
m = ob.modifiers.new('red', 'DECIMATE'); m.ratio = TOPO / len(me.polygons); m.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='red')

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
        if ID == 'doomgard':
            inc = 1 - abs(v.normal.normalized().dot(d))
            c = mix(c, hexc(0x262e2a), ss(.15, .45, inc))
    ca.data[v.index].color = (*c, 1)

# sombra de contato: AO do Cycles assada direto nos vértices (nenhuma imagem)
mat = bpy.data.materials.new('Dominio'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
ncor = nt.nodes.new('ShaderNodeVertexColor'); ncor.layer_name = 'Cor'
nt.links.new(ncor.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .9
me.materials.append(mat)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 64
sc.world = sc.world or bpy.data.worlds.new('W')
sc.render.bake.target = 'VERTEX_COLORS'
me.color_attributes.active_color = ao
sc.cycles.bake_type = 'AO'
bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
# junta: cor final = cor x sombra (forte nas fendas e ao pé dos paredões)
for i, v in enumerate(me.vertices):
    o = ao.data[i].color[0]; c = ca.data[i].color
    k = .35 + .65 * o
    ca.data[i].color = (c[0] * k, c[1] * k, c[2] * k, 1)
me.color_attributes.remove(ao)
me.color_attributes.active_color = me.color_attributes['Cor']
me.color_attributes.render_color_index = 0
for pl in me.polygons: pl.use_smooth = True   # vértices compartilhados; o site desenha facetado (flatShading) e não usa a normal
print('PECA', ID, NIVEL, 'triangulos', sum(len(p.vertices) - 2 for p in me.polygons))
bpy.ops.wm.save_as_mainfile(filepath=SAIDA)
