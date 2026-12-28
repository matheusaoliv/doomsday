// Etapa 2 da incursão (teste com ?etapa2=1). Cada parte segue uma skill:
// raios em árvore (lightning-energy-skill-vfx), impacto com trauma, pausa e clarão limitado (game-feel),
// Terra que se desfaz em grãos pelo tempo da cena (hover-particle-dissolve, sem mouse),
// relâmpagos no céu do chão (threejs-weather), corte com separação de cor pela velocidade (design-motion-for-shot-transitions).
import * as THREE from 'three';

// ---------------------------------------------------------------- menos clarões e tremor
const CHAVE = 'bw-calmo';
const salvo = localStorage.getItem(CHAVE);
export const calmo = { on: salvo !== null ? salvo === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches };
export function botaoCalmo(depoisDe) {
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'calmoBtn'; b.title = 'Reduzir clarões e tremor';
  const pinta = () => { b.setAttribute('aria-pressed', String(calmo.on)); b.textContent = calmo.on ? 'Clarões: reduzidos' : 'Clarões: normais'; b.setAttribute('aria-label', `Clarões e tremor: ${calmo.on ? 'reduzidos' : 'normais'}`); };
  b.addEventListener('click', () => { calmo.on = !calmo.on; localStorage.setItem(CHAVE, calmo.on ? '1' : '0'); pinta(); });
  pinta(); depoisDe.after(b); return b;
}

// ---------------------------------------------------------------- impacto (game-feel)
// trauma: o tremor é trauma², feito de senos somados e caindo com o tempo (nunca sorteio por quadro)
// clarão: até 3 por segundo; com "reduzidos", vira um escurecer leve
const camada = Object.assign(document.createElement('div'), { className: 'inc-clarao' });
camada.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:#fff1de;opacity:0;mix-blend-mode:screen';
export function criarSentir(canvas) {
  canvas.after(camada);   // logo acima do canvas, embaixo do texto
  let trauma = 0, clarao = 0, escuro = 0, antes = performance.now() / 1000;
  const recentes = [];
  return {
    bater(nivel) { trauma = Math.min(1, trauma + nivel * (calmo.on ? .25 : 1)); },
    clarear(a) {
      const agora = performance.now() / 1000;
      while (recentes.length && agora - recentes[0] > 1) recentes.shift();
      if (calmo.on || recentes.length >= 3) { escuro = Math.max(escuro, .32 * a); return; }
      recentes.push(agora); clarao = Math.max(clarao, a);
    },
    // devolve o deslocamento da câmera e atualiza o clarão; usa tempo real (o tremor não para na pausa)
    passo(t) {
      const agora = performance.now() / 1000, dt = Math.min(.1, agora - antes); antes = agora;
      trauma = Math.max(0, trauma - dt * 1.1);
      clarao *= Math.exp(-dt / .07); escuro *= Math.exp(-dt / .25);
      camada.style.opacity = (clarao * .18).toFixed(3);
      camada.style.background = escuro > clarao ? '#000' : '#fff1de';
      camada.style.mixBlendMode = escuro > clarao ? 'multiply' : 'screen';
      if (escuro > clarao) camada.style.opacity = escuro.toFixed(3);
      const s = trauma * trauma * .2;
      return { x: s * (Math.sin(t * 37) * .6 + Math.sin(t * 61 + 1.3) * .4), y: s * (Math.sin(t * 43 + 2.1) * .6 + Math.sin(t * 71) * .4) * .8, forca: trauma * trauma };
    },
    zerar() { trauma = clarao = escuro = 0; camada.style.opacity = 0; },
  };
}

