# Deserto (Blender 5.3, só CPU)

Skills: `blender-environment-kits` (terreno pelo mapa de altura e mesas com degraus), `blender-asset-qa`.

```bash
S=.claude/skills; B="python3 $S/blender-core/scripts/run_in_blender.py"; O=tools/blender/deserto
export BLENDER_EXE=blender
python3 $O/dunas.py $PWD/$O/dunas.png
$B --empty --tool terrain -- --size 1400 --res 257 --height 34 --heightmap $PWD/$O/dunas.png --name Dunas --save $PWD/$O/deserto.blend
$B --blend $PWD/$O/deserto.blend --tool terrain -- --size 5200 --res 129 --height 420 --type ridged --scale 700 --terrace 70 --erosion 6 --seed 9 --name Mesas --save $PWD/$O/deserto.blend
blender -b $O/deserto.blend -P $O/montar.py -- $PWD/$O/deserto-bruto.glb
npx -y @gltf-transform/cli@4.5.1 optimize $O/deserto-bruto.glb assets/models/deserto.glb --compress meshopt --simplify false --texture-compress false --palette false
```

## Etapa 8 (teste, ?etapa8=1): montanhas refeitas
```bash
blender -b tools/blender/deserto/deserto-montado.blend -P tools/blender/montanhas.py -- Mesas /tmp/deserto-e8-bruto.glb deserto 
npx -y @gltf-transform/cli@4.5.1 optimize /tmp/deserto-e8-bruto.glb assets/models/deserto-e8.glb --compress meshopt --simplify false --texture-compress false --palette false
npx -y @gltf-transform/cli@4.5.1 optimize /tmp/deserto-e8-bruto.glb assets/models/deserto-e8-cel.glb --compress meshopt --simplify true --simplify-ratio 0.3 --simplify-error 0.002 --texture-compress false --palette false
```
