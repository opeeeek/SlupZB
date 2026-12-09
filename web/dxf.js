/* SłupŻB – eksport rysunku zbrojenia słupa do pliku DXF (AutoCAD R12, ASCII).
   Arkusz w milimetrach papieru: widok słupa w skali 1:K, przekrój 1:Ks, zestawienie stali. */
(function () {
'use strict';
const SZX = window.SZX = {};
// tekst DXF: znak średnicy %%c, pozostałe znaki spoza ASCII jako \U+XXXX
const enc = t => String(t).replace(/[⌀ØøΦ]/g, '%%c').replace(/°/g, '%%d').replace(/±/g, '%%p')
  .replace(/[^\x20-\x7e]/g, ch => '\\U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'));
const LAYERS = [['BETON', 7, 'CONTINUOUS'], ['PODPORY', 8, 'CONTINUOUS'], ['OSIE', 8, 'CENTER'], ['STRZEMIONA', 1, 'CONTINUOUS'],
  ['ZBR_PODLUZNE', 5, 'CONTINUOUS'], ['ZBR_STARTOWE', 4, 'CONTINUOUS'], ['SZPILKI', 6, 'CONTINUOUS'],
  ['WYMIARY', 8, 'CONTINUOUS'], ['OPISY', 7, 'CONTINUOUS'], ['TABELA', 7, 'CONTINUOUS'], ['PRZEKROJE', 7, 'CONTINUOUS'], ['KOTY', 3, 'CONTINUOUS']];

function writer() {
  const o = [], bb = [Infinity, Infinity, -Infinity, -Infinity];
  const n = v => { const r = Math.round(v * 1000) / 1000; return Object.is(r, -0) ? '0' : String(r); };
  const add = (...a) => { for (let i = 0; i < a.length; i += 2) o.push(String(a[i]), String(a[i + 1])); };
  const ext = (x, y) => { if (!isFinite(x) || !isFinite(y)) return; bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y); };
  const W = {
    line(x1, y1, x2, y2, L) { add(0, 'LINE', 8, L, 10, n(x1), 20, n(y1), 30, 0, 11, n(x2), 21, n(y2), 31, 0); ext(x1, y1); ext(x2, y2); },
    circle(x, y, r, L) { add(0, 'CIRCLE', 8, L, 10, n(x), 20, n(y), 30, 0, 40, n(r)); ext(x - r, y - r); ext(x + r, y + r); },
    arc(x, y, r, a0, a1, L) { add(0, 'ARC', 8, L, 10, n(x), 20, n(y), 30, 0, 40, n(r), 50, n(a0), 51, n(a1)); ext(x - r, y - r); ext(x + r, y + r); },
    // pręt w przekroju – wypełnione koło (polilinia o szerokości r z dwóch łuków)
    dot(x, y, r, L) { const w = r; add(0, 'POLYLINE', 8, L, 66, 1, 10, 0, 20, 0, 30, 0, 70, 1, 40, n(w), 41, n(w));
      add(0, 'VERTEX', 8, L, 10, n(x - r / 2), 20, n(y), 30, 0, 42, 1); add(0, 'VERTEX', 8, L, 10, n(x + r / 2), 20, n(y), 30, 0, 42, 1); add(0, 'SEQEND', 8, L); ext(x - r, y - r); ext(x + r, y + r); },
    text(x, y, h, t, L, al, rot) {
      const s = enc(t), j = al === 'c' ? 1 : al === 'r' ? 2 : 0;
      add(0, 'TEXT', 8, L, 10, n(x), 20, n(y), 30, 0, 40, n(h), 1, s);
      if (rot) add(50, n(rot));
      if (j) add(72, j, 11, n(x), 21, n(y), 31, 0);
      const w = String(t).length * h * 0.6;
      if (rot) { ext(x - h, y); ext(x, y + w); } else { const x0 = j === 1 ? x - w / 2 : j === 2 ? x - w : x; ext(x0, y); ext(x0 + w, y + h); }
    },
    pline(pts, L, closed) { for (let i = 0; i < pts.length - 1; i++) W.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], L); if (closed && pts.length > 2) W.line(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1], L); },
    rrect(x0, y0, x1, y1, r, L) {
      r = Math.max(0, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2));
      W.line(x0 + r, y0, x1 - r, y0, L); W.line(x1, y0 + r, x1, y1 - r, L); W.line(x1 - r, y1, x0 + r, y1, L); W.line(x0, y1 - r, x0, y0 + r, L);
      if (r > 0) { W.arc(x1 - r, y0 + r, r, 270, 360, L); W.arc(x1 - r, y1 - r, r, 0, 90, L); W.arc(x0 + r, y1 - r, r, 90, 180, L); W.arc(x0 + r, y0 + r, r, 180, 270, L); }
    },
    dimH(x1, x2, y, label, h) { h = h || 2; const L = 'WYMIARY'; W.line(x1, y, x2, y, L); [x1, x2].forEach(x => { W.line(x, y - 1.2, x, y + 1.2, L); W.line(x - 0.7, y - 0.7, x + 0.7, y + 0.7, L); }); if (label) W.text((x1 + x2) / 2, y + 0.8, h, label, 'WYMIARY', 'c'); },
    dimV(x, y1, y2, label, h) { h = h || 2; const L = 'WYMIARY'; W.line(x, y1, x, y2, L); [y1, y2].forEach(y => { W.line(x - 1.2, y, x + 1.2, y, L); W.line(x - 0.7, y - 0.7, x + 0.7, y + 0.7, L); }); if (label) W.text(x - 0.8, (y1 + y2) / 2, h, label, 'WYMIARY', 'c', 90); },
    bbox: () => bb.slice(),
    out: () => o,
  };
  return W;
}

