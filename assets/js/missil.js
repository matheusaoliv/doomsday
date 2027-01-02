// Etapa 16 (teste): mísseis das cenas no chão. Modelo feito no Blender (tools/blender/missil/missil.py).
// Decolagem: ignição com clarão e nuvem rasteira, subida reta que acelera e curva de gravidade até a outra Terra;
// fumaça que engorda, esfria e deriva com o vento; chama tremida e uma luz que acende o chão na saída.
// Tudo é função do avanço da cena (e): rolar para trás desfaz o voo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const ESCALA = 1.4, ALTURA = 24 * ESCALA;   // 34 m: de longe continua um traço, mas a silhueta com aletas aparece perto
const DUR = .5, IGN = .07;                   // fração da cena que o voo leva; ignição antes de sair do chão
const H = 1750, D = 3250;                    // altura e distância do fim da curva (o mesmo alcance dos rastros antigos)
let modeloP = null;
const carregar = () => (modeloP ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('../models/missil.glb', import.meta.url).href)
  .then((g) => { let m; g.scene.traverse((o) => { if (o.isMesh) m = o; }); m.material.vertexColors = true; return m; }));

// fumaça e nuvem: cada grão nasce num instante, sai de um ponto e se afasta; tamanho e cor pela idade
const FUMACA_VS = `attribute vec3 aVel; attribute vec4 aInfo; uniform float uTau, uAltura; uniform vec3 uVento;
  varying float vA, vQ; varying vec2 vR;
  void main(){
    float idade = uTau - aInfo.x;                           // aInfo: nascimento, tamanho, quanto cresce, semente
    vec3 p = position + aVel * sqrt(max(idade, 0.)) + uVento * max(idade, 0.);
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    float s = aInfo.y + aInfo.z * pow(max(idade, 0.), .6);
    gl_PointSize = s * projectionMatrix[1][1] * uAltura * .5 / -mv.z;
    vA = step(0., idade) * smoothstep(0., .015, idade) * (1. - smoothstep(.7, 1.8, idade)); vQ = smoothstep(0., .05, idade);
    vR = vec2(aInfo.w, idade);
    gl_Position = projectionMatrix * mv; }`;
const FUMACA_FS = `uniform vec3 uFria, uQuente; varying float vA, vQ; varying vec2 vR;
  void main(){ vec2 q = gl_PointCoord - .5; float r = length(q);
    float borda = .5 - .07 * sin(atan(q.y, q.x) * 5. + vR.x * 40.);   // contorno irregular: fumaça, não bolinha
    float a = vA * smoothstep(borda, borda * .35, r) * .6; if (a < .01) discard;
    vec3 c = mix(uQuente, uFria * (.85 + .3 * (.5 - q.y)), vQ);           // nasce acesa pela chama, esfria em cinza; mais clara em cima
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }`;

function brilhoTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(.2, 'rgba(255,210,130,.9)'); g.addColorStop(.55, 'rgba(255,120,40,.35)'); g.addColorStop(1, 'rgba(255,60,10,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv);
}

