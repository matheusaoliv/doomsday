// Som original, feito na hora pelo navegador (Web Audio): nenhum arquivo, nenhuma música de terceiros.
// Começa desligado; só toca depois que a pessoa aperta o botão (os navegadores também exigem isso).
// Etapa 6 (build-game-audio-feedback): ambiente por cena com troca suave, sons que confirmam ações, teto de vozes,
// limitador no fim e silêncio quando a aba sai da frente. Cada som é uma receita (c, saída, t, opções), que serve
// tanto ao vivo quanto para gravar em arquivo na cena de teste.

const ruidoDe = (c, seg, cai = 0) => {   // ruído branco; cai > 0 faz ele sumir até o fim
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * seg), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (cai ? Math.pow(1 - i / d.length, cai) : 1);
  return b;
};
const env = (g, t, pico, ataque, fim) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + fim); };

// ---------------------------------------------------------------- receitas: devolvem quanto tempo o som dura
export const SONS = {
  // bipe curto da contagem
  tique(c, out, t) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = 660; env(g, t, .25, .01, .25);
    o.connect(g).connect(out); o.start(t); o.stop(t + .3); return .3;
  },
  // impacto: pancada grave que desce de tom + estrondo de ruído que some em ~2,5 s
  impacto(c, out, t, o = {}) {
    const k = o.calmo ? .6 : 1, os = c.createOscillator(), g = c.createGain();
    os.frequency.setValueAtTime(90, t); os.frequency.exponentialRampToValueAtTime(28, t + 1.2);
    g.gain.setValueAtTime(.9 * k, t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
    os.connect(g).connect(out); os.start(t); os.stop(t + 1.7);
    const n = c.createBufferSource(), lp = c.createBiquadFilter(), gn = c.createGain();
    n.buffer = ruidoDe(c, 3, 2);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.calmo ? 900 : 1800, t); lp.frequency.exponentialRampToValueAtTime(120, t + 2.5);
    gn.gain.value = .7 * k; n.connect(lp).connect(gn).connect(out); n.start(t); return 3;
  },
  // peça encaixando na montagem: baque curto e macio
  baque(c, out, t) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(40, t + .3);
    g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.0001, t + .4);
    o.connect(g).connect(out); o.start(t); o.stop(t + .45); return .45;
  },
  // trovão: estalo seco (perto) e depois o ronco grave que rola; quanto mais longe, mais atraso, mais grave e mais fraco
  trovao(c, out, t, o = {}) {
    const forca = o.forca ?? 1, perto = o.perto ?? .5, k = forca * (o.calmo ? .5 : 1), t0 = t + (1 - perto) * 1.2;
    const est = c.createBufferSource(), hp = c.createBiquadFilter(), ge = c.createGain();
    est.buffer = ruidoDe(c, .35, 3); hp.type = 'highpass'; hp.frequency.value = 900;
    ge.gain.value = .45 * k * perto; est.connect(hp).connect(ge).connect(out); est.start(t0);
    const ron = c.createBufferSource(), lp = c.createBiquadFilter(), gr = c.createGain(), dur = 2.6 + (1 - perto) * 1.6;
    ron.buffer = ruidoDe(c, dur, 1.4); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(700 * (.4 + perto * .6), t0); lp.frequency.exponentialRampToValueAtTime(90, t0 + dur);
    gr.gain.setValueAtTime(.0001, t0); gr.gain.exponentialRampToValueAtTime(.8 * k, t0 + .12); gr.gain.setTargetAtTime(.0001, t0 + .5, dur / 3);
    ron.connect(lp).connect(gr).connect(out); ron.start(t0 + .03); return (1 - perto) * 1.2 + dur;
  },
  // raio entre as Terras: estalo elétrico curto, chiado agudo com zumbido de 120 Hz
  estalo(c, out, t, o = {}) {
    const k = (o.forca ?? 1) * (o.calmo ? .5 : 1), n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    n.buffer = ruidoDe(c, .18, 1.5); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 1.2;
    g.gain.value = .7 * k; n.connect(bp).connect(g).connect(out); n.start(t);
    const z = c.createOscillator(), gz = c.createGain(); z.type = 'square'; z.frequency.value = 120;
    env(gz, t, .1 * k, .005, .16); z.connect(gz).connect(out); z.start(t); z.stop(t + .2); return .2;
  },
  // escolher um domínio no mapa: duas notas suaves subindo (quinta), confirma o toque
  escolher(c, out, t) {
    [[523.25, 0], [783.99, .07]].forEach(([f, d]) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f;
      env(g, t + d, .4, .012, .55); o.connect(g).connect(out); o.start(t + d); o.stop(t + d + .6);
    });
    return .7;
  },
  // novo capítulo do passeio: sopro de ar que passa (ruído filtrado que sobe e desce)
  capitulo(c, out, t) {
    const n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    n.buffer = ruidoDe(c, 1.2); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(1600, t + .45); bp.frequency.exponentialRampToValueAtTime(400, t + 1.1);
    env(g, t, .6, .35, 1.1); n.connect(bp).connect(g).connect(out); n.start(t); return 1.2;
  },
  // corte de cena na incursão: sopro grave e curto, quase só sentido
  corte(c, out, t) {
    const n = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain();
    n.buffer = ruidoDe(c, .6); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(150, t + .5);
    env(g, t, .3, .06, .55); n.connect(lp).connect(g).connect(out); n.start(t); return .6;
  },
};

