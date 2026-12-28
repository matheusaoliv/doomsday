"""Etapa 10 (teste, ?etapa10=1): casas em 3D, desenho próprio.
Tipos: térrea de reboco com muro e caixa d'água (vila do deserto e bairros da cidade), sobrado com platibanda e sacada
(cidade), casa de madeira com varanda e chaminé (beira do lago) e a base de pesquisa do gelo (módulos em pilotis,
cúpula, antena e tanques). A frente de cada casa fica para -Y (no navegador, +Z).

Como módulo: montar9.py da cidade usa Construtor e as funções abaixo.
Sozinho: blender -b --factory-startup -P tools/blender/casas.py -- saida.glb
  exporta um protótipo por objeto, todos na origem; o navegador (assets/js/casas.js) copia e põe no chão de cada cena."""
import bpy, bmesh, math, random, sys, os
from mathutils import Matrix, Vector

CORES = {   # nome do material: (cor, emissão, rugosidade)
    "RebocoA": ((.78, .7, .56, 1), 0, .95), "RebocoB": ((.72, .47, .36, 1), 0, .95), "RebocoC": ((.58, .62, .62, 1), 0, .95),
    "RebocoD": ((.86, .84, .78, 1), 0, .95), "Telha": ((.46, .2, .12, 1), 0, .85), "TelhaEscura": ((.2, .19, .19, 1), 0, .8),
    "Madeira": ((.3, .19, .11, 1), 0, .9), "MadeiraClara": ((.52, .39, .26, 1), 0, .9), "Porta": ((.24, .14, .09, 1), 0, .8),
    "JanelaCasa": ((1, .72, .42, 1), 2.2, .4), "VidroCasa": ((.03, .035, .04, 1), 0, .1), "Muro": ((.62, .6, .54, 1), 0, .95),
    "CaixaDagua": ((.14, .3, .56, 1), 0, .5), "ModuloBase": ((.78, .22, .1, 1), 0, .5), "ModuloBranco": ((.86, .86, .84, 1), 0, .5),
    "MetalBase": ((.3, .31, .33, 1), 0, .45), "LuzBase": ((1, .9, .7, 1), 6, .3), "LuzVermelha": ((1, .1, .05, 1), 8, .3),
}


def material(nome):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    cor, em, rug = CORES[nome]
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = cor
    b.inputs["Roughness"].default_value = rug
    if em:
        b.inputs["Emission Color"].default_value = cor
        b.inputs["Emission Strength"].default_value = em
    m.diffuse_color = cor
    return m


class Construtor:
    """Uma malha com vários materiais: cada peça nova recebe o índice do seu material."""
    def __init__(self):
        self.bm, self.mats = bmesh.new(), []

    def _mat(self, faces, nome):
        if nome not in self.mats:
            self.mats.append(nome)
        for f in faces:
            f.material_index = self.mats.index(nome)

    def caixa(self, M, cx, cy, cz, w, d, h, nome):
        r = bmesh.ops.create_cube(self.bm, size=1.0, matrix=M @ Matrix.Translation((cx, cy, cz)) @ Matrix.Diagonal((w, d, h, 1)))
        self._mat({f for v in r["verts"] for f in v.link_faces}, nome)

    def cilindro(self, M, cx, cy, cz, raio, alt, nome, eixo="Z", lados=12):
        R = {"Z": Matrix(), "X": Matrix.Rotation(math.pi / 2, 4, "Y"), "Y": Matrix.Rotation(math.pi / 2, 4, "X")}[eixo]
        r = bmesh.ops.create_cone(self.bm, cap_ends=True, segments=lados, radius1=raio, radius2=raio, depth=alt,
                                  matrix=M @ Matrix.Translation((cx, cy, cz)) @ R)
        self._mat({f for v in r["verts"] for f in v.link_faces}, nome)

    def cupula(self, M, cx, cy, raio, nome):
        r = bmesh.ops.create_uvsphere(self.bm, u_segments=16, v_segments=10, radius=raio, matrix=M @ Matrix.Translation((cx, cy, 0)))
        bmesh.ops.delete(self.bm, geom=[v for v in r["verts"] if v.co.z < (M @ Vector((0, 0, -.01))).z], context="VERTS")
        self._mat({f for v in r["verts"] if v.is_valid for f in v.link_faces}, nome)

    def telhado(self, M, w, d, z0, sobe, beiral, nome):
        """Duas águas: cumeeira ao longo de X, caimento para a frente (-Y) e para trás (+Y)."""
        bw, bd = w / 2 + beiral, d / 2 + beiral
        p = [(-bw, -bd, z0 - beiral * .3), (bw, -bd, z0 - beiral * .3), (bw, bd, z0 - beiral * .3), (-bw, bd, z0 - beiral * .3),
             (-bw, 0, z0 + sobe), (bw, 0, z0 + sobe)]
        v = [self.bm.verts.new(M @ Vector(q)) for q in p]
        fs = [self.bm.faces.new((v[0], v[1], v[5], v[4])), self.bm.faces.new((v[2], v[3], v[4], v[5])),
              self.bm.faces.new((v[0], v[4], v[3])), self.bm.faces.new((v[1], v[2], v[5]))]
        self._mat(fs, nome)
        # empena: o triângulo de parede abaixo do telhado, nas duas pontas
        e = [self.bm.verts.new(M @ Vector(q)) for q in ((-w / 2, -d / 2, z0), (-w / 2, d / 2, z0), (-w / 2, 0, z0 + sobe * .97),
                                                       (w / 2, -d / 2, z0), (w / 2, d / 2, z0), (w / 2, 0, z0 + sobe * .97))]
        return [self.bm.faces.new((e[0], e[1], e[2])), self.bm.faces.new((e[3], e[5], e[4]))]

    def janela(self, M, x, y, z, w, h, acesa, frente=-1):
        self.caixa(M, x, y + frente * .04, z, w + .16, .1, h + .16, "Muro")   # moldura
        self.caixa(M, x, y + frente * .08, z, w, .06, h, "JanelaCasa" if acesa else "VidroCasa")

    def objeto(self, nome):
        me = bpy.data.meshes.new(nome)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        for n in self.mats:
            me.materials.append(material(n))
        o = bpy.data.objects.new(nome, me)
        bpy.context.scene.collection.objects.link(o)
        return o


