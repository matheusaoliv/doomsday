"""Deserto: dunas (heightmap da skill de terreno), mesas ao fundo, postes e uma caminhonete para a escala.
Ordem dos comandos em README.md."""
import bpy, sys, math, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from chao_comum import material, caixa, pintar, chao_em, exportar

out = sys.argv[sys.argv.index("--") + 1]
dunas, mesas = bpy.data.objects["Dunas"], bpy.data.objects["Mesas"]
mesas.location = (0, 4300, -40)                      # fundo, atrás das dunas

pintar(dunas, lambda h, s: ((.42, .25, .13) if s < .32 else (.27, .15, .08)))   # sotavento (íngreme) mais escuro
pintar(mesas, lambda h, s: ((.30, .13, .07) if s > .45 else (.38, .2, .1)), seed=2)

# chão liso até o horizonte: sem ele, entre o fim das dunas e as mesas aparece o céu
bpy.ops.mesh.primitive_plane_add(size=14000, location=(0, 2000, 0.3))
piso = bpy.context.object; piso.name = "Piso"
piso.data.materials.append(material("Areia", (.3, .17, .09, 1), rug=1))

madeira = material("Poste", (.05, .035, .025, 1))
lata = material("Carro", (.12, .11, .1, 1), rug=.5)
farol = material("Farol", (1, .75, .4, 1), emissao=6)

# linha de postes (10 m, a cada 45 m) cruzando as dunas perto da câmera, com dois fios
y0, topo = -330.0, []
for i in range(-7, 8):
    x = i * 45.0
    z = chao_em(dunas, x, y0)
    caixa(f"Poste{i}", (x, y0, z + 5), (.35, .35, 10), madeira)
    caixa(f"Trave{i}", (x, y0, z + 9.3), (2.6, .25, .25), madeira)
    topo.append((x, z + 9.4))
for (xa, za), (xb, zb) in zip(topo, topo[1:]):
    L, ang = math.hypot(xb - xa, zb - za), math.atan2(zb - za, xb - xa)
    for dy in (-1.1, 1.1):
        bpy.ops.mesh.primitive_cube_add(location=((xa + xb) / 2 + dy * 0, y0 + 0, (za + zb) / 2), rotation=(0, -ang, 0))
        f = bpy.context.object; f.scale = (L / 2, .04, .04); bpy.ops.object.transform_apply(scale=True)
        f.location.x += dy; f.data.materials.append(madeira)

# caminhonete (5 m) parada na estrada de terra, faróis acesos
cx, cy = -70.0, -300.0
cz = chao_em(dunas, cx, cy)
caixa("Carro", (cx, cy, cz + 1.0), (5, 2.1, 1.3), lata, rot=.25)
caixa("Cabine", (cx - .6, cy - .15, cz + 2.0), (2.2, 1.9, .9), lata, rot=.25)
for d in (-.7, .7):
    caixa("Farol", (cx + 2.45 * math.cos(.25) - d * math.sin(.25), cy + 2.45 * math.sin(.25) + d * math.cos(.25), cz + 1.1), (.1, .35, .2), farol, rot=.25)
print("CARRO", round(cx, 1), round(cy, 1), round(cz, 2))
exportar(out, bpy.path.abspath("//deserto-montado.blend"))
