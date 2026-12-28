"""Etapa 9 (teste): mesma cidade, mais real. Igual a montar.py e mais: calçada com meio-fio em cada quarteirão e na avenida,
faixas pintadas, faixas de pedestre, semáforos, térreo com vitrine e marquise, cornija no alto e caixas e caixas d'água nos telhados.
Uso: blender -b tools/blender/cidade/cidade.blend -P tools/blender/cidade/montar9.py -- saida.glb

Cidade: quarteirões com prédios em volumes (base, torre e recuo), topos quebrados, avenida com carros parados e postes.
As janelas acesas e as marcas de queimado são desenhadas no navegador (assets/js/chao.js). Comandos em README.md."""
import bpy, bmesh, sys, math, os, random
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from chao_comum import material, caixa, pintar, exportar

out = sys.argv[sys.argv.index("--") + 1]
rnd = random.Random(8)
morros = bpy.data.objects["Morros"]
morros.location = (0, 5200, -30)
pintar(morros, lambda h, s: (.06, .05, .05))

BLOCO, RUA = 70.0, 18.0
bm = bmesh.new()
bv = bmesh.new()      # vitrines do térreo (material próprio)
bx = bmesh.new()      # calçadas, meio-fio, cornijas, marquises e telhados
quebrados = 0

def caixa_bm(b, cx, cy, cz, w, d, h, rz=0.0):
    bmesh.ops.create_cube(b, size=1.0, matrix=Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((w, d, h, 1)))



def volume(cx, cy, w, d, h, z0=0.0, quebra=0.0):
    """Caixa w x d x h; quebra > 0 abaixa cantos do topo ao acaso (topo partido)."""
    r = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((cx, cy, z0 + h / 2)) @ Matrix.Diagonal((w, d, h, 1)))
    bm.normal_update()
    fundo = {f for v in r["verts"] for f in v.link_faces if f.normal.z < -.9}
    bmesh.ops.delete(bm, geom=list(fundo), context="FACES_ONLY")   # fundo nunca aparece
    if not quebra and h > 6 and cy < 15 * 88:                                # só perto: longe a cornija não aparece e pesa
        caixa_bm(bx, cx, cy, z0 + h + .25, w + .7, d + .7, .5)                # cornija: o topo não termina numa aresta seca
    if quebra:
        for v in r["verts"]:
            if v.co.z > z0 + h * .99:
                v.co.z -= rnd.random() * quebra * h


for gx in range(-10, 11):
    for gy in range(-4, 36):
        x, y = gx * (BLOCO + RUA), gy * (BLOCO + RUA)
        if abs(x) < 30:                                     # a avenida principal passa aqui
            continue
        centro = math.exp(-((x / 520) ** 2 + ((y - 900) / 900) ** 2))
        if gy > 22 and rnd.random() < .45:                  # longe, mais esparso
            continue
        perto = gy <= 14
        if perto:   # calçada do quarteirão (70 m + 3 m de cada lado) com meio-fio de 15 cm
            caixa_bm(bx, x, y, .08, BLOCO + 6, BLOCO + 6, .16)
        for _ in range(rnd.choice((1, 1, 2, 3))):
            w, d = rnd.uniform(18, 34), rnd.uniform(18, 34)
            px, py = x + rnd.uniform(-BLOCO / 2 + w / 2, BLOCO / 2 - w / 2), y + rnd.uniform(-BLOCO / 2 + d / 2, BLOCO / 2 - d / 2)
            h = 12 + rnd.random() * 30 + centro * rnd.uniform(40, 170)
            q = rnd.uniform(.12, .35) if (h > 50 and rnd.random() < .3) else 0.0
            quebrados += q > 0
            hb = rnd.uniform(6, 11)                                      # alturas diferentes: telhados vizinhos não ficam no mesmo plano (QA: z-fighting)
            volume(px, py, w + 6, d + 6, min(h, hb))                    # base
            if perto:
                caixa_bm(bv, px, py, 2.0, w + 6.12, d + 6.12, 3.4)          # térreo: vitrine/porta de vidro escuro
                caixa_bm(bx, px, py, 4.05, w + 8.4, d + 8.4, .22)           # marquise sobre a calçada
            if h > hb:
                volume(px, py, w, d, h - hb, hb, q if h < 70 else 0)     # torre
            if h > 70:
                volume(px, py, w * .65, d * .65, h * .25, h, q)          # recuo no alto
            if perto and not q:   # máquinas e caixa d'água no telhado
                topo = h + (h * .25 if h > 70 else 0) + .5
                for _ in range(rnd.randint(1, 3)):
                    caixa_bm(bx, px + rnd.uniform(-w / 4, w / 4), py + rnd.uniform(-d / 4, d / 4), topo + 1, rnd.uniform(2, 4), rnd.uniform(2, 4), 2)
                if rnd.random() < .5:
                    bmesh.ops.create_cone(bx, cap_ends=True, segments=8, radius1=2, radius2=2, depth=3.2,
                                          matrix=Matrix.Translation((px + rnd.uniform(-w / 4, w / 4), py + rnd.uniform(-d / 4, d / 4), topo + 3.4)))

