// Montagem do Battleworld: o magma vira o núcleo e cada domínio é uma peça que voa, gira e encaixa.
// As peças saem de uma divisão da esfera em células (uma por domínio, pela posição em data/dominios.json),
// então vizinhos encaixam sem buraco e trocar as posições depois só muda o JSON.
import * as THREE from 'three';

const R = 1;                          // raio do planeta montado (o núcleo fica um pouco abaixo)
// cenário de cada peça pronta: relevo (h), cor e clima. Os demais domínios entram na próxima etapa.
const PRONTOS = ['doomstadt', 'isle-of-agamotto', 'doomgard'];

// ruído de valor 3D, só para relevo e manchas (determinístico)
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), L = THREE.MathUtils.lerp;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
const fbm = (p, f) => noise(p.x * f, p.y * f, p.z * f) * .6 + noise(p.x * f * 2.1, p.y * f * 2.1, p.z * f * 2.1) * .3 + noise(p.x * f * 4.3, p.y * f * 4.3, p.z * f * 4.3) * .1;
const dirLL = (lat, lon) => { const a = THREE.MathUtils.degToRad(lat), b = THREE.MathUtils.degToRad(lon); return new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)); };

// relevo e cor de cada domínio pronto. Escolhas do site (os quadrinhos não descrevem relevo nem clima destes domínios).
const C = (hex) => new THREE.Color(hex);
const CENARIO = {
  // capital: planície de lavouras em retalhos (manchas pela célula), luz verde
  doomstadt: (p) => {
    const cel = hash(Math.floor(p.x * 60), Math.floor(p.y * 60), Math.floor(p.z * 60));
    return { h: .012 + .006 * fbm(p, 9), c: C(cel < .33 ? 0x3f6a2a : cel < .66 ? 0x6f7a2e : 0x2f5a3a) };
  },
  // ilhas num mar raso: quase tudo água; só os picos do ruído saem dela
  'isle-of-agamotto': (p) => {
    const n = fbm(p, 7), ilha = Math.max(0, n - .56) / .44;
    return ilha > 0 ? { h: .008 + ilha * .05, c: C(ilha > .35 ? 0x5d6b4a : 0xb59e6a) } : { h: .006, c: C(0x1d6f80).lerp(C(0x0c3a4a), .5 - n * .5) };
  },
  // planalto de pedra com paredões: degrau forte no ruído
  doomgard: (p) => {
    const n = fbm(p, 6), degrau = THREE.MathUtils.smoothstep(n, .42, .5);
    return { h: .01 + degrau * .035 + fbm(p, 20) * .006, c: C(degrau > .5 ? 0x4e5a55 : 0x2f3a35).lerp(C(0x6b8278), fbm(p, 14) * .35) };
  },
};

// divide a esfera: cada triângulo vai para o domínio mais próximo (com uma torção de ruído, para as bordas não serem retas)
function dividir(seeds, detalhe) {
  const g = new THREE.IcosahedronGeometry(1, detalhe).toNonIndexed(), pos = g.attributes.position.array, tris = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
  for (let t = 0; t < pos.length; t += 9) {
    a.fromArray(pos, t); b.fromArray(pos, t + 3); c.fromArray(pos, t + 6);
    m.copy(a).add(b).add(c).normalize();
    const w = m.clone().addScaledVector(new THREE.Vector3(fbm(m, 3) - .5, fbm(m.clone().addScalar(9), 3) - .5, fbm(m.clone().addScalar(17), 3) - .5), .25).normalize();
    let best = -1, bd = -2;
    seeds.forEach((s, i) => { const d = w.dot(s.d); if (d > bd) { bd = d; best = i; } });
    tris.push([a.clone(), b.clone(), c.clone(), best]);
  }
  g.dispose();
  return tris;
}

