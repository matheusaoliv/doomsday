// A Incursão: 15 cenas controladas pela rolagem (roteiro em docs/battleworld-spec.md, seção 10).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { criarChao } from './chao.js';
import { criarMontagem } from './montagem.js';
import { iniciarMapa } from './mapa.js';
import * as som from './som.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { calmo, botaoCalmo, criarSentir, criarRaios, criarGraos, criarTempestade, EROSAO_GLSL } from './incursao-fx.js';

const $ = (id) => document.getElementById(id);
const section = $('incursao');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 3 níveis automáticos (0 baixo, 1 médio, 2 alto) pelo aparelho; ?nivel=0|1|2 força um nível para testar
const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8, estreito = matchMedia('(max-width: 800px)').matches;
const forcado = new URLSearchParams(location.search).get('nivel');
const nivel = forcado !== null ? THREE.MathUtils.clamp(+forcado | 0, 0, 2) : estreito || cores <= 4 || mem <= 4 ? 0 : cores >= 8 && innerWidth >= 1200 ? 2 : 1;
const low = nivel === 0;
const RAZAO = [1.25, 1.5, 2];
const E5 = new URLSearchParams(location.search).get('etapa5') !== '0';   // etapa 5 ligada; ?etapa5=0 mostra a anterior
document.documentElement.classList.toggle('e5', E5);   // CSS da etapa 5 (bordas seguras, celular deitado)
const E6 = new URLSearchParams(location.search).get('etapa6') !== '0';   // etapa 6 ligada; ?etapa6=0 mostra o som anterior
const E4 = new URLSearchParams(location.search).get('etapa4') !== '0';   // etapa 4 ligada; ?etapa4=0 mostra a anterior
const E3 = new URLSearchParams(location.search).get('etapa3') !== '0';   // etapa 3 ligada; ?etapa3=0 mostra a anterior
const E7 = new URLSearchParams(location.search).get('etapa7') !== '0';   // etapa 7 ligada (Terra em esfera com mapas Solar System Scope, CC BY 4.0); ?etapa7=0 mostra a anterior
const E11 = new URLSearchParams(location.search).get('etapa11') !== '0';   // etapa 11 ligada: as peças dos 41 domínios feitas no Blender; ?etapa11=0 mostra as anteriores
const E14 = new URLSearchParams(location.search).get('etapa14') !== '0';   // etapa 14 aprovada: sombra de contato do castelo e castelo em terra firme
const E15 = new URLSearchParams(location.search).get('etapa15') === '1';   // etapa 15 em teste: cinema, item 2 (cor de filme)
const E13 = new URLSearchParams(location.search).get('etapa13') !== '0';   // etapa 13 ligada: entrar num domínio a partir do mapa; ?etapa13=0 tira o botão
const E12 = new URLSearchParams(location.search).get('etapa12') !== '0';   // etapa 12 ligada: montagem pela rolagem com paradas e câmera só pelo tempo; ?etapa12=0 mostra a anterior
const E2 = new URLSearchParams(location.search).get('etapa2') !== '0';   // etapa 2 ligada; ?etapa2=0 mostra a versão anterior para comparar

// ---------------------------------------------------------------- cenas
// [início na rolagem (0-1), tipo, cenário do chão]
const BEATS = [
  [0, 'space'], [.06, 'space'], [.18, 'ground', 0], [.26, 'ground', 1], [.31, 'ground', 2],
  [.38, 'space'], [.44, 'ground', 3], [.48, 'space'], [.56, 'ground', 4], [.62, 'space'],
  [.68, 'ground', 5], [.74, 'space'], [.82, 'space'], [.86, 'space'], [.92, 'space'],
];
// cenário do chão -> cena 3D (as que faltam ainda usam o desenho antigo em shader)
const CHAO_3D = { 0: 'lago', 1: 'cidade', 2: 'deserto', 3: 'gelo', 4: 'cidade-sobe', 5: 'cidade-fogo' };

function beatAt(p) {
  let i = BEATS.length - 1;
  while (i > 0 && p < BEATS[i][0]) i--;
  const end = i + 1 < BEATS.length ? BEATS[i + 1][0] : 1;
  return { i, k: THREE.MathUtils.clamp((p - BEATS[i][0]) / (end - BEATS[i][0]), 0, 1) };
}
// distância entre os centros das Terras (raio 1) ao longo da rolagem; 2 = encostando
const SEP = [[0, 4.4], [.48, 4.4], [.56, 3.3], [.62, 3.3], [.68, 2.25], [.74, 2.25], [.82, 1.92], [.92, 1.92], [1, 0]];
function sepAt(p) {
  for (let j = 1; j < SEP.length; j++) if (p <= SEP[j][0]) {
    const [p0, a] = SEP[j - 1], [p1, b] = SEP[j];
    return a + (b - a) * ((p - p0) / (p1 - p0 || 1));
  }
  return 0;
}
const ease = (t) => t * t * (3 - 2 * t);

// ---------------------------------------------------------------- GLSL
const NOISE = `
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float h1(float n){return fract(sin(n)*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p*=2.03;a*=.5;}return v;}
float h3(vec3 p){return fract(sin(dot(p,vec3(17.1,113.7,57.3)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n3(p);p*=2.1;a*=.5;}return v;}
`;
const PLANE_VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FULL_VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const SPHERE_VS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vW;
void main(){ vP=position; vN=normalize(normalMatrix*normal); vW=normalize(mat3(modelMatrix)*normal);
  vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`;

// céu de estrelas com faixa da Via Láctea (fundo do espaço)
const SPACE_BG_FS = `precision highp float; uniform float uTime,uAspect,uDark; varying vec2 vUv; ${NOISE}
void main(){ vec2 p=(vUv-.5)*vec2(uAspect,1.); float band=exp(-pow((p.y+p.x*.35)*2.6,2.));
  float n=fbm(p*3.+vec2(uTime*.004,0.)); vec3 c=vec3(.006,.008,.02)+band*(vec3(.3,.26,.4)*n*n+vec3(.04,.03,.07));
  c+=vec3(.9)*step(.9985,h2(floor(vUv*vec2(uAspect,1.)*700.)))*(.4+band);
  gl_FragColor=vec4(c*(1.-uDark),1.); }`;

// atmosfera: brilho na borda (fresnel)
// segue o sol: azul no lado do dia, faixa laranja no terminador, quase nada no lado da noite
const ATMO_FS = `precision highp float; uniform vec3 uColor; uniform vec3 uSun; uniform float uI; varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){ float r=pow(1.-max(dot(vN,vV),0.),2.6); float sd=dot(vW,uSun);
  vec3 c=mix(vec3(1.,.48,.22),uColor,smoothstep(-.15,.6,sd)); float k=.12+.88*smoothstep(-.45,.35,sd);
  gl_FragColor=vec4(c*r*uI*k,r*k); }`;

// rachaduras que brilham do lado do contato
const HEAT_FS = `precision highp float; uniform vec3 uDir; uniform float uHeat,uTime; varying vec3 vW; varying vec3 vP;
vec3 hh(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float vor(vec3 x){vec3 i=floor(x),f=fract(x);float d1=8.,d2=8.;
  for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c);vec3 r=g+hh(i+g)-f;float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return sqrt(d2)-sqrt(d1);}
