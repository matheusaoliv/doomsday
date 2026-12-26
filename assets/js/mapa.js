// O planeta montado vira o mapa: arrastar gira, botões dão zoom, cada número é um botão que voa até o domínio.
// Duas camadas: "HQ de 2015" (o arquivo de dados) e "Confirmado no filme" (só itens com fonte oficial ou duas boas fontes).
import * as THREE from 'three';

// camada do filme: vazia de propósito. Entra aqui só o que tiver fonte oficial ou duas boas fontes, com o link de cada uma.
// Formato: { id: 'doomstadt', nota: 'o que foi confirmado', fontes: ['https://...'] }
const FILME = [];

// onde fica cada número no mapa oficial (recorte de 1600x882), em % da imagem. Vários lugares = domínio dividido.
const PONTOS = { 1: [[798, 48]], 2: [[902, 100]], 3: [[88, 387], [1540, 401]], 4: [[226, 260]], 5: [[226, 438]], 6: [[260, 347]], 7: [[380, 215]], 8: [[334, 398]],
  9: [[413, 330]], 10: [[524, 510]], 11: [[408, 410]], 12: [[556, 354]], 13: [[674, 544]], 14: [[674, 329]], 15: [[672, 431]], 16: [[594, 572]], 17: [[541, 664]],
  18: [[715, 272]], 19: [[809, 374]], 20: [[742, 386]], 21: [[765, 475]], 22: [[856, 573]], 23: [[639, 634]], 24: [[685, 664]], 25: [[800, 673]], 26: [[946, 640]],
  27: [[1146, 439]], 28: [[1049, 561]], 29: [[1004, 378]], 30: [[1187, 291]], 31: [[1353, 482]], 32: [[1338, 288]], 33: [[1442, 314]], 34: [[1049, 297]],
  35: [[1176, 693]], 36: [[1176, 583]], 37: [[265, 728], [1349, 694]], 38: [[350, 819], [1193, 816]], 39: [[519, 819]], 40: [[846, 800]], 41: [[579, 736]] };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function iniciarMapa({ mont, cam, reduce }) {
  const $ = (id) => document.getElementById(id);
  const sec = $('mapa'), palco = $('mapaPalco'), marcas = $('mapaMarcas'), ficha = $('mapaFicha');
  const porId = new Map(mont.pecas.map((p) => [p.id, p]));
  let ativo = false, yaw = 0, pitch = .35, dist = 4, alvo = null, camada = 'hq', spoilerOk = false;
  const q = new THREE.Quaternion(), qx = new THREE.Quaternion(), qy = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();

  // um botão por domínio numerado (o número do mapa da HQ), com o nome para leitor de tela
  const botoes = mont.pecas.map((p) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mapa__n'; b.hidden = true; b.textContent = p.dado.numero_no_mapa;   // escondido até ser posicionado
    b.setAttribute('aria-label', `${p.dado.numero_no_mapa}. ${p.dado.nome_pt}`); b.title = p.dado.nome_pt;
    b.addEventListener('click', () => voar(p.id));
    marcas.append(b);
    return b;
  });

  function mostrar(p) {
    pontos.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === p.id)));
    const d = p.dado, viz = p.viz.map((id) => porId.get(id)?.dado.nome_pt).filter(Boolean);
    const fontes = (d.fonte || []).map((u, i) => `<a href="${esc(u)}" rel="noopener" target="_blank">fonte ${i + 1}</a>`).join(' · ');
    ficha.innerHTML = `<h3>${esc(d.nome_pt)} <span>nº ${d.numero_no_mapa}</span></h3>
      <p>${esc(d.resumo)}</p>
      <dl><dt>Governante</dt><dd>${esc(d.governante)}</dd><dt>Origem na HQ</dt><dd>${esc(d.origem_hq)}</dd>
      <dt>Vizinhos no mapa do site</dt><dd>${viz.length ? esc(viz.join(', ')) : 'nenhum (cercado de mar)'} <em>(não confirmado na fonte)</em></dd>
      <dt>Confiança</dt><dd>${esc(d.confianca)}</dd><dt>Fontes</dt><dd>${fontes || 'não informado'}</dd></dl>`;
  }

  // voar: gira o planeta até o domínio ficar de frente e aproxima
  function voar(id) {
    const p = porId.get(id); if (!p) return;
    const c = p.centro;
    alvo = { yaw: -Math.atan2(c.x, c.z), pitch: Math.asin(THREE.MathUtils.clamp(c.y, -1, 1)), dist: 2.3 };
    // o caminho curto: yaw atual e alvo na mesma volta
    while (alvo.yaw - yaw > Math.PI) alvo.yaw -= 2 * Math.PI;
    while (alvo.yaw - yaw < -Math.PI) alvo.yaw += 2 * Math.PI;
    if (reduce) { ({ yaw, pitch, dist } = alvo); alvo = null; }
    mostrar(p);
  }

  // arrastar gira (no toque, o arraste vertical continua rolando a página: touch-action pan-y)
  let arr = null;
  palco.addEventListener('pointerdown', (e) => { if (e.target.closest('button,a,input,label')) return; arr = { x: e.clientX, y: e.clientY, id: e.pointerId }; alvo = null; });
  addEventListener('pointermove', (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    yaw += (e.clientX - arr.x) * .006; if (e.pointerType === 'mouse') pitch += (e.clientY - arr.y) * .006;
    pitch = THREE.MathUtils.clamp(pitch, -1.3, 1.3); arr.x = e.clientX; arr.y = e.clientY;
  });
  addEventListener('pointerup', () => { arr = null; });
  addEventListener('pointercancel', () => { arr = null; });
  const zoom = (f) => { alvo = null; dist = THREE.MathUtils.clamp(dist * f, 1.7, 5); };
  $('mapaMais').addEventListener('click', () => zoom(.8));
  $('mapaMenos').addEventListener('click', () => zoom(1.25));
  $('mapaInicio').addEventListener('click', () => { alvo = { yaw: 0, pitch: .35, dist: 4 }; ficha.innerHTML = ficha.dataset.vazio; });
  palco.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [.15, 0], ArrowRight: [-.15, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key];
    if (!k || e.target.closest('input')) return;
    e.preventDefault(); alvo = null; yaw += k[0]; pitch = THREE.MathUtils.clamp(pitch + k[1], -1.3, 1.3);
  });
  ficha.dataset.vazio = ficha.innerHTML;

  // vista do mapa oficial: um botão sobre cada número da imagem
  const pontos = [];
  for (const p of mont.pecas) for (const [x, y] of PONTOS[p.dado.numero_no_mapa] || []) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mapa__ponto'; b.dataset.id = p.id; b.setAttribute('aria-pressed', 'false');
    b.style.left = `${(x / 16).toFixed(2)}%`; b.style.top = `${(y / 8.82).toFixed(2)}%`;
    b.setAttribute('aria-label', `${p.dado.numero_no_mapa}. ${p.dado.nome_pt}`); b.title = p.dado.nome_pt;
    b.addEventListener('click', () => mostrar(p));
    $('mapaPontos').append(b); pontos.push(b);
  }
  for (const r of document.querySelectorAll('input[name="mapaVista"]')) r.addEventListener('change', () => {
    const hq = r.value === 'hq';
    palco.classList.toggle('is-hq', hq); $('mapaOficial').hidden = !hq;
  });

  // camadas
  const aviso = $('mapaSpoiler');
  for (const r of document.querySelectorAll('input[name="mapaCamada"]')) r.addEventListener('change', () => {
    camada = r.value;
    aviso.hidden = !(camada === 'filme' && !spoilerOk);
    if (camada === 'filme' && spoilerOk) mostrarFilme();
    if (camada === 'hq') ficha.innerHTML = ficha.dataset.vazio;
  });
  $('mapaSpoilerSim').addEventListener('click', () => { spoilerOk = true; aviso.hidden = true; mostrarFilme(); });
  function mostrarFilme() {
    ficha.innerHTML = FILME.length
      ? `<h3>Confirmado no filme</h3><ul>${FILME.map((f) => `<li><b>${esc(porId.get(f.id)?.dado.nome_pt || f.id)}</b>: ${esc(f.nota)} ${f.fontes.map((u, i) => `<a href="${esc(u)}" rel="noopener" target="_blank">fonte ${i + 1}</a>`).join(' ')}</li>`).join('')}</ul>`
      : `<h3>Confirmado no filme</h3><p>Nenhum domínio deste mapa tem, até agora, confirmação com fonte oficial ou duas boas fontes lidas por este site. Por isso esta camada está vazia. O mapa acima é o da HQ de 2015, não o do filme.</p>`;
  }


  return {
    // ativo quando o mapa ocupa o meio da tela (medido a cada quadro: mais confiável que observar a rolagem)
    ativo() { const r = sec.getBoundingClientRect(); ativo = r.top < innerHeight * .45 && r.bottom > innerHeight * .55; return ativo; },
    voar,
    frame(t) {
      if (alvo) {
        const k = .08;
        yaw += (alvo.yaw - yaw) * k; pitch += (alvo.pitch - pitch) * k; dist += (alvo.dist - dist) * k;
        if (Math.abs(alvo.yaw - yaw) + Math.abs(alvo.pitch - pitch) + Math.abs(alvo.dist - dist) < .002) alvo = null;
      } else if (!arr && !reduce && !ficha.querySelector('dl')) yaw += .0008;   // parado, gira bem devagar
      const caber = 1 / Math.min(1, cam.aspect * 1.3);
      q.copy(qx.setFromAxisAngle(X, pitch)).multiply(qy.setFromAxisAngle(Y, yaw));
      mont.mapa(t, q, dist * caber);
      cam.updateMatrixWorld();
      // posiciona os números; esconde os do outro lado do planeta e, na camada do filme, os não confirmados
      const w = palco.clientWidth, h = palco.clientHeight, conf = new Set(FILME.map((f) => f.id));
      mont.pecas.forEach((p, i) => {
        v.copy(p.centro).multiplyScalar(1.03).applyQuaternion(q);
        const frente = v.z > .25 && (camada === 'hq' || conf.has(p.id));
        const b = botoes[i];
        b.hidden = !frente;
        if (!frente) return;
        v.project(cam);
        b.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%, -50%)`;
      });
    },
  };
}
