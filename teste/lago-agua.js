// Teste da água do lago: a atual (chao.js) contra a da skill 3d-harbour-water. Não faz parte do site.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { criarChao } from '../assets/js/chao.js';
import '../assets/js/harbour-water.js';
import { margem } from '../assets/js/margem.js';

const q = new URLSearchParams(location.search), nova = q.get('agua') === 'nova', longe = q.get('vista') === 'longe', margemNova = q.get('margem') === 'nova';
document.getElementById('info').textContent = `margem ${margemNova ? 'nova' : 'atual'} · vista ${longe ? 'de longe' : 'de perto'}`;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;

new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('assets/models/terra-1024.glb', (g) => {
  const earth = new THREE.Group(); earth.add(g.scene); earth.userData.model = g.scene;
  const chao = criarChao(renderer, earth, false); chao.resize(innerWidth / innerHeight);
  const cam = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 14000);
  let scene, water, t0 = performance.now();
  (function quadro() {
    requestAnimationFrame(quadro);
    const t = (performance.now() - t0) / 1000;
    if (!chao.render('lago', t, 1)) return;            // monta a cena do lago (Terra, céu) como no site
    if (!scene) {
      scene = earth.parent;
      const lamp = scene.children.find((o) => o.isPointLight), antiga = scene.children.find((o) => o.isReflector);
      const L = lamp.position;
      if (longe) { cam.position.set(L.x + 160, L.y + 70, L.z + 380); cam.lookAt(L.x - 60, L.y - 20, L.z - 500); }
      else { cam.position.set(L.x + 16, 9 + 1.6, L.z + 34); cam.lookAt(L.x - 2, 9 + 1, L.z - 30); }
      if (nova) {   // a água do site já é a nova (chao.js); esta cópia fica só para comparar ajustes
        antiga.visible = false;
        water = globalThis.HarbourWater.create(THREE, Reflector, { size: 2600, segments: 512, level: 9, mirrorWidth: 1024, mirrorHeight: 576,
          body: 0x050b0e, sky: scene.fog.color.getHex() });
        const u = water.mesh.material.uniforms; u.fogRange.value.set(scene.fog.near, scene.fog.far);
        water.setWeather(.6, 0);                       // vento médio, sem chuva (o lago é parado)
        water.setLights([{ position: L, color: 0xffa24a, power: 22, radius: .6 }]);
        scene.add(water.mesh);
      }
      if (margemNova) margem(scene, 9);   // 9 = AGUA em chao.js
      window.pronto = true;
    }
    water?.setTime(t);
    renderer.render(scene, cam);
  })();
});
