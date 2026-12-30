'use strict';
/* Aba Colorir. A tinta fica num quadro de pixels e o contorno, em cima, é vetor.
   Balde: pinta a área fechada. Lápis: pinta sem sair da área onde o toque começou. */
const ESTOJO = [['Azul-claro', '#a9d8f0'], ['Azul-céu', '#5fb0e0'], ['Azul-mar', '#2673b8'], ['Azul-noite', '#27407e'], ['Turquesa', '#3bb5b0'], ['Lilás', '#a99bd6'],
  ['Verde-limão', '#bcd65a'], ['Verde-folha', '#6fb04a'], ['Verde-mata', '#2f7d46'], ['Verde-oliva', '#8b8f3c'], ['Amarelo', '#fbd446'], ['Ocre', '#dca23c'],
  ['Laranja', '#f58b3c'], ['Vermelho', '#d93f3c'], ['Vinho', '#8f2a45'], ['Rosa', '#f297b4'], ['Rosa-forte', '#dd4d86'], ['Roxo', '#7a4a9e'],
  ['Areia', '#f1dcb0'], ['Barro', '#cf9468'], ['Marrom', '#7d5136'], ['Cinza-claro', '#c9c9d1'], ['Cinza', '#82838f'], ['Preto', '#33333b']];
let pint = null;

function telaColorir() {
  tela.innerHTML = `<div class="larg pag"><div><h1>Colorir</h1><p style="max-width:60ch;margin-top:10px">Seis paisagens em branco. Pinte aqui na tela ou baixe a folha para imprimir e usar lápis de cor de verdade.</p></div>
    <div class="folhas">${FOLHAS.map(f => `<a href="#colorir-${f.id}"><span class="mini" data-m="${f.id}"></span><b>${f.t}</b><span class="suave">${cores.has(f.id) ? 'Continuar pintura' : 'Em branco'}</span></a>`).join('')}</div></div>`;
  // monta uma folha por quadro, para a tela abrir sem travar
  const fila = [...FOLHAS]; const passo = () => { const f = fila.shift(), el = f && $(`[data-m="${f.id}"]`); if (!el) return; const i = new Image(); i.alt = ''; i.src = linhaURL(f); if (cores.has(f.id)) { const p = new Image(), u = URL.createObjectURL(cores.get(f.id)); p.alt = ''; p.onload = () => URL.revokeObjectURL(u); p.src = u; el.append(p); } el.append(i); requestAnimationFrame(passo); }; passo();
}
// contorno como imagem: os "miolos" das formas precisam esconder o que está atrás, e só o traço fica visível
const linhas = new Map();
const linhaURL = f => { if (!linhas.has(f.id)) linhas.set(f.id, URL.createObjectURL(new Blob([folhaSVG(f, `width="${CW}" height="${CH}" style="--ink:#2b2c33;--folha:#fff"`)], { type: 'image/svg+xml' }))); return linhas.get(f.id); };

