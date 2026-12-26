"""Quadros de direção (baixa resolução) feitos 100% por script.
blender -b -P tools/blender/quadros.py -- <direcao: vitral|tatico|epico> <momento: incursao|montagem|mapa> <saida.png> [largura]
"""
import bpy, sys, math, random, time

argv = sys.argv[sys.argv.index("--") + 1:]
DIR, MOM, OUT = argv[0], argv[1], argv[2]
W = int(argv[3]) if len(argv) > 3 else 480
random.seed(7)
PAL = {  # céu, terra A, terra B, rachadura, retalhos
    "vitral": ((0.01, 0.03, 0.02), (0.05, 0.25, 0.45), (0.55, 0.32, 0.08), (0.2, 1.0, 0.55), [(0.18, 1, .54), (.83, .68, .36), (.31, .76, 1), (1, .27, .2), (.55, .45, 1)]),
    "tatico": ((0.0, 0.0, 0.01), (0.02, 0.12, 0.2), (0.15, 0.05, 0.03), (0.3, 0.85, 1.0), [(.3, .85, 1), (.3, .85, 1), (1, .3, .25), (.8, .9, 1), (.3, .85, 1)]),
    "epico": ((0.35, 0.04, 0.02), (0.06, 0.22, 0.4), (0.6, 0.25, 0.08), (1.0, 0.55, 0.15), [(.85, .45, .2), (.4, .6, .3), (.7, .7, .65), (.9, .2, .1), (.3, .45, .6)]),
}[DIR]
SKY, EA, EB, CRACK, PATCH = PAL

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 24; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = W, int(W * 9 / 16); sc.render.filepath = OUT
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (*SKY, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1.0

def mat(name, base, emit=None, strength=0, crack=None, rough=.6):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1); b.inputs["Roughness"].default_value = rough
    if crack:  # rachaduras: arestas de Voronoi emitindo luz
        v = nt.nodes.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = crack
        r = nt.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = 0.0; r.inputs["From Max"].default_value = 0.012
        r.inputs["To Min"].default_value = 1; r.inputs["To Max"].default_value = 0
        nt.links.new(v.outputs["Distance"], r.inputs["Value"])
        b.inputs["Emission Color"].default_value = (*CRACK, 1); nt.links.new(r.outputs["Result"], b.inputs["Emission Strength"])
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3
        mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
        mix.inputs[6].default_value = (*base, 1); mix.inputs[7].default_value = (base[0] * .4 + .1, base[1] * .5 + .2, base[2] * .3 + .05, 1)
        nt.links.new(n.outputs["Fac"], mix.inputs[0]); nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    elif emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = strength
    return m

def atmo_mat(strength=2.0):
    """Atmosfera: só a borda brilha (fresnel), o miolo é transparente."""
    m = bpy.data.materials.new("atmo"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial"); mx = nt.nodes.new("ShaderNodeMixShader")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); em = nt.nodes.new("ShaderNodeEmission"); lw = nt.nodes.new("ShaderNodeLayerWeight")
    em.inputs[0].default_value = (1, .45, .25, 1); em.inputs[1].default_value = strength; lw.inputs[0].default_value = .08
    nt.links.new(lw.outputs["Facing"], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], o.inputs[0]); return m

