"""Protótipo de pinheiro (10 m) numa coleção Trees, origem no chão, para o scatter da skill de terreno."""
import bpy
col = bpy.data.collections.get("Trees") or bpy.data.collections.new("Trees")
if col.name not in bpy.context.scene.collection.children: bpy.context.scene.collection.children.link(col)
bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=2.2, depth=10, location=(0, 0, 5))
p = bpy.context.object; p.name = "Pinheiro"
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')  # cursor no chão (0,0,0)
m = bpy.data.materials.new("Pinheiro"); m.diffuse_color = (0.015, 0.03, 0.02, 1); p.data.materials.append(m)
for c in p.users_collection: c.objects.unlink(p)
col.objects.link(p); p.location = (0, 0, -2000)  # fora da vista; o scatter usa a coleção, não a posição
bpy.ops.wm.save_mainfile()
