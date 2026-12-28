// Doomstadt feita por código (skills threejs-towers e anatomy: muitas peças pequenas, cada uma apoiada em outra).
// Interpretação própria, nada copiado de imagem: castelo gótico de muralha irregular e torres redondas num morro,
// e no centro a torre de Destino, dois monólitos com a base aberta em saia, uma fenda de energia verde e um anel no alto.
// Tudo é juntado por material (poucas chamadas de desenho). A obra sobe por um plano de corte; os andaimes vão à frente.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// sorteio com semente: o mesmo castelo sempre
let semente = 7;
const rnd = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };

// texturas de pedra e de concreto desenhadas em canvas (blocos de tons diferentes, juntas escuras)
function textura(fn, n = 256) {
  const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const PEDRA_TX = textura((g, n) => {
  g.fillStyle = '#3a3c37'; g.fillRect(0, 0, n, n);
  const fila = n / 8;
  for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) {
    const w = n / 5, ox = (y % 2) * w / 2, v = 70 + rnd() * 50 | 0;
    g.fillStyle = `rgb(${v},${v + 3},${v - 4})`; g.fillRect(x * w + ox + 1.5, y * fila + 1.5, w - 3, fila - 3);
  }
  for (let i = 0; i < 900; i++) { const v = rnd() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v},.18)`; g.fillRect(rnd() * n, rnd() * n, 2, 2); }   // grão
});
const CONCRETO_TX = textura((g, n) => {
  g.fillStyle = '#3a3c3d'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 1400; i++) { const v = 30 + rnd() * 30 | 0; g.fillStyle = `rgba(${v},${v + 2},${v + 4},.35)`; g.fillRect(rnd() * n, rnd() * n, 3, 1 + rnd() * 6); }
  g.fillStyle = '#16181a'; g.fillRect(0, 0, n, 3); g.fillRect(0, n / 2, n, 2);                                          // juntas das placas
});

const mat = (o) => new THREE.MeshStandardMaterial(o);
const MATS = {
  pedra: mat({ map: PEDRA_TX, color: 0xc8c6b8, roughness: .92 }),
  rocha: mat({ color: 0x2a2b27, roughness: 1 }),
  telha: mat({ color: 0x3d4a44, roughness: .62, metalness: .25 }),          // ardósia verde-acinzentada
  concreto: mat({ map: CONCRETO_TX, color: 0xd8d4cc, roughness: .72, metalness: .1 }),
  metal: mat({ color: 0x9a8a62, roughness: .35, metalness: .9 }),            // latão escuro do anel
  escuro: mat({ color: 0x0b0c0d, roughness: .8 }),                          // janelas apagadas, aberturas
  janela: mat({ color: 0x1a0f06, emissive: 0xffb25a, emissiveIntensity: 2.2 }),
  energia: mat({ color: 0x062a1e, emissive: 0x39ff9c, emissiveIntensity: 1.8 }),
  luzBase: mat({ color: 0x223, emissive: 0xdfe8ff, emissiveIntensity: 1.6 }),
};
const ANDAIME = mat({ color: 0x8a6a44, roughness: 1 });

// materiais PBR do hypbr (MIT, calibrados em escaneamentos CC0 do Poly Haven e do ambientCG): cor, relevo e aspereza.
// Enquanto carregam (ou se falharem) ficam as texturas de canvas acima.
const carregador = new THREE.TextureLoader();
function pbr(m, id, rep, cor, rel = 1) {
  const url = (k) => new URL(`../tex/doomstadt/${id}_${k}.webp`, import.meta.url).href;
  const t = (k, srgb) => carregador.load(url(k), (tx) => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep, rep); tx.anisotropy = 4; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; m.needsUpdate = true; });
  const orm = t('orm');
  Object.assign(m, { map: t('albedo_delit', true), normalMap: t('normal'), roughnessMap: orm, aoMap: orm, roughness: 1, color: new THREE.Color(cor) });
  m.normalScale.set(rel, rel);
}
pbr(MATS.pedra, 'castle_rubble_ashlar', 2.2, 0x9c968a, 1.4);
pbr(MATS.telha, 'natural_slate_roof', 2.6, 0x8a948e);
pbr(MATS.concreto, 'dark_brutalist_board_formed', .9, 0xb8b6b0, .8);
pbr(MATS.rocha, 'volcanic_basalt_rock', 1, 0xb0a898, 1.2);

// coordenadas de textura em metros do mundo: um poste fino e uma parede grande ganham o mesmo grão
function uvMundo(geo, su, sv) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; }

export function criarCastelo({ morro: comMorro = true } = {}) {   // no planeta o terreno do domínio já é o morro
  semente = 7;
  const grupo = new THREE.Group(), lotes = {};
  // cada peça entra no lote do seu material, já na posição final; no fim cada lote vira uma malha só
  const por = (nome, geo, x = 0, y = 0, z = 0, ry = 0) => {
    geo = geo.index ? geo.toNonIndexed() : geo; geo.deleteAttribute('uv1');
    geo.rotateY(ry); geo.translate(x, y, z); (lotes[nome] ||= []).push(geo);
  };
  const caixa = (nome, x, y, z, sx, sy, sz, ry = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(0, sy / 2, 0);
    // UV por face em metros: laterais usam (sz|sx, sy)
    const uv = g.attributes.uv, d = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * d[f][0] / .9, uv.getY(i) * d[f][1] / .9); }
    por(nome, g, x, y, z, ry);
  };
  const cil = (nome, x, y, z, r0, r1, h, n = 18, aberto = false) => por(nome, uvMundo(new THREE.CylinderGeometry(r1, r0, h, n, 1, aberto).translate(0, h / 2, 0), 2 * Math.PI * Math.max(r0, r1) / .9, h / .9), x, y, z);

  // ---------------- morro de rocha
  const morro = new THREE.CylinderGeometry(4.7, 5.6, .8, 28, 2);
  const p = morro.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > 1) { const k = 1 + (Math.sin(Math.atan2(z, x) * 5 + 1.3) * .05 + Math.sin(Math.atan2(z, x) * 11) * .03); p.setX(i, x * k); p.setZ(i, z * k); } }
  uvMundo(morro, 2 * Math.PI * 5 / 2, 1);
  morro.translate(0, .4, 0); if (comMorro) por('rocha', morro);
  const Y = .8;                                                                                       // topo do morro

  // ---------------- torre redonda: embasamento em talude, fuste, cinta, coroa (telhado cônico ou ameias)
  function torre(x, z, r, h, tipo) {
    cil('pedra', x, Y, z, r * 1.14, r, .35);                                                            // talude
    cil('pedra', x, Y + .35, z, r, r, h - .35);
    cil('pedra', x, Y + h * .62, z, r * 1.05, r * 1.05, .05);                                            // cinta
    for (let k = 0, n = 3; k < n; k++) {                                                                // seteiras e janelas, a cada quarta acesa
      const a = rnd() * 6.28, yy = Y + .5 + (h - .9) * (k + rnd() * .5) / n;
      caixa(rnd() < .25 ? 'janela' : 'escuro', x + Math.cos(a) * r * .98, yy, z + Math.sin(a) * r * .98, .07, .2, .05, -a + Math.PI / 2);
    }
    if (tipo === 'cone') {
      cil('pedra', x, Y + h, z, r, r * 1.13, .14);                                                       // mísulas
      cil('telha', x, Y + h + .14, z, r * 1.17, 0, r * 2.3, 16);
      cil('metal', x, Y + h + .14 + r * 2.3, z, .018, .008, .3, 6);                                    // agulha
    } else {
      cil('pedra', x, Y + h, z, r, r * 1.15, .16);
      const rr = r * 1.15, n = Math.max(8, Math.round(2 * Math.PI * rr / .24));
      for (let k = 0; k < n; k++) { const a = k / n * 6.28; caixa('pedra', x + Math.cos(a) * rr * .95, Y + h + .16, z + Math.sin(a) * rr * .95, .12, .17, .1, -a + Math.PI / 2); }
    }
  }
  // ---------------- muralha com caminho de ronda e merlões
  function muro(a, b, h) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
    caixa('pedra', cx, Y, cz, L, h, .34, ry);
    const n = Math.floor(L / .27);
    for (let k = 0; k < n; k++) { const t = (k + .5) / n - .5; caixa('pedra', cx + dx * t + Math.sin(ry) * .12, Y + h, cz + dz * t + Math.cos(ry) * .12, .13, .15, .09, ry); }
  }

  // planta irregular da muralha (o portão fica na frente, +z)
  const PLANTA = [[0, 4.3], [2.6, 3.7], [4.1, 1.6], [4.2, -1.3], [2.9, -3.5], [0, -4.25], [-2.9, -3.4], [-4.2, -1.1], [-4, 1.7], [-2.5, 3.8]];
  PLANTA.forEach((q, i) => { const n = PLANTA[(i + 1) % PLANTA.length]; if (i !== 0 && i !== PLANTA.length - 1) muro(q, n, 1.05); });
  // portão: duas torres, arco escuro e muro curto até as torres vizinhas
  muro([-.65, 4.25], [-2.5, 3.8], 1.05); muro([.65, 4.25], [2.6, 3.7], 1.05);
  torre(-.65, 4.3, .36, 1.9, 'ameia'); torre(.65, 4.3, .36, 1.9, 'ameia');
  caixa('pedra', 0, Y, 4.3, 1, 1.5, .5); caixa('escuro', 0, Y, 4.56, .5, .85, .02);
  cil('escuro', 0, Y + .85, 4.56, .25, .25, .02, 12);
  PLANTA.slice(1).forEach(([x, z], i) => torre(x, z, .38 + rnd() * .2, 1.6 + rnd() * .9, i % 3 === 1 ? 'ameia' : 'cone'));

  // dois donjons largos de topo plano no fundo
  torre(-2.4, -1.9, .85, 3.1, 'ameia'); torre(2.5, -1.7, .8, 2.8, 'ameia');

  // ---------------- salões com telhado em duas águas e janelas em grade (uma em quatro acesa)
  function salao(x, z, w, d, h, ry) {
    caixa('pedra', x, Y, z, w, h, d, ry);
    const tri = new THREE.Shape([new THREE.Vector2(-d / 2 - .06, 0), new THREE.Vector2(d / 2 + .06, 0), new THREE.Vector2(0, d * .55)]);
    const tel = new THREE.ExtrudeGeometry(tri, { depth: w + .08, bevelEnabled: false }); tel.translate(0, 0, -(w + .08) / 2); tel.rotateY(Math.PI / 2);
    por('telha', tel, x, Y + h, z, ry);
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const lado of [-1, 1]) for (let i = 0; i < Math.floor(w / .32); i++) for (let j = 0; j < Math.floor(h / .4); j++) {
      const u = (i + .5) * .32 - w / 2 + (w % .32) / 2, ox = u, oz = lado * (d / 2 + .005);
      caixa(rnd() < .25 ? 'janela' : 'escuro', x + ox * c + oz * s, Y + .2 + j * .4, z - ox * s + oz * c, .11, .2, .02, ry);
    }
  }
  salao(-2.6, .6, 1.6, .9, 1.25, -1.2); salao(2.7, .5, 1.5, .9, 1.15, 1.25); salao(0, -2.8, 2.2, .9, 1.4, 0);
  salao(-1.5, 2.6, 1.2, .8, 1, .5); salao(1.6, 2.6, 1.2, .8, .95, -.5);

  // ---------------- praça hexagonal com borda de luz e escada até o portão
  const PL = 1.15;                                                                                        // pódio: a torre nasce acima das muralhas
  cil('concreto', 0, Y, 0, 2.15, 1.95, PL, 6);
  cil('luzBase', 0, Y + PL - .04, 0, 1.97, 1.97, .03, 6, true);
  for (let k = 0; k < 6; k++) caixa('concreto', 0, Y, 1.75 + k * .2, .8, PL - k * .19, .2);

  // ---------------- torre de Destino: dois monólitos com saia, fenda verde e anel
  const H = 8.2, G = .15, W = .78, D = 1.25, F = 1.6, S = .95;   // altura, meia fenda, largura, profundidade, altura da saia, abertura da saia
  for (const lado of [1, -1]) {
    const pts = [[G, 0], [G + W + S, 0], [G + W + S * .35, F * .3], [G + W, F], [G + W, H], [G, H]].map(([x, y]) => new THREE.Vector2(x * lado, y));
    const sh = new THREE.Shape(pts);
    const g = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1, curveSegments: 6 });
    uvMundo(g, 1 / 1.1, 1 / 1.1); g.translate(0, 0, -D / 2); por('concreto', g, 0, Y + PL, 0);
    caixa('concreto', lado * (G + W / 2), Y + PL + H, 0, W + .06, .1, D + .06);                         // capitel
  }
  const yC = Y + PL + H - 1.35;
  caixa('energia', 0, Y + PL + .55, 0, G * 2 - .02, yC - Y - 1.3, D * .5);                               // fenda acesa
  for (let k = 0; k < 14; k++) caixa('escuro', 0, Y + 1.2 + k * .42, 0, G * 2, .03, D * .52);            // travessas na fenda
  for (const zf of [1, -1]) {                                                                             // anel do núcleo, frente e fundo
    const z = zf * (D / 2 + .05), rot = (geo) => geo.rotateX(Math.PI / 2);
    por('escuro', rot(new THREE.CylinderGeometry(.56, .56, .14, 32)), 0, yC, z);
    por('metal', new THREE.TorusGeometry(.44, .065, 10, 36), 0, yC, z + zf * .08);                       // o toro já fica de frente
    por('energia', rot(new THREE.CylinderGeometry(.27, .27, .05, 28)), 0, yC, z + zf * .08);
    por('metal', new THREE.TorusGeometry(.16, .03, 8, 24), 0, yC, z + zf * .11);
  }

  // junta os lotes: uma malha por material
  const obra = [];
  for (const [nome, geos] of Object.entries(lotes)) {
    const m = new THREE.Mesh(mergeGeometries(geos), MATS[nome]); m.castShadow = m.receiveShadow = nome !== 'energia' && nome !== 'janela';
    grupo.add(m); obra.push(m); geos.forEach((g) => g.dispose());
  }
  // corte da obra: o avesso das paredes cortadas aparece escuro, como pedra maciça, em vez de oco
  const ALTURA = Y + PL + H + .2, plano = new THREE.Plane(new THREE.Vector3(0, -1, 0), ALTURA);
  for (const m of Object.values(MATS)) {
    m.clippingPlanes = [plano]; m.clipShadows = true; m.side = THREE.DoubleSide;
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (!gl_FrontFacing) gl_FragColor = vec4(vec3(.05,.05,.045), 1.);'); };
  }

  // andaimes em volta da torre e dos donjons: ignoram o corte e ficam um passo acima da obra
  const andaimes = [];
  for (const [x, z] of [[-1.9, -.8], [-1.9, .8], [1.9, -.8], [1.9, .8], [-.6, -.9], [.6, -.9], [-.6, .9], [.6, .9], [-2.4, -.95], [-3.35, -1.9], [2.5, -.8], [3.4, -1.7]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.05, 1, .05).translate(0, .5, 0), ANDAIME); m.position.set(x, Y, z); andaimes.push(m); grupo.add(m);
  }
  const local = new THREE.Plane();
  return {
    grupo,
    altura: ALTURA,
    // b: 0 nada, 1 pronto (em 1 nada é cortado e os andaimes somem)
    construir(b) {
      const h = b * ALTURA;
      grupo.updateMatrixWorld(true);
      if (b >= 1) plano.set(new THREE.Vector3(0, -1, 0), 1e6); else plano.copy(local.set(new THREE.Vector3(0, -1, 0), h).applyMatrix4(grupo.matrixWorld));
      obra.forEach((m) => (m.visible = b > 0));
      andaimes.forEach((m) => { m.visible = b > 0 && b < 1; m.scale.y = Math.max(.01, Math.min(ALTURA - Y, h - Y + 1.1)); });
    },
  };
}
