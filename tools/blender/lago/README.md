# Cena do lago (Blender 5.3, só CPU)

Skills usadas: `blender-environment-kits` (terreno e scatter), `blender-asset-qa` (conferência), saída para `assets/models/lago.glb`.

```bash
S=.claude/skills; B="python3 $S/blender-core/scripts/run_in_blender.py"; O=tools/blender/lago
export BLENDER_EXE=blender
$B --empty --tool terrain -- --size 900 --res 193 --height 140 --type ridged --scale 220 --erosion 20 --flatten 0 0 230 --seed 11 --name Vale --save $PWD/$O/lago.blend
$B --blend $PWD/$O/lago.blend --tool terrain -- --size 2600 --res 129 --height 520 --type ridged --scale 520 --erosion 10 --seed 4 --name Picos --save $PWD/$O/lago.blend
blender -b $O/lago.blend -P $O/pinheiro.py
blender -b $O/lago.blend -P $O/montar.py -- --so-cavar
$B --blend $PWD/$O/lago.blend --tool scatter -- --target Vale --collection Trees --density 0.0006 --min-distance 9 --max-slope 30 --height-min 11.5 --height-max 70 --scale 0.6 1.4 --seed 7 --realize --name Pinheiros --save $PWD/$O/lago.blend
blender -b $O/lago.blend -P $O/montar.py -- $PWD/$O/lago-bruto.glb
npx -y @gltf-transform/cli@4.5.1 optimize $O/lago-bruto.glb assets/models/lago.glb --compress meshopt --simplify false --texture-compress false --palette false --join false
```

## Etapa 8 (teste, ?etapa8=1): montanhas refeitas
```bash
blender -b tools/blender/lago/lago-montado.blend -P tools/blender/cabana.py -- /tmp/lago-cabana.blend
blender -b /tmp/lago-cabana.blend -P tools/blender/montanhas.py -- Picos /tmp/lago-e8-bruto.glb neve
npx -y @gltf-transform/cli@4.5.1 optimize /tmp/lago-e8-bruto.glb assets/models/lago-e8.glb --compress meshopt --simplify false --texture-compress false --palette false --join false
npx -y @gltf-transform/cli@4.5.1 optimize /tmp/lago-e8-bruto.glb assets/models/lago-e8-cel.glb --compress meshopt --simplify true --simplify-ratio 0.3 --simplify-error 0.002 --texture-compress false --palette false --join false
```
Os scripts não mexem no .blend original: a cabana sai numa cópia e as montanhas só exportam.
No site, `assets/js/terreno8.js` põe rocha, areia e neve do Poly Haven (CC0), luz do céu e névoa da cor do céu.
