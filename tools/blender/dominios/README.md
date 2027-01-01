# Peças dos domínios (etapa 11, teste: `?etapa11=1`)

Cada peça é feita no Blender 5.3.1 sobre a **mesma célula** que `assets/js/montagem.js` usa (`celulas(nivel)`),
então mapa e montagem continuam com os mesmos dados. Sem o GLB, o site usa a peça feita no navegador.

1. Células (com o servidor local na porta 8765):
   `NODE_PATH=/opt/node22/lib/node_modules node celulas.js /tmp/celulas.json greenland limbo doomgard`
2. Peça (um nível por vez: 0 celular, 1 médio, 2 alto):
   `$BLENDER_EXE -b --factory-startup -P peca.py -- /tmp/celulas.json limbo 2 /tmp/limbo-n2.blend`
   Relevo por ruído (método do blender-environment-kits, na célula da esfera), sombra de contato assada pelo
   Cycles em cor por vértice (blender-texture-baking, sem imagem), paredão até 0,9 do raio, até 5 mil triângulos.
3. GLB no preset web (blender-export-pipelines), sem normal (o site desenha facetado), e meshopt mais forte:
   `run_in_blender.py --blend /tmp/limbo-n2.blend --tool export_asset -- --preset web --objects Peca --set export_normals=False --out /tmp/bruto.glb`
   `gltf-transform optimize /tmp/bruto.glb assets/models/dominios/limbo-n2.glb --compress meshopt --simplify false --texture-compress false --join false`
4. Conferência: `run_in_blender.py --blend /tmp/limbo-n2.blend --tool check_export --require-pass -- --file assets/models/dominios/limbo-n2.glb --max-tris 5000 --max-materials 1 --require materials`

Cena de teste: `tools/cena-teste/dominios.html?nivel=2` (antes) e `&depois=1` (peças do Blender).