void main(){ float f=dot(normalize(vW),uDir); float m=smoothstep(1.-uHeat*1.35,1.,f);
  if(m<=0.){discard;} float e=vor(vP*5.5); float line=smoothstep(.07,0.,e)*(.8+.2*sin(uTime*9.+vP.x*20.));
  float g=m*(line*1.6+pow(m,5.)*1.2); vec3 col=mix(vec3(1.,.32,.04),vec3(1.,.92,.55),pow(m,3.));
  gl_FragColor=vec4(col*g,g); }`;

// anel de fogo com miolo rosa (por onde a outra Terra chega)
const PORTAL_FS = `precision highp float; uniform float uTime,uOpen; varying vec2 vUv; ${NOISE}
void main(){ vec2 p=(vUv-.5)*2.; float r=length(p)/max(uOpen,.001);
  float w=r*5.-uTime*1.2; vec2 q=mat2(cos(w),-sin(w),sin(w),cos(w))*p/max(uOpen,.001); // giro sem emenda
  float n=fbm(q*2.5+uTime*.4);
  float ring=smoothstep(.13,0.,abs(r-.9+.07*n));
  float inside=smoothstep(.92,.6,r);
  float sw=fbm(q*3.);
  vec3 c=vec3(1.,.55,.18)*ring*2.4+vec3(1.,.9,.6)*pow(ring,4.)*2.+inside*mix(vec3(.45,.08,.6),vec3(1.,.3,.8),sw)*sw*1.5;
  gl_FragColor=vec4(c,clamp(ring+inside*.85,0.,1.)*step(.001,uOpen)); }`;

// bola de magma (fim da incursão / núcleo da montagem)
const MAGMA_FS = `precision highp float; uniform float uTime,uGlow; varying vec3 vN; varying vec3 vV; varying vec3 vP; ${NOISE}
void main(){ float n=fbm3(vP*3.+vec3(0.,uTime*.35,uTime*.1)); float rim=pow(1.-max(dot(vN,vV),0.),2.);
  vec3 c=mix(vec3(.22,.02,0.),vec3(1.,.33,.04),smoothstep(.35,.62,n)); c=mix(c,vec3(1.,.9,.6),smoothstep(.62,.8,n));
  c+=vec3(1.,.5,.12)*rim*1.6; gl_FragColor=vec4(c*uGlow,1.); }`;

// cenas no chão: céu (camada 0) e silhuetas, fogo, mísseis (camada 1), com a outra Terra entre as duas
const GROUND_FS = `precision highp float; uniform float uTime,uType,uLayer,uAspect,uK; varying vec2 vUv; ${NOISE}
const float HZ=.34;
vec3 sky(vec2 uv){ float t=clamp((uv.y-HZ)/(1.-HZ),0.,1.); int T=int(uType+.5); vec3 top,hor;
  if(T==0){top=vec3(.1,.1,.32);hor=vec3(1.,.42,.33);}
  else if(T==1){top=vec3(.5,.55,.6);hor=vec3(.82,.79,.72);}
  else if(T==2){top=vec3(.12,.17,.38);hor=vec3(1.,.52,.18);}
  else if(T==3){top=vec3(.01,.025,.07);hor=vec3(.04,.13,.22);}
  else if(T==4){top=vec3(.42,.1,.33);hor=vec3(.95,.45,.55);}
  else {top=vec3(.32,.03,.02);hor=vec3(1.,.28,.07);}
  vec3 c=mix(hor,top,pow(t,.6));
  if(T==2){ float d=length((uv-vec2(.74,HZ+.05))*vec2(uAspect,1.)); c+=vec3(1.,.8,.4)*(smoothstep(.045,.032,d)+.35*exp(-d*8.)); }
  if(T==3){ c+=vec3(.9)*step(.997,h2(floor(uv*vec2(uAspect,1.)*400.)))*t;
    float a=fbm(vec2(uv.x*3.+uTime*.05,uTime*.1)); float band=exp(-pow((uv.y-.72-.1*sin(uv.x*6.+a*4.))*5.,2.)); c+=vec3(.1,1.,.5)*band*a; }
  if(T==5){ c+=vec3(1.,.4,.1)*fbm(uv*vec2(4.,2.)+uTime*.2)*.3*(1.-t); }
  if(T==1||T==5){ c=mix(c,vec3(.6,.55,.5)*(T==5?.35:1.),.25*fbm(uv*3.+uTime*.03)); }
  return c; }
float mtn(float x){ return HZ+.03+.25*clamp(uAspect,.4,1.)*pow(abs(x-.5)*2.,1.6)*(.6+.5*fbm(vec2(x*uAspect*2.,1.))); }
vec4 fg(vec2 uv){ int T=int(uType+.5); float x=uv.x*uAspect; vec4 o=vec4(0.);
  if(T==0){
    float m=mtn(uv.x);
    if(uv.y<m&&uv.y>HZ) o=vec4(vec3(.05,.04,.08)+vec3(.15,.08,.1)*(uv.y-HZ)*3.,1.);
    if(uv.y<=HZ){ vec2 r=vec2(uv.x+.004*sin(uv.y*300.+uTime*2.),2.*HZ-uv.y); vec3 w=sky(r)*.5; if(r.y<mtn(r.x)) w=vec3(.03,.02,.05);
      w+=vec3(1.,.7,.3)*step(.985,h2(floor(vec2(x*120.,uv.y*40.))))*smoothstep(HZ-.025,HZ,uv.y)*step(.22,abs(uv.x-.5)); o=vec4(w,1.); }
  }
  if(T==1||T==4||T==5){
    float col=floor(x*14.); float hgt=HZ-.01+.35*pow(h1(col*7.7),1.5);
    if(T==1) hgt-=.1*step(.55,h1(col*5.3))*fract(x*14.);
    vec3 bc=T==1?vec3(.2,.19,.19)*(.6+.8*(uv.y-HZ+.3)):T==4?vec3(.17,.05,.14):vec3(.04,.02,.02);
    if(uv.y<hgt){ vec3 c=bc*(.7+.3*h1(col)); vec2 wv=fract(vec2(x*84.,uv.y*60.));
      float win=step(.3,wv.x)*step(.4,wv.y)*step(.5,h2(floor(vec2(x*84.,uv.y*60.))));
      if(T==1) c*=1.-.55*win; if(T==4) c+=vec3(.9,.5,.7)*win*.25; if(T==5) c+=vec3(1.,.5,.1)*win*.6*(.5+.5*sin(uTime*8.+col)); o=vec4(c,1.); }
    if(T==5){ float f=fbm(vec2(x*6.,uv.y*8.-uTime*1.5)); float fl=smoothstep(HZ+.05,HZ-.15,uv.y-f*.12);
      o.rgb+=vec3(1.,.45,.08)*fl*f*1.6; o.a=max(o.a,fl*f);
      for(int i=0;i<4;i++){ float fi=float(i); float tt=fract(uTime*.25+h1(fi*9.)); vec2 p=vec2(h1(fi*4.)*uAspect*1.2,1.1-tt);
        vec2 d=vec2(x,uv.y)-p; vec2 dir=normalize(vec2(-.4,-1.)); float al=dot(d,-dir); float pe=abs(d.x*dir.y-d.y*dir.x);
        float m=smoothstep(.004,0.,pe)*smoothstep(.25,0.,al)*step(0.,al); o.rgb+=vec3(1.,.8,.5)*m*2.; o.a=max(o.a,m); } }
    if(T==4){ for(int i=0;i<24;i++){ float fi=float(i); vec2 p=vec2(h1(fi*1.7)*uAspect,mod(HZ+h1(fi*5.1)*.5+uTime*(.03+.05*h1(fi))+uK*.3,1.));
      vec2 s=vec2(.006+.012*h1(fi*2.)); float b=step(abs(x-p.x),s.x)*step(abs(uv.y-p.y),s.y); o=mix(o,vec4(.12,.03,.1,1.),b); } }
    if(T==1){ float d=fbm(vec2(x*2.+uTime*.05,uv.y*3.)); float a=.35*d*smoothstep(HZ+.2,0.,uv.y);
      o.rgb=mix(o.rgb,vec3(.75,.7,.62),a); o.a=max(o.a,a); }
  }
  if(T==2||T==3){
    float g=HZ+.015*fbm(vec2(x*8.,0.));
    float mesa=T==2?HZ+.06*smoothstep(.55,.6,fbm(vec2(x*1.2,3.))):HZ+.03+.08*pow(fbm(vec2(x*2.5,7.)),2.);
    vec3 gc=T==2?mix(vec3(.16,.09,.05),vec3(.45,.25,.12),uv.y/HZ):mix(vec3(.22,.32,.42),vec3(.6,.75,.85),uv.y/HZ);
    if(uv.y<g) o=vec4(gc*(.85+.15*n2(vec2(x*40.,uv.y*80.))),1.);
    else if(uv.y<mesa) o=vec4(T==2?vec3(.12,.06,.05):vec3(.14,.19,.27),1.);
    for(int i=0;i<3;i++){ float fi=float(i); float px=(.25+.27*fi+.05*h1(fi))*uAspect; float k=clamp((uK-.12*fi)/(1.-.12*fi),0.,1.);
      if(k<=0.) continue; float py=HZ-.08+k*k*1.2; vec2 d=vec2(x-px,uv.y-py);
      float body=step(abs(d.x),.004)*step(-.04,d.y)*step(d.y,0.);
      float flame=exp(-length(d*vec2(60.,25.)+vec2(0.,1.2)))*1.5;
      float smoke=smoothstep(.04+(py-uv.y)*.15,0.,abs(d.x))*step(uv.y,py)*step(HZ-.1,uv.y)*fbm(vec2(x*10.,uv.y*6.-uTime));
      o.rgb=mix(o.rgb,vec3(.8,.78,.75)*(T==3?.7:1.),smoke*.8); o.a=max(o.a,smoke*.8);
      o.rgb=mix(o.rgb,vec3(.85),body); o.a=max(o.a,body);
      o.rgb+=vec3(1.,.6,.2)*flame; o.a=max(o.a,min(1.,flame)); }
  }
  return o; }
