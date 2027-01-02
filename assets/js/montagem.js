// Montagem do Battleworld: o magma vira o núcleo e cada domínio é uma peça que voa, gira e encaixa.
// As peças saem de uma divisão da esfera em células (uma por domínio, pela posição em data/dominios.json),
// então vizinhos encaixam sem buraco e trocar as posições depois só muda o JSON.
// Mesma regra de tools/textura_mundo.py: mar longe dos centros e o Escudo (nº 41) como muralha no sul.
import * as THREE from 'three';
import { criarCastelo } from './castelo.js';
import { dominiosP } from './dados.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// etapa 11 (teste, ?etapa11=1): peças feitas no Blender sobre as mesmas células (tools/blender/dominios/)
let gltf = null;
// contorno da peça: a aresta de cima de cada triângulo do paredão (o que tem um vértice lá embaixo, a 0,9 do raio)
function contorno(geo) {
  const p = geo.attributes.position, ix = geo.index.array, v = new THREE.Vector3(), seg = [];
  for (let t = 0; t < ix.length; t += 3) {
    const alto = [0, 1, 2].filter((k) => v.fromBufferAttribute(p, ix[t + k]).length() > R * .95);
    if (alto.length === 2) for (const k of alto) seg.push(p.getX(ix[t + k]), p.getY(ix[t + k]), p.getZ(ix[t + k]));
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
}
async function geoBlender(id, nivel, sufixo = '') {
  gltf ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const sc = (await gltf.loadAsync(new URL(`../models/dominios/${id}${sufixo}-n${nivel}.glb`, import.meta.url).href)).scene;
  sc.updateMatrixWorld(true);
  let geo = null, lava = null;   // meshopt guarda a escala no nó: a geometria leva a matriz junto
  sc.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (o.material.name === 'Lava') { o.material.flatShading = true; lava = new THREE.Mesh(g, o.material); }   // fendas que brilham (Limbo)
    else geo ??= g;
  });
  geo.computeVertexNormals();
  return { geo, lava };
}

const R = 1;                          // raio do planeta montado (o núcleo fica um pouco abaixo)
const PRIMEIROS = ['doomstadt', 'isle-of-agamotto', 'doomgard'];   // chegam um de cada vez, com ficha

// ruído de valor 3D, só para relevo e manchas (determinístico)
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), L = THREE.MathUtils.lerp;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
const fbm = (p, f, o = 0) => noise(p.x * f + o, p.y * f, p.z * f) * .6 + noise(p.x * f * 2.1, p.y * f * 2.1 + o, p.z * f * 2.1) * .3 + noise(p.x * f * 4.3, p.y * f * 4.3, p.z * f * 4.3 + o) * .1;
const D2R = Math.PI / 180;
const dirLL = (lat, lon) => new THREE.Vector3(Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R), Math.cos(lat * D2R) * Math.cos(lon * D2R));
const latDe = (p) => Math.asin(THREE.MathUtils.clamp(p.y, -1, 1)) / D2R, lonDe = (p) => Math.atan2(p.x, p.z) / D2R;
// mares do mapa: os mesmos pontos de tools/textura_mundo.py (pixels da imagem de trabalho -> latitude/longitude)
const pxLL = (px, py) => { const yn = THREE.MathUtils.clamp((348 - py) / 320, -.98, .98); return [Math.asin(yn) / D2R, THREE.MathUtils.clamp((px - 660) / 555 / Math.sqrt(1 - yn * yn) * 180, -179, 179)]; };
const MARES = [[330, 150], [470, 140], [820, 160], [960, 160], [560, 170], [730, 260], [745, 340], [770, 400], [230, 420],
  [330, 450], [400, 500], [180, 470], [470, 520], [560, 545], [880, 545], [790, 560], [760, 630], [1100, 180]].map((q) => dirLL(...pxLL(...q)));
const naMuralha = (p) => Math.abs(latDe(p) - (-47 + 2.5 * (fbm(p, 2, 77) - .5) * 2)) < 1.6 && Math.abs(lonDe(p)) < 160;

