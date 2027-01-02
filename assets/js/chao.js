// Cenas no chão em 3D: lago, deserto, gelo e cidade. Modelos feitos no Blender (tools/blender/<cena>).
// Base comum: céu, névoa, luz vermelha da outra Terra e a própria Terra; cada cena acrescenta o seu chão e o seu efeito.
// Coordenadas em metros. Blender (x, y, z) vira aqui (x, z, -y): o norte (picos e a outra Terra) fica em -z.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import './harbour-water.js';
import { margem } from './margem.js';
import { terreno8 } from './terreno8.js';
import { lancamentos } from './missil.js';   // etapa 16: mísseis do Blender, decolagem e trajetória   // água com reflexo pela profundidade e ondas em camadas (skill 3d-harbour-water)

const AGUA = 9;                       // altura da água do lago (tools/blender/lago/montar.py: AGUA)
const EARTH_DIR = new THREE.Vector3(.38, .44, -1).normalize();   // de onde vem a outra Terra (alto, à direita)
const EARTH_DIR_EMPE = new THREE.Vector3(.18, .44, -1).normalize(); // em pé a tela é estreita: mais perto do centro

const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position.z = gl_Position.w; }`;
const SKY_FS = `uniform vec3 uE, uFog, uTop; uniform float uTime, uGlow, uRaio; varying vec3 vDir;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  void main(){ vec3 d = normalize(vDir);
    float up = clamp(d.y, 0., 1.), g = max(dot(d, uE), 0.);
    vec3 c = mix(uFog * 1.15, uTop, pow(up, .45));        // horizonte avermelhado, alto quase preto
    c += vec3(1.,.22,.12) * (pow(g, 10.) * .9 + pow(g, 3.) * .18) * uGlow;          // brilho vermelho em volta da outra Terra
    vec2 q = floor(vec2(atan(d.x, d.z), d.y) * 420.);
    float s = step(.9975, h(q)) * smoothstep(.05, .4, up) * (1. - pow(g, 4.));
    c += s * (.6 + .4 * sin(uTime * 2. + h(q) * 40.));
    c *= 1. + uRaio * .8;   // relâmpago: multiplica o céu
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;



const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// etapa 5: no celular, cenários simplificados (cerca de 30% dos triângulos, metade do peso)
const E5 = new URLSearchParams(location.search).get('etapa5') !== '0';   // etapa 5 ligada
// etapa 8 em teste: montanhas refeitas no Blender (grade 2x mais fina, erosão por chuva, cor por rocha, sulco e neve)
const E8 = new URLSearchParams(location.search).get('etapa8') !== '0', NOVAS = ['lago', 'deserto', 'gelo'];
// etapa 9 em teste: prédios e ruas (calçadas, faixas, semáforos, vitrines, telhados; fachadas variadas)
const E9 = new URLSearchParams(location.search).get('etapa9') !== '0';
// etapa 10 em teste: casas (vila do deserto, bairros da cidade, beira do lago, base de pesquisa no gelo)
const E10 = new URLSearchParams(location.search).get('etapa10') === '1';
const E16 = new URLSearchParams(location.search).get('etapa16') === '1';   // etapa 16 em teste: mísseis novos
const modelo = (n, low) => `assets/models/${n}${E8 && NOVAS.includes(n) ? '-e8' : ''}${E9 && n === 'cidade' ? (E10 ? '-e10' : '-e9') : ''}${E5 && low ? '-cel' : ''}.glb`;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const dirN = (x, y, z) => v3(x, y, z).normalize();

// ruído e células para os shaders injetados (rachaduras, janelas)
const GL_UTIL = `float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
  float borda(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.;   // distância até a borda da célula de Voronoi
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = vec2(hs(i+g), hs(i+g+17.)); float d = length(g + o - f);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    return d2 - d1; }`;

// acrescenta emissão a um material padrão do three, com a posição e a normal do mundo disponíveis
function injetar(mat, uniforms, decl, codigo) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n  vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'varying vec3 vWp; varying vec3 vWn;\n' + decl + '\n' + GL_UTIL + '\n' +
      sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + codigo);
  };
}

// partículas (areia, neve, brasas): cada uma volta ao começo da caixa quando sai dela
const PART_VS = `uniform float uTime, uSize; uniform vec3 uOrigin, uBox, uVel; attribute float aSeed; varying float vA;
  void main(){ vec3 p = uOrigin + mod(position * uBox + uVel * uTime * (.7 + .6 * aSeed), uBox);
    p.y += sin(uTime * 2. + aSeed * 40.) * .4;
    vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (.5 + aSeed) * 300. / -mv.z; vA = smoothstep(900., 60., -mv.z); }`;