// ---------------------------------------------------------------- raios em árvore (lightning-energy-skill-vfx)
// tronco por deslocamento do ponto médio (o desvio cai ×0,58 por nível), garfos e garfos de garfos;
// o formato só muda a 30 Hz e fica alguns ticks parado; o líder cresce do começo para o fim e brilha ao ligar
export function criarRaios(scene, MAX = 9000) {
  const pos = new Float32Array(MAX * 6), cor = new Float32Array(MAX * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3).setUsage(THREE.DynamicDrawUsage));
  const linhas = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  linhas.frustumCulled = false; scene.add(linhas);
  const segs = [];   // [ax,ay,az,bx,by,bz, brilho, chegada(s)]
  const v = () => new THREE.Vector3();
  function galho(a, b, prof, brilho, t0) {
    const len = a.distanceTo(b);
    let pts = [a.clone(), b.clone()], off = len * (prof ? .3 : .22);
    const dir = b.clone().sub(a).normalize(), lado = v().randomDirection().cross(dir).normalize(), lado2 = dir.clone().cross(lado);
    for (let lv = 0; lv < (prof ? 4 : 6); lv++) {
      const novo = [pts[0]];
      for (let q = 1; q < pts.length; q++) {
        const m = pts[q - 1].clone().lerp(pts[q], .32 + Math.random() * .36);
        m.addScaledVector(lado, (Math.random() - .5) * 2 * off).addScaledVector(lado2, (Math.random() - .5) * 2 * off);
        novo.push(m, pts[q]);
      }
      pts = novo; off *= .58;
    }
    const lider = Math.min(.09, .03 + .014 * len * 4);
    let acum = 0;
    for (let q = 1; q < pts.length; q++) {
      acum += pts[q].distanceTo(pts[q - 1]);
      if (segs.length < MAX) segs.push([...pts[q - 1].toArray(), ...pts[q].toArray(), brilho * (.85 + Math.random() * .3), t0 + lider * acum / (len || 1)]);
    }
    if (prof >= 2) return;
    const garfos = Math.min(8, Math.round((1.2 + 1.5 * len * 2) * (prof ? .5 : 1)));
    for (let f = 0; f < garfos; f++) {
      const q = 1 + Math.floor((.05 + Math.random() * .8) * (pts.length - 2));
      const ini = pts[q], tang = pts[q + 1].clone().sub(pts[q - 1]).normalize();
      const ang = .3 + Math.random() * .55, rumo = tang.clone().applyAxisAngle(v().randomDirection().cross(tang).normalize(), ang);
      const comp = len * (.1 + Math.random() ** 2 * .55);
      galho(ini, ini.clone().addScaledVector(rumo, comp), prof + 1, brilho * (prof ? .42 : .62), t0 + lider * (q / pts.length));
    }
  }
  let tick = -1, vida = 0, nasc = 0, liga = 0;
  const FASES = [.95, .95, .95, .95, .55, .2, .07];   // segura a forma, depois o brilho residual
  return {
    linhas,
    // pares: lista de [a, b] (pontos de saída e chegada); força 0–1
    passo(t, pares, forca) {
      linhas.visible = forca > .01 && pares.length > 0;
      if (!linhas.visible) { tick = -1; return; }
      const tk = Math.floor(t * 30);
      if (tk !== tick) {
        tick = tk; vida++;
        if (vida >= FASES.length + Math.floor(Math.random() * 3) || segs.length === 0) {   // novo raio
          segs.length = 0; vida = 0; nasc = t;
          for (const [a, b] of pares) galho(a, b, 0, 1, 0);   // chegada relativa ao nascimento
        }
      }
      const fase = FASES[Math.min(vida, FASES.length - 1)], idade = t - nasc;
      let n = 0;
      for (const s of segs) {
        if (idade < s[7]) continue;   // o líder ainda não chegou aqui
        const flare = 1 + .8 * Math.exp(-20 * Math.max(0, idade - s[7])), k = s[6] * fase * flare * forca;
        pos.set(s.slice(0, 6), n * 6);
        // núcleo branco puxado para azul-violeta; acima de 1 o bloom pega
        for (let e = 0; e < 2; e++) cor.set([k * 1.25, k * 1.35, k * 2.2], n * 6 + e * 3);
        n++;
      }
      geo.setDrawRange(0, n * 2);
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
      liga = idade < .12 && fase > .9 ? 1 : 0;
      return liga;   // 1 no instante em que o raio liga (para clarear o ponto de contato)
    },
  };
}