void main(){ vec4 c=uLayer<.5?vec4(sky(vUv),1.):fg(vUv);
  float v=smoothstep(1.25,.35,length((vUv-.5)*vec2(uAspect,1.)*.9)); c.rgb*=mix(.55,1.,v); gl_FragColor=c; }`;

// ---------------------------------------------------------------- montagem da cena
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('incCanvas'), antialias: !low, powerPreference: 'high-performance' });
} catch (e) {
  section.classList.add('inc--static');
  throw e;
}
let razao = RAZAO[nivel];
if (new URLSearchParams(location.search).has('depurar')) window.bwR = renderer;   // só para o script de medida
renderer.setPixelRatio(Math.min(devicePixelRatio, razao));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.autoClear = false;

const t0 = performance.now();
const shaderMat = (fs, uniforms, { vs = FULL_VS, ...extra } = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, ...extra });
const fullQuad = (mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; return m; };
const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

// espaço
const space = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(35, 1, .1, 200);
const bgU = { uTime: { value: 0 }, uAspect: { value: 1 }, uDark: { value: 0 } };
const bgScene = new THREE.Scene();
bgScene.add(fullQuad(shaderMat(SPACE_BG_FS, bgU, { depthTest: false, depthWrite: false })));
space.add(new THREE.AmbientLight(0x8899bb, .08));
const sun = new THREE.DirectionalLight(0xfff4e8, 3.2);
sun.position.set(-6, 3, 6);
space.add(sun);

const SOL = new THREE.Vector3(-6, 3, 6).normalize(), estica = new THREE.Vector3(), eixoAbs = new THREE.Vector3();   // mesma direção da luz do sol
// superfície: luzes das cidades só no lado da noite (NASA Black Marble), mar liso que reflete o sol,
// e a frente de lava que se espalha a partir do ponto do choque (uMelt 0 → 1)
// o modelo antigo tem UV em cruz de cubo; a esfera da etapa 7 usa UV retangular, igual aos mapas (sem o pedaço bege nos polos)
const texNASA = (url, srgb) => { const t = new THREE.TextureLoader().load(url); t.flipY = E7; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const NOITE = texNASA('assets/img/battleworld/terra-noite.webp', true), ASPEREZA = texNASA('assets/img/battleworld/terra-aspereza.webp');
// etapa 7: dia com mar azul (o mapa antigo deixava o oceano quase preto no espaço) e nuvens de verdade no lugar do ruído
const TAM7 = nivel === 2 ? 2048 : 1024;
const DIA = E7 ? texNASA(`assets/img/battleworld/terra-dia-${TAM7}.webp`, true) : null;
const NUVENS = E7 ? (() => { const t = new THREE.TextureLoader().load(`assets/img/battleworld/terra-nuvens-${TAM7}.webp`); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; })() : null;
function superficie(mat, surfU, quente) {
  const m = mat.clone();
  if (DIA) m.map = DIA;
  m.emissiveMap = NOITE; m.emissive.set(quente ? 0xffa060 : 0xffd9a0); m.roughnessMap = ASPEREZA; m.roughness = 1; m.metalness = 0;
  if (quente) m.color.setRGB(1.06, .92, .84);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, surfU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvWN = mat3(modelMatrix) * objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN; uniform vec3 uSol, uImp; uniform float uMelt, uDis;\n' + EROSAO_GLSL)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uDis > 0. && erosao(normalize(vWN), uImp) < uDis * 1.2 - .08) discard;   // desfaz do choque para fora')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 wn = normalize(vWN);
      totalEmissiveRadiance *= smoothstep(.12, -.22, dot(wn, uSol)) * 1.8;
      float ang = acos(clamp(dot(wn, uImp), -1., 1.)), fr = uMelt * 3.4;
      float lava = 1. - smoothstep(fr - .3, fr, ang), borda = lava * smoothstep(fr - .5, fr - .05, ang);
      float veio = .5 + .5 * sin(wn.x * 31. + 4. * sin(wn.y * 13.)) * sin(wn.z * 27. + 4. * sin(wn.x * 11.));
      veio = smoothstep(.55, .95, veio);   // crosta escura com veios quentes, não um laranja liso
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .012, .008), lava);
      totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(1., .28, .04) * (.12 + 1.4 * veio + 3.2 * borda), lava);`);
  };
  return m;
}
// nuvens por ruído (a camada de nuvens da NASA não está acessível): acesas pelo sol, escuras à noite,
// laranja no terminador, e queimam à frente da lava no choque
const CLOUD_FS = `precision highp float; uniform vec3 uSol, uImp; uniform float uMelt, uT, uSeed, uDis; uniform sampler2D uNuv; uniform float uTemNuv; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vW; ${NOISE} ${EROSAO_GLSL}
void main(){ vec3 p = normalize(vP);
  if (uDis > 0. && erosao(normalize(vW), uImp) < uDis * 1.2 - .08) discard;
  float n = fbm3(p * 3.1 + uSeed + vec3(uT * .012, 0., 0.)) * .72 + fbm3(p * 8.3 + uSeed * 1.7) * .38;
  float d = smoothstep(.6, .82, n) * (1. - smoothstep(.75, .98, abs(p.y)) * .5);
  if (uTemNuv > .5) {   // mapa de nuvens: u pela longitude, sem costura (escolhe a coordenada que não salta)
    float u = atan(p.z, -p.x) / 6.2831853 + uSeed * .21 + uT * .0015, v = 1. - acos(clamp(p.y, -1., 1.)) / 3.1415927;
    float ua = fract(u), ub = fract(u + .5) - .5; u = fwidth(ua) < fwidth(ub) - .001 ? ua : ub;
    d = smoothstep(.18, .75, texture2D(uNuv, vec2(u, v)).r) * (.85 + .3 * n); }
  float sd = dot(vW, uSol), luz = smoothstep(-.22, .35, sd);
  float ang = acos(clamp(dot(vW, uImp), -1., 1.)), queima = uMelt < .001 ? 1. : smoothstep(uMelt * 3.4, uMelt * 3.4 + .6, ang);
  float a = d * queima * (.15 + .85 * luz) * .75;
  vec3 c = mix(vec3(.04, .05, .07), vec3(1., .98, .95), luz) + vec3(1., .45, .18) * .35 * (1. - smoothstep(0., .3, abs(sd - .05)));
  gl_FragColor = vec4(c * a, a); }`;