// saidas: [x, z, atraso]; rumo: direção da outra Terra; chao(x, z, alt) devolve o ponto no terreno; fria: cor da fumaça
export function lancamentos(scene, saidas, rumo, chao, { low = false, fria = 0xcfc8c0, vento = [-60, 0, 20] } = {}) {
  const up = new THREE.Vector3(0, 1, 0), rumoH = new THREE.Vector3(rumo.x, 0, rumo.z).normalize();
  const tex = brilhoTex(), aditivo = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
  const luz = new THREE.PointLight(0xffa050, 0, 420, 1.6)   // só o chão perto da saída; scene.add(luz);
  const tmp = new THREE.Vector2(), q = new THREE.Quaternion();
  const voos = saidas.map(([x, z, atraso], n) => {
    const a = chao(x, z, 0);
    const P = (s, alvo = new THREE.Vector3()) => alvo.copy(a).addScaledVector(up, H * (1 - Math.max(1 - s, 0) ** 2))
      .addScaledVector(rumoH, D * s * s);
    const T = (s, alvo = new THREE.Vector3()) => alvo.copy(up).multiplyScalar(2 * H * Math.max(1 - s, 0)).addScaledVector(rumoH, 2 * D * s).normalize();
    // grãos: rastro ao longo da curva (mais densos embaixo, onde o míssil ainda está lento) + nuvem rasteira da saída
    const NR = low ? 90 : 190, NN = low ? 26 : 56, N = NR + NN, rnd = mulberry(n * 97 + 5);
    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), info = new Float32Array(N * 4), v = new THREE.Vector3();
    for (let i = 0; i < NR; i++) {
      const u = ((i + rnd()) / NR) ** 1.35 * 1.05;            // onde na curva
      P(u, v).add(new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(6 + u * 30)); v.toArray(pos, i * 3);
      new THREE.Vector3(rnd() - .5, rnd() * .6, rnd() - .5).multiplyScalar(40 + u * 60).toArray(vel, i * 3);
      info.set([Math.sqrt(u) + .002, 14 + rnd() * 8, 90 + rnd() * 110, rnd()], i * 4);   // nasce quando o míssil passa (s = tau²)
    }
    for (let i = NR; i < N; i++) {
      const ang = rnd() * Math.PI * 2; a.toArray(pos, i * 3); pos[i * 3 + 1] += 4;
      new THREE.Vector3(Math.cos(ang), .08 + rnd() * .15, Math.sin(ang)).multiplyScalar(170 + rnd() * 170).toArray(vel, i * 3);
      info.set([-IGN * .6 + rnd() * (IGN * .6 + .06), 34 + rnd() * 24, 110 + rnd() * 90, rnd()], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aVel', new THREE.BufferAttribute(vel, 3)); g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
    const fu = { uTau: { value: -1 }, uAltura: { value: 800 }, uVento: { value: new THREE.Vector3(...vento) }, uFria: { value: new THREE.Color(fria) }, uQuente: { value: new THREE.Color(1.6, 1.05, .6) } };
    const fumaca = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: FUMACA_VS, fragmentShader: FUMACA_FS, uniforms: fu, transparent: true, depthWrite: false, fog: false }));
    fumaca.frustumCulled = false; fumaca.onBeforeRender = (r) => (fu.uAltura.value = r.getDrawingBufferSize(tmp).y);
    const corpo = new THREE.Group(), chama = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, ...aditivo, color: 0xffc080 })),
      nucleo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, ...aditivo, color: 0xffffff })), clarao = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, ...aditivo, color: 0xff9a50 }));
    corpo.visible = false; scene.add(fumaca, corpo, chama, nucleo, clarao);
    // a chama estica no sentido do voo como ele aparece na tela
    const a1 = new THREE.Vector3(), a2 = new THREE.Vector3();
    for (const sp of [chama, nucleo]) sp.onBeforeRender = (r, sc, cam) => {
      if (!sp.userData.dir) return;
      a1.copy(sp.position).project(cam); a2.copy(sp.position).add(sp.userData.dir).project(cam);
      const asp = r.domElement.width / r.domElement.height;
      sp.material.rotation = Math.atan2(a2.y - a1.y, (a2.x - a1.x) * asp) - Math.PI / 2;
    };
    carregar().then((m) => { const c = new THREE.Mesh(m.geometry, m.material); c.scale.setScalar(ESCALA); corpo.add(c); });   // o exportador já passa o Z do Blender para o Y
    return { atraso, P, T, fumaca, fu, corpo, chama, nucleo, clarao, a };
  });
  const cab = new THREE.Vector3(), dir = new THREE.Vector3(), cauda = new THREE.Vector3();
  return {
    update(t, e, still) {
      let melhor = null;
      for (const m of voos) {
        const tau = (e - m.atraso) / DUR, s = Math.max(tau, 0) ** 2, vivo = tau > -IGN && s < 1.25;
        m.fu.uTau.value = tau;
        m.corpo.visible = tau > -IGN - .2 && s < 1.25;   // espera na base, some depois de sumir no céu
        m.P(s, cab); m.T(s, dir);
        m.corpo.position.copy(cab); m.corpo.quaternion.setFromUnitVectors(up, dir);
        cauda.copy(cab).addScaledVector(dir, -2);
        const treme = still ? 1 : .85 + .15 * Math.sin(t * 43 + m.atraso * 90) * Math.sin(t * 27.3);
        const ign = THREE.MathUtils.smoothstep(tau, -IGN, 0), queima = vivo ? ign * (1 - THREE.MathUtils.smoothstep(s, .9, 1.2)) : 0;
        for (const [sp, k, esticar] of [[m.chama, 70, 2.6], [m.nucleo, 26, 1.8]]) {
          sp.visible = queima > .01; sp.position.copy(cauda).addScaledVector(dir, -k * esticar * .42);   // a chama sai do bocal: não cobre o corpo
          sp.scale.set(k * treme * queima, k * esticar * treme * queima, 1);
          sp.userData.dir = dir.clone();
        }
        const flash = ign * (1 - THREE.MathUtils.smoothstep(tau, 0, .12));   // clarão no chão na saída
        m.clarao.visible = flash > .01; m.clarao.position.copy(m.a).add(new THREE.Vector3(0, 20, 0)); m.clarao.scale.setScalar(420 * flash * treme);
        if (queima > .01 && s < .2 && (!melhor || s < melhor.s)) melhor = { m, s, queima, treme };
      }
      if (melhor) { luz.position.copy(melhor.m.P(melhor.s, cab)).add(new THREE.Vector3(0, -10, 0)); luz.intensity = 6e4 * melhor.queima * melhor.treme * (1 - melhor.s / .2); }
      else luz.intensity = 0;
    },
  };
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
