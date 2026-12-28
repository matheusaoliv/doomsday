"""Etapa 9 (teste): mesma cidade, mais real. Igual a montar.py e mais: calçada com meio-fio em cada quarteirão e na avenida,
faixas pintadas, faixas de pedestre, semáforos, térreo com vitrine e marquise, cornija no alto e caixas e caixas d'água nos telhados.
Também: quarteirões da avenida colados na calçada, meio-fio de granito, carros em 3D (desenho próprio, sem marca)
e as peças de uma pessoa genérica sem rosto (Pessoa e Perna), que o navegador repete andando nas calçadas.
Uso: blender -b tools/blender/cidade/cidade.blend -P tools/blender/cidade/montar9.py -- saida.glb [cel]

Cidade: quarteirões com prédios em volumes (base, torre e recuo), topos quebrados, avenida com carros parados e postes.
As janelas acesas e as marcas de queimado são desenhadas no navegador (assets/js/chao.js). Comandos em README.md."""
import bpy, bmesh, sys, math, os, random
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from chao_comum import material, caixa, pintar, exportar

args = sys.argv[sys.argv.index("--") + 1:]
out, CEL = args[0], "cel" in args[1:]
PERTO = 5 if CEL else 14   # até que quarteirão vão os detalhes de rua e telhado
rnd = random.Random(8)
morros = bpy.data.objects["Morros"]
morros.location = (0, 5200, -30)
pintar(morros, lambda h, s: (.06, .05, .05))

BLOCO, RUA = 70.0, 18.0
bm = bmesh.new()
bv = bmesh.new()      # vitrines do térreo (material próprio)
bx = bmesh.new()      # cornijas, marquises e telhados
bc = bmesh.new()      # calçadas dos quarteirões
quebrados = 0

def caixa_bm(b, cx, cy, cz, w, d, h, rz=0.0):
    bmesh.ops.create_cube(b, size=1.0, matrix=Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((w, d, h, 1)))



def volume(cx, cy, w, d, h, z0=0.0, quebra=0.0):
    """Caixa w x d x h; quebra > 0 abaixa cantos do topo ao acaso (topo partido)."""
    r = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((cx, cy, z0 + h / 2)) @ Matrix.Diagonal((w, d, h, 1)))
    bm.normal_update()
    fundo = {f for v in r["verts"] for f in v.link_faces if f.normal.z < -.9}
    bmesh.ops.delete(bm, geom=list(fundo), context="FACES_ONLY")   # fundo nunca aparece
    if not quebra and h > 6 and cy < (PERTO + 1) * 88:                                # só perto: longe a cornija não aparece e pesa
        caixa_bm(bx, cx, cy, z0 + h + .25, w + .7, d + .7, .5)                # cornija: o topo não termina numa aresta seca
    if quebra:
        for v in r["verts"]:
            if v.co.z > z0 + h * .99:
                v.co.z -= rnd.random() * quebra * h


for gx in range(-10, 11):
    for gy in range(-4, 36):
        if gx == 0:                                         # a avenida principal passa aqui
            continue
        sg = 1 if gx > 0 else -1
        x, y = gx * (BLOCO + RUA) - sg * 30, gy * (BLOCO + RUA)   # quarteirões encostam na calçada da avenida (antes: 30 m de terreno vazio)
        centro = math.exp(-((x / 520) ** 2 + ((y - 900) / 900) ** 2))
        if gy > 22 and rnd.random() < .45:                  # longe, mais esparso
            continue
        perto = gy <= PERTO
        if perto:   # calçada do quarteirão (70 m + 3 m de cada lado), 16 cm acima da rua
            caixa_bm(bc, x, y, .08, BLOCO + 6, BLOCO + 6, .16)
        for k in range(rnd.choice((1, 1, 2, 3))):
            w, d = rnd.uniform(18, 34), rnd.uniform(18, 34)
            px, py = x + rnd.uniform(-BLOCO / 2 + w / 2, BLOCO / 2 - w / 2), y + rnd.uniform(-BLOCO / 2 + d / 2, BLOCO / 2 - d / 2)
            if abs(gx) == 1 and k == 0:                     # o primeiro prédio faz a fachada da avenida, no alinhamento da calçada
                px = x - sg * (BLOCO / 2 - (w + 6) / 2)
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
predios.data.materials.append(material("Predio", (.2, .19, .18, 1), rug=.85))
for nome, b, mt in (("Vitrines", bv, material("Vitrine", (.02, .025, .03, 1), rug=.15)), ("Detalhes", bx, material("Concreto", (.16, .15, .14, 1), rug=.95)),
                    ("Calcadas", bc, material("Calcada", (.24, .23, .21, 1), rug=.95))):
    m2 = bpy.data.meshes.new(nome); b.to_mesh(m2); b.free()
    o2 = bpy.data.objects.new(nome, m2); bpy.context.scene.collection.objects.link(o2); m2.materials.append(mt)

bpy.ops.mesh.primitive_plane_add(size=16000, location=(0, 2000, 0))
bpy.context.object.name = "Chao"; bpy.context.object.data.materials.append(material("Chao", (.03, .028, .026, 1), rug=1))
caixa("Avenida", (0, 1200, .05), (26, 3600, .1), material("Rua", (.05, .05, .055, 1), rug=.8))
# calçadas da avenida com meio-fio, faixas pintadas e faixas de pedestre nos cruzamentos
calc, guia = material("Calcada", (.24, .23, .21, 1), rug=.95), material("MeioFio", (.42, .41, .4, 1), rug=.7)
for sx in (-1, 1):
    caixa(f"CalcAv{sx}", (sx * 16.65, 1200, .08), (6.7, 3600, .16), calc)
    caixa(f"MeioFio{sx}", (sx * 13.15, 1200, .09), (.3, 3600, .18), guia)          # guia de granito: a borda clara que separa rua e calçada