// ---------------------------------------------------------------- ambiente: camadas fixas, o estado só muda o volume e o filtro
// zumbido (dois serrotes quase iguais, batimento lento), vento (ruído em faixa), água (ruído grave que respira) e coro (quinta suave)
export const ESTADOS = {
  espaco:        { zumbido: .35, vento: .08, ventoF: 300, ventoQ: .7, agua: 0, coro: 0 },
  lago:          { zumbido: .06, vento: .05, ventoF: 500, ventoQ: .7, agua: .5, coro: 0 },
  cidade:        { zumbido: .25, vento: .12, ventoF: 500, ventoQ: .7, agua: 0, coro: 0 },
  deserto:       { zumbido: .05, vento: .45, ventoF: 700, ventoQ: .6, agua: 0, coro: 0 },
  gelo:          { zumbido: .05, vento: .32, ventoF: 1400, ventoQ: 3, agua: 0, coro: 0 },
  'cidade-sobe': { zumbido: .3, vento: .18, ventoF: 420, ventoQ: .8, agua: 0, coro: 0 },
  'cidade-fogo': { zumbido: .3, vento: .26, ventoF: 350, ventoQ: .6, agua: 0, coro: 0 },
  montagem:      { zumbido: .22, vento: .06, ventoF: 400, ventoQ: .7, agua: 0, coro: .1 },
  mapa:          { zumbido: .05, vento: .05, ventoF: 900, ventoQ: .7, agua: 0, coro: .2 },
};
export function montarAmbiente(c, out) {
  const bus = c.createGain(); bus.gain.value = 0; bus.connect(out);
  const L = {};
  L.zumbido = c.createGain(); L.zumbido.connect(bus);
  for (const f of [43, 43.6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; o.connect(lp).connect(L.zumbido); o.start(); }
  const ruido = c.createBufferSource(); ruido.buffer = ruidoDe(c, 2); ruido.loop = true; ruido.start();
  L.filtro = c.createBiquadFilter(); L.filtro.type = 'bandpass';
  L.vento = c.createGain(); ruido.connect(L.filtro).connect(L.vento).connect(bus);
  const lpA = c.createBiquadFilter(); lpA.type = 'lowpass'; lpA.frequency.value = 420;
  const resp = c.createGain(); resp.gain.value = .6;   // ondas: o volume da água respira a cada ~5 s
  const lfo = c.createOscillator(), lfoG = c.createGain(); lfo.frequency.value = .19; lfoG.gain.value = .4; lfo.connect(lfoG).connect(resp.gain); lfo.start();
  L.agua = c.createGain(); ruido.connect(lpA).connect(resp).connect(L.agua).connect(bus);
  L.coro = c.createGain(); L.coro.connect(bus);
  for (const f of [110, 164.81, 220.5]) { const o = c.createOscillator(); o.frequency.value = f; const g = c.createGain(); g.gain.value = .33; o.connect(g).connect(L.coro); o.start(); }
  return { bus, L };
}
export function aplicarEstado(c, amb, nome, intensidade = 0, tau = .8) {
  const e = ESTADOS[nome] || ESTADOS.espaco, t = c.currentTime, L = amb.L;
  for (const k of ['zumbido', 'vento', 'agua', 'coro']) L[k].gain.setTargetAtTime(e[k], t, tau);
  L.filtro.frequency.setTargetAtTime(e.ventoF + intensidade * 400, t, tau); L.filtro.Q.setTargetAtTime(e.ventoQ, t, tau);
}

// ---------------------------------------------------------------- ao vivo
let ctx = null, mestre, abaixa, amb, ligado = false, estadoAtual = 'espaco', intens = 0;
const fins = [], ultimo = {};
const TETO = 8, PRIO = { impacto: 2, trovao: 2, tique: 1, escolher: 1, capitulo: 1 }, INTERVALO = { baque: .07, estalo: .12, corte: .4, trovao: .3 };

function montar() {
  ctx = new AudioContext();
  const lim = ctx.createDynamicsCompressor();   // limitador: vários sons juntos não estouram
  lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .25;
  lim.connect(ctx.destination);
  mestre = ctx.createGain(); mestre.gain.value = 0; mestre.connect(lim);
  abaixa = ctx.createGain(); abaixa.connect(mestre);   // o ambiente passa por aqui para dar lugar aos sons importantes
  amb = montarAmbiente(ctx, abaixa);
  aplicarEstado(ctx, amb, estadoAtual, 0, .01);
  // aba fora da frente: o som para; volta só se a pessoa tinha ligado
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else if (ligado) ctx.resume(); });
}