function makeEarth(model, atmoColor, quente = false) {
  const g = new THREE.Group();
  g.add(model);
  const surfU = { uSol: { value: SOL }, uImp: { value: new THREE.Vector3(1, 0, 0) }, uMelt: { value: 0 }, uDis: { value: 0 } };
  model.traverse((o) => { if (o.isMesh) o.material = superficie(o.material, surfU, quente); });
  const atmoU = { uColor: { value: new THREE.Color(atmoColor) }, uSun: { value: SOL }, uI: { value: 1.35 } };
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.035, 64, 32), shaderMat(ATMO_FS, atmoU, { vs: SPHERE_VS, ...additive })));
  const heatU = { uDir: { value: new THREE.Vector3(1, 0, 0) }, uHeat: { value: 0 }, uTime: { value: 0 } };
  const heat = new THREE.Mesh(new THREE.SphereGeometry(1.008, 96, 48), shaderMat(HEAT_FS, heatU, { vs: SPHERE_VS, ...additive }));
  model.add(heat); // gira junto com a Terra, as rachaduras ficam presas na crosta
  const cloudU = { uSol: { value: SOL }, uImp: surfU.uImp, uMelt: surfU.uMelt, uDis: surfU.uDis, uT: { value: 0 }, uSeed: { value: quente ? 7.3 : 1.1 }, uNuv: { value: NUVENS }, uTemNuv: { value: NUVENS ? 1 : 0 } };
  const nuvens = new THREE.Mesh(new THREE.SphereGeometry(1.012, 96, 48), shaderMat(CLOUD_FS, cloudU, { vs: SPHERE_VS, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  model.add(nuvens);   // giram com a Terra; o ruído anda devagar por cima
  g.userData = { atmoU, heatU, model, surfU, cloudU };
  return g;
}

const portalU = { uTime: { value: 0 }, uOpen: { value: 0 } };
const portal = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), shaderMat(PORTAL_FS, portalU, { vs: PLANE_VS, ...additive }));
space.add(portal);

// trilhas de mísseis
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,190,110,.8)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
const trails = [];
const trailMat = new THREE.MeshBasicMaterial({ color: 0xffa64d, ...additive });
for (let i = 0; i < 8; i++) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), trailMat);
  m.userData.seed = Math.random();
  trails.push(m); space.add(m);
}
const flashes = Array.from({ length: 8 }, () => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, ...additive, color: 0xffd9a0 }));
  space.add(s); return s;
});
const contactGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, ...additive }));
space.add(contactGlow);

// arcos de energia entre as Terras
const ARC_N = 6, ARC_P = 24;
const arcs = Array.from({ length: ARC_N }, () => {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC_P * 3), 3));
  const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x9fe6ff, ...additive, opacity: 0 }));
  l.frustumCulled = false; space.add(l); return l;
});

// fragmentos da explosão
const FRAG_N = reduce ? 200 : low ? 500 : 1500;
const frags = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045, 0),
  new THREE.MeshStandardMaterial({ color: 0x2a1d16, emissive: 0xff5a14, emissiveIntensity: .7, flatShading: true }), FRAG_N);
const fragData = Array.from({ length: FRAG_N }, () => ({
  dir: (() => { const v = new THREE.Vector3().randomDirection(); v.z = Math.min(v.z, .15); return v.normalize(); })(), speed: .6 + Math.random() * 3.4, size: .3 + Math.random() * .9,
  spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(6),
  delay: Math.random() ** 2 * .45,   // saem aos poucos: coisa enorme parece lenta
}));
frags.frustumCulled = false; space.add(frags);
if (E2) {   // destroços como lascas de rocha (blender-physics-sim: pedaços pré-cortados, soltos num quadro marcado), não bolinhas
  const g = new THREE.DodecahedronGeometry(.045, 0).toNonIndexed(), a = g.attributes.position;
  const desvio = new Map();
  for (let q = 0; q < a.count; q++) { const key = [a.getX(q), a.getY(q), a.getZ(q)].map((x) => x.toFixed(4)).join(); if (!desvio.has(key)) desvio.set(key, .7 + Math.random() * .6); a.setXYZ(q, a.getX(q) * desvio.get(key), a.getY(q) * desvio.get(key) * .72, a.getZ(q) * desvio.get(key)); }
  g.computeVertexNormals(); frags.geometry.dispose(); frags.geometry = g;
  fragData.forEach((d) => { d.dims = new THREE.Vector3(.6 + Math.random() * .9, .4 + Math.random() * .6, .6 + Math.random() * .9); });
}
// cada pedaço esfria: branco quente → laranja → vermelho-escuro → rocha (~3 s); a cor vira emissão (e brilho no bloom)
const fragCor = new THREE.Color();
for (let j = 0; j < FRAG_N; j++) frags.setColorAt(j, fragCor.setRGB(1, 1, 1));
frags.material.onBeforeCompile = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance = vColor.rgb;\n#endif');
};
const esfria = (tt) => {   // tt em segundos de voo
  const q = Math.exp(-Math.max(0, tt) / 1.1);
  return q > .6 ? fragCor.setRGB(3.2, 2.6, 1.9).lerp(fragCor.clone().setRGB(2.2, .9, .25), (1 - q) / .4)
    : fragCor.setRGB(2.2, .9, .25).multiplyScalar(q / .6).lerp(fragCor.clone().setRGB(.1, .02, .012), 1 - q / .6);
};
const dummy = new THREE.Object3D();

const magmaU = { uTime: { value: 0 }, uGlow: { value: 1 } };
const magma = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), shaderMat(MAGMA_FS, magmaU, { vs: SPHERE_VS }));
const fireRing = new THREE.Mesh(new THREE.TorusGeometry(1, .015, 8, 160), new THREE.MeshBasicMaterial({ color: 0xff8a2a, ...additive }));
fireRing.rotation.set(1.25, .2, 0);
space.add(magma, fireRing);

// onda de choque: dois anéis que se abrem no plano do contato (o segundo mais fraco e mais lento)
const SHOCK_FS = `uniform float uR; uniform float uA; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 p = vUv * 2. - 1.; float r = length(p), a = atan(p.y, p.x);
  float n = .7 + .3 * sin(a * 23. + uR * 7.) * sin(a * 9. - uR * 3.);
  float w = smoothstep(uR - .05, uR, r) * smoothstep(uR + .012, uR, r);
  gl_FragColor = vec4(vec3(1., .62, .3) * w * n * uA, 1.); }`;
const shockN = new THREE.Vector3(), SHOCK_TILT = new THREE.Vector3(0, .45, 1);
const shocks = [0, 1].map(() => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shaderMat(SHOCK_FS, { uR: { value: 0 }, uA: { value: 0 } }, { vs: PLANE_VS, ...additive, side: THREE.DoubleSide }));
  m.visible = false; space.add(m); return m;
});

// chão
const ground = new THREE.Scene();
const gCam = new THREE.PerspectiveCamera(50, 1, .1, 200);
const gU = { uTime: { value: 0 }, uType: { value: 0 }, uLayer: { value: 0 }, uAspect: { value: 1 }, uK: { value: 0 } };
const gBg = fullQuad(shaderMat(GROUND_FS, gU, { depthTest: false, depthWrite: false }));
const gFgU = { ...gU, uLayer: { value: 1 } };
const gFg = fullQuad(shaderMat(GROUND_FS, gFgU, { depthTest: false, depthWrite: false, transparent: true }));
gBg.renderOrder = 0; gFg.renderOrder = 2;
ground.add(gBg, gFg, new THREE.AmbientLight(0xffffff, .15));
const gSun = new THREE.DirectionalLight(0xffe2c8, 2.6);
gSun.position.set(4, -2, 6);
ground.add(gSun);

// ---------------------------------------------------------------- estado
const state = { p: 0, m: 0 };
let fx2 = null;   // efeitos da etapa 2 (só com ?etapa2=1)
const RITMO = { 0: 0, 1: .6, 2: .3, 3: .45, 4: .8, 5: 1 };   // relâmpagos por cenário: o lago fica calmo
let earthA, earthB, earthSky, chao3d, mont, tImp = null, ready = false, axis = new THREE.Vector3(1, 0, 0), baseZ = 8.5, lastBeat = -1;
const caps = [...document.querySelectorAll('#incCaps li')];
let monCaps = [], lastStep = -1, mapa = null;
const hud = $('incHud'), km = $('incKm'), bar = $('incBar'), count = $('incCount'), intro = $('incIntro');
const fmt = new Intl.NumberFormat('pt-BR');