tinta = material("Faixa", (.85, .83, .78, 1), emissao=.35, rug=.8)   # tinta refletiva: aparece à noite
amarela = material("FaixaAm", (.9, .62, .1, 1), emissao=.35, rug=.8)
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

# carros parados tortos na avenida: carroceria, cabine inclinada com vidro, rodas, faróis e lanternas (desenho próprio)
CORES = [(.5, .52, .55, 1), (.08, .08, .09, 1), (.6, .07, .05, 1), (.75, .74, .7, 1), (.06, .14, .3, 1), (.25, .27, .2, 1)]
bcar = {i: bmesh.new() for i in range(len(CORES))}
bvid, broda, bfar, blan = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()

def carro(cx, cy, rot, ci, aceso):
    M = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(rot, 4, 'Z')
    long, larg = rnd.uniform(4.1, 4.7), rnd.uniform(1.75, 1.9)
    r = bmesh.ops.create_cube(bcar[ci], size=1.0, matrix=M @ Matrix.Translation((0, 0, .62)) @ Matrix.Diagonal((long, larg, .62, 1)))
    for v in r["verts"]:                               # capô e porta-malas mais baixos nas pontas
        if v.co.z > .8:
            loc = M.inverted() @ v.co
            v.co.z -= .12 * (abs(loc.x) / (long / 2)) ** 2
    c = bmesh.ops.create_cube(bvid, size=1.0, matrix=M @ Matrix.Translation((-.2, 0, 1.17)) @ Matrix.Diagonal((long * .5, larg * .92, .5, 1)))
    for v in c["verts"]:                               # para-brisa e vidro de trás inclinados
        loc = M.inverted() @ v.co
        if loc.z > 1.2:
            v.co = M @ Vector((loc.x * .62 - .1, loc.y * .94, loc.z))
    for sx in (-1, 1):
        for sy in (-1, 1):
            bmesh.ops.create_cone(broda, cap_ends=True, segments=10, radius1=.34, radius2=.34, depth=.24,
                                  matrix=M @ Matrix.Translation((sx * long * .33, sy * (larg / 2 - .08), .34)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
            alvo = bfar if (sx > 0 and aceso) else blan
            if sx < 0 or aceso:
                caixa_bm(alvo, *(M @ Vector((sx * (long / 2 + .01), sy * (larg / 2 - .3), .78)))[:3], .04, .35, .14, rot)

for i in range(26):
    cy = -320 + i * 13 + rnd.uniform(-3, 3)
    cx = rnd.choice((-7, -3.5, 3.5, 7)) + rnd.uniform(-.8, .8)
    rot = math.pi / 2 + rnd.uniform(-.35, .35)
    carro(cx, cy, rot, rnd.randrange(len(CORES)), rnd.random() < .5)
mats = [(f"Lata{i}", bcar[i], material(f"Lata{i}", CORES[i], rug=.3)) for i in range(len(CORES))]
mats += [("Vidros", bvid, material("VidroCarro", (.015, .02, .025, 1), rug=.08)), ("Rodas", broda, material("Pneu", (.02, .02, .02, 1), rug=.9)),
         ("Farois", bfar, material("Farol", (1, .85, .6, 1), emissao=6)), ("Lanternas", blan, material("Lanterna", (.9, .05, .03, 1), emissao=2))]
for nome, b, mt in mats:
    m4 = bpy.data.meshes.new(nome); b.to_mesh(m4); b.free()
    o4 = bpy.data.objects.new(nome, m4); bpy.context.scene.collection.objects.link(o4); m4.materials.append(mt)

# pessoa genérica (sem rosto): o navegador repete e anima. Pessoa = tronco, braços e cabeça a partir do quadril (z=0);
# Perna = uma perna pendurada do quadril (z de -0,85 a 0), para girar no passo
bp = bmesh.new()
t = bmesh.ops.create_cube(bp, size=1.0, matrix=Matrix.Translation((0, 0, .3)) @ Matrix.Diagonal((.24, .42, .6, 1)))
for v in t["verts"]:
    if v.co.z < .1:
        v.co.y *= .8                                   # cintura mais estreita que os ombros
for sy in (-1, 1):
    caixa_bm(bp, 0, sy * .26, .3, .1, .09, .58)        # braços
bmesh.ops.create_uvsphere(bp, u_segments=10, v_segments=7, radius=.11, matrix=Matrix.Translation((0, 0, .77)))
caixa_bm(bp, 0, 0, .64, .1, .1, .08)                   # pescoço
bl = bmesh.new()
caixa_bm(bl, 0, 0, -.42, .14, .14, .84)
caixa_bm(bl, .05, 0, -.81, .24, .11, .07)              # pé para a frente
for nome, b, cor in (("Pessoa", bp, (.8, .8, .8, 1)), ("Perna", bl, (.8, .8, .8, 1))):
    m5 = bpy.data.meshes.new(nome); b.to_mesh(m5); b.free()
    o5 = bpy.data.objects.new(nome, m5); bpy.context.scene.collection.objects.link(o5); m5.materials.append(material(nome, cor, rug=.9))

poste, lampada = material("Poste", (.05, .05, .055, 1)), material("Lampada", (1, .7, .4, 1), emissao=10)
for i in range(30):
    for sx in (-14, 14):
        y = -340 + i * 30
        caixa(f"Poste{i}{sx}", (sx, y, 4.5), (.25, .25, 9), poste)
        caixa(f"Lamp{i}{sx}", (sx * .9, y, 9), (1.4, .5, .25), lampada)
print("PREDIOS", len(me.polygons), "QUEBRADOS", quebrados)
exportar(out)   # não salva o .blend: a cena original fica como está