// relevo (h) e cor de cada tipo de terreno. Escolhas do site: os quadrinhos não descrevem relevo nem clima da maioria.
const C = (hex) => new THREE.Color(hex);
const neve = (p, c) => { const l = Math.abs(latDe(p)); return l > 46 ? c.lerp(C(0xdfe6ea), THREE.MathUtils.smoothstep(l + fbm(p, 9) * 8, 48, 60)) : c; };
const TERRENO = {
  // capital: lavouras em retalhos verdes
  doomstadt: () => (p) => {
    const cel = hash(Math.floor(p.x * 60), Math.floor(p.y * 60), Math.floor(p.z * 60));
    return { h: .012 + .006 * fbm(p, 9), c: C(cel < .33 ? 0x3f6a2a : cel < .66 ? 0x6f7a2e : 0x2f5a3a) };
  },
  // planalto de pedra com paredões
  doomgard: () => (p) => {
    const n = fbm(p, 6), degrau = THREE.MathUtils.smoothstep(n, .42, .5);
    return { h: .01 + degrau * .035 + fbm(p, 20) * .006, c: C(degrau > .5 ? 0x4e5a55 : 0x2f3a35).lerp(C(0x6b8278), fbm(p, 14) * .35) };
  },
  // retalhos: cada domínio ganha sua paleta (pelo número no mapa); neve perto dos polos
  'planície de retalhos': (d) => {
    const pal = [[0x4b6b2f, 0x7a7d34, 0x35553a], [0x8a6a32, 0xa58a45, 0x5e5a2c], [0x5a6b3a, 0x7c8a55, 0x44503a], [0x6a4f45, 0x8a7055, 0x4a3c36], [0x3d5f4a, 0x5d7f5a, 0x2c4a3e]][d.numero_no_mapa % 5];
    const guerra = /guerra/.test(d.clima), aranha = /aranha/.test(d.clima), o = d.numero_no_mapa * 3.7;
    return (p) => {
      const cel = hash(Math.floor(p.x * 55 + o), Math.floor(p.y * 55), Math.floor(p.z * 55)), c = C(pal[Math.floor(cel * 3)]);
      if (guerra && fbm(p, 30, o) > .62) c.lerp(C(0x1c1612), .8);                      // crateras
      if (aranha && Math.abs(Math.sin((p.x + p.z) * 140) * Math.sin(p.y * 140)) < .06) c.lerp(C(0xd8d8d0), .7);   // fios
      return { h: .011 + .008 * fbm(p, 8, o), c: neve(p, c) };
    };
  },
  // cidade: quarteirões em degraus escuros, janelas claras
  'torres de vidro e neon': (d) => (p) => {
    const q = [Math.floor(p.x * 90), Math.floor(p.y * 90), Math.floor(p.z * 90)], b = hash(q[0] + d.numero_no_mapa, q[1], q[2]);
    return { h: .01 + (b > .4 ? b * .03 : 0), c: C(b > .4 ? 0x1c2630 : 0x2b2f35).lerp(C(d.cor), b > .85 ? .6 : .08) };
  },
  // ilhas num mar raso
  'ilhas e mar': (d) => (p) => {
    const n = fbm(p, 7, d.numero_no_mapa), ilha = Math.max(0, n - .56) / .44;
    return ilha > 0 ? { h: .008 + ilha * .05, c: C(ilha > .35 ? 0x5d6b4a : 0xb59e6a) } : { h: .006, c: C(0x1d6f80).lerp(C(0x0c3a4a), .5 - n * .5) };
  },
  // dunas: cristas paralelas tortas pelo ruído
  'dunas ocre': (d) => (p) => {
    const s = Math.abs(Math.sin((p.x * .8 + p.z * .6) * 70 + fbm(p, 5, d.numero_no_mapa) * 9));
    return { h: .01 + s * .012, c: C(0x9c6a2e).lerp(C(0xd9a45c), s) };
  },
  // cânions: degraus vermelhos; vale de vegetação onde o clima é selva
  'cânions vermelhos': (d) => {
    const selva = /selva/.test(d.clima);
    return (p) => {
      const n = fbm(p, 6, d.numero_no_mapa), deg = Math.floor(n * 6) / 6;
      const c = C(0x6e2a1c).lerp(C(0xc0643a), deg);
      return { h: .01 + deg * .04, c: selva && deg < .45 ? C(0x2f5a2a).lerp(C(0x4a7a30), n) : c };
    };
  },
  // fendas de lava: basalto escuro, rachaduras acesas
  'fendas de lava': (d) => (p) => {
    const n = fbm(p, 9, d.numero_no_mapa), fenda = Math.abs(n - .5) < .03;
    return { h: fenda ? .006 : .014 + n * .01, c: fenda ? C(0xff5a1e) : C(0x1a1414).lerp(C(0x3a2420), n) };
  },
  // terra morta: cinza-esverdeado, rachado
  'terra morta cinzenta': (d) => (p) => {
    const n = fbm(p, 12, d.numero_no_mapa);
    return { h: .009 + n * .006, c: C(0x4a5246).lerp(C(0x6b7066), n).lerp(C(0x22251f), Math.abs(n - .5) < .02 ? .8 : 0) };
  },
  // o Escudo: muralha alta de pedra clara, com ameias pelo ruído
  shield: () => (p) => ({ h: .045 + (fbm(p, 60) > .5 ? .01 : 0), c: C(0x8a8478).lerp(C(0x5a564e), fbm(p, 25)) }),
};
const terreno = (d) => (TERRENO[d.id] || TERRENO[d.visual] || TERRENO['planície de retalhos'])(d);

// divide a esfera: cada triângulo vai para o domínio mais próximo (torcido pelo ruído, para as bordas não serem retas),
// vira mar se fica longe de todo centro, e vira muralha na faixa do Escudo. Também anota quem faz divisa com quem.
function dividir(seeds, detalhe) {
  const g = new THREE.IcosahedronGeometry(1, detalhe).toNonIndexed(), pos = g.attributes.position.array, tris = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(), w = new THREE.Vector3();
  const arestas = new Map(), viz = new Map(), k = (v) => `${Math.round(v.x * 1e4)},${Math.round(v.y * 1e4)},${Math.round(v.z * 1e4)}`;
  for (let t = 0; t < pos.length; t += 9) {
    a.fromArray(pos, t); b.fromArray(pos, t + 3); c.fromArray(pos, t + 6);
    m.copy(a).add(b).add(c).normalize();
    w.set(fbm(m, 3) - .5, fbm(m, 3, 9) - .5, fbm(m, 3, 17) - .5).multiplyScalar(.25).add(m).normalize();
    let id = null, bd = -2;
    for (const s of seeds) { const d = w.dot(s.d); if (d > bd) { bd = d; id = s.id; } }
    if (naMuralha(m)) id = 'shield';
    else if (id && Math.acos(bd) / D2R + fbm(m, 4, 9) * 10 > 24) id = null;
    tris.push([a.clone(), b.clone(), c.clone(), id]);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const e = [k(u), k(v)].sort().join('|'), outro = arestas.get(e);
      if (outro === undefined) arestas.set(e, id);
      else if (outro && id && outro !== id) {
        if (!viz.has(id)) viz.set(id, new Set()); if (!viz.has(outro)) viz.set(outro, new Set());
        viz.get(id).add(outro); viz.get(outro).add(id);
      }
    }
  }
  g.dispose();
  return { tris, viz };
}

// uma peça: o topo com relevo e cor, mais a parede lateral até o núcleo (para ter espessura quando voa)
// etapa 4: que fotografia aérea (Poly Haven, CC0) dá o relevo de cada terreno: [grama, rocha, areia, terra, lava]
const SOLO_NADA = [0, 0, 0, 0, 0];
const SOLO = { doomstadt: [1, 0, 0, 0, 0], doomgard: [0, 1, 0, 0, 0], shield: [0, 1, 0, 0, 0],
  'planície de retalhos': [.8, 0, 0, .2, 0], 'torres de vidro e neon': [0, .3, 0, .2, 0], 'ilhas e mar': [.4, 0, .6, 0, 0],
  'dunas ocre': [0, 0, 1, 0, 0], 'cânions vermelhos': [0, 1, 0, 0, 0], 'fendas de lava': [0, 0, 0, 0, 1], 'terra morta cinzenta': [0, 0, 0, 1, 0] };