// pós-processamento de cinema (níveis 1 e 2): brilho só no que é quente (> 1) + acabamento num passe só
// (aberração nas bordas, granulação, vinheta, sombras frias e luzes quentes). Nível 0 desenha direto.
let composer = null, finish = null, bloom = null;
// etapa 15, cor de filme: sombra azul-petróleo, luz âmbar, curva em S suave, preto de película e brilho que não estoura.
// Recebe a cor já em tela (alvo sRGB, sem o ACES) e é a mesma conta no passe de acabamento e no atalho abaixo.
const COR_FILME = `vec3 corFilme(vec3 c, float comp) {
  c = clamp(mix(c, c * 1.12 + .012, comp), 0., 4.);   // comp 1: a mesma compensação de exposição do acabamento
  vec3 e = max(c - .8, 0.), x = min(c, .8) + .2 * (1. - exp(-e / .2));   // ombro: acima de .8 entra devagar e o branco ainda chega perto de 1
  float L = dot(x, vec3(.2126, .7152, .0722));
  x *= mix(vec3(.9, 1.01, 1.09), vec3(1.07, 1., .88), smoothstep(.08, .7, L));
  x = clamp(x, 0., 1.); x = mix(x, x * x * (3. - 2. * x), .28 * smoothstep(.2, .5, x));   // S só dos meios para cima: o escuro do mapa não afunda
  float L2 = dot(x, vec3(.2126, .7152, .0722));
  x = mix(vec3(L2), x, 1.08 - .2 * smoothstep(.7, 1., L2));   // um pouco mais de cor nos meios, menos nas luzes
  return x * .965 + vec3(.016, .018, .024);   // preto de película, levemente frio
}`;
// quadros que não passam pelo acabamento (nível 0 e cenas no chão): desenham na tela como antes; depois o quadro
// pronto é copiado e volta pela cor de filme. Assim o ACES e os shaders do site ficam exatamente como eram.
const camCor = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); camCor.position.z = .5;
let texCor = null, quadCor = null;
function corFim() {
  if (!E15) return;
  const v = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (!texCor || texCor.image.width !== v.x || texCor.image.height !== v.y) {
    texCor?.dispose(); texCor = new THREE.FramebufferTexture(v.x, v.y);
    if (!quadCor) { quadCor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: PLANE_VS,
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; ${COR_FILME}
      void main(){ gl_FragColor = vec4(corFilme(texture2D(tDiffuse, vUv).rgb, 0.), 1.); }`, toneMapped: false, depthTest: false, depthWrite: false }));
      quadCor.frustumCulled = false; }
    quadCor.material.uniforms.tDiffuse.value = texCor;
  }
  renderer.copyFramebufferToTexture(texCor);
  renderer.render(quadCor, camCor);
}
function montarPos() {
  // alvo já em sRGB: os materiais padrão saem como na tela e os shaders do site (que já escrevem cor de tela) não são convertidos de novo
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, colorSpace: THREE.SRGBColorSpace }));
  composer.addPass(new RenderPass(bgScene, cam));
  const sp = new RenderPass(space, cam); sp.clear = false; composer.addPass(sp);
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), nivel === 2 ? .45 : .35, .5, .9);
  composer.addPass(bloom);
  finish = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uCA: { value: .0015 }, uGrain: { value: .035 }, uFilme: { value: E15 ? 1 : 0 } }, vertexShader: PLANE_VS,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, uCA, uGrain, uFilme; varying vec2 vUv; ${COR_FILME}
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec2 d = vUv - .5; float r = dot(d, d);
      vec3 c = vec3(texture2D(tDiffuse, vUv - d * uCA * r * 8.).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + d * uCA * r * 8.).b);
      float l = dot(c, vec3(.299, .587, .114));
      if (uFilme < .5) {
        c = mix(c * vec3(.93, 1., 1.06), c * vec3(1.05, 1., .94), smoothstep(.15, .75, l));
        c = c * 1.12 + .012;   // compensa a exposição (sem o ACES da tela)
      } else c = corFilme(c, 1.);
      c *= mix(.72, 1., smoothstep(.62, .12, r * 2.));
      c += (h(vUv * 1000. + fract(uT)) - .5) * uGrain;
      gl_FragColor = vec4(c, 1.); }` });
  composer.addPass(finish);
}
const usaPos = nivel > 0 && new URLSearchParams(location.search).get('pos') !== '0';
if (usaPos) montarPos();
function desenhar(t, abalo = 0) {
  if (!composer) { renderer.render(bgScene, cam); renderer.render(space, cam); corFim(); return; }
  finish.uniforms.uT.value = reduce ? 0 : t;
  finish.uniforms.uCA.value = .0015 + abalo * .006;
  composer.render();
}

function resize() {
  const w = innerWidth, h = innerHeight, a = w / h;
  renderer.setSize(w, h, false);
  if (composer) { composer.setPixelRatio(Math.min(devicePixelRatio, razao)); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); }
  cam.aspect = gCam.aspect = a; cam.updateProjectionMatrix(); gCam.updateProjectionMatrix();
  bgU.uAspect.value = gU.uAspect.value = a;
  // em pé (celular), as Terras ficam uma em cima da outra
  axis.set(a < 1 ? 0 : 1, a < 1 ? -1 : 0, 0);
  baseZ = a < 1 ? 12 : Math.max(8.5, 12 - a * 2.2);
  chao3d?.resize(a);
}
addEventListener('resize', resize);
resize();

function buildTrails(posA, posB) {
  trails.forEach((m, i) => {
    const s = m.userData.seed, perp = new THREE.Vector3(-axis.y, axis.x, 0);
    const from = posA.clone().addScaledVector(axis, .95).addScaledVector(perp, (s - .5) * 1.2);
    const to = posB.clone().addScaledVector(axis, -.98).addScaledVector(perp, (Math.random() - .5) * 1.1);
    const mid = from.clone().lerp(to, .5).addScaledVector(perp, (s - .5) * 3).add(new THREE.Vector3(0, 0, 1.2));
    m.geometry.dispose();
    m.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, mid, to), 48, .008 + s * .006, 5);
    m.userData.to = to;
  });
}
let trailsFor = '';

// ---------------------------------------------------------------- quadro a quadro
// medidor de quadros (?fps=1) e queda automática de resolução se o aparelho não aguentar
const medidor = new URLSearchParams(location.search).get('fps') === '1' ? Object.assign(document.body.appendChild(document.createElement('output')), { className: 'bw-fps' }) : null;
let qN = 0, qT = performance.now(), lentas = 0, ultimoN = 0, tiAntes = 0;
function medir(agora) {
  qN++;
  if (agora - qT < 1000) return;
  const fps = qN * 1000 / (agora - qT); qN = 0; qT = agora;
  if (medidor) medidor.textContent = `${fps.toFixed(0)} qps · nível ${nivel} · resolução ${razao}`;
  lentas = document.visibilityState === 'visible' && fps < 28 ? lentas + 1 : 0;
  if (lentas >= 3 && razao > 1) { razao = Math.max(1, +(razao - .25).toFixed(2)); renderer.setPixelRatio(Math.min(devicePixelRatio, razao)); resize(); lentas = 0; }
}
const somBtn = $('somBtn');
somBtn?.addEventListener('click', () => { const on = som.alternar(); somBtn.setAttribute('aria-pressed', String(on)); somBtn.textContent = on ? 'Som: ligado' : 'Som: desligado'; });

