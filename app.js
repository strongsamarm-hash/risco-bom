'use strict';
/* Risco Bom · tudo fica neste aparelho (IndexedDB "riscobom" + chaves "riscobom.*") */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k, d) { try { const v = localStorage.getItem('riscobom.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('riscobom.' + k, JSON.stringify(v)); } catch {} } };
const tela = $('#tela'), caixa = $('#caixa');
const NIVEIS = ['Quero repetir', 'Quase lá', 'Gostei'];
const FASES = [['Aquecer', 2], ['Técnica', 3], ['Desenhar', 8], ['Guardar', 2]];
const VERSAO = 2;

/* ── banco ── */
let banco = null, regs = [], cores = new Map(),  urls = new Map(), semBanco = false;
const abre = () => new Promise((ok, no) => { const q = indexedDB.open('riscobom', 2); q.onupgradeneeded = () => ['registros', 'cores'].forEach(n => { if (!q.result.objectStoreNames.contains(n)) q.result.createObjectStore(n, { keyPath: 'id' }); }); q.onsuccess = () => { q.result.onversionchange = () => q.result.close(); ok(q.result); }; q.onerror = () => no(q.error); });
const opera = (f, loja = 'registros') => new Promise((ok, no) => { if (!banco) return ok(); const t = banco.transaction(loja, 'readwrite'); const q = f(t.objectStore(loja)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
async function carrega() { try { banco = await abre(); regs = await opera(s => s.getAll()) || []; (await opera(s => s.getAll(), 'cores') || []).forEach(c => cores.set(c.id, c.foto)); } catch { banco = null; semBanco = true; } ordena(); }
const ordena = () => regs.sort((a, b) => a.em < b.em ? -1 : 1);
async function guarda(r) { await opera(s => s.put(r)); const i = regs.findIndex(x => x.id === r.id); if (i < 0) regs.push(r); else regs[i] = r; ordena(); }
async function apaga(id) { await opera(s => s.delete(id)); regs = regs.filter(r => r.id !== id); }
const url = r => { if (!r.foto) return ''; const u = urls.get(r.id); if (u && u[0] === r.foto) return u[1]; const n = URL.createObjectURL(r.foto); urls.set(r.id, [r.foto, n]); return n; };
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ── estado da trilha: tudo vem dos registros ── */
const feitas = () => new Set(regs.filter(r => r.aula).map(r => r.aula));
const proxima = f => { for (let i = 1; i <= AULAS.length; i++) if (!f.has(i)) return i; return 0; };
const inicioSemana = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
const naSemana = () => { const i = inicioSemana(); return regs.filter(r => r.aula && new Date(r.em) >= i).length; };
const data = (t, o = { day: 'numeric', month: 'long' }) => new Date(t).toLocaleDateString('pt-BR', o);
const nomeReg = r => r.aula ? AULAS[r.aula - 1].t : (r.titulo || 'Desenho livre');

/* ── avisos e diálogo ── */
let tAviso;
function avisa(txt, acao, fn, ms = 6000) {
  const a = $('#aviso'); a.innerHTML = `<div><span>${esc(txt)}</span>${acao ? `<button type="button">${esc(acao)}</button>` : ''}</div>`;
  if (acao) $('button', a).onclick = () => { a.innerHTML = ''; fn(); };
  clearTimeout(tAviso); if (ms) tAviso = setTimeout(() => a.innerHTML = '', ms);
}
function abreCaixa(html) { caixa.innerHTML = `<div class="den">${html}</div>`; if (!caixa.open) caixa.showModal(); caixa.scrollTop = 0; $$('[data-fecha]', caixa).forEach(b => b.onclick = () => caixa.close()); }
caixa.addEventListener('click', e => { if (e.target === caixa) caixa.close(); });
const confirma = (t, p, sim) => new Promise(ok => { let r = false; abreCaixa(`<h2>${esc(t)}</h2><p>${esc(p)}</p><div class="linha"><button class="b" id="sim">${esc(sim)}</button><button class="b v" data-fecha>Cancelar</button></div>`); $('#sim').onclick = () => { r = true; caixa.close(); }; caixa.addEventListener('close', () => ok(r), { once: true }); });

/* ── salvar arquivo: no app instalado, link; na prévia do Claude, a permissão da página ── */
let baixador = null;
if (window.claude?.use) window.claude.use('downloads').then(d => baixador = d).catch(() => {});
async function salva(blob, nome) {
  if (window.claude?.use) {
    if (!baixador) return avisa('Esta prévia não deixou salvar arquivos. No app instalado funciona.');
    try { await baixador.save({ filename: nome, data: blob }); avisa('Arquivo salvo.'); } catch { avisa('O arquivo não foi salvo.'); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); avisa('Arquivo salvo nos downloads.');
}

/* ── retrato de quem desenha: quadrado de 480 px, só neste aparelho ── */
const ehRetrato = u => typeof u === 'string' && u.length < 900000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u);
const retrato = () => { const u = ls.get('retrato', ''); return ehRetrato(u) ? u : ''; };
/* o retrato é um sol: círculo com 12 raios triangulares. Cada 3 aulas (uma semana) acendem um raio */
const raios = () => Math.floor(feitas().size / 3);
function solSVG(u, n, attr = '') {
  Lapis.semente(5); const P = (a, R) => [80 + Math.cos(a) * R, 80 + Math.sin(a) * R];
  const tri = Array.from({ length: 12 }, (_, i) => { const a = (i / 12 - .25) * 2 * Math.PI, p = [P(a - .2, 55), P(a, i % 2 ? 71 : 77), P(a + .2, 55)]; return `<path d="${Lapis.area(p)}" fill="${i < n ? '#ffc93c' : 'var(--folha)'}" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round"/>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" ${attr}><defs><clipPath id="disco"><circle cx="80" cy="80" r="47"/></clipPath></defs><g class="raios">${tri}</g><circle cx="80" cy="80" r="48" fill="var(--folha)"/>${u ? `<image href="${u}" x="33" y="33" width="94" height="94" preserveAspectRatio="xMidYMid slice" clip-path="url(#disco)"/>` : '<path d="M80 54C88 54 91 61 89 68S84 78 80 78 72 74 71 67 73 54 80 54M58 102C60 88 69 85 80 85S100 88 102 102" fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="4 5"/><text x="80" y="117" text-anchor="middle" font-size="12.5" font-family="Atkinson,sans-serif" fill="var(--ink)">Sua foto</text>'}<path d="${Lapis.elipse(80, 80, 48, 48, 1.7, .9)}" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}
const htmlRetrato = gira => { const u = retrato(), n = raios(); return `<button type="button" class="retrato${gira ? ' gira' : ''}" data-retrato aria-label="${u ? 'Trocar a sua foto' : 'Colocar a sua foto'}. ${n} de 12 raios acesos">${solSVG(u, n, 'aria-hidden="true"')}</button>`; };
const ligaRetrato = () => $$('[data-retrato]').forEach(b => b.onclick = editaRetrato);
function editaRetrato() {
  let img = null, z = 1, px = .5, py = .4;   // zoom e centro do recorte, de 0 a 1
  const atual = retrato();
  abreCaixa(`<div><h2>Sua foto</h2><p>Ela fica no meio do sol. Cada três aulas acendem um raio.</p></div><div class="recorte"><canvas id="rc" width="480" height="480" role="img" aria-label="Enquadramento da foto"></canvas></div>
    <p id="rdica" class="suave" style="text-align:center">${atual ? 'Escolha outra foto para trocar esta.' : 'Escolha uma foto do aparelho ou tire uma agora.'}</p>
    <label class="campo" id="rzl" hidden>Aproximar<input type="range" id="rz" min="1" max="4" step=".01" value="1"></label>
    <div class="linha"><button class="b" id="rok" hidden>Usar esta foto</button><label class="b ${atual ? 'v' : ''}" id="resc"><input class="vis" type="file" id="rf" accept="image/*"><span>Escolher foto</span></label>${atual ? '<button class="lig" id="rtira">Tirar a foto</button>' : ''}<button class="lig" data-fecha>Cancelar</button></div>`);
  const c = $('#rc'), x = c.getContext('2d'); x.fillStyle = '#f9d3d8'; x.fillRect(0, 0, 480, 480);
  if (atual) { const i = new Image(); i.onload = () => { if (!img) x.drawImage(i, 0, 0, 480, 480); }; i.src = atual; }
  const lado = () => Math.min(img.naturalWidth, img.naturalHeight) / z;
  const pinta = () => { const l = lado(), W = img.naturalWidth, H = img.naturalHeight, lim = (v, t) => Math.max(l / 2 / t, Math.min(1 - l / 2 / t, v)); px = lim(px, W); py = lim(py, H); x.fillStyle = '#fff'; x.fillRect(0, 0, 480, 480); x.drawImage(img, px * W - l / 2, py * H - l / 2, l, l, 0, 0, 480, 480); };
  $('#rf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { img = await imagem(await trata(f)); z = 1; px = .5; py = .4; $('#rz').value = 1; pinta(); $('#rzl').hidden = $('#rok').hidden = false; $('#resc').classList.add('v'); $('#resc span').textContent = 'Outra foto'; $('#rdica').textContent = 'Arraste para enquadrar.'; c.style.cursor = 'grab'; }
    catch { $('#rdica').textContent = 'Não consegui abrir essa imagem. Tente uma foto em JPG ou PNG.'; } };
  $('#rz').oninput = e => { z = +e.target.value; pinta(); };
  c.onpointerdown = e => { if (!img) return; try { c.setPointerCapture(e.pointerId); } catch {} let X = e.clientX, Y = e.clientY;
    c.onpointermove = m => { const k = lado() / c.getBoundingClientRect().width; px -= (m.clientX - X) * k / img.naturalWidth; py -= (m.clientY - Y) * k / img.naturalHeight; X = m.clientX; Y = m.clientY; pinta(); }; };
  c.onpointerup = c.onpointercancel = () => c.onpointermove = null;
  $('#rok').onclick = () => { ls.set('retrato', c.toDataURL('image/jpeg', .88)); const ok = !!retrato(); caixa.close(); rota(); avisa(ok ? 'Foto guardada.' : 'Não deu para guardar a foto: o aparelho pode estar sem espaço.'); };
  if (atual) $('#rtira').onclick = () => { ls.set('retrato', ''); caixa.close(); rota(); avisa('Foto retirada.', 'Desfazer', () => { ls.set('retrato', atual); rota(); }, 9000); };
}

/* ── telas ── */
function telaTrilha() {
  const f = feitas(), px = proxima(f), s = naSemana(), n = f.size, nome = ls.get('nome', '');
  const ult = regs.length ? (Date.now() - new Date(regs[regs.length - 1].em)) / 864e5 : 0;
  const recem = ls.get('recem', 0); if (recem) ls.set('recem', 0);
  let h, p;
  if (!px) { h = 'A paisagem está pronta'; p = 'As 36 aulas viraram este desenho. Repita as que quiser ou siga com desenhos livres.'; }
  else if (!n) { h = `${nome ? nome + ', a' : 'A'} folha está em branco`; p = 'Cada aula risca um pedaço desta paisagem. Quinze minutos, lápis e papel.'; }
  else if (recem) { h = 'Mais um traço'; p = `Sua aula riscou ${AULAS[recem - 1].g}. ${s >= 3 ? 'As três da semana estão feitas; daqui em diante é só vontade.' : ''}`; }
  else if (ult > 8) { h = `Que bom te ver${nome ? ', ' + nome : ''}`; p = 'A paisagem ficou guardada do jeito que você deixou.'; }
  else { h = `${nome ? nome + ', ' : ''}${n} de 36 traços`.replace(/^1 de 36 traços/, '1 de 36 traços'); p = s >= 3 ? 'As três da semana estão feitas. Daqui em diante é só vontade.' : `O próximo risca ${AULAS[px - 1].g}.`; }
  const a = px && AULAS[px - 1];
  tela.innerHTML = `<section class="capa"><div class="larg">
    <div class="agora"><div class="quem">${htmlRetrato(recem)}<div><h1>${esc(h)}</h1><p>${esc(p)}</p></div></div>
    ${px ? `<a class="b" href="#aula-${px}">${n ? 'Desenhar' : 'Começar'}: ${esc(a.t)}</a>` : '<button class="b" id="livre">Desenho livre</button>'}</div>
    <div><div class="papel${recem ? ' nova' : ''}">${paisagemSVG(f, px, { rotulo: `Paisagem com ${n} de 36 partes desenhadas` })}</div>
    <div class="legenda"><span>${!n ? 'Em destaque: o seu primeiro traço' : n < 30 ? 'O grafite vem primeiro. A cor acende na última etapa' : n < 36 ? 'A cor está acendendo' : 'Do primeiro morro à luz do sol'}</span>
    <span class="semana">Nesta semana ${[0, 1, 2].map(i => `<i class="${i < s ? 'ok' : ''}"></i>`).join('')} ${Math.min(s, 3)} de 3</span></div></div>
  </div></section>
  <div class="larg etapas">${ETAPAS.map((e, i) => `<section class="etapa"><div><h2>${i + 1}. ${e.t}</h2><p>${e.s}</p><p class="suave">${e.m}</p></div><ol>${AULAS.slice(i * 6, i * 6 + 6).map((x, k) => { const m = i * 6 + k + 1; return `<li><a href="#aula-${m}" class="${m === px ? 'prox' : ''}"><span class="num">${m}</span><span><b>${x.t}</b><small>${x.k}</small></span>${f.has(m) ? '<svg class="feito" viewBox="0 0 48 24" role="img" aria-label="Feita"><path d="M4 16C12 4 18 4 22 13S34 5 44 14" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>' : '<span></span>'}</a></li>`; }).join('')}</ol></section>`).join('')}</div>`;
  ligaRetrato(); const l = $('#livre'); if (l) l.onclick = novoLivre;
}

/* aula */
let aula = null, tique = null, trava = null;
const minSeg = s => { const v = Math.max(0, Math.ceil(s)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
function abreAula(n) {
  const g = ls.get('sessao', null);
  aula = g && g.n === n ? { ...g, fim: 0 } : { n, fase: 0, passo: 0, resta: FASES.map(f => f[1] * 60), nota: '', nivel: null };
  aula.fim = 0; aula.foto = null; telaAula();
}
const lembra = () => { if (aula) ls.set('sessao', { n: aula.n, fase: aula.fase, passo: aula.passo, resta: aula.resta, nota: aula.nota, nivel: aula.nivel }); };
const resta = () => aula.fim ? (aula.fim - Date.now()) / 1000 : aula.resta[aula.fase];
function pausa() { if (aula?.fim) { aula.resta[aula.fase] = Math.max(0, resta()); aula.fim = 0; } clearInterval(tique); trava?.release?.().catch(() => {}); trava = null; lembra(); }
async function corre() {
  if (aula.resta[aula.fase] <= 0) aula.resta[aula.fase] = FASES[aula.fase][1] * 60;
  aula.fim = Date.now() + aula.resta[aula.fase] * 1000; clearInterval(tique); tique = setInterval(bate, 250); bate();
  try { trava = await navigator.wakeLock?.request('screen'); } catch {}
}
function bate() {
  const el = $('#tempo'); if (!el || !aula) return clearInterval(tique);
  const r = resta(); el.textContent = minSeg(r);
  if (aula.fim && r <= 0) { pausa(); aula.resta[aula.fase] = 0; $('#play').textContent = 'Mais um pouco'; $('#dica').textContent = aula.fase === 2 ? 'Tempo. Termine a linha com calma.' : 'Tempo. Siga quando quiser.'; }
}
const quadro = (n, ate, anima) => { const a = AULAS[n - 1]; return `<svg viewBox="0 0 400 250" role="img" aria-label="Demonstração: ${esc(a.passos[ate].t)}">${a.passos.slice(0, ate + 1).map((p, i) => { Lapis.semente(a.volta ? 93 : n * 31 + i); return `<g class="${anima && i === ate ? 'novo' : ''}">${p.f()}</g>`; }).join('')}</svg>`; };
function vaiFase(i) { pausa(); aula.fase = i; lembra(); telaAula(); scrollTo(0, 0); }
function telaAula() {
  const { n, fase } = aula, a = AULAS[n - 1], ult = a.passos.length - 1;
  const rel = `<div class="relogio"><span class="num" id="tempo" role="timer">${minSeg(aula.resta[fase])}</span><button class="b v" id="play">${aula.resta[fase] <= 0 ? 'Mais um pouco' : 'Contar o tempo'}</button><span id="dica" class="suave">Sem pressa: o relógio é só um guia.</span></div>`;
  const prox = `<button class="b" id="segue">${['Ir para a técnica', 'Ir desenhar', 'Guardar o desenho'][fase] || ''}</button>`;
  let corpo;
  if (fase === 0) corpo = `<div class="mesa"><div class="quadro">${quadro(n, ult)}</div><div class="texto"><h2>Aqueça a mão</h2><p class="grande">${a.a}</p>${rel}${prox}</div></div>`;
  if (fase === 1) corpo = `<div class="mesa"><div><div class="quadro">${quadro(n, ult)}</div><section class="teoria"><p>Um pouco de teoria</p><h2>${TEORIA[n - 1][0]}</h2><p>${TEORIA[n - 1][1]}</p></section></div><div class="texto"><h2>${a.k}</h2><p class="grande">${a.e}</p><div class="cuidado"><b>O erro mais comum</b><p>${a.x}</p></div>${rel}${prox}</div></div>`;
  if (fase === 2) corpo = `<div class="mesa"><div class="quadro" id="quadro">${quadro(n, aula.passo, true)}</div><div class="texto"><h2>Agora no papel</h2><ol class="passos" style="margin:0">${a.passos.map((p, i) => `<li><button type="button" data-p="${i}" ${i === aula.passo ? 'aria-current="step"' : ''}><span class="num">${i + 1}</span><span>${p.t}</span></button></li>`).join('')}</ol>${rel}<div class="linha">${aula.passo < ult ? '<button class="b" id="passo">Próximo passo</button>' : prox}</div><p class="suave">${a.volta ? 'Copie a cena inteira, na folha deitada.' : 'Use o exemplo como guia. Se tiver uma vista ou foto, melhor ainda.'}</p></div></div>`;
  if (fase === 3) corpo = `<div class="mesa"><div><div class="foto" id="foto"></div><div class="linha" id="ferr" style="margin-top:10px"></div></div><div class="texto"><h2>${a.q}</h2><label class="campo">Anotação, se quiser<textarea id="nota" rows="3" maxlength="600">${esc(aula.nota)}</textarea></label>${campoNivel(aula.nivel)}<button class="b" id="salvar">Guardar no caderno</button><p class="suave">A foto é opcional. Sem ela, a aula conta do mesmo jeito.</p></div></div>`;
  tela.innerHTML = `<div class="larg aula"><p class="suave">Aula ${n}, etapa ${ETAPAS[Math.ceil(n / 6) - 1].t}</p><h1>${a.t}</h1>
    <div class="fases" role="tablist" aria-label="Partes da aula">${FASES.map((f, i) => `<button role="tab" aria-selected="${i === fase}" data-f="${i}">${f[0]}<small>${f[1]} min</small></button>`).join('')}</div>${corpo}</div>`;
  $$('[data-f]').forEach(b => b.onclick = () => vaiFase(+b.dataset.f));
  if ($('#play')) $('#play').onclick = () => { if (aula.fim) { pausa(); $('#play').textContent = 'Continuar'; } else { corre(); $('#play').textContent = 'Pausar'; $('#dica').textContent = ''; } };
  if ($('#segue')) $('#segue').onclick = () => vaiFase(fase + 1);
  const irPasso = i => { const rodando = aula.fim; if (rodando) aula.resta[2] = resta(); aula.passo = i; telaAula(); if (rodando) { corre(); $('#play').textContent = 'Pausar'; $('#dica').textContent = ''; } lembra(); };
  $$('[data-p]').forEach(b => b.onclick = () => irPasso(+b.dataset.p));
  if ($('#passo')) $('#passo').onclick = () => irPasso(aula.passo + 1);
  if (fase === 3) {
    ligaFoto(aula);
    $('#nota').oninput = e => { aula.nota = e.target.value; lembra(); };
    $$('[name=nivel]').forEach(r => r.onchange = () => { aula.nivel = +r.value; lembra(); });
    $('#salvar').onclick = async e => {
      e.target.disabled = true;
      try {
        const nova = !feitas().has(n);
        await guarda({ id: novoId(), aula: n, em: new Date().toISOString(), nota: aula.nota.trim(), nivel: aula.nivel, foto: aula.foto });
        navigator.storage?.persist?.().catch(() => {});
        const rep = aula.nivel === 0; aula = null; ls.set('sessao', null); if (nova) ls.set('recem', n);
        location.hash = 'trilha'; if (rep) avisa('Anotado. Dá para repetir a aula quando quiser, pela trilha.');
      } catch { e.target.disabled = false; avisa('Não deu para guardar: o aparelho pode estar sem espaço.'); }
    };
  }
}
const campoNivel = v => `<fieldset class="nivel"><legend>Como foi?</legend>${NIVEIS.map((t, i) => `<label><input class="vis" type="radio" name="nivel" value="${i}" ${v === i ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>`;

/* ── foto: reduz, gira e clareia o papel ── */
const imagem = b => new Promise((ok, no) => { const u = URL.createObjectURL(b), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u; });
async function trata(blob, giro = 0, realca = false) {
  const i = await imagem(blob), k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight));
  const w = Math.round(i.naturalWidth * k), h = Math.round(i.naturalHeight * k), c = document.createElement('canvas'), v = giro % 2;
  c.width = v ? h : w; c.height = v ? w : h; const x = c.getContext('2d', { willReadFrequently: realca });
  x.translate(c.width / 2, c.height / 2); x.rotate(giro * Math.PI / 2); x.drawImage(i, -w / 2, -h / 2, w, h);
  if (realca) {   // papel cinza volta a ser branco e o grafite volta a ser escuro
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let z = 0; z < 3; z++) {   // canal por canal, para tirar também o amarelado da lâmpada
      const H = new Uint32Array(256); let t = 0, a = 0, b = 255, s = 0;
      for (let q = z; q < p.length; q += 16) { H[p[q]]++; t++; }
      while (a < 255 && (s += H[a]) < t * .01) a++; s = 0; while (b > 0 && (s += H[b]) < t * .3) b--;
      if (b - a > 25) { const m = 250 / (b - a); for (let q = z; q < p.length; q += 4) p[q] = (p[q] - a) * m; }
    }
    x.putImageData(d, 0, 0);
  }
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), 'image/jpeg', .85));
}
function ligaFoto(alvo) {
  const cx = $('#foto'), fe = $('#ferr'); let orig = alvo.orig || null, giro = alvo.giro || 0, real = alvo.real || false;
  const escolhe = async e => { const f = e.target.files[0]; if (!f) return; try { orig = await trata(f); giro = 0; real = false; await aplica(); } catch { avisa('Não consegui abrir essa imagem. Tente uma foto em JPG ou PNG.'); } };
  const aplica = async () => { alvo.foto = giro || real ? await trata(orig, giro, real) : orig; Object.assign(alvo, { orig, giro, real }); mostra(); };
  const mostra = () => {
    if (!alvo.foto) { cx.innerHTML = '<label><input class="vis" type="file" accept="image/*"><span class="b">Fotografar o desenho</span><span>Luz de janela, de cima, sem a sombra da mão</span></label>'; fe.innerHTML = ''; }
    else { const u = URL.createObjectURL(alvo.foto); cx.innerHTML = `<img alt="Foto do seu desenho" src="${u}">`; $('img', cx).onload = () => URL.revokeObjectURL(u);
      fe.innerHTML = `<div class="chips"><button type="button" id="gira">Girar</button><button type="button" id="real" aria-pressed="${real}">Clarear o papel</button></div><label class="lig"><input class="vis" type="file" accept="image/*">Trocar a foto</label>`;
      $('#gira').onclick = () => { giro = (giro + 1) % 4; aplica(); }; $('#real').onclick = () => { real = !real; aplica(); }; }
    $$('input[type=file]', cx.parentElement).forEach(i => i.onchange = escolhe);
  };
  mostra();
}

/* caderno */
function telaCaderno() {
  const fotos = regs.filter(r => r.foto && r.tipo !== 'cor'), op = s => fotos.map(r => `<option value="${r.id}" ${r.id === s ? 'selected' : ''}>${esc(nomeReg(r))}, ${data(r.em, { day: '2-digit', month: '2-digit', year: '2-digit' })}</option>`).join('');
  const volta = fotos.filter(r => r.aula && AULAS[r.aula - 1].volta), par = volta.length > 1 ? volta : fotos;
  tela.innerHTML = `<div class="larg pag"><div class="linha" style="justify-content:space-between"><h1>Caderno</h1><button class="b v" id="livre">Guardar desenho livre</button></div>
    ${!regs.length ? `<div class="vazio"><h2>Nenhum desenho ainda</h2><p>No fim de cada aula, fotografe a folha. Ela vem para cá, com a data e a sua anotação.</p><a class="b" href="#aula-1">Fazer a primeira aula</a></div>` : ''}
    ${fotos.length > 1 ? `<section><h2>Antes e depois</h2><div class="doisel"><label class="campo">Antes<select id="ca">${op(par[0].id)}</select></label><label class="campo">Depois<select id="cb">${op(par[par.length - 1].id)}</select></label></div><div class="compara" id="comp"></div><input type="range" id="faixa" min="0" max="100" value="50" aria-label="Quanto mostrar de cada desenho"></section>` : ''}
    ${regs.length ? `<section><h2>Todos os desenhos</h2><div class="grade">${[...regs].reverse().map(r => `<button data-r="${r.id}">${r.foto ? `<img loading="lazy" alt="" src="${url(r)}">` : '<span class="sem">Sem foto</span>'}<b>${esc(nomeReg(r))}</b><span class="suave">${data(r.em)}</span></button>`).join('')}</div></section>` : ''}</div>`;
  $('#livre').onclick = novoLivre; $$('[data-r]').forEach(b => b.onclick = () => abreRegistro(b.dataset.r));
  if ($('#comp')) {
    const c = $('#comp'), acha = i => fotos.find(r => r.id === i);
    const pinta = () => c.innerHTML = `<img alt="Depois" src="${url(acha($('#cb').value))}"><img class="cima" alt="Antes" src="${url(acha($('#ca').value))}"><i></i>`;
    const poe = v => { c.style.setProperty('--c', v + '%'); $('#faixa').value = v; };
    $('#ca').onchange = $('#cb').onchange = pinta; $('#faixa').oninput = e => poe(e.target.value);
    const mv = e => { const b = c.getBoundingClientRect(); poe(Math.max(0, Math.min(100, (e.clientX - b.left) / b.width * 100))); };
    c.onpointerdown = e => { try { c.setPointerCapture(e.pointerId); } catch {} mv(e); c.onpointermove = mv; }; c.onpointerup = c.onpointercancel = () => c.onpointermove = null; pinta();
  }
}
function abreRegistro(id) {
  const r = regs.find(x => x.id === id); if (!r) return;
  abreCaixa(`<div><h2>${esc(nomeReg(r))}</h2><p class="suave">${data(r.em, { day: 'numeric', month: 'long', year: 'numeric' })}${r.nivel != null ? '. ' + NIVEIS[r.nivel] : ''}</p></div>
    ${r.foto ? `<div class="olho" id="olho"><img alt="Foto do desenho" src="${url(r)}"><span class="tercos"></span><span class="prumo"></span></div>
    <div><p id="exp" class="suave" style="min-height:3em">Quatro jeitos de olhar o próprio desenho com outros olhos.</p><div class="chips">${[['espelho', 'Espelho'], ['semi', 'Olhos semicerrados'], ['grade3', 'Terços'], ['nivelar', 'Horizonte']].map(([k, t]) => `<button type="button" aria-pressed="false" data-o="${k}">${t}</button>`).join('')}</div></div>` : ''}
    <label class="campo">Anotação<textarea id="rn" rows="2" maxlength="600">${esc(r.nota)}</textarea></label>
    <div class="linha"><button class="b" data-fecha>Fechar</button>${r.aula ? `<a class="b v" href="#aula-${r.aula}">Repetir a aula</a>` : ''}<button class="lig" id="exc">Excluir</button></div>`);
  const EXP = { espelho: 'Invertido, o desenho parece de outra pessoa. O que está torto salta aos olhos.', semi: 'Sem detalhe, sobram as manchas. Dá para separar claro, médio e escuro?', grade3: 'O assunto está perto de um dos quatro cruzamentos?', nivelar: 'Arraste a linha até o seu horizonte. Ele está mesmo reto?' };
  $$('[data-o]', caixa).forEach(b => b.onclick = () => { const on = $('#olho').classList.toggle(b.dataset.o); b.setAttribute('aria-pressed', on); $('#exp').textContent = on ? EXP[b.dataset.o] : ''; });
  const pr = $('.prumo', caixa); if (pr) { const mv = e => { const q = pr.getBoundingClientRect(); pr.style.setProperty('--y', Math.max(0, Math.min(99, (e.clientY - q.top) / q.height * 100)) + '%'); }; pr.onpointerdown = e => { try { pr.setPointerCapture(e.pointerId); } catch {} mv(e); pr.onpointermove = mv; }; pr.onpointerup = pr.onpointercancel = () => pr.onpointermove = null; }
  $('#rn').onchange = async e => { r.nota = e.target.value.trim(); await guarda(r); };
  const a = $('a', caixa); if (a) a.onclick = () => caixa.close();
  $('#exc').onclick = async () => { await apaga(id); caixa.close(); rota(); avisa(r.aula && !feitas().has(r.aula) ? 'Desenho excluído. O traço dele saiu da paisagem.' : 'Desenho excluído.', 'Desfazer', async () => { await guarda(r); rota(); }, 9000); };
}
function novoLivre() {
  const alvo = {}; let i = Math.floor(Math.random() * LIVRES.length);
  abreCaixa(`<h2>Desenho livre</h2><p>Sem aula e sem relógio. Uma ideia, se quiser: <b id="ideia">${LIVRES[i]}</b>.</p><button class="lig" id="outra" style="justify-self:start">Outra ideia</button>
    <div><div class="foto" id="foto"></div><div class="linha" id="ferr" style="margin-top:10px"></div></div><label class="campo">Nome do desenho<input type="text" id="lt" maxlength="60"></label><label class="campo">Anotação, se quiser<textarea id="ln" rows="2" maxlength="600"></textarea></label>
    <div class="linha"><button class="b" id="ls">Guardar no caderno</button><button class="b v" data-fecha>Cancelar</button></div>`);
  ligaFoto(alvo); $('#outra').onclick = () => { i = (i + 1) % LIVRES.length; $('#ideia').textContent = LIVRES[i]; };
  $('#ls').onclick = async () => { if (!alvo.foto) return avisa('Fotografe o desenho antes de guardar.'); try { await guarda({ id: novoId(), aula: 0, titulo: $('#lt').value.trim(), em: new Date().toISOString(), nota: $('#ln').value.trim(), nivel: null, foto: alvo.foto }); caixa.close(); location.hash = 'caderno'; rota(); avisa('Desenho guardado.'); } catch { avisa('Não deu para guardar: o aparelho pode estar sem espaço.'); } };
}

/* materiais e ajustes */
function telaMateriais() {
  const t = ls.get('tenho', []), falta = MATERIAIS.filter(m => !t.includes(m.id)).length;
  tela.innerHTML = `<div class="larg pag"><div><h1>Materiais</h1><p style="max-width:58ch;margin-top:10px">Dá para começar hoje com qualquer lápis e qualquer papel. Quando for comprar, esta lista atende às 36 aulas. Linhas escolares ou técnicas de marcas como Faber-Castell e Staedtler já servem bem.</p></div>
    <section><h2 id="falta">${falta ? `Falta${falta > 1 ? 'm' : ''} ${falta}` : 'Tudo em casa'}</h2><ul class="lista">${MATERIAIS.map(m => `<li><label><input type="checkbox" value="${m.id}" ${t.includes(m.id) ? 'checked' : ''}><span><b>${m.t}</b><span class="suave">${m.p}</span></span><span>${m.q}</span></label></li>`).join('')}</ul></section>
    <section><h2>O que dá para deixar na loja</h2><p style="max-width:62ch">Estojo com 24 lápis, esfuminho e régua. Três graduações cobrem do branco ao escuro, a hachura dispensa esfumar, e a mão precisa aprender a reta sozinha.</p></section></div>`;
  $$('.lista input').forEach(c => c.onchange = () => { ls.set('tenho', $$('.lista input:checked').map(x => x.value)); const n = $$('.lista input:not(:checked)').length; $('#falta').textContent = n ? `Falta${n > 1 ? 'm' : ''} ${n}` : 'Tudo em casa'; });
}
function telaAjustes() {
  const luz = document.documentElement.dataset.luz, L = [['aurora', 'Aurora', '#f4b3bd', '#fff'], ['dia', 'Céu aberto', '#8fcdf0', '#fff'], ['noite', 'Noite', '#3a3447', '#211f28']];
  tela.innerHTML = `<div class="larg pag"><h1>Ajustes</h1>
    <section><h2>Luz da mesa</h2><div class="luzes">${L.map(l => `<button data-l="${l[0]}" aria-pressed="${l[0] === luz}"><i style="background:${l[2]};--p:${l[3]}"></i>${l[1]}</button>`).join('')}</div></section>
    <section><h2>Quem desenha</h2><div class="quem">${htmlRetrato()}<label class="campo" style="flex:0 1 320px">Como quer ser chamada<input type="text" id="nome" maxlength="24" value="${esc(ls.get('nome', ''))}" autocomplete="off"></label></div></section>
    <section><h2>Pôster da evolução</h2><p style="max-width:60ch;margin-bottom:12px">Uma imagem com a paisagem do momento, os números e o seu primeiro e último desenho, para imprimir ou mandar para alguém.</p><button class="b" id="poster">Gerar pôster em PNG</button></section>
    <section><h2>Cópia de segurança</h2><p style="max-width:60ch;margin-bottom:12px">Os desenhos ficam só neste aparelho. Guarde uma cópia de vez em quando, principalmente antes de trocar de tablet ou limpar o navegador.</p><div class="linha"><button class="b" id="exporta">Salvar cópia</button><label class="b v"><input class="vis" type="file" id="importa" accept=".json,application/json">Restaurar cópia</label></div></section></div>`;
  $$('[data-l]').forEach(b => b.onclick = () => { document.documentElement.dataset.luz = b.dataset.l; try { localStorage.setItem('riscobom.luz', b.dataset.l); } catch {} corBarra(); $$('[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  ligaRetrato(); $('#nome').oninput = e => ls.set('nome', e.target.value.trim());
  $('#poster').onclick = async e => { e.target.disabled = true; try { await salva(await poster(), 'risco-bom-evolucao.png'); } catch { avisa('Não consegui montar o pôster.'); } e.target.disabled = false; };
  $('#exporta').onclick = async () => salva(new Blob([JSON.stringify(await copia())], { type: 'application/json' }), `risco-bom-${new Date().toLocaleDateString('sv')}.json`);
  $('#importa').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) restaura(await f.text()); };
}
const corBarra = () => { const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--campo').trim(); };
const paraTexto = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
const paraBlob = u => { const [c, d] = u.split(','), s = atob(d), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: c.slice(5).split(';')[0] }); };
const copia = async () => ({ cores: Object.fromEntries(await Promise.all([...cores].map(async ([k, b]) => [k, await paraTexto(b)]))), app: 'risco-bom', versao: VERSAO, em: new Date().toISOString(), nome: ls.get('nome', ''), retrato: retrato(), tenho: ls.get('tenho', []), registros: await Promise.all(regs.map(async r => ({ ...r, foto: r.foto ? await paraTexto(r.foto) : null }))) });
function valida(t) {
  const d = JSON.parse(t); if (d.app !== 'risco-bom' || d.versao > VERSAO || !Array.isArray(d.registros)) throw 0;
  const vistos = new Set();
  d.registros = d.registros.map(r => {
    if (typeof r.id !== 'string' || !/^[a-z0-9]{1,40}$/.test(r.id) || vistos.has(r.id) || !Number.isInteger(r.aula) || r.aula < 0 || r.aula > 36 || isNaN(new Date(r.em))) throw 0;
    if (r.foto != null && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.foto)) throw 0; vistos.add(r.id);
    return { id: r.id, aula: r.aula, titulo: String(r.titulo || '').slice(0, 60), em: new Date(r.em).toISOString(), nota: String(r.nota || '').slice(0, 600), nivel: [0, 1, 2].includes(r.nivel) ? r.nivel : null, foto: r.foto ? paraBlob(r.foto) : null, ...(r.tipo === 'cor' ? { tipo: 'cor' } : {}) };
  });
  const c = d.cores && typeof d.cores === 'object' ? d.cores : {}; d.cores = FOLHAS.filter(f => typeof c[f.id] === 'string').map(f => { if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(c[f.id])) throw 0; return { id: f.id, foto: paraBlob(c[f.id]) }; });
  return d;
}
async function restaura(txt) {
  let d; try { d = valida(txt); } catch { return avisa('Este arquivo não é uma cópia do Risco Bom ou está danificado. Nada foi alterado.'); }
  const n = d.registros.length;
  if (!await confirma('Substituir o caderno?', `A cópia de ${data(d.em)} tem ${n} ${n === 1 ? 'desenho' : 'desenhos'}. Ela entra no lugar do que está aqui (${regs.length}).`, 'Substituir')) return;
  try { await opera(s => { s.clear(); d.registros.forEach(r => s.put(r)); }); await opera(s => { s.clear(); d.cores.forEach(c => s.put(c)); }, 'cores'); cores = new Map(d.cores.map(c => [c.id, c.foto])); regs = d.registros; ordena(); ls.set('nome', String(d.nome || '').slice(0, 24)); ls.set('retrato', ehRetrato(d.retrato) ? d.retrato : ''); ls.set('tenho', MATERIAIS.map(m => m.id).filter(i => (d.tenho || []).includes?.(i))); rota(); avisa('Cópia restaurada.'); } catch { avisa('Não coube no aparelho. O caderno continua como estava.'); }
}

/* ── pôster PNG 1200 x 1500 ── */
async function poster() {
  await Promise.all([document.fonts.load('700 80px Shantell'), document.fonts.load('400 30px Atkinson')]).catch(() => {});
  const W = 1200, H = 1500, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), f = feitas(), nome = ls.get('nome', '');
  x.fillStyle = '#f4b3bd'; x.fillRect(0, 0, W, H); x.fillStyle = '#2b2c33';
  x.font = '700 74px Shantell'; x.fillText(f.size === 36 ? 'Paisagem completa' : `${f.size} de 36 traços`, 60, 122);
  const ini = regs[0], fim = regs[regs.length - 1]; x.font = '400 30px Atkinson';
  x.fillText([nome, ini ? (data(ini.em) === data(fim.em) ? data(ini.em) : `de ${data(ini.em)} a ${data(fim.em, { day: 'numeric', month: 'long', year: 'numeric' })}`) : 'a folha está em branco'].filter(Boolean).join(', '), 60, 174);
  if (retrato()) x.drawImage(await imagem(new Blob([solSVG(retrato(), raios(), `width="640" height="640" style="${FOLHA_CLARA}"`)], { type: 'image/svg+xml' })), 950, 8, 198, 198);
  x.fillStyle = '#fff'; x.fillRect(60, 214, 1080, 590);
  const svg = paisagemSVG(f, 0, { limpa: true, attr: `width="1200" height="640" style="${FOLHA_CLARA}"` });
  x.drawImage(await imagem(new Blob([svg], { type: 'image/svg+xml' })), 72, 226, 1056, 563);
  const fotos = regs.filter(r => r.foto && r.tipo !== 'cor'), v = fotos.filter(r => r.aula && AULAS[r.aula - 1].volta), par = v.length > 1 ? v : fotos;
  const cola = async (r, X, leg) => { const i = await imagem(r.foto), w = 525, h = 394, k = Math.max(w / i.naturalWidth, h / i.naturalHeight), sw = w / k, sh = h / k; x.drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) / 2, sw, sh, X, 846, w, h); x.fillStyle = '#2b2c33'; x.font = '700 28px Atkinson'; x.fillText(`${leg}, ${data(r.em)}`, X, 1284); };
  if (par.length) await cola(par[0], 60, par.length > 1 ? 'Primeiro' : 'Desenho');
  if (par.length > 1) await cola(par[par.length - 1], 615, 'Mais recente');
  const y = par.length ? 1400 : 960; x.fillStyle = '#2b2c33';
  [[regs.filter(r => r.aula).length * 15, 'minutos de aula'], [fotos.length, fotos.length === 1 ? 'desenho no caderno' : 'desenhos no caderno'], [new Set([...f].map(n => Math.ceil(n / 6))).size, 'de 6 etapas visitadas']].forEach(([n, t], i) => { x.font = '700 60px Shantell'; x.fillText(n, 60 + i * 370, y); x.font = '400 26px Atkinson'; x.fillText(t, 60 + i * 370, y + 40); });
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), 'image/png'));
}

