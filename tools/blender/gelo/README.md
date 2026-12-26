# Gelo (Blender 5.3, só CPU)

Skills: `blender-environment-kits` (placa de gelo e montanhas), `blender-asset-qa`. Rachaduras com brilho: shader em `assets/js/chao.js`.

```bash
S=.claude/skills; B="python3 $S/blender-core/scripts/run_in_blender.py"; O=tools/blender/gelo
export BLENDER_EXE=blender
$B --empty --tool terrain -- --size 2400 --res 257 --height 14 --type ridged --scale 160 --erosion 4 --seed 21 --name Placa --save $PWD/$O/gelo.blend
$B --blend $PWD/$O/gelo.blend --tool terrain -- --size 6000 --res 129 --height 750 --type ridged --scale 900 --erosion 12 --seed 13 --name Montes --save $PWD/$O/gelo.blend
blender -b $O/gelo.blend -P $O/montar.py -- $PWD/$O/gelo-bruto.glb
npx -y @gltf-transform/cli@4.5.1 optimize $O/gelo-bruto.glb assets/models/gelo.glb --compress meshopt --simplify false --texture-compress false --palette false
```