// relâmpagos do céu no chão (etapa 2); com "reduzidos", mais raros e fracos
function ceuDe(t, gType) {
  if (reduce) return { v: 0, lado: 0 };
  const c = fx2.tempestade.passo(t, RITMO[gType] * (calmo.on ? .4 : 1));
  if (E6 && c.novo) som.tocar('trovao', { forca: Math.min(1, c.novo), perto: c.perto, calmo: calmo.on });
  if (calmo.on) c.v = Math.min(c.v, .35);
  return c;
}
// etapa 5: com as fichas cobrindo a tela, nenhuma seção 3D aparece; o laço para e volta quando uma delas entra na tela
let vis3d = true, parado = false;
if (E5) {
  const vistos = {};
  const io = new IntersectionObserver((es) => {
    for (const e of es) vistos[e.target.id] = e.isIntersecting;
    vis3d = Object.values(vistos).some(Boolean);
    if (vis3d && parado) { parado = false; qT = performance.now(); qN = 0; requestAnimationFrame(frame); }
  });
  for (const id of ['incursao', 'montagem', 'mapa']) io.observe($(id));
}
function frame() {
  if (E5 && !vis3d) { parado = true; return; }
  const t = (performance.now() - t0) / 1000;
  medir(performance.now());
  const p = state.p;
  const { i, k } = beatAt(p);
  const [, kind, gType] = BEATS[i];
  bar.style.width = (p * 100).toFixed(2) + '%';
  intro.classList.toggle('is-off', p > .015);

  if (i !== lastBeat) {
    caps.forEach((li) => li.classList.toggle('is-on', +li.dataset.b === i));
    if (fx2 && lastBeat >= 0) fx2.corte = t;
    if (E6 && lastBeat >= 0) som.tocar('corte');   // corte: separação de cor pela velocidade, some sozinha
    lastBeat = i;
  }

  if (!ready) { requestAnimationFrame(frame); return; }
  renderer.clear();

  // ----- mapa: o planeta pronto, girado pela pessoa
  if (mapa?.ativo()) {
    for (const o of [earthA, earthB, portal, contactGlow, ...trails, ...arcs, ...flashes]) o.visible = false;
    fx2?.esconder();
    frags.visible = false; hud.classList.remove('is-on'); count.classList.remove('is-on');
    mapa.frame(t); if (E6) som.estado('mapa'); som.atualizar(.12);
    bgU.uTime.value = t; bgU.uDark.value = 0;
    desenhar(t);
    requestAnimationFrame(frame); return;
  }

  // ----- montagem: continua do último quadro da incursão (núcleo de magma), no mesmo canvas
  section.classList.toggle('is-done', state.m > 0);
  if (state.m > 0 && mont) {
    for (const o of [earthA, earthB, portal, contactGlow, ...trails, ...arcs, ...flashes]) o.visible = false;
    fx2?.esconder();
    frags.visible = state.m < .06; frags.scale.setScalar(Math.max(.001, 1 - state.m / .06));   // destroços caem no núcleo
    hud.classList.remove('is-on'); count.classList.remove('is-on');
    const s = mont.render(state.m, t, baseZ);
    if (E6) som.estado('montagem'); som.atualizar(.3); if (mont.novos()) som.baque();
    if (E12) { const l = mont.legenda(state.m); monCaps.forEach((li) => { const on = +li.dataset.s === l.s; li.classList.toggle('is-on', on); li.style.transition = 'none'; li.style.opacity = on ? l.a : 0; li.style.transform = on && !reduce ? `translateY(${(1 - l.a) * 12}px)` : ''; }); }
    else if (s !== lastStep) { monCaps.forEach((li) => li.classList.toggle('is-on', +li.dataset.s === s)); lastStep = s; }
    bgU.uTime.value = t; bgU.uDark.value = 0;
    desenhar(t);
    requestAnimationFrame(frame); return;
  }
  mont?.esconder(); frags.scale.setScalar(1); lastStep = -1;
  if (E6) som.estado(kind === 'ground' ? CHAO_3D[gType] : 'espaco');

  if (kind === 'ground' && CHAO_3D[gType] && chao3d.render(CHAO_3D[gType], t, k, reduce, fx2 && ceuDe(t, gType))) {
    corFim();
    fx2?.esconder();
    hud.classList.remove('is-on');
    requestAnimationFrame(frame); return;
  }
  if (kind === 'ground') {
    gU.uTime.value = t; gU.uType.value = gType; gU.uK.value = k;
    // a outra Terra cresce no céu a cada cena no chão
    const grow = 7 + gType * .9 + k * .6;
    earthSky.scale.setScalar(grow);
    earthSky.position.set(gType % 2 ? -3 : 3, 3 + grow, -26);
    earthSky.userData.model.rotation.y = t * .01 + 2;
    earthSky.userData.atmoU.uI.value = gType >= 4 ? .4 : 1;
    renderer.render(ground, gCam); corFim();
    hud.classList.remove('is-on');
    requestAnimationFrame(frame); return;
  }

  // ----- espaço
  bgU.uTime.value = t;
  // contato (cenas 13 e 14) corre no relógio, não na rolagem: 3 s de contagem, 1 s parado, impacto com tremor curto.
  // Rolar para trás antes do contato zera; depois do impacto, a cena 15 volta a seguir a rolagem.
  if (i < 12) tImp = null; else if (tImp === null) tImp = i >= 14 ? t - 99 : t;
  const tiReal = tImp === null ? 0 : t - tImp;
  // pausa no contato (game-feel, impacto grande: 0,12 s): tudo para junto, depois segue
  const ti = fx2 && !reduce && tiReal > 4 ? Math.max(4, tiReal - .12) : tiReal, imp = THREE.MathUtils.clamp((ti - 4) / 1.4, 0, 1);
  const n = (i === 12 || i === 13) && ti < 3 ? 3 - Math.floor(ti) : 0;
  count.textContent = n || ''; count.classList.toggle('is-on', n > 0);
  if (n && n !== ultimoN) { som.tique(); fx2?.sentir.bater(.15); }
  if (tiAntes < 4 && ti >= 4 && i < 14) { som.impacto(E6 ? { calmo: calmo.on } : undefined); fx2?.sentir.bater(1); fx2?.sentir.clarear(1); }
  ultimoN = n; tiAntes = ti;
  som.atualizar(Math.min(1, p / .7), ti >= 3 && ti < 4 && i < 14 ? 1 : 0);
  const sep = sepAt(p);
  const half = sep / 2;
  const posA = axis.clone().multiplyScalar(-Math.max(half, .0001));
  const posB = axis.clone().multiplyScalar(Math.max(half, .0001));
  earthA.position.copy(posA); earthB.position.copy(posB);
  const spin = reduce ? 0 : t * .03;
  earthA.userData.model.rotation.y = spin + 4.2;
  earthB.userData.model.rotation.y = -spin + 1;

  // Terra B: só aparece a partir do portal
  earthB.visible = i >= 1;
  let bScale = 1;
  if (i === 1) {
    const e = ease(THREE.MathUtils.clamp((k - .25) / .6, 0, 1));
    bScale = .2 + .8 * e;
    earthB.position.z = -5 * (1 - e);
  }
  portal.visible = i === 1;
  if (i === 1) {
    portalU.uOpen.value = ease(Math.min(1, k / .3)) * (1 - .25 * ease(Math.max(0, (k - .8) / .2)));
    portalU.uTime.value = t;
    portal.position.copy(posB).setZ(-.6);
    portal.quaternion.copy(cam.quaternion);
  }

  // calor (rachaduras): começa quando quase encostam
  const heat = i < 9 ? 0 : i === 9 ? .12 * k : i === 11 ? .12 + .88 * k : 1;
  for (const [E, other] of [[earthA, earthB], [earthB, earthA]]) {
    const d = other.position.clone().sub(E.position).normalize();
    E.userData.heatU.uDir.value.copy(d);
    E.userData.heatU.uHeat.value = heat;
    E.userData.heatU.uTime.value = t;
    E.userData.surfU.uImp.value.copy(d); E.userData.cloudU.uT.value = t;
    E.userData.surfU.uMelt.value = i < 12 ? 0 : i < 14 ? ease(imp) * .4 : .4 + .6 * ease(k);   // a lava avança do contato até cobrir a Terra
  }

  // fusão final
  const merge = i === 14 ? ease(k) : 0;
  // etapa 2: em vez de encolher, as Terras se desfazem em grãos que caem no núcleo, pelo tempo da cena
  const dis = fx2 && !reduce ? THREE.MathUtils.clamp(merge * 1.7, 0, 1) : 0;
  const encolhe = dis ? .25 : .9;
  earthA.scale.setScalar(1 - merge * encolhe);
  earthB.scale.setScalar(bScale * (1 - merge * encolhe));
  if (fx2) [earthA, earthB].forEach((E, j) => {
    E.userData.surfU.uDis.value = dis; E.userData.atmoU.uI.value = 1.35 * (1 - dis);
    const g = fx2.graos[j].u; g.uDis.value = dis; g.uImp.value.copy(E.userData.surfU.uImp.value); g.uCentro.value.copy(E.position); g.uRaio.value = E.scale.x;
    fx2.graos[j].pts.visible = dis > 0;
  });
  // a Terra que chega se estica na direção do choque nos últimos instantes (maré)
  const est = reduce ? 0 : i === 11 ? .16 * ease(k) : i === 12 || i === 13 ? .16 * (1 - ease(imp)) : 0;
  if (est) earthB.scale.multiply(estica.set(1, 1, 1).addScaledVector(eixoAbs.set(Math.abs(axis.x), Math.abs(axis.y), 0), est).addScaledVector(eixoAbs.set(1 - Math.abs(axis.x), 1 - Math.abs(axis.y), 1), -est * .45));
  earthA.visible = merge < .97 && dis < .99;
  earthB.visible = earthB.visible && merge < .97 && dis < .99;
  const mScale = i < 12 ? 0 : i < 14 ? ease(imp) * .9 : (k < .7 ? .9 + merge * (dis ? .45 : .9) : (dis ? 1.215 : 1.7) - (k - .7) / .3 * (dis ? .615 : 1.1));   // etapa 2: o núcleo cresce devagar para os grãos aparecerem
  magma.visible = fireRing.visible = mScale > .01;
  magma.scale.setScalar(Math.max(mScale, .001));
  // o corpo fundido balança (achatado ↔ esticado) e acalma em ~5 s
  const wob = reduce || i < 12 ? 0 : .09 * Math.sin(ti * 4.2) * Math.exp(-Math.max(0, ti - 4) * .5);
  if (wob && mScale > .01) magma.scale.multiply(estica.set(1, 1, 1).addScaledVector(eixoAbs.set(Math.abs(axis.x), Math.abs(axis.y), 0), wob).addScaledVector(eixoAbs.set(1 - Math.abs(axis.x), 1 - Math.abs(axis.y), 1), -wob * .5));
  fireRing.scale.setScalar(mScale * 1.6);
  magmaU.uTime.value = t;
  magmaU.uGlow.value = 1 + (i === 14 ? Math.max(0, (k - .7) / .3) * 1.5 : 0);

  // mísseis (cena 6)
  const showTrails = i === 5;
  const key = axis.x + ':' + sep.toFixed(1);
  if (showTrails && trailsFor !== key) { buildTrails(posA, posB); trailsFor = key; }
  trails.forEach((m, j) => {
    m.visible = showTrails;
    if (!showTrails) return;
    const prog = THREE.MathUtils.clamp(k * 1.5 - j * .05, 0, 1);
    m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * prog));
    const f = flashes[j], hit = THREE.MathUtils.clamp((k * 1.5 - j * .05 - 1) / .3, 0, 1);
    f.visible = hit > 0 && hit < 1;
    f.position.copy(m.userData.to); f.scale.setScalar(.5 * Math.sin(hit * Math.PI));
  });
  if (!showTrails) flashes.forEach((f) => (f.visible = false));

  // arcos (cenas 8, 10, 12)
  const arcI = i === 7 ? .5 * k : i === 9 ? .5 + .5 * k : i === 11 ? 1 - k * .5 : 0;
  let liga = 0;
  if (fx2) {   // raios em árvore: 1 a 3 canais entre as superfícies, forma presa por alguns ticks
    const pares = [];
    for (let q = 0; q < 1 + Math.round(arcI * 2); q++) {
      const off = new THREE.Vector3().randomDirection().multiplyScalar(.35);
      pares.push([posA.clone().addScaledVector(axis, .97).add(off), posB.clone().addScaledVector(axis, -.97).add(off.clone().multiplyScalar(.8))]);
    }
    liga = fx2.raios.passo(t, pares, arcI * (calmo.on ? .6 : 1)) || 0;
    if (liga && arcI > .3) fx2.sentir.bater(.12);
    if (E6 && liga) som.tocar('estalo', { forca: .4 + arcI * .6, calmo: calmo.on });
  }
  arcs.forEach((l) => {
    l.material.opacity = arcI * (.4 + Math.random() * .6);
    l.visible = arcI > 0 && !fx2;
    if (!l.visible) return;
    const a = posA.clone().addScaledVector(axis, .98), b = posB.clone().addScaledVector(axis, -.98);
    const off = new THREE.Vector3().randomDirection().multiplyScalar(.5);
    a.add(off.clone().multiplyScalar(.6)); b.add(off.multiplyScalar(.6));
    const arr = l.geometry.attributes.position.array;
    for (let q = 0; q < ARC_P; q++) {
      const u = q / (ARC_P - 1), j = Math.sin(u * Math.PI) * .12;
      arr[q * 3] = a.x + (b.x - a.x) * u + (Math.random() - .5) * j;
      arr[q * 3 + 1] = a.y + (b.y - a.y) * u + (Math.random() - .5) * j;
      arr[q * 3 + 2] = a.z + (b.z - a.z) * u + (Math.random() - .5) * j;
    }
    l.geometry.attributes.position.needsUpdate = true;
  });

  // brilho no ponto de contato
  const cg = Math.max(heat * 1.6, arcI * (.5 + liga * .6)) * (i >= 14 ? 1 - merge : 1);
  contactGlow.visible = cg > .01;
  contactGlow.position.set(0, 0, .3);
  contactGlow.scale.setScalar(cg * 2.2 * (.9 + .1 * Math.sin(t * 20)));

  // explosão (cena 14) e destroços
  const fragT = i < 12 ? 0 : i < 14 ? imp : 1 + k;
  frags.visible = fragT > 0;
  if (frags.visible) {
    fragData.forEach((d, j) => {
      const tt = Math.max(0, fragT - d.delay);
      // arrasto (sobe rápido e freia) + gravidade puxando de volta ao centro: arco em vez de linha reta
      const dist = d.speed * 1.6 * (1 - Math.exp(-2.2 * tt)) / 1.4 - .18 * tt * tt;
      dummy.position.copy(d.dir).multiplyScalar(Math.max(0, dist));
      dummy.rotation.set(d.spin.x * tt, d.spin.y * tt, d.spin.z * tt);
      dummy.scale.setScalar(tt > 0 ? d.size * Math.max(0, 1 - Math.max(0, fragT - 1.2)) : 0);
      if (d.dims) dummy.scale.multiply(d.dims);
      dummy.updateMatrix(); frags.setMatrixAt(j, dummy.matrix); frags.setColorAt(j, esfria(tt * 2.2 - fragData[j].delay));
    });
    frags.instanceMatrix.needsUpdate = true; frags.instanceColor.needsUpdate = true;
  }

  const sh = (i === 12 || i === 13) && ti > 4 ? (ti - 4) / 1.6 : 0;   // em segundos, não preso ao scroll: o anel sempre some
  shocks.forEach((m, j) => {
    const tt = Math.max(0, sh - j * .25) * (j ? .7 : 1);
    m.visible = !reduce && tt > 0 && tt < 1.4;
    if (!m.visible) return;
    m.position.set(0, 0, 0); m.lookAt(shockN.copy(axis).multiplyScalar(.55).add(SHOCK_TILT)); m.scale.setScalar(4.5);   // inclinado para não ficar de perfil (uma linha) para a câmera
    m.material.uniforms.uR.value = 1 - Math.exp(-2.6 * tt);
    m.material.uniforms.uA.value = (1 - tt / 1.4) ** 2 * (j ? .45 : .9);
  });

  // câmera: chega perto da faixa de magma no silêncio (cena 13), treme no contato
  let z = baseZ, dark = 0;
  if (i === 12 || i === 13) {
    const perto = ease(Math.min(1, ti / 3));
    z = imp > 0 ? THREE.MathUtils.lerp(3.6, baseZ + 1.5, ease(imp)) : THREE.MathUtils.lerp(baseZ, 3.6, perto);
    dark = .6 * perto * (1 - imp);
  }
  if (i === 14) z = baseZ + 1.5;
  bgU.uDark.value = dark;
  cam.position.set(0, (i === 12 || i === 13) && imp === 0 ? .4 * ease(Math.min(1, ti / 3)) : 0, z);
  // tremor: chega 0,2 s depois do clarão (como o som) e morre aos poucos, em vez de sacudida aleatória
  const ts = ti - 4.2, shake = reduce ? 0 : i === 11 ? .04 * k : ts > 0 && ts < 1.6 && i < 14 ? .16 * Math.exp(-ts * 2.6) : 0;
  let abalo = shake * 5;
  if (fx2) {   // tremor por trauma (game-feel) no lugar do tremor fixo; o corte soma uma separação de cor que some em ~0,3 s
    const o = fx2.sentir.passo(t), corte = reduce ? 0 : Math.exp(-(t - fx2.corte) * 9) * (calmo.on ? .4 : 1);
    cam.position.x += o.x + (i === 11 ? Math.sin(t * 41) * shake : 0); cam.position.y += o.y;
    cam.fov = 35 * (1 - (calmo.on ? 0 : .05) * corte); cam.updateProjectionMatrix();   // pequeno empurrão no corte
    abalo = o.forca * 3 + corte * 2.5;
  } else { cam.position.x += Math.sin(t * 41) * shake; cam.position.y += Math.cos(t * 33) * shake * .8; }
  cam.lookAt(0, 0, 0);

  // HUD da distância
  const showHud = i >= 5 && i <= 11;
  hud.classList.toggle('is-on', showHud);
  if (showHud) km.textContent = fmt.format(Math.round(Math.max(0, (sep - 2) / 2.4) * 384400)) + ' km';

  desenhar(t, abalo);   // a aberração cresce com o tremor
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------------------------------------------------------------- rolagem
gsap.registerPlugin(ScrollTrigger);
gsap.to(state, {
  p: 1, ease: 'none',
  scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: reduce ? true : .8 },
});

