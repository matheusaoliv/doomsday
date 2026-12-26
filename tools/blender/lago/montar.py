"""Cena do lago: posiciona as 3 camadas, cria a escala (cabana, píer, pinheiros) e pinta o terreno.
Ordem: terrain (Vale, Picos) -> pinheiro.py -> montar.py -- --so-cavar -> scatter -> montar.py -- saida.glb
(comandos completos em tools/blender/lago/README.md)
"""
import bpy, bmesh, sys, math, random

out = sys.argv[sys.argv.index("--") + 1] if "--so-cavar" not in sys.argv else None
random.seed(3)
vale, picos = bpy.data.objects["Vale"], bpy.data.objects["Picos"]
picos.location = (150, 1750, -30)          # camada do fundo, bem atrás do vale


AGUA, FUNDO, R = 9.0, 4.0, 230.0


def sstep(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def cavar_bacia(ob):
    """O flatten da skill nivela na altura do centro (vira platô). Aqui vira um lago de margem irregular:
    fundo plano, praia em rampa até 1,5 m acima da água, e as encostas 30% mais baixas para os picos aparecerem atrás."""
    for v in ob.data.vertices:
        x, y = v.co.x, v.co.y
        d, th = math.hypot(x, y), math.atan2(y, x)
        r = R * (1 + .16 * math.sin(3 * th + 1) + .07 * math.sin(7 * th + 2))   # margem que não é um círculo
        z = AGUA + 1.5 + max(0.0, v.co.z - 66.0 - AGUA - 1.5) * .7                   # desce o vale (platô a 70 m) e achata
        if d < r * 1.3:
            z = AGUA + 1.5 + (z - AGUA - 1.5) * sstep(r, r * 1.3, d)                 # encosta nasce na praia
        if d < r:
            z = FUNDO + (AGUA + 1.5 - FUNDO) * sstep(r * .85, r, d)                 # praia em rampa até o fundo
        v.co.z = z
    ob.data.update()


if not vale.get("cavado"):
    cavar_bacia(vale)
    vale["cavado"] = 1
if "--so-cavar" in sys.argv:          # etapa 1: cava e salva; o scatter entra depois, sobre o chão já cavado
    bpy.ops.wm.save_mainfile()
    raise SystemExit(0)


def pintar(ob, neve):
    """Cor por vértice a partir de ENV_Height / ENV_Slope (gerados pela skill de terreno)."""
    me = ob.data
    h = me.attributes["ENV_Height"].data
    s = me.attributes["ENV_Slope"].data
    col = me.color_attributes.get("Col") or me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    me.update()
    for i, c in enumerate(col.data):
        hh = h[i].value
        ss = math.degrees(math.acos(max(-1, min(1, me.vertices[i].normal.z)))) / 90
        grama = (0.035, 0.05, 0.03)
        rocha = (0.07, 0.065, 0.06)
        t = min(1, max(0, (ss - 0.28) / 0.2))           # inclinado = rocha
        r = [grama[k] * (1 - t) + rocha[k] * t for k in range(3)]
        if neve and hh > 0.62 and ss < 0.62:            # neve só nos picos e onde não é paredão
            n = min(1, (hh - 0.62) / 0.1)
            r = [r[k] * (1 - n) + 0.55 * n for k in range(3)]
        j = 0.85 + 0.3 * random.random()
        c.color = (r[0] * j, r[1] * j, r[2] * j, 1)


pintar(vale, False)
pintar(picos, True)
terreno = bpy.data.materials.new("Terreno")      # QA: terreno sem material fica cinza nos motores
terreno.use_nodes = True
nt = terreno.node_tree
vc = nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Col"
nt.links.new(vc.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.95
for ob in (vale, picos):
    ob.data.materials.clear(); ob.data.materials.append(terreno)
for ob in (vale, picos):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.shade_smooth()
    ob.select_set(False)


def caixa(nome, loc, dim, cor):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object
    o.name = nome
    o.scale = (dim[0] / 2, dim[1] / 2, dim[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    m = bpy.data.materials.new(nome)
    m.diffuse_color = cor
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = cor
    if nome == "Janela":
        m.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, 0.55, 0.2, 1)
        m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 4
    o.data.materials.append(m)
    return o


deps = bpy.context.evaluated_depsgraph_get()
ve = vale.evaluated_get(deps)
def chao(x, y):
    hit, loc, *_ = ve.ray_cast((x - vale.location.x, y - vale.location.y, 900), (0, 0, -1))
    return loc.z if hit else None

def margem(ang_graus, alvo=(AGUA + 1.2, AGUA + 2.0)):
    """Anda do centro do lago para fora até o chão subir para a faixa da margem."""
    a = math.radians(ang_graus)
    for r in range(150, 420, 1):
        x, y = r * math.cos(a), r * math.sin(a)
        z = chao(x, y)
        if z is not None and alvo[0] <= z <= alvo[1]:
            return x, y, z, a
    raise SystemExit(f"sem margem no ângulo {ang_graus}")

# escala: cabana de 5 m com janela acesa e píer de 14 m na margem sul-oeste
cx, cy, cz, ca = margem(236)
caixa("Cabana", (cx, cy, cz + 1.6), (5, 4, 3.2), (0.09, 0.05, 0.03, 1))
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=3.9, depth=2.2, location=(cx, cy, cz + 4.3), rotation=(0, 0, math.pi / 4))
tel = bpy.context.object; tel.name = "Telhado"; tel.scale = (1, 0.8, 1)
tel.data.materials.append(bpy.data.materials["Cabana"])
bpy.ops.object.transform_apply(scale=True)  # QA: escala não aplicada no telhado
caixa("Janela", (cx + 2.52, cy, cz + 1.8), (0.05, 1.1, 0.9), (1, 0.6, 0.25, 1))
# píer: da cabana em direção ao centro do lago
dx, dy = -math.cos(ca), -math.sin(ca)
pier = caixa("Pier", (cx + dx * 10, cy + dy * 10, AGUA + 0.7), (1.6, 14, 0.25), (0.08, 0.06, 0.04, 1))
pier.rotation_euler = (0, 0, math.atan2(dy, dx) - math.pi / 2)
# câmera: na margem sul, um pouco à direita, olhando para o norte (os picos e a outra Terra)
kx, ky, kz, _ = margem(262)
print("CABANA", round(cx, 1), round(cy, 1), round(cz, 2))
print("CAMERA_BLENDER", round(kx, 1), round(ky, 1), round(kz, 2))
print("AGUA", AGUA)
bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath("//lago-montado.blend"), copy=True)
for ob in bpy.data.objects:
    ob.select_set(ob.type == "MESH" and ob.visible_get() and ob.name != "Pinheiro")
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=True,
                          export_attributes=False, export_vertex_color="ACTIVE", export_normals=True,
                          export_texcoords=False, export_materials="EXPORT", export_cameras=False, export_lights=False)
print("EXPORTADO", out)
