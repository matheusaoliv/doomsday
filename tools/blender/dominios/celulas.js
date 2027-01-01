// Tira de montagem.js as células dos domínios pedidos, nos 3 níveis, e grava um JSON para o Blender.
// Uso: NODE_PATH=/opt/node22/lib/node_modules node celulas.js saida.json greenland limbo doomgard
// (precisa do servidor local na porta 8765 servindo a raiz do repositório)
const { chromium } = require('playwright');
const fs = require('fs');
const [saida, ...ids] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = {};
  for (const nivel of [0, 1, 2]) {
    const p = await b.newPage();
    await p.goto(`http://localhost:8765/tools/cena-teste/dominios.html?nivel=${nivel}`);
    await p.waitForFunction(() => window.bwCelulas, null, { timeout: 120000 });
    out[nivel] = await p.evaluate((ids) => Object.fromEntries(ids.map((id) => [id, window.bwCelulas.tris.filter((t) => t[3] === id)
      .map((t) => t.slice(0, 3).map((v) => [v.x, v.y, v.z]))])), ids);
    await p.close();
  }
  fs.writeFileSync(saida, JSON.stringify(out));
  for (const n in out) console.log('nível', n, Object.entries(out[n]).map(([k, v]) => `${k}:${v.length}`).join(' '));
  await b.close();
})();