const monSec = $('montagem');
gsap.to(state, {
  m: 1, ease: 'none',
  // começa quando a incursão termina (fim dela = topo da montagem na base da tela)
  scrollTrigger: { trigger: monSec, start: 'top bottom', end: 'bottom bottom', scrub: reduce ? true : .6,
    onUpdate: (st) => { tempo.value = Math.round(st.progress * 1000); } },
});

// linha do tempo: os botões movem a rolagem (a rolagem continua sendo a única fonte do tempo)
const tempo = $('monTempo'), tocar = $('monTocar');
const faixa = () => { const top = monSec.offsetTop - innerHeight; return [top, top + monSec.offsetHeight]; };
let tocando = 0;
const parar = () => { cancelAnimationFrame(tocando); tocando = 0; tocar.setAttribute('aria-pressed', 'false'); tocar.textContent = 'Tocar'; };
tocar.addEventListener('click', () => {
  if (tocando) return parar();
  const [a, b] = faixa();
  if (scrollY >= b - 2 || scrollY < a) scrollTo(0, a);
  tocar.setAttribute('aria-pressed', 'true'); tocar.textContent = 'Pausar';
  const t0 = performance.now(), y0 = scrollY;
  const passo = (agora) => {
    const [ini, fim] = faixa(), y = Math.min(fim, y0 + (fim - ini) * (agora - t0) / 40000);   // a montagem inteira em 40 s
    scrollTo(0, y);
    if (y >= fim) return parar();
    tocando = requestAnimationFrame(passo);
  };
  tocando = requestAnimationFrame(passo);
});
$('monVoltar').addEventListener('click', () => { parar(); scrollTo(0, faixa()[0] + 1); });
$('monPular').addEventListener('click', () => { parar(); scrollTo(0, faixa()[1]); });
tempo.addEventListener('input', () => { parar(); const [a, b] = faixa(); scrollTo(0, a + (b - a) * tempo.value / 1000); });
addEventListener('wheel', () => tocando && parar(), { passive: true });
addEventListener('touchstart', () => tocando && parar(), { passive: true });

