// Fichas dos domínios: lista HTML comum (funciona sem 3D, por teclado e leitor de tela), com busca e filtros.
// Não depende do Three.js: se o 3D falhar, esta lista continua funcionando.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sem = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const confNivel = (c) => sem(c).split(/[\s:(]/)[0];   // alta | media | baixa

// aparelho sem 3D: esconde as cenas e abre direto na lista
const temGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
if (!temGL) document.body.classList.add('sem-3d');
else import('./incursao.js');   // o 3D só carrega onde funciona

import { dominiosP } from './dados.js';
const { dominios } = await dominiosP;
const porId = new Map(dominios.map((d) => [d.id, d]));
const lista = $('fichasLista'), busca = $('fichasBusca'), fTipo = $('fichasTipo'), fConf = $('fichasConf'), fMapa = $('fichasMapa'), total = $('fichasTotal');

// ordem: os 41 do mapa pelo número, depois os de fora por nome
dominios.sort((a, b) => (a.numero_no_mapa || 99) - (b.numero_no_mapa || 99) || a.nome_pt.localeCompare(b.nome_pt, 'pt'));
for (const t of [...new Set(dominios.map((d) => d.visual))].sort()) fTipo.add(new Option(t, t));

const cards = dominios.map((d) => {
  const li = document.createElement('li'), viz = (d.vizinhos_no_site || []).map((id) => porId.get(id)?.nome_pt).filter(Boolean);
  const fontes = (d.fonte || []).map((u, i) => `<a href="${esc(u)}" rel="noopener" target="_blank">fonte ${i + 1}<span class="sr-only"> (abre em nova aba)</span></a>`).join(' · ');
  li.innerHTML = `<article class="ficha" id="d-${esc(d.id)}" aria-labelledby="t-${esc(d.id)}" style="--cor:${esc(d.cor)}">
    <h3 id="t-${esc(d.id)}">${esc(d.nome_pt)}${d.nome !== d.nome_pt ? ` <small lang="en">${esc(d.nome)}</small>` : ''}</h3>
    <p class="ficha__n">${d.numero_no_mapa ? `nº ${d.numero_no_mapa} no mapa da HQ` : 'fora do mapa numerado'} · ${esc(d.visual)}</p>
    <p>${esc(d.resumo)}</p>
    <dl>
      <dt>Governante</dt><dd>${esc(d.governante)}</dd>
      <dt>Origem na HQ</dt><dd>${esc(d.origem_hq)}</dd>
      ${d.vizinhos_no_site ? `<dt>Vizinhos no mapa do site</dt><dd>${viz.length ? esc(viz.join(', ')) : 'nenhum (cercado de mar)'} <em>(não confirmado)</em></dd>` : ''}
      <dt>Confiança</dt><dd>${esc(d.confianca)}</dd>
      <dt>Fontes</dt><dd>${fontes || 'não informado'}</dd>
    </dl>
    <p class="ficha__acoes"><a href="#d-${esc(d.id)}">Link desta ficha</a>${d.numero_no_mapa ? ` <button type="button" data-voar="${esc(d.id)}">Ver no mapa</button>` : ''}</p>
  </article>`;
  li.dataset.busca = sem([d.nome_pt, d.nome, d.governante, d.origem_hq, d.resumo, d.numero_no_mapa].join(' '));
  lista.append(li);
  return { li, d };
});

function filtrar() {
  const q = sem(busca.value.trim()); let n = 0;
  for (const { li, d } of cards) {
    const ok = (!q || li.dataset.busca.includes(q)) && (!fTipo.value || d.visual === fTipo.value) && (!fConf.value || confNivel(d.confianca) === fConf.value)
      && (!fMapa.value || (fMapa.value === 'sim') === !!d.numero_no_mapa);
    li.hidden = !ok; if (ok) n++;
  }
  total.textContent = n === 1 ? '1 domínio' : `${n} domínios`;
}
for (const el of [busca, fTipo, fConf, fMapa]) el.addEventListener('input', filtrar);
$('fichasForm').addEventListener('submit', (e) => e.preventDefault());
$('fichasLimpar').addEventListener('click', () => { busca.value = fTipo.value = fConf.value = fMapa.value = ''; filtrar(); busca.focus(); });
filtrar();

// "Ver no mapa": o mapa (se o 3D estiver ativo) escuta este evento
lista.addEventListener('click', (e) => {
  const b = e.target.closest('[data-voar]'); if (!b) return;
  $('mapa').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  dispatchEvent(new CustomEvent('bw:voar', { detail: b.dataset.voar }));
});
if (!temGL) for (const b of lista.querySelectorAll('[data-voar]')) b.remove();

// link direto para uma ficha (#d-id) ou aparelho sem 3D: vai para a lista
const alvo = location.hash.startsWith('#d-') ? document.querySelector(location.hash) : (!temGL ? $('fichas') : null);
alvo?.scrollIntoView();
