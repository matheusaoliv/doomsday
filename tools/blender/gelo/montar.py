"""Gelo: placa de gelo com cristas de pressão, montanhas geladas ao fundo, estação polar para a escala.
As rachaduras que brilham são desenhadas no navegador (assets/js/chao.js). Comandos em README.md."""
import bpy, sys, math, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from chao_comum import material, caixa, pintar, chao_em, exportar

out = sys.argv[sys.argv.index("--") + 1]
placa, montes = bpy.data.objects["Placa"], bpy.data.objects["Montes"]
montes.location = (0, 6800, -60)

pintar(placa, lambda h, s: ((.5, .62, .74) if s < .25 else (.22, .32, .45)))          # gelo liso claro, cristas azuladas
pintar(montes, lambda h, s: ((.7, .76, .85) if s < .55 else (.12, .14, .19)), seed=3)  # neve no plano, rocha no paredão

bpy.ops.mesh.primitive_plane_add(size=16000, location=(0, 2000, 0.2))
piso = bpy.context.object; piso.name = "Piso"
piso.data.materials.append(material("Neve", (.42, .5, .6, 1), rug=1))

laranja = material("Estacao", (.55, .12, .03, 1), rug=.6)
metal = material("Metal", (.06, .06, .07, 1), rug=.4)
luz = material("Luz", (1, .2, .1, 1), emissao=8)
janela = material("Janela", (1, .8, .5, 1), emissao=5)

# estação: dois módulos de 9 m sobre pilotis, mastro de 24 m com luz vermelha no topo
ex, ey = 60.0, -260.0
for i, (dx, dy) in enumerate(((0, 0), (14, 6))):
    z = chao_em(placa, ex + dx, ey + dy)
    caixa(f"Modulo{i}", (ex + dx, ey + dy, z + 3.2), (9, 4, 3), laranja, rot=.3)
    caixa(f"Janela{i}", (ex + dx - 1.2, ey + dy - 2.05, z + 3.4), (2.4, .05, .7), janela, rot=.3)
    for px in (-3.5, 3.5):
        caixa(f"Piloti{i}{px}", (ex + dx + px * math.cos(.3), ey + dy + px * math.sin(.3), z + .9), (.3, .3, 1.8), metal)
mz = chao_em(placa, ex - 10, ey - 4)
caixa("Mastro", (ex - 10, ey - 4, mz + 12), (.4, .4, 24), metal)
caixa("Luz", (ex - 10, ey - 4, mz + 24.3), (.7, .7, .7), luz)
print("ESTACAO", ex, ey, round(mz, 2))
exportar(out, bpy.path.abspath("//gelo-montado.blend"))