const PART_FS = `uniform vec3 uColor; uniform float uAlpha; varying float vA;
  void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(uColor, (1. - d * 2.) * uAlpha * vA); }`;
function particulas(n, origin, box, vel, color, size, alpha, additive = false) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = Math.random(); pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.random(); seed[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const u = { uTime: { value: 0 }, uSize: { value: size }, uOrigin: { value: origin }, uBox: { value: box }, uVel: { value: vel },
    uColor: { value: new THREE.Color(color) }, uAlpha: { value: alpha } };
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: PART_VS, fragmentShader: PART_FS, uniforms: u, transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  p.frustumCulled = false;
  return p;
}

// rastros de foguete: sobem do chão em curva; crescem com o avanço da cena
function rastros(scene, saidas, rumo, cor) {
  return saidas.map(([x, y, z, atraso]) => {
    const a = v3(x, y, z), b = a.clone().add(v3(0, 1500, 0)), c = a.clone().addScaledVector(rumo, 3400).add(v3(0, 700, 0));   // sobe reto e vira para a Terra
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, b, c), 80, 10, 6),
      new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .55, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    m.userData.atraso = atraso;
    scene.add(m);
    return m;
  });
}
const crescer = (ms, e) => ms.forEach((m) => {
  const f = THREE.MathUtils.clamp((e - m.userData.atraso) / .6, 0, 1);
  m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * f / 6) * 6);
});

// céu, névoa e luzes de cada cena
function base(o) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(o.fog, o.near, o.far);
  const cam = new THREE.PerspectiveCamera(42, 1, 1, 14000);
  const skyU = { uE: { value: o.dir[0] }, uFog: { value: new THREE.Color(o.fog) }, uTop: { value: new THREE.Color(o.top ?? 0x030409) },
    uTime: { value: 0 }, uGlow: { value: o.glow ?? 1 }, uRaio: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 16),
    new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -1;
  scene.add(sky, new THREE.HemisphereLight(o.hemi[0], o.hemi[1], o.hemi[2]));
  const red = new THREE.DirectionalLight(0xff6448, o.red ?? 1.7);
  red.position.copy(o.dir[0]).multiplyScalar(500);
  const sol = new THREE.DirectionalLight(0xffd8b0, o.sol ?? .6);
  sol.position.copy(o.solPos ?? v3(-900, 100, 180));
  const raio = new THREE.DirectionalLight(0xe8eeff, 0);   // luz só do relâmpago (threejs-weather): não mexe na luz da cena
  scene.add(red, sol, raio);
  return { scene, cam, skyU, raio, o, rails: {}, look: v3(0, 0, 0), update() {} };
}

// altura do chão de um modelo (raio de cima para baixo)
// terreno fosco em todas as cenas (o padrão do glTF brilha como plástico)
const fosco = (root) => root.traverse((o) => { if (o.isMesh && ['Terreno', 'Rua', 'Chao', 'Piso'].includes(o.material.name)) o.material.roughness = 1; });
function medidor(root, minimo = -1e9) {
  const ray = new THREE.Raycaster(), down = v3(0, -1, 0);
  return (x, z, alt) => { ray.set(v3(x, 3000, z), down); const h = ray.intersectObject(root, true)[0]; return v3(x, Math.max(h ? h.point.y : 0, minimo) + alt, z); };
}
// o GLTFLoader pode clonar um material por malha (UV, cor por vértice): todos os clones com esse nome
const todos = (root, nome) => { const r = new Set(); root.traverse((o) => { if (o.isMesh && o.material.name === nome) r.add(o.material); }); return [...r]; };
const achar = (root, nome) => { let r; root.traverse((o) => { if (o.isMesh && o.material.name === nome) r = o; }); return r; };
// casas.glb: um protótipo por objeto, todos na origem (tools/blender/casas.py). Cada cena copia, gira e põe no chão.
let casasGLB;
function casas(c, lista, chao) {
  casasGLB ??= loader.loadAsync('assets/models/casas.glb');
  casasGLB.then((g) => {
    const grupo = new THREE.Group();
    for (const [nome, x, z, rot] of lista) {
      const proto = g.scene.getObjectByName(nome); if (!proto) continue;
      const casa = new THREE.Group(), copia = proto.clone();   // o grupo leva posição e giro; a cópia guarda a escala do meshopt
      copia.traverse((o) => { if (o.isMesh) o.material = o.material.clone(); });   // névoa própria de cada cena
      casa.add(copia); casa.position.copy(chao(x, z, -.35)); casa.rotation.y = rot; grupo.add(casa);
    }
    c.scene.add(grupo); terreno8(grupo, 0, c.skyU, { praia: false });
  }, () => {});   // sem casas a cena continua como antes
}
const centro = (o) => new THREE.Box3().setFromObject(o).getCenter(v3());

