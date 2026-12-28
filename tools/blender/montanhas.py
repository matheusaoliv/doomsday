"""Etapa 8: montanhas mais reais (protótipo no lago).
Pega o terreno de fundo (Picos), refaz a grade 2x mais fina mantendo o desenho dos cumes,
soma detalhe de rocha, roda erosão por gotas de chuva (abre sulcos e leques de pedra solta)
e pinta por altura, inclinação, sulcos e estratos. Exporta a cena inteira como antes.
Uso: blender -b tools/blender/lago/lago-montado.blend -P tools/blender/montanhas.py -- Picos saida.glb [neve]
"""
import bpy, sys, math, random
import numpy as np
from mathutils import noise, Vector

args = sys.argv[sys.argv.index("--") + 1:]
NOME, SAIDA = args[0], args[1]
NEVE = "neve" in args
# paleta por cena: lago (rocha cinza-marrom), deserto (arenito ocre com estratos fortes), gelo (rocha fria, neve mais baixa)
PAL = {"lago": ((.085, .074, .064), (.13, .115, .095), (.035, .045, .028), .3, .6),
       "deserto": ((.22, .11, .06), (.3, .19, .11), (.28, .18, .1), .8, .6),
       "gelo": ((.06, .065, .075), (.1, .105, .115), (.08, .085, .095), .3, .42)}
ROCHA, SOLTA, BAIXO, FORCA_ESTRATO, NEVE_LIM = PAL[next((a for a in args if a in PAL), "lago")]
RES = 257
random.seed(8); np.random.seed(8)

ob = bpy.data.objects[NOME]
me = ob.data
co = np.array([v.co[:] for v in me.vertices])
n0 = int(round(math.sqrt(len(co))))
xs, ys = np.unique(np.round(co[:, 0], 3)), np.unique(np.round(co[:, 1], 3))
assert len(xs) == n0 and len(ys) == n0, "esperava uma grade quadrada"
# altura antiga como imagem n0 x n0 (linha = y, coluna = x)
ordem = np.lexsort((co[:, 0], co[:, 1]))
h0 = co[ordem, 2].reshape(n0, n0)
x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]
cell = (x1 - x0) / (RES - 1)

# 1) mesma forma, grade mais fina (bilinear)
g = np.linspace(0, n0 - 1, RES)
i0 = np.floor(g).astype(int).clip(0, n0 - 2); f = g - i0
hr = h0[i0][:, i0] * (1 - f)[None, :] + h0[i0][:, i0 + 1] * f[None, :]
hr2 = h0[i0 + 1][:, i0] * (1 - f)[None, :] + h0[i0 + 1][:, i0 + 1] * f[None, :]
h = hr * (1 - f)[:, None] + hr2 * f[:, None]
hmin, hmax = h.min(), h.max()
alto = (h - hmin) / (hmax - hmin + 1e-9)

# 2) detalhe de rocha: cristas finas mais fortes nas partes altas (vale fica liso)
X = np.linspace(x0, x1, RES); Y = np.linspace(y0, y1, RES)
det = np.zeros_like(h)
for j in range(RES):
    for i in range(RES):
        p = Vector((X[i] / 140, Y[j] / 140, 0))
        w = Vector((noise.noise(p * .5 + Vector((3, 1, 0))), noise.noise(p * .5 + Vector((7, 5, 0))), 0)) * .8
        q = p + w
        r = 1 - abs(noise.noise(q)); r2 = 1 - abs(noise.noise(q * 2.3 + Vector((11, 0, 0))))
        det[j, i] = r * r * .65 + r2 * r2 * .35
h = h + (det - .45) * 38 * (.25 + .75 * alto)

# 3) erosão pela água que escorre (lei de incisão de rio): conta quanta chuva passa por cada ponto
#    descendo sempre para o vizinho mais baixo, e cava mais onde junta mais água e é mais íngreme
viz = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
h_antes = h.copy()
for volta in range(5):
    A = np.ones_like(h); alvo = {}
    ordem = np.argsort(-h, axis=None)
    S = np.zeros_like(h)
    for k in ordem:
        j, i = divmod(int(k), RES)
        if j in (0, RES - 1) or i in (0, RES - 1): continue
        melhor, mj, mi = 0.0, -1, -1
        for dj, di in viz:
            d = (h[j, i] - h[j + dj, i + di]) / (cell * (1.414 if dj and di else 1))
            if d > melhor: melhor, mj, mi = d, j + dj, i + di
        if mj >= 0:
            A[mj, mi] += A[j, i]; S[j, i] = melhor
    h -= np.clip(1.6 * np.sqrt(A) * np.minimum(S, 1.5), 0, 9)       # sulcos
    # o material desce e se espalha no pé das encostas (suaviza só onde é plano)
    sm = (np.roll(h, 1, 0) + np.roll(h, -1, 0) + np.roll(h, 1, 1) + np.roll(h, -1, 1)) / 4
    plano = np.clip(1 - S / .5, 0, 1)
    h = h * (1 - .35 * plano) + sm * .35 * plano
