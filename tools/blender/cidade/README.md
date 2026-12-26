# Cidade (Blender 5.3, só CPU)

Skills: `blender-environment-kits` (morros do fundo), `blender-asset-qa`; volumes dos prédios seguindo
`shader-art-coding/references/procedural-buildings.md` (base, torre, recuo). Janelas: shader em `assets/js/chao.js`.

```bash
S=.claude/skills; B="python3 $S/blender-core/scripts/run_in_blender.py"; O=tools/blender/cidade
export BLENDER_EXE=blender
$B --empty --tool terrain -- --size 9000 --res 129 --height 420 --type hills --scale 1400 --seed 31 --name Morros --save $PWD/$O/cidade.blend
blender -b $O/cidade.blend -P $O/montar.py -- $PWD/$O/cidade-bruto.glb
npx -y @gltf-transform/cli@4.5.1 optimize $O/cidade-bruto.glb assets/models/cidade.glb --compress meshopt --simplify false --texture-compress false --palette false
```