// ---------------------------------------------------------------- lago
function lago(low, pronto) {
  const c = base({ fog: 0x5a2c2c, near: 80, far: 2900, hemi: [0x3a4a6a, 0x0a0606, .9], dir: [dirN(.38, .44, -1), dirN(.18, .44, -1)], lookShift: 93 });
  const agua = globalThis.HarbourWater.create(THREE, Reflector, { size: 2600, segments: low ? 256 : 512, level: AGUA,
    mirrorWidth: low ? 512 : 1024, mirrorHeight: low ? 288 : 576, body: 0x050b0e, sky: c.scene.fog.color.getHex() });
  agua.mesh.material.uniforms.fogRange.value.set(c.scene.fog.near, c.scene.fog.far);
  agua.setWeather(.6, 0);                       // vento médio, sem chuva: o lago é parado
  c.scene.add(agua.mesh);
  loader.load(modelo('lago', low), (gltf) => {
    c.scene.add(gltf.scene); fosco(gltf.scene); margem(gltf.scene, AGUA);   // lama molhada → cascalho → grama
    if (E8) terreno8(gltf.scene, AGUA, c.skyU);   // rocha, areia, luz do céu e névoa da cor do céu
    const janela = achar(gltf.scene, 'Janela'), cabana = centro(achar(gltf.scene, 'Cabana'));
    const chao = medidor(gltf.scene, AGUA), p = (dx, dz, alt) => chao(cabana.x + dx, cabana.z + dz, alt);
    // deitado, a cabana fica no terço esquerdo; em pé, perto do centro (a tela é estreita)
    c.rails = { deitado: [p(22, 84, 3), p(22, 70, 2.4)], empe: [p(7, 84, 3), p(7, 70, 2.4)] };
    // etapa 8: mais perto e baixo, com a cabana no terço direito (o texto fica à esquerda)
    if (E8) c.rails = { deitado: [p(-24, 56, 2), p(-21, 44, 1.6)], empe: [p(4, 58, 2), p(4, 46, 1.6)] };
    c.look.set(cabana.x + 200, 230, cabana.z - 1000);
    const lamp = new THREE.PointLight(0xffa24a, 260, 60);
    janela.getWorldPosition(lamp.position); lamp.position.x += 2;
    c.scene.add(lamp);
    if (E8) {   // lago calmo espelha melhor; a luz sai da janela da frente e não doura o telhado
      agua.setWeather(.22, 0);
      lamp.intensity = 70; lamp.distance = 40; lamp.position.x -= 2; lamp.position.z += 1.4;
    }
    if (E10) {
      const seco = medidor(gltf.scene), alto = (x, z) => seco(x, z, 0).y, lista = [];
      for (const [dx, dz] of [[-44, -8], [-34, -34], [-58, -28], [-50, -56], [-62, -82]]) {   // margem plana a 10,5 m (amostrada no Blender)
        const x = cabana.x + dx, z = cabana.z + dz, h = [alto(x - 4, z - 4), alto(x + 4, z - 4), alto(x - 4, z + 4), alto(x + 4, z + 4)];
        if (Math.min(...h) > AGUA + .6 && Math.max(...h) - Math.min(...h) < 2.5 && lista.length < 6) lista.push([`Madeira${1 + lista.length % 4}`, x, z, .5 + (lista.length % 3 - 1) * .25]);   // entre a câmera e o lago: meio de frente
      }
      casas(c, lista, seco);
    }
    agua.setLights([{ position: lamp.position, color: 0xffa24a, power: 22, radius: .6 }]);   // brilho da janela na água
    c.update = (t) => agua.setTime(t);
    pronto(c);
  });
}