def terrea(C, M, rnd, muro=True):
    w, d, h = rnd.uniform(7, 10), rnd.uniform(6.5, 8.5), rnd.uniform(2.8, 3.2)
    reb = rnd.choice(("RebocoA", "RebocoB", "RebocoC", "RebocoD"))
    C.caixa(M, 0, 0, h / 2, w, d, h, reb)
    C.caixa(M, 0, 0, .15, w + .2, d + .2, .3, "Muro")                                   # rodapé
    C._mat(C.telhado(M, w, d, h, d * .22, .5, rnd.choice(("Telha", "Telha", "TelhaEscura"))), reb)
    C.caixa(M, -w / 4, -d / 2 - .02, 1.05, .95, .08, 2.1, "Porta")
    for x in (w / 8, w * .34):
        C.janela(M, x, -d / 2, 1.6, 1.2, 1.0, rnd.random() < .6)
    C.cilindro(M, w / 4, d / 4, h + d * .22 + .2, .55, .9, "CaixaDagua")                 # caixa d'água sobre a laje
    if muro:
        f = -d / 2 - 3.2
        for x0, x1 in ((-w / 2 - 1, -w / 4 - 1.2), (-w / 4 + 1.8, w / 2 + 1)):            # muro da frente com o portão aberto
            C.caixa(M, (x0 + x1) / 2, f, .8, x1 - x0, .2, 1.6, "Muro")
        for sx in (-1, 1):
            C.caixa(M, sx * (w / 2 + 1), f / 2 + d / 4, .8, .2, d / 2 - f + .2, 1.6, "Muro")
    return w, d


def sobrado(C, M, rnd):
    w, d, h = rnd.uniform(7, 9), rnd.uniform(8, 10), rnd.uniform(5.8, 6.4)
    reb = rnd.choice(("RebocoA", "RebocoC", "RebocoD", "RebocoB"))
    C.caixa(M, 0, 0, h / 2, w, d, h, reb)
    C.caixa(M, 0, 0, h + .45, w + .1, d + .1, .9, reb)                                 # platibanda esconde o telhado
    C.caixa(M, -w / 4, -d / 2 - .02, 1.05, 1.0, .08, 2.1, "Porta")
    C.caixa(M, w / 4, -d / 2 - .02, 1.2, 2.6, .08, 2.3, "Porta")                       # portão da garagem
    C.caixa(M, 0, -d / 2 - .6, 3.05, w * .6, 1.2, .15, "Muro")                          # sacada
    C.caixa(M, 0, -d / 2 - 1.18, 3.6, w * .6, .05, .9, "MetalBase")                     # guarda-corpo
    for x in (-w / 4, w / 4):
        C.janela(M, x, -d / 2, 4.4, 1.4, 1.3, rnd.random() < .65)
    C.cilindro(M, w / 4, d / 4, h + 1.4, .6, 1.0, "CaixaDagua")
    return w, d


