/* A paisagem grande, 1200 x 640. Cada item: [nº da aula, svg], de trás para a frente.
   Etapas 1 a 5 são grafite; a etapa 6 acende a cor. */
const TINTAS = `<defs><linearGradient id="tceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb0dc"/><stop offset=".6" stop-color="#c4e4ee"/><stop offset="1" stop-color="#ffdcae"/></linearGradient>
<linearGradient id="tserra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f8fc4"/><stop offset="1" stop-color="#cfd6ea"/></linearGradient>
<linearGradient id="tmorro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8dc08a"/><stop offset="1" stop-color="#5a9d80"/></linearGradient>
<linearGradient id="tcampo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3dc6c"/><stop offset=".5" stop-color="#a5c952"/><stop offset="1" stop-color="#6ba244"/></linearGradient>
<linearGradient id="tagua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9dcea"/><stop offset="1" stop-color="#2f8fc0"/></linearGradient>
<linearGradient id="ttronco" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b98a62"/><stop offset="1" stop-color="#6b4630"/></linearGradient>
<radialGradient id="tfolha" cx=".35" cy=".25" r=".85"><stop offset="0" stop-color="#b4d05a"/><stop offset=".5" stop-color="#5fa344"/><stop offset="1" stop-color="#2d6b3c"/></radialGradient>
<radialGradient id="tsol"><stop offset=".3" stop-color="#ffe58a" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>`;
const PAISAGEM = (() => {
  const L = Lapis, { semente, entre, r, j, curva, reta, poli, elipse, pElipse, area, hachura, T, M, C } = L;
  semente(11);
  const P = [], p = (n, ...x) => P.push([n, x.join('')]);
  const fecha = (q, y = 640) => area([...q, [q[q.length - 1][0], y], [q[0][0], y]]);
  const suave = q => { const o = []; for (let i = 0; i < q.length - 1; i++) { const a = q[i - 1] || q[i], b = q[i], c = q[i + 1], e = q[i + 2] || c; for (let k = 0; k < 8; k++) { const t = k / 8, h = (A, B, C2, D) => .5 * (2 * B + (C2 - A) * t + (2 * A - 5 * B + 4 * C2 - D) * t * t + (3 * B - A - 3 * C2 + D) * t * t * t); o.push([h(a[0], b[0], c[0], e[0]), h(a[1], b[1], c[1], e[1])]); } } o.push(q[q.length - 1]); return o; };
  const linha = q => poli(q.filter((_, i) => i % 2 === 0 || i === q.length - 1), .5);
  const morroA = suave([[0, 322], [130, 296], [270, 288], [430, 322], [580, 350], [720, 362]]), morroB = suave([[380, 420], [520, 366], [660, 334], [800, 322], [960, 338], [1200, 304]]),
    morroC = suave([[0, 404], [180, 378], [380, 396], [620, 420], [860, 404], [1200, 384]]), chao = suave([[0, 552], [200, 534], [420, 560], [640, 598], [820, 616], [1200, 588]]);

  p(31, C('M0 0H1200V420H0Z', 'url(#tceu)', .9));
  p(13, T(hachura([[0, 0], [1200, 0], [1200, 60], [700, 96], [0, 120]], -7, 7, 2.2), .8, .32) + T(hachura([[0, 0], [1200, 0], [1200, 30], [0, 54]], -11, 6, 2), .8, .28));
  p(36, C(area(pElipse(650, 142, 120, 120, 40)), 'url(#tsol)'), C(area(pElipse(650, 142, 38, 38)), '#ffc93c'));
  p(3, T(elipse(650, 142, 38, 38, 2.1, .7), 1.4));
  [[455, 112, 96, 40], [985, 104, 132, 50], [800, 200, 62, 20]].forEach(q => { const n = L.nuvem(...q, { w: 1.1, op: .7 }); p(26, n.s); });
  p(11, L.passaros([[560, 212, 1], [592, 196, .8], [616, 218, .65], [534, 190, .55], [1090, 214, .8], [1120, 200, .6]]));
  const s2 = L.serra([[360, 350], [430, 296], [500, 318], [580, 262], [640, 300], [720, 250], [800, 306], [900, 262], [980, 300], [1080, 250], [1200, 300]], 420, { w: .8, op: .45, passo: 5 }),
    s1 = L.serra([[470, 360], [540, 300], [585, 316], [672, 206], [728, 262], [792, 166], [880, 270], [940, 232], [1030, 310], [1090, 282], [1200, 340]], 420, { w: 1.1, op: .85, passo: 2.4 });
  p(23, s2.lin); p(32, C(s2.b, 'url(#tserra)', .55)); p(30, s2.som); p(23, s1.lin); p(32, C(s1.b, 'url(#tserra)', .9)); p(30, s1.som);
  p(24, C('M330 400L560 338L1200 330V400Z', 'var(--folha)', .55), T(hachura([[430, 338], [1190, 316], [1190, 336], [430, 356]], -2, 6, 1.4), .7, .3));
  // morros do meio, com mata ao longe
  const mata = (q, x0, x1, n, h) => Array.from({ length: n }, (_, i) => { const x = x0 + (x1 - x0) * (i + entre(.2, .8)) / n; return L.monte(x, L.altura(q, x) - h * .3, h * entre(.6, 1), h * entre(.5, .75), 2.4, { w: .8 }); });
  p(19, M(fecha(morroA, 440)), T(linha(morroA), 1.3, .85)); p(32, C(fecha(morroA, 440), 'url(#tmorro)', .85)); p(19, T(L.relva(morroA, 70, 260), .7, .5));
  mata(morroA, 380, 560, 9, 13).forEach(m => { p(19, m.lin); p(32, C(m.b, 'url(#tfolha)', .75)); p(19, m.esc); });
  p(20, M(fecha(morroB, 440)), T(linha(morroB), 1.4, .9)); p(32, C(fecha(morroB, 440), 'url(#tmorro)', .9)); p(20, T(L.relva(morroB, 60, 300), .7, .5) + T(hachura([[960, 344], [1200, 312], [1200, 372], [1000, 380]], 24, 5, 1), .7, .45));
  mata(morroB, 600, 770, 9, 15).forEach(m => { p(20, m.lin); p(32, C(m.b, 'url(#tfolha)', .8)); p(20, m.esc); });
  p(1, M(fecha(morroC)), T(linha(morroC), 1.9));
  p(33, C(fecha(morroC), 'url(#tcampo)', .95));
  p(14, T(L.relva(morroC, 120, 700, 1.3), .85, .6) + T(hachura([[0, 412], [180, 386], [360, 402], [500, 416], [440, 440], [200, 428], [0, 452]], 20, 6, 1.5), .8, .5) + T(hachura([[930, 412], [1200, 394], [1200, 440], [1010, 432]], 20, 6, 1.5), .8, .5));
  // árvores perto da casa
  const pin = [[1092, 412, 116], [1128, 420, 92], [1062, 414, 80]].map(q => L.pinheiro(...q)); pin.forEach(q => { p(12, q.s.slice(0, q.s.length)); p(35, C(q.b, '#3f8055', .8)); });
  const a2 = L.arvore(1010, 414, 122, { e: 2.6 }); p(12, a2.so); a2.copa && p(12, a2.folha); p(35, C(a2.copa, '#6aa848', .8));
  // casa
  const K = L.casa(792, 402, 1.28); p(5, K.est); p(35, C(K.frente, '#fff1d6', .75), C(K.lado, '#e0b98c', .7), C(K.telha, '#cf4f38', .75), C(K.beiral, '#8a5a3c', .8)); p(16, K.som); p(10, K.jan);
  p(17, T(hachura([[838, 408], [948, 398], [1006, 410], [900, 420]], 5, 3, .7), 1, .8));
  // caminho
  const c1 = suave([[560, 640], [596, 566], [694, 512], [676, 468], [752, 434], [820, 405]]), c2 = suave([[850, 640], [744, 572], [800, 516], [748, 474], [796, 438], [838, 405]]), cam = area([...c1, ...[...c2].reverse()]);
  p(21, M(cam)); p(33, C(cam, '#efd6a0', .95)); let cas = ''; for (let i = 0; i < 90; i++) { const t = r(), k = Math.min(c1.length - 1, Math.floor((1 - t * t) * c1.length)), u = entre(.1, .9), x = c1[k][0] + (c2[k][0] - c1[k][0]) * u, y = c1[k][1] + (c2[k][1] - c1[k][1]) * u, z = (y - 395) / 60; cas += `M${x.toFixed(1)} ${y.toFixed(1)}q${(z * 1.5).toFixed(1)} ${(-z).toFixed(1)} ${(z * 3).toFixed(1)} 0`; }
  p(21, T(linha(c1) + linha(c2), 1.6) + T(cas, .9, .65) + T(L.tufos(596, 690, 536, 6, 13, 22) + L.tufos(752, 800, 538, 5, 13, 20), .9, .85));
  // lago
  const marg = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, k = 1 + .05 * Math.sin(3 * a + 1) + .04 * Math.sin(5 * a); marg.push([1000 + Math.cos(a) * 178 * k, 508 + Math.sin(a) * 44 * k]); }
  const lago = area(marg), nele = (x, y) => ((x - 1000) / 168) ** 2 + ((y - 508) / 40) ** 2 < 1;
  p(4, M(lago), T(curva([...marg, marg[0]], .5), 1.7) + T(curva(marg.slice(20, 40).map(([x, y]) => [x, y + 5]), .5), .9, .7)); p(34, C(lago, 'url(#tagua)', .92));
  p(28, T(L.agua(830, 1170, 470, 550, 330, nele), .9, .75) + T(L.reflexo(1092, 470, 62, t => 17 * (1 - t), 2.6) + L.reflexo(1010, 470, 58, t => 30 * Math.sin(3 * t + .3), 2.6), .9, .7));
  p(4, T(L.tufos(846, 960, 556, 8, 22, 5) + L.tufos(1150, 1192, 520, 4, 26, 12), 1, .9));
  p(22, [[478, 470, 34, 6], [532, 455, 26, 4.6], [574, 444, 19, 3.6], [607, 436, 14, 2.8]].map(q => L.poste(...q, { w: .9 }).s).join('') + T(reta(392, 462, 610, 424) + reta(392, 465, 610, 425.5) + reta(392, 482, 610, 430) + reta(392, 485, 610, 431.5), .9));
  p(17, T(hachura([[290, 566], [470, 588], [620, 590], [560, 566], [400, 552]], 6, 4, 1.4), 1.1, .7));
  [[1084, 578, 1.25], [1050, 594, .75], [540, 612, .9]].forEach(q => { const z = L.pedra(...q); p(27, z.s); p(35, C(z.b, '#a9a3b5', .75)); });
  const po = [[52, 596, 82, 15], [196, 550, 66, 12], [386, 504, 50, 9]].map(q => L.poste(...q));
  p(2, T([[.86, 0], [.45, 0]].map(([k]) => reta(0, 612 - 82 * k - 0, 386, 504 - 50 * k, .6) + reta(0, 618 - 82 * k, 386, 508 - 50 * k, .6)).join(''), 1.2)); po.forEach(q => { p(2, q.s); p(35, C(q.b, '#a8794f', .6)); });
  p(6, T(linha(chao), 3.4) + T(linha(chao.map(([x, y]) => [x, y + 5])), 1.4, .7) + T(hachura([...chao.filter((_, i) => i % 4 === 0), [1200, 604], [820, 634], [640, 614], [420, 576], [200, 550], [0, 568]], 12, 4, 1.2), 1.1, .65));
  p(33, C(fecha(chao), '#4f8a3c', .35));
  // árvore da frente
  const tr = L.tronco(238, 566, 300, 42, { w: 1.8 });
  p(8, [[224, 330, -2.2, 66, 19], [240, 320, -1.6, 72, 20], [256, 334, -.9, 68, 18]].map(([x, y, a, l, w]) => L.galho(x, y, a, l, w, 3)).join(''));
  p(9, tr.lin); p(35, C(tr.b, 'url(#ttronco)', .8)); p(18, tr.som);
  L.copa(246, 214, 204, 146, { e: 7.6, w: 1.25 }).ms.forEach(m => { p(7, m.lin); p(35, C(m.b, 'url(#tfolha)', .88)); p(25, m.leve); p(15, m.esc); });
  p(29, T(L.tufos(0, 200, 616, 12, 40, 16) + L.tufos(300, 560, 628, 13, 34, 9) + L.tufos(850, 1200, 634, 18, 38, 10), 1.15, .95) + T([[86, 584], [120, 600], [330, 604], [410, 612], [900, 604], [985, 612], [1140, 600]].map(([x, y]) => `M${x} ${y + 26}q-3 -14 0 -24` + elipse(x, y - 3, 5, 4, 1, .4) + elipse(x, y - 3, 1.6, 1.4, 1, .1) + reta(x - 9, y - 4, x - 5, y - 3, .2) + reta(x + 5, y - 3, x + 9, y - 5, .2) + reta(x, y - 11, x, y - 7, .2)).join(''), 1.1));
  p(36, C([[86, 581], [120, 597], [330, 601], [410, 609], [900, 601], [985, 609], [1140, 597]].map(([x, y]) => area(pElipse(x, y, 7, 6, 10))).join(''), '#e8577e', .85), C('M0 0H1200V640H0Z', '#ffc766', .1));
  return P;
})();

function paisagemSVG(feitas, proxima, opc = {}) {
  const itens = PAISAGEM.map(([n, x]) => {
    const on = feitas.has(n);
    if (opc.limpa && !on) return '';
    return `<g class="${on ? 'on' : n === proxima ? 'prox' : 'off'}">${x}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 640" ${opc.attr || ''} role="img" aria-label="${opc.rotulo || 'Sua paisagem'}">${TINTAS}${itens}</svg>`;
}