fluxo = A
dif = h - h_antes
print('EROSAO p1/p50/p99', *[round(float(np.percentile(dif, q)), 1) for q in (1, 50, 99)])
h = h_antes + np.clip(dif, -40, 10)
# erosão térmica leve: tira os picos de um só ponto que a chuva deixa
for _ in range(6):
    m = h.copy()
    for (oj, oi) in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        nb = np.roll(np.roll(h, oj, 0), oi, 1)
        d = h - nb - cell * .9
        m -= np.clip(d, 0, None) * .06
    h = m
# mantém a silhueta: mesma faixa de alturas de antes (a outra Terra aparece atrás dos cumes)
h = np.clip(h, hmin - 5, hmax)

# a borda do quadrado cortava as encostas no meio e deixava o céu aparecer embaixo (o "fantasma" sob a névoa):
# perto das bordas a serra desce até o pé, como uma serra de verdade que termina na planície
u = np.linspace(0, 1, RES)
pe = np.minimum.outer(np.minimum(u, 1 - u), np.minimum(u, 1 - u))      # distância até a borda mais perto (0 a .5)
desce = np.clip(pe / .14, 0, 1); desce = desce * desce * (3 - 2 * desce)
h = hmin + (h - hmin) * desce
# 4) nova malha
import bmesh
bm = bmesh.new()
vs = [bm.verts.new((X[i], Y[j], h[j, i])) for j in range(RES) for i in range(RES)]
for j in range(RES - 1):
    for i in range(RES - 1):
        a = j * RES + i
        bm.faces.new((vs[a], vs[a + 1], vs[a + RES + 1], vs[a + RES]))
bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
me.update()

# 5) cor: rocha com variação e estratos, pedra solta clara no pé das encostas, sulcos escuros, neve no alto
fl = np.log1p(fluxo); fl = fl / (fl.max() + 1e-9)
col = me.color_attributes.get("Col") or me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
for a in list(me.attributes):
    if a.name.startswith("ENV_"): me.attributes.remove(a)
me.update()
hn = (h - h.min()) / (h.max() - h.min())
cores = []
for k, v in enumerate(me.vertices):
    j, i = divmod(k, RES)
    inc = math.degrees(math.acos(max(-1, min(1, v.normal.z)))) / 90
    z = hn[j, i]
    var = noise.noise(Vector((X[i] / 60, Y[j] / 60, 0))) * .5 + .5
    estrato = .5 + .5 * math.sin(h[j, i] * .09 + noise.noise(Vector((X[i] / 300, Y[j] / 300, 1))) * 3)
    rocha = np.array(ROCHA) * (.75 + .5 * var) * (1 - FORCA_ESTRATO / 2 + FORCA_ESTRATO * estrato)
    solta = np.array(SOLTA)
    grama = np.array(BAIXO)
    c = rocha
    c = c * (1 - max(0, min(1, (.35 - inc) / .15)) * .5) + solta * max(0, min(1, (.35 - inc) / .15)) * .5   # menos inclinado: pedra solta
    if z < .25: c = c * (z / .25) + grama * (1 - z / .25) * (inc < .4)  + c * (1 - z / .25) * (inc >= .4)
    c = c * (1 - fl[j, i] * .45)                                     # sulcos escuros e úmidos
    if NEVE:
        lim = NEVE_LIM + noise.noise(Vector((X[i] / 200, Y[j] / 200, 2))) * .08
        nv = max(0, min(1, (z - lim) / .08)) * max(0, min(1, (.62 - inc) / .2))
        c = c * (1 - nv) + np.array((.6, .62, .66)) * nv
    cores.append((*c, 1))
for k, cc in enumerate(col.data): cc.color = cores[k]
print("PICOS", RES, "x", RES, "faces", len(me.polygons), "altura", round(float(h.min())), round(float(h.max())))

for o in bpy.data.objects:
    o.select_set(o.type == "MESH" and o.visible_get() and o.name != "Pinheiro")
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format="GLB", use_selection=True, export_apply=True,
                          export_attributes=False, export_vertex_color="ACTIVE", export_normals=True,
                          export_texcoords=False, export_materials="EXPORT", export_cameras=False, export_lights=False)
print("EXPORTADO", SAIDA)