def madeira(C, M, rnd):
    w, d, h = rnd.uniform(6, 8), rnd.uniform(5.5, 7), rnd.uniform(2.6, 3.0)
    tab = rnd.choice(("Madeira", "MadeiraClara"))
    C.caixa(M, 0, 0, .3, w + .4, d + .4, .6, "Muro")                                    # base de pedra
    C.caixa(M, 0, 0, .6 + h / 2, w, d, h, tab)
    for z in range(1, 8):                                                               # tábuas horizontais marcam a parede
        C.caixa(M, 0, -d / 2 - .02, .6 + z * h / 8, w, .04, .05, "Madeira")
    C._mat(C.telhado(M, w, d, .6 + h, d * .5, .55, "TelhaEscura"), tab)
    C.caixa(M, 0, -d / 2 - 1.2, .55, w, 2.4, .12, "MadeiraClara")                       # varanda
    for sx in (-1, 1):
        C.caixa(M, sx * (w / 2 - .2), -d / 2 - 2.3, 1.9, .18, .18, 2.7, "Madeira")
    C.caixa(M, -w / 5, -d / 2 - .02, 1.65, .9, .08, 2.0, "Porta")
    C.janela(M, w / 5, -d / 2, 1.9, 1.1, .9, rnd.random() < .75)
    C.caixa(M, w / 3, d / 5, .6 + h + d * .4, .6, .6, 2.2, "Muro")                      # chaminé
    return w, d


def modulo(C, M, rnd, comp=11):
    for sx in (-1, 1):
        for x in (-comp / 2 + 1, 0, comp / 2 - 1):
            C.caixa(M, x, sx * 1.6, .8, .25, .25, 1.6, "MetalBase")                     # pilotis: a neve passa por baixo
    C.caixa(M, 0, 0, 3.1, comp, 4.2, 3.0, rnd.choice(("ModuloBase", "ModuloBranco")))
    for x in range(int(-comp / 2) + 1, int(comp / 2), 2):
        C.caixa(M, x, 0, 4.65, .2, 4.4, .12, "MetalBase")                              # nervuras no teto
    C.caixa(M, 0, -2.13, 3.3, comp * .75, .06, .8, "JanelaCasa")                        # faixa de janelas acesas
    C.caixa(M, comp / 2 + .04, 0, 2.6, .08, 1.0, 2.0, "MetalBase")                       # porta na ponta
    C.caixa(M, comp / 2 + .9, 0, 1.55, 1.8, 1.2, .1, "MetalBase")                        # escada/patamar
    C.caixa(M, comp / 2 + .1, 0, 3.9, .12, .3, .3, "LuzBase")


def base_polar(C, M, rnd):
    modulo(C, M, rnd)
    modulo(C, M @ Matrix.Translation((14, 5, 0)) @ Matrix.Rotation(-.25, 4, "Z"), rnd, 9)
    modulo(C, M @ Matrix.Translation((-3, 13, 0)) @ Matrix.Rotation(math.pi / 2, 4, "Z"), rnd, 13)
    C.caixa(M, 7, 2.6, 3.1, 3.5, 1.4, 1.6, "MetalBase")                                 # corredor entre módulos
    C.cupula(M, -14, -2, 4.2, "ModuloBranco")
    C.caixa(M, -14, -6.1, 1.1, 1.4, .3, 2.2, "MetalBase")
    C.cilindro(M, 12, -12, 9, .18, 18, "MetalBase")                                     # torre da antena
    C.cilindro(M, 12, -12, 18.2, .25, .5, "LuzVermelha")
    d = M @ Matrix.Translation((2, -14, 3.2)) @ Matrix.Rotation(-.7, 4, "X")
    r = bmesh.ops.create_cone(C.bm, cap_ends=True, segments=16, radius1=2.6, radius2=.3, depth=1.0, matrix=d)   # prato de satélite
    C._mat({f for v in r["verts"] for f in v.link_faces}, "ModuloBranco")
    C.caixa(M, 2, -13.2, 1.4, .3, .3, 2.8, "MetalBase")
    for i in range(3):
        C.cilindro(M, 22, -4 + i * 3.2, 1.5, 1.3, 6, "ModuloBranco", eixo="X")          # tanques de combustível
    for x, y in ((-6, -6), (8, -5), (-14, 6)):
        C.cilindro(M, x, y, 2, .08, 4, "MetalBase")
        C.caixa(M, x, y, 4.1, .4, .4, .3, "LuzBase")                                    # postes de luz da base


if __name__ == "__main__":
    out = sys.argv[sys.argv.index("--") + 1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rnd = random.Random(10)
    tipos = [("Terrea", lambda C: terrea(C, Matrix(), rnd))] * 5 + [("Sobrado", lambda C: sobrado(C, Matrix(), rnd))] * 3 \
        + [("Madeira", lambda C: madeira(C, Matrix(), rnd))] * 4 + [("BasePolar", lambda C: base_polar(C, Matrix(), rnd))]
    cont = {}
    for nome, fazer in tipos:
        cont[nome] = cont.get(nome, 0) + 1
        C = Construtor()
        fazer(C)
        C.objeto(f"{nome}{cont[nome]}")
    for o in bpy.data.objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=True, export_attributes=False,
                              export_normals=True, export_texcoords=False, export_materials="EXPORT", export_cameras=False, export_lights=False)
    print("CASAS", [o.name for o in bpy.data.objects])
