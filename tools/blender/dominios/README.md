# Peças dos domínios (etapa 11, teste: `?etapa11=1`)

Todos os 41 domínios, nos 3 níveis (123 GLB, ~0,5 / 0,8 / 1,1 MB por nível):
`BLENDER_EXE=... CELULAS=/tmp/celulas.json TMP=/tmp/dom GT=gltf-transform bash todas.sh [id ...]`
O tipo de relevo vem da família do terreno em data/dominios.json (retalhos, cidade, ilhas, cânions, terra morta,
dunas, lava, muralha do Escudo); a semente é o número do domínio no mapa. Os passos um a um estão abaixo.

Cada peça é feita no Blender 5.3.1 sobre a **mesma célula** que `assets/js/montagem.js` usa (`celulas(nivel)`),
então mapa e montagem continuam com os mesmos dados. Sem o GLB, o site usa a peça feita no navegador.

1. Células (com o servidor local na porta 8765):
   `NODE_PATH=/opt/node22/lib/node_modules node celulas.js /tmp/celulas.json greenland limbo doomgard`
2. Relevo grande, com a ferramenta terrain do blender-environment-kits (um .raw de 16 bits por domínio):
   `run_in_blender.py --empty --tool terrain -- --size 200 --res 257 --height 30 --type hills --scale 90 --seed 3 --export-heightmap /tmp/relevo-greenland.raw`
   Limbo: `--type ridged --scale 45 --erosion 20 --seed 7`; Doomgard: `--type fbm --scale 70 --terrace 6 --erosion 10 --seed 11`.
3. Peça (um nível por vez: 0 celular, 1 médio, 2 alto):
   `$BLENDER_EXE -b --factory-startup -P peca.py -- /tmp/celulas.json limbo 2 /tmp/limbo-n2.blend /tmp/relevo-limbo.raw`
   O mapa de altura é pousado na célula; por cima vem o detalhe de cada domínio (dunas, fendas, musgo). No Limbo,
   as fendas ganham um segundo material que emite luz. Sombra de contato assada pelo
   Cycles em cor por vértice (blender-texture-baking, sem imagem), paredão até 0,9 do raio, até 5 mil triângulos.
4. GLB no preset web (blender-export-pipelines), sem normal (o site desenha facetado), e meshopt mais forte:
   `run_in_blender.py --blend /tmp/limbo-n2.blend --tool export_asset -- --preset web --objects Peca --set export_normals=False --out /tmp/bruto.glb`
   `gltf-transform optimize /tmp/bruto.glb assets/models/dominios/limbo-n2.glb --compress meshopt --simplify false --texture-compress false --join false`
5. Conferência: `run_in_blender.py --blend /tmp/limbo-n2.blend --tool check_export --require-pass -- --file assets/models/dominios/limbo-n2.glb --max-tris 5000 --max-materials 2 --require materials`

Cena de teste: `tools/cena-teste/dominios.html?nivel=2` (antes) e `&depois=1` (peças do Blender).