// uma peça: o topo com relevo e cor, mais a parede lateral até o núcleo (para ter espessura quando voa)
function peca(tris, idx, id) {
  const meus = tris.filter((t) => t[3] === idx), fn = CENARIO[id], top = [], col = [], k = (v) => v.toArray().map((n) => n.toFixed(5)).join();
  const alto = new Map(), cont = new Map();
  const up = (v) => { const key = k(v); if (!alto.has(key)) { const s = fn(v); alto.set(key, [v.clone().multiplyScalar(R + s.h), s.c]); } return alto.get(key); };
  for (const [a, b, c] of meus) {
    for (const v of [a, b, c]) { const [p, cor] = up(v); top.push(p.x, p.y, p.z); col.push(cor.r, cor.g, cor.b); }
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const e = [k(u), k(v)].sort().join('|'); cont.set(e, (cont.get(e) || 0) + 1); }
  }
  // arestas de borda aparecem uma só vez dentro da peça
  const pedra = C(0x2a1a14);
  for (const [a, b, c] of meus) {
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      if (cont.get([k(u), k(v)].sort().join('|')) !== 1) continue;
      const [ut] = up(u), [vt] = up(v), ub = u.clone().multiplyScalar(R * .9), vb = v.clone().multiplyScalar(R * .9);
      for (const p of [ut, ub, vt, vt, ub, vb]) { top.push(p.x, p.y, p.z); col.push(pedra.r, pedra.g, pedra.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(top, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true, side: THREE.DoubleSide }));
  const centro = meus.reduce((s, t) => s.add(t[0]), new THREE.Vector3()).normalize();
  return { mesh, centro };
}

// clima de cada peça (preso nela, então voa junto)
function clima(id, centro) {
  const g = new THREE.Group(), up = centro.clone(), base = up.clone().multiplyScalar(R + .012);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  if (id === 'doomstadt') {
    // a torre da capital (desenho próprio) e um facho verde que pulsa devagar
    const torre = new THREE.Mesh(new THREE.ConeGeometry(.012, .12, 6), new THREE.MeshStandardMaterial({ color: 0x0b0f0d, roughness: .4, metalness: .6 }));
    torre.position.copy(base).addScaledVector(up, .06); torre.quaternion.copy(q);
    const facho = new THREE.Mesh(new THREE.CylinderGeometry(.004, .03, .5, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x2dff8a, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
    facho.position.copy(base).addScaledVector(up, .3); facho.quaternion.copy(q);
    g.add(torre, facho);
    g.userData.tick = (t) => { facho.material.opacity = .22 + .14 * Math.sin(t * 1.6); };
  } else if (id === 'isle-of-agamotto') {
    // névoa baixa entre as ilhas
    const n = 260, p = new Float32Array(n * 3), tmp = new THREE.Vector3();
    for (let i = 0; i < n; i++) { tmp.copy(centro).add(new THREE.Vector3().randomDirection().multiplyScalar(.22)).normalize().multiplyScalar(R + .02 + Math.random() * .02); tmp.toArray(p, i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const nevoa = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfe8f0, size: .03, transparent: true, opacity: .35, depthWrite: false }));
    g.add(nevoa);
    g.userData.tick = (t) => { nevoa.rotation.copy(new THREE.Euler(0, 0, 0)); nevoa.rotateOnAxis(centro, t * .05); };
  } else {
    // tempestade parada sobre o planalto: nuvens escuras e um brilho azul por baixo (sobe e desce devagar, sem piscar)
    const mat = new THREE.MeshStandardMaterial({ color: 0x20262c, roughness: 1, transparent: true, opacity: .85 });
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.03 + Math.random() * .03, 1), mat);
      s.position.copy(centro).add(new THREE.Vector3().randomDirection().multiplyScalar(.12)).normalize().multiplyScalar(R + .1);
      g.add(s);
    }
    const luz = new THREE.PointLight(0x7ab8ff, 0, .5);
    luz.position.copy(up).multiplyScalar(R + .08);
    g.add(luz);
    g.userData.tick = (t) => { luz.intensity = .12 + .1 * Math.sin(t * 1.3); };
  }
  return g;
}

const ease = (x) => x * x * (3 - 2 * x);
const janela = (m, a, b) => THREE.MathUtils.clamp((m - a) / (b - a), 0, 1);