// ---------------------------------------------------------------- deserto
function deserto(low, pronto) {
  // a outra Terra à esquerda desta vez; poeira alaranjada no ar
  const c = base({ fog: 0x7a4426, near: 150, far: 6500, hemi: [0x6a5a6a, 0x2a1408, 1.1], top: 0x07060c, red: 1.4, sol: 1.3,
    solPos: v3(900, 70, 150), dir: [dirN(-.42, .36, -1), dirN(-.16, .4, -1)], lookShift: -110 });
  loader.load(modelo('deserto', low), (gltf) => {
    c.scene.add(gltf.scene); fosco(gltf.scene);
    if (E8) terreno8(gltf.scene, 0, c.skyU, { mont: [45, 110], praia: false });   // dunas ficam areia; rocha só nas mesas
    const carro = centro(achar(gltf.scene, 'Carro'));
    const chao = medidor(gltf.scene), p = (dx, dz, alt) => chao(carro.x + dx, carro.z + dz, alt);
    // câmera alta, no topo de uma duna (as dunas têm até 38 m; de baixo, a primeira tapa tudo)
    c.rails = { deitado: [p(60, 110, 30), p(46, 84, 24)], empe: [p(16, 110, 30), p(12, 86, 24)] };
    c.look.set(carro.x - 340, 160, carro.z - 1000);
    const farol = new THREE.PointLight(0xffc27a, 400, 90);
    farol.position.copy(carro).add(v3(3, .5, -1));
    // vento: areia correndo rente às dunas, da direita para a esquerda
    const areia = particulas(low ? 500 : 1400, v3(carro.x - 220, carro.y - 6, carro.z - 120), v3(440, 30, 260), v3(-38, 0, 6), 0xe0b07a, 2.4, .7);
    // os governos respondem: três foguetes saem de trás das dunas em direção à outra Terra
    const foguetes = E16 ? lancamentos(c.scene, [[-900, -1700, 0], [-300, -2100, .12], [400, -1500, .24]], c.o.dir[0], chao, { low, fria: 0xd8c4b0 })
      : rastros(c.scene, [[-900, 0, -1700, 0], [-300, 0, -2100, .12], [400, 0, -1500, .24]], c.o.dir[0], 0xffe6c8);
    c.scene.add(farol, areia);
    if (E10) {   // vila: uma fileira de casas térreas atrás do carro e outra mais rala atrás, de frente para a estrada
      const vila = [];
      [-70, -52, -34, -16, 2, 20, 38, 56, 74, 92, 110].forEach((dx, i) => vila.push([`Terrea${1 + i % 5}`, carro.x + dx, carro.z - 40 - (i % 2) * 3, (i % 3 - 1) * .04]));   // no campo de visão (a câmera olha para a esquerda)
      [-60, -25, 15, 50, 85].forEach((dx, i) => vila.push([`Terrea${1 + (i + 2) % 5}`, carro.x + dx, carro.z - 66, .05]));
      casas(c, vila, chao);
    }
    c.update = (t, e, _n, still) => { areia.material.uniforms.uTime.value = t; E16 ? foguetes.update(t, e, still) : crescer(foguetes, e); };
    pronto(c);
  });
}

// ---------------------------------------------------------------- gelo
function gelo(low, pronto) {
  // a outra Terra baixa e no centro, quase encostando nas montanhas; luz fria, névoa azulada
  const c = base({ fog: 0x3a4660, near: 120, far: 9500, hemi: [0x7088b0, 0x101420, .9], top: 0x020309, red: 1.2, sol: .7, glow: .8,
    solPos: v3(-700, 90, 400), dir: [dirN(-.04, .3, -1), dirN(0, .32, -1)], lookShift: 20 });
  loader.load(modelo('gelo', low), (gltf) => {
    c.scene.add(gltf.scene); fosco(gltf.scene);
    const est = centro(achar(gltf.scene, 'Estacao'));
    const chao = medidor(gltf.scene), p = (dx, dz, alt) => chao(est.x + dx, est.z + dz, alt);
    if (E10) {   // base de pesquisa: some com as caixas vermelhas (o mastro com a luz fica)
      gltf.scene.traverse((o) => { if (o.isMesh && /^(Modulo|Janela|Piloti)/.test(o.name)) o.visible = false; });
      casas(c, [['BasePolar1', est.x - 20, est.z - 26, .5]], chao);   // mais à esquerda e ao fundo: entra inteira no quadro
    }
    c.rails = { deitado: [p(-28, 62, 3.5), p(-24, 44, 2.6)], empe: [p(-9, 66, 3.5), p(-8, 50, 2.6)] };
    c.look.set(est.x - 40, 300, est.z - 1000);
    // rachaduras: bordas de células de Voronoi no gelo plano, com brilho por dentro; avançam do norte até a câmera
    const u = { uTime: { value: 0 }, uE: { value: 0 } };
    gltf.scene.traverse((o) => {
      if (!o.isMesh || o.material.name !== 'Terreno') return;
      injetar(o.material, u, 'uniform float uTime, uE;', `
        vec2 q = vWp.xz * .03; float fw = fwidth(q.x) + fwidth(q.y);
        float b = borda(q), linha = 1. - smoothstep(0., .035 + fw * 1.5, b), halo = exp(-b * 12.);
        float plano = smoothstep(.75, .95, vWn.y), frente = smoothstep(0., 140., mix(1400., -300., uE) - vWp.z);
        float pulso = .75 + .25 * sin(uTime * 2.5 - vWp.z * .02 + hs(floor(q)) * 6.);
        totalEmissiveRadiance += vec3(.25, .85, 1.) * (linha * 1.1 + halo * .18) * plano * (1. - frente) * pulso * (1. - smoothstep(900., 2600., length(vWp - cameraPosition)));`);
      o.material.needsUpdate = true;
    });
    if (E8) terreno8(gltf.scene, 0, c.skyU, { mont: [40, 120], praia: false });   // depois das rachaduras: encadeia no mesmo material
    const brilho = new THREE.PointLight(0xff3020, 300, 120);
    brilho.position.copy(est).add(v3(-14, 18, -2));            // a luz do mastro
    const neve = particulas(low ? 500 : 1200, v3(est.x - 250, est.y - 4, est.z - 150), v3(400, 40, 260), v3(-14, -3, 4), 0xdbe8ff, 1.4, .8);
    const foguete = E16 ? lancamentos(c.scene, [[-260, -1100, .1]], c.o.dir[0], chao, { low, fria: 0xd4dcea, vento: [-30, 0, 10] })   // a última tentativa
      : rastros(c.scene, [[-260, 0, -1100, .1]], c.o.dir[0], 0xd8f2ff);
    c.scene.add(brilho, neve);
    c.update = (t, e, _n, still) => { u.uTime.value = t; u.uE.value = e; neve.material.uniforms.uTime.value = t; E16 ? foguete.update(t, e, still) : crescer(foguete, e); brilho.intensity = 300 * (.5 + .5 * Math.sign(Math.sin(t * 3))); };
    pronto(c);
  });
}