me = bpy.data.meshes.new("Predios")
bm.to_mesh(me); bm.free()
predios = bpy.data.objects.new("Predios", me)
bpy.context.scene.collection.objects.link(predios)
predios.data.materials.append(material("Predio", (.09, .085, .08, 1), rug=.85))
for nome, b, mt in (("Vitrines", bv, material("Vitrine", (.02, .025, .03, 1), rug=.15)), ("Detalhes", bx, material("Calcada", (.11, .105, .1, 1), rug=.95))):
    m2 = bpy.data.meshes.new(nome); b.to_mesh(m2); b.free()
    o2 = bpy.data.objects.new(nome, m2); bpy.context.scene.collection.objects.link(o2); m2.materials.append(mt)

bpy.ops.mesh.primitive_plane_add(size=16000, location=(0, 2000, 0))
bpy.context.object.name = "Chao"; bpy.context.object.data.materials.append(material("Chao", (.03, .028, .026, 1), rug=1))
caixa("Avenida", (0, 1200, .05), (26, 3600, .1), material("Rua", (.012, .012, .014, 1), rug=.7))
# calçadas da avenida com meio-fio, faixas pintadas e faixas de pedestre nos cruzamentos
calc = bpy.data.materials["Calcada"]
for sx in (-1, 1):
    caixa(f"CalcAv{sx}", (sx * 16.5, 1200, .09), (7, 3600, .18), calc)
tinta = material("Faixa", (.55, .53, .48, 1), rug=.8)
amarela = material("FaixaAm", (.6, .42, .08, 1), rug=.8)
bf = bmesh.new()
for i in range(400):                                    # tracejadas a cada 9 m e a dupla amarela no meio
    yy = -400 + i * 9
    for sx in (-6.5, 6.5):
        caixa_bm(bf, sx, yy, .11, .15, 3, .02)
ba = bmesh.new()
for sx in (-.2, .2):
    caixa_bm(ba, sx, 1200, .11, .12, 3600, .02)
for gy in range(-4, 15):                                # faixa de pedestre em cada rua transversal
    yy = gy * (BLOCO + RUA) + BLOCO / 2 + RUA / 2
    for k in range(12):
        caixa_bm(bf, -11.5 + k * 2.1, yy, .115, .6, 4, .02)
for nome, b, mt in (("Faixas", bf, tinta), ("FaixaAmarela", ba, amarela)):
    m3 = bpy.data.meshes.new(nome); b.to_mesh(m3); b.free()
    o3 = bpy.data.objects.new(nome, m3); bpy.context.scene.collection.objects.link(o3); m3.materials.append(mt)
# semáforos nos cruzamentos perto da câmera (o vermelho aceso: a cidade parou)
verm = material("Sinal", (1, .08, .04, 1), emissao=8)
for gy in range(-4, 6):
    yy = gy * (BLOCO + RUA) + BLOCO / 2 + RUA / 2 - 3
    for sx in (-1, 1):
        caixa(f"SinalPoste{gy}{sx}", (sx * 14.2, yy, 2.6), (.18, .18, 5.2), poste := material("Poste", (.05, .05, .055, 1)))
        caixa(f"SinalCaixa{gy}{sx}", (sx * 14.2, yy - .2, 5.0), (.45, .3, 1.2), poste)
        caixa(f"SinalLuz{gy}{sx}", (sx * 14.2, yy - .37, 5.35), (.28, .05, .28), verm)

# escala: carros parados tortos na avenida e postes de 9 m a cada 30 m
lata = material("Carro", (.1, .1, .11, 1), rug=.4)
farol = material("Farol", (1, .8, .55, 1), emissao=5)
for i in range(26):
    cy = -320 + i * 13 + rnd.uniform(-3, 3)
    cx = rnd.choice((-7, -3.5, 3.5, 7)) + rnd.uniform(-.8, .8)
    rot = math.pi / 2 + rnd.uniform(-.35, .35)
    caixa(f"Carro{i}", (cx, cy, .75), (4.5, 1.9, 1.3), lata, rot=rot)
    if rnd.random() < .5:
        caixa(f"Farol{i}", (cx - 2.27 * math.cos(rot), cy - 2.27 * math.sin(rot), .8), (.08, 1.4, .25), farol, rot=rot)
poste, lampada = material("Poste", (.05, .05, .055, 1)), material("Lampada", (1, .7, .4, 1), emissao=10)
for i in range(30):
    for sx in (-14, 14):
        y = -340 + i * 30
        caixa(f"Poste{i}{sx}", (sx, y, 4.5), (.25, .25, 9), poste)
        caixa(f"Lamp{i}{sx}", (sx * .9, y, 9), (1.4, .5, .25), lampada)
print("PREDIOS", len(me.polygons), "QUEBRADOS", quebrados)
exportar(out)   # não salva o .blend: a cena original fica como está
