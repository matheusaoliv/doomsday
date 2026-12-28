// Etapa 8 (teste): terreno do lago mais real, sem trocar a luz nem as cores do site.
// - rocha e neve do Poly Haven (CC0) projetadas nos 3 eixos, com relevo pela derivada da textura;
// - areia da praia, que escurece molhada rente à água;
// - luz do céu nas encostas que ficam contra o sol (sem ela, a serra vira uma silhueta preta);
// - névoa com a mesma cor do céu atrás de cada ponto, mais densa embaixo: a base das montanhas some no ar
//   em vez de virar um recorte claro (o defeito antigo: a névoa tinha uma cor e o céu outra).
import * as THREE from 'three';

const carregar = (n) => { const t = new THREE.TextureLoader().load(new URL(`../tex/solo/${n}.webp`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
let tex;

const CEU = `
  vec3 corCeu(vec3 d){ float up = clamp(d.y, 0., 1.), g = max(dot(d, uE8), 0.);
    vec3 c = mix(uFogC8 * 1.15, uTop8, pow(up, .45)) + vec3(1., .22, .12) * (pow(g, 10.) * .9 + pow(g, 3.) * .18) * uGlow8;
    #ifdef TONE_MAPPING
    c = toneMapping(c);
    #endif
    return linearToOutputTexel(vec4(c, 1.)).rgb; }`;
const NEVOA = `
  #ifdef USE_FOG
  { vec3 dV = normalize(vT8 - cameraPosition);
    float f = smoothstep(fogNear, fogFar, vFogDepth);
    float baixa = exp(-max(vT8.y - uAgua8, 0.) / 110.) * smoothstep(250., 2000., vFogDepth) * .6;   // névoa rente ao chão
    gl_FragColor.rgb = mix(gl_FragColor.rgb, corCeu(dV), clamp(max(f, baixa), 0., 1.)); }
  #endif`;

function encadear(m, fn) {
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); fn(sh); };
  m.customProgramCacheKey = () => 'e8-' + m.uuid;   // cada cena tem o seu: o lago tem margem, o deserto e o gelo não
  m.needsUpdate = true;
}

function comum(sh, skyU, agua) {
  Object.assign(sh.uniforms, { uE8: skyU.uE, uFogC8: skyU.uFog, uTop8: skyU.uTop, uGlow8: skyU.uGlow, uAgua8: { value: agua } });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vT8; varying vec3 vN8;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvT8 = (modelMatrix * vec4(transformed, 1.)).xyz; vN8 = normalize(mat3(modelMatrix) * objectNormal);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT8; varying vec3 vN8; uniform vec3 uE8, uFogC8, uTop8; uniform float uGlow8, uAgua8;' + CEU)
    .replace('#include <fog_fragment>', NEVOA);
}

// mont: altura (sobre a base) em que a rocha começa; praia: só o lago tem água
export function terreno8(root, agua, skyU, { mont = [30, 90], praia = true } = {}) {
  tex ??= { rocha: carregar('rocha'), areia: carregar('areia'), neve: carregar('neve') };
  root.traverse((o) => {
    if (!o.isMesh || o.material.userData.e8) return;
    const m = o.material; m.userData.e8 = true;
    if (m.name !== 'Terreno') { encadear(m, (sh) => comum(sh, skyU, agua)); return; }
    encadear(m, (sh) => {
      comum(sh, skyU, agua);
      Object.assign(sh.uniforms, { tRocha: { value: tex.rocha }, tAreia: { value: tex.areia }, tNeve: { value: tex.neve }, uMont: { value: new THREE.Vector3(mont[0], mont[1], praia ? 1 : 0) } });
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D tRocha, tAreia, tNeve; uniform vec3 uMont; float t8Alt, t8Praia, t8Mont;
        float tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t, p.zy).r * w.x + texture2D(t, p.xz).r * w.y + texture2D(t, p.xy).r * w.z; }`)
        .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
        {
          vec3 w = pow(abs(vN8), vec3(4.)); w /= w.x + w.y + w.z;
          float alt = vT8.y - uAgua8, inc = 1. - clamp(vN8.y, 0., 1.);
          float r1 = tri(tRocha, vT8 * .012, w), r2 = tri(tRocha, vT8 * .055, w), r3 = tri(tRocha, vT8 * .21, w);
          float longe = smoothstep(350., 1800., length(vT8 - cameraPosition));
          float rk = mix(r1 * .5 + r2 * .35 + r3 * .15, r1 * .7 + r2 * .3, longe);
          t8Mont = smoothstep(uMont.x, uMont.y, alt);
          diffuseColor.rgb *= mix(1., .4 + rk * 1.25, t8Mont);                                  // rocha com manchas e fendas
          float nv = smoothstep(.2, .3, dot(diffuseColor.rgb, vec3(.333)));                       // neve pintada no Blender
          float sn = tri(tNeve, vT8 * .02, w);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .64, .7) * (.8 + sn * .35), nv * t8Mont);
          float sd = tri(tAreia, vT8 * .35, w), sd2 = tri(tAreia, vT8 * .06, w);
          t8Praia = uMont.z * smoothstep(-.4, .3, alt) * (1. - smoothstep(1.8, 4.2, alt + (sd2 - .5) * 2.)) * (1. - smoothstep(.3, .55, inc));
          vec3 areia = vec3(.3, .235, .17) * (.7 + sd * .45 + sd2 * .25);
          areia *= mix(1., .5, 1. - smoothstep(0., 1.1, alt));                                    // molhada rente à água
          diffuseColor.rgb = mix(diffuseColor.rgb, areia, t8Praia * .9);
          t8Alt = (rk * t8Mont * 7. + sd * t8Praia * .15) * (1. - longe);   // sem relevo fino de longe: evita os pontinhos
        }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .4, t8Praia * (1. - smoothstep(0., 1.1, vT8.y - uAgua8)));')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 vp = -vViewPosition, dpx = dFdx(vp), dpy = dFdy(vp);
          float dhx = dFdx(t8Alt), dhy = dFdy(t8Alt);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dhx * r1 + dhy * r2)); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * uFogC8 * (.5 + .5 * clamp(vN8.y, 0., 1.)) * .55 * t8Mont;   // luz do céu na encosta`);
    });
  });
}