SZX.build = function (R, S) {
  const U = window.SZ, fmt = (v, dp) => U.fmt(v, dp).replace(/[\s   ]/g, '');
  const g = R.g, lay = R.lay, A = R.anch, T = R.ties, sc = R.sched, cov = R.cov, det = S.det;
  const L = g.L, hTop = det.hTop, found = det.base === 'found', cont = det.top === 'cont';
  const sch0 = R.sched || {}, lT = sch0.lapTop != null ? sch0.lapTop : A.l0, lS = sch0.lapSt != null ? sch0.lapSt : A.l0;
  const zTop = L + hTop + (cont ? lT : 0), zBot = found ? -det.hF : -A.l0 * 0.5;
  const K = [20, 25, 50, 75, 100].find(k => (zTop - zBot) / k <= 260) || 125;
  const Ks = Math.max(g.b, g.h) <= 800 ? 10 : 20;
  const D = writer();
  const depth = g.dir.y.depth;
  const ox = 40, X = x => ox + x / K, Y = z => z / K;
  // ================= WIDOK
  if (found) { const fw = depth + 1200; D.pline([[X(depth / 2 - fw / 2), Y(0)], [X(depth / 2 + fw / 2), Y(0)], [X(depth / 2 + fw / 2), Y(zBot)], [X(depth / 2 - fw / 2), Y(zBot)]], 'BETON', true); }
  D.pline([[X(0), Y(0)], [X(depth), Y(0)], [X(depth), Y(L)], [X(0), Y(L)]], 'BETON', true);
  { const sw = depth + 1400; D.pline([[X(depth / 2 - sw / 2), Y(L)], [X(depth / 2 + sw / 2), Y(L)], [X(depth / 2 + sw / 2), Y(L + hTop)], [X(depth / 2 - sw / 2), Y(L + hTop)]], 'BETON', true); }
  if (cont) { D.line(X(0), Y(L + hTop), X(0), Y(zTop), 'OSIE'); D.line(X(depth), Y(L + hTop), X(depth), Y(zTop), 'OSIE'); }
  const main = sc.rows.find(r => r.kind === 'main'), start = sc.rows.find(r => r.kind === 'start');
  const ysB = lay.bars.map(q => q.y);
  [Math.min(...ysB), Math.max(...ysB)].forEach((xx, i) => {
    const zEnd = cont ? zTop : L + hTop - cov.cnom - lay.dt - main.d;
    const CK = R.crank, sg = i === 0 ? 1 : -1;
    if (cont && CK && CK.ek > 0) D.pline([[X(xx), Y(0)], [X(xx), Y(CK.z0)], [X(xx + sg * CK.ek), Y(CK.z1)], [X(xx + sg * CK.ek), Y(zEnd)]], 'ZBR_PODLUZNE');   // odgięcie 1:6 w węźle (butelkowanie)
    else D.line(X(xx), Y(0), X(xx), Y(zEnd), 'ZBR_PODLUZNE');
    if (cont && CK && CK.ek > 0) D.line(X(xx), Y(L + hTop), X(xx), Y(zEnd), 'ZBR_STARTOWE');   // pręty słupa wyżej (zakład)
    if (!cont) D.line(X(xx), Y(zEnd), X(xx + (i === 0 ? 1 : -1) * main.leg), Y(zEnd), 'ZBR_PODLUZNE');
    const xs = xx + (i === 0 ? 1 : -1) * main.d;
    if (found && start) { const zb = -(det.hF - det.cF - 20); D.pline([[X(xs + (i === 0 ? -1 : 1) * start.leg), Y(zb)], [X(xs), Y(zb)], [X(xs), Y(lS)]], 'ZBR_STARTOWE'); }
  });
  T.pos.forEach(z => D.line(X(lay.dt + cov.cnom), Y(z), X(depth - cov.cnom - lay.dt), Y(z), 'STRZEMIONA'));
  // wymiary
  const xd = X(0) - 14;
  D.dimV(xd, Y(0), Y(L), fmt(L, 0)); D.dimV(xd, Y(L), Y(L + hTop), fmt(hTop, 0)); D.dimV(xd - 8, Y(0), Y(found ? lS : A.l0), 'l0=' + fmt(found ? lS : A.l0, 0));
  if (cont) D.dimV(xd - 8, Y(L + hTop), Y(zTop), 'l0=' + fmt(lT, 0));
  const xr = X(depth) + 10;
  [[50, T.zBot, T.sRed], [T.zBot, L - T.zTop, T.s], [L - T.zTop, L - 50, T.sRed]].filter(q => q[1] - q[0] > 1).forEach(([a, b, s]) => { D.dimV(xr, Y(a), Y(b), ''); D.text(xr + 3, (Y(a) + Y(b)) / 2, 2, `${fmt(b - a, 0)}: %%c${lay.dt} co ${fmt(s, 0)}`, 'OPISY'); });
  // opisy pozycji
  const xl = X(depth) + 70;
  let yl = Y(L * 0.75);
  sc.rows.forEach(r => { D.circle(xl, yl, 3, 'OPISY'); D.text(xl, yl - 1, 2.5, String(r.pos), 'OPISY', 'c'); D.text(xl + 5, yl - 1, 2.5, `${r.n} %%c${r.d} l=${fmt(r.len, 0)}`, 'OPISY'); yl -= 9; });
  // oś konstrukcyjna słupa z oznaczeniem w kółku (S.axes) i koty wysokościowe (S.lev) – jak w zakładce Zbrojenie słupa
  const bubble = (x, y, t, r) => { D.circle(x, y, r, 'OSIE'); D.text(x, y - r * 0.42, r * 0.95, t, 'OSIE', 'c'); };
  if (S.axes && S.axes.on) { const ya = Y(zBot) - 6; D.line(X(depth / 2), Y(zTop) + 3, X(depth / 2), ya, 'OSIE'); bubble(X(depth / 2), ya - 4, S.axes.h, 4); }
  { const LV = window.EC2.colLevels ? window.EC2.colLevels(S) : null;
    if (S.lev && S.lev.on && LV) {
      const lf = v => window.EC2.levFmt(v), rl = q => (q.rel !== null ? ` (${lf(q.rel)})` : ''), fw = found ? depth + 1200 : 0, sw = depth + 1400;
      const xe = Math.max(X(depth / 2 + sw / 2), found ? X(depth / 2 + fw / 2) : 0) + 3, xk = xe + 8;
      const mark = (z, up, t1, t2, x0) => { const y = Y(z); D.line(x0, y, xe + 46, y, 'KOTY');
        if (up) D.pline([[xk, y], [xk - 1.6, y - 2.6], [xk + 1.6, y - 2.6]], 'KOTY', true); else D.pline([[xk, y], [xk - 1.6, y + 2.6], [xk + 1.6, y + 2.6]], 'KOTY', true);
        D.text(xk + 3, up ? y - 3.6 : y + 0.8, 2.5, t1, 'KOTY'); D.text(xk + 3, up ? y - 6.4 : y + 4, 1.8, t2, 'KOTY'); };
      mark(0, false, lf(LV.base.v), (found ? 'góra fundamentu' : 'góra stropu niższego') + rl(LV.base), found ? X(depth / 2 + fw / 2) : X(depth));
      mark(L, true, lf(LV.top.v), 'spód stropu / belki' + rl(LV.top), X(depth / 2 + sw / 2));
      mark(L + hTop, false, lf(LV.slab.v), 'góra stropu' + rl(LV.slab), X(depth / 2 + sw / 2));
    }
  }
  D.text(ox, Y(zTop) + 8, 3.5, `${S.meta.name || 'Słup'} – widok, skala 1:${K}`, 'OPISY');
  // ================= PRZEKRÓJ A–A (1:Ks)
  const sx = xl + 90, sy = Y(L * 0.6), Xs = x => sx + x / Ks, Ys = y => sy - y / Ks;
  D.text(sx, sy + 14, 3.5, `Przekrój A-A, skala 1:${Ks}`, 'OPISY');
  if (g.round) {
    D.circle(Xs(g.D / 2), Ys(g.D / 2), g.D / 2 / Ks, 'PRZEKROJE');
    if (g.ring) D.circle(Xs(g.D / 2), Ys(g.D / 2), g.Di / 2 / Ks, 'PRZEKROJE');
    D.circle(Xs(g.D / 2), Ys(g.D / 2), (g.D / 2 - cov.cnom - lay.dt / 2) / Ks, 'STRZEMIONA');
    if (lay.Rti) D.circle(Xs(g.D / 2), Ys(g.D / 2), lay.Rti / Ks, 'STRZEMIONA');
    D.dimH(Xs(0), Xs(g.D), Ys(0) + 6, 'D=' + fmt(g.D, 0));
  } else if (g.isPoly) {
    D.pline(g.outline.map(([x, y]) => [Xs(x), Ys(y)]), 'PRZEKROJE', true);
    const o = cov.cnom + lay.dt / 2, r = (lay.rin + lay.dt / 2) / Ks;
    g.ties.forEach(t => D.rrect(Xs(t.x0 + o), Ys(t.y1 - o), Xs(t.x1 - o), Ys(t.y0 + o), r, 'STRZEMIONA'));
    lay.pins.forEach(p => { if (p.dir === 'v') D.line(Xs(p.x), Ys(p.y0), Xs(p.x), Ys(p.y1), 'SZPILKI'); else D.line(Xs(p.x0), Ys(p.y), Xs(p.x1), Ys(p.y), 'SZPILKI'); });
    D.dimH(Xs(0), Xs(g.b), Ys(0) + 6, fmt(g.b, 0)); D.dimV(Xs(0) - 6, Ys(g.h), Ys(0), fmt(g.h, 0));
  } else {
    D.pline([[Xs(0), Ys(0)], [Xs(g.b), Ys(0)], [Xs(g.b), Ys(g.h)], [Xs(0), Ys(g.h)]], 'PRZEKROJE', true);
    const cf = lay.cf || { top: cov.cnom, bot: cov.cnom, lft: cov.cnom, rgt: cov.cnom }, h2 = lay.dt / 2, r = (lay.rin + lay.dt / 2) / Ks;
    const oL = cf.lft + h2, oR = cf.rgt + h2, oT = cf.top + h2, oB = cf.bot + h2;
    D.rrect(Xs(oL), Ys(g.h - oB), Xs(g.b - oR), Ys(oT), r, 'STRZEMIONA');
    // elementy wewnętrzne (geometria w mm układu przekroju, łuki jako łamane): szpilki z hakami, strzemiona wewnętrzne, romb
    const arcP = (c, R, t0, t1) => { const n = Math.max(3, Math.ceil(Math.abs(t1 - t0) / 0.2)), out = []; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; out.push([c[0] + R * Math.cos(t), c[1] + R * Math.sin(t)]); } return out; };
    const toD = P => P.map(q => [Xs(q[0]), Ys(q[1])]), pe = d => (S.stir.pinExt !== 'auto' && +S.stir.pinExt > 0 ? +S.stir.pinExt : Math.max(10 * d, 75));
    lay.pins.forEach(p => {
      if (!p.A || !p.B) return;
      const cA = [p.A.x, p.A.y], cB = [p.B.x, p.B.y], ul = Math.hypot(cB[0] - cA[0], cB[1] - cA[1]) || 1, u = [(cB[0] - cA[0]) / ul, (cB[1] - cA[1]) / ul], fn = Math.atan2(u[0], -u[1]), a = (p.hA || 135) * Math.PI / 180, b = (p.hB || p.hA || 135) * Math.PI / 180, L = pe(p.dp || lay.dt);
      const aA = fn + a, aB = fn - b, pA = [cA[0] + p.A.R * Math.cos(aA), cA[1] + p.A.R * Math.sin(aA)], pB = [cB[0] + p.B.R * Math.cos(aB), cB[1] + p.B.R * Math.sin(aB)];
      const eA = [pA[0] - Math.sin(aA) * L, pA[1] + Math.cos(aA) * L], eB = [pB[0] + Math.sin(aB) * L, pB[1] - Math.cos(aB) * L];
      D.pline(toD([eA, ...arcP(cA, p.A.R, aA, fn), ...arcP(cB, p.B.R, fn, aB), eB]), 'SZPILKI');
    });
    (lay.inner || []).forEach(q => { const off = (lay.dt + q.dp) / 2 * 0.75, x0 = q.dir === 'h' ? q.x0 : q.x0 + off, x1 = q.dir === 'h' ? q.x1 : q.x1 - off, y0 = q.dir === 'h' ? q.y0 + off : q.y0, y1 = q.dir === 'h' ? q.y1 - off : q.y1; D.rrect(Xs(x0), Ys(y1), Xs(x1), Ys(y0), q.r / Ks, 'STRZEMIONA'); });
    (lay.diamond || []).forEach(q => {
      const K = {}; lay.bars.forEach(b => { K[b.key] = b; }); const C4 = q.keys.map(kk => K[kk]); if (C4.some(c => !c)) return;
      const W = window.SZD.wrapPath(C4.map(c => [c.x, c.y]), q.r), P = [];
      W.T.forEach((t, i) => { const t2 = W.T[(i + 1) % 4], c = C4[(i + 1) % 4]; let a1 = t2.an; while (a1 < t.an) a1 += 2 * Math.PI; P.push(t.p0, ...arcP([c.x, c.y], q.r, t.an, a1)); });
      D.pline(toD(P), 'STRZEMIONA', true);
    });
    D.dimH(Xs(0), Xs(g.b), Ys(0) + 6, fmt(g.b, 0)); D.dimV(Xs(0) - 6, Ys(g.h), Ys(0), fmt(g.h, 0));
  }
  lay.bars.forEach(b => D.dot(Xs(b.x), Ys(b.y), Math.max(0.6, b.d / Ks), 'ZBR_PODLUZNE'));
  if (S.axes && S.axes.on && S.axes.sec) {   // osie przez środek przekroju z oznaczeniami
    const sb = g.round ? g.D : g.b, shh = g.round ? g.D : g.h, xc = g.round ? g.D / 2 : g.xc !== undefined ? g.xc : g.b / 2, yc = g.round ? g.D / 2 : g.yc !== undefined ? g.yc : g.h / 2;
    D.line(Xs(0) - 3, Ys(yc), Xs(sb) + 5, Ys(yc), 'OSIE'); bubble(Xs(sb) + 8, Ys(yc), S.axes.h, 3);
    D.line(Xs(xc), Ys(0) + 3, Xs(xc), Ys(shh) - 4, 'OSIE'); D.line(Xs(xc), Ys(shh) - 9.2, Xs(xc), Ys(shh) - 11, 'OSIE'); bubble(Xs(xc), Ys(shh) - 14, S.axes.b, 3);
  }
  D.text(sx, Ys(g.h) - 8, 2.5, `${lay.n} %%c${lay.dmax}, strz. %%c${lay.dt}, cnom=${cov.cnom}`, 'OPISY');
  // ================= ZESTAWIENIE STALI
  const cols = [['Poz.', 12], ['Nazwa', 88], ['%%c', 12], ['l [mm]', 20], ['n [szt.]', 18], ['L [m]', 20], ['m [kg]', 20]];
  const tw = cols.reduce((a, c) => a + c[1], 0), rh = 6, ty0 = Ys(g.h) - 25;
  const lines = [cols.map(c => c[0]), ...sc.rows.map(r => [r.pos, r.name, r.d, fmt(r.len, 0), r.n, fmt(r.tot, 2), fmt(r.kg, 1)]), ['', 'Razem', '', '', '', '', fmt(sc.tot, 1)]];
  D.text(sx, ty0 + 4, 3, 'Zestawienie stali', 'TABELA');
  lines.forEach((ln, i) => {
    const yy = ty0 - i * rh;
    D.line(sx, yy, sx + tw, yy, 'TABELA');
    let xx = sx;
    ln.forEach((t, j) => { const cw = cols[j][1], numc = j !== 1 && i > 0; D.text(numc ? xx + cw - 1.2 : xx + 1.2, yy - rh + 1.6, i === 0 ? 2 : 2.2, String(t).slice(0, j === 1 ? 40 : 14), 'TABELA', numc ? 'r' : 'l'); xx += cw; });
  });
  const yEnd = ty0 - lines.length * rh;
  D.line(sx, yEnd, sx + tw, yEnd, 'TABELA');
  { let xx = sx; [0, ...cols.map(q => q[1])].forEach(cw => { xx += cw; D.line(xx, ty0, xx, yEnd, 'TABELA'); }); }

  // ================= WYCIĄGI PRĘTÓW (jak w BelkaŻB 2.18): pręty podłużne w skali widoku, strzemiona i szpilki w skali przekroju
  {
    const Z = window.SZD, hA = S.stir.hookA === 90 ? 90 : 135, rad = Math.PI / 180, km = d => (d <= 16 ? 4 : 7);
    let y0 = yEnd - 12;
    D.text(sx, y0, 3, `Wyciągi prętów (podłużne 1:${K}, strzemiona 1:${Ks}; wymiary osiowe [mm], strzemiona – zewnętrzne)`, 'OPISY');
    y0 -= 9;
    const lab = (x, y, r, t) => { D.circle(x + 3, y, 2.2, 'OPISY'); D.text(x + 3, y - 0.9, 1.8, String(r.pos), 'OPISY', 'c'); D.text(x + 7, y - 1, 2.5, t || `${r.n} %%c${r.d}`, 'OPISY'); };
    sc.rows.filter(r => r.kind !== 'tie' && r.kind !== 'pin').forEach(r => {
      const Lr = r.kind === 'start' ? 'ZBR_STARTOWE' : 'ZBR_PODLUZNE', xa = sx + 30;
      if (r.shape === 'L') {
        const lg = Math.max(4, r.leg / K), xb = xa + r.straight / K, yb = y0 - lg - 1, phm = km(r.d) * r.d, rr = Math.min(lg * 0.8, (phm / 2 + r.d / 2) / K);
        D.line(xa, yb + lg, xa, yb + rr, Lr); if (rr > 0.05) D.arc(xa + rr, yb + rr, rr, 180, 270, Lr); D.line(xa + rr, yb, xb, yb, Lr);
        lab(sx, yb, r); D.text((xa + xb) / 2, yb - 3, 2, fmt(r.straight, 0), 'WYMIARY', 'c'); D.text(xa - 1, yb + lg / 2, 2, fmt(r.leg, 0), 'WYMIARY', 'r');
        D.text(xa + 2, yb + 1, 1.8, `φm = ${fmt(phm, 0)}`, 'OPISY'); D.text(xb + 6, yb - 1, 2.5, `l = ${fmt(r.len, 0)}`, 'OPISY'); y0 = yb - 9;
      } else if (r.shape === 'K') {
        const yb = y0 - 3, x1 = xa + r.a / K, x2 = x1 + r.lk / K, x3 = x2 + r.b / K, e = r.ek / K;
        D.pline([[xa, yb], [x1, yb], [x2, yb + e], [x3, yb + e]], Lr);
        lab(sx, yb, r); D.text((xa + x1) / 2, yb + 0.8, 2, fmt(r.a, 0), 'WYMIARY', 'c'); D.text((x2 + x3) / 2, yb + e + 0.8, 2, fmt(r.b, 0), 'WYMIARY', 'c');
        D.text((x1 + x2) / 2, yb - 3, 1.8, `${fmt(r.lk, 0)}, e = ${fmt(r.ek, 0)} (1:6)`, 'OPISY', 'c'); D.text(x3 + 6, yb - 1, 2.5, `l = ${fmt(r.len, 0)}`, 'OPISY'); y0 = yb - 9;
      } else {
        const yb = y0 - 3, xb = xa + r.straight / K;
        D.line(xa, yb, xb, yb, Lr); lab(sx, yb, r); D.text((xa + xb) / 2, yb + 0.8, 2, fmt(r.straight, 0), 'WYMIARY', 'c'); D.text(xb + 6, yb - 1, 2.5, `l = ${fmt(r.len, 0)}`, 'OPISY'); y0 = yb - 9;
      }
    });
    let sx0 = sx, sRowH = 0; y0 -= 4;
    sc.rows.filter(r => r.kind === 'tie' || r.kind === 'pin').forEach(r => {
      const phm = km(r.d) * r.d, rc = (phm / 2 + r.d / 2) / Ks, i0 = r.d / 2 / Ks;
      const Bp = r.shape === 'S' ? (r.bt + r.d) / Ks : r.shape === 'O' || r.shape === 'H' ? (r.Dt + r.d) / Ks : r.shape === 'D' ? r.dw / Ks : 0, Hp = r.shape === 'S' ? (r.ht + r.d) / Ks : r.shape === 'O' ? Bp : r.shape === 'D' ? r.dh / Ks : r.shape === 'H' ? 4 * Math.max(4, Math.min(r.pitch / Ks, 12)) : (r.len - 2 * r.hook) / Ks;
      const w = Math.max(Bp, 10) + 50;
      if (sx0 + w > sx + 210 && sx0 > sx) { sx0 = sx; y0 -= sRowH + 16; sRowH = 0; }
      const ax = sx0 + 18, top = y0 - 7, bot = top - Hp;
      lab(sx0, y0 + 1, r, `${r.n} szt. %%c${r.d}  l = ${fmt(r.len, 0)}`);
      const hA1 = r.hA || hA, hB1 = r.hB || hA1;
      if (r.shape === 'S') {
        const hA = hA1;
        const bw0 = Bp - 2 * i0, bh0 = Hp - 2 * i0, f = 100 / Math.max(bw0, bh0, 1);
        const G = Z.stirSkew(bw0 * f, bh0 * f, hA, Math.max(12, Math.min(r.hook / Ks * f * 1.15, bw0 * f * 0.45, 30)));
        const M = p => [ax + i0 + p[0] / f, top - i0 - p[1] / f];
        Z.filletGeom(G.pts, Math.max(2.5, rc * f)).forEach(q => {
          if (q.L) { const P = M(q.L[0]), Q = M(q.L[1]); D.line(P[0], P[1], Q[0], Q[1], 'STRZEMIONA'); return; }
          const c = M(q.A.c), t1 = M(q.A.t1), t2 = M(q.A.t2), an = P => Math.atan2(P[1] - c[1], P[0] - c[0]) * 180 / Math.PI;
          if (-q.A.cr > 0) D.arc(c[0], c[1], q.A.r / f, an(t1), an(t2), 'STRZEMIONA'); else D.arc(c[0], c[1], q.A.r / f, an(t2), an(t1), 'STRZEMIONA'); });
        const val = { B: fmt(r.bt + r.d, 0), H: fmt(r.ht + r.d, 0), e: fmt(r.hook, 0) };
        const P = G.labs.map(([Mp, dir, ns, kk]) => { const h = kk === 'e' ? 1.6 : 2; return Object.assign(Z.segLabPos(Mp, dir, ns, h * f, (kk === 'e' ? 0.6 : 0.8) * f), { kk, h }); });
        const he = P.filter(q => q.kk === 'e'), tight = he.length === 2 && Math.hypot(he[0].x - he[1].x, he[0].y - he[1].y) < 1.6 * f * (1 + 0.6 * val.e.length);
        P.forEach((q, i) => { if (tight && i === 4) return; const X0 = M([q.x, q.y]); D.text(X0[0], X0[1], q.h, tight && i === 5 ? '2×' + val.e : val[q.kk], 'WYMIARY', 'c', q.rot ? -q.rot : 0); });
        D.text(ax + Bp + 4, top - 4, 1.8, hA1 === hB1 ? `haki ${hA1}°` : `haki ${hA1}° + ${hB1}°`, 'OPISY');
      } else if (r.shape === 'P') {
        const xx = ax + 4, Rk = rc, eT = r.hook / Ks, a = hA1, a2 = hB1, cT = [xx + Rk, top - Rk], cB = [xx + Rk, bot + Rk];
        D.line(xx, cT[1], xx, cB[1], 'SZPILKI');
        D.arc(cT[0], cT[1], Rk, 180 - a, 180, 'SZPILKI'); const tE = [cT[0] + Rk * Math.cos((180 - a) * rad), cT[1] + Rk * Math.sin((180 - a) * rad)]; D.line(tE[0], tE[1], tE[0] + eT * Math.sin((180 - a) * rad), tE[1] - eT * Math.cos((180 - a) * rad), 'SZPILKI');
        D.arc(cB[0], cB[1], Rk, 180, 180 + a2, 'SZPILKI'); const bE = [cB[0] + Rk * Math.cos((180 + a2) * rad), cB[1] + Rk * Math.sin((180 + a2) * rad)]; D.line(bE[0], bE[1], bE[0] - eT * Math.sin((180 + a2) * rad), bE[1] + eT * Math.cos((180 + a2) * rad), 'SZPILKI');
        D.dimV(xx - 6, bot, top, fmt(r.len - 2 * r.hook, 0)); D.text(xx + 2 * Rk + 4, top - 2, 1.8, `hak ${a}° ${fmt(r.hook, 0)}`, 'OPISY'); D.text(xx + 2 * Rk + 4, bot + 1, 1.8, `hak ${a2}° ${fmt(r.hook, 0)}`, 'OPISY');
      } else if (r.shape === 'O') {
        const R0 = r.Dt / 2 / Ks, cx = ax + R0, cy = top - R0, ag = 12, hl = Math.min(r.hook / Ks, R0 * 0.8);
        D.arc(cx, cy, R0, 90 + ag, 90 - ag, 'STRZEMIONA');
        const pA = [cx + R0 * Math.cos((90 + ag) * rad), cy + R0 * Math.sin((90 + ag) * rad)], pB = [cx + R0 * Math.cos((90 - ag) * rad), cy + R0 * Math.sin((90 - ag) * rad)];
        D.line(pA[0], pA[1], pA[0] + hl * 0.92, pA[1] - hl * 0.4, 'STRZEMIONA'); D.line(pB[0], pB[1], pB[0] - hl * 0.92, pB[1] - hl * 0.4, 'STRZEMIONA');
        D.dimH(cx - R0, cx + R0, cy, '%%c' + fmt(r.Dt, 0) + ' (oś)');
      } else if (r.shape === 'D') {
        const w2 = r.dw / 2 / Ks, h2 = r.dh / 2 / Ks, cx = ax + w2, cy = top - h2, hl = Math.min(r.hook / Ks, h2 * 0.6);
        D.pline([[cx, top], [cx + w2, cy], [cx, top - 2 * h2], [cx - w2, cy]], 'STRZEMIONA', true);
        D.line(cx - 0.6, top, cx - 0.6 - hl * 0.25, top - hl, 'STRZEMIONA'); D.line(cx + 0.6, top, cx + 0.6 + hl * 0.25, top - hl, 'STRZEMIONA');
        D.dimH(cx - w2, cx + w2, top + 4, fmt(r.dw, 0)); D.dimV(cx + w2 + 5, top - 2 * h2, top, fmt(r.dh, 0));
        D.text(cx + w2 + 10, top - 2, 1.8, `romb, haki ${hA1 === hB1 ? hA1 + '°' : hA1 + '° + ' + hB1 + '°'} ${fmt(r.hook, 0)}`, 'OPISY');
      } else if (r.shape === 'H') {
        const bw = r.Dt / Ks, pt = Math.max(4, Math.min(r.pitch / Ks, 12)), n = 4;
        D.line(ax, top, ax + bw, top, 'STRZEMIONA');
        for (let i = 0; i < n; i++) { D.line(ax, top - i * pt, ax + bw, top - i * pt - pt / 2, 'STRZEMIONA'); D.line(ax + bw, top - i * pt - pt / 2, ax, top - (i + 1) * pt, 'OPISY'); }
        D.line(ax, top - n * pt, ax + bw, top - n * pt, 'STRZEMIONA');
        D.dimH(ax, ax + bw, top + 4, '%%c' + fmt(r.Dt, 0) + ' (oś)'); D.dimV(ax + bw + 5, top - 2 * pt, top - pt, 's=' + fmt(r.pitch, 0));
        D.text(ax + bw + 12, top - 2, 1.8, `spirala, zwojów ~${r.turns}, haki ${fmt(r.hook, 0)}`, 'OPISY');
      }
      D.text(sx0, bot - 7, 1.8, `φm = ${fmt(phm, 0)} (${km(r.d)}%%c), r = ${fmt(phm / 2, 0)}`, 'OPISY');
      sx0 += w + 14; sRowH = Math.max(sRowH, Hp + 18);
    });
  }

  // ================= nagłówek, tabele, zapis
  const bb = D.bbox();
  const H = [];
  const add = (...a) => { for (let i = 0; i < a.length; i += 2) H.push(String(a[i]), String(a[i + 1])); };
  add(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$DWGCODEPAGE', 3, 'ANSI_1250', 9, '$INSBASE', 10, 0, 20, 0, 30, 0,
    9, '$EXTMIN', 10, bb[0].toFixed(2), 20, bb[1].toFixed(2), 30, 0, 9, '$EXTMAX', 10, bb[2].toFixed(2), 20, bb[3].toFixed(2), 30, 0,
    9, '$LIMMIN', 10, bb[0].toFixed(2), 20, bb[1].toFixed(2), 9, '$LIMMAX', 10, bb[2].toFixed(2), 20, bb[3].toFixed(2), 9, '$LTSCALE', 40, 1, 9, '$TEXTSTYLE', 7, 'STANDARD', 9, '$INSUNITS', 70, 4, 9, '$MEASUREMENT', 70, 1, 0, 'ENDSEC');
  add(0, 'SECTION', 2, 'TABLES');
  add(0, 'TABLE', 2, 'LTYPE', 70, 3);
  add(0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, 0);
  add(0, 'LTYPE', 2, 'CENTER', 70, 0, 3, 'Center ____ _ ____', 72, 65, 73, 4, 40, 12, 49, 8, 49, -1.5, 49, 1, 49, -1.5);
  add(0, 'LTYPE', 2, 'DASHED', 70, 0, 3, 'Dashed __ __', 72, 65, 73, 2, 40, 4, 49, 2.5, 49, -1.5);
  add(0, 'ENDTAB');
  add(0, 'TABLE', 2, 'LAYER', 70, LAYERS.length + 1);
  add(0, 'LAYER', 2, '0', 70, 0, 62, 7, 6, 'CONTINUOUS');
  LAYERS.forEach(([nm, col, lt]) => add(0, 'LAYER', 2, nm, 70, 0, 62, col, 6, lt));
  add(0, 'ENDTAB');
  add(0, 'TABLE', 2, 'STYLE', 70, 1, 0, 'STYLE', 2, 'STANDARD', 70, 0, 40, 0, 41, 0.9, 50, 0, 71, 0, 42, 2.5, 3, 'arial.ttf', 4, '', 0, 'ENDTAB');
  add(0, 'ENDSEC');
  add(0, 'SECTION', 2, 'BLOCKS', 0, 'ENDSEC');
  add(0, 'SECTION', 2, 'ENTITIES');
  const body = D.out();
  const tail = ['0', 'ENDSEC', '0', 'EOF'];
  return H.concat(body, tail).join('\r\n') + '\r\n';
};
SZX.enc = enc;
})();