function telaPintura(f) {
  tela.innerHTML = `<div class="larg pintar"><a class="lig" href="#colorir">Todas as folhas</a><h1>${f.t}</h1><div class="atelie">
    <div><div class="vidro" id="vidro"><div class="plano" id="plano"><canvas id="tinta" width="${CW}" height="${CH}" role="img" aria-label="Folha para colorir: ${f.t}"></canvas><img id="risco" alt="" style="mix-blend-mode:multiply"></div></div>
    <p class="suave" style="margin-top:10px">${f.dica}</p></div>
    <div class="ferr"><div class="modos" role="group" aria-label="Ferramenta">${[['balde', 'Balde'], ['lapis', 'Lápis'], ['borracha', 'Borracha']].map(([k, t]) => `<button data-modo="${k}">${t}</button>`).join('')}</div>
      <div class="estojo" role="group" aria-label="Cores">${ESTOJO.map((c, i) => `<button data-cor="${i}" style="--c:${c[1]}" aria-label="${c[0]}" title="${c[0]}"></button>`).join('')}</div>
      <label class="campo" id="grossura">Ponta do lápis<input type="range" id="ponta" min="6" max="46" value="20"></label>
      <div class="acoes"><button id="volta">Desfazer</button><button id="refaz">Refazer</button><button id="mais">Aproximar</button><button id="inteira">Ver inteira</button><button class="b" id="pcad">Guardar no caderno</button><button id="pimg">Salvar pintura</button><button id="pbranco">Folha para imprimir</button><button id="limpa" style="grid-column:1/-1">Limpar a folha</button></div>
      <p class="suave" style="font-size:15px">Dois dedos aproximam e movem a folha.</p></div></div></div>`;
  const cv = $('#tinta'), x = cv.getContext('2d', { willReadFrequently: true }), N = CW * CH;
  const p = pint = { f, cv, x, pronto: false, mudou: false, tempo: 0, modo: ls.get('modo', 'balde'), cor: ls.get('cor', 7), ponta: 20, antes: [], depois: [], z: 1, tx: 0, ty: 0 };
  x.fillStyle = '#fff'; x.fillRect(0, 0, CW, CH);
  $('#risco').src = linhaURL(f);
  (async () => {
    if (cores.has(f.id)) try { x.drawImage(await imagem(cores.get(f.id)), 0, 0); } catch {}
    const c = document.createElement('canvas'); c.width = CW; c.height = CH; const y = c.getContext('2d', { willReadFrequently: true }); y.fillStyle = '#fff'; y.fillRect(0, 0, CW, CH); const im = new Image(); im.src = linhaURL(f); await im.decode().catch(() => {}); y.drawImage(im, 0, 0, CW, CH);
    if (pint !== p) return; const d = y.getImageData(0, 0, CW, CH).data; p.muro = new Uint8Array(N); for (let i = 0; i < N; i++) p.muro[i] = d[i * 4] < 178 ? 1 : 0;
    p.d = x.getImageData(0, 0, CW, CH); p.pronto = true;
  })();
  // grão do papel: riscos inclinados e poros
  if (!telaPintura.grao) { const g = telaPintura.grao = new Float32Array(256 * 256); for (let b = 0; b < 256; b++) for (let a = 0; a < 256; a++) g[b * 256 + a] = .5 + .5 * Math.sin((a + b) * Math.PI / 4 + Math.sin(b * Math.PI / 64) * 1.6) * .55 + (Math.random() - .5) * .75; }
  const grao = telaPintura.grao, G = (a, b) => Math.max(0, Math.min(1, grao[(b & 255) * 256 + (a & 255)]));
  const rgb = () => { const h = ESTOJO[p.cor][1]; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); };

  // área fechada a partir de um ponto, com dois pixels por baixo do traço
  const area1 = (sx, sy) => {
    let i0 = sy * CW + sx; const m = new Uint8Array(N), W = p.muro;
    if (W[i0]) { let ok = 0; for (let R = 1; R < 7 && !ok; R++) for (let b = -R; b <= R && !ok; b++) for (let a = -R; a <= R; a++) { const X = sx + a, Y = sy + b; if (X >= 0 && Y >= 0 && X < CW && Y < CH && !W[Y * CW + X]) { i0 = Y * CW + X; ok = 1; break; } } if (!ok) return null; }
    const pilha = [i0]; m[i0] = 1; let x0 = CW, x1 = 0, y0 = CH, y1 = 0;
    while (pilha.length) { const i = pilha.pop(), Y = i / CW | 0; let a = i, b = i; const ini = Y * CW, fim = ini + CW - 1; while (a > ini && !W[a - 1] && !m[a - 1]) m[--a] = 1; while (b < fim && !W[b + 1] && !m[b + 1]) m[++b] = 1;
      x0 = Math.min(x0, a - ini); x1 = Math.max(x1, b - ini); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      for (const s of [-CW, CW]) { if (s < 0 ? Y === 0 : Y === CH - 1) continue; let dentro = false; for (let k = a + s; k <= b + s; k++) { if (!W[k] && !m[k]) { if (!dentro) { m[k] = 1; pilha.push(k); dentro = true; } } else dentro = false; } } }
    for (let v = 0; v < 2; v++) { x0 = Math.max(1, x0 - 1); y0 = Math.max(1, y0 - 1); x1 = Math.min(CW - 2, x1 + 1); y1 = Math.min(CH - 2, y1 + 1); const nv = []; for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const i = Y * CW + X; if (!m[i] && W[i] && (m[i - 1] || m[i + 1] || m[i - CW] || m[i + CW])) nv.push(i); } nv.forEach(i => m[i] = 1); }
    return { m, x0: Math.max(0, x0 - 1), y0: Math.max(0, y0 - 1), x1: Math.min(CW - 1, x1 + 1), y1: Math.min(CH - 1, y1 + 1) };
  };
  const pinta = (x0, y0, x1, y1) => { if (x1 >= x0 && y1 >= y0) x.putImageData(p.d, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1); };
  const recorte = (d, x0, y0, x1, y1) => { const w = x1 - x0 + 1, h = y1 - y0 + 1, o = new Uint8ClampedArray(w * h * 4); for (let b = 0; b < h; b++) { const i = ((y0 + b) * CW + x0) * 4; o.set(d.subarray(i, i + w * 4), b * w * 4); } return { x0, y0, x1, y1, o }; };
  const devolve = q => { const w = q.x1 - q.x0 + 1, agora = recorte(p.d.data, q.x0, q.y0, q.x1, q.y1); for (let b = 0; b <= q.y1 - q.y0; b++) p.d.data.set(q.o.subarray(b * w * 4, (b + 1) * w * 4), ((q.y0 + b) * CW + q.x0) * 4); pinta(q.x0, q.y0, q.x1, q.y1); return agora; };
  const botoes = () => { $('#volta').disabled = !p.antes.length; $('#refaz').disabled = !p.depois.length; };
  const feito = q => { p.antes.push(q); if (p.antes.length > 24) p.antes.shift(); p.depois = []; botoes(); suja(); };
  const suja = () => { p.mudou = true; clearTimeout(p.tempo); p.tempo = setTimeout(guardaPintura, 900); };

  const balde = (a, b) => { const q = area1(a, b); if (!q) return; const v = recorte(p.d.data, q.x0, q.y0, q.x1, q.y1), c = p.modo === 'borracha' ? [255, 255, 255] : rgb(), d = p.d.data, liso = p.modo === 'borracha';
    for (let Y = q.y0; Y <= q.y1; Y++) for (let X = q.x0; X <= q.x1; X++) { const i = Y * CW + X; if (!q.m[i]) continue; const k = liso ? 1 : .7 + .3 * G(X, Y), z = i * 4; for (let n = 0; n < 3; n++) d[z + n] = 255 + (c[n] - 255) * k; }
    pinta(q.x0, q.y0, q.x1, q.y1); feito(v); };
  // traço: cada passada soma uma camada, como no papel
  let tr = null;
  const comeca = (a, b, pr) => { const q = area1(a, b); if (!q) return; tr = { q, base: new Uint8ClampedArray(p.d.data), cob: new Float32Array(N), c: rgb(), x: a, y: b, x0: CW, y0: CH, x1: 0, y1: 0 }; carimba(a, b, pr); };
  const carimba = (cx, cy, pr = .5) => { const R = p.ponta * (p.modo === 'borracha' ? 1 : .6 + pr * .8), q = tr.q, d = p.d.data, X0 = Math.max(q.x0, Math.floor(cx - R)), X1 = Math.min(q.x1, Math.ceil(cx + R)), Y0 = Math.max(q.y0, Math.floor(cy - R)), Y1 = Math.min(q.y1, Math.ceil(cy + R)), ap = p.modo === 'borracha';
    for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) { const i = Y * CW + X; if (!q.m[i]) continue; const t = Math.hypot(X - cx, Y - cy) / R; if (t >= 1) continue; const k = ap ? Math.min(1, (1 - t) * 4) : Math.min(1, (1 - t) * 2.2) * (.12 + .62 * G(X, Y)); if (k <= tr.cob[i]) continue; tr.cob[i] = k; const z = i * 4; for (let n = 0; n < 3; n++) { const w = tr.base[z + n]; d[z + n] = w + ((ap ? 255 : tr.c[n]) - w) * k; } }
    if (X1 < X0 || Y1 < Y0) return; tr.x0 = Math.min(tr.x0, X0); tr.y0 = Math.min(tr.y0, Y0); tr.x1 = Math.max(tr.x1, X1); tr.y1 = Math.max(tr.y1, Y1); pinta(X0, Y0, X1, Y1); };
  const segue = (a, b, pr) => { const L = Math.hypot(a - tr.x, b - tr.y), n = Math.max(1, Math.ceil(L / Math.max(2, p.ponta * .3))); for (let i = 1; i <= n; i++) carimba(tr.x + (a - tr.x) * i / n, tr.y + (b - tr.y) * i / n, pr); tr.x = a; tr.y = b; };
  const termina = () => { if (!tr) return; const t = tr; tr = null; if (t.x1 >= t.x0) feito(recorte(t.base, t.x0, t.y0, t.x1, t.y1)); };
  const cancela = () => { if (!tr) return; const t = tr; tr = null; if (t.x1 >= t.x0) devolve(recorte(t.base, t.x0, t.y0, t.x1, t.y1)); };

  // toque, caneta e zoom
  const vd = $('#vidro'), pl = $('#plano'), dedos = new Map(); let pin = null, toque = null;
  const poe = () => { const w = vd.clientWidth, h = vd.clientHeight; p.z = Math.max(1, Math.min(6, p.z)); p.tx = Math.min(0, Math.max(w - w * p.z, p.tx)); p.ty = Math.min(0, Math.max(h - h * p.z, p.ty)); pl.style.transform = `translate(${p.tx}px,${p.ty}px) scale(${p.z})`; };
  const amplia = (k, cx = vd.clientWidth / 2, cy = vd.clientHeight / 2) => { const z = Math.max(1, Math.min(6, p.z * k)); p.tx = cx - (cx - p.tx) * z / p.z; p.ty = cy - (cy - p.ty) * z / p.z; p.z = z; poe(); };
  const ponto = e => { const b = vd.getBoundingClientRect(), k = CW / b.width; return [Math.max(0, Math.min(CW - 1, Math.round((e.clientX - b.left - p.tx) / p.z * k))), Math.max(0, Math.min(CH - 1, Math.round((e.clientY - b.top - p.ty) / p.z * k)))]; };
  const par = () => { const [a, b] = [...dedos.values()], q = vd.getBoundingClientRect(); return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2 - q.left, y: (a[1] + b[1]) / 2 - q.top }; };
  vd.onpointerdown = e => { if (!p.pronto || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); try { vd.setPointerCapture(e.pointerId); } catch {} dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) { cancela(); toque = null; pin = par(); return; } if (dedos.size > 2) return;
    toque = [e.clientX, e.clientY]; if (p.modo !== 'balde') comeca(...ponto(e), e.pointerType === 'pen' ? e.pressure : .5); };
  vd.onpointermove = e => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (pin && dedos.size > 1) { const n = par(); p.tx += n.x - pin.x; p.ty += n.y - pin.y; amplia(n.d / pin.d, n.x, n.y); pin = n; return; }
    if (tr) (e.getCoalescedEvents?.() || []).concat(e).forEach(q => tr && segue(...ponto(q), e.pointerType === 'pen' ? q.pressure || .5 : .5)); };
  const solta = e => { if (!dedos.delete(e.pointerId)) return; if (e.type === 'pointercancel') { cancela(); toque = null; } if (toque && !pin && p.modo === 'balde' && Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) < 14) balde(...ponto(e)); termina(); toque = null; if (!dedos.size) pin = null; };
  vd.onpointerup = vd.onpointercancel = solta;
  vd.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const b = vd.getBoundingClientRect(); amplia(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - b.left, e.clientY - b.top); }, { passive: false });

  const marca = () => { $$('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === p.modo)); $$('[data-cor]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.cor === p.cor && p.modo !== 'borracha')); $('#grossura').hidden = p.modo === 'balde'; };
  $$('[data-modo]').forEach(b => b.onclick = () => { p.modo = b.dataset.modo; ls.set('modo', p.modo); marca(); });
  $$('[data-cor]').forEach(b => b.onclick = () => { p.cor = +b.dataset.cor; if (p.modo === 'borracha') p.modo = 'lapis'; ls.set('cor', p.cor); ls.set('modo', p.modo); marca(); });
  $('#ponta').oninput = e => p.ponta = +e.target.value;
  $('#volta').onclick = () => { const q = p.antes.pop(); if (q) p.depois.push(devolve(q)); botoes(); suja(); };
  $('#refaz').onclick = () => { const q = p.depois.pop(); if (q) p.antes.push(devolve(q)); botoes(); suja(); };
  $('#mais').onclick = () => amplia(1.6); $('#inteira').onclick = () => { p.z = 1; p.tx = p.ty = 0; poe(); };
  $('#limpa').onclick = () => { if (!p.pronto) return; const v = recorte(p.d.data, 0, 0, CW - 1, CH - 1); p.d.data.fill(255); pinta(0, 0, CW - 1, CH - 1); feito(v); avisa('Folha limpa.', 'Desfazer', () => { if (pint === p) $('#volta').click(); }); };
  $('#pcad').onclick = async e => { if (!p.pronto) return; e.target.disabled = true; try { await guarda({ id: novoId(), aula: 0, tipo: 'cor', titulo: f.t, em: new Date().toISOString(), nota: '', nivel: null, foto: await juntaPintura(p, 1, 'image/jpeg') }); avisa('Pintura guardada no caderno.'); } catch { avisa('Não deu para guardar: o aparelho pode estar sem espaço.'); } e.target.disabled = false; };
  $('#pimg').onclick = async () => p.pronto && salva(await juntaPintura(p, 2, 'image/png'), `risco-bom-${f.id}-colorido.png`);
  $('#pbranco').onclick = async () => salva(await juntaPintura({ f }, 2.5, 'image/png'), `risco-bom-${f.id}-para-imprimir.png`);
  marca(); botoes();
}
async function juntaPintura(p, k, tipo) {
  const c = document.createElement('canvas'); c.width = CW * k; c.height = CH * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); if (p.cv) x.drawImage(p.cv, 0, 0, c.width, c.height);
  const i = await imagem(new Blob([folhaSVG(p.f, `width="${c.width}" height="${c.height}" style="--ink:#2b2c33;--folha:#fff"`)], { type: 'image/svg+xml' })); x.globalCompositeOperation = 'multiply'; x.drawImage(i, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), tipo, .9));
}
function guardaPintura() {
  const p = pint; if (!p || !p.mudou) return; p.mudou = false; clearTimeout(p.tempo);
  p.cv.toBlob(b => { if (!b) return; cores.set(p.f.id, b); opera(s => s.put({ id: p.f.id, foto: b }), 'cores').catch(() => avisa('Não deu para guardar a pintura: o aparelho pode estar sem espaço.')); }, 'image/png');
}
function fechaPintura() { guardaPintura(); pint = null; }
