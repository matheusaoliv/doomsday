// O planeta montado vira o mapa: arrastar gira, botões dão zoom, cada número é um botão que voa até o domínio.
// Duas camadas: "HQ de 2015" (o arquivo de dados) e "Confirmado no filme" (só itens com fonte oficial ou duas boas fontes).
import * as THREE from 'three';
import { calmo } from './incursao-fx.js';
import * as som from './som.js';

// camada do filme: vazia de propósito. Entra aqui só o que tiver fonte oficial ou duas boas fontes, com o link de cada uma.
// Formato: { id: 'doomstadt', nota: 'o que foi confirmado', fontes: ['https://...'] }
const FILME = [];   // nenhum dos 41 domínios aparece com nome no filme (conferido em 26/12/2026)

// cenas do filme que tocam o Battleworld, em ordem, resumidas pelo site. Duas ou mais fontes lidas = confirmado.
const F = { looper: 'https://www.looper.com/2348737/avengers-doomsday-ending-explained-doctor-doom-battleworld-tony-stark/',
  dog: 'https://www.denofgeek.com/movies/avengers-doomsday-post-credits-scene-explained/',
  syfy: 'https://www.syfy.com/syfy-wire/what-avengers-doomsdays-ending-means-ahead-of-avengers-secret-wars',
  joblo: 'https://www.joblo.com/avengers-doomsday-spoiler-review/' };
const CENAS = [
  { t: 'Destino passa boa parte do filme fingindo ajudar os heróis, até se revelar o autor do plano contra o multiverso.', f: [F.looper, F.joblo] },
  { t: 'A Terra dos X-Men (Terra-10005) desaparece; sobram a Terra-616 e a Terra-828.', f: [F.looper] },
  { t: 'O coração de Yggdrasil é roubado; parte da ação acontece no castelo de Destino, em Latvéria.', f: [F.looper] },
  { t: 'Thor enfrenta Destino, tira a máscara dele, vê um rosto parecido com o de Tony Stark e é morto.', f: [F.looper, F.joblo, F.dog] },
  { t: 'Destino usa James Rogers, filho de Steve, para criar o Battleworld.', f: [F.looper, F.syfy] },
  { t: 'Nasce o Battleworld, governado por Destino como Deus Imperador, de uma sala do trono. Quase ninguém lembra da vida de antes.', f: [F.looper, F.dog, F.syfy] },
  { t: 'Steve Rogers, um dos poucos que ainda lembram, vai parar nas arenas de luta do Battleworld.', f: [F.looper, F.dog, F.syfy] },
  { t: 'Pós-créditos (só nas sessões Infinity Vision): Hulks montados em dinossauros vermelhos, numa região que pode ser do Battleworld.', f: [F.dog, F.syfy, F.looper] },
];
// post de Natal de Robert Downey Jr. (Instagram, 25/12/2026): a "lista de Natal do Victor"
const LISTA = { f: ['https://www.ibtimes.co.uk/robert-downey-doctor-doom-christmas-list-secret-wars-1840977',
  'https://thedisneyscoop.com/doctor-doom-christmas-list-three-peters-robert-downey-jr-photos',
  'https://letsscream.com/avengers-secret-wars-robert-downey-jr-doctor-doom-christmas-list/'],
  riscados: ['Thor', 'Loki', 'Scott Lang (Homem-Formiga)', 'Scott Summers (Ciclope)', 'Hank McCoy (Fera)', 'Kurt Wagner (Noturno)'] };
const NAO_CONFIRMADO = [
  'Que a lista de Natal mostre o elenco de Vingadores: Guerras Secretas: a Marvel não apresentou o post como anúncio de elenco.',
  'Que Peter 2 (o Homem-Aranha de Tobey Maguire) esteja riscado, como sugerem vídeos de fãs: as três matérias lidas dizem que não está.',
  'Qual região do Battleworld aparece no pós-créditos: Den of Geek e SYFY sugerem Gamamundo (Greenland, nº 1) ou a Terra Selvagem, só como hipótese.',
  'O nome Doomstadt para a cidade de Destino no filme, e a plateia gritando "Nômade" para Steve: aparecem só em resumos de busca, sem fonte lida.',
];