def earth_mat(name, seed, crack=0.0, r=1.0):
    """Terra realista por código: continentes (ruído), oceano, gelo nos polos e rachaduras que brilham (crack 0-1)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    co0 = nt.nodes.new("ShaderNodeTexCoord"); co = nt.nodes.new("ShaderNodeVectorMath"); co.operation = "SCALE"
    co.inputs["Scale"].default_value = 1 / r; nt.links.new(co0.outputs["Object"], co.inputs[0])  # coordenadas na escala do planeta
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.noise_dimensions = "4D"; n.inputs["W"].default_value = seed
    n.inputs["Scale"].default_value = 1.6; n.inputs["Detail"].default_value = 12; n.inputs["Roughness"].default_value = .62
    nt.links.new(co.outputs["Vector"], n.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
    e[0].position, e[0].color = .5, (.01, .05, .16, 1); e[1].position, e[1].color = .7, (.36, .30, .17, 1)
    a = e.new(.52); a.color = (.02, .14, .26, 1); g = e.new(.56); g.color = (.09, .2, .06, 1)
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"]); nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
    sea = nt.nodes.new("ShaderNodeMath"); sea.operation = "LESS_THAN"; sea.inputs[1].default_value = .53
    nt.links.new(n.outputs["Fac"], sea.inputs[0])
    rg = nt.nodes.new("ShaderNodeMapRange"); rg.inputs["To Min"].default_value = .85; rg.inputs["To Max"].default_value = .25
    nt.links.new(sea.outputs[0], rg.inputs["Value"]); rg.inputs["From Max"].default_value = 1
    nt.links.new(sea.outputs[0], rg.inputs["Value"]); nt.links.new(rg.outputs["Result"], b.inputs["Roughness"])
    if crack:
        v = nt.nodes.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = 4
        nt.links.new(co.outputs["Vector"], v.inputs["Vector"])
        v.inputs["Scale"].default_value = 6; v.inputs["Randomness"].default_value = 1
        mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Max"].default_value = .006; mr.inputs["To Min"].default_value = 8 * crack; mr.inputs["To Max"].default_value = 0
        nt.links.new(v.outputs["Distance"], mr.inputs["Value"])
        pm = nt.nodes.new("ShaderNodeTexNoise"); pm.inputs["Scale"].default_value = 2.2; nt.links.new(co.outputs["Vector"], pm.inputs["Vector"])
        pr = nt.nodes.new("ShaderNodeMapRange"); pr.inputs["From Min"].default_value = .5; pr.inputs["From Max"].default_value = .62   # rachaduras só em manchas
        nt.links.new(pm.outputs["Fac"], pr.inputs["Value"])
        mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
        nt.links.new(mr.outputs["Result"], mul.inputs[0]); nt.links.new(pr.outputs["Result"], mul.inputs[1]); nt.links.new(mul.outputs[0], b.inputs["Emission Strength"])
        b.inputs["Emission Color"].default_value = (1, .45, .12, 1)
    return m

def clouds_mat(r=1.0):
    m = bpy.data.materials.new("nuvens"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial"); mx = nt.nodes.new("ShaderNodeMixShader")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); df = nt.nodes.new("ShaderNodeBsdfDiffuse"); n = nt.nodes.new("ShaderNodeTexNoise")
    c0 = nt.nodes.new("ShaderNodeTexCoord"); sc_ = nt.nodes.new("ShaderNodeVectorMath"); sc_.operation = "SCALE"; sc_.inputs["Scale"].default_value = 1 / r
    nt.links.new(c0.outputs["Object"], sc_.inputs[0]); nt.links.new(sc_.outputs["Vector"], n.inputs["Vector"])
    n.inputs["Scale"].default_value = 3; n.inputs["Detail"].default_value = 8; r = nt.nodes.new("ShaderNodeMapRange")
    r.inputs["From Min"].default_value = .52; r.inputs["From Max"].default_value = .68
    nt.links.new(n.outputs["Fac"], r.inputs["Value"]); nt.links.new(r.outputs["Result"], mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(df.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0]); return m

def blue_atmo():
    m = atmo_mat(.8); m.node_tree.nodes["Emission"].inputs[0].default_value = (.35, .6, 1, 1); return m

def real_earth(loc, r, seed, crack=0.0, atmo_red=False, chao=False):
    sphere("terra%d" % seed, loc, r, earth_mat("terra%d" % seed, seed, crack, r), 6)
    if chao: return   # a câmera está na superfície: sem casca de nuvem/ar na frente da lente
    sphere("nuvens%d" % seed, loc, r * 1.006, clouds_mat(r), 5)
    sphere("ar%d" % seed, loc, r * 1.02, atmo_mat(.9) if atmo_red else blue_atmo(), 5)

def sphere(name, loc, r, m, sub=5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.object; o.name = name; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

def light(kind, loc, energy, color=(1, 1, 1), rot=(0, 0, 0)):
    d = bpy.data.lights.new(kind, kind); d.energy = energy; d.color = color
    o = bpy.data.objects.new(kind, d); o.location = loc; o.rotation_euler = rot; sc.collection.objects.link(o); return o

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 35

def look(o, target):
    import mathutils
    d = mathutils.Vector(target) - o.location; o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

def tiles(radius, fly, shield=False):
    """Battleworld: icosfera quebrada em peças (faces separadas); fly=0 encaixado, 1 espalhado."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=radius); src = bpy.context.object
    mats = [mat(f"p{i}", c, emit=c, strength=.25 if DIR != "tatico" else 2.5, rough=.8) for i, c in enumerate(PATCH)]
    for m in mats: src.data.materials.append(m)
    for p in src.data.polygons: p.material_index = random.randrange(len(mats))
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.edge_split()
    bpy.ops.mesh.separate(type="LOOSE"); bpy.ops.object.mode_set(mode="OBJECT")
    for o in bpy.context.selected_objects:
        bpy.context.view_layer.objects.active = o; bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY")
        c = o.location.copy(); n = c.normalized()
        bpy.ops.object.modifier_add(type="SOLIDIFY"); o.modifiers[-1].thickness = radius * .07; o.modifiers[-1].offset = -1
        if DIR == "tatico": bpy.ops.object.modifier_add(type="WIREFRAME"); o.modifiers[-1].thickness = .02
        k = fly * (0.4 + random.random() * 1.6)
        o.location = c + n * k * radius * 1.4 + (random.random() - .5) * k * radius * n.cross((0, 0, 1))
        o.rotation_euler = [(random.random() - .5) * k * 2 for _ in range(3)]
        if shield and -0.62 < n.z < -0.5: o.scale = (1, 1, 1); o.location = c + n * radius * .06  # muralha: anel elevado ao sul
    if shield:
        bpy.ops.mesh.primitive_torus_add(major_radius=radius * .83, minor_radius=radius * .035, location=(0, 0, -radius * .56))
        bpy.context.object.data.materials.append(mat("muro", (.6, .6, .62), emit=(1, .3, .2) if DIR != "vitral" else (.9, .75, .4), strength=1.5))
    core = sphere("nucleo", (0, 0, 0), radius * .8, mat("nucleo", (0, 0, 0), emit=CRACK, strength=1.2))
    return core