const solo = (d) => (/guerra/.test(d.clima || '') ? [.3, 0, 0, .7, 0] : SOLO[d.id] || SOLO[d.visual] || SOLO['planície de retalhos']);
const soloUm = (w) => w.map((x) => (x === Math.max(...w) && x > 0 ? 1 : 0));   // celular: só o terreno de maior peso
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true, side: THREE.DoubleSide });
function peca(meus, fn, sol = SOLO_NADA) {
  const top = [], col = [], sl = [], k = (v) => `${Math.round(v.x * 1e5)},${Math.round(v.y * 1e5)},${Math.round(v.z * 1e5)}`;
  const alto = new Map(), cont = new Map();
  const up = (v) => { const key = k(v); if (!alto.has(key)) { const s = fn(v); alto.set(key, [v.clone().multiplyScalar(R + s.h), s.c]); } return alto.get(key); };
  for (const [a, b, c] of meus) {
    for (const v of [a, b, c]) { const [p, cor] = up(v); top.push(p.x, p.y, p.z); col.push(cor.r, cor.g, cor.b); sl.push(...sol); }
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const e = [k(u), k(v)].sort().join('|'); cont.set(e, (cont.get(e) || 0) + 1); }
  }
  // arestas de borda aparecem uma só vez dentro da peça
  const pedra = C(0x2a1a14);
  for (const [a, b, c] of meus) {
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      if (cont.get([k(u), k(v)].sort().join('|')) !== 1) continue;
      const [ut] = up(u), [vt] = up(v), ub = u.clone().multiplyScalar(R * .9), vb = v.clone().multiplyScalar(R * .9);
      for (const p of [ut, ub, vt, vt, ub, vb]) { top.push(p.x, p.y, p.z); col.push(pedra.r, pedra.g, pedra.b); sl.push(0, 1, 0, 0, 0); }   // paredão: rocha
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(top, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const a = new Float32Array(sl.length / 5 * 4), l = new Float32Array(sl.length / 5);
  for (let i = 0; i < l.length; i++) { a.set(sl.slice(i * 5, i * 5 + 4), i * 4); l[i] = sl[i * 5 + 4]; }
  g.setAttribute('aSolo', new THREE.BufferAttribute(a, 4)); g.setAttribute('aLava', new THREE.BufferAttribute(l, 1));
  g.computeVertexNormals();
  return new THREE.Mesh(g, MAT);
}

// pontos soltos sobre a peça (névoa, poeira, luzes), que giram devagar em volta do centro dela
function pontos(centro, n, raio, alt, cor, size, opacity, aditivo, vel = .05) {
  const p = new Float32Array(n * 3), tmp = new THREE.Vector3();
  for (let i = 0; i < n; i++) tmp.copy(centro).add(new THREE.Vector3().randomDirection().multiplyScalar(raio)).normalize().multiplyScalar(R + alt + Math.random() * alt).toArray(p, i * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const o = new THREE.Points(geo, new THREE.PointsMaterial({ color: cor, size, transparent: true, opacity, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending }));
  o.userData.tick = (t) => { o.quaternion.setFromAxisAngle(centro, t * vel); };
  return o;
}
const NUVEM = new THREE.MeshStandardMaterial({ color: 0xe8ecef, roughness: 1, transparent: true, opacity: .8 });

// clima de cada peça (preso nela, então voa junto). Nada pisca: tudo varia devagar.
function clima(d, centro, semTorre = false, anel = false) {
  const g = new THREE.Group(), up = centro.clone(), base = up.clone().multiplyScalar(R + .012);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up), ticks = [];
  const add = (o) => { g.add(o); if (o.userData.tick) ticks.push(o.userData.tick); };
  if (d.id === 'doomstadt') {
    // a torre da capital (desenho próprio) e um facho verde que pulsa devagar
    const torre = new THREE.Mesh(new THREE.ConeGeometry(.012, .12, 6), new THREE.MeshStandardMaterial({ color: 0x0b0f0d, roughness: .4, metalness: .6 }));
    torre.position.copy(base).addScaledVector(up, .06); torre.quaternion.copy(q);
    const facho = new THREE.Mesh(new THREE.CylinderGeometry(.004, .03, .5, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x2dff8a, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
    facho.position.copy(base).addScaledVector(up, .3); facho.quaternion.copy(q);
    if (!semTorre) g.add(torre, facho);   // etapa 3: o castelo novo, com a fenda verde, toma o lugar da torre e do facho
    ticks.push((t) => { facho.material.opacity = .22 + .14 * Math.sin(t * 1.6); });
  } else if (d.id === 'doomgard') {
    // tempestade parada sobre o planalto: nuvens escuras e um brilho azul por baixo
    const mat = new THREE.MeshStandardMaterial({ color: 0x20262c, roughness: 1, transparent: true, opacity: .85 });
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.03 + Math.random() * .03, 1), mat);
      const lado = new THREE.Vector3().randomDirection().projectOnPlane(centro).normalize();
      s.position.copy(centro).add(anel ? lado.multiplyScalar(.2 + Math.random() * .04) : new THREE.Vector3().randomDirection().multiplyScalar(.12)).normalize().multiplyScalar(R + (anel ? .07 : .1));
      g.add(s);
    }
    const luz = new THREE.PointLight(0x7ab8ff, 0, .5);
    luz.position.copy(up).multiplyScalar(R + .08);
    g.add(luz);
    ticks.push((t) => { luz.intensity = .12 + .1 * Math.sin(t * 1.3); });
  } else if (d.visual === 'ilhas e mar') add(pontos(centro, 260, .22, .02, 0xbfe8f0, .03, .35, false));            // névoa baixa
  else if (d.visual === 'torres de vidro e neon') add(pontos(centro, 160, .14, .012, d.cor, .018, .9, true, .01));  // luzes da cidade
  else if (d.visual === 'dunas ocre') add(pontos(centro, 220, .2, .015, 0xe0b070, .02, .45, false, .12));        // areia no vento
  else if (d.visual === 'cânions vermelhos') add(pontos(centro, 140, .18, .03, 0xc06040, .025, .3, false, .08));  // poeira
  else if (d.visual === 'fendas de lava') {
    const brasa = pontos(centro, 180, .16, .02, 0xff6a2a, .025, .8, true, .02);   // brasas subindo e descendo devagar
    const t0 = brasa.userData.tick; brasa.userData.tick = (t) => { t0(t); brasa.material.opacity = .55 + .25 * Math.sin(t * .9); };
    add(brasa);
  } else if (d.visual === 'terra morta cinzenta') add(pontos(centro, 240, .2, .015, 0x8a9086, .04, .35, false, .03)); // névoa cinza
  else if (d.id !== 'shield') {
    // retalhos: algumas nuvens baixas
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.018 + Math.random() * .016, 1), NUVEM);
      s.position.copy(centro).add(new THREE.Vector3().randomDirection().multiplyScalar(.12)).normalize().multiplyScalar(R + .035);
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), s.position.clone().normalize()); s.scale.set(1.8, .35, 1.8);   // nuvem achatada, não bola
      g.add(s);
    }
  }
  g.userData.tick = (t) => ticks.forEach((f) => f(t));
  return g;
}

