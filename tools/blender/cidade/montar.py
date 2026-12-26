"""Cidade: quarteirões com prédios em volumes (base, torre e recuo), topos quebrados, avenida com carros parados e postes.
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
quebrados = 0


def volume(cx, cy, w, d, h, z0=0.0, quebra=0.0):
    """Caixa w x d x h; quebra > 0 abaixa cantos do topo ao acaso (topo partido)."""
    r = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((cx, cy, z0 + h / 2)) @ Matrix.Diagonal((w, d, h, 1)))
    bm.normal_update()
    fundo = {f for v in r["verts"] for f in v.link_faces if f.normal.z < -.9}
    bmesh.ops.delete(bm, geom=list(fundo), context="FACES_ONLY")   # fundo nunca aparece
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
        for _ in range(rnd.choice((1, 1, 2, 3))):
            w, d = rnd.uniform(18, 34), rnd.uniform(18, 34)
            px, py = x + rnd.uniform(-BLOCO / 2 + w / 2, BLOCO / 2 - w / 2), y + rnd.uniform(-BLOCO / 2 + d / 2, BLOCO / 2 - d / 2)
            h = 12 + rnd.random() * 30 + centro * rnd.uniform(40, 170)
            q = rnd.uniform(.12, .35) if (h > 50 and rnd.random() < .3) else 0.0
            quebrados += q > 0
            hb = rnd.uniform(6, 11)                                      # alturas diferentes: telhados vizinhos não ficam no mesmo plano (QA: z-fighting)
            volume(px, py, w + 6, d + 6, min(h, hb))                    # base
            if h > hb:
                volume(px, py, w, d, h - hb, hb, q if h < 70 else 0)     # torre
            if h > 70:
                volume(px, py, w * .65, d * .65, h * .25, h, q)          # recuo no alto

me = bpy.data.meshes.new("Predios")
bm.to_mesh(me); bm.free()
predios = bpy.data.objects.new("Predios", me)
bpy.context.scene.collection.objects.link(predios)
predios.data.materials.append(material("Predio", (.09, .085, .08, 1), rug=.85))

bpy.ops.mesh.primitive_plane_add(size=16000, location=(0, 2000, 0))
bpy.context.object.name = "Chao"; bpy.context.object.data.materials.append(material("Chao", (.03, .028, .026, 1), rug=1))
caixa("Avenida", (0, 1200, .05), (26, 3600, .1), material("Rua", (.012, .012, .014, 1), rug=.7))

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
exportar(out, bpy.path.abspath("//cidade-montado.blend"))
