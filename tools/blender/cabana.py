"""Etapa 8: cabana de troncos no lugar da caixa (mesmo lugar e mesma janela acesa virada para a câmera).
Troncos que se cruzam nos cantos, base de pedra, oitões de tábua, telhado com beiral, chaminé de pedra,
porta e varanda do lado do lago. Salva numa cópia: blender -b lago-montado.blend -P cabana.py -- copia.blend
"""
import bpy, bmesh, sys, math, random
from mathutils import Vector

saida = sys.argv[sys.argv.index("--") + 1]
random.seed(5)
velha = bpy.data.objects["Cabana"]
ws = [velha.matrix_world @ v.co for v in velha.data.vertices]
cx, cy = sum(v.x for v in ws) / len(ws), sum(v.y for v in ws) / len(ws)
cz = min(v.z for v in ws)
for n in ("Cabana", "Telhado", "Janela"):
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)

def mat(nome, cor, rug=.85, emis=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Roughness"].default_value = rug
    if emis:
        b.inputs["Emission Color"].default_value = (*cor, 1); b.inputs["Emission Strength"].default_value = emis
    return m

M_TRONCO = mat("Cabana", (.13, .075, .04))
M_TELHA = mat("TelhadoCabana", (.045, .04, .038), .9)
M_PEDRA = mat("Pedra", (.11, .105, .1), .95)
M_TABUA = mat("Tabua", (.09, .055, .032))
M_JANELA = mat("Janela", (1, .6, .25), .5, 6)

partes = {}   # material -> lista de objetos para juntar
def add(o, m):
    o.data.materials.clear(); o.data.materials.append(m); partes.setdefault(m.name, []).append(o)

def tronco(a, b, r):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    add(o, M_TRONCO)

def bloco(loc, dim, m, rot=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot))
    o = bpy.context.object; o.scale = dim; add(o, m); return o

W, D, BASE, H, R = 6.0, 4.6, .45, 2.7, .16   # largura (x), fundo (y), base de pedra, altura das paredes, raio do tronco
x0, x1, y0, y1 = cx - W / 2, cx + W / 2, cy - D / 2, cy + D / 2
bloco((cx, cy, cz + BASE / 2 - .1), (W + .3, D + .3, BASE + .2), M_PEDRA)
z, k = cz + BASE + R, 0
while z < cz + H:
    sob = .28   # os troncos passam do canto e se cruzam
    if k % 2 == 0:
        for y in (y0, y1): tronco((x0 - sob, y, z), (x1 + sob, y, z), R * random.uniform(.92, 1.08))
    else:
        for x in (x0, x1): tronco((x, y0 - sob, z + R * .5), (x, y1 + sob, z + R * .5), R * random.uniform(.92, 1.08))
    z += R * 1.75; k += 1
topo = z
# oitões de tábua e telhado de duas águas (cumeeira no sentido x), beiral de 0,6 m
ang, beiral = math.radians(34), .6
alt = (D / 2) * math.tan(ang)
for x in (x0, x1):
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in ((x, y0, topo), (x, y1, topo), (x, cy, topo + alt))]
    bm.faces.new(vs); me = bpy.data.meshes.new("oitao"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("oitao", me); bpy.context.collection.objects.link(o)
    o.modifiers.new("e", "SOLIDIFY").thickness = .12; add(o, M_TABUA)
meia = (D / 2 + beiral) / math.cos(ang)
for lado in (-1, 1):
    yc = cy + lado * (D / 4 + beiral / 2) * 1.0
    zc = topo + alt / 2 - (beiral / 2) * math.tan(ang) - .05   # apoiado nos troncos, sem fresta
    o = bloco((cx, yc, zc), (W + 2 * beiral, meia, .16), M_TELHA)
    o.rotation_euler = (lado * ang, 0, 0)
    # telhas em fileiras: ripas finas sobre a placa
    for i in range(7):
        t = (i + .5) / 7 - .5
        yy = yc + lado * t * meia * math.cos(ang); zz = zc - t * meia * math.sin(ang) + .1
        r = bloco((cx, yy, zz), (W + 2 * beiral, .06, .05), M_TELHA); r.rotation_euler = (lado * ang, 0, 0)
bloco((cx, cy, topo + alt + .2), (W + 2 * beiral, .22, .14), M_TABUA)   # cumeeira
# chaminé de pedra na ponta oeste, atravessando o telhado
bloco((x0 + .7, cy + .9, topo + alt * .6), (.75, .75, alt + 1.9), M_PEDRA)
# porta e janela do lado do lago (sul, -y) e a janela acesa a leste (+x), virada para a câmera
bloco((cx - 1.2, y0 - .14, cz + BASE + 1.0), (.95, .1, 2.0), M_TABUA)
for (loc, dim) in (((cx + 1.2, y0 - .15, cz + BASE + 1.3), (1.0, .06, .8)), ((x1 + .17, cy, cz + BASE + 1.3), (.06, 1.1, .9))):
    j = bloco(loc, dim, M_JANELA)
    f = bloco(loc, (dim[0] + .16 if dim[0] > .1 else .1, dim[1] + .16 if dim[1] > .1 else .1, dim[2] + .16), M_TABUA)
    f.location = (loc[0] + (.03 if dim[1] > .1 else 0), loc[1] - (.03 if dim[0] > .1 else 0), loc[2])
# varanda: deck de tábuas na frente sul, 2 postes e cobertura simples
for i in range(9):
    bloco((cx - W / 2 + .35 + i * (W - .7) / 8, y0 - 1.0, cz + BASE - .05), ((W - .7) / 9 - .03, 1.7, .08), M_TABUA)
for x in (x0 + .3, x1 - .3):
    tronco((x, y0 - 1.75, cz + BASE), (x, y0 - 1.75, cz + BASE + 2.2), .09)
o = bloco((cx, y0 - 1.0, cz + BASE + 2.35), (W, 1.9, .1), M_TELHA); o.rotation_euler = (-math.radians(10), 0, 0)
# lenha empilhada encostada na parede leste
for i in range(10):
    tronco((x1 + .35, cy - 1.6 + (i % 5) * .22, cz + BASE + .12 + (i // 5) * .2), (x1 + 1.0, cy - 1.6 + (i % 5) * .22, cz + BASE + .12 + (i // 5) * .2), .1)

# junta por material (poucas malhas) e aplica os modificadores
bpy.ops.object.select_all(action="DESELECT")
for nome, obs in partes.items():
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.join()
    j = bpy.context.object; j.name = nome; bpy.ops.object.shade_flat()
    bpy.ops.object.select_all(action="DESELECT")
print("CABANA_NOVA", round(cx, 1), round(cy, 1), round(cz, 2), {n: len(bpy.data.objects[n].data.polygons) for n in partes})
bpy.ops.wm.save_as_mainfile(filepath=saida, copy=True)