const ease = (x) => x * x * (3 - 2 * x);
const janela = (m, a, b) => THREE.MathUtils.clamp((m - a) / (b - a), 0, 1);
const listar = (nomes) => nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0];

// roteiro na rolagem (m de 0 a 1): núcleo esfria; 3 peças com ficha; 4 ondas do norte ao sul; o Escudo; o mar enche; o planeta gira
const ESFRIA = .07, SOZINHAS = [[.08, .18], [.19, .29], [.3, .4]], ONDAS = [[.43, .53], [.54, .64], [.65, .75], [.76, .86]], ESCUDO = [.87, .91], MAR = [.9, .95];
// etapa 12 (teste, ?etapa12=1): a rolagem vira um tempo de filme com paradas onde se lê (cinematic-scroll/craft.md).
// Cada pouso ganha uma parada; entre elas o tempo acelera e desacelera. Tudo (peças, câmera, legendas) lê esse tempo.
// A 1ª parada é a abertura (a Terra se parte, o núcleo esfria): ela vale o dobro da rolagem, porque nesse trecho o palco
// ainda está subindo para a tela e a legenda só aparece depois.
const PARADAS = [.075, .18, .29, .4, .53, .64, .75, .86, .95, 1], PARADA = .05, PESO0 = 2.2;
const TABELA = (() => {
  const t = [[0, 0]]; let s = 0, antes = 0;
  for (const p of PARADAS) { s += (p - antes) * (antes ? 1 : PESO0); t.push([s, p]); s += PARADA; t.push([s, p]); antes = p; }
  return t.map(([x, y]) => [x / s, y]);
})();
const tempoFilme = (m) => {
  for (let i = 1; i < TABELA.length; i++) {
    const [x0, y0] = TABELA[i - 1], [x1, y1] = TABELA[i];
    if (m <= x1) return x1 === x0 ? y1 : y0 + (y1 - y0) * ease((m - x0) / (x1 - x0));
  }
  return 1;
};
const ONDA_NOME = ['No norte', 'Na faixa de cima do meio', 'Na faixa de baixo do meio', 'No sul'];

// as células de cada domínio (a mesma divisão serve para as peças do Blender: tools/blender/dominios/)
export async function celulas(nivel) {
  const dados = (await dominiosP).dominios.filter((d) => d.numero_no_mapa);
  const seeds = [];
  dados.forEach((d) => { if (d.id !== 'shield') [[d.posicao.lat, d.posicao.lon], ...(d.posicao.extra || [])].forEach(([la, lo]) => seeds.push({ id: d.id, d: dirLL(la, lo) })); });
  MARES.forEach((d) => seeds.push({ id: null, d }));
  return { dados, ...dividir(seeds, [28, 36, 44][nivel]) };
}