// legendas da montagem: nome, governante, origem e confiança vêm do arquivo de dados (nada inventado aqui)
if (E3) renderer.localClippingEnabled = true;   // castelo: obra cortada pelo plano que sobe
criarMontagem({ space, cam, magma, fireRing, magmaU, low, nivel, reduce, e3: E3, e4: E4, e5: E5, e11: E11, e12: E12, e14: E14, terra: DIA }).then((m) => {
  if (E3) window.bwMont = m;   // só no teste: a conferência de 100% é chamada pelo script de prova
  const ol = $('monCaps');
  for (const { s: n, html } of m.legendas) { const li = document.createElement('li'); li.dataset.s = n; li.innerHTML = html; ol.append(li); }
  monCaps = [...ol.children];
  mont = m;
  mapa = iniciarMapa({ mont: m, cam, reduce, e4: E4, e6: E6, e13: E13 });
  const ir = $('mapaIr');
  [...m.pecas].sort((a, b) => a.dado.numero_no_mapa - b.dado.numero_no_mapa).forEach((p) => ir.add(new Option(`${p.dado.numero_no_mapa}. ${p.dado.nome_pt}`, p.id)));
  ir.addEventListener('change', () => ir.value && mapa.voar(ir.value));
}).catch((e) => console.error('montagem', e));

// ---------------------------------------------------------------- Terra da NASA
function iniciarTerra(src) {
  // normaliza para raio 1, centrado
  const box = new THREE.Box3().setFromObject(src), c = box.getCenter(new THREE.Vector3());
  const r = box.getSize(new THREE.Vector3()).length() / (2 * Math.sqrt(3));
  src.position.sub(c); src.scale.setScalar(1 / r);
  const wrap = () => { const w = new THREE.Group(); w.add(src.clone()); return w; };
  src.traverse((o) => { if (o.isMesh) { o.material.roughness = .85; o.material.metalness = 0; } });
  earthA = makeEarth(wrap(), 0x5aa8ff);
  earthB = makeEarth(wrap(), 0x8fa8ff, true);
  // a outra Terra: continentes espelhados (escala -1 no modelo, a luz continua certa) e um tom mais quente/seco
  earthB.userData.model.children[0].scale.x *= -1;
  earthSky = makeEarth(wrap(), 0x9cc8ff);
  earthSky.renderOrder = 1;
  space.add(earthA, earthB);
  ground.add(earthSky);
  if (E2) {
    const N = reduce ? 0 : low ? 6000 : 16000;
    fx2 = { sentir: criarSentir($('incCanvas')), raios: criarRaios(space), tempestade: criarTempestade(), corte: -9,
      graos: [criarGraos(N), criarGraos(N)], esconder() { this.raios.linhas.visible = false; this.graos.forEach((g) => (g.pts.visible = false)); } };
    fx2.graos.forEach((g) => { g.u.uPx.value = low ? 3 : 2.2; space.add(g.pts); });
    botaoCalmo(somBtn);
  }
  chao3d = criarChao(renderer, makeEarth(wrap(), 0xff7a5a), low);
  chao3d.resize(innerWidth / innerHeight);
  ready = true;
  document.body.classList.add('is-ready');
}
const semTerra = () => {
  section.classList.add('inc--static');
  $('incLoad').textContent = 'Não foi possível carregar a Terra 3D.';
};
if (E7) {   // esfera com dia, relevo, noite e brilho do mar no mesmo formato
  const g = new THREE.Group(), seg = low ? 96 : 160;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg / 2), new THREE.MeshStandardMaterial({ map: DIA, normalMap: texNASA(`assets/img/battleworld/terra-relevo-${TAM7}.webp`) })));
  new THREE.ImageLoader().load(`assets/img/battleworld/terra-dia-${TAM7}.webp`, () => iniciarTerra(g), undefined, semTerra);   // mesma URL do mapa: só espera o dia chegar (cache)
} else new GLTFLoader().load(`assets/models/terra-${low ? 1024 : 2048}.glb`, (gltf) => iniciarTerra(gltf.scene), undefined, semTerra);