// ---------------------------------------------------------------- cidade (três cenas: parada, destroços subindo, céu vermelho)
function cidade(low, pronto) {
  const c = base({ fog: 0x40262a, near: 60, far: 7000, hemi: [0x4a5068, 0x0c0808, .7], top: 0x030308, red: 1.3, sol: .4,
    dir: [dirN(0, .3, -1), dirN(0, .34, -1)], lookShift: 0 });
  loader.load(modelo('cidade', low), (gltf) => {
    c.scene.add(gltf.scene); fosco(gltf.scene);
    // janelas: grade por andar (3,6 m) e coluna (3,2 m) na fachada dominante; filtradas pelo tamanho do pixel
    // (de longe viram a média, sem tremer); quartos acesos sorteados por prédio/andar/coluna; manchas queimadas apagadas
    const u = { uTime: { value: 0 }, uOcc: { value: .38 }, uLum: { value: 1.6 }, uFogo: { value: 0 } };
    const predio = achar(gltf.scene, 'Predio');
    injetar(predio.material, u, 'uniform float uTime, uOcc, uLum, uFogo;', `
      vec3 n = normalize(vWn); float parede = 1. - smoothstep(.3, .6, abs(n.y));
      vec2 bloco = floor(vWp.xz / 88.);
      ${E9 ? `// etapa 9: cada quarteirão com o seu módulo de janela, cor de fachada e alguns prédios de vidro
      float hb = hs(bloco + 3.), vidro = step(.74, hs(bloco + 9.));
      vec2 modulo = vec2(2.4 + 1.6 * hb, 3.3 + .8 * hs(bloco + 5.));
      vec3 tinta = hb < .33 ? vec3(1.25, 1.1, .95) : hb < .66 ? vec3(1.35, .8, .62) : vec3(.85, .9, 1.05);   // concreto, tijolo, cinza
      diffuseColor.rgb *= mix(tinta, vec3(.35, .42, .5), vidro);
      roughnessFactor = mix(roughnessFactor, .18, vidro * parede);
      diffuseColor.rgb *= .75 + .5 * vn(vec2((vWp.x + vWp.z) * .35, vWp.y * .03 + bloco.x));   // escorrido de chuva e sujeira` : 'vec2 modulo = vec2(3.2, 3.6); float vidro = 0.;'}
      vec2 fac = abs(n.x) > abs(n.z) ? vec2(vWp.z, vWp.y) : vec2(vWp.x, vWp.y), cel = fac / modulo;
      vec2 fw = fwidth(cel), g = fract(cel);
      float mx = mix(.2, .04, vidro), my = mix(.3, .1, vidro);   // vidro: janela de parede a parede, só a esquadria fina
      float jan = smoothstep(mx - fw.x, mx + fw.x, g.x) * (1. - smoothstep(1. - mx - fw.x, 1. - mx + fw.x, g.x))
                * smoothstep(my - fw.y, my + fw.y, g.y) * (1. - smoothstep(.85 + my * .5 - fw.y, .85 + my * .5 + fw.y, g.y));
      float longe = clamp(max(fw.x, fw.y) * 1.5, 0., 1.);
      float aceso = mix(step(1. - uOcc, hs(floor(cel) + bloco * 7.31)), uOcc, longe);
      ${E9 ? 'aceso *= mix(.4 + .6 * hs(floor(cel) + 3.7), 1., longe);   // cada janela com a sua lâmpada: tira o tabuleiro de xadrez' : ''}
      jan = mix(jan, .3, longe);
      float queimado = smoothstep(.55, .72, vn(vWp.xz * .012 + vec2(vWp.y * .006) + bloco * 3.1));
      vec3 cor = mix(vec3(1., .7, .4), vec3(.7, .82, 1.), step(.7, hs(bloco)));
      float acima = step(9.5, vWp.y);
      totalEmissiveRadiance += cor * jan * aceso * parede * acima * (1. - queimado) * uLum;
      totalEmissiveRadiance += vec3(1., .32, .06) * jan * parede * acima * queimado * uFogo * (.6 + .4 * sin(uTime * 6. + hs(floor(cel)) * 20.));
      ${E9 ? `totalEmissiveRadiance += vec3(.32, .16, .13) * .2 * jan * (1. - aceso) * parede * acima * (1. - longe);   // vidro apagado reflete o céu
      roughnessFactor = mix(roughnessFactor, .1, jan * parede * (1. - longe));` : ''}`);
    predio.material.needsUpdate = true;
    if (E9) {
      // chão de rua: asfalto com remendos, calçada com juntas a cada 1,5 m e a poça de luz de cada poste (x ±12,6, a cada 30 m)
      const poca = `float fz = vWp.z - 340., kz = fz - 30. * floor(fz / 30. + .5), ax = abs(vWp.x) - 12.6;
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .7, .42) * 3.5 * exp(-(ax * ax + kz * kz) / 45.) * step(-545., vWp.z) * step(vWp.z, 355.);`;
      for (const m of todos(gltf.scene, 'Rua')) injetar(m, {}, '', `diffuseColor.rgb *= (.85 + .3 * vn(vWp.xz * .15)) * (.85 + .3 * vn(vWp.xz * 5.)); roughnessFactor = .94; /* fosco: brilhando, o asfalto virava espelho vermelho do céu */ ${poca}`);
      for (const m of [...todos(gltf.scene, 'Calcada'), ...todos(gltf.scene, 'MeioFio')]) {
        injetar(m, {}, '', `vec2 lj = abs(fract(vWp.xz / 1.5) - .5); float fw = fwidth(vWp.x) * 3.;
          float junta = mix(smoothstep(.44, .47, max(lj.x, lj.y)), .1, clamp(fw, 0., 1.));
          diffuseColor.rgb *= (1. - .45 * junta) * (.8 + .4 * vn(vWp.xz * .5)); ${poca}`);
      }
      // vitrines: algumas lojas ainda acesas, com caixilho a cada 3 m e a faixa do letreiro escura em cima
      for (const m of todos(gltf.scene, 'Vitrine')) injetar(m, {}, '', `vec3 n = normalize(vWn); float lado = abs(n.x) > abs(n.z) ? vWp.z : vWp.x;
        float loja = step(.4, hs(floor(vWp.xz / 9.))), caix = step(.08, fract(lado / 3.)) * step(.5, vWp.y) * step(vWp.y, 3.);
        totalEmissiveRadiance += mix(vec3(1., .78, .5), vec3(.75, .88, 1.), step(.75, hs(floor(vWp.xz / 9.) + 2.))) * .55 * loja * caix * (1. - step(.5, abs(n.y)));`);
    }
    const chao = medidor(gltf.scene), p = (x, z, alt) => chao(x, z, alt);
    // destroços (cena 2): blocos que se soltam e sobem em direção à outra Terra
    const N = low ? 120 : 320, ped = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), predio.material.clone(), N), m4 = new THREE.Matrix4();
    const sem = Array.from({ length: N }, () => [Math.random() * 500 - 250, Math.random() * 900 - 700, 2 + Math.random() * 9, Math.random(), Math.random()]);
    const q = new THREE.Quaternion(), eul = new THREE.Euler(), pos = v3(0, 0, 0), esc = v3(1, 1, 1);
    ped.visible = false;
    // brasas (cena 3)
    const brasas = particulas(low ? 400 : 1000, v3(-300, 0, -500), v3(600, 260, 700), v3(4, 22, 0), 0xff8a3a, 2.2, .9, true);
    brasas.visible = false;
    c.scene.add(ped, brasas);
    let gente = null;
    const L = low ? 360 : 560;   // trecho de calçada perto da câmera (no celular, mais curto: mais gente à vista)
    const corpo = E9 && gltf.scene.getObjectByName('Pessoa'), perna = E9 && gltf.scene.getObjectByName('Perna');   // pelo nome do objeto: o otimizador junta os dois materiais iguais
    if (corpo && perna) {
      corpo.visible = perna.visible = false; gltf.scene.updateMatrixWorld(true);
      const geo = (o) => o.geometry.clone().applyMatrix4(o.matrixWorld);   // o meshopt guarda a escala de quantização no nó, não na malha
      const N = low ? 50 : 150, mat = new THREE.MeshStandardMaterial({ roughness: .9 });
      // luz das vitrines e dos postes nas roupas: sem ela, a luz vermelha da noite deixa todo mundo preto
      mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .86, .7) * .55;'); };
      const ic = new THREE.InstancedMesh(geo(corpo), mat, N), ip = new THREE.InstancedMesh(geo(perna), mat, 2 * N);
      const ROUPA = [0x3b5b8c, 0xa8342a, 0xc9b98f, 0x2a2a2e, 0x5f7f5a, 0xd9d4c7, 0x8a5a9a, 0xd08a2e, 0x4a7fa8, 0x9c3e5c], CALCA = [0x2b3447, 0x1e1e22, 0x4a4036, 0x5a6470];
      const P = Array.from({ length: N }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (14.2 + Math.random() * 5.2), z0: Math.random() * L, v: .9 + Math.random() * .7,
        d: Math.random() < .5 ? 1 : -1, f: Math.random() * 6.3, s: .9 + Math.random() * .2 }));
      P.forEach((_, i) => { ic.setColorAt(i, new THREE.Color(ROUPA[i % ROUPA.length])); const k = new THREE.Color(CALCA[(i * 7) % CALCA.length]); ip.setColorAt(2 * i, k); ip.setColorAt(2 * i + 1, k); });
      ic.frustumCulled = ip.frustumCulled = false;   // a esfera de corte seria calculada com todas na origem
      c.scene.add(ic, ip); gente = { ic, ip, P, q: new THREE.Quaternion(), qy: new THREE.Quaternion(), qz: new THREE.Quaternion(), eixoY: v3(0, 1, 0), eixoZ: v3(0, 0, 1), o: v3(0, 0, 0) };
    }
    const andar = (t) => {   // passo de ~0,75 m: as pernas giram no quadril, o corpo sobe um pouco a cada passada
      const { ic, ip, P, q, qy, qz, eixoY, eixoZ, o } = gente;
      P.forEach((p, i) => {
        const z = 360 - L + (((p.z0 + p.d * p.v * t) % L) + L) % L, ph = p.f + t * p.v * 4.2, sw = Math.sin(ph) * .45;
        qy.setFromAxisAngle(eixoY, -p.d * Math.PI / 2);
        pos.set(p.x, .16 + .85 * p.s + .025 * Math.abs(Math.cos(ph)), z); esc.set(p.s, p.s, p.s);
        ic.setMatrixAt(i, m4.compose(pos, qy, esc));
        for (const [j, lado] of [[0, 1], [1, -1]]) {
          o.set(0, 0, lado * .1 * p.s).applyQuaternion(qy);
          q.copy(qy).multiply(qz.setFromAxisAngle(eixoZ, sw * lado));
          ip.setMatrixAt(2 * i + j, m4.compose(v3(p.x + o.x, pos.y, z + o.z), q, esc));
        }
      });
      ic.instanceMatrix.needsUpdate = ip.instanceMatrix.needsUpdate = true;
    };
    const variantes = {
      cidade: E9 ? { rails: { deitado: [p(-8, 372, 1.6), p(-7, 350, 1.6)], empe: [p(-11.6, 372, 1.6), p(-11.2, 350, 1.6)] }, look: v3(10, 110, -1000) }   // em pé: junto ao meio-fio, a calçada e quem anda nela entram na tela estreita   // na faixa da esquerda: vê a calçada, as lojas e quem passa
        : { rails: { deitado: [p(-4, 372, 1.7), p(-3, 352, 1.7)], empe: [p(-2, 372, 1.7), p(-2, 352, 1.7)] }, look: v3(0, 120, -1000) },
      'cidade-sobe': { rails: { deitado: [p(-30, 200, 2), p(-26, 180, 2)], empe: [p(-12, 200, 2), p(-10, 182, 2)] }, look: v3(30, 560, -700),
        dir: [dirN(.1, .78, -1), dirN(.04, .85, -1)] },
      'cidade-fogo': { rails: { deitado: [p(160, 340, 150), p(140, 300, 130)], empe: [p(60, 340, 150), p(50, 300, 130)] }, look: v3(-60, 230, -900),
        dir: [dirN(-.22, .2, -1), dirN(-.06, .22, -1)], glow: 2.2 },
    };
    c.update = (t, e, nome) => {
      u.uTime.value = t;
      ped.visible = nome === 'cidade-sobe'; brasas.visible = nome === 'cidade-fogo';
      if (gente) { gente.ic.visible = gente.ip.visible = nome === 'cidade'; if (nome === 'cidade') andar(t); }
      u.uFogo.value = nome === 'cidade-fogo' ? 1.4 : 0;
      u.uOcc.value = nome === 'cidade' ? .38 : .12;           // depois, a energia cai
      c.skyU.uGlow.value = variantes[nome].glow ?? 1;
      if (ped.visible) {
        sem.forEach(([x, z, s, a, b], i) => {
          pos.set(x, 2 + (e * 520 + t * 3) * (.3 + a), z);
          q.setFromEuler(eul.set(t * (.2 + b) + a * 6, t * .3 + b * 6, 0)); esc.set(s, s * (.4 + a), s * (.6 + b));
          ped.setMatrixAt(i, m4.compose(pos, q, esc));
        });
        ped.instanceMatrix.needsUpdate = true;
      }
      if (brasas.visible) brasas.material.uniforms.uTime.value = t;
    };
    if (E9) terreno8(gltf.scene, 0, c.skyU, { mont: [60, 200], praia: false });   // depois dos shaders acima: encadeia a névoa da cor do céu neles
    pronto(c, variantes);
  });
}

// ---------------------------------------------------------------- tudo junto
export function criarChao(renderer, earth, low) {
  earth.traverse((o) => {
    if (!o.material) return;
    o.material = o.material.clone(); o.material.fog = false;
    // a Terra brilha com a própria textura: o chão fica escuro sem apagar o planeta
    if (o.material.map) { o.material.emissive = new THREE.Color(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = .55; }
  });
  const cenas = {};
  lago(low, (c) => { cenas.lago = c; });
  deserto(low, (c) => { cenas.deserto = c; });
  gelo(low, (c) => { cenas.gelo = c; });
  cidade(low, (c, vs) => { for (const k in vs) cenas[k] = Object.assign(Object.create(c), vs[k], { o: { ...c.o, ...(vs[k].dir && { dir: vs[k].dir }) } }); });
  let aspect = 1;
  return {
    resize(a) { aspect = a; },
    // devolve false se a cena ainda não carregou (quem chama desenha a versão antiga)
    render(nome, t, k, still, ceu) {
      const c = cenas[nome];
      if (!c) return false;
      const e = still ? .5 : k * k * (3 - 2 * k), empe = aspect < 1;
      if (c.cam.aspect !== aspect) { c.cam.aspect = aspect; c.cam.fov = empe ? 62 : 42; c.cam.updateProjectionMatrix(); }
      const [a, b] = empe ? c.rails.empe : c.rails.deitado;
      c.cam.position.lerpVectors(a, b, e);
      c.cam.lookAt(c.look.x - (empe ? c.o.lookShift : 0), c.look.y, c.look.z);   // em pé, mira mais ao centro para a Terra caber
      const dir = empe ? c.o.dir[1] : c.o.dir[0];
      c.scene.add(earth);                                  // a mesma Terra passa de cena em cena
      earth.position.copy(dir).multiplyScalar(3600).add(c.cam.position);
      earth.scale.setScalar(480 + 90 * e);                 // chega mais perto durante a cena
      earth.userData.model.rotation.y = t * .01 + 2;
      c.skyU.uE.value = dir; c.skyU.uTime.value = t;
      const rv = ceu ? ceu.v : 0;   // relâmpago (etapa 2)
      c.skyU.uRaio.value = rv; c.raio.intensity = rv * 3.2;
      if (ceu) c.raio.position.set(ceu.lado * 600, 900, -400).add(c.cam.position);
      c.update(t, e, nome, still);
      renderer.render(c.scene, c.cam);
      return true;
    },
  };
}
