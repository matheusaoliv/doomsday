# Míssil das cenas no chão (deserto e gelo): arte própria, leve, cor por face (sem textura).
# Uso: blender -b --factory-startup -P tools/blender/missil/missil.py -- saida.blend
# Medidas em metros, Z para cima; a base do bocal fica na origem e a ponta em Z = 24.
import bpy, bmesh, math, sys
from mathutils import Vector

SAIDA = sys.argv[sys.argv.index('--') + 1]
LADOS = 14   # de longe o corpo vira um traço: 14 lados bastam para a luz rolar sem facetar

def hexc(h): return ((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255, 1)
BRANCO, CINZA, ESCURO, BOCAL, VERMELHO = hexc(0xdcd8cc), hexc(0x9a968c), hexc(0x24262a), hexc(0x3a3430), hexc(0x8a2a1c)

# perfil (z, raio, cor da faixa acima deste anel). Anéis repetidos no mesmo z fazem a troca de cor ficar seca.
PERFIL = [
    (0.0, .78, BOCAL), (.35, .70, BOCAL), (.9, .48, ESCURO),          # sino do bocal e garganta
    (1.1, .98, ESCURO), (1.5, 1.0, BRANCO),                            # saia do primeiro estágio
    (9.6, 1.0, ESCURO), (10.4, 1.0, ESCURO),                           # anel entre estágios (escuro)
    (10.6, .93, BRANCO), (13.0, .93, 'xadrez'), (14.2, .93, BRANCO),   # segundo estágio com faixa de rolagem
    (17.2, .93, CINZA), (17.5, .95, CINZA),                            # junta da carenagem
    (19.0, .90, BRANCO), (20.8, .74, BRANCO), (22.3, .46, VERMELHO), (23.4, .16, ESCURO), (24.0, 0., None)]

bm = bmesh.new(); cor_face = {}
aneis = []
for z, r, _ in PERFIL:
    aneis.append([bm.verts.new((r * math.cos(2 * math.pi * k / LADOS), r * math.sin(2 * math.pi * k / LADOS), z)) if r > 0 else None for k in range(LADOS)])
for i in range(len(PERFIL) - 1):
    c = PERFIL[i][2]; a, b = aneis[i], aneis[i + 1]
    for k in range(LADOS):
        k2 = (k + 1) % LADOS
        vs = [a[k], a[k2], b[k2], b[k]] if b[0] is not None else [a[k], a[k2], bm.verts.new((0, 0, PERFIL[i + 1][0]))]
        if b[0] is None and k: vs[2] = ponta
        if b[0] is None and not k: ponta = vs[2]
        f = bm.faces.new(vs)
        cor_face[f] = (ESCURO if k % 2 == (k // (LADOS // 2)) % 2 else BRANCO) if c == 'xadrez' else c   # meia volta clara, meia escura, em gomos
# tampa do bocal (de dentro, escura)
base = bm.faces.new(list(reversed(aneis[0]))); cor_face[base] = ESCURO

# aletas: quatro placas em trapézio na saia, com espessura (de longe é o que diz "foguete")
def aleta(ang):
    d, n = Vector((math.cos(ang), math.sin(ang), 0)), Vector((-math.sin(ang), math.cos(ang), 0))
    e = .07; pts = [(.95, 1.2), (2.15, .7), (2.15, 2.0), (.95, 3.9)]   # (raio, z): borda de fuga rente ao bocal, de ataque inclinada
    frente = [bm.verts.new(d * r + n * e + Vector((0, 0, z))) for r, z in pts]
    tras = [bm.verts.new(d * r - n * e + Vector((0, 0, z))) for r, z in pts]
    fs = [bm.faces.new(frente), bm.faces.new(list(reversed(tras)))]
    for j in range(4):
        j2 = (j + 1) % 4; fs.append(bm.faces.new([frente[j2], frente[j], tras[j], tras[j2]]))
    for f in fs: cor_face[f] = ESCURO
for q in range(4): aleta(math.pi / 4 + q * math.pi / 2)

bmesh.ops.recalc_face_normals(bm, faces=list(cor_face))
me = bpy.data.meshes.new('Missil'); ordem = list(bm.faces)
bm.to_mesh(me); bm.free()
ca = me.color_attributes.new('Cor', 'FLOAT_COLOR', 'CORNER')
for p, f in zip(me.polygons, ordem):
    for li in p.loop_indices: ca.data[li].color = cor_face[f]
me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0
ob = bpy.data.objects.new('Missil', me); bpy.context.collection.objects.link(ob)
mat = bpy.data.materials.new('Missil'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Cor'
nt.links.new(at.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .55; bsdf.inputs['Metallic'].default_value = .1
me.materials.append(mat)
print('MISSIL triangulos', sum(len(p.vertices) - 2 for p in me.polygons), 'altura', round(max(v.co.z for v in me.vertices), 2))
bpy.ops.wm.save_as_mainfile(filepath=SAIDA)
