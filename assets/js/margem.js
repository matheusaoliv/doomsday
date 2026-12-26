// Margem do lago (skill texture-3d-game-landscapes): a cor do chão vem da altura sobre a água e da inclinação.
// Lama molhada rente à água → cascalho → grama; rocha onde é íngreme. Bordas quebradas por ruído fixo no mundo,
// grão fino que some quando fica menor que um pixel. Mantém a cor por vértice do modelo como base (luz e paleta do site).
export function margem(root, agua) {
  root.traverse((o) => {
    if (!o.isMesh || o.material.name !== 'Terreno' || o.material.userData.margem) return;
    const m = o.material; m.userData.margem = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uAgua = { value: agua };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMW; varying vec3 vMN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMW = (modelMatrix * vec4(transformed, 1.)).xyz; vMN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vMW; varying vec3 vMN; uniform float uAgua; float mWet;
        float mh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float mn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(mh(i), mh(i+vec2(1,0)), f.x), mix(mh(i+vec2(0,1)), mh(i+1.), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 p = vMW.xz;
          float big = mn(p * .02) * .6 + mn(p * .09) * .4;                     // manchas grandes, fixas no mundo
          float h = vMW.y - uAgua + (big - .5) * 1.6;                          // altura sobre a água, com a borda quebrada
          float slope = 1. - clamp(vMN.y, 0., 1.);
          float fp = length(fwidth(p));
          float far = smoothstep(.15, .8, fp);
          float grain = mix(mn(p * 3.1) - .5, 0., far);   // grão some de longe
          float pedra = mix(smoothstep(.62, .7, mn(p * 7.3)) - smoothstep(.62, .7, mn(p * 7.3 + 19.)) * .6, 0., far);   // pedrinhas claras e escuras
          float tufo = mix(mn(p * vec2(9., 2.2)) - .5, 0., far);   // grama em tufos alongados
          vec3 base = diffuseColor.rgb;
          vec3 lama = base * vec3(.22, .2, .19);
          vec3 cascalho = mix(base, vec3(.2, .17, .15), .6) * (1. + grain * .6 + pedra * .9);
          vec3 grama = base * vec3(.7, .95, .6) * (.85 + big * .3 + tufo * .5);
          vec3 rocha = mix(base, vec3(.2, .18, .17), .5) * (1. + grain * .3);
          float wet = 1. - smoothstep(-.1, .7, h);
          vec3 c = mix(lama, cascalho, smoothstep(.1, .9, h));
          c = mix(c, grama, smoothstep(1.6, 3.6, h));
          c = mix(c, rocha, smoothstep(.35, .6, slope + grain * .1));
          diffuseColor.rgb = c; mWet = wet * (1. - smoothstep(.35, .6, slope));
        }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .32, mWet);   // lama molhada brilha um pouco');
    };
    m.needsUpdate = true;
  });
}