export async function criarMontagem({ space, cam, magma, fireRing, magmaU, low, nivel = low ? 0 : 2, reduce, e3 = false, e4 = false, e5 = false, e11 = false, e12 = false, e14 = false, terra = null }) {
  const { dados, tris, viz } = await celulas(nivel);
  const grupo = new THREE.Group();
  grupo.visible = false;
  space.add(grupo);

  // etapa 4 (interactive-topography): no modo mapa, curvas de nível tiradas da altura do terreno; relevo de fotografias
  // aéreas do Poly Haven (CC0) e basalto do hypbr (MIT), nos três eixos, só como luz e sombra (as cores seguem as do site);
  // e uma onda que corre pelas curvas a partir do domínio escolhido
  const tx = (f) => new THREE.TextureLoader().load(new URL(f, import.meta.url).href, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = e5 && low ? 1 : 4; });
  const topoU = { uMapa: { value: 0 }, uOndaDir: { value: new THREE.Vector3(0, 0, 1) }, uOndaT: { value: -1 }, uOndaF: { value: 1 }, uRocha: { value: null },
    uG: { value: null }, uR: { value: null }, uS: { value: null }, uT: { value: null }, uN: { value: null } };
  if (e4) {
    if (new URLSearchParams(location.search).has('depurar')) window.bwTopo = { topoU, MAT };   // só para o script de prova
    topoU.uRocha.value = tx('../tex/doomstadt/volcanic_basalt_rock_albedo_delit.webp');
    for (const [u, f] of [['uG', 'grama'], ['uR', 'rocha'], ['uS', 'areia'], ['uT', 'terra'], ['uN', 'neve']]) topoU[u].value = tx(`../tex/solo/${f}.webp`);
    if (e5 && low) MAT.defines = { TOPO_BAIXO: '' };   // celular: uma leitura por textura, pelo eixo mais de frente
    MAT.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, topoU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; attribute vec4 aSolo; attribute float aLava; varying vec4 vSolo; varying float vLava;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vSolo = aSolo; vLava = aLava;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOP; varying vec4 vSolo; varying float vLava; uniform float uMapa, uOndaT, uOndaF; uniform vec3 uOndaDir;
uniform sampler2D uRocha, uG, uR, uS, uT, uN;
float topoLinha(float lv) { float d = abs(fract(lv + .5) - .5); return 1. - smoothstep(0., fwidth(lv) * 1.1, d); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 dirP = normalize(vOP), w = pow(abs(dirP), vec3(4.)); w /= w.x + w.y + w.z;
vec2 ua = vOP.yz * 6., ub = vOP.xz * 6., uc = vOP.xy * 6.;
#ifdef TOPO_BAIXO
bool eX = w.x >= w.y && w.x >= w.z, eY = !eX && w.y >= w.z;
vec3 px = dFdx(vOP) * 6., py = dFdy(vOP) * 6.;
vec2 u1 = eX ? ua : eY ? ub : uc, g1 = eX ? px.yz : eY ? px.xz : px.xy, g2 = eX ? py.yz : eY ? py.xz : py.xy;
#define TRI(T) textureGrad(T, u1, g1, g2).r
#else
vec2 ax = dFdx(ua), ay = dFdy(ua), bx = dFdx(ub), by = dFdy(ub), cx = dFdx(uc), cy = dFdy(uc);
#define TRI(T) (textureGrad(T, ua, ax, ay).r * w.x + textureGrad(T, ub, bx, by).r * w.y + textureGrad(T, uc, cx, cy).r * w.z)
#endif
float det = .5;
if (uMapa > 0.) {
  float sn = smoothstep(.72, .86, abs(dirP.y)) * (1. - vLava);
  vec4 sw = vSolo * (1. - sn);
  det = .5 * max(0., 1. - dot(sw, vec4(1.)) - sn - vLava);
  if (sw.x > .001) det += sw.x * TRI(uG);
  if (sw.y > .001) det += sw.y * TRI(uR);
  if (sw.z > .001) det += sw.z * TRI(uS);
  if (sw.w > .001) det += sw.w * TRI(uT);
  if (sn > .001) det += sn * TRI(uN);
  if (vLava > .001) det += vLava * (.5 + (TRI(uRocha) - .3) * 1.4);
}
diffuseColor.rgb *= mix(1., det * 2., uMapa * .85);
float alt = (length(vOP) - 1.) / .004, linha = topoLinha(alt), mestra = topoLinha(alt / 5.);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .86, .62), uMapa * (linha * .18 + mestra * .34));
float onda = 0.;
if (uOndaT >= 0.) { float ang = acos(clamp(dot(dirP, uOndaDir), -1., 1.)); onda = exp(-pow((ang - uOndaT * .32) / .09, 2.)) * (1. - clamp(uOndaT / 4., 0., 1.)) * uOndaF; }
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.45, 1., .7), onda * .35 * uMapa);`)
      // relevo: a mesma imagem vira altura e inclina a normal (bump pelas derivadas da tela)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifndef TOPO_BAIXO
if (uMapa > 0.) {
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx);
  float dt = dot(dpx, r1);
  normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(det) * r1 + dFdy(det) * r2) * .004);
}
#endif`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.25, 1., .6) * onda * (.4 + linha * 1.1 + mestra * 1.2) * uMapa;');
    };
  }
  // atmosfera do planeta no mapa: borda clara pelo ângulo de visão (o ar vê mais espessura na borda)
  const ar = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 64, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vN, vV; void main(){ float f = pow(1. - max(dot(vN, vV), 0.), 2.6); gl_FragColor = vec4(vec3(.35, .75, .62) * f * 1.1, f); }' }));
  ar.visible = false; space.add(ar);

  // a ordem: os 3 primeiros, depois o resto por latitude (norte -> sul) em 4 ondas, e o Escudo por último
  const resto = dados.filter((d) => !PRIMEIROS.includes(d.id) && d.id !== 'shield').sort((a, b) => b.posicao.lat - a.posicao.lat);
  const porOnda = Math.ceil(resto.length / ONDAS.length), ondas = ONDAS.map((_, w) => resto.slice(w * porOnda, (w + 1) * porOnda));
  const vezes = new Map();
  PRIMEIROS.forEach((id, i) => vezes.set(id, SOZINHAS[i]));
  ondas.forEach((lista, w) => lista.forEach((d, j) => {
    // dentro da onda, uma peça começa logo depois da outra; cada voo dura metade da onda
    const [a, b] = ONDAS[w], ini = a + (b - a) * .5 * j / Math.max(1, lista.length - 1);
    vezes.set(d.id, [ini, ini + (b - a) * .5]);
  }));
  vezes.set('shield', ESCUDO);

  const pecas = [], trocas = [];
  for (const d of dados) {
    const meus = tris.filter((t) => t[3] === d.id);
    if (!meus.length) { console.warn('domínio sem área', d.id); continue; }
    const centro = d.id === 'shield' ? new THREE.Vector3(0, -.73, .68).normalize() : dirLL(d.posicao.lat, d.posicao.lon);
    // firme: o meio da terra firme da célula (centróide pela área). O castelo fica aqui: no centro dos dados a terra até o mar
    // é menor que o castelo e a muralha do sul ficava em cima da água. O número do mapa continua no centro dos dados.
    // etapa 14 (teste): só com ?etapa14=1, até o ok
    const firme = !e14 ? centro : meus.reduce((s, [a, b, c]) => s.addScaledVector(a.clone().add(b).add(c), b.clone().sub(a).cross(c.clone().sub(a)).length()), new THREE.Vector3()).normalize();
    const g = new THREE.Group(); g.add(peca(meus, terreno(d), e5 && low ? soloUm(solo(d)) : solo(d)), clima(d, centro, e3, e11)); grupo.add(g);
    // etapa 3: contorno que chega primeiro, já na posição final (3d-construction-sequence); fica fora do grupo que voa
    let fio = null;
    if (e3) {
      fio = new THREE.LineSegments(new THREE.EdgesGeometry(g.children[0].geometry, 35), new THREE.LineBasicMaterial({ color: 0xffc07a, transparent: true, opacity: 0, depthWrite: false }));
      fio.visible = false; grupo.add(fio);
    }
    // etapa 14 (teste): Doomstadt com a sombra de contato do castelo assada no Blender
    if (e11) trocas.push(geoBlender(d.id, nivel, e14 && d.id === 'doomstadt' ? '-sombra' : '').then(({ geo, lava }) => {
      const m = g.children[0], w = e5 && low ? soloUm(solo(d)) : solo(d), n = geo.attributes.position.count;   // o mesmo relevo fotográfico do mapa
      const a = new Float32Array(n * 4), l = new Float32Array(n).fill(w[4]);
      for (let i = 0; i < n; i++) a.set(w.slice(0, 4), i * 4);
      geo.setAttribute('aSolo', new THREE.BufferAttribute(a, 4)); geo.setAttribute('aLava', new THREE.BufferAttribute(l, 1));
      m.geometry.dispose(); m.geometry = geo;
      if (lava) m.add(lava);
      if (castelo) {   // o castelo pousa no chão novo: mede a altura da peça no centro do domínio
        // altura do chão no centro: média dos vértices a menos de 3° dele (o raio contra a malha atravessava o chão)
        const P = geo.attributes.position, w = new THREE.Vector3(); let soma = 0, n = 0;
        for (let i = 0; i < P.count; i++) { w.fromBufferAttribute(P, i); if (w.length() > R * .95 && w.angleTo(firme) < .052) { soma += w.length(); n++; } }
        if (n) castelo.grupo.position.copy(firme).multiplyScalar(soma / n - .8 * .024);
      }
      if (fio) { fio.geometry.dispose(); fio.geometry = contorno(geo); }
    }).catch((e) => console.warn('peça do Blender não carregou', d.id, e)));   // sem o arquivo, fica a peça do navegador
    let castelo = null;
    if (e3 && d.id === 'doomstadt') {
      castelo = criarCastelo({ morro: false });
      const h = terreno(d)(firme).h;
      castelo.grupo.position.copy(firme).multiplyScalar(R + h - .8 * .024);   // a base (y = .8) encosta no chão do domínio
      castelo.grupo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), firme);
      castelo.grupo.scale.setScalar(.024);
      g.add(castelo.grupo); castelo.construir(0);
    }
    const n = pecas.length;
    // de onde a peça vem: longe, fora do planeta, girada
    // etapa 12: cada peça vem de fora em linha reta, pela própria direção (a vista explodida ao contrário), quase sem girar
    const de = e12 ? centro.clone().multiplyScalar(2.6) : centro.clone().multiplyScalar(5).add(new THREE.Vector3(Math.sin(n * 2.3), .8, Math.cos(n * 1.7) + 1.5));
    const giro = new THREE.Quaternion().setFromEuler(e12 ? new THREE.Euler(.35 * (n % 2 ? 1 : -1), .25, 0) : new THREE.Euler(2.4 + n, 1.1 * n, .6));
    pecas.push({ id: d.id, dado: d, g, centro, foco: castelo ? firme : centro, de, giro, vez: vezes.get(d.id), viz: [...(viz.get(d.id) || [])], pulso: 0, fio, castelo });
    await new Promise((r) => setTimeout(r));          // um respiro por peça: a incursão não trava enquanto o planeta é montado
  }
  const porId = new Map(pecas.map((p) => [p.id, p]));

  // o mar: uma esfera que sobe do núcleo até a borda das peças
  const mar = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.MeshStandardMaterial({ color: 0x0e4a5c, roughness: .35, metalness: .1 }));
  mar.visible = false; grupo.add(mar);

  // etapa 12: a Terra que sobrou se parte. Uma casca com a textura da Terra, cortada nas mesmas células dos domínios,
  // aparece sobre o núcleo, racha (o magma brilha nas fendas) e cada pedaço sai pela própria direção antes das peças novas chegarem.
  const casca = [];
  if (e12) {
    const mat = new THREE.MeshStandardMaterial({ map: terra, emissiveMap: terra, emissive: terra ? 0x8a8a8a : 0, color: terra ? 0xffffff : 0x3a4a3a, roughness: .95, transparent: true, side: THREE.DoubleSide });   // brilho próprio: a Terra se lê mesmo contra o magma
    const uvDe = (v) => [(Math.atan2(v.x, v.z) / Math.PI + 1) / 2, Math.asin(THREE.MathUtils.clamp(v.y, -1, 1)) / Math.PI + .5];
    for (const d of dados) {
      const meus = tris.filter((t) => t[3] === d.id); if (!meus.length) continue;
      const c = meus.reduce((s, [a, b, cc]) => s.add(a).add(b).add(cc), new THREE.Vector3()).normalize();
      const pos = [], uv = [];
      for (const [a, b, cc] of meus) {
        const us = [a, b, cc].map(uvDe);
        if (Math.max(...us.map((u) => u[0])) - Math.min(...us.map((u) => u[0])) > .5) us.forEach((u) => { if (u[0] < .5) u[0] += 1; });   // triângulo que cruza a costura do mapa
        for (const [i, v] of [a, b, cc].entries()) { const w = v.clone().lerp(c, .04).normalize(); pos.push(w.x, w.y, w.z); uv.push(...us[i]); }   // encolhe um pouco: a fenda mostra o magma
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, mat); mesh.visible = false; grupo.add(mesh);
      const h = hash(c.x, c.y, c.z);
      casca.push({ mesh, c, eixo: new THREE.Vector3(c.z, h - .5, -c.x).normalize(), atraso: h * .3, mat });
    }
  }

  // legendas: nomes, resumo, governante, origem e confiança saem do arquivo de dados
  const nome = (id) => porId.get(id)?.dado.nome_pt;
  const ficha = (d) => `<h3>${d.nome_pt}</h3><p>${d.resumo}</p><small>Governante: ${d.governante} · Origem: ${d.origem_hq} · Confiança: ${d.confianca} · nº ${d.numero_no_mapa} no mapa da HQ</small>`;
  const legendas = [
    ...PRIMEIROS.map((id, i) => ({ s: i + 1, html: ficha(porId.get(id).dado) })),
    ...ondas.map((lista, w) => ({ s: 5 + w, html: `<h3>${ONDA_NOME[w]}</h3><p>${listar(lista.map((d) => d.nome_pt))}.</p><small>${lista.length} domínios · posições aproximadas, pelo mapa da HQ de 2015</small>` })),
    { s: 9, html: ficha(porId.get('shield').dado) },
    { s: 10, html: `<h3>Battleworld</h3><p>${pecas.length} domínios no lugar, com mares entre eles. O Escudo fecha o sul.</p>` },
  ];
  const centroOnda = ondas.map((lista) => lista.reduce((s, d) => s.add(porId.get(d.id)?.centro || new THREE.Vector3()), new THREE.Vector3()).normalize());

  // etapa 12: câmera por chaves, uma por parada; entre duas paradas ela vai de uma chave à outra pelo mesmo tempo
  const alvo = (foco) => foco.clone().add(new THREE.Vector3(0, .25, .35)).normalize();
  const CHAVES = [
    null,                                                            // abertura: a câmera fica onde a incursão terminou
    ...PRIMEIROS.map((id) => ({ dir: alvo(porId.get(id).centro), dist: 4.2 })),
    ...centroOnda.map((c) => ({ dir: alvo(c), dist: 3.6 })),
    { dir: alvo(porId.get('shield').centro), dist: 3.6 },
    { dir: alvo(new THREE.Vector3(0, .35, 1).normalize()), dist: 4.3 },   // afasta: o mundo inteiro
    { dir: alvo(new THREE.Vector3(0, .35, 1).normalize()), dist: 4.3 },
  ];
  const camDir = new THREE.Vector3(0, 0, 1), alvoDir = new THREE.Vector3(), q0 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  let camDist = 0, tAntes = 0, novos = 0, ondaIni = -1;
  await Promise.all(trocas);
  return {
    legendas,
    pecas: pecas.map((p) => ({ id: p.id, dado: p.dado, centro: p.centro, foco: p.foco, viz: p.viz })),
    esconder() { grupo.visible = false; ar.visible = false; topoU.uMapa.value = 0; },
    // etapa 4: qual domínio está sob o raio (dedo, mouse); realce de passar e de escolher; onda a partir do escolhido
    pegar(raio) { const hit = raio.intersectObjects(pecas.map((p) => p.g.children[0]), false)[0]; return hit && pecas.find((p) => p.g.children[0] === hit.object)?.id; },
    realcar(passar, escolhido) { for (const p of pecas) p.realce = p.id === escolhido ? 'sel' : p.id === passar ? 'passar' : null; },
    onda(id, t, forca = 1) { const p = porId.get(id); if (!p || reduce) return; topoU.uOndaDir.value.copy(p.centro); topoU.uOndaT.value = 0; topoU.uOndaF.value = forca; ondaIni = t; },
    // conferência: maior desvio de posição, giro e escala de todas as peças (0 em m = 1)
    conferir() { let d = 0; for (const p of pecas) d = Math.max(d, p.g.position.length(), 1 - Math.abs(p.g.quaternion.w), Math.abs(p.g.scale.x - 1), p.fio?.visible ? 1 : 0); return d; },
    // etapa 12: legenda ativa e quanto ela aparece, pela rolagem crua (entra em 6-22% da janela, sai em 83-95%; a última fica)
    legenda(m) {
      const meio = PARADAS.map((_, i) => (TABELA[2 * i][0] + TABELA[2 * i + 1][0]) / 2), S = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10];
      const jan = [[0, meio[0], -1], ...meio.map((a, i) => [a, meio[i + 1] ?? 2, S[i]])];   // antes da 1ª janela: nenhuma legenda
      const [a, b, s] = jan.find(([a, b]) => m < b) || jan.at(-1), f = (m - a) / (b - a);
      const entra = s < 0 ? 0 : THREE.MathUtils.smoothstep(f, .06, .22), sai = b > 1 ? 0 : THREE.MathUtils.smoothstep(f, .83, .95);
      return { s, a: entra * (1 - sai) };
    },
    novos() { const n = novos; novos = 0; return n; },   // peças que acabaram de assentar (para o som)
    // modo mapa: o planeta pronto, girado por q (quaternion), câmera a dist do centro
    mapa(t, q, dist, inc = 0) {
      grupo.visible = true; grupo.quaternion.copy(q);
      for (const k of casca) k.mesh.visible = false;
      magma.visible = true; magma.scale.setScalar(.88); fireRing.visible = false; magmaU.uTime.value = t; magmaU.uGlow.value = 1;
      for (const p of pecas) { p.g.visible = true; p.g.position.set(0, 0, 0); p.g.quaternion.identity(); p.g.scale.setScalar(1); p.g.children[1].userData.tick(t); if (p.fio) p.fio.visible = false; p.castelo?.construir(1); }
      mar.visible = true; mar.scale.setScalar(R + .004);
      topoU.uMapa.value = e4 ? 1 : 0; ar.visible = e4;
      if (topoU.uOndaT.value >= 0 && ondaIni >= 0) { topoU.uOndaT.value = t - ondaIni; if (t - ondaIni > 4) { topoU.uOndaT.value = -1; ondaIni = -1; } }
      for (const p of pecas) if (p.fio && p.realce) { p.fio.visible = true; p.fio.material.opacity = p.realce === 'sel' ? .9 : .55; p.fio.material.color.set(p.realce === 'sel' ? 0x5dffa8 : 0xfff0c8); }
      // inc > 0: a câmera se inclina sobre o domínio da frente (o castelo aparece de lado), sem tirá-lo do centro
      if (inc > .001) { const h = dist - R, z = R + .01; cam.position.set(0, -Math.sin(inc) * h, z + Math.cos(inc) * h); cam.lookAt(0, 0, z + .07 * Math.min(1, inc)); }
      else { cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0); }
      camDist = 0;                                                    // ao voltar para a montagem, a câmera recomeça certa
    },
    // m: 0-1 na seção da montagem; devolve o índice da legenda ativa
    render(m, t, baseZ) {
      if (e12) m = tempoFilme(m);
      grupo.visible = true; grupo.quaternion.identity(); ar.visible = false; topoU.uMapa.value = 0;
      // 1) o último quadro da incursão: magma .6, anel 1, câmera em baseZ + 1.5. Daqui o núcleo cresce e esfria.
      const esfria = ease(janela(m, 0, ESFRIA));
      magma.visible = true; magma.scale.setScalar(.6 + (.88 - .6) * esfria);
      fireRing.visible = esfria < 1; fireRing.scale.setScalar(.96 * (1 + esfria * 2)); fireRing.material.opacity = 1 - esfria;
      magmaU.uTime.value = t;
      if (e12) {   // a casca: aparece (0 a .006), racha e se abre (.018 a .075); com movimento reduzido só esmaece
        const vis = janela(m, 0, .006) * (1 - janela(m, .05, .078)), raio = (.6 + (.88 - .6) * esfria) * 1.015;
        casca[0] && (casca[0].mat.opacity = vis);
        for (const k of casca) {
          const f = reduce ? 0 : ease(janela(m, .018 + k.atraso * .03, .075));
          k.mesh.visible = vis > 0;
          k.mesh.position.copy(k.c).multiplyScalar(f * 1.4);
          k.mesh.quaternion.setFromAxisAngle(k.eixo, f * .9);
          k.mesh.scale.setScalar(raio);
        }
      }
      let pulsoMax = 0;
      for (const p of pecas) {
        const [a, b] = p.vez, f = janela(m, a, b), e = ease(f);
        p.g.visible = f > 0;
        if (reduce) { p.g.position.set(0, 0, 0); p.g.quaternion.identity(); p.g.scale.setScalar(Math.max(e, .001)); }
        else if (e3) {
          // peça rígida: posição final + caminho × resto², giro pelo mesmo resto; o fio acende antes e some depois do pouso
          const solido = THREE.MathUtils.clamp((f - .12) / .88, 0, 1), resto = 1 - solido;
          p.g.visible = solido > 0;
          p.g.position.copy(p.de).multiplyScalar(resto * resto);
          p.g.quaternion.slerpQuaternions(q0, p.giro, resto * resto);
          p.g.scale.setScalar(1);
          const a = THREE.MathUtils.smoothstep(f / .35, 0, .28) * (1 - THREE.MathUtils.smoothstep(solido, .7, 1));
          p.fio.visible = a > .01; p.fio.material.opacity = a * .55;
        } else {
          // voa em arco, gira até a posição, assenta no fim
          p.g.position.copy(p.de).multiplyScalar(1 - e).addScaledVector(p.centro, Math.sin(e * Math.PI) * .6);
          p.g.quaternion.slerpQuaternions(p.giro, q0, ease(janela(f, .2, .9)));
          p.g.scale.setScalar(1);
        }
        const pouso = janela(m, b - .005, b + .025), antes = p.pulso;
        p.pulso = pouso > 0 && pouso < 1 ? Math.sin(pouso * Math.PI) : 0;
        pulsoMax = Math.max(pulsoMax, p.pulso);
        if (!antes && p.pulso) novos++;
        if (p.g.visible) p.g.children[1].userData.tick(t);
        if (p.castelo) p.castelo.construir(reduce ? (m >= b ? 1 : 0) : ease(janela(m, b - .03, b + .05)));   // sobe do pouso para cima
      }
      // os vizinhos (quem faz divisa) já encaixados sobem e voltam quando uma peça assenta ao lado
      if (!reduce) for (const p of pecas) {
        if (m < p.vez[1]) continue;
        let r = 0; for (const id of p.viz) r = Math.max(r, porId.get(id)?.pulso || 0);
        p.g.scale.setScalar(1 + r * .025);
      }
      magmaU.uGlow.value = 2.5 - 1.5 * esfria + pulsoMax * 1.2;   // 2.5 = brilho do último quadro da incursão
      const sobe = ease(janela(m, ...MAR));
      mar.visible = sobe > 0; mar.scale.setScalar(.9 + (R + .004 - .9) * sobe);

      // qual parte do roteiro está na tela (para a legenda e a câmera)
      let ativa = 0, foco = null, longe = false;
      SOZINHAS.forEach(([a, b], i) => { if (m >= a - .01 && m < b + .01) { ativa = i + 1; foco = porId.get(PRIMEIROS[i]).centro; } });
      ONDAS.forEach(([a, b], w) => { if (m >= a - .02 && m < b + .01) { ativa = 5 + w; foco = centroOnda[w]; longe = true; } });
      if (m >= ESCUDO[0] - .01 && m < MAR[0]) { ativa = 9; foco = porId.get('shield').centro; longe = true; }
      if (m >= MAR[0]) { ativa = 10; longe = true; }
      if (!foco) foco = m < .42 ? porId.get(PRIMEIROS[Math.min(2, Math.floor((m - .08) / .11))] || PRIMEIROS[0])?.centro : centroOnda[0];
      if (m >= MAR[0]) foco = new THREE.Vector3(0, .35, 1).normalize();

      // câmera: de cima do lugar onde a peça (ou a onda) encaixa; mais longe nas ondas, para caber o planeta todo
      const caber = 1 / Math.min(1, cam.aspect * 1.3);
      alvoDir.copy(foco).add(new THREE.Vector3(0, .25, .35)).normalize();
      if (m > .94) alvoDir.applyAxisAngle(Y, (m - .94) * 9);                  // no fim, o planeta gira
      const alvoDist = (longe ? 3.6 : 4.2) * caber;
      const perto = ease(janela(m, .01, .1));
      const dt = Math.min(.25, t - tAntes); tAntes = t;
      if (m < .01 || !camDist) { camDir.set(0, 0, 1); camDist = baseZ + 1.5; }
      if (m >= .01) {
        // segue o alvo com suavidade, pelo relógio (rolar para trás funciona igual); no começo, sai do quadro da incursão
        const k = reduce ? 1 : 1 - Math.exp(-dt * 3);
        camDir.lerp(new THREE.Vector3(0, 0, 1).lerp(alvoDir, perto).normalize(), k).normalize();
        camDist += (THREE.MathUtils.lerp(baseZ + 1.5, alvoDist, perto) - camDist) * k;
      }
      if (e12) {   // pura função do tempo: rolar para trás refaz o mesmo caminho, e o mesmo tempo dá o mesmo quadro
        let i = PARADAS.findIndex((p) => m <= p); if (i < 0) i = PARADAS.length - 1;
        const a = i ? PARADAS[i - 1] : .01, f = ease(janela(m, a, PARADAS[i]));
        const inicio = { dir: new THREE.Vector3(0, 0, 1), dist: (baseZ + 1.5) / caber };
        const de = (i && CHAVES[i - 1]) || inicio, para = CHAVES[i] || inicio;
        camDir.copy(de.dir).lerp(para.dir, f).normalize();
        if (m > .94) camDir.applyAxisAngle(Y, (m - .94) * 9);
        camDist = THREE.MathUtils.lerp(de.dist, para.dist, f) * caber;
      }
      cam.position.copy(camDir).multiplyScalar(camDist);
      cam.lookAt(0, 0, 0);
      return ativa;
    },
  };
}

// para a cena de teste das peças do Blender (tools/cena-teste/dominios.html)
export { peca, terreno, solo, dirLL, MAT };