// onde fica cada número no mapa oficial (recorte de 1600x882), em % da imagem. Vários lugares = domínio dividido.
const PONTOS = { 1: [[798, 48]], 2: [[902, 100]], 3: [[88, 387], [1540, 401]], 4: [[226, 260]], 5: [[226, 438]], 6: [[260, 347]], 7: [[380, 215]], 8: [[334, 398]],
  9: [[413, 330]], 10: [[524, 510]], 11: [[408, 410]], 12: [[556, 354]], 13: [[674, 544]], 14: [[674, 329]], 15: [[672, 431]], 16: [[594, 572]], 17: [[541, 664]],
  18: [[715, 272]], 19: [[809, 374]], 20: [[742, 386]], 21: [[765, 475]], 22: [[856, 573]], 23: [[639, 634]], 24: [[685, 664]], 25: [[800, 673]], 26: [[946, 640]],
  27: [[1146, 439]], 28: [[1049, 561]], 29: [[1004, 378]], 30: [[1187, 291]], 31: [[1353, 482]], 32: [[1338, 288]], 33: [[1442, 314]], 34: [[1049, 297]],
  35: [[1176, 693]], 36: [[1176, 583]], 37: [[265, 728], [1349, 694]], 38: [[350, 819], [1193, 816]], 39: [[519, 819]], 40: [[846, 800]], 41: [[579, 736]] };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// passeio do mapa (scroll-3d-scene-tour adaptado: capítulos com câmera própria, trilho e cartão). Textos do site.
const PASSEIO = [
  { id: 'doomstadt', dist: 1.5, inc: .95, t: 'A capital', p: 'Doomstadt fica no meio do planeta: o castelo antigo e, no centro, a torre de Destino. Aproxime para ver as torres.' },
  { id: 'greenland', dist: 2.3, t: 'O norte', p: 'Gamamundo e Distopia ocupam o alto do mapa. Perto do polo, o desenho do site cobre o chão de neve.' },
  { id: 'valley-of-doom', dist: 2.4, t: 'O oeste', p: 'Vale de Destino, Tecnópolis e a Ilha-Aranha dividem as terras a oeste.' },
  { id: 'mutopia', dist: 2.4, t: 'O leste', p: 'Mutopia, Westchester e os Territórios Sentinela ficam do outro lado do planeta.' },
  { id: 'shield', dist: 2.3, t: 'O Escudo', p: 'Uma muralha fecha o sul. Atrás dela ficam as Terras Mortas, Perfeição e Nova Xandar.' },
  { id: null, dist: 4, t: 'O planeta inteiro', p: 'São 41 domínios com mares entre eles. Toque num nome, ou escolha na lista, para abrir a ficha.' },
];

// etapa 13 (teste, ?etapa13=1): entrar num domínio (walk-in). Um tempo só (0 a nº de paradas - 1) move câmera, etiquetas e texto;
// as paradas andam por botão e por seta, e a rolagem da página continua livre. Piloto: Doomstadt. Texto só com o que está nos dados
// ou descreve o desenho do próprio site.
const ENTRADA = {
  doomstadt: [
    { nome: 'Vista aérea', dist: 1.75, inc: 0, t: (d) => `${d.nome_pt} do alto`, p: (d) => `Nº ${d.numero_no_mapa} no mapa da HQ, no meio do planeta. ${d.resumo}` },
    { nome: 'Chegada', dist: 1.45, inc: .85, t: () => 'A chegada', p: () => 'Muralha irregular e torres redondas em volta da torre central. O desenho é do site, não da HQ.',
      etiquetas: [{ txt: 'Muralha', u: .018, v: -.012, h: .02 }, { txt: 'Torres redondas', u: -.02, v: .006, h: .025 }] },
    { nome: 'Dentro da muralha', dist: 1.2, inc: 1.15, t: () => 'Dentro da muralha', p: () => 'No centro, a torre de Destino: dois monólitos, uma fenda de energia verde e um anel no alto. Desenho do site.',
      etiquetas: [{ txt: 'Torre de Destino', u: 0, v: 0, h: .05 }] },
    { nome: 'Verbete', dist: 1.5, inc: .35, t: (d) => d.nome_pt, p: null },
  ],
};

