// Castelo de Doomstadt feito por código (skill threejs-towers): um vocabulário pequeno (prisma de n lados, caixa, cone)
// monta torre, torreões, ameias e telhados pontudos. A construção é um plano que sobe: abaixo dele é obra pronta,
// acima ficam só os andaimes. Arte própria; cores do site (pedra escura, telhado verde, janelas quentes).
import * as THREE from 'three';

const PEDRA = new THREE.MeshStandardMaterial({ color: 0x4a4f4a, roughness: .9, flatShading: true });
const TELHA = new THREE.MeshStandardMaterial({ color: 0x1f4a32, roughness: .7, metalness: .2, flatShading: true });
const JANELA = new THREE.MeshStandardMaterial({ color: 0x110a06, emissive: 0xffa24a, emissiveIntensity: 1.6 });
const ANDAIME = new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 1 });
const TAMPA = new THREE.MeshBasicMaterial({ color: 0x1c1d1b, side: THREE.DoubleSide });

// prisma de n lados de y0 a y1 (raio r0 embaixo, r1 em cima); n = 4 é um bloco quadrado
const prisma = (n, y0, y1, r0, r1, mat) => {
  const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, false, Math.PI / n);
  g.translate(0, (y0 + y1) / 2, 0); return new THREE.Mesh(g, mat);
};
const caixa = (x, y, z, sx, sy, sz, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y + sy / 2, z); return m; };

// medidas em "unidades do castelo": a torre central tem 1 de largura. Escala aplicada por quem chama.
export function criarCastelo() {
  const g = new THREE.Group(), obra = [];
  const add = (m) => { obra.push(m); g.add(m); return m; };
  // muralha octogonal com ameias
  add(prisma(8, 0, .55, 1.9, 1.9, PEDRA));
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(caixa(Math.cos(a) * 1.82, .55, Math.sin(a) * 1.82, .22, .14, .22, PEDRA)); }
  // quatro torreões nos cantos, com telhado cônico
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a) * 1.75, z = Math.sin(a) * 1.75;
    const t = add(prisma(12, 0, 1.15, .36, .32, PEDRA)); t.position.set(x, 0, z);
    const r = add(prisma(12, 1.15, 1.75, .42, 0, TELHA)); r.position.set(x, 0, z);
  }
  // torre central em degraus (cada andar recua), com deck nos ressaltos para não ficar com fresta
  const andares = [[0, 1.5, .62], [1.5, 2.5, .5], [2.5, 3.2, .4]];
  andares.forEach(([y0, y1, r], j) => {
    add(prisma(4, y0, y1, r, r * .96, PEDRA));
    add(prisma(4, y1, y1 + .05, r * 1.08, r * 1.08, PEDRA));                   // deck/cornija
    for (let s = 0; s < 4; s++) {                                               // janelas na medida da face
      const a = s * Math.PI / 2, w = r * .35;
      const jn = add(caixa(Math.sin(a) * r * .97, y0 + (y1 - y0) * .45, Math.cos(a) * r * .97, w, (y1 - y0) * .25, w, JANELA));
      jn.rotation.y = a;
    }
    if (j === andares.length - 1) add(prisma(4, y1 + .05, y1 + 1.2, r * 1.05, 0, TELHA));   // flecha
  });

  // andaimes: ignoram o plano e ficam um passo à frente da obra
  const andaimes = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, m = new THREE.Mesh(new THREE.BoxGeometry(.04, 1, .04).translate(0, .5, 0), ANDAIME);   // base no chão: cresce para cima
    m.position.set(Math.cos(a) * .82, 0, Math.sin(a) * .82); andaimes.push(m); g.add(m);
  }
  const tampa = new THREE.Mesh(new THREE.CircleGeometry(.62, 4, Math.PI / 4), TAMPA);   // tampa do corte na torre central
  tampa.rotation.x = -Math.PI / 2; g.add(tampa);

  const ALTURA = 4.5, plano = new THREE.Plane(new THREE.Vector3(0, -1, 0), ALTURA), local = new THREE.Plane();
  for (const mt of [PEDRA, TELHA, JANELA]) { mt.clippingPlanes = [plano]; mt.clipShadows = true; }
  return {
    grupo: g,
    // b: 0 nada construído, 1 pronto (no 1, nenhum corte, andaime e tampa somem)
    construir(b) {
      const h = b * ALTURA;
      g.updateMatrixWorld(true);
      local.set(new THREE.Vector3(0, -1, 0), h).applyMatrix4(g.matrixWorld);   // o plano anda com o castelo (a peça ainda pode estar assentando)
      plano.copy(b >= 1 ? local.set(new THREE.Vector3(0, -1, 0), 1e6) : local);
      obra.forEach((m) => (m.visible = b > 0));
      const passo = Math.min(ALTURA * .8, h + .9);
      andaimes.forEach((m) => { m.visible = b > 0 && b < 1; m.scale.y = passo; });
      tampa.visible = b > 0 && b < 1 && h < 3.2; tampa.position.y = Math.min(h, 3.2);
      const r = h < 1.5 ? .62 : h < 2.5 ? .5 : .4; tampa.scale.setScalar(r / .62);
    },
  };
}