/* ── rotas ── */
function rota() {
  pausa(); const h = location.hash.slice(1) || 'trilha', m = h.match(/^aula-(\d+)$/), n = m && +m[1], f = FOLHAS.find(x => h === 'colorir-' + x.id); fechaPintura();
  $$('nav a').forEach(a => a.getAttribute('href') === '#' + (n ? 'trilha' : f ? 'colorir' : h) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (n >= 1 && n <= 36) abreAula(n); else if (f) { aula = null; telaPintura(f); } else { aula = null; ({ caderno: telaCaderno, colorir: telaColorir, materiais: telaMateriais, ajustes: telaAjustes }[h] || telaTrilha)(); }
}
addEventListener('hashchange', () => { if (caixa.open) caixa.close(); rota(); scrollTo(0, 0); tela.focus({ preventScroll: true }); });
addEventListener('pagehide', () => { if (aula) pausa(); guardaPintura(); });
document.addEventListener('visibilitychange', async () => { if (document.hidden) guardaPintura(); if (!document.hidden && aula?.fim) { bate(); try { trava = await navigator.wakeLock?.request('screen'); } catch {} } });

(async () => {
  await carrega(); corBarra(); rota();
  if (semBanco) avisa('Este navegador não deixou guardar dados. Os desenhos somem ao fechar.', '', null, 0);
  if ('serviceWorker' in navigator && $('link[rel=manifest]') && /^https?:$/.test(location.protocol)) {
    try {
      const r = await navigator.serviceWorker.register('sw.js'); let pediu = false;
      const oferece = w => avisa('Nova versão disponível', 'Atualizar', () => { pediu = true; w.postMessage('troca'); }, 0);
      if (r.waiting && navigator.serviceWorker.controller) oferece(r.waiting);
      r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) oferece(w); }); });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (pediu) location.reload(); });
    } catch {}
  }
})();