export function iniciarMapa({ mont, cam, reduce, e4 = false, e6 = false, e13 = false }) {
  const $ = (id) => document.getElementById(id);
  const sec = $('mapa'), palco = $('mapaPalco'), marcas = $('mapaMarcas'), ficha = $('mapaFicha');
  const porId = new Map(mont.pecas.map((p) => [p.id, p]));
  let ativo = false, yaw = 0, pitch = .35, dist = 4, alvo = null, camada = 'hq', spoilerOk = false, tAgora = 0, tAntes = 0, incl = 0, inclAlvo = 0, quadro = 0, ultimoNome = '', passar = null, escolhido = null, foco = null, cap = -1;
  const PERTO = e4 ? 1.3 : 1.7;   // etapa 4: chega perto o bastante para ver a Doomstadt
  const q = new THREE.Quaternion(), qx = new THREE.Quaternion(), qy = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();

  // um botão por domínio numerado (o número do mapa da HQ), com o nome para leitor de tela
  const botoes = mont.pecas.map((p) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mapa__n'; b.hidden = true; b.dataset.id = p.id;   // escondido até ser posicionado
    b.innerHTML = `<b>${p.dado.numero_no_mapa}</b><span class="mapa__nome">${esc(p.dado.nome_pt)}</span>`;
    b.addEventListener('focus', () => { foco = p.id; }); b.addEventListener('blur', () => { if (foco === p.id) foco = null; });
    b.setAttribute('aria-label', `${p.dado.numero_no_mapa}. ${p.dado.nome_pt}`); b.title = p.dado.nome_pt;
    b.addEventListener('click', () => voar(p.id));
    marcas.append(b);
    return b;
  });

  function mostrar(p) {
    [...pontos, ...legenda].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === p.id)));
    if (palco.classList.contains('is-hq')) acender(p);
    const d = p.dado, viz = p.viz.map((id) => porId.get(id)?.dado.nome_pt).filter(Boolean);
    const fontes = (d.fonte || []).map((u, i) => `<a href="${esc(u)}" rel="noopener" target="_blank">fonte ${i + 1}</a>`).join(' · ');
    ficha.innerHTML = `<h3>${esc(d.nome_pt)} <span>nº ${d.numero_no_mapa}</span></h3>
      <p>${esc(d.resumo)}</p>
      <dl><dt>Governante</dt><dd>${esc(d.governante)}</dd><dt>Origem na HQ</dt><dd>${esc(d.origem_hq)}</dd>
      <dt>Vizinhos no mapa do site</dt><dd>${viz.length ? esc(viz.join(', ')) : 'nenhum (cercado de mar)'} <em>(não confirmado na fonte)</em></dd>
      <dt>Confiança</dt><dd>${esc(d.confianca)}</dd><dt>Fontes</dt><dd>${fontes || 'não informado'}</dd></dl>`;
    if (e13 && ENTRADA[p.id] && !palco.classList.contains('is-hq')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mapa__entrar-btn'; b.textContent = `Entrar em ${d.nome_pt}`;
      b.addEventListener('click', () => entrar(p.id)); ficha.prepend(b);
    }
  }

  // voar: gira o planeta até o domínio ficar de frente e aproxima
  function voar(id, d = 2.3, inc = 0, somEscolher = true) {
    const p = porId.get(id); if (!p) return;
    const c = p.centro;
    if (e6 && somEscolher) som.tocar('escolher');   // etapa 6: duas notas confirmam a escolha
    escolhido = id; if (e4) mont.onda(id, tAgora, calmo.on ? .35 : 1);   // "Clarões: reduzidos" deixa a onda fraca
    alvo = { yaw: -Math.atan2(c.x, c.z), pitch: Math.asin(THREE.MathUtils.clamp(c.y, -1, 1)), dist: d };
    inclAlvo = inc;   // inc: a câmera olha o domínio de lado, não de cima
    // o caminho curto: yaw atual e alvo na mesma volta
    while (alvo.yaw - yaw > Math.PI) alvo.yaw -= 2 * Math.PI;
    while (alvo.yaw - yaw < -Math.PI) alvo.yaw += 2 * Math.PI;
    if (reduce) { ({ yaw, pitch, dist } = alvo); alvo = null; }
    mostrar(p);
  }

  // arrastar gira (no toque, o arraste vertical continua rolando a página: touch-action pan-y)
  let arr = null;
  palco.addEventListener('pointerdown', (e) => { if (ride || e.target.closest('button,a,input,label')) return; arr = { x: e.clientX, y: e.clientY, id: e.pointerId }; alvo = null; inclAlvo = 0; });
  addEventListener('pointermove', (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    yaw += (e.clientX - arr.x) * .006; if (e.pointerType === 'mouse') pitch += (e.clientY - arr.y) * .006;
    pitch = THREE.MathUtils.clamp(pitch, -1.3, 1.3); arr.x = e.clientX; arr.y = e.clientY;
  });
  addEventListener('pointerup', () => { arr = null; });
  addEventListener('pointercancel', () => { arr = null; });
  const zoom = (f) => { alvo = null; inclAlvo = 0; dist = THREE.MathUtils.clamp(dist * f, PERTO, 5); };
  $('mapaMais').addEventListener('click', () => zoom(.8));
  $('mapaMenos').addEventListener('click', () => zoom(1.25));
  $('mapaInicio').addEventListener('click', () => { alvo = { yaw: 0, pitch: .35, dist: 4 }; inclAlvo = 0; escolhido = null; ficha.innerHTML = ficha.dataset.vazio; });
  palco.addEventListener('keydown', (e) => {
    if (ride) return;   // dentro do domínio as setas andam pelas paradas (tratado abaixo)
    const k = { ArrowLeft: [.15, 0], ArrowRight: [-.15, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key];
    if (!k || e.target.closest('input')) return;
    e.preventDefault(); alvo = null; inclAlvo = 0; yaw += k[0]; pitch = THREE.MathUtils.clamp(pitch + k[1], -1.3, 1.3);
  });
  ficha.dataset.vazio = ficha.innerHTML;
  // o escolhido ou o de baixo do dedo mudou: refaz os nomes na hora
  const mudouNome = () => { const k = `${escolhido}|${foco || passar}`; if (k === ultimoNome) return false; ultimoNome = k; return true; };

  // etapa 4: passar o dedo ou o mouse acende o domínio de baixo (raio contra as peças)
  const raio = new THREE.Raycaster(), ptr = new THREE.Vector2();
  if (e4) palco.addEventListener('pointermove', (e) => {
    if (e.target.closest('button,a,input,label,select,aside')) { passar = null; return; }
    const r = palco.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    raio.setFromCamera(ptr, cam); passar = mont.pegar(raio) || null;
  });
  if (e4) palco.addEventListener('pointerleave', () => { passar = null; });
  // etapa 4: o passeio em capítulos (trilho numerado, anterior/próximo, Esc sai)
  if (e4) {
    const caixa = document.createElement('div'); caixa.className = 'mapa__passeio'; caixa.setAttribute('role', 'group'); caixa.setAttribute('aria-label', 'Passeio pelo mapa');
    caixa.innerHTML = `<button type="button" class="mapa__pbtn" data-a="liga" aria-pressed="false">Passeio</button>
      <span class="mapa__trilho" hidden>${PASSEIO.map((c, i) => `<button type="button" data-c="${i}" aria-label="Capítulo ${i + 1}: ${esc(c.t)}">${i + 1}</button>`).join('')}</span>
      <button type="button" data-a="ant" hidden aria-label="Capítulo anterior">‹</button><button type="button" data-a="prox" hidden aria-label="Próximo capítulo">›</button>`;
    palco.append(caixa);
    const trilho = caixa.querySelector('.mapa__trilho'), liga = caixa.querySelector('[data-a="liga"]'), extras = [trilho, ...caixa.querySelectorAll('[data-a="ant"],[data-a="prox"]')];
    const ir = (i) => {
      cap = (i + PASSEIO.length) % PASSEIO.length; const c = PASSEIO[cap];
      trilho.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-current', String(j === cap)));
      if (e6) som.tocar('capitulo');
      if (c.id) voar(c.id, c.dist, c.inc || 0, false); else { alvo = { yaw: 0, pitch: .35, dist: c.dist }; inclAlvo = 0; escolhido = null; }
      const d = c.id && porId.get(c.id)?.dado;
      ficha.innerHTML = `<p class="mapa__cap">Capítulo ${cap + 1} de ${PASSEIO.length}</p><h3>${esc(c.t)}</h3><p>${esc(c.p)}</p>${d ? `<p><b>${esc(d.nome_pt)}</b> (nº ${d.numero_no_mapa}): ${esc(d.resumo)}</p>` : ''}`;
    };
    const parar = () => { cap = -1; liga.setAttribute('aria-pressed', 'false'); liga.textContent = 'Passeio'; extras.forEach((x) => (x.hidden = true)); ficha.innerHTML = ficha.dataset.vazio; };
    caixa.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'liga') { if (cap < 0) { liga.setAttribute('aria-pressed', 'true'); liga.innerHTML = 'Sair<span class="mapa__longo"> do passeio</span>'; extras.forEach((x) => (x.hidden = false)); ir(0); } else parar(); }
      else if (b.dataset.a === 'ant') ir(cap - 1); else if (b.dataset.a === 'prox') ir(cap + 1); else if (b.dataset.c) ir(+b.dataset.c);
    });
    palco.addEventListener('keydown', (e) => { if (cap < 0) return; if (e.key === 'PageDown') { e.preventDefault(); ir(cap + 1); } if (e.key === 'PageUp') { e.preventDefault(); ir(cap - 1); } if (e.key === 'Escape') parar(); });
  }

  // etapa 13: a entrada no domínio
  let ride = null;   // { id, t, alvo, paradas, antes }
  const caixaE = document.createElement('section'); caixaE.className = 'mapa__entrada'; caixaE.hidden = true; caixaE.setAttribute('aria-label', 'Dentro do domínio');
  const etqs = document.createElement('div'); etqs.className = 'mapa__etqs'; etqs.setAttribute('aria-hidden', 'true');
  if (e13) palco.append(etqs, caixaE);
  function textoParada() {
    const k = Math.round(ride.alvo), par = ride.paradas[k], d = porId.get(ride.id).dado;
    const verbete = par.p ? `<p>${esc(par.p(d))}</p>` : `<p>${esc(d.resumo)}</p><dl><dt>Governante</dt><dd>${esc(d.governante)}</dd><dt>Origem na HQ</dt><dd>${esc(d.origem_hq)}</dd><dt>Confiança</dt><dd>${esc(d.confianca)}</dd><dt>Fontes</dt><dd>${(d.fonte || []).map((u, i) => `<a href="${esc(u)}" rel="noopener" target="_blank">fonte ${i + 1}</a>`).join(' · ') || 'não informado'}</dd></dl>`;
    caixaE.innerHTML = `<p class="mapa__cap">Parada ${k + 1} de ${ride.paradas.length} · ${esc(par.nome)}</p><h3>${esc(par.t(d))}</h3>${verbete}
      <div class="mapa__etrilho">${ride.paradas.map((q, j) => `<button type="button" data-p="${j}" aria-label="Parada ${j + 1}: ${esc(q.nome)}" aria-current="${j === k}">${j + 1}</button>`).join('')}</div>
      <div class="mapa__ebtns"><button type="button" data-a="ant" ${k === 0 ? 'disabled' : ''}>‹ Anterior</button>${k < ride.paradas.length - 1 ? '<button type="button" data-a="prox">Próxima ›</button>' : ''}<button type="button" data-a="sair" class="mapa__sair">Voltar ao mapa</button></div>`;
    etqs.innerHTML = (par.etiquetas || []).map((e) => `<span class="mapa__etq"><em>${esc(e.txt)}</em><i></i><b></b></span>`).join('');
  }
  const irParada = (k) => { if (!ride) return; k = THREE.MathUtils.clamp(k, 0, ride.paradas.length - 1); if (k === Math.round(ride.alvo)) return; ride.alvo = k; if (reduce) ride.t = k; textoParada(); if (e6) som.tocar('capitulo'); caixaE.querySelector(k === ride.paradas.length - 1 ? '[data-a="sair"]' : '[data-a="prox"]')?.focus({ preventScroll: true }); };
  function entrar(id) {
    const p = porId.get(id); if (!p || !ENTRADA[id]) return;
    const c = p.foco || p.centro;   // dentro do domínio a câmera mira o castelo, não o número do mapa
    ride = { id, t: 0, alvo: 0, paradas: ENTRADA[id] };
    yaw = -Math.atan2(c.x, c.z); pitch = Math.asin(THREE.MathUtils.clamp(c.y, -1, 1)); alvo = null;
    ride.de = { dist, inc: incl };   // a 1ª parada parte de onde a câmera estava
    palco.classList.add('em-dominio'); ficha.hidden = true; caixaE.hidden = false; textoParada();
    caixaE.querySelector('[data-a="prox"]').focus({ preventScroll: true });
  }
  function sair() {
    if (!ride) return; const id = ride.id; ride = null;
    palco.classList.remove('em-dominio'); caixaE.hidden = true; etqs.innerHTML = ''; ficha.hidden = false;
    voar(id, 2.3, 0, false);                                          // volta ao mapa com o domínio de frente e a ficha aberta
    ficha.querySelector('.mapa__entrar-btn')?.focus({ preventScroll: true });
  }
  caixaE.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'ant') irParada(Math.round(ride.alvo) - 1); else if (b.dataset.a === 'prox') irParada(Math.round(ride.alvo) + 1);
    else if (b.dataset.a === 'sair') sair(); else if (b.dataset.p) irParada(+b.dataset.p);
  });
  palco.addEventListener('keydown', (e) => {
    if (!ride) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); irParada(Math.round(ride.alvo) + 1); }
    if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); irParada(Math.round(ride.alvo) - 1); }
    if (e.key === 'Escape') { e.preventDefault(); sair(); }
  });
  // câmera da entrada: pura função do tempo (entre duas paradas, interpolação suave das chaves)
  const chave = (t) => {
    const P = ride.paradas, i = Math.min(Math.floor(t), P.length - 2), f = ease(THREE.MathUtils.clamp(t - i, 0, 1));
    const a = i === 0 && t < 1 ? { dist: THREE.MathUtils.lerp(ride.de.dist, P[0].dist, ride.chegou ?? 1), inc: THREE.MathUtils.lerp(ride.de.inc, P[0].inc, ride.chegou ?? 1) } : P[i];
    return { dist: THREE.MathUtils.lerp(a.dist, P[i + 1].dist, f), inc: THREE.MathUtils.lerp(a.inc, P[i + 1].inc, f) };
  };
  const ease = (x) => x * x * (3 - 2 * x);

  // vista do mapa oficial: um botão sobre cada número da imagem
  const pontos = [];
  for (const p of mont.pecas) for (const [x, y] of PONTOS[p.dado.numero_no_mapa] || []) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mapa__ponto'; b.dataset.id = p.id; b.setAttribute('aria-pressed', 'false');
    b.style.left = `${(x / 16).toFixed(2)}%`; b.style.top = `${(y / 8.82).toFixed(2)}%`;
    b.setAttribute('aria-label', `${p.dado.numero_no_mapa}. ${p.dado.nome_pt}`); b.dataset.nome = p.dado.nome_pt;
    b.addEventListener('click', () => mostrar(p));
    $('mapaPontos').append(b); pontos.push(b);
  }
  // legenda clicável (ordem do mapa da HQ)
  const legenda = [...mont.pecas].sort((a, b) => a.dado.numero_no_mapa - b.dado.numero_no_mapa).map((p) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.dataset.id = p.id; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<b>${p.dado.numero_no_mapa}</b>${esc(p.dado.nome_pt)}`;
    b.addEventListener('click', () => mostrar(p));
    li.append(b); $('mapaLegenda').append(li);
    return b;
  });

  // acender: acha a área do domínio pela cor da própria imagem (sem redesenhar nada), escurece o resto e aproxima
  const img = $('mapaOficial').querySelector('img'), luz = $('mapaLuz'), zoomEl = $('mapaZoom'), W = 1600, H = 882;
  let px = null;
  const SEMENTE = { 7: [[338, 240]], 17: [[578, 634]], 18: [[713, 320]], 28: [[1012, 640]] };   // números com seta: a área fica na ponta da seta
  async function acender(p) {
    const n = p.dado.numero_no_mapa, sementes = SEMENTE[n] || PONTOS[n];
    if (!sementes) return;
    if (!px) {
      await img.decode().catch(() => {});
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H); px = g.getImageData(0, 0, W, H).data;
    }
    const mask = new Uint8Array(W * H);
    for (const [x, y] of sementes) preencher(mask, x, y, !!SEMENTE[n]);
    // fecha os furinhos da textura e dos números: engorda a área 2 px
    for (let passo = 0; passo < 2; passo++) {
      const antes = mask.slice();
      for (let i = W; i < mask.length - W; i++) if (!antes[i] && (antes[i - 1] || antes[i + 1] || antes[i - W] || antes[i + W])) mask[i] = 1;
    }
    // caixa da área, para o zoom
    let x0 = W, y0 = H, x1 = 0, y1 = 0, total = 0;
    for (let i = 0; i < mask.length; i++) if (mask[i]) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; total++; }
    if (total < 30) { luz.classList.remove('is-on'); return; }
    // camada de luz: escuro fora, contorno verde na borda
    const g = luz.getContext('2d'), out = g.createImageData(W, H), d = out.data;
    for (let i = 0; i < mask.length; i++) {
      const j = i * 4;
      if (!mask[i]) { d[j + 3] = 150; continue; }
      const borda = !mask[i - 1] || !mask[i + 1] || !mask[i - W] || !mask[i + W];
      if (borda) { d[j] = 45; d[j + 1] = 255; d[j + 2] = 138; d[j + 3] = 255; }
    }
    g.putImageData(out, 0, 0); luz.classList.add('is-on');
    // domínios divididos (3, 37, 38) ou enormes: sem zoom
    const bw = x1 - x0, bh = y1 - y0, esc_ = Math.min(3, Math.max(1, Math.min(W / bw, H / bh) * .45));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const tx = THREE.MathUtils.clamp(W / 2 - cx * esc_, W - W * esc_, 0), ty = THREE.MathUtils.clamp(H / 2 - cy * esc_, H - H * esc_, 0);
    zoomEl.style.transform = esc_ > 1.05 && sementes.length === 1 ? `translate(${tx / 16}%, ${ty / 8.82}%) scale(${esc_.toFixed(3)})` : '';
    $('mapaInteiro').hidden = !zoomEl.style.transform;
  }
  // preenche a área da cor da semente; atravessa as linhas claras da grade (até 6 px seguidos), para nas bordas pretas
  function preencher(mask, sx, sy, pontual) {
    const cor = corDaArea(sx, sy, pontual); if (!cor) return;
    // compara pelo tom (a textura de pedra muda o claro/escuro, não o tom), então vizinhos de outra cor não entram
    const [h0, s0] = hsv(...cor), perto = (i) => {
      const j = i * 4, [h, sa, v] = hsv(px[j], px[j + 1], px[j + 2]);
      if (v < .18) return false;
      if (s0 < .2) return sa < .25 && v < .85;                       // áreas cinzentas (11, 29, 35, 38)
      const dh = Math.abs(h - h0); return sa > .2 && Math.min(dh, 360 - dh) < 14 && Math.abs(sa - s0) < .2;
    };
    // as linhas da grade são claras e semitransparentes (pegam o tom do fundo): passa por pixel claro; borda preta segura
    const branco = (i) => { const j = i * 4; return Math.max(px[j], px[j + 1], px[j + 2]) > 150; };
    const corrida = new Uint8Array(W * H), fila = new Int32Array(W * H); let ini = 0, fim = 0;
    const raio = pontual ? 6 : 34;
    for (let y = sy - raio; y <= sy + raio; y++) for (let x = sx - raio; x <= sx + raio; x++) {
      const i = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || mask[i] || !perto(i)) continue;
      mask[i] = 1; fila[fim++] = i;
    }
    while (ini < fim) {
      const i = fila[ini++], x = i % W, run = corrida[i];
      for (const k of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (k < 0 || k >= W * H || mask[k] || corrida[k]) continue;
        if (perto(k)) { mask[k] = 1; fila[fim++] = k; }
        else if (branco(k) && run < 6) { corrida[k] = run + 1; fila[fim++] = k; }
      }
    }
  }
  // a cor da área: a mais comum num anel em volta do número (fora o texto branco, as bordas pretas e o mar azul-claro)
  function hsv(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
    return [(h + 360) % 360, mx ? d / mx : 0, mx / 255];
  }
  function corDaArea(sx, sy, pontual) {
    const conta = new Map();
    for (let r = pontual ? 0 : 16; r <= (pontual ? 5 : 30); r += 2) for (let a = 0; a < 32; a++) {
      const x = Math.round(sx + r * Math.cos(a / 5.09)), y = Math.round(sy + r * Math.sin(a / 5.09)); if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const j = (y * W + x) * 4, R = px[j], G = px[j + 1], B = px[j + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B);
      if (mx < 50 || (mn > 185 && mx - mn < 50) || (B > 200 && G > 170 && R < 170)) continue;
      const q = (R >> 5) * 64 + (G >> 5) * 8 + (B >> 5), c = conta.get(q) || [0, 0, 0, 0];
      c[0]++; c[1] += R; c[2] += G; c[3] += B; conta.set(q, c);
    }
    let melhor = null; for (const c of conta.values()) if (!melhor || c[0] > melhor[0]) melhor = c;
    return melhor && [melhor[1] / melhor[0], melhor[2] / melhor[0], melhor[3] / melhor[0]];
  }
  $('mapaInteiro').addEventListener('click', () => { zoomEl.style.transform = ''; $('mapaInteiro').hidden = true; });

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
    const link = (u, i) => `<a href="${esc(u)}" rel="noopener" target="_blank">fonte ${i + 1}</a>`;
    ficha.innerHTML = `<h3>Confirmado no filme</h3>
      <p>Nenhum dos 41 domínios do mapa aparece com nome no filme, então nenhum número acende nesta camada. O mapa continua sendo o da HQ de 2015.</p>
      <p><b>Cenas que tocam o Battleworld</b> (resumo do site, em ordem):</p>
      <ol class="mapa__cenas">${CENAS.map((c) => `<li>${esc(c.t)} <em>${c.f.length > 1 ? 'confirmado' : 'uma fonte só'}</em> ${c.f.map(link).join(' ')}</li>`).join('')}</ol>
      <p><b>Depois do filme: a lista de Natal do Victor</b></p>
      <p>No Natal de 2026, Robert Downey Jr. postou no Instagram uma arte de Destino com a "lista de Natal do Victor", com mais de 75 nomes e a frase "colecione todos". Seis nomes estão riscados: ${LISTA.riscados.map(esc).join(', ')}. Matérias ligam os riscos às mortes do filme. Peter 1, Peter 2 e Peter 3 aparecem sem risco, e Miles também está na lista. <em>confirmado</em> ${LISTA.f.map(link).join(' ')}</p>
      <p><b>Não confirmado</b></p><ul>${NAO_CONFIRMADO.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <p class="mapa__ref">Conferido em 26/12/2026.</p>`;
  }



  addEventListener('bw:voar', (e) => voar(e.detail));   // botão "Ver no mapa" das fichas

  return {
    // ativo quando o mapa ocupa o meio da tela (medido a cada quadro: mais confiável que observar a rolagem)
    ativo() {
      const r = sec.getBoundingClientRect(); ativo = r.top < innerHeight * .45 && r.bottom > innerHeight * .55;
      if (!ativo && cam.view?.enabled) cam.clearViewOffset();   // a câmera é a mesma da montagem: sai do mapa sem o deslocamento
      return ativo;
    },
    voar,
    frame(t) {
      const bruto = t - tAntes, dt = Math.min(.1, bruto), dtE = Math.min(.5, bruto); tAntes = t; tAgora = t;   // dtE: a entrada no domínio anda no tempo real mesmo em aparelho lento
      if (alvo) {
        const k = e4 ? 1 - Math.exp(-dt * 4.2) : .08;   // etapa 4: suavização pelo relógio, igual a 30 ou 144 quadros
        yaw += (alvo.yaw - yaw) * k; pitch += (alvo.pitch - pitch) * k; dist += (alvo.dist - dist) * k;
        if (Math.abs(alvo.yaw - yaw) + Math.abs(alvo.pitch - pitch) + Math.abs(alvo.dist - dist) < .002) alvo = null;
      } else if (!arr && !reduce && !ficha.querySelector('dl')) yaw += .0008;   // parado, gira bem devagar
      incl = reduce ? inclAlvo : incl + (inclAlvo - incl) * (1 - Math.exp(-dt * 3));
      if (ride) {   // dentro do domínio: o tempo corre até a parada pedida; câmera e etiquetas leem só esse tempo
        if (ride.chegou === undefined) ride.chegou = 0;
        ride.chegou = reduce ? 1 : Math.min(1, ride.chegou + dtE / .9);   // da vista do mapa até a 1ª parada
        ride.t = reduce ? ride.alvo : Math.abs(ride.alvo - ride.t) < .002 ? ride.alvo : ride.t + (ride.alvo - ride.t) * (1 - Math.exp(-dtE * 2.4));
        const k = chave(ride.t); dist = k.dist; incl = inclAlvo = k.inc;
        if (ride.t < 1 && ride.chegou < 1) { const f = ease(ride.chegou); dist = THREE.MathUtils.lerp(ride.de.dist, k.dist, f); incl = THREE.MathUtils.lerp(ride.de.inc, k.inc, f); }
      }
      // de perto e inclinada, a câmera não recua para caber o planeta inteiro na tela estreita
      const cabe = 1 / Math.min(1, cam.aspect * 1.3), caber = THREE.MathUtils.lerp(cabe, Math.sqrt(cabe), Math.min(1, incl / .9));
      q.copy(qx.setFromAxisAngle(X, pitch)).multiply(qy.setFromAxisAngle(Y, yaw));
      if (e4) mont.realcar(foco || passar, escolhido);
      // celular em pé dentro do domínio: o painel cobre a metade de baixo, então o quadro sobe (deslocamento da vista)
      const sobe = ride && palco.clientWidth < palco.clientHeight;
      if (sobe) cam.setViewOffset(palco.clientWidth, palco.clientHeight, 0, palco.clientHeight * .2, palco.clientWidth, palco.clientHeight);
      else if (cam.view?.enabled) cam.clearViewOffset();
      mont.mapa(t, q, dist * caber, incl);
      cam.updateMatrixWorld();
      // posiciona os números; esconde os do outro lado do planeta e, na camada do filme, os não confirmados
      const w = palco.clientWidth, h = palco.clientHeight, conf = new Set(FILME.map((f) => f.id));
      const vis = [];
      mont.pecas.forEach((p, i) => {
        v.copy(p.centro).multiplyScalar(1.03).applyQuaternion(q);
        const frente = v.z > .25 && (camada === 'hq' || conf.has(p.id));
        const b = botoes[i];
        b.hidden = !frente || !!ride;
        if (!frente) return;
        const fz = v.z; v.project(cam);
        const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
        b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
        if (e4) vis.push({ b, p, x, y, pri: p.id === escolhido ? 3 : p.id === (foco || passar) ? 2 : fz });
      });
      if (ride) {   // etiquetas presas a um ponto do chão do domínio; só aparecem com a câmera parada na parada delas
        const par = ride.paradas[Math.round(ride.alvo)], parado = Math.abs(ride.t - ride.alvo) < .04 && (ride.chegou ?? 1) >= 1;
        const c = porId.get(ride.id).foco || porId.get(ride.id).centro, eu = new THREE.Vector3(0, 1, 0).cross(c).normalize(), ev = c.clone().cross(eu).normalize();
        [...etqs.children].forEach((el, j) => {
          const e = par.etiquetas[j];
          v.copy(c).addScaledVector(eu, e.u).addScaledVector(ev, e.v).normalize().multiplyScalar(1 + e.h).applyQuaternion(q).project(cam);
          el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%, -100%)`;
          el.classList.toggle('is-on', parado && v.z < 1);
        });
      }
      // etapa 4: nomes por extenso sem encavalar (o escolhido e o de baixo do dedo primeiro, depois os mais de frente)
      if (e4 && (quadro++ % 6 === 0 || mudouNome())) {   // quem mostra o nome: 10 vezes por segundo basta
        const caixas = [], fonte = w < 600 ? 7.4 : 7;
        vis.sort((a, b) => b.pri - a.pri);
        for (const o of vis) {
          const lw = 34 + o.p.dado.nome_pt.length * fonte, r = [o.x - lw / 2 - 3, o.y - 17, o.x + lw / 2 + 3, o.y + 17];
          const cabe = (o.pri >= 2 || caixas.length < (w < 600 ? 7 : 16)) && !caixas.some((c) => r[0] < c[2] && r[2] > c[0] && r[1] < c[3] && r[3] > c[1]);
          o.b.classList.toggle('com-nome', cabe); o.b.setAttribute('aria-pressed', String(o.p.id === escolhido));
          if (cabe) caixas.push(r);
        }
      }
    },
  };
}
