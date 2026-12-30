/* Lápis do app: gera traços com tremor de mão, hachura e a paisagem que se completa. */
const Lapis = (() => {
  let s = 7;
  const semente = n => { s = n * 7919 + 13; };
  const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const j = a => (r() - .5) * 2 * a;
  const f = n => n.toFixed(1);

  // curva suave que passa pelos pontos
  const curva = (p, tremor = 1.2) => {
    p = p.map(([x, y]) => [x + j(tremor), y + j(tremor)]);
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
    }
    return d;
  };
  const reta = (x1, y1, x2, y2, t = .9) => curva([0, .33, .66, 1].map(k => [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k]), t);
  const poli = (p, t = .8) => p.slice(1).map((q, i) => reta(...p[i], ...q, t)).join('');
  const elipse = (cx, cy, rx, ry, voltas = 1.05, t = .8) => {
    const p = [], n = Math.round(14 * voltas);
    for (let i = 0; i <= n; i++) { const a = i / 14 * 2 * Math.PI - 1.2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return curva(p, t);
  };
  const pElipse = (cx, cy, rx, ry, n = 28) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  // copa ou nuvem: contorno de gomos
  const gomos = (cx, cy, rx, ry, n = 11, base = false) => {
    const p = [];
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI - 1.4, y = Math.sin(a) * ry; p.push([cx + Math.cos(a) * rx * (1 + j(.07)), cy + (base && y > 0 ? y * .3 : y) * (1 + j(.07))]); }
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 1; i <= n; i++) { const a = p[i - 1], b = p[i % n], R = Math.hypot(b[0] - a[0], b[1] - a[1]) * .56; d += `A${f(R)} ${f(R)} 0 0 1 ${f(b[0])} ${f(b[1])}`; }
    return d;
  };
  const area = p => 'M' + p.map(q => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z';
  // hachura recortada dentro de um polígono
  const hachura = (p, graus = 45, passo = 8, t = 1) => {
    const a = graus * Math.PI / 180, c = Math.cos(a), k = Math.sin(a);
    const q = p.map(([x, y]) => [x * c + y * k, -x * k + y * c]);
    const ys = q.map(v => v[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let d = '';
    for (let y = y0 + passo / 2; y < y1; y += passo) {
      const xs = [];
      q.forEach((v, i) => { const w = q[(i + 1) % q.length]; if ((v[1] > y) !== (w[1] > y)) xs.push(v[0] + (y - v[1]) / (w[1] - v[1]) * (w[0] - v[0])); });
      xs.sort((m, n) => m - n);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const A = xs[i] + r() * 3, B = xs[i + 1] - r() * 3; if (B - A < 2) continue;
        const Y = y + j(t), Z = y + j(t);
        d += `M${f(A * c - Y * k)} ${f(A * k + Y * c)}L${f(B * c - Z * k)} ${f(B * k + Z * c)}`;
      }
    }
    return d;
  };
  // capim: tufos de traços curtos
  const capim = (x0, x1, y, n, h = 16, dy = 8) => { let d = ''; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / n + j(6), Y = y + j(dy), H = h * (.6 + r() * .6); d += `M${f(x)} ${f(Y)}q${f(j(2))} ${f(-H * .6)} ${f(j(7))} ${f(-H)}`; } return d; };
  // traço (t); traços com muitos riscos ganham a classe m, que aparece por transparência em vez de ser percorrida
  const T = (d, w = 2, o = 1) => d ? `<path class="t${d.length > 5000 ? ' m' : ''}" pathLength="1" d="${d}" fill="none" stroke="var(--ink)" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>` : '';
  const M = d => `<path d="${d}" fill="var(--folha)"/>`;
  const C = (d, cor, o = 1) => `<path d="${d}" fill="${cor}" fill-opacity="${o}"/>`;
  const G = (d, w = 1.6) => `<path class="g" d="${d}" fill="none" stroke="var(--guia)" stroke-width="${w}" stroke-dasharray="6 6" stroke-linecap="round"/>`;
  const X = (x, y, t, tam = 13) => `<text x="${x}" y="${y}" font-size="${tam}" fill="var(--guia)" font-family="Atkinson,sans-serif" font-weight="700" text-anchor="middle">${t}</text>`;

  /* ── elementos elaborados. A luz vem sempre do alto, à esquerda.
        o.limpo = só contornos fechados, para as folhas de colorir ── */
  const entre = (a, b) => a + (b - a) * r();
  // borda de folhas: contorno fechado e irregular
  const folhas = (cx, cy, rx, ry, e = 5) => {
    const n = Math.max(9, Math.round(Math.PI * (rx + ry) / (e * 1.75))), a1 = r() * 6, a2 = r() * 6, p = [];
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, k = 1 + .07 * Math.sin(3 * a + a1) + .05 * Math.sin(5 * a + a2) + j(.045); p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 1; i <= n; i++) { const a = p[i - 1], b = p[i % n], R = Math.hypot(b[0] - a[0], b[1] - a[1]) * entre(.52, .72); d += `A${f(R)} ${f(R)} 0 0 1 ${f(b[0])} ${f(b[1])}`; }
    return d + 'Z';
  };
  // marca de folhagem: dois a quatro ganchinhos seguidos
  const gancho = (x, y, e, a) => { let d = `M${f(x)} ${f(y)}`; const n = 2 + (r() * 3 | 0); for (let i = 0; i < n; i++) { const b = a + j(.9), L = e * entre(.7, 1.2); const dx = Math.cos(b) * L, dy = Math.sin(b) * L; d += `q${f(dx * .5 + dy * .75)} ${f(dy * .5 - dx * .75)} ${f(dx)} ${f(dy)}`; } return d; };
  // um monte de folhas com volume
  const monte = (cx, cy, rx, ry, e, o = {}) => {
    const b = folhas(cx, cy, rx, ry, e); let c1 = '', c2 = '', c3 = '';
    const n = Math.round(rx * ry * Math.PI / (e * e) * (o.limpo ? .05 : .95));
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, q = Math.sqrt(r()) * .93, u = Math.cos(a) * q, v = Math.sin(a) * q, sb = Math.max(0, Math.min(1, .36 + u * .34 + v * .62));
      const x = cx + u * rx, y = cy + v * ry, t = a + Math.PI / 2 + j(.6);
      if (o.limpo) { c1 += gancho(x, y, e, t); continue; }
      if (r() > sb * 1.05 + .06) continue;
      if (sb < .42) c1 += gancho(x, y, e * .8, t); else if (sb < .68) c2 += gancho(x, y, e * .8, t);
      else { c3 += gancho(x, y, e * .75, t); c2 += gancho(x + j(e), y + j(e), e * .7, t + 1); }
    }
    const w = o.w || 1, lin = M(b) + T(b, w * (o.limpo ? 1.05 : .8), o.limpo ? 1 : .62), leve = T(c1, w * (o.limpo ? .8 : .65), o.limpo ? .9 : .6), esc = T(c2, w * .8, .75) + T(c3, w * 1.25, .9); return { b, lin, leve, esc, s: lin + leve + esc };
  };
  // copa: montes de cima para baixo, os de baixo na frente
  const copa = (cx, cy, rx, ry, o = {}) => {
    const e = o.e || Math.max(2, rx / (o.limpo ? 13 : 20)), L = o.montes || (o.limpo ? [[-.05, -.58, .5], [-.52, -.28, .46], [.46, -.32, .48], [-.02, -.12, .52], [-.68, .22, .36], [.66, .2, .38], [-.26, .4, .44], [.3, .44, .44]] : [[-.1, -.72, .36], [.28, -.6, .34], [-.46, -.46, .38], [.6, -.28, .34], [.08, -.32, .44], [-.76, -.02, .3], [-.3, -.04, .42], [.4, .04, .4], [.8, .16, .26], [-.62, .36, .32], [.02, .34, .38], [.62, .44, .32], [-.24, .6, .3], [.3, .64, .3]]);
    const ms = L.map(([x, y, k]) => monte(cx + (x + j(.04)) * rx, cy + (y + j(.04)) * ry, rx * k * entre(.92, 1.15), ry * k * entre(.95, 1.12), e, o)); return { ms, s: ms.map(m => m.s).join(''), b: ms.map(m => m.b).join('') };
  };
  // galho que se divide
  const galho = (x, y, a, L, w, n, o = {}) => {
    const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L, mx = (x + x2) / 2 + j(L * .1), my = (y + y2) / 2 + j(L * .06), px = -Math.sin(a), py = Math.cos(a), v = w * .62;
    const A = curva([[x + px * w / 2, y + py * w / 2], [mx + px * w * .4, my + py * w * .4], [x2 + px * v / 2, y2 + py * v / 2]], .2), B = curva([[x - px * w / 2, y - py * w / 2], [mx - px * w * .4, my - py * w * .4], [x2 - px * v / 2, y2 - py * v / 2]], .2);
    const pol = area([[x + px * w / 2, y + py * w / 2], [mx + px * w * .4, my + py * w * .4], [x2 + px * v / 2, y2 + py * v / 2], [x2 - px * v / 2, y2 - py * v / 2], [mx - px * w * .4, my - py * w * .4], [x - px * w / 2, y - py * w / 2]]);
    let q = '';
    if (n > 0) { q += galho(x2, y2, a - entre(.25, .6), L * entre(.62, .82), v, n - 1, o) + galho(x2, y2, a + entre(.2, .6), L * entre(.6, .8), v * .9, n - 1, o); }
    return q + (w > 1.6 ? M(pol) + T(A + B, o.w || 1.1) + (w > 3 && !o.limpo ? T(hachura([[mx, my], [mx + px * w * .4, my + py * w * .4], [x2 + px * v / 2, y2 + py * v / 2], [x2, y2]], a * 57.3 + 50, 1.7, .3), .8, .7) : '') : T(`M${f(x)} ${f(y)}Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}`, Math.max(.6, w * .8)));
  };
  // tronco com raiz e casca
  const tronco = (x, y, topo, w, o = {}) => {
    const h = y - topo, E = [[x - w * 1.25, y + 1], [x - w * .62, y - h * .1], [x - w * .46, y - h * .4], [x - w * .42, topo]], D = [[x + w * .42, topo], [x + w * .44, y - h * .4], [x + w * .66, y - h * .11], [x + w * 1.4, y + 2]];
    const b = area([...E, ...D, [x + w * .5, y - h * .015], [x + w * .1, y + h * .02], [x - w * .4, y - h * .01]]); let c = '', c2 = '';
    if (!o.limpo) for (let i = 0; i < 9 + w * .7; i++) { const u = r() ** .6 * .84 - .42, y0 = topo + h * r() * .7, L = h * entre(.08, .3), k = (y0 + L > y - h * .15 ? 1.35 : 1); const q = curva([[x + u * w, y0], [x + u * w + j(w * .05), y0 + L / 2], [x + u * w * k, Math.min(y - 1, y0 + L)]], .5); if (u > .08) c2 += q; else c += q; }
    const sb = o.limpo ? '' : T(hachura([[x + w * .12, topo], [x + w * .42, topo], [x + w * .45, y - h * .4], [x + w * .66, y - h * .11], [x + w * 1.1, y], [x + w * .3, y - h * .02]], 74, Math.max(1.5, w * .1), .6), .9, .75);
    const lin = M(b) + T(curva(E, .5) + curva(D, .5) + curva([[x - w * 1.25, y + 1], [x - w * .4, y - h * .012], [x + w * .1, y + h * .02], [x + w * .5, y - h * .012], [x + w * 1.4, y + 2]], .4), o.w || 1.3), som = T(c, .8, .6) + sb + T(c2, 1.1, .85); return { b, lin, som, s: lin + som };
  };
  const arvore = (x, y, h, o = {}) => {
    const w = h * (o.g || .075), cy = y - h * .66, rx = h * (o.lx || .4), ry = h * (o.ly || .33), t = tronco(x, y, cy + ry * .25, w, o), g = galho(x - w * .1, cy + ry * .5, -2.1, h * .17, w * .6, 1, o) + galho(x + w * .1, cy + ry * .5, -1, h * .17, w * .55, 1, o), c = copa(x, cy, rx, ry, o);
    return { s: g + t.s + c.s, tronco: t.b, copa: c.b, so: t.s, folha: c.s };
  };
  const pinheiro = (x, y, h, o = {}) => {
    const n = Math.max(5, Math.round(h / 11)), E = [], D = []; let c = '', k = '';
    for (let i = 1; i <= n; i++) { const t = i / n, yy = y - h + h * .9 * t, m = h * .23 * t ** .85 * entre(.85, 1.1), q = h * .23 * t ** .85 * entre(.85, 1.1); E.push([x - m, yy + m * .28], [x - m * .45, yy + m * .04]); D.push([x + q, yy + q * .28], [x + q * .45, yy + q * .04]);
      if (!o.limpo) for (let z = 0; z < 3 + t * 9; z++) { const u = entre(-.92, .92), d0 = Math.abs(u) * m, L = h * entre(.02, .05); const s0 = `M${f(x + u * m)} ${f(yy - h * .03 + d0 * .3)}l${f(Math.sign(u) * L * .6)} ${f(L)}`; if (u > -.15) k += s0; else c += s0; } }
    const b = area([[x, y - h], ...E, [x, y - h * .08], ...D.reverse()]);
    return { b, s: T(poli([[x - h * .015, y - h * .12], [x - h * .018, y], [x + h * .018, y], [x + h * .015, y - h * .12]], .1), o.w || 1) + M(b) + T(b, o.limpo ? o.w || 1.1 : .8, o.limpo ? 1 : .6) + T(c, .8, .65) + T(k, 1.2, .9) };
  };
  // casa em três quartos, com telhas. x,y = canto esquerdo do chão; s = escala
  const casa = (x, y, s, o = {}) => {
    const p = (a, b) => [x + a * s, y + b * s], L = (...q) => poli(q, .3), w = o.w || 1.1;
    const fr = [p(0, 0), p(44, 3), p(44, -36), p(22, -60), p(0, -36)], ld = [p(44, 3), p(120, -5), p(120, -38), p(44, -36)], th = [p(20, -65), p(98, -66), p(128, -35), p(50, -31)], ab = [p(20, -65), p(-6, -34), p(-3, -30), p(20, -58), p(47, -28), p(50, -31)], ch = [p(76, -60), p(76, -80), p(88, -81), p(88, -58)];
    const jan = (a, b, l, h, k) => { const q = [p(a, b), p(a + l, b - k), p(a + l, b - h - k), p(a, b - h)]; return M(area(q)) + (o.limpo ? '' : T(hachura(q, 60, 1.6 * Math.max(.7, s), .2), .8, .8)) + T(area(q) + L(p(a + l / 2, b - k / 2), p(a + l / 2, b - h - k / 2)) + L(p(a, b - h / 2), p(a + l, b - h / 2 - k)), w * .8) + T(L(p(a - 1.5, b + 1.2), p(a + l + 1.5, b + 1.2 - k)), w * 1.3); };
    let te = '', ta = '', tb = '';
    for (let i = 1; i < 6; i++) { const u = i / 6, A = [th[0][0] + (th[3][0] - th[0][0]) * u, th[0][1] + (th[3][1] - th[0][1]) * u], B = [th[1][0] + (th[2][0] - th[1][0]) * u, th[1][1] + (th[2][1] - th[1][1]) * u]; te += reta(...A, ...B, .3); if (!o.limpo) for (let z = 0; z < 15; z++) { const q = (z + (i % 2) / 2) / 15, X0 = A[0] + (B[0] - A[0]) * q, Y0 = A[1] + (B[1] - A[1]) * q; te += `M${f(X0)} ${f(Y0)}l${f(-4.6 * s)} ${f(-5 * s)}`; } }
    if (!o.limpo) for (let i = 1; i < 8; i++) { ta += reta(...p(1, -i * 4.6), ...p(43, 2.6 - i * 4.9), .3); tb += reta(...p(45, 2 - i * 4.7), ...p(119, -5.5 - i * 4.1), .3); }
    const tij = o.limpo ? '' : T([0, 1, 2, 3].map(i => reta(...p(76, -64 - i * 4), ...p(88, -64.5 - i * 4), .2)).join(''), .7, .7) + T(hachura([p(83, -59), p(88, -58), p(88, -81), p(83, -81)], 80, 1.8), .8, .7);
    const est = M(area(ch)) + T(area(ch), w) + tij + M(area(fr) + area(ld)) + T(area(fr) + area(ld), w) + M(area(th) + area(ab)) + T(area(th) + area(ab), w * 1.15) + T(te, o.limpo ? w * .8 : .7, .75),
      som = o.limpo ? '' : T(ta, .6, .35) + T(tb, .7, .45) + T(hachura(ld, 62, 3 * Math.max(.6, s), .4), .8, .6) + T(hachura([p(45, -30), p(120, -34), p(120, -28), p(45, -24)], 5, 1.5, .3), 1, .75),
      jans = (o.sem ? '' : jan(6, -16, 9, 12, -.4) + jan(60, -11, 13, 14, 1.2) + jan(92, -14, 13, 14, 1.2) + M(area([p(23, 1.6), p(23, -23), p(36, -22.6), p(36, 2.5)])) + T(area([p(23, 1.6), p(23, -23), p(36, -22.6), p(36, 2.5)]) + L(p(27.3, 1.8), p(27.3, -23)) + L(p(31.6, 2), p(31.6, -23)), w * .9) + T(elipse(...p(22, -44), 3.6 * s, 3.8 * s, 1.1, .2), w * .9)); return { frente: area(fr), lado: area(ld), telha: area(th), beiral: area(ab), est, som, jan: jans, s: est + som + jans };
  };
  // serra: perfil quebrado, cristas e sombra que desce a encosta
  const quebra = (p, k = .16, n = 3) => { for (let i = 0; i < n; i++) { const q = [p[0]]; for (let z = 1; z < p.length; z++) { const a = p[z - 1], b = p[z], L = Math.hypot(b[0] - a[0], b[1] - a[1]); q.push([(a[0] + b[0]) / 2 + j(L * .06), (a[1] + b[1]) / 2 + j(L * k)], b); } p = q; } return p; };
  const altura = (p, x) => { for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / ((b[0] - a[0]) || 1); } return p[p.length - 1][1]; };
  const serra = (p0, base, o = {}) => {
    const p = quebra(p0, o.k ?? .14), b = area([...p, [p[p.length - 1][0], base], [p[0][0], base]]); let cr = '', s1 = '', s2 = '';
    p0.forEach((q, i) => { const A = p0[i - 1], B = p0[i + 1]; if (!A || !B || q[1] > A[1] || q[1] > B[1]) return; const H = (base - q[1]);
      let c = [[q[0], q[1]]], x = q[0], y = q[1]; while (y < q[1] + H * .8) { x += entre(-.35, .6) * H * .13; y += H * entre(.08, .15); c.push([x, y]); }
      cr += poli(c, .5); if (o.limpo) return;
      for (let z = 0; z < c.length - 1; z++) { const a = c[z], d = c[z + 1], m = Math.max(4, Math.round((d[1] - a[1]) / (o.passo || 3))); for (let u = 0; u < m; u++) { const X0 = a[0] + (d[0] - a[0]) * u / m, Y0 = a[1] + (d[1] - a[1]) * u / m, L = H * entre(.14, .46) * (1 - z / c.length * .5), X1 = X0 + L * .62, Y1 = Y0 + L * .8; if (Y0 + L * .3 > altura(p, X0 + L * .3) + 2 && Y1 < base) s2 += `M${f(X0)} ${f(Y0)}Q${f(X0 + L * .28)} ${f(Y0 + L * .5)} ${f(X1)} ${f(Y1)}`; }
        if (z % 2) { const lado = z % 4 === 1 ? -1 : 1, e = [[a[0], a[1]], [a[0] + lado * H * .09, a[1] + H * .1], [a[0] + lado * H * .13, a[1] + H * .2]]; if (altura(p, e[2][0]) < e[1][1]) { cr += poli(e, .5); for (let u = 0; u < 6; u++) { const X0 = e[0][0] + (e[2][0] - e[0][0]) * u / 6, Y0 = e[0][1] + (e[2][1] - e[0][1]) * u / 6; s1 += `M${f(X0)} ${f(Y0)}l${f(H * .05)} ${f(H * .09)}`; } } } } });
    const w = o.w || 1.1; const lin = M(b) + T(poli(p, .2), w, o.op || .9) + T(cr, w * .8, (o.op || .9) * .85), som = T(s1, w * .7, (o.op || .9) * .6) + T(s2, w * .75, (o.op || .9) * .7); return { b, p, lin, som, s: lin + som };
  };
  // relva numa encosta: riscos curtos que acompanham o morro
  const relva = (p, larg, n, a = 1) => { let d = ''; const x0 = p[0][0], x1 = p[p.length - 1][0]; for (let i = 0; i < n; i++) { const x = entre(x0, x1), t = r(), y = altura(p, x) + 3 + t * t * larg, L = entre(3, 9) * a, m = (altura(p, x + 4) - altura(p, x - 4)) / 8; d += `M${f(x)} ${f(y)}q${f(L * .5)} ${f(L * m * .5 - 1.2)} ${f(L)} ${f(L * m + 1)}`; } return d; };
  // tufos de capim em leque, com folhas curvas
  const tufos = (x0, x1, y, n, h, dy = 5) => { let d = ''; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + r()) / n, Y = y + j(dy), H = h * entre(.55, 1.15), m = 5 + (r() * 5 | 0); for (let z = 0; z < m; z++) { const u = (z / (m - 1) - .5) * 1.5 + j(.15), L = H * (1 - Math.abs(u) * .45) * entre(.7, 1.1); d += `M${f(x + u * 3)} ${f(Y)}q${f(u * L * .18)} ${f(-L * .7)} ${f(u * L * .75)} ${f(-L)}`; } } return d; };
  const pedra = (x, y, k, o = {}) => {
    const q = [[0, 0], [5, -20], [20, -33], [44, -30], [62, -14], [66, 1], [30, 3]].map(([a, b]) => [x + (a + j(2)) * k, y + (b + j(1.5)) * k]), c = [x + 27 * k, y - 17 * k], c2 = [x + 46 * k, y - 18 * k], b = area(q);
    return { b, s: M(b) + T(poli([...q, q[0]], .3), o.w || 1.4) + T(poli([q[1], c, c2, q[4]], .4) + poli([c, [x + 24 * k, y + 2 * k]], .4) + poli([q[3], c2], .4), (o.w || 1.4) * .8) + (o.limpo ? '' : T(hachura([q[1], c, [x + 24 * k, y + 2 * k], q[0]], 78, 3.2 * k, .5), .8, .55) + T(hachura([c, c2, q[4], q[5], [x + 24 * k, y + 2 * k]], 62, 2 * k, .5), 1.1, .85) + T(hachura([q[3], q[4], c2], 40, 2.6 * k, .4), .9, .7) + T(poli([[x + 34 * k, y - 28 * k], [x + 37 * k, y - 23 * k], [x + 35 * k, y - 20 * k]], .4) + poli([[x + 10 * k, y - 10 * k], [x + 14 * k, y - 6 * k]], .4), .9)) };
  };
  // nuvem: gomos fundidos, base reta e sombra leve
  const nuvem = (cx, cy, rx, ry, o = {}) => {
    const g = [[-.72, .1, .26], [-.42, -.22, .4], [0, -.42, .52], [.4, -.16, .42], [.74, .12, .25], [-.14, .08, .42], [.24, .1, .4]].map(([a, b, k]) => [cx + a * rx, cy + b * ry, rx * k * entre(.92, 1.06), ry * k * 1.35]);
    const e = (q, m = 0) => { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; p.push([q[0] + Math.cos(a) * (q[2] - m), Math.min(cy + ry * .5 - m, q[1] + Math.sin(a) * (q[3] - m))]); } p.push(p[0]); return curva(p, 0) + 'Z'; };
    const w = o.w || 1.2, fora = g.map(q => e(q)).join(''), dentro = g.map(q => e(q, w * .75)).join('');
    const arc = (q, a0, a1) => curva([0, .25, .5, .75, 1].map(u => { const a = a0 + (a1 - a0) * u; return [q[0] + Math.cos(a) * q[2] * .96, q[1] + Math.sin(a) * q[3] * .96]; }), .3);
    return { b: fora, s: (o.semLinha ? '' : T(fora, w * 1.4, o.op || .8)) + M(dentro) + T(arc(g[5], -2.7, -1.3) + arc(g[6], -2, -.4) + arc(g[1], -.9, .2) + arc(g[3], -2.6, -1.7), w * .8, o.limpo ? .9 : .5) + (o.limpo ? '' : T(hachura([[cx - rx * .8, cy + ry * .44], [cx + rx * .82, cy + ry * .44], [cx + rx * .6, cy + ry * .16], [cx - rx * .5, cy + ry * .2]], -14, 3.2, .7), w * .65, .5) + T(hachura([[cx + rx * .2, cy + ry * .3], [cx + rx * .8, cy + ry * .3], [cx + rx * .72, cy - ry * .05], [cx + rx * .4, cy + ry * .02]], -14, 3, .7), w * .65, .5)) };
  };
  // água: riscos deitados, curtos longe e longos perto. dentro(x,y) limita a margem
  const agua = (x0, x1, y0, y1, n, dentro = () => true, k = 1) => { let d = ''; for (let i = 0; i < n; i++) { const t = r() ** 1.3, y = y0 + (y1 - y0) * t, L = (6 + 34 * t) * entre(.5, 1.3) * k, x = entre(x0, x1 - L); if (!dentro(x, y) || !dentro(x + L, y)) continue; d += `M${f(x)} ${f(y)}q${f(L * .25)} ${f(-1.4 * k)} ${f(L * .5)} 0t${f(L * .5)} ${f(j(.6))}`; } return d; };
  // reflexo: a silhueta de cabeça para baixo, em tiras partidas
  const reflexo = (cx, y0, H, meia, passo = 3) => { let d = ''; for (let y = y0 + 1; y < y0 + H; y += passo * entre(.8, 1.2)) { const t = (y - y0) / H, m = meia(t); let x = cx - m + j(3); while (x < cx + m) { const L = Math.min(entre(6, 20), cx + m - x + j(3)); if (L > 1.5) d += `M${f(x)} ${f(y)}q${f(L * .5)} ${f(j(1.4))} ${f(L)} ${f(j(.6))}`; x += L + entre(1, 5 + t * 6); } } return d; };
  // poste de madeira com espessura
  const poste = (x, y, h, l, o = {}) => { const q = [[x, y], [x + l * .06, y - h], [x + l, y - h - l * .1], [x + l, y + 1]], g = [[x + l, y + 1], [x + l, y - h - l * .1], [x + l * 1.35, y - h - l * .45], [x + l * 1.35, y - l * .3]], t = [q[1], q[2], g[2], [x + l * .45, y - h - l * .4]]; const w = o.w || 1.2;
    return { b: area(q) + area(g) + area(t), s: M(area(q) + area(g) + area(t)) + T(area(q) + area(g) + area(t), w) + (o.limpo ? '' : T(hachura(g, 82, 1.5, .3), .9, .85) + T(curva([[x + l * .3, y - h * .95], [x + l * .36, y - h * .5], [x + l * .3, y - h * .08]], .4) + curva([[x + l * .65, y - h * .8], [x + l * .6, y - h * .3]], .4) + elipse(x + l * .5, y - h * .62, l * .1, l * .18, 1, .1), w * .55, .75)) }; };
  const coqueiro = (x, y, h, o = {}) => {
    const inc = o.inc ?? .22, tx = x + h * inc, ty = y - h, w = h * .035, m = u => [x + h * inc * u ** 1.7, y - h * u, w * (1.55 - .95 * u + (u < .06 ? .5 : 0))], US = [0, .05, .2, .4, .6, .8, 1], A = US.map(u => { const q = m(u); return [q[0] - q[2], q[1]]; }), B = US.map(u => { const q = m(u); return [q[0] + q[2], q[1]]; }).reverse(), b = area([...A, ...B]); let an = '', fo = '', bb = '';
    for (let i = 1; i < 21; i++) { const q = m(i / 21); an += `M${f(q[0] - q[2] * .86)} ${f(q[1])}q${f(q[2] * .86)} ${f(q[2] * .7)} ${f(q[2] * 1.72)} 0`; }
    [-2.9, -2.45, -1.95, -1.45, -.95, -.5, -.05, .35, 2.8].forEach((a, i) => { const L = h * entre(.36, .46), ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .6 + L * .42, mx = tx + Math.cos(a) * L * .55, my = ty + Math.sin(a) * L * .75 - L * .06, C1 = [], C2 = [];
      for (let z = 0; z <= 9; z++) { const u = z / 9, X0 = (1 - u) ** 2 * tx + 2 * u * (1 - u) * mx + u * u * ex, Y0 = (1 - u) ** 2 * ty + 2 * u * (1 - u) * my + u * u * ey, g = L * .15 * Math.sin(Math.PI * Math.min(1, u * .85 + .12)); C1.push([X0 + g * .1, Y0 - g * .45]); C2.push([X0 + Math.cos(a) * g * .4, Y0 + g * 1.25], [X0 + Math.cos(a) * g * .1, Y0 + g * .5]); }
      const p = area([...C1, ...C2.reverse()]); bb += p; fo += M(p) + T(p, o.w || 1) + T(`M${f(tx)} ${f(ty)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`, .9) + (o.limpo ? '' : T(hachura([...C1, ...C2], 90 - Math.cos(a) * 40, 3, .3), .7, .7)); });
    return { b, folha: bb, s: M(b) + T(curva(A, .2) + curva(B, .2) + reta(...B[B.length - 1], ...A[0], .2), o.w || 1.2) + T(an, (o.w || 1.2) * .7, .85) + fo + [[-3, 3], [3, 4], [0, 6]].map(q => { const e = elipse(tx + q[0] * h * .008, ty + q[1] * h * .008, h * .02, h * .023, 1, .1); return M(e) + T(e, 1); }).join('') };
  };
  const passaros = l => T(l.map(([x, y, k]) => `M${f(x - 11 * k)} ${f(y - 4 * k)}q${f(6 * k)} ${f(-5 * k)} ${f(11 * k)} ${f(4 * k)}q${f(5 * k)} ${f(-9 * k)} ${f(12 * k)} ${f(-5 * k)}`).join(''), 1.4);
  return { semente, r, j, entre, curva, reta, poli, elipse, pElipse, gomos, area, hachura, capim, T, M, C, G, X, folhas, gancho, monte, copa, galho, tronco, arvore, pinheiro, casa, quebra, altura, serra, relva, tufos, pedra, nuvem, agua, reflexo, poste, coqueiro, passaros };
})();

const FOLHA_CLARA = '--ink:#2b2c33;--folha:#ffffff;--guia:#a8325c';