// ---------------------------------------------------------------- Terra que se desfaz (hover-particle-dissolve, pelo tempo)
// o sólido e os grãos usam a mesma erosão, avaliada na posição de repouso: some do ponto do choque para fora.
// A erosão vale 0 no contato e ~1 no lado oposto; uDis vai de 0 a 1 com a cena.
export const EROSAO_GLSL = `float erosao(vec3 n, vec3 imp){
  float a = acos(clamp(dot(n, imp), -1., 1.)) / 3.14159;
  return a + .12 * sin(n.x * 9. + n.y * 4.) * sin(n.y * 11. - n.z * 6.) * sin(n.z * 8. + n.x * 5.);
}`;
export function limiar(dis) { return dis * 1.2 - .08; }
export function criarGraos(N) {
  const casa = new Float32Array(N * 3), sem = new Float32Array(N);
  for (let j = 0; j < N; j++) { new THREE.Vector3().randomDirection().toArray(casa, j * 3); sem[j] = Math.random(); }   // na esfera, área uniforme = direção uniforme
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(casa, 3));
  geo.setAttribute('sem', new THREE.BufferAttribute(sem, 1));
  const u = { uDis: { value: 0 }, uImp: { value: new THREE.Vector3(1, 0, 0) }, uCentro: { value: new THREE.Vector3() }, uRaio: { value: 1 }, uPx: { value: 3 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float sem; uniform float uDis, uRaio, uPx; uniform vec3 uImp, uCentro; varying float vA; varying float vQ;
    ${EROSAO_GLSL}
    void main(){
      vec3 n = normalize(position); float e = erosao(n, uImp), lim = uDis * 1.2 - .08;
      float x = clamp((lim - e) / .22, 0., 1.);                          // exposição: 0 ainda inteira, 1 solta
      float banda = smoothstep(-.03, .03, lim - e);                      // aparece logo onde o sólido some
      // 65% ficam perto, 26% andam um pouco, 9% vão longe; tudo puxado para o núcleo de magma
      float alcance = sem < .65 ? .25 : sem < .91 ? .7 : 1.6;
      vec3 p = uCentro + n * uRaio * (1. + .08 * x);
      vec3 paraNucleo = -uCentro; float dn = length(paraNucleo);
      p += (paraNucleo / max(dn, .001)) * x * x * alcance * dn * .55 + n * x * alcance * .35;
      p += vec3(sin(sem * 40. + x * 3.), cos(sem * 31. + x * 2.), sin(sem * 17.)) * x * .12;
      vA = banda * (1. - smoothstep(.75, 1., x)); vQ = 1. - x;
      vec4 mv = modelViewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uPx * (.6 + sem) * (6. / -mv.z);
    }`,
    fragmentShader: `varying float vA; varying float vQ;
    void main(){ vec2 c = gl_PointCoord - .5; float r = dot(c, c); if (r > .25) discard;
      vec3 cor = mix(vec3(.9, .18, .03), vec3(2.2, 1.3, .5), vQ);       // sai quente e esfria no caminho
      gl_FragColor = vec4(cor * vA * (1. - r * 4.), 1.); }` });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false;
  return { pts, u };
}

// ---------------------------------------------------------------- relâmpagos no céu do chão (threejs-weather)
// luz própria, vários pulsos por descarga (líder + 2–3 retornos), cada um com queda exponencial; muda de lado a cada uma
export function criarTempestade() {
  let pulsos = [], idade = 0, proxima = 1.5, lado = 1, antes = 0, novo = 0, perto0 = 0;
  return {
    passo(t, ritmo) {   // ritmo 0 = nada, 1 = tempestade
      const dt = Math.min(.1, Math.max(0, t - antes)); antes = t; idade += dt;
      if (ritmo > 0 && (proxima -= dt * ritmo) <= 0) {
        const perto = Math.random(), s = .42 + perto * .58;
        pulsos = [{ t: 0, a: s }]; let tt = 0;
        for (let q = 0, n = 1 + (Math.random() * 2.6 | 0); q < n; q++) { tt += .05 + Math.random() * .14; pulsos.push({ t: tt, a: s * (.3 + Math.random() * .65) }); }
        idade = 0; lado = (Math.random() - .5) * 2; proxima = 1.2 + Math.random() * 3.5; novo = s; perto0 = perto;
      }
      let v = 0;
      for (const p of pulsos) if (idade >= p.t) v += p.a * Math.exp(-(idade - p.t) / .085);
      const n = novo; novo = 0;   // novo: força do relâmpago que nasceu neste quadro (para o trovão)
      return { v: Math.min(1.4, v), lado, novo: n, perto: perto0 };
    },
  };
}