export async function criarMontagem({ space, cam, magma, fireRing, magmaU, low, reduce }) {
  const dados = (await (await fetch('data/dominios.json')).json()).dominios.filter((d) => d.numero_no_mapa);
  const seeds = [];
  dados.forEach((d) => [[d.posicao.lat, d.posicao.lon], ...(d.posicao.extra || [])].forEach(([la, lo]) => seeds.push({ id: d.id, d: dirLL(la, lo) })));
  const tris = dividir(seeds, low ? 32 : 44);
  const grupo = new THREE.Group();
  grupo.visible = false;
  space.add(grupo);
  const pecas = PRONTOS.map((id, n) => {
    const idx = seeds.findIndex((s) => s.id === id), { mesh, centro } = peca(tris, idx, id);
    const g = new THREE.Group(); g.add(mesh, clima(id, centro)); grupo.add(g);
    // de onde a peça vem: longe, fora do planeta, girada
    const de = centro.clone().multiplyScalar(5).add(new THREE.Vector3(n - 1, .8, 2)), giro = new THREE.Quaternion().setFromEuler(new THREE.Euler(2.4 + n, 1.1 * n, .6));
    return { id, g, centro, de, giro, dado: dados.find((d) => d.id === id) };
  });

  // a vez de cada peça na rolagem: núcleo esfria até .12; cada peça ocupa uma faixa; o resto é o planeta girando
  const VEZ = [[.14, .36], [.38, .6], [.62, .84]];
  const camDir = new THREE.Vector3(), alvo = new THREE.Vector3(0, 0, 1), q0 = new THREE.Quaternion();
  return {
    pecas,
    esconder() { grupo.visible = false; },
    // m: 0-1 na seção da montagem; devolve o índice da legenda ativa
    render(m, t, baseZ) {
      grupo.visible = true;
      // 1) o último quadro da incursão: magma .6, anel 1, câmera em baseZ + 1.5. Daqui o núcleo cresce e esfria.
      const esfria = ease(janela(m, 0, .12));
      magma.visible = true; magma.scale.setScalar(.6 + (.88 - .6) * esfria);
      fireRing.visible = esfria < 1; fireRing.scale.setScalar(.96 * (1 + esfria * 2)); fireRing.material.opacity = 1 - esfria;
      magmaU.uTime.value = t;
      let reage = 0, ativa = m < .12 ? 0 : 4;
      pecas.forEach((p, i) => {
        const [a, b] = VEZ[i], f = janela(m, a, b), e = ease(f);
        p.g.visible = f > 0;
        if (reduce) { p.g.position.set(0, 0, 0); p.g.quaternion.identity(); p.g.scale.setScalar(Math.max(e, .001)); }
        else {
          // voa em arco, gira até a posição, encaixa no fim (último 10% assenta)
          p.g.position.copy(p.de).multiplyScalar(1 - e).addScaledVector(p.centro, Math.sin(e * Math.PI) * .6);
          p.g.quaternion.slerpQuaternions(p.giro, q0, ease(janela(f, .2, .9)));
          p.g.scale.setScalar(1);
        }
        // os vizinhos já encaixados reagem quando uma peça assenta (sobem e voltam)
        const pouso = janela(m, b - .02, b + .05);
        if (pouso > 0 && pouso < 1) reage = Math.max(reage, Math.sin(pouso * Math.PI));
        p.g.children[1].userData.tick?.(t);
        if (m >= a && m < b + .02) ativa = i + 1;
      });
      pecas.forEach((p, i) => { if (janela(m, VEZ[i][0], VEZ[i][1]) >= 1) p.g.scale.setScalar(1 + reage * .02); });
      magmaU.uGlow.value = 2.5 - 1.5 * esfria + reage * 1.5;   // 2.5 = brilho do último quadro da incursão
      // câmera: sai do enquadramento da incursão e vai mirando a peça da vez (de cima do lugar onde ela encaixa)
      const foco = pecas[Math.max(0, Math.min(2, ativa - 1))].centro;
      const perto = ease(janela(m, .02, .16));
      camDir.copy(alvo).lerp(foco.clone().add(new THREE.Vector3(0, .25, .35)).normalize(), perto).normalize();
      if (m > .86) camDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), (m - .86) * 3);   // no fim, o planeta gira
      cam.position.copy(camDir).multiplyScalar(THREE.MathUtils.lerp(baseZ + 1.5, 4.2 / Math.min(1, cam.aspect * 1.3), perto));   // em pé, mais longe para o planeta caber
      cam.lookAt(0, 0, 0);
      grupo.rotation.y = 0;
      return ativa;
    },
  };
}
