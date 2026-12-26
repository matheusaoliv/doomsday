// Cena 3 (o lago): terreno feito no Blender (tools/blender/lago), água com reflexo, neblina e a luz vermelha da outra Terra.
// Coordenadas em metros. Blender (x, y, z) vira aqui (x, z, -y): o norte (picos e a outra Terra) fica em -z.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const AGUA = 9;                       // altura da água (montar.py: AGUA)
const NEVOA = new THREE.Color(0x5a2c2c), FOG_NEAR = 80, FOG_FAR = 2900;   // névoa linear: vale ~10%, picos ~60%
const EARTH_DIR = new THREE.Vector3(.38, .44, -1).normalize();   // de onde vem a outra Terra (alto, à direita)
const EARTH_DIR_EMPE = new THREE.Vector3(.18, .44, -1).normalize(); // em pé a tela é estreita: mais perto do centro

const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position.z = gl_Position.w; }`;
const SKY_FS = `uniform vec3 uE, uFog; uniform float uTime; varying vec3 vDir;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  void main(){ vec3 d = normalize(vDir);
    float up = clamp(d.y, 0., 1.), g = max(dot(d, uE), 0.);
    vec3 c = mix(uFog * 1.15, vec3(.012,.015,.04), pow(up, .45));        // horizonte avermelhado, alto quase preto
    c += vec3(1.,.22,.12) * (pow(g, 10.) * .9 + pow(g, 3.) * .18);          // brilho vermelho em volta da outra Terra
    vec2 q = floor(vec2(atan(d.x, d.z), d.y) * 420.);
    float s = step(.9975, h(q)) * smoothstep(.05, .4, up) * (1. - pow(g, 4.));
    c += s * (.6 + .4 * sin(uTime * 2. + h(q) * 40.));
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// água: o reflexo vem do Reflector; ondas = ruído que desloca a amostra; mistura de Fresnel (Schlick, n=1.333) com a cor do fundo
const WATER = {
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    uTime: { value: 0 }, uFog: { value: NEVOA }, uFogR: { value: new THREE.Vector2(FOG_NEAR, FOG_FAR) } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
    void main(){ vUv = textureMatrix * vec4(position,1.); vW = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uFogR; uniform vec3 uFog; varying vec4 vUv; varying vec3 vW;
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      float a = fract(sin(dot(i, vec2(127.1,311.7)))*43758.5), b = fract(sin(dot(i+vec2(1,0), vec2(127.1,311.7)))*43758.5),
            c = fract(sin(dot(i+vec2(0,1), vec2(127.1,311.7)))*43758.5), d = fract(sin(dot(i+vec2(1,1), vec2(127.1,311.7)))*43758.5);
      return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
    void main(){
      vec3 v = cameraPosition - vW; float dist = length(v); v /= dist;
      vec2 p = vW.xz * vec2(.05, .28); float t = uTime * .35;   // ondas alongadas na horizontal (riscos de vento)
      vec2 w = vec2(n(p + t) - n(p - t + 7.), n(p * 1.7 - t + 3.) - n(p * 1.7 + t + 11.));
      w *= smoothstep(4., 40., dist) * (1. - smoothstep(60., 700., dist));   // perto e longe, água mais lisa                      // longe, as ondas somem (menores que um pixel)
      vec4 uv = vUv; uv.xy += w * .45 * uv.w / max(dist * .05, 1.);
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      float cosi = clamp(v.y, 0., 1.), F = .02 + .98 * pow(1. - cosi, 5.);
      vec3 col = mix(vec3(.006,.012,.016), refl, clamp(F * 1.1 + .25, 0., 1.));
      col = mix(col, uFog, clamp((dist - uFogR.x) / (uFogR.y - uFogR.x), 0., 1.));
      gl_FragColor = vec4(col, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function criarLago(renderer, earth, low, onReady) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(NEVOA, FOG_NEAR, FOG_FAR);
  const cam = new THREE.PerspectiveCamera(42, 1, 1, 6000);

  const skyU = { uE: { value: EARTH_DIR }, uFog: { value: NEVOA }, uTime: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16),
    new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -1;
  scene.add(sky);

  // luz: céu frio de cima, chão escuro; a chave é vermelha e vem da outra Terra; a janela da cabana é a única luz quente
  scene.add(new THREE.HemisphereLight(0x3a4a6a, 0x0a0606, .9));
  const red = new THREE.DirectionalLight(0xff6448, 1.7);
  red.position.copy(EARTH_DIR).multiplyScalar(500);
  scene.add(red);
  const sol = new THREE.DirectionalLight(0xffd8b0, .6);    // o Sol, fraco e de lado: só contorna as cristas
  sol.position.set(-900, 100, 180);
  scene.add(sol);

  // a outra Terra: longe, sem neblina (o brilho do céu já faz a transição)
  earth.traverse((o) => {
    if (!o.material) return;
    o.material = o.material.clone(); o.material.fog = false;
    // a Terra brilha com a própria textura: o vale fica escuro sem apagar o planeta
    if (o.material.map) { o.material.emissive = new THREE.Color(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = .55; }
  });
  earth.position.copy(EARTH_DIR).multiplyScalar(3600);
  earth.scale.setScalar(520);
  scene.add(earth);

  const mirror = new Reflector(new THREE.PlaneGeometry(2600, 2600), {
    textureWidth: low ? 512 : 1024, textureHeight: low ? 512 : 1024, clipBias: .003, multisample: 0, shader: WATER,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = AGUA;
  scene.add(mirror);

  const trilhos = {}, look = new THREE.Vector3();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load('assets/models/lago.glb', (gltf) => {
    scene.add(gltf.scene);
    let janela; const cabana = new THREE.Vector3();
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.name === 'Janela') janela = o;
      if (o.material.name === 'Cabana') new THREE.Box3().setFromObject(o).getCenter(cabana);   // o otimizador junta cabana e telhado num só mesh
      if (o.material.name === 'Terreno') o.material.roughness = 1;
    });
    // câmera baixa na margem, atrás e à direita da cabana (ela fica no canto esquerdo, dando a escala); altura tirada do terreno
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
    const chao = (x, z) => { ray.set(new THREE.Vector3(x, 800, z), down); const h = ray.intersectObject(gltf.scene, true)[0]; return h ? h.point.y : AGUA; };
    // dois trilhos: deitado, a cabana fica no terço esquerdo; em pé, perto do centro (a tela é estreita)
    const ponto = (dx, dz, alt) => { const v = new THREE.Vector3(cabana.x + dx, 0, cabana.z + dz); v.y = Math.max(chao(v.x, v.z), AGUA) + alt; return v; };
    trilhos.deitado = [ponto(22, 84, 3), ponto(22, 70, 2.4)];
    trilhos.empe = [ponto(7, 84, 3), ponto(7, 70, 2.4)];
    look.set(cabana.x + 200, 230, cabana.z - 1000);
    if (janela) {
      const lamp = new THREE.PointLight(0xffa24a, 260, 60);
      janela.getWorldPosition(lamp.position); lamp.position.x += 2;
      scene.add(lamp);
    }
    onReady();
  });

  return {
    resize(a) { cam.aspect = a; cam.fov = a < 1 ? 62 : 42; cam.updateProjectionMatrix(); },
    render(t, k, still) {
      const e = still ? .5 : k * k * (3 - 2 * k);
      const [a, b] = cam.aspect < 1 ? trilhos.empe : trilhos.deitado;
      cam.position.lerpVectors(a, b, e);
      cam.lookAt(look.x - (cam.aspect < 1 ? 93 : 0), look.y, look.z);   // em pé, mira mais ao centro para a Terra caber
      skyU.uTime.value = t;
      mirror.material.uniforms.uTime.value = t;
      earth.userData.model.rotation.y = t * .01 + 2;
      const dir = cam.aspect < 1 ? EARTH_DIR_EMPE : EARTH_DIR;
      earth.position.copy(dir).multiplyScalar(3600); skyU.uE.value = dir;
      earth.scale.setScalar(480 + 90 * e);                // a outra Terra chega mais perto durante a cena
      renderer.render(scene, cam);
    },
  };
}
