// Uso: (servidor local na porta 8765) NODE_PATH=/opt/node22/lib/node_modules node castelo_obj.js saida.obj; depois OCLUSOR=saida.obj bash todas.sh doomstadt
// exporta o castelo de Doomstadt, já no lugar sobre a peça do Blender (mesma conta do site), como OBJ em coordenadas do site
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERRO', e.message));
  await p.goto('http://localhost:8765/tools/cena-teste/dominios.html?ids=doomstadt&nivel=2');
  await p.waitForFunction(() => window.bwCelulas, null, { timeout: 120000 });
  const obj = await p.evaluate(async () => {
    const THREE = await import('three');
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
    const { criarCastelo } = await import('/assets/js/castelo.js');
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/models/dominios/doomstadt-n2.glb');
    g.scene.updateMatrixWorld(true); let geo; g.scene.traverse((o) => { if (o.isMesh) geo ??= o.geometry.clone().applyMatrix4(o.matrixWorld); });
    const centro = window.bwCelulas.tris.filter((t) => t[3] === 'doomstadt').reduce((s, [a, b, c]) => s.addScaledVector(a.clone().add(b).add(c), b.clone().sub(a).cross(c.clone().sub(a)).length()), new THREE.Vector3()).normalize();   // mesmo centro de terra firme do site
    const P = geo.attributes.position, w = new THREE.Vector3(); let soma = 0, n = 0;
    for (let i = 0; i < P.count; i++) { w.fromBufferAttribute(P, i); if (w.length() > .95 && w.angleTo(centro) < .052) { soma += w.length(); n++; } }
    const c = criarCastelo({ morro: false });
    c.grupo.position.copy(centro).multiplyScalar(soma / n - .8 * .024);
    c.grupo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), centro); c.grupo.scale.setScalar(.024);
    c.construir(1); c.grupo.updateMatrixWorld(true);
    const linhas = []; let base = 1, tris = 0;
    c.grupo.traverse((o) => {
      if (!o.isMesh) return; let vis = true; for (let a = o; a; a = a.parent) if (!a.visible) vis = false; if (!vis) return;
      let gg = o.geometry.clone(); if (o.isInstancedMesh) return;   // instâncias: tratadas abaixo
      gg.applyMatrix4(o.matrixWorld); gg = gg.index ? gg.toNonIndexed() : gg;
      const a = gg.attributes.position; for (let i = 0; i < a.count; i++) linhas.push(`v ${a.getX(i).toFixed(5)} ${a.getY(i).toFixed(5)} ${a.getZ(i).toFixed(5)}`);
      for (let i = 0; i < a.count; i += 3) { linhas.push(`f ${base + i} ${base + i + 1} ${base + i + 2}`); tris++; } base += a.count;
    });
    let inst = 0; c.grupo.traverse((o) => { if (o.isInstancedMesh) inst += o.count; });
    return { txt: linhas.join('\n'), tris, inst, chao: soma / n };
  });
  fs.writeFileSync(process.argv[2], obj.txt); console.log('castelo', obj.tris, 'triângulos', 'instâncias ignoradas', obj.inst, 'chão', obj.chao.toFixed(4));
  await b.close();
})();
