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

## Etapa 9 (teste, ?etapa9=1): prédios e ruas
`montar9.py` é o `montar.py` com calçada e meio-fio, faixas pintadas, faixas de pedestre, semáforos,
vitrine e marquise no térreo, cornija e caixas no telhado (só nos quarteirões perto da câmera). Não salva o .blend.
```bash
blender -b tools/blender/cidade/cidade.blend -P tools/blender/cidade/montar9.py -- /tmp/cidade-e9-bruto.glb --kit "<pasta>/Models/GLB format"
npx -y @gltf-transform/cli@4.5.1 optimize /tmp/cidade-e9-bruto.glb assets/models/cidade-e9.glb --compress meshopt --simplify false --texture-compress false --palette false
```
Celular: `montar9.py -- /tmp/cidade-e9-cel-bruto.glb cel` (detalhes só nos 6 quarteirões mais perto), depois o mesmo optimize
com `--simplify true --simplify-ratio 0.3 --simplify-error 0.002` para `assets/models/cidade-e9-cel.glb`.
Use `--join false` nos dois: as peças Pessoa e Perna precisam continuar separadas (o navegador repete e anima).

Carros: Kenney Car Kit 3.1 (CC0), baixado de opengameart.org/content/car-kit (kenney_car-kit_3.1.zip, sem scripts).
O pacote não vai para o repositório: só os carros usados, já dentro do cidade-e9.glb. O celular usa o mesmo `--kit`.

## Etapa 10 (teste, ?etapa10=1): casas
`tools/blender/casas.py` gera as casas (desenho próprio). Na cidade, `montar9.py ... casas` troca alguns quarteirões por
bairros de casas e sobrados e grava `cidade-e10.glb` / `cidade-e10-cel.glb` (mesmos comandos, saída -e10).
Para as outras cenas: `blender -b --factory-startup -P tools/blender/casas.py -- /tmp/casas-bruto.glb` e depois
`optimize ... assets/models/casas.glb --compress meshopt --join false`. O navegador põe cada casa no chão
(vila no deserto, casas de madeira no lago, base de pesquisa no gelo).