export function alternar() {
  if (!ctx) montar();
  ligado = !ligado;
  if (ligado) ctx.resume();
  mestre.gain.setTargetAtTime(ligado ? .5 : 0, ctx.currentTime, .3);
  return ligado;
}

// intensidade 0-1 (as Terras se aproximando, o núcleo); silencio = 1 zera tudo (o segundo parado antes do impacto)
export function atualizar(intensidade, silencio = 0) {
  if (!ligado) return;
  intens = intensidade;
  const t = ctx.currentTime;
  amb.bus.gain.setTargetAtTime((.25 + intensidade * .75) * (1 - silencio), t, silencio ? .05 : .4);
  amb.L.filtro.frequency.setTargetAtTime((ESTADOS[estadoAtual] || ESTADOS.espaco).ventoF + intensidade * 400, t, .5);
}

// etapa 6: troca o ambiente com transição de ~2 s, sem recomeçar nada
export function estado(nome) {
  if (nome === estadoAtual) return;
  estadoAtual = nome;
  if (ligado) aplicarEstado(ctx, amb, nome, intens);
}

// toca uma receita respeitando o intervalo mínimo e o teto de vozes (os importantes sempre passam)
export function tocar(nome, o = {}) {
  if (!ligado || ctx.state !== 'running') return false;
  const t = ctx.currentTime;
  if (INTERVALO[nome] && t - (ultimo[nome] ?? -9) < INTERVALO[nome]) return false;
  while (fins.length && fins[0] <= t) fins.shift();
  if (fins.length >= TETO && !(PRIO[nome] >= 2)) return false;
  ultimo[nome] = t;
  if (PRIO[nome]) { abaixa.gain.cancelScheduledValues(t); abaixa.gain.setTargetAtTime(.45, t, .03); abaixa.gain.setTargetAtTime(1, t + .35, .25); }   // ambiente cede ~7 dB
  const fim = t + SONS[nome](ctx, mestre, t, o);
  fins.push(fim); fins.sort((a, b) => a - b);
  return true;
}
export const tique = () => tocar('tique');
export const impacto = (o) => tocar('impacto', o);
export const baque = () => tocar('baque');
// para o script de prova: estado do ambiente, vozes tocando agora e se o áudio está rodando
export const diag = () => ({ estado: estadoAtual, vozes: ctx ? fins.filter((f) => f > ctx.currentTime).length : 0, audio: ctx?.state ?? 'nenhum', ligado });
