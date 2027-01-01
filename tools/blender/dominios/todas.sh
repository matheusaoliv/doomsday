#!/bin/bash
# Faz as peças de todos os domínios (ou dos ids passados): relevo da ferramenta terrain, peça nos 3 níveis, GLB e conferência.
# Uso: BLENDER_EXE=... CELULAS=/tmp/celulas.json TMP=/tmp/dom bash tools/blender/dominios/todas.sh [id ...]
cd "$(dirname "$0")/../../.."
RB=.claude/skills/blender-core/scripts/run_in_blender.py; GT=${GT:-gltf-transform}; mkdir -p "$TMP" assets/models/dominios
IDS=${*:-$(python3 -c "import json;print(' '.join(d['id'] for d in json.load(open('data/dominios.json'))['dominios'] if d['numero_no_mapa']))")}
for id in $IDS; do
  # tipo de relevo pela família do terreno (a semente é o número no mapa)
  ARGS=$(python3 - "$id" <<'PY'
import json, sys
d = next(x for x in json.load(open('data/dominios.json'))['dominios'] if x['id'] == sys.argv[1])
t = {'greenland': '--type hills --scale 90 --seed 3', 'limbo': '--type ridged --scale 45 --erosion 20 --seed 7',
     'doomgard': '--type fbm --scale 70 --terrace 6 --erosion 10 --seed 11', 'shield': '--type fbm --scale 40'}.get(d['id']) or {
     'dunas ocre': '--type hills --scale 90', 'torres de vidro e neon': '--type fbm --scale 120', 'ilhas e mar': '--type fbm --scale 60',
     'cânions vermelhos': '--type ridged --scale 50 --terrace 5', 'terra morta cinzenta': '--type fbm --scale 60 --erosion 10'}.get(d['visual'], '--type hills --scale 90')
print(t if '--seed' in t else f"{t} --seed {d['numero_no_mapa']}")
PY
)
  python3 $RB --empty --tool terrain -- --size 200 --res 257 --height 30 $ARGS --export-heightmap "$TMP/relevo-$id.raw" >/dev/null || { echo "$id: relevo falhou"; continue; }
  for n in 0 1 2; do
    B="$TMP/$id-n$n.blend"; G="assets/models/dominios/$id-n$n.glb"
    "$BLENDER_EXE" -b --factory-startup -P tools/blender/dominios/peca.py -- "$CELULAS" "$id" $n "$B" "$TMP/relevo-$id.raw" 2>&1 | grep -E "PECA|Error|Traceback" | tr '\n' ' '
    python3 $RB --blend "$B" --tool export_asset -- --preset web --objects Peca --set export_normals=False --out "$TMP/bruto.glb" >/dev/null &&
      $GT optimize "$TMP/bruto.glb" "$PWD/$G" --compress meshopt --simplify false --texture-compress false --join false >/dev/null
    python3 $RB --blend "$B" --tool check_export --require-pass -- --file "$PWD/$G" --max-tris 5000 --max-materials 2 --require materials 2>&1 |
      python3 -c "import sys,json;t=sys.stdin.read();j=json.loads(t[t.find('{'):]) if '{' in t else {};print('check:', j.get('pass'), j.get('errors'))"
  done
done