t0 = time.time()
if MOM == "real":          # incursão realista: céu vermelho, a outra Terra enorme sobre o horizonte da nossa
    w.node_tree.nodes["Background"].inputs[0].default_value = (.16, .02, .015, 1)
    real_earth((0, 0, -60), 59.6, 1.0, crack=.6, chao=True)
    real_earth((6, 70, 14), 30, 7.3, crack=.9, atmo_red=True)
    light("SUN", (0, 0, 10), 4.5, (1, .75, .6), (math.radians(64), 0, math.radians(-35)))
    cam.location = (0, -6, .9); cam.data.lens = 28; look(cam, (4, 60, 15))
elif MOM == "mundo":       # Battleworld com a textura própria (tools/textura_mundo.py)
    img = bpy.data.images.load("/home/user/doomsday/assets/img/battleworld/mundo-cor.png")
    m = bpy.data.materials.new("mundo"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = img
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"]); nt.links.new(t.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = .25; b.inputs["Roughness"].default_value = .7
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=3); o = bpy.context.object
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.rotation_euler = (0, 0, math.radians(-90))
    sphere("ar", (0, 0, 0), 3.05, atmo_mat(.5), 5)
    for nt2 in [bpy.data.materials["atmo"].node_tree]: nt2.nodes["Emission"].inputs[0].default_value = (.2, 1, .55, 1)
    light("SUN", (5, -5, 5), 4, (1, .95, .85), (math.radians(55), 0, math.radians(35)))
    cam.location = (0, -10, 2.4); look(cam, (0, 0, 0))
elif MOM == "incursao":
    sphere("terraA", (0, 0, -9.5), 9, mat("A", EA, crack=5), 6)           # chão: a nossa Terra, curvada
    sphere("terraB", (4, 40, 5.5), 11, mat("B", EB, crack=3), 6)           # a outra Terra no horizonte
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.06)
    frag = bpy.context.object; frag.data.materials.append(mat("f", (.2, .2, .2), emit=CRACK, strength=4))
    for i in range(90):  # poeira e fragmentos subindo das rachaduras
        o = frag.copy(); o.data = frag.data; sc.collection.objects.link(o)
        o.location = (random.uniform(-6, 10), random.uniform(6, 32), random.uniform(-.4, 3)); o.scale = [random.uniform(.2, 1.6)] * 3
    RED = {"vitral": (.22, .03, .02), "tatico": (.1, .01, .01), "epico": (.45, .08, .03)}[DIR]   # o céu fica vermelho
    w.node_tree.nodes["Background"].inputs[0].default_value = (*RED, 1)
    sphere("atmo", (4, 40, 5.5), 11.8, atmo_mat(), 5)
    light("SUN", (0, 0, 10), 4, (1, .6, .45) if DIR != "tatico" else (.6, .8, 1), (math.radians(62), 0, math.radians(-25)))
    cam.location = (-1.0, -7.5, .4); look(cam, (3, 30, 2.2))
else:
    tiles(3, 1.0 if MOM == "montagem" else 0.0, shield=MOM == "mapa")
    light("SUN", (5, -5, 5), 4, (1, .9, .8), (math.radians(50), 0, math.radians(40)))
    light("POINT", (-6, 4, 2), 600, (.3, .8, 1) if DIR != "epico" else (1, .4, .2))
    cam.location = (0, -11, 3 if MOM == "mapa" else 1.5) if MOM == "mapa" else (2, -13, 2); look(cam, (0, 0, -.3))
bpy.ops.render.render(write_still=True)
print(f"QUADRO {DIR}/{MOM}: {time.time() - t0:.1f}s em {W}x{int(W*9/16)}")
