// Som original, feito na hora pelo navegador (Web Audio): nenhum arquivo, nenhuma música de terceiros.
// Começa desligado; só toca depois que a pessoa aperta o botão (os navegadores também exigem isso).
let ctx = null, mestre, zumbido, ruidoG, filtro, ligado = false;

function montar() {
  ctx = new AudioContext();
  mestre = ctx.createGain(); mestre.gain.value = 0; mestre.connect(ctx.destination);
  // zumbido grave: dois osciladores quase iguais (batimento lento) + ruído filtrado, como vento distante
  zumbido = ctx.createGain(); zumbido.gain.value = 0; zumbido.connect(mestre);
  for (const f of [43, 43.6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; o.connect(lp).connect(zumbido); o.start(); }
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ruido = ctx.createBufferSource(); ruido.buffer = buf; ruido.loop = true;
  filtro = ctx.createBiquadFilter(); filtro.type = 'bandpass'; filtro.frequency.value = 300; filtro.Q.value = .7;
  ruidoG = ctx.createGain(); ruidoG.gain.value = 0;
  ruido.connect(filtro).connect(ruidoG).connect(mestre); ruido.start();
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
  const t = ctx.currentTime, k = (1 - silencio);
  zumbido.gain.setTargetAtTime((.08 + intensidade * .32) * k, t, silencio ? .05 : .4);
  ruidoG.gain.setTargetAtTime((.02 + intensidade * .12) * k, t, silencio ? .05 : .4);
  filtro.frequency.setTargetAtTime(220 + intensidade * 500, t, .5);
}

// bipe curto da contagem
export function tique() {
  if (!ligado) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = 660; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .25);
  o.connect(g).connect(mestre); o.start(t); o.stop(t + .3);
}

// impacto: pancada grave que desce de tom + estrondo de ruído que some em ~2,5 s
export function impacto() {
  if (!ligado) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.2);
  g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
  o.connect(g).connect(mestre); o.start(t); o.stop(t + 1.7);
  const n = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), gn = ctx.createGain();
  n.buffer = ruidoG.context.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = n.buffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(120, t + 2.5);
  gn.gain.value = .7; n.connect(lp).connect(gn).connect(mestre); n.start(t);
}

// peça encaixando na montagem: baque curto e macio
export function baque() {
  if (!ligado) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(40, t + .3);
  g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.0001, t + .4);
  o.connect(g).connect(mestre); o.start(t); o.stop(t + .45);
}
