"""Peças comuns das cenas no chão (deserto, gelo, cidade). O lago tem o próprio montar.py (veio antes)."""
import bpy, math, random


def material(nome, cor, emissao=0.0, rug=0.9):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = cor
    b.inputs["Roughness"].default_value = rug
    if emissao:
        b.inputs["Emission Color"].default_value = cor
        b.inputs["Emission Strength"].default_value = emissao
    m.diffuse_color = cor
    return m


def caixa(nome, loc, dim, mat, rot=0.0):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=(0, 0, rot))
    o = bpy.context.object
    o.name = nome
    o.scale = (dim[0] / 2, dim[1] / 2, dim[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    return o


def pintar(ob, cores, seed=1):
    """Cor por vértice: cores(h 0-1, inclinação 0-1) -> (r,g,b). Usa ENV_Height da skill e a normal atual."""
    rnd = random.Random(seed)
    me = ob.data
    me.update()
    h = me.attributes["ENV_Height"].data
    col = me.color_attributes.get("Col") or me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for i, c in enumerate(col.data):
        s = math.degrees(math.acos(max(-1, min(1, me.vertices[i].normal.z)))) / 90
        r = cores(h[i].value, s)
        j = 0.9 + 0.2 * rnd.random()
        c.color = (r[0] * j, r[1] * j, r[2] * j, 1)
    terreno = bpy.data.materials.get("Terreno") or bpy.data.materials.new("Terreno")
    terreno.use_nodes = True
    nt = terreno.node_tree
    if not any(n.type == "VERTEX_COLOR" for n in nt.nodes):
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Col"
        nt.links.new(vc.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    ob.data.materials.clear()
    ob.data.materials.append(terreno)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.shade_smooth()
    ob.select_set(False)


def chao_em(ob, x, y):
    """Altura do terreno no ponto (x, y) do mundo, por raio de cima para baixo."""
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    hit, loc, *_ = ev.ray_cast((x - ob.location.x, y - ob.location.y, 5000), (0, 0, -1))
    return loc.z + ob.location.z if hit else 0.0


def exportar(caminho, salvar_blend=None, uv=False):   # uv=True para modelos com textura (carros do Car Kit)
    if salvar_blend:
        bpy.ops.wm.save_as_mainfile(filepath=salvar_blend, copy=True)
    for ob in bpy.data.objects:
        ob.select_set(ob.type == "MESH" and ob.visible_get() and not ob.name.startswith("Proto"))
    bpy.ops.export_scene.gltf(filepath=caminho, export_format="GLB", use_selection=True, export_apply=True,
                              export_attributes=False, export_vertex_color="ACTIVE", export_normals=True,
                              export_texcoords=uv, export_materials="EXPORT", export_cameras=False, export_lights=False)
    print("EXPORTADO", caminho)
