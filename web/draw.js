/* SłupŻB – rysunki SVG: przekrój, schemat słupa, krzywe interakcji, wykresy na wysokości, rysunek zbrojenia */
(function () {
'use strict';
const D = window.SZD = {};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (v, dp) => {
  if (dp === undefined) dp = 2;
  if (v === null || v === undefined || typeof v !== 'number' || !isFinite(v)) return '—';
  let s = (Math.abs(v) < 0.5 * Math.pow(10, -dp) ? 0 : v).toFixed(dp);
  const neg = s[0] === '-'; if (neg) s = s.slice(1);
  let [i, f] = s.split('.'); i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (neg ? '−' : '') + i + (f !== undefined ? ',' + f : '');
};
// tekst z indeksami: M_Ed, N_{Ed,max}
const ss = s => esc(s).replace(/_\{([^}]*)\}|_([0-9A-Za-ząćęłńóśźżθφλ]+(?:,[0-9A-Za-ząćęłńóśźż]+)*)/g, (m, a, b) => `<tspan baseline-shift="sub" font-size="75%">${a || b}</tspan>`);
const svgOpen = (w, h, extra) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${extra || ''}>`;
const tx = (x, y, s, o) => { o = o || {}; return `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" font-size="${o.fs || 11}" fill="${o.c || '#1b2230'}" text-anchor="${o.a || 'middle'}" ${o.w ? `font-weight="${o.w}"` : ''} ${o.rot ? `transform="rotate(${o.rot} ${(+x).toFixed(1)} ${(+y).toFixed(1)})"` : ''} ${o.attr || ''}>${o.raw ? s : ss(s)}</text>`; };
function dimH(x1, x2, y, label, o) { o = o || {};
  return `<g stroke="#5d6778" stroke-width="0.8"><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/><line x1="${x1}" y1="${y - 4}" x2="${x1}" y2="${y + 4}"/><line x1="${x2}" y1="${y - 4}" x2="${x2}" y2="${y + 4}"/>` +
    `<line x1="${x1 - 3}" y1="${y + 3}" x2="${x1 + 3}" y2="${y - 3}"/><line x1="${x2 - 3}" y1="${y + 3}" x2="${x2 + 3}" y2="${y - 3}"/></g>` + (label ? tx((x1 + x2) / 2, y + (o.below ? 13 : -4), label, { fs: o.fs || 10.5, c: o.c || '#3d4656', attr: o.attr }) : ''); }
function dimV(x, y1, y2, label, o) { o = o || {};
  return `<g stroke="#5d6778" stroke-width="0.8"><line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}"/><line x1="${x - 4}" y1="${y1}" x2="${x + 4}" y2="${y1}"/><line x1="${x - 4}" y1="${y2}" x2="${x + 4}" y2="${y2}"/>` +
    `<line x1="${x - 3}" y1="${y1 + 3}" x2="${x + 3}" y2="${y1 - 3}"/><line x1="${x - 3}" y1="${y2 + 3}" x2="${x + 3}" y2="${y2 - 3}"/></g>` + (label ? tx(x + (o.right ? 6 : -5), (y1 + y2) / 2 + (o.right ? 3.5 : 0), label, { fs: o.fs || 10.5, c: o.c || '#3d4656', a: o.right ? 'start' : 'middle', rot: o.right ? 0 : -90, attr: o.attr }) : ''); }
const niceTicks = (a, b, n) => {
  const span = b - a; if (!(span > 0)) return [a];
  const raw = span / Math.max(1, n), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  const st = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p, out = [];
  for (let v = Math.ceil(a / st) * st; v <= b + 1e-9 * st; v += st) out.push(+v.toFixed(10));
  return out;
};
Object.assign(D, { esc, fmt, ss, svgOpen, tx, dimH, dimV, niceTicks });

const C = { ink: '#1b2230', ink2: '#4a5466', dim: '#3d4656', conc: '#eceef1', concL: '#39414f', bar: '#1d2a3f', tie: '#9b1c22', acc: '#1d5bb8', red: '#c0262d', ok: '#1d7f3c', warn: '#a35d00', vio: '#6a3fb5', grid: '#eef0f3', grid2: '#f3f4f6', mut: '#7a8494', gnd: '#5d6778' };
D.C = C;

/* ------------------------------------------------------------ przekrój */
// o: {W, H, edit, marks, fail:{bars, ties, sp}, axes, small}
D.sectionSVG = function (R, o) {
  o = o || {};
  const g = R.g, lay = R.lay, cov = R.cov, S = R.S; let pcHits = '';
  const axSec = !!(S && S.axes && S.axes.on && S.axes.sec && !o.small), W = o.W || 360, H = o.H || 360, m = o.small ? 22 : axSec ? 72 : 48;
  const k = Math.min((W - 2 * m) / g.b, (H - 2 * m - (o.small ? 0 : 14)) / g.h);
  const bw = g.b * k, bh = g.h * k, ox = (W - bw) / 2, oy = m + (o.small ? 0 : 6);
  const X = x => ox + x * k, Y = y => oy + y * k;
  const dt = lay.dt || 8, c = cov.cnom;
  let s = svgOpen(W, H, `class="secsvg${o.edit ? ' secedit' : ''}"`);
  const fail = o.fail || {};
  const tieCol = fail.ties ? C.red : C.tie, tw = Math.max(1.3, dt * k);
  const barsSVG = () => lay.bars.map(b => `<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="${Math.max(2, b.d / 2 * k)}" fill="${fail.bars ? C.red : C.bar}" ${!b.rest && !g.round && !o.small ? `stroke="${C.warn}" stroke-width="1.2"` : ''}/>`).join('');
  if (g.ring) {
    const cx = X(g.D / 2), cy = Y(g.D / 2), r = g.D / 2 * k, ri = g.Di / 2 * k;
    s += `<path d="M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0 Z M${cx - ri},${cy} a${ri},${ri} 0 1,1 ${2 * ri},0 a${ri},${ri} 0 1,1 ${-2 * ri},0 Z" fill="${C.conc}" fill-rule="evenodd" stroke="${C.concL}" stroke-width="1.4" ${o.edit ? 'data-z="dims" class="zhit"' : ''}/>`;
    if (lay.n) {
      s += `<circle cx="${cx}" cy="${cy}" r="${lay.Rt * k}" fill="none" stroke="${tieCol}" stroke-width="${tw}" ${o.edit ? 'data-z="ties" class="zhit"' : ''}/>`;
      if (lay.Rti) s += `<circle cx="${cx}" cy="${cy}" r="${lay.Rti * k}" fill="none" stroke="${tieCol}" stroke-width="${tw}" ${o.edit ? 'data-z="ties" class="zhit"' : ''}/>`;
      s += barsSVG();
      if (o.edit && o.small) s += `<circle cx="${cx}" cy="${cy}" r="${(lay.Rs + 8) * k}" fill="transparent" data-z="bars" class="zhit barsh" style="pointer-events:stroke" stroke="transparent" stroke-width="${Math.max(10, 30 * k)}"/>`;
      if (o.edit && !o.small) {
        const ri0 = lay.Rsi || (g.Di / 2 + c + dt + lay.dmax / 2), mid = ((lay.Rs - lay.dmax / 2) + (ri0 + lay.dmax / 2)) / 2, wid = Math.max(4, (lay.Rs - lay.dmax / 2) - (ri0 + lay.dmax / 2) - 8);
        s += `<circle cx="${cx}" cy="${cy}" r="${mid * k}" fill="none" stroke="transparent" stroke-width="${wid * k}" style="pointer-events:stroke" data-z="ties" class="zhit inz"><title>Ścianka – strzemiona</title></circle>`;
        s += `<circle cx="${cx}" cy="${cy}" r="${(g.D / 2 - c / 2) * k}" fill="none" stroke="transparent" stroke-width="${Math.max(6, c * k)}" style="pointer-events:stroke" data-z="cov" class="zhit covz"><title>Otulina c_nom = ${c} mm</title></circle><circle cx="${cx}" cy="${cy}" r="${(g.Di / 2 + c / 2) * k}" fill="none" stroke="transparent" stroke-width="${Math.max(6, c * k)}" style="pointer-events:stroke" data-z="cov" class="zhit covz"><title>Otulina c_nom = ${c} mm</title></circle>`;
        s += `<circle cx="${cx}" cy="${cy}" r="${lay.Rs * k}" fill="none" stroke="transparent" stroke-width="${Math.max(12, (lay.dmax + 18) * k)}" style="pointer-events:stroke" data-z="ring:out" class="zhit ringz"><title>Pręty – obwód zewnętrzny</title></circle><circle cx="${cx}" cy="${cy}" r="${ri0 * k}" fill="none" stroke="transparent" stroke-width="${Math.max(12, (lay.dmax + 18) * k)}" style="pointer-events:stroke" data-z="ring:in" class="zhit ringz"><title>Pręty – obwód wewnętrzny${lay.Rsi ? '' : ' (brak – kliknij, aby dodać)'}</title></circle>`;
        s += D.barHits(lay, X, Y, k);
      }
    } else if (s += `<circle cx="${cx}" cy="${cy}" r="${(g.D / 2 - c - dt / 2) * k}" fill="none" stroke="${tieCol}" stroke-width="${tw}" pointer-events="none"/>`, o.edit) s += `<circle cx="${cx}" cy="${cy}" r="${(g.D / 2 - g.t / 2) * k}" fill="transparent" stroke="transparent" stroke-width="${g.t * k}" data-z="bars" class="zhit"/>` + tx(cx, cy + 4, 'brak zbrojenia – kliknij', { fs: 11, c: C.mut });
    if (!o.small) {
      s += dimH(ox, ox + bw, oy - 16, `D = ${g.D}`) + dimH(X(g.D / 2 + g.Di / 2), ox + bw, cy, `t = ${g.t}`, { fs: 9.5 });
      if (lay.n) s += D.covLbl(o, cx, oy + bh + 26, c, 'middle', `${lay.n}⌀${lay.dmax} · `, '');
    }
  } else if (g.isPoly) {
    s += `<path d="M${g.outline.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' L')} Z" fill="${C.conc}" stroke="${C.concL}" stroke-width="1.4"/>`;
    if (lay.n) {
      const rr = ((lay.rin || 2 * dt) + dt / 2) * k;
      g.ties.forEach((t, ti) => {
        const x0 = X(t.x0 + c + dt / 2), y0 = Y(t.y0 + c + dt / 2), x1 = X(t.x1 - c - dt / 2), y1 = Y(t.y1 - c - dt / 2);
        s += `<path d="M${x0 + rr},${y0} H${x1 - rr} A${rr},${rr} 0 0 1 ${x1},${y0 + rr} V${y1 - rr} A${rr},${rr} 0 0 1 ${x1 - rr},${y1} H${x0 + rr} A${rr},${rr} 0 0 1 ${x0},${y1 - rr} V${y0 + rr} A${rr},${rr} 0 0 1 ${x0 + rr},${y0} Z" fill="none" stroke="${tieCol}" stroke-width="${tw}" ${o.edit ? 'data-z="ties" class="zhit tieh"' : ''}/>`;
        if (!o.small && ti === 0) s += D.cornerHooks([x0 + rr, y0 + rr], rr, Math.min(Math.max(10 * dt, 75) * k, (y1 - y0) * 0.4), S.stir.hookA === 90 ? 90 : 135, tieCol, tw);
      });
      { const pe = d => (S.stir.pinExt !== 'auto' && +S.stir.pinExt > 0 ? +S.stir.pinExt : Math.max(10 * d, 75));
        lay.pins.forEach((p, pi) => {
          const dp = p.dp || dt, hA = p.hA || (S.stir.hookA === 90 ? 90 : 135), hB = p.hB || hA, rinP = (dp <= 16 ? 4 : 7) * dp / 2, hL = pe(dp) * k;
          const bx = p.dir === 'v' ? p.x - (p.d + dt) / 2 : null, by = p.dir === 'v' ? null : p.y - (p.d + dt) / 2;
          const near = p.dir === 'v' ? lay.bars.filter(q => Math.abs(q.x - bx) < 1.5 && q.y >= p.y0 - 80 && q.y <= p.y1 + 80) : lay.bars.filter(q => Math.abs(q.y - by) < 1.5 && q.x >= p.x0 - 80 && q.x <= p.x1 + 80);
          if (near.length >= 2) { const A2 = p.dir === 'v' ? near.reduce((m, q) => (q.y < m.y ? q : m)) : near.reduce((m, q) => (q.x < m.x ? q : m)), B2 = p.dir === 'v' ? near.reduce((m, q) => (q.y > m.y ? q : m)) : near.reduce((m, q) => (q.x > m.x ? q : m));
            const pth = D.pinPath([X(A2.x), Y(A2.y)], [X(B2.x), Y(B2.y)], (Math.max(rinP, A2.d / 2) + dp / 2) * k, (Math.max(rinP, B2.d / 2) + dp / 2) * k, hA, o.small ? 5 : Math.min(hL, 40), tieCol, Math.max(1.1, dp * k) * 0.9, `Szpilka ⌀${dp}: haki ${hA === hB ? hA + '°' : hA + '° + ' + hB + '°'}${p.man ? ' (zadana ręcznie)' : ''}${o.edit ? ' – kliknij, aby zmienić' : ''}`, hB);
            s += pth; if ((o.edit || o.pick) && !o.small) pcHits += D.pcHit(pth, pi, o.selPc === pi); }
          else if (p.dir === 'v') s += `<line x1="${X(p.x)}" y1="${Y(p.y0)}" x2="${X(p.x)}" y2="${Y(p.y1)}" stroke="${tieCol}" stroke-width="${tw * 0.9}"/>`; else s += `<line x1="${X(p.x0)}" y1="${Y(p.y)}" x2="${X(p.x1)}" y2="${Y(p.y)}" stroke="${tieCol}" stroke-width="${tw * 0.9}"/>`;
        }); }
      s += barsSVG();
    }
    if (!lay.n) g.rects.forEach(r => { const i = c + dt / 2, rr2 = 2.5 * dt * k; s += `<rect x="${X(r.x0 + i)}" y="${Y(r.y0 + i)}" width="${Math.max(2, (r.x1 - r.x0 - 2 * i) * k)}" height="${Math.max(2, (r.y1 - r.y0 - 2 * i) * k)}" rx="${rr2}" fill="none" stroke="${tieCol}" stroke-width="${tw}" pointer-events="none"/>`; });
    if (o.edit && (o.small || !lay.n)) g.rects.forEach(r => { s += `<rect x="${X(r.x0) + 2}" y="${Y(r.y0) + 2}" width="${(r.x1 - r.x0) * k - 4}" height="${(r.y1 - r.y0) * k - 4}" fill="transparent" data-z="bars" class="zhit barsh"/>`; });
    if (o.edit && !o.small && lay.n) {
      const pth = `M${g.outline.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' L')} Z`, inset = (c + dt + lay.offC) ;
      g.rects.forEach(r => { const w = (r.x1 - r.x0) - 2 * inset, h = (r.y1 - r.y0) - 2 * inset; if (w > 4 && h > 4) s += `<rect x="${X(r.x0 + inset)}" y="${Y(r.y0 + inset)}" width="${w * k}" height="${h * k}" fill="transparent" data-z="ties" class="zhit inz"><title>Wnętrze – strzemiona i szpilki</title></rect>`; });
      s += `<path d="${pth}" fill="none" stroke="transparent" stroke-width="${Math.max(8, 2 * c * k)}" style="pointer-events:stroke" data-z="cov" class="zhit covz"><title>Otulina c_nom = ${c} mm – kliknij, aby zmienić</title></path>`;
      (lay.edges || []).forEach(e => { const a = e.lo + lay.offC + 4, b = e.hi - lay.offC - 4; if (b - a < 10) return; const th = Math.max(14, (e.d + 22) * k), L = (b - a) * k;
        s += e.hz ? `<rect x="${X(a)}" y="${Y(e.cc) - th / 2}" width="${L}" height="${th}" fill="transparent" data-z="e:${e.ei}" class="zhit facez"><title>Krawędź – pręty pośrednie: ${e.n}⌀${e.d}${e.man ? ' (zadane)' : ' (wg rozstawu)'} – kliknij, aby zmienić</title></rect>` : `<rect x="${X(e.cc) - th / 2}" y="${Y(a)}" width="${th}" height="${L}" fill="transparent" data-z="e:${e.ei}" class="zhit facez"><title>Krawędź – pręty pośrednie: ${e.n}⌀${e.d}${e.man ? ' (zadane)' : ' (wg rozstawu)'} – kliknij, aby zmienić</title></rect>`; });
      lay.bars.filter(q => q.corner).forEach(q => { s += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="${Math.max(9, (q.d / 2 + 12) * k)}" fill="transparent" data-z="corner" class="zhit cornz"><title>Pręty w narożach i przecięciach strzemion ⌀${q.d} – kliknij, aby zmienić</title></circle>`; });
      s += pcHits + D.barHits(lay, X, Y, k);
    }
    if (o.pick && lay.n) s += pcHits + D.barHits(lay, X, Y, k, o.pickTip, o.pickSel);
    if (!lay.n && o.edit) { const r0 = g.rects.reduce((a, r) => ((r.x1 - r.x0) * (r.y1 - r.y0) > (a.x1 - a.x0) * (a.y1 - a.y0) ? r : a)); s += tx(X((r0.x0 + r0.x1) / 2), Y((r0.y0 + r0.y1) / 2), 'brak prętów – kliknij', { fs: 11, c: C.mut }); }
    if (!o.small) {
      const G = S.geom;
      s += `<g ${o.edit ? 'data-z="dims" class="zdim"' : ''}>`;
      if (g.shape === 'T') { const q = G.tee, xl = (q.bf - q.bw) / 2; s += dimH(ox, ox + bw, oy - 16, `b_f = ${q.bf}`) + dimV(ox - 18, oy, oy + bh, `h = ${q.h}`) + dimV(ox + bw + 16, oy, Y(q.hf), `h_f = ${q.hf}`, { fs: 9.5 }) + dimH(X(xl), X(xl + q.bw), oy + bh + 14, `b_w = ${q.bw}`, { below: true }); }
      else { const q = G.ang; s += dimH(ox, ox + bw, oy + bh + 14, `b = ${q.b}`, { below: true }) + dimV(ox - 18, oy, oy + bh, `h = ${q.h}`) + dimH(ox, X(q.th), oy - 16, `t = ${q.th}`) + dimV(ox + bw + 16, Y(q.h - q.tb), oy + bh, `t = ${q.tb}`, { fs: 9.5 }); }
      s += '</g>';
      if (lay.n) s += D.covLbl(o, ox, oy + bh + 40, c, 'start', '', ` · ${lay.n}⌀${lay.dmax}${lay.dmin !== lay.dmax ? '/' + lay.dmin : ''} · strz. ⌀${dt}${D.pcsTxt(lay)}`);
    }
  } else if (g.circ) {
    const cx = X(g.D / 2), cy = Y(g.D / 2), r = g.D / 2 * k;
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.conc}" stroke="${C.concL}" stroke-width="1.4" ${o.edit ? 'data-z="dims" class="zhit"' : ''}/>`;
    if (!lay.n) s += `<circle cx="${cx}" cy="${cy}" r="${(g.D / 2 - c - dt / 2) * k}" fill="none" stroke="${C.tie}" stroke-width="${Math.max(1.4, dt * k)}" pointer-events="none"/>`;
    if (lay.n) {
      const rt = (g.D / 2 - c - dt / 2) * k;
      if (o.edit && !o.small) s += `<circle cx="${cx}" cy="${cy}" r="${(lay.Rs - lay.dmax / 2 - 6) * k}" fill="transparent" data-z="ties" class="zhit inz"><title>Wnętrze – strzemiona</title></circle>` + `<circle cx="${cx}" cy="${cy}" r="${(g.D / 2 - c / 2) * k}" fill="none" stroke="transparent" stroke-width="${Math.max(6, c * k)}" style="pointer-events:stroke" data-z="cov" class="zhit covz"><title>Otulina c_nom = ${c} mm – kliknij, aby zmienić</title></circle>`;
      s += `<circle cx="${cx}" cy="${cy}" r="${rt}" fill="none" stroke="${fail.ties ? C.red : C.tie}" stroke-width="${Math.max(1.4, dt * k)}" ${o.edit ? 'data-z="ties" class="zhit tieh"' : ''}/>`;
      lay.bars.forEach((b, i) => { s += `<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="${Math.max(2, b.d / 2 * k)}" fill="${fail.bars ? C.red : C.bar}" ${o.edit && o.small ? 'data-z="bars"' : ''}/>`; });
      if (o.edit && !o.small) s += `<circle cx="${cx}" cy="${cy}" r="${lay.Rs * k}" fill="none" stroke="transparent" stroke-width="${Math.max(14, (lay.dmax + 24) * k)}" style="pointer-events:stroke" data-z="ring:out" class="zhit ringz"><title>Pręty na obwodzie – kliknij: liczba i średnica</title></circle>` + D.barHits(lay, X, Y, k);
    }
    if (!o.small) {
      s += dimH(ox, ox + bw, oy - 16, `D = ${g.D}`);
      if (lay.n) s += D.covLbl(o, cx, oy + bh + 26, c, 'middle', `${lay.n}⌀${lay.dmax} · `, '');
    }
  } else {
    s += `<rect x="${ox}" y="${oy}" width="${bw}" height="${bh}" fill="${C.conc}" stroke="${C.concL}" stroke-width="1.4"/>`;
    const cfOf = () => { const q = {}; ['top', 'bot', 'lft', 'rgt'].forEach(f => { const v = S.env.cf ? S.env.cf[f] : 'auto'; q[f] = v === 'auto' || v === undefined ? c : +v; }); return q; };
    const cf = lay.cf || cfOf(), cb0 = lay.bars.find(b => b.corner) || lay.bars[0], rin = lay.rin || 2 * dt, rr = (Math.max(rin, cb0 ? cb0.d / 2 : (S.reb.dc || 16) / 2) + dt / 2) * k;
    const x0 = ox + (cf.lft + dt / 2) * k, y0 = oy + (cf.top + dt / 2) * k, x1 = ox + bw - (cf.rgt + dt / 2) * k, y1 = oy + bh - (cf.bot + dt / 2) * k;
    const tieCol = fail.ties ? C.red : C.tie, tw = Math.max(1.3, dt * k), hA = S.stir.hookA === 90 ? 90 : 135, hL = (R.sched ? R.sched.hook : Math.max(10 * dt, 75)) * k;
    s += `<path d="M${x0 + rr},${y0} H${x1 - rr} A${rr},${rr} 0 0 1 ${x1},${y0 + rr} V${y1 - rr} A${rr},${rr} 0 0 1 ${x1 - rr},${y1} H${x0 + rr} A${rr},${rr} 0 0 1 ${x0},${y1 - rr} V${y0 + rr} A${rr},${rr} 0 0 1 ${x0 + rr},${y0} Z" fill="none" stroke="${tieCol}" stroke-width="${tw}" ${o.edit ? 'data-z="ties" class="zhit tieh"' : ''}><title>Strzemię ⌀${dt}: łuki wokół prętów narożnych, φ_m = ${dt <= 16 ? 4 : 7}⌀ = ${(dt <= 16 ? 4 : 7) * dt} mm (tab. 8.1N)</title></path>`;
    // haki w lewym górnym narożu – owinięte wokół pręta narożnego (jak w BelkaŻB)
    if (!o.small) s += D.cornerHooks([x0 + rr, y0 + rr], rr, Math.min(hL, (y1 - y0) * 0.4), hA, tieCol, tw);
    if (lay.n) {
      // elementy wewnętrzne: strzemiona wewnętrzne, romb, szpilki (haki owinięte wokół prętów; średnica i haki każdego elementu)
      const pcR = D.rectPieces(S, R, lay, X, Y, k, { small: o.small, edit: (o.edit || o.pick) && !o.small, col: tieCol, dt, bw, bh, sel: o.selPc }); s += pcR.s; pcHits = pcR.hits;
      lay.bars.forEach(b => { s += `<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="${Math.max(2, b.d / 2 * k)}" fill="${fail.bars ? C.red : C.bar}" ${!b.corner && !b.rest && !o.small ? `stroke="${C.warn}" stroke-width="1.2"` : ''}/>`; });
      if (o.edit && o.small) s += `<rect x="${ox + 2}" y="${oy + 2}" width="${bw - 4}" height="${bh - 4}" fill="transparent" data-z="bars" class="zhit barsh"/>`;
      if (o.edit && !o.small) {
        // strefy kliknięcia: otulina (pas przy krawędziach), wnętrze (strzemiona), każdy bok (pręty pośrednie tego boku), naroża, pojedyncze pręty
        const F = lay.faces, band = Math.max(...['top', 'bot', 'lft', 'rgt'].map(q => F[q].d), S.reb.dc) + 22, cf = lay.cf || { top: c, bot: c, lft: c, rgt: c };
        const FN = { top: 'górny', bot: 'dolny', lft: 'lewy', rgt: 'prawy' };
        // otulina każdego boku – osobna strefa (pas przy krawędzi)
        [['top', ox, oy, bw, (cf.top + dt) * k], ['bot', ox, oy + bh - (cf.bot + dt) * k, bw, (cf.bot + dt) * k], ['lft', ox, oy, (cf.lft + dt) * k, bh], ['rgt', ox + bw - (cf.rgt + dt) * k, oy, (cf.rgt + dt) * k, bh]].forEach(([q, x, y, w, h]) => {
          s += `<rect x="${x}" y="${y}" width="${Math.max(3, w)}" height="${Math.max(3, h)}" fill="transparent" data-z="cv:${q}" class="zhit covz"><title>Bok ${FN[q]}: otulina c = ${cf[q]} mm${S.env.cf && S.env.cf[q] !== 'auto' ? ' (zadana dla boku)' : ''} – kliknij: zbrojenie, otulina, wymiar i obciążenie tego boku</title></rect>`; });
        const iL = (cf.lft + dt + band) * k, iT = (cf.top + dt + band) * k, iR = (cf.rgt + dt + band) * k, iB = (cf.bot + dt + band) * k;
        if (bw - iL - iR > 6 && bh - iT - iB > 6) s += `<rect x="${ox + iL}" y="${oy + iT}" width="${bw - iL - iR}" height="${bh - iT - iB}" fill="transparent" data-z="ties" class="zhit inz"><title>Wnętrze – strzemiona i szpilki: kliknij, aby zmienić</title></rect>`;
        ['top', 'bot', 'lft', 'rgt'].forEach(q => { const f = F[q], a = f.pos[0] + S.reb.dc / 2 + 4, L = (f.pos[f.pos.length - 1] - f.pos[0] - S.reb.dc - 8) * k, th = Math.max(14, band * k), t = `<title>Bok ${FN[q]}: ${f.nm ? `${f.nm}⌀${f.d}` : 'bez prętów pośrednich'} – kliknij: zbrojenie, otulina, wymiar i obciążenie tego boku</title>`;
          if (L < 6) return;
          s += f.hz ? `<rect x="${X(a)}" y="${Y(f.c0) - th / 2}" width="${L}" height="${th}" fill="transparent" data-z="f:${q}" class="zhit facez">${t}</rect>` : `<rect x="${X(f.c0) - th / 2}" y="${Y(a)}" width="${th}" height="${L}" fill="transparent" data-z="f:${q}" class="zhit facez">${t}</rect>`; });
        lay.bars.filter(q => q.corner).forEach(q => { s += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="${Math.max(9, (q.d / 2 + 12) * k)}" fill="transparent" data-z="corner" class="zhit cornz"><title>Pręty narożne 4⌀${q.d} – kliknij, aby zmienić</title></circle>`; });
        s += pcHits + D.barHits(lay, X, Y, k);
      }
      if (o.pick) s += pcHits + D.barHits(lay, X, Y, k, o.pickTip, o.pickSel);
    } else if (o.edit && o.small) s += `<rect x="${ox}" y="${oy}" width="${bw}" height="${bh}" fill="transparent" data-z="bars" class="zhit"/>`;
    else if (o.edit) {
      const FN = { top: 'górny', bot: 'dolny', lft: 'lewy', rgt: 'prawy' }, th = Math.max(16, ((S.reb.dc || 16) + 24) * k);
      [['top', ox, oy, bw, (cf.top + dt) * k], ['bot', ox, oy + bh - (cf.bot + dt) * k, bw, (cf.bot + dt) * k], ['lft', ox, oy, (cf.lft + dt) * k, bh], ['rgt', ox + bw - (cf.rgt + dt) * k, oy, (cf.rgt + dt) * k, bh]].forEach(([q, x, y, w, h]) => {
        s += `<rect x="${x}" y="${y}" width="${Math.max(3, w)}" height="${Math.max(3, h)}" fill="transparent" data-z="cv:${q}" class="zhit covz"><title>Bok ${FN[q]}: otulina c = ${cf[q]} mm – kliknij, aby zmienić</title></rect>`; });
      const a0 = x0 + rr / 2, a1 = x1 - rr / 2, b0 = y0 + rr / 2, b1 = y1 - rr / 2;
      [['top', a0, y0 + tw / 2, a1 - a0, th], ['bot', a0, y1 - tw / 2 - th, a1 - a0, th], ['lft', x0 + tw / 2, b0, th, b1 - b0], ['rgt', x1 - tw / 2 - th, b0, th, b1 - b0]].forEach(([q, x, y, w, h]) => {
        if (w > 6 && h > 6) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent" data-z="f:${q}" class="zhit facez"><title>Bok ${FN[q]}: brak prętów – kliknij, aby dodać</title></rect>`; });
      if (x1 - x0 - 2 * th > 8 && y1 - y0 - 2 * th > 8) s += `<rect x="${x0 + th + tw}" y="${y0 + th + tw}" width="${x1 - x0 - 2 * th - 2 * tw}" height="${y1 - y0 - 2 * th - 2 * tw}" fill="transparent" data-z="ties" class="zhit inz"><title>Wnętrze – strzemiona: kliknij, aby zmienić</title></rect>`;
      s += tx(ox + bw / 2, oy + bh / 2 + 4, 'brak prętów – kliknij bok', { fs: 11, c: C.mut });
    }
    if (!o.small) {
      s += `<g ${o.edit ? 'data-z="dims" class="zdim"' : ''}>` + dimH(ox, ox + bw, oy - 16, `b = ${g.b}`) + dimV(ox - 18, oy, oy + bh, `h = ${g.h}`) + '</g>';
      if (lay.n) {
        // odstępy osiowe prętów (łańcuch pod przekrojem i z prawej)
        const F = lay.faces, sm = lay.smin, lbl = f => `${f.n - 1}×${fmt(f.ctc, 0)}`, bad = f => f.clear < sm - 0.5;
        if (lay.cf && S.env.cf) { const cf = lay.cf; ['top', 'bot', 'lft', 'rgt'].forEach(q => { if (S.env.cf[q] === 'auto') return; const p = q === 'top' ? [ox + bw - 4, oy + cf.top * k / 2 + 3, 'end'] : q === 'bot' ? [ox + bw - 4, oy + bh - cf.bot * k / 2 + 3, 'end'] : q === 'lft' ? [ox + 3, oy + bh - 6, 'start'] : [ox + bw - 3, oy + bh - 6, 'end']; s += tx(p[0], p[1], `c = ${cf[q]}`, { fs: 8.5, c: cf[q] < c ? C.red : C.acc, a: p[2], w: 600 }); }); }
        const same = (A, B) => A.nm === B.nm && A.d === B.d;
        if (F.bot.nm && bw > 120) s += dimH(X(F.bot.pos[0]), X(F.bot.pos[F.bot.n - 1]), oy + bh + 14, lbl(F.bot), { below: true, fs: 9.5, c: bad(F.bot) ? C.red : undefined });
        if (F.rgt.nm && bh > 120) s += dimV(ox + bw + 14, Y(F.rgt.pos[0]), Y(F.rgt.pos[F.rgt.n - 1]), lbl(F.rgt), { right: true, fs: 9.5, c: bad(F.rgt) ? C.red : undefined });
        if (F.top.nm && !same(F.top, F.bot) && bw > 120) s += dimH(X(F.top.pos[0]), X(F.top.pos[F.top.n - 1]), oy - 32, lbl(F.top), { fs: 9.5, c: bad(F.top) ? C.red : undefined });
        if (F.lft.nm && !same(F.lft, F.rgt) && bh > 120) s += dimV(ox - 34, Y(F.lft.pos[0]), Y(F.lft.pos[F.lft.n - 1]), lbl(F.lft), { fs: 9.5, c: bad(F.lft) ? C.red : undefined });
        ['top', 'bot', 'lft', 'rgt'].forEach(q => { const f = F[q]; if (!bad(f)) return; const p = f.hz ? [ox + bw / 2, Y(f.c0) + (q === 'top' ? 16 : -10)] : [X(f.c0) + (q === 'lft' ? 10 : -10), oy + bh / 2];
          s += tx(p[0], p[1], `s_cl = ${fmt(f.clear, 0)} < ${fmt(sm, 0)}`, { fs: 9.5, c: C.red, w: 600, a: f.hz ? 'middle' : (q === 'lft' ? 'start' : 'end') }); });
        s += D.covLbl(o, ox, oy + bh + 40, lay.cf && S.env.cf && ['top', 'bot', 'lft', 'rgt'].some(q => S.env.cf[q] !== 'auto') ? `${lay.cf.top}/${lay.cf.bot}/${lay.cf.lft}/${lay.cf.rgt}` : c, 'start', '', ` · ${lay.n}⌀${lay.dmax}${lay.dmin !== lay.dmax ? '/' + lay.dmin : ''} · strz. ⌀${dt}${D.pcsTxt(lay)}`);
        // znaczniki otuliny przy krawędziach (do strzemion): dół, lewa, góra, prawa
        { const cf = lay.cf || { top: c, bot: c, lft: c, rgt: c }; s += `<g stroke="${C.acc}" stroke-width="1"><line x1="${ox}" y1="${oy + bh + 5}" x2="${ox + cf.lft * k}" y2="${oy + bh + 5}"/><line x1="${ox + bw + 5}" y1="${oy + bh}" x2="${ox + bw + 5}" y2="${oy + bh - cf.bot * k}"/><line x1="${ox + bw + 5}" y1="${oy}" x2="${ox + bw + 5}" y2="${oy + cf.top * k}"/><line x1="${ox + bw}" y1="${oy - 5}" x2="${ox + bw - cf.rgt * k}" y2="${oy - 5}"/></g>`; }
      }
    }
  }
  if (o.small && o.edit && lay.n) s += `<g data-z="cov" class="zhit covtxt" style="cursor:pointer"><title>Otulina – kliknij, aby zmienić</title><rect x="2" y="${H - 16}" width="112" height="15" fill="transparent"/>${tx(4, H - 5, `c_nom = ${c} mm ✎`, { fs: 9.5, c: C.acc, a: 'start', w: 650 })}</g>`;
  if (o.starter && lay.n) {
    // pręty startowe / słupa niższego w strefie zakładu – obok prętów słupa, przesunięte do wnętrza
    const cx0 = g.round ? g.D / 2 : g.isPoly ? g.xc : g.b / 2, cy0 = g.round ? g.D / 2 : g.isPoly ? g.yc : g.h / 2;
    lay.bars.forEach(b => { const vx = cx0 - b.x, vy = cy0 - b.y, L2 = Math.hypot(vx, vy) || 1, sh = b.d * 1.05; s += `<circle cx="${X(b.x + vx / L2 * sh)}" cy="${Y(b.y + vy / L2 * sh)}" r="${Math.max(2, b.d / 2 * k)}" fill="#ffffff" stroke="${C.acc}" stroke-width="1.3"/>`; });
  }
  if (o.axes !== false && !o.small) {
    // osie lokalne: y wzdłuż b, z wzdłuż h (jak rys. 5.8 PN-EN 1992-1-1)
    const ax = W - 52, ay = H - 18;
    s += `<g stroke="${C.mut}" stroke-width="1" fill="${C.mut}"><line x1="${ax}" y1="${ay}" x2="${ax + 22}" y2="${ay}"/><path d="M${ax + 22},${ay - 3} l6,3 l-6,3z"/><line x1="${ax}" y1="${ay}" x2="${ax}" y2="${ay - 22}"/><path d="M${ax - 3},${ay - 22} l3,-6 l3,6z"/></g>` +
      tx(ax + 30, ay + 3.5, 'y', { fs: 9.5, c: C.mut, a: 'start' }) + tx(ax + 5, ay - 24, 'z', { fs: 9.5, c: C.mut, a: 'start' });
  }
  // osie konstrukcyjne przez środek słupa (S.axes): pozioma – oś widoczna w widoku słupa (płaszczyzna h), pionowa – oś prostopadła
  if (S && S.axes && S.axes.on && S.axes.sec && !o.small) {
    const xc = X(g.xc !== undefined ? g.xc : g.b / 2), yc = Y(g.yc !== undefined ? g.yc : g.h / 2), F = v => v.toFixed(1), xr = X(g.b), yb = Y(g.h);
    const bub = (x, y, t) => `<circle cx="${F(x)}" cy="${F(y)}" r="7.5" fill="#ffffff" stroke="${C.ink}" stroke-width="1"/>` + tx(x, y + 3.3, t, { fs: t.length > 2 ? 7.5 : 9, w: 700 });
    const ln = (x1, y1, x2, y2) => x2 - x1 > 1 || y2 - y1 > 1 ? `<line x1="${F(x1)}" y1="${F(y1)}" x2="${F(x2)}" y2="${F(y2)}"/>` : '';
    // przerwy w liniach osi na opisach wymiarów (łańcuch prętów z prawej, łańcuch i otulina pod przekrojem)
    const Fc = lay.faces, rect = !g.ring && !g.isPoly && !g.round, rT = rect && lay.n && Fc && Fc.rgt.nm && bh > 120 ? `${Fc.rgt.n - 1}×${fmt(Fc.rgt.ctc, 0)}` : '';
    const rEnd = rT ? xr + 20 + rT.length * 5.8 : xr + 8, bx = Math.max(xr + 18, rEnd + 13), by = yb + (lay.n ? 54 : 18);
    s += `<g class="axsec" pointer-events="none"><g stroke="${C.ink2}" stroke-width="0.8" stroke-dasharray="12 3 2 3" fill="none">` +
      (rT ? ln(X(0) - 6, yc, xr + 9, yc) + ln(rEnd + 3, yc, bx - 7.5, yc) : ln(X(0) - 6, yc, bx - 7.5, yc)) +
      (lay.n ? ln(xc, Y(0) - 6, xc, yb + 9) + ln(xc, yb + 45, xc, by - 7.5) : ln(xc, Y(0) - 6, xc, by - 7.5)) + '</g>' +
      bub(bx, yc, S.axes.h) + bub(xc, by, S.axes.b) + '</g>';
  }
  // podświetlenie prętów edytowanej strefy (okno boku / obwodu / krawędzi – jak w oknie strefy BelkaŻB)
  if (o.hl && lay.n) s += `<g pointer-events="none">${lay.bars.filter(o.hl).map(b => `<circle cx="${X(b.x).toFixed(1)}" cy="${Y(b.y).toFixed(1)}" r="${(Math.max(2, b.d / 2 * k) + 3).toFixed(1)}" fill="none" stroke="${C.acc}" stroke-width="2"/>`).join('')}</g>`;
  return s + '</svg>';
};

// pręty do zaznaczania (klik – zaznacz, Ctrl/Shift + klik – kilka, Delete – usuń)
D.barHits = function (lay, X, Y, k, tip, sel) {
  return `<g class="bhits">${lay.bars.map((b, i) => `<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="${Math.max(4, (b.d / 2 + 2) * k)}" fill="transparent" class="barhit${sel && sel.includes(i) ? ' on' : ''}" data-bi="${i}"><title>Pręt ⌀${b.d}${b.corner ? ' (narożny)' : b.rest ? ' (utrzymany)' : ''} – ${tip || 'kliknij, aby zaznaczyć (Delete – usuń)'}</title></circle>`).join('')}</g>`;
};
// strefa kliknięcia elementu strzemion (kopia ścieżek z przezroczystą, szeroką linią); sel – wyróżnienie
D.pcHit = function (body, i, sel) {
  const b = body.replace(/stroke-opacity="[^"]*"/g, '').replace(/stroke-dasharray="[^"]*"/g, '').replace(/stroke="[^"]*"/g, `stroke="${sel ? 'rgba(29,91,184,0.45)' : 'transparent'}"`).replace(/stroke-width="[^"]*"/g, 'stroke-width="9"');
  return `<g data-z="pc:${i}" class="zhit pch${sel ? ' sel' : ''}" style="pointer-events:stroke">${b}</g>`;
};

/* ---------------------------------------------- odkształcenia i naprężenia (SGN) */
D.strainSVG = function (R, dir, sec, o) {
  o = o || {};
  const U = R.dirs[dir].U, g = R.g, gd = g.dir[dir], m = R.m;
  const r = U.MRdX(sec.N, sec.sg || 1); if (!r) return '';
  const W = o.W || 300, H = o.H || 300, mt = 30, mb = 54, hh = H - mt - mb, k = hh / gd.depth;
  const flip = (sec.sg || 1) < 0;
  const yOf = y => mt + (flip ? gd.depth - y : y) * k;
  let s = svgOpen(W, H);
  // przekrój (bok)
  const sw = Math.min(70, gd.width * k);
  s += `<rect x="10" y="${mt}" width="${sw}" height="${hh}" fill="${C.conc}" stroke="${C.concL}"/>`;
  (r.bs || []).forEach(b => { s += `<circle cx="${10 + sw / 2}" cy="${yOf(b.y)}" r="3" fill="${C.bar}"/>`; });
  // odkształcenia
  const x0 = sw + 60, ew = 70, emax = Math.max(Math.abs(r.eT), Math.abs(r.eB), 1e-6);
  const ex = e => x0 + e / emax * ew * 0.5;
  s += `<line x1="${x0}" y1="${mt}" x2="${x0}" y2="${mt + hh}" stroke="${C.ink2}"/>`;
  const yT = flip ? mt + hh : mt, yB = flip ? mt : mt + hh;
  s += `<polygon points="${x0},${yT} ${ex(r.eT)},${yT} ${ex(r.eB)},${yB} ${x0},${yB}" fill="${C.acc}" fill-opacity="0.12" stroke="${C.acc}"/>`;
  s += tx(ex(r.eT) + (r.eT >= 0 ? 4 : -4), yT + (flip ? 12 : -4), fmt(r.eT * 1000, 2) + '‰', { fs: 9.5, c: C.acc, a: r.eT >= 0 ? 'start' : 'end' }) + tx(ex(r.eB) + (r.eB >= 0 ? 4 : -4), yB + (flip ? -4 : 12), fmt(r.eB * 1000, 2) + '‰', { fs: 9.5, c: C.acc, a: r.eB >= 0 ? 'start' : 'end' });
  s += tx(x0, 14, 'ε [‰]', { fs: 10.5, w: 600 });
  // naprężenia w betonie (strefa ściskana)
  const x1 = x0 + ew + 50;
  s += `<line x1="${x1}" y1="${mt}" x2="${x1}" y2="${mt + hh}" stroke="${C.ink2}"/>` + tx(x1 + 20, 14, 'σ_c', { fs: 10.5, w: 600 });
  if (r.x !== null && r.x > 0) {
    const xc = Math.min(r.x === Infinity ? gd.depth : r.x, gd.depth), a = xc * k, sw2 = 40;
    const yA = flip ? mt + hh : mt, dirY = flip ? -1 : 1;
    if (m.diag === 'rect') { const aa = Math.min(m.lambda * xc, gd.depth) * k; s += `<rect x="${x1}" y="${flip ? yA - aa : yA}" width="${sw2}" height="${aa}" fill="${C.red}" fill-opacity="0.15" stroke="${C.red}"/>`; }
    else {
      const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, yy = t * xc; const e = r.eT + (r.eB - r.eT) * (flip ? (gd.depth - yy) : yy) / gd.depth; const ec = flip ? r.eB + (r.eT - r.eB) * yy / gd.depth : e; const sg = ec <= 0 ? 0 : ec >= m.ec2 ? 1 : 1 - Math.pow(1 - ec / m.ec2, m.npar); pts.push([x1 + sg * sw2, yA + dirY * yy * k]); }
      s += `<polygon points="${x1},${yA} ${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')} ${x1},${yA + dirY * a}" fill="${C.red}" fill-opacity="0.15" stroke="${C.red}"/>`;
    }
    if (r.x !== Infinity && r.x < gd.depth) { const yx = yA + dirY * a; s += `<line x1="${8}" y1="${yx}" x2="${x1 + 50}" y2="${yx}" stroke="${C.red}" stroke-dasharray="4 3"/>` + tx(x1 + 52, yx + 3.5, `x = ${fmt(r.x, 0)}`, { fs: 9.5, c: C.red, a: 'start' }); }
  }
  const smax = Math.max(...(r.bs || []).map(b => -b.s), 0), cmax = Math.max(...(r.bs || []).map(b => b.s), 0);
  s += tx(10, H - 21, `N = ${fmt(sec.N / 1e3, 1)} kN, M_Rd = ${fmt(Math.abs(r.M) / 1e6, 1)} kNm`, { fs: 10, a: 'start', c: C.ink2 });
  s += tx(10, H - 5, `σ_s: rozc. ${fmt(smax, 0)} MPa, ścisk. ${fmt(cmax, 0)} MPa`, { fs: 10, a: 'start', c: C.ink2 });
  return s + '</svg>';
};

/* --------------------------------------------------- opis otuliny (klikalny, jak w BelkaŻB) */
D.covLbl = function (o, x, y, c, a, pre, post) {
  const t = `c_nom = ${c} mm${o.edit ? ' ✎' : ''}`, w = (t.length - 3) * 5.8 + 8;
  let s = '';
  if (a === 'middle' && pre) { s += tx(x, y, pre.replace(/ · $/, ''), { fs: 10.5, c: C.acc }); y += 15; }
  const xl = a === 'middle' ? x - w / 2 : x;
  s += `<g ${o.edit ? 'data-z="cov" class="zhit covtxt" style="cursor:pointer"' : ''}>${o.edit ? `<title>Otulina – kliknij, aby zmienić (c_min,dur, Δc_dev, otulina każdego boku)</title><rect x="${(xl - 2).toFixed(1)}" y="${y - 12}" width="${w + 4}" height="16" fill="transparent"/>` : ''}${tx(xl, y, t, { fs: 10.5, c: C.acc, a: 'start', w: o.edit ? 650 : 400 })}</g>`;
  if (post) s += tx(xl + w + 4, y, post.replace(/^ · /, '· '), { fs: 10.5, c: C.acc, a: 'start' });
  return s;
};
/* ------------------------------------------------------- haki strzemion i szpilek */
// hak strzemienia zamkniętego w narożu: c – środek łuku [px], R – promień osi [px]; oba końce owinięte wokół pręta narożnego
// (135°: dalszy łuk 45° i prosty odcinek L skierowany do wnętrza przekroju; 90°: końce wzdłuż ramion)
D.cornerHooks = function (c, R, L, ang, col, w, qx, qy) {
  qx = qx || 1; qy = qy || 1;   // ćwiartka naroża: (1,1) – lewy górny
  const P = (a) => [c[0] + R * Math.cos(a) * qx, c[1] + R * Math.sin(a) * qy], f = p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`, sw = (sg) => (qx * qy > 0 ? sg : -sg) > 0 ? 1 : 0;
  if (ang === 90) { const t = 4; return `<path d="M${f(P(Math.PI))} v${(L * qy).toFixed(1)} m${-t / 2},0 h${t} M${f(P(1.5 * Math.PI))} h${(L * qx).toFixed(1)} m0,${-t / 2} v${t}" stroke="${col}" stroke-opacity="0.55" stroke-width="${(w * 0.7).toFixed(2)}" stroke-linecap="round" fill="none"><title>hak 90° – zakończenia wzdłuż ramion</title></path>`; }
  const a1 = 0.75 * Math.PI, a2 = 1.75 * Math.PI, p1 = P(a1), p2 = P(a2), k = Math.SQRT1_2;
  const d1 = [k * qx, k * qy], d2 = [k * qx, k * qy];
  return `<path d="M${f(P(Math.PI))} A${R.toFixed(2)},${R.toFixed(2)} 0 0 ${sw(-1)} ${f(p1)} l${(d1[0] * L).toFixed(1)},${(d1[1] * L).toFixed(1)} M${f(P(1.5 * Math.PI))} A${R.toFixed(2)},${R.toFixed(2)} 0 0 ${sw(1)} ${f(p2)} l${(d2[0] * L).toFixed(1)},${(d2[1] * L).toFixed(1)}" stroke="${col}" stroke-width="${w.toFixed(2)}" stroke-linecap="round" fill="none"><title>haki 135° owinięte wokół pręta narożnego</title></path>`;
};
// szpilka (strzemię jednocięte) między prętami A i B: ramię styczne do obu prętów, haki owinięte wokół prętów (135° / 90°)
D.pinPath = function (cA, cB, RA, RB, ang, L, col, w, tip, angB) {
  const ux0 = cB[0] - cA[0], uy0 = cB[1] - cA[1], ul = Math.hypot(ux0, uy0) || 1, u = [ux0 / ul, uy0 / ul], n = [-u[1], u[0]], fn = Math.atan2(n[1], n[0]), a = ang * Math.PI / 180, b = (angB || ang) * Math.PI / 180;
  const f = p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`, on = (c, R, t) => [c[0] + R * Math.cos(t), c[1] + R * Math.sin(t)];
  const tA = on(cA, RA, fn), tB = on(cB, RB, fn), aA = fn + a, aB = fn - b, pA = on(cA, RA, aA), pB = on(cB, RB, aB);
  const eA = [pA[0] - Math.sin(aA) * L, pA[1] + Math.cos(aA) * L], eB = [pB[0] + Math.sin(aB) * L, pB[1] - Math.cos(aB) * L];
  return `<path d="M${f(eA)} L${f(pA)} A${RA.toFixed(2)},${RA.toFixed(2)} 0 0 0 ${f(tA)} L${f(tB)} A${RB.toFixed(2)},${RB.toFixed(2)} 0 0 0 ${f(pB)} L${f(eB)}" fill="none" stroke="${col}" stroke-width="${w.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${tip ? `<title>${tip}</title>` : ''}</path>`;
};
// opis elementów wewnętrznych pod przekrojem
D.pcsTxt = function (lay) {
  const a = [], np = (lay.pins || []).length, ni = (lay.inner || []).length, nd = (lay.diamond || []).length;
  if (np) a.push(`szpilki ${np}`); if (ni) a.push(`strz. wewn. ${ni}`); if (nd) a.push('romb');
  return (a.length ? ' · ' + a.join(' · ') : '') + (lay.stirMan ? ' (ręcznie)' : '');
};
// haki zamknięcia strzemienia w wierzchołku (łuk wokół pręta c o promieniu R): a1, a2 – kąty normalnych zewnętrznych w punktach
// styczności ramion schodzących się w wierzchołku; haki 135° – do wnętrza wzdłuż dwusiecznej, 90° – wzdłuż ramion
D.vertexHooks = function (c, R, a1, a2, L, angA, angB, col, w, tip) {
  const nx = -(Math.cos(a1) + Math.cos(a2)), ny = -(Math.sin(a1) + Math.sin(a2)), th = Math.atan2(ny, nx), dI = [Math.cos(th), Math.sin(th)];
  const P = a => [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)], f = p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`, nrm = a => { while (a <= -Math.PI) a += 2 * Math.PI; while (a > Math.PI) a -= 2 * Math.PI; return a; };
  const end = (a, ang) => {
    if (ang === 90) { const t1 = [-Math.sin(a), Math.cos(a)], dir = t1[0] * dI[0] + t1[1] * dI[1] >= 0 ? t1 : [-t1[0], -t1[1]], p0 = P(a), tk = 2;
      return `M${f(p0)} l${(dir[0] * L).toFixed(1)},${(dir[1] * L).toFixed(1)} m${(-dir[1] * tk).toFixed(1)},${(dir[0] * tk).toFixed(1)} l${(2 * dir[1] * tk).toFixed(1)},${(-2 * dir[0] * tk).toFixed(1)}`; }
    const tg1 = th + Math.PI / 2, tg2 = th - Math.PI / 2, d1 = nrm(tg1 - a), d2 = nrm(tg2 - a), dd = Math.abs(d1) <= Math.abs(d2) ? d1 : d2, t = a + dd, p1 = P(t);
    return `M${f(P(a))} A${R.toFixed(2)},${R.toFixed(2)} 0 0 ${dd > 0 ? 1 : 0} ${f(p1)} l${(dI[0] * L).toFixed(1)},${(dI[1] * L).toFixed(1)}`;
  };
  return `<path d="${end(a1, angA)} ${end(a2, angB || angA)}" stroke="${col}" stroke-width="${w.toFixed(2)}" stroke-linecap="round" fill="none"${angA === 90 && (angB || angA) === 90 ? ' stroke-opacity="0.6"' : ''}>${tip ? `<title>${tip}</title>` : ''}</path>`;
};
// zamknięty obrys wokół prętów (środki P, promień osi R, kolejność zgodna z ruchem wskazówek zegara na ekranie): odcinki styczne + łuki
D.wrapPath = function (P, R) {
  const n = P.length, f = p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`, T = [];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy) || 1, nx = uy / l, ny = -ux / l; T.push({ p0: [a[0] + nx * R, a[1] + ny * R], p1: [b[0] + nx * R, b[1] + ny * R], an: Math.atan2(ny, nx) }); }
  let d = `M${f(T[0].p0)}`;
  for (let i = 0; i < n; i++) { const t = T[i], t2 = T[(i + 1) % n]; d += ` L${f(t.p1)} A${R.toFixed(2)},${R.toFixed(2)} 0 0 1 ${f(t2.p0)}`; }
  return { d: d + ' Z', T };
};
// elementy wewnętrzne przekroju prostokątnego: strzemiona wewnętrzne (zamknięte, rysowane z odsunięciem od obwodowego),
// romb (łuki wokół prętów środkowych boków) i szpilki; w trybie edycji klikalne (data-z="pc:i" – element listy lay.pcs)
D.rectPieces = function (S, R, lay, X, Y, k, o) {
  let s = '';
  const dt = o.dt, col = o.col, K = {}, ext = d => (S.stir.ext !== 'auto' && +S.stir.ext > 0 ? +S.stir.ext : Math.max(10 * d, 75)), pext = d => (S.stir.pinExt !== 'auto' && +S.stir.pinExt > 0 ? +S.stir.pinExt : Math.max(10 * d, 75));
  lay.bars.forEach(b => { K[b.key] = b; });
  const hk = (a, b) => (a === b ? `${a}°` : `${a}° + ${b}°`), man = q => (q.man ? ' (zadane ręcznie)' : ''), cl = o.edit && !o.small ? ' – kliknij, aby zmienić' : '';
  let hits = '';
  const wrap = (q, body) => { if (o.edit && !o.small) hits += D.pcHit(body, q.pi, o.sel === q.pi); return body; };
  (lay.inner || []).forEach(q => {
    const w = Math.max(1.1, q.dp * k), off = (dt + q.dp) / 2 * 0.75, x0 = X(q.dir === 'h' ? q.x0 : q.x0 + off), x1 = X(q.dir === 'h' ? q.x1 : q.x1 - off), y0 = Y(q.dir === 'h' ? q.y0 + off : q.y0), y1 = Y(q.dir === 'h' ? q.y1 - off : q.y1);
    const rr = Math.min(q.r * k, (x1 - x0) / 2, (y1 - y0) / 2), tip = `Strzemię wewnętrzne ⌀${q.dp} (${q.dir === 'h' ? 'ramiona równoległe do h' : 'ramiona równoległe do b'}) – pręty ${q.keys.join(', ')}, haki ${hk(q.hA, q.hB)}${man(q)}${cl}`;
    let b = `<path d="M${x0 + rr},${y0} H${x1 - rr} A${rr},${rr} 0 0 1 ${x1},${y0 + rr} V${y1 - rr} A${rr},${rr} 0 0 1 ${x1 - rr},${y1} H${x0 + rr} A${rr},${rr} 0 0 1 ${x0},${y1 - rr} V${y0 + rr} A${rr},${rr} 0 0 1 ${x0 + rr},${y0} Z" fill="none" stroke="${col}" stroke-width="${w.toFixed(2)}" stroke-dasharray="${o.small ? '' : ''}"><title>${tip}</title></path>`;
    if (!o.small) b += D.vertexHooks([x0 + rr, y0 + rr], rr, Math.PI, 1.5 * Math.PI, Math.min(ext(q.dp) * k, (y1 - y0) * 0.3, (x1 - x0) * 0.6), q.hA, q.hB, col, w, tip);
    s += wrap(q, b);
  });
  (lay.diamond || []).forEach(q => {
    const w = Math.max(1.1, q.dp * k), C4 = q.keys.map(kk => K[kk]).filter(Boolean);
    if (C4.length !== 4) return;
    const P = C4.map(b => [X(b.x), Y(b.y)]), Rr = q.r * k, W = D.wrapPath(P, Rr), tip = `Strzemię – romb ⌀${q.dp}: pręty ${q.keys.join(', ')}, haki ${hk(q.hA, q.hB)}${man(q)}${cl}`;
    // ramiona schodzące się przy górnym pręcie: odcinek z lewego (T[3]) i do prawego (T[0])
    let b = `<path d="${W.d}" fill="none" stroke="${col}" stroke-width="${w.toFixed(2)}" stroke-linejoin="round"><title>${tip}</title></path>`;
    if (!o.small) b += D.vertexHooks(P[0], Rr, W.T[3].an, W.T[0].an, Math.min(ext(q.dp) * k, Math.abs(P[2][1] - P[0][1]) * 0.25), q.hA, q.hB, col, w, tip);
    s += wrap(q, b);
  });
  lay.pins.forEach(p => {
    if (!p.A || !p.B) return;
    const dp = p.dp || dt, w = Math.max(1.1, dp * k) * 0.9, hL = pext(dp) * k, Ld = p.dir === 'h' ? o.bh : o.bw;
    const tip = `Szpilka ⌀${dp} (${p.dir === 'h' ? 'w kierunku h' : 'w kierunku b'}): haki ${hk(p.hA, p.hB)} owinięte wokół ${p.A.virt ? 'strzemienia' : 'pręta ⌀' + p.A.d}${p.B.key !== p.A.key ? ' i ' + (p.B.virt ? 'strzemienia' : 'pręta ⌀' + p.B.d) : ''}, φ_m = ${(dp <= 16 ? 4 : 7) * dp} mm${p.man ? ' (zadana ręcznie)' : ''}${cl}`;
    s += wrap(p, D.pinPath([X(p.A.x), Y(p.A.y)], [X(p.B.x), Y(p.B.y)], p.A.R * k, p.B.R * k, p.hA, o.small ? Math.min(6, hL * 0.5) : Math.min(hL, 0.3 * Ld), col, w, tip, p.hB));
  });
  return { s, hits };
};
/* ------------------------------------------------------------ schemat słupa */
// kolory obciążeń (jak w legendzie)
D.KC = { perm: '#5d6778', imp: '#1d5bb8', snow: '#6a3fb5', wind: '#1d7f3c', temp: '#b5651d', other: '#a35d00', dir: '#7a3db8', sw: '#39414f' };
// odcinki słupa na schemacie: przekrój podstawowy i odcinki zmiennego przekroju (szerokość rysunku proporcjonalna do wymiaru)
D.colSegs = function (R, dir, cw, depth) {
  const g = R.g, L = g.L, P = ((R.S || {}).geom || {}).parts || [];
  const dOf = p => R.S.geom.shape === 'circ' ? p.D : dir === 'y' ? p.h : p.b;
  const cuts = new Set([0, L]); P.forEach(p => { cuts.add(Math.max(0, Math.min(L, p.z0 * 1000))); cuts.add(Math.max(0, Math.min(L, p.z1 * 1000))); });
  const zs = [...cuts].sort((x, y) => x - y), out = [];
  for (let i = 0; i < zs.length - 1; i++) {
    const z0 = zs[i], z1 = zs[i + 1]; if (z1 - z0 < 1) continue;
    const zm = (z0 + z1) / 2, p = P.find(q => q.z0 * 1000 <= zm && q.z1 * 1000 >= zm);
    const dp = p ? dOf(p) : depth, w = p ? Math.max(8, Math.min(48, cw * dp / depth)) : cw;
    out.push({ z0, z1, w, part: !!p, lab: p ? (R.S.geom.shape === 'circ' ? `⌀${p.D}` : `${p.b}×${p.h}`) : '' });
  }
  return out;
};
// obciążenia na schemacie – każde osobno, z oznaczeniem (G1, Q1…) i wartością charakterystyczną
D.schLoads = function (R, dir, o) {
  const g = R.g, { cx, cw, Y, tipY, W } = o; let s = '';
  const zOf = v => (v === '' || v === null || v === undefined || !isFinite(+v) || +v * 1000 >= g.L - 0.5) ? null : Math.max(0, +v * 1000);
  const its = (R.items || []).filter(it => it.kind !== 'sw');
  const col = it => D.KC[it.kind] || C.vio, li = it => it.src === undefined ? '' : it.src, pm = it => it.pm ? '±' : '';
  const hit = (it, k) => `class="ldhit" data-ld="${k}" data-li="${li(it)}" style="cursor:pointer"`;
  const wAt = z => { const q = D.colSegs(R, dir, cw, g.dir[dir].depth).find(q2 => q2.z0 <= z + 1e-6 && q2.z1 >= z - 1e-6); return q ? q.w : cw; };
  if (its.some(it => it.kind === 'dir')) {
    // siły obliczeniowe podane wprost – N_Ed wybranej kombinacji
    return `<g ${hit({}, 'N')}><title>Siła podłużna N_Ed – kliknij, aby zmienić</title><rect x="${cx - 70}" y="${tipY - 38}" width="80" height="40" fill="transparent"/><g stroke="${C.vio}" fill="${C.vio}"><line x1="${cx}" y1="${tipY - 34}" x2="${cx}" y2="${tipY}" stroke-width="1.8"/><path d="M${cx - 4},${tipY - 8} l4,8 l4,-8z"/></g>` + tx(cx - 6, tipY - 24, `N_Ed = ${fmt(o.NT / 1e3, 0)} kN`, { fs: 10, c: C.vio, a: 'end', w: 600 }) + '</g>';
  }
  // ciężar własny (G₀) – opis przy podstawie; wyłączony – wyszarzony „(pominięty)” (jak w BelkaŻB 2.10.2)
  { const on = !!(R.S && R.S.loads && R.S.loads.sw), G0 = (g.selfW || 0) * g.L / 1e3;
    s += `<g opacity="${on ? 1 : 0.5}"><title>${on ? `Ciężar własny słupa G₀ = ${fmt(G0, 1)} kN (${fmt((g.selfW || 0), 2)} kN/m) – wyłączenie: pole w legendzie` : 'Ciężar własny pominięty – włącz polem w legendzie'}</title><line x1="${cx}" y1="${Y(0.9)}" x2="${cx}" y2="${Y(0.1)}" stroke="${D.KC.sw}" stroke-width="0.8" stroke-dasharray="2 4"/>` + tx(cx - 24, Y(0) + 11, on ? `G₀ ${fmt(G0, 1)} kN` : 'G₀ (pominięty)', { fs: 8, c: on ? D.KC.sw : C.mut, a: 'end' }) + '</g>'; }
  // siły pionowe w głowicy – strzałki obok siebie (długość ~ wartość)
  const nTop = its.filter(it => it.N && zOf(it.zN) === null);
  if (nTop.length) {
    const nmax = Math.max(...nTop.map(it => Math.abs(it.N))), n = nTop.length, sp = Math.min(36, Math.max(15, W * 0.6 / n)), rot = sp < 30;
    if (n > 1) s += `<line x1="${cx - (n - 1) / 2 * sp - 4}" y1="${tipY}" x2="${cx + (n - 1) / 2 * sp + 4}" y2="${tipY}" stroke="${C.mut}" stroke-width="0.8"/>`;
    nTop.forEach((it, j) => {
      const x = cx + (j - (n - 1) / 2) * sp, len = 14 + 22 * Math.abs(it.N) / nmax, c = col(it), y0 = tipY - len, dn = it.N >= 0, e = +(dir === 'y' ? it.eh : it.eb) || 0;
      s += `<g ${hit(it, 'N')}><title>${esc(it.id)} ${esc(it.name || '')}: N_k = ${fmt(it.N, 1)} kN${e ? `, mimośród e = ${fmt(e, 0)} mm` : ''}${it.fromAbove ? ` (w tym z kondygnacji wyżej ${fmt(it.fromAbove, 1)} kN)` : ''} – kliknij, aby zmienić</title><rect x="${x - sp / 2}" y="${y0 - 30}" width="${sp}" height="${len + 32}" fill="transparent"/>` +
        `<g stroke="${c}" fill="${c}"><line x1="${x}" y1="${y0}" x2="${x}" y2="${tipY}" stroke-width="1.7"/>${dn ? `<path d="M${x - 3.5},${tipY - 7} l3.5,7 l3.5,-7z"/>` : `<path d="M${x - 3.5},${y0 + 7} l3.5,-7 l3.5,7z"/>`}</g>` +
        (rot ? tx(x + 3, y0 - 3, `${it.id} ${pm(it)}${fmt(it.N, 0)}${e ? ' e' + fmt(e, 0) : ''}`, { fs: 8.5, c, rot: -90, a: 'start', w: 600 })
          : tx(x, y0 - (e ? 24 : 14), it.id, { fs: 9, c, w: 700 }) + tx(x, y0 - (e ? 14 : 4), pm(it) + fmt(it.N, 0), { fs: 8.5, c }) + (e ? tx(x, y0 - 4, `e=${fmt(e, 0)}`, { fs: 7.5, c }) : '')) + '</g>';
    });
  }
  // siły poziome: strzałka po stronie przeciwnej do zwrotu (pcha słup), każda osobno
  const hv = it => +(dir === 'y' ? it.Hh : it.Hb) || 0, qv = it => +(dir === 'y' ? it.qh : it.qb) || 0;
  const used = {};
  its.filter(it => hv(it)).forEach(it => {
    const z = zOf(it.zH), zz = z === null ? g.L : z, k = Math.round(zz), j = used[k] = (used[k] || 0) + 1, v = hv(it), sg = v > 0 ? 1 : -1, c = col(it);
    const y = (z === null ? Y(1) + 8 : Y(zz / g.L)) + (j - 1) * 13, xa = cx - sg * (wAt(zz) / 2 + 3);
    s += `<g ${hit(it, 'H')}><title>${esc(it.id)} ${esc(it.name || '')}: H = ${pm(it)}${fmt(v, 2)} kN${z === null ? ' (głowica)' : ` na wysokości ${fmt(z / 1000, 2)} m`} – kliknij, aby zmienić</title><rect x="${Math.min(xa, xa - sg * 92)}" y="${y - 8}" width="92" height="16" fill="transparent"/>` +
      `<g stroke="${c}" fill="${c}"><line x1="${xa - sg * 32}" y1="${y}" x2="${xa}" y2="${y}" stroke-width="1.6"/><path d="M${xa},${y} l${-sg * 8},-4 v8z"/></g>` + tx(xa - sg * 35, y + 3.5, `${it.id} H=${pm(it)}${fmt(Math.abs(v), 1)}`, { fs: 8.5, c, a: sg > 0 ? 'end' : 'start', w: 600 }) + '</g>';
  });
  // obciążenia rozłożone (równomierne, trapezowe, trójkątne – na całej wysokości albo na odcinku) – osobne pasma, długość strzałek ~ q(z)
  let jq = 0;
  const profD = it => { const lt = it.lt || 'F'; if (lt === 'q' || lt === 'tr' || lt === 'tri') return (it.dir === 'z' ? 'z' : 'y') === dir ? window.EC2.profOf(it, g.L) : []; const v = qv(it); return v ? [[0, v], [g.L, v]] : []; };
  its.forEach(it => {
    const pr = profD(it); if (pr.length < 2 || !pr.some(p => Math.abs(p[1]) > 0)) return;
    const c = col(it), qmx = Math.max(...pr.map(p => Math.abs(p[1]))), sg = pr.reduce((a, p) => a + p[1], 0) >= 0 ? 1 : -1, off = cw / 2 + 3 + jq * 26, xa = cx - sg * off;
    const qAt = z => { for (let k = 0; k < pr.length - 1; k++) { const [za, qa] = pr[k], [zb, qb] = pr[k + 1]; if (z >= za - 1e-6 && z <= zb + 1e-6 && zb > za) return qa + (qb - qa) * (z - za) / (zb - za); } return 0; };
    const za = pr[0][0], zb = pr[pr.length - 1][0], uni = pr.length === 2 && Math.abs(pr[0][1] - pr[1][1]) < 1e-9, n = Math.max(2, Math.round((Y(za / g.L) - Y(zb / g.L)) / 22));
    const Lx = q => 4 + 15 * Math.abs(q) / qmx;
    let qq = '';
    for (let i = 0; i <= n; i++) { const z = za + (zb - za) * (uni ? (i + 0.5) / (n + 1) : i / n), q = qAt(z), y = Y(z / g.L); if (Math.abs(q) < 1e-9) continue; qq += `<line x1="${(xa - sg * Lx(q)).toFixed(1)}" y1="${y.toFixed(1)}" x2="${xa}" y2="${y.toFixed(1)}"/><path d="M${xa},${y.toFixed(1)} l${-sg * 5},-2.5 v5z"/>`; }
    const outl = pr.map(p => `${(xa - sg * Lx(p[1])).toFixed(1)},${Y(p[0] / g.L).toFixed(1)}`).join(' ');
    const vtxt = uni ? `q=${pm(it)}${fmt(Math.abs(pr[0][1]), 2)}` : (it.lt === 'tri' ? `q_max=${pm(it)}${fmt(qmx, 2)}` : `q=${pm(it)}${fmt(pr[0][1], 2)}→${fmt(pr[pr.length - 1][1], 2)}`);
    const rgt = za > 1 || zb < g.L - 1 ? ` na odcinku z = ${fmt(za / 1000, 2)}÷${fmt(zb / 1000, 2)} m` : ' na całej wysokości';
    s += `<g ${hit(it, 'q')}><title>${esc(it.id)} ${esc(it.name || '')}: ${esc(vtxt.replace('_max', ' max'))} kN/m${rgt} – kliknij, aby zmienić</title><rect x="${Math.min(xa, xa - sg * 21)}" y="${Y(zb / g.L)}" width="21" height="${Math.max(6, Y(za / g.L) - Y(zb / g.L))}" fill="transparent"/>` +
      `<g stroke="${c}" fill="${c}" stroke-width="1">${qq}<polyline points="${outl}" fill="none"/></g>` + tx(xa - sg * 9, Math.min(Y(za / g.L) + 12 + jq * 11, Y(0) + 24), `${it.id} ${vtxt}`, { fs: 8.5, c, a: sg > 0 ? 'end' : 'start', w: 600 }) + '</g>';
    jq++;
  });
  // momenty: skupiony (na wysokości z albo w głowicy) i momenty na końcach z analizy ramy – łuk ze strzałką przy słupie
  // łuk po lewej stronie słupa (strona obciążeń – po prawej jest wykres M): zwrot obrotu jak po prawej, opis w dwóch liniach między słupem a wymiarem L
  D.nArc = 0; const arcUsed = {}, yMid = (Y(0) + Y(1)) / 2;
  const arc = (y, v, c, lab, it, side) => { D.nArc++; { const k = Math.round(y), j = arcUsed[k] = (arcUsed[k] || 0) + 1; y += (j - 1) * (y < yMid ? 24 : -24); } const r = 9, x0 = cx + side * (cw / 2 + 2), ye = (v >= 0) === (side > 0) ? y + r : y - r, sw = side < 0 ? 0 : 1, t = lab.replace(/ kNm$/, '');
    const halo = 'stroke="#ffffff" stroke-width="3" paint-order="stroke" stroke-linejoin="round"', txt = side < 0 ? tx(x0 - r - 3, y - 1.5, it.id, { fs: 8, c, a: 'end', w: 600, attr: halo }) + tx(x0 - r - 3, y + 7.5, t, { fs: 8, c, a: 'end', w: 600, attr: halo }) : tx(x0 + side * (r + 3), y + 3, `${it.id} ${t}`, { fs: 8, c, a: 'start', w: 600 });
    return `<g ${hit(it, 'M')}><title>${esc(it.id)} ${esc(it.name || '')}: ${esc(lab)} – kliknij, aby zmienić</title><rect x="${Math.min(x0, x0 + side * 40)}" y="${y - 12}" width="40" height="24" fill="transparent"/><path d="M${x0},${y - r} A${r},${r} 0 0,${sw} ${x0},${y + r}" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M${x0 - side * 1.5},${ye} l${side * 6},-3 v6z" fill="${c}"/>` + txt + '</g>'; };
  its.forEach(it => {
    const c = col(it), lt = it.lt || 'F';
    if (lt === 'M' && (it.dir === 'z' ? 'z' : 'y') === dir && +it.C) { const z = zOf(it.zC), zz = z === null ? g.L - 1 : z; s += arc(Y(zz / g.L), +it.C, c, `M=${pm(it)}${fmt(+it.C, 1)} kNm`, it, -1); }
    if (lt === 'F') { const Mt = +(dir === 'y' ? it.Myt : it.Mzt) || 0, Mb = +(dir === 'y' ? it.Myb : it.Mzb) || 0;
      if (Mt) s += arc(Y(1) + 14, Mt, c, `M=${fmt(Mt, 1)} kNm`, it, -1);
      if (Mb) s += arc(Y(0) - 14, Mb, c, `M=${fmt(Mb, 1)} kNm`, it, -1); }
    if (lt === 'T' && (it.dir === 'z' ? 'z' : 'y') === dir && +it.dT) { const y1 = Y(0.62), y2 = Y(0.38);
      s += `<g ${hit(it, 'T')}><title>${esc(it.id)} ${esc(it.name || '')}: ΔT = ${fmt(+it.dT, 1)} K (różnica temperatur boków) – kliknij, aby zmienić</title><rect x="${cx - cw / 2}" y="${y1}" width="${cw / 2}" height="${y2 - y1}" fill="#c0262d" opacity="0.28"/><rect x="${cx}" y="${y1}" width="${cw / 2}" height="${y2 - y1}" fill="#1d5bb8" opacity="0.22"/>` + tx(cx + cw / 2 + 4, (y1 + y2) / 2 + 3, `${it.id} ΔT=${fmt(+it.dT, 0)} K`, { fs: 8, c, a: 'start', w: 600 }) + '</g>'; }
  });
  // siły pionowe na wysokości (wspornik, mimośród) – każda osobno
  const usedN = {};
  its.filter(it => it.N && zOf(it.zN) !== null).forEach(it => {
    const z = zOf(it.zN), e = +(dir === 'y' ? it.eh : it.eb) || 0, sg = e >= 0 ? 1 : -1, k = Math.round(z), j = usedN[k] = (usedN[k] || 0) + 1, c = col(it);
    const xb = cx + sg * (wAt(z) / 2), xe = xb + sg * 14, y = Y(z / g.L), xr = xe - sg * 6 + sg * (j - 1) * 30;
    s += `<g ${hit(it, 'Nz')}><title>${esc(it.id)} ${esc(it.name || '')}: N = ${fmt(it.N, 1)} kN na wysokości ${fmt(z / 1000, 2)} m${e ? `, mimośród ${fmt(e, 0)} mm (M = ${fmt(it.N * e / 1000, 1)} kNm)` : ''} – kliknij, aby zmienić</title><rect x="${Math.min(xb, xr + sg * 60)}" y="${y - 34}" width="${Math.abs(xr + sg * 60 - xb)}" height="40" fill="transparent"/></g>` +
      (j === 1 ? `<path d="M${xb},${y} h${sg * 14} v8 h${-sg * 14}z" fill="${C.conc}" stroke="${C.concL}"/>` : '') +
      `<g stroke="${c}" fill="${c}"><line x1="${xr}" y1="${y - 28}" x2="${xr}" y2="${y}" stroke-width="1.6"/><path d="M${xr - 4},${y - 7} l4,7 l4,-7z"/></g>` + tx(xr + sg * 4, y - 20, `${it.id} N=${fmt(it.N, 0)}`, { fs: 8.5, c, a: sg > 0 ? 'start' : 'end', w: 600 }) + (e ? tx(xr + sg * 4, y - 9, `e=${fmt(e, 0)}`, { fs: 8, c, a: sg > 0 ? 'start' : 'end' }) : '');
  });
  return s;
};
// dir: 'y' (płaszczyzna h) | 'z' (płaszczyzna b); o: {W, H, diag: 'M'|'N'|'none', combo, click}
D.schemeSVG = function (R, S, dir, o) {
  o = o || {};
  const g = R.g, B = R.buck[dir], sch = B.sch;
  const W = o.W || 300, H = o.H || 440;
  const mt = o.mt || 104, mb = o.mb || 76, cx = W * (o.cxf || 0.44), hh = H - mt - mb;
  const depth = g.dir[dir].depth, cw = Math.max(14, Math.min(34, depth / 25));
  const Y = xi => mt + (1 - xi) * hh;                 // ξ = 0 – podstawa
  let s = svgOpen(W, H, `class="schemesvg" data-dir="${dir}" data-mt="${mt}" data-hh="${hh}" data-l="${g.L}"`);
  s += tx(8, 16, dir === 'y' ? 'Płaszczyzna h – zginanie M_y' : 'Płaszczyzna b – zginanie M_z', { fs: 11.5, w: 650, a: 'start' });
  s += tx(8, 30, `${B.schName.replace(/ \(.*\)/, '')}${B.braced ? '' : ''}`, { fs: 9.5, a: 'start', c: C.ink2 });
  // słup (odcinki zmiennego przekroju – szerokość wg wymiaru odcinka); lewy klik – zaznaczenie, dwuklik – obciążenie w tym miejscu
  const segs = D.colSegs(R, dir, cw, depth);
  s += `<g class="schcol${o.sel ? ' sel' : ''}" data-col="${dir}" style="cursor:pointer"><title>Lewy przycisk – zaznacz słup; dwuklik – dodaj obciążenie w tym miejscu; prawy – menu (obciążenia, przekrój, podparcie)</title>` +
    segs.map(q => `<rect x="${cx - q.w / 2}" y="${Y(q.z1 / g.L)}" width="${q.w}" height="${Math.max(1, Y(q.z0 / g.L) - Y(q.z1 / g.L))}" fill="${o.sel ? '#dbe7fb' : C.conc}" stroke="${o.sel ? C.acc : C.concL}" stroke-width="${o.sel ? 2.2 : 1.2}"/>`).join('') + '</g>';
  segs.filter(q => q.part && Y(q.z0 / g.L) - Y(q.z1 / g.L) > 34).forEach(q => { s += tx(cx + 3, (Y(q.z0 / g.L) + Y(q.z1 / g.L)) / 2, q.lab, { fs: 8, rot: -90, c: C.ink2, w: 600 }); });
  const mainSeg = segs.filter(q => !q.part).sort((a2, b2) => (b2.z1 - b2.z0) - (a2.z1 - a2.z0))[0], xiLab = mainSeg && segs.length > 1 ? (mainSeg.z0 + mainSeg.z1) / 2 / g.L : 0.5;
  // podpory
  const hatch = (x, y, w, up) => { let p = `<line x1="${x - w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y}" stroke="${C.ink}" stroke-width="1.6"/>`; for (let i = 0; i <= 6; i++) { const xx = x - w / 2 + i * w / 6; p += `<line x1="${xx}" y1="${y}" x2="${xx - 6}" y2="${y + (up ? -7 : 7)}" stroke="${C.gnd}" stroke-width="0.9"/>`; } return p; };
  const fixedBot = ['cant', 'fp', 'ff', 'ffs'].includes(sch), pinBot = sch === 'pp';
  const nTopN = (R.items || []).filter(it => it.kind !== 'sw' && it.kind !== 'dir' && it.N && !(it.zN !== '' && it.zN !== null && it.zN !== undefined && isFinite(+it.zN) && +it.zN * 1000 < g.L - 0.5)).length, lx = cx + Math.max(16, nTopN > 1 ? (nTopN - 1) / 2 * Math.min(36, Math.max(15, W * 0.6 / nTopN)) + 12 : 16);
  let sup = '';
  if (fixedBot) sup += hatch(cx, Y(0), cw + 26, false);
  if (pinBot) sup += `<path d="M${cx},${Y(0)} l-9,13 h18 z" fill="#ffffff" stroke="${C.ink}" stroke-width="1.3"/>` + hatch(cx, Y(0) + 13, 30, false);
  if (sch === 'pp' || sch === 'fp') sup += `<path d="M${cx},${Y(1)} l-9,-13 h18 z" fill="#ffffff" stroke="${C.ink}" stroke-width="1.3"/><line x1="${cx - 12}" y1="${Y(1) - 13}" x2="${cx + 12}" y2="${Y(1) - 13}" stroke="${C.ink}" stroke-width="1.6"/>` + tx(lx, Y(1) - 6, 'przegub nieprzesuwny', { fs: 8.5, a: 'start', c: C.mut });
  if (sch === 'ff') sup += hatch(cx, Y(1), cw + 26, true);
  if (sch === 'ffs') sup += hatch(cx, Y(1) - 7, cw + 26, true) + `<circle cx="${cx - 8}" cy="${Y(1) - 3.5}" r="3" fill="none" stroke="${C.ink}"/><circle cx="${cx + 8}" cy="${Y(1) - 3.5}" r="3" fill="none" stroke="${C.ink}"/>` + tx(Math.max(cx + 22, lx), Y(1) - 10, 'przesuwne', { fs: 8.5, a: 'start', c: C.mut });
  if (sch === 'cant') sup += tx(Math.max(cx + 14, lx), Y(1) - 4, 'swobodny', { fs: 8.5, a: 'start', c: C.mut });
  s += `<g class="supp" data-sch="${dir}" style="cursor:pointer">${sup}<rect x="${cx - 40}" y="${Y(1) - 22}" width="80" height="22" fill="transparent"/><rect x="${cx - 40}" y="${Y(0)}" width="80" height="22" fill="transparent"/></g>`;
  // kombinacja do pokazania
  const res = R.res || [];
  const oc = o.combo !== undefined && res[o.combo] ? res[o.combo] : (res.length ? res.reduce((a, q) => (q[dir].u > a[dir].u ? q : a)) : null);
  if (oc) {
    const r = oc[dir], fr = oc.fr;
    // obciążenia: każde obciążenie (G1, Q1, …) osobno, wartości charakterystyczne (jak w BelkaŻB); w trybie sił wprost – N_Ed kombinacji
    const NT = fr.Ntop;
    const tipY = Y(1) - ({ pp: 15, fp: 15, ff: 9, ffs: 16, cant: 2 }[sch] || 2);
    s += D.schLoads(R, dir, { cx, cw, Y, tipY, W, NT, oc });
    // wykres
    const mode = o.diag || 'M';
    if ((mode === 'M' || mode === 'V') && R.lay.n) s += `<rect class="mhit" x="${cx + cw / 2 + 2}" y="${Y(1)}" width="${Math.max(10, W - cx - cw / 2 - 6)}" height="${hh}" fill="transparent" style="cursor:crosshair"><title>Kliknij – przekrój i siły na tej wysokości</title></rect>`;
    if (mode === 'M' && r) {
      const ms = D.momentSeries(R, oc, dir), n = ms.M0.length - 1;
      const vals = ms.M0.map(v => v * 1e6), tot = ms.tot.map(v => v * 1e6);
      const m0 = Math.max(...tot.map(Math.abs), ...vals.map(Math.abs), 1), mxA = a => a ? Math.max(...a.map(Math.abs)) * 1e6 : 0, inS = a => a && mxA(a) <= 2.6 * m0;
      const off = [o.mrd && !inS(o.mrd) ? `przyjęte ${fmt(mxA(o.mrd) / 1e6, 0)}` : '', o.mrdP && !inS(o.mrdP) ? `wymagane ${fmt(mxA(o.mrdP) / 1e6, 0)}` : ''].filter(Boolean);
      if (o.mrd && !inS(o.mrd)) o.mrd = null; if (o.mrdP && !inS(o.mrdP)) o.mrdP = null;
      const mx = Math.max(m0, mxA(o.mrd), mxA(o.mrdP));
      if (off.length) s += tx(W - 6, 44, `M_Rd: ${off.join(', ')} kNm (poza skalą)`, { fs: 9, a: 'end', c: C.ok });
      const sc = (W - cx - 40) / mx * 0.9;
      const X = v => Math.max(4, Math.min(W - 4, cx + v * sc));
      // nośność M_Rd(N_Ed(x)) – zbrojenie przyjęte (ciągła) i wymagane z doboru (przerywana), po stronie momentu
      const sgAt = i => (tot[i] >= 0 ? 1 : -1);
      if (o.mrd) s += `<polyline points="${o.mrd.map((v, i) => `${X(sgAt(i) * Math.abs(v) * 1e6).toFixed(1)},${Y(i / n).toFixed(1)}`).join(' ')}" fill="none" stroke="${C.ok}" stroke-width="1.5"/>`;
      if (o.mrdP) s += `<polyline points="${o.mrdP.map((v, i) => `${X(sgAt(i) * Math.abs(v) * 1e6).toFixed(1)},${Y(i / n).toFixed(1)}`).join(' ')}" fill="none" stroke="${C.ok}" stroke-width="1.4" ${o.mrd ? 'stroke-dasharray="7 3"' : ''}/>`;
      const ptsT = tot.map((v, i) => `${X(v).toFixed(1)},${Y(i / n).toFixed(1)}`).join(' ');
      const pts0 = vals.map((v, i) => `${X(v).toFixed(1)},${Y(i / n).toFixed(1)}`).join(' ');
      s += `<polygon points="${cx},${Y(0)} ${ptsT} ${cx},${Y(1)}" fill="${C.red}" fill-opacity="0.12" stroke="none"/>`;
      s += `<polyline points="${ptsT}" fill="none" stroke="${C.red}" stroke-width="1.6"/><polyline points="${pts0}" fill="none" stroke="${C.acc}" stroke-width="1.3" stroke-dasharray="5 3"/>`;
      // opisy: podstawa, środek, głowica (wartości obliczeniowe z przekrojów); przy największym |M_Ed| – zbrojenie wymagane (jak w BelkaŻB: pod wartością na wykresie M)
      const gi = r.secs.reduce((a2, q, k) => (Math.abs(q.M) > Math.abs(r.secs[a2].M) ? k : a2), 0);
      r.secs.forEach((sc2, k) => { const y = Y(sc2.xi), v = tot[Math.round(sc2.xi * n)], ax = Math.min(W - 4, X(v) + (v >= 0 ? 5 : -5)), al = v >= 0 ? 'start' : 'end', yv = y + (sc2.key === 'top' ? 12 : sc2.key === 'base' ? -5 : 4);
        s += `<circle cx="${X(v)}" cy="${y}" r="2.6" fill="${C.red}"/>` + tx(ax, yv, fmt(sc2.M / 1e6, 1), { fs: 9.5, c: C.red, a: al, w: 600 });
        if (k !== gi || !o.prop) return;
        // zbrojenie wymagane z doboru w tle (wszystkie warunki) – klik: wybór średnicy (liczba prętów dobierana do niej)
        const yb = sc2.key === 'base' ? yv - 12 : yv + 13, pr = o.prop;
        if (pr.pend) { s += tx(ax, yb, 'dobór…', { fs: 9, c: C.mut, a: al }); return; }
        const t = pr.txt ? pr.txt : pr.err ? 'przekrój za mały' : ''; if (!t) return;
        const tw = t.length * 6.6 + 4, ax2 = al === 'start' ? Math.min(ax, W - tw) : Math.max(ax, tw), bx = al === 'start' ? ax2 - 2 : ax2 - tw + 2;
        s += `<g class="dsel" data-dsel="${dir}" style="cursor:pointer"><title>${pr.txt ? `Zbrojenie wymagane: ${t} (dobór: najmniejsza masa stali spełniająca wszystkie warunki – SGN z II rzędem, A_s,min, rozstaw 8.2, SGU, pożar – przy obecnych wymiarach; to samo zada „Dobierz zbrojenie”). Kliknij, aby wybrać średnicę prętów.` : 'Przy tych wymiarach nie da się dobrać zbrojenia spełniającego wszystkie warunki – powiększ przekrój (✖ przy wymiarach). Kliknij – wybór średnicy prętów.'}</title><rect x="${bx.toFixed(1)}" y="${(yb - 11).toFixed(1)}" width="${tw.toFixed(1)}" height="14" fill="transparent"/>` + tx(ax2, yb, t, { fs: 11, c: pr.err ? C.red : '#9b1c22', a: al, w: 700, attr: 'class="dsel"' }) + '</g>';
      });
      s += `<g font-size="9.5"><line x1="8" y1="${H - 42}" x2="24" y2="${H - 42}" stroke="${C.acc}" stroke-dasharray="5 3"/>` + tx(28, H - 39, 'M₀ – I rząd', { fs: 9.5, a: 'start', c: C.ink2 }) + `<line x1="100" y1="${H - 42}" x2="116" y2="${H - 42}" stroke="${C.red}" stroke-width="1.6"/>` + tx(120, H - 39, 'M_Ed [kNm]', { fs: 9.5, a: 'start', c: C.ink2 }) +
        (o.mrd || o.mrdP ? `<line x1="8" y1="${H - 28}" x2="24" y2="${H - 28}" stroke="${C.ok}" stroke-width="1.5" ${o.mrd ? '' : 'stroke-dasharray="7 3"'}/>` + tx(28, H - 25, o.mrd ? 'M_Rd – przyjęte' + (o.mrdP ? ' (- - wymagane)' : '') : 'M_Rd – zbrojenie wymagane', { fs: 9.5, a: 'start', c: C.ink2 }) : '') + '</g>';
    } else if (mode === 'N') {
      const mx = Math.max(Math.abs(fr.Nbot), 1), sc = (W - cx - 40) / mx * 0.8;
      s += `<polygon points="${cx},${Y(0)} ${cx + fr.Nbot * sc},${Y(0)} ${cx + fr.Ntop * sc},${Y(1)} ${cx},${Y(1)}" fill="${C.vio}" fill-opacity="0.12" stroke="${C.vio}"/>` + tx(cx + fr.Nbot * sc + 4, Y(0) - 4, fmt(fr.Nbot / 1e3, 0), { fs: 9.5, c: C.vio, a: 'start' }) + tx(cx + fr.Ntop * sc + 4, Y(1) + 12, fmt(fr.Ntop / 1e3, 0), { fs: 9.5, c: C.vio, a: 'start' });
      s += tx(8, H - 25, 'N_Ed [kN] – z ciężarem własnym', { fs: 9.5, a: 'start', c: C.ink2 });
    } else if (mode === 'V') {
      // siła poprzeczna V_Ed = dM_Ed/dx (z II rzędem), nośność V_Rd,c i V_Rd,s; strefy strzemion (kliknięcie – zmiana)
      const ms = D.momentSeries(R, oc, dir), n = ms.tot.length - 1, Lm = g.L / 1000;
      const V = D.vSeries(R, oc, dir); void Lm;
      const q = (R.sh || {})[dir], VRc = q ? q.VRdc / 1e3 : 0, VRs = q && q.VRds ? q.VRds / 1e3 : 0;
      const vm = Math.max(...V.map(Math.abs), 1), showRc = VRc > 0 && VRc <= 4 * vm, sc = (W - cx - 40) / Math.max(vm, showRc ? VRc : 0) * 0.85, X = v => Math.max(4, Math.min(W - 4, cx + v * sc));
      if (VRc > 0 && !showRc) s += tx(W - 6, 44, `V_Rd,c = ${fmt(VRc, 0)} kN (poza skalą)`, { fs: 9, a: 'end', c: C.ok });
      const pts = V.map((v, i) => `${X(Math.abs(v)).toFixed(1)},${Y(i / n).toFixed(1)}`).join(' ');
      s += `<polygon points="${cx},${Y(0)} ${pts} ${cx},${Y(1)}" fill="${C.red}" fill-opacity="0.12"/><polyline points="${pts}" fill="none" stroke="${C.red}" stroke-width="1.5"/>`;
      if (showRc) s += `<line x1="${X(VRc)}" y1="${Y(1)}" x2="${X(VRc)}" y2="${Y(0)}" stroke="${C.ok}" stroke-width="1.3" stroke-dasharray="6 3"/>` + tx(X(VRc) - 3, Y(1) + 12, `V_Rd,c = ${fmt(VRc, 0)}`, { fs: 9, c: C.ok, a: 'end' });
      const iV = V.reduce((a2, v, i) => (Math.abs(v) > Math.abs(V[a2]) ? i : a2), 0); s += `<circle cx="${X(Math.abs(V[iV]))}" cy="${Y(iV / n)}" r="2.6" fill="${C.red}"/>` + tx(X(Math.abs(V[iV])) + 4, Y(iV / n) - 4, fmt(Math.abs(V[iV]), 1), { fs: 9.5, c: C.red, a: 'start', w: 600 });
      const T = R.ties;
      if (T && R.lay.n) {
        const zx = cx - cw / 2 - 30, band = (y0, y1, txt, k) => `<g class="stzone" data-tz="${k}"><title>Strzemiona ${txt} – kliknij, aby zmienić</title><rect x="${zx - 4}" y="${Y(y1 / g.L)}" width="22" height="${Math.max(4, Y(y0 / g.L) - Y(y1 / g.L))}" fill="${C.tie}" fill-opacity="${k === 'mid' ? 0.08 : 0.2}" stroke="${C.tie}" stroke-width="0.8"/></g>` + tx(zx - 7, (Y(y0 / g.L) + Y(y1 / g.L)) / 2 + 3, txt, { fs: 9, c: C.tie, a: 'end', w: 600 });
        s += band(0, T.zBot, `⌀${R.lay.dt}/${T.sRed}`, 'bot');
        if (g.L - T.zBot - T.zTop > 1) s += band(T.zBot, g.L - T.zTop, `⌀${R.lay.dt}/${T.s}`, 'mid');
        if (T.zTop > 1) s += band(g.L - T.zTop, g.L, `⌀${R.lay.dt}/${T.sRed}`, 'top');
      }
      s += tx(8, H - 39, `V_Ed = dM_Ed/dx [kN]${q ? `; V_Ed,max = ${fmt(q.VEd / 1e3, 1)} kN` : ''}`, { fs: 9.5, a: 'start', c: C.ink2 }) + tx(8, H - 25, `z lewej – strzemiona w strefach (kliknij)${VRs ? `; V_Rd,s = ${fmt(VRs, 0)} kN` : ''}`, { fs: 9, a: 'start', c: C.mut });
    } else if (mode === 'R') {
      // reakcje podpór (siły na fundament i strop) – wartości obliczeniowe kombinacji, z imperfekcją i II rzędem
      const ms = D.momentSeries(R, oc, dir), n = ms.tot.length - 1, Lm = g.L / 1000;
      const VV = D.vSeries(R, oc, dir), Vat = i => VV[i]; void Lm;
      const fixB = ['cant', 'fp', 'ff', 'ffs'].includes(sch), supT = sch !== 'cant', fixT = sch === 'ff' || sch === 'ffs';
      const arrH = (y, v, lab) => { const sg = v >= 0 ? -1 : 1, xa = cx + sg * (cw / 2 + 2); return `<g stroke="${C.ok}" fill="${C.ok}"><line x1="${xa + sg * 30}" y1="${y}" x2="${xa}" y2="${y}" stroke-width="1.7"/><path d="M${xa},${y} l${sg * 8},-4 v8z"/></g>` + tx(xa + sg * 33, y + 3.5, lab, { fs: 9.5, c: C.ok, a: sg > 0 ? 'start' : 'end', w: 600 }); };
      const arcM = (y, v, lab, up) => `<path d="M${cx + cw / 2 + 8},${y + (up ? 12 : -12)} a14,14 0 0,${v >= 0 ? 1 : 0} 0,${up ? -24 : 24}" fill="none" stroke="${C.ok}" stroke-width="1.5"/>` + tx(cx + cw / 2 + 26, y + (up ? -8 : 14), lab, { fs: 9.5, c: C.ok, a: 'start', w: 600 });
      const N0 = fr.Nbot / 1e3, Vb = Vat(0), Vt = Vat(n), Mb = ms.tot[0], Mt = ms.tot[n];
      s += `<g stroke="${C.ok}" fill="${C.ok}"><line x1="${cx + cw / 2 + 40}" y1="${Y(0) + 26}" x2="${cx + cw / 2 + 40}" y2="${Y(0) + 4}" stroke-width="1.8"/><path d="M${cx + cw / 2 + 36},${Y(0) + 12} l4,-8 l4,8z"/></g>` + tx(cx + cw / 2 + 46, Y(0) + 20, `R_N = ${fmt(N0, 0)} kN`, { fs: 9.5, c: C.ok, a: 'start', w: 600 });
      s += arrH(Y(0) - 6, Vb, `H = ${fmt(Math.abs(Vb), 1)} kN`);
      if (fixB || Math.abs(Mb) > 0.05) s += arcM(Y(0) - 26, Mb, `M = ${fmt(Math.abs(Mb), 1)} kNm`, true);
      if (supT) s += arrH(Y(1) + 8, -Vt, `H = ${fmt(Math.abs(Vt), 1)} kN`);
      if (supT && (fixT || Math.abs(Mt) > 0.05)) s += arcM(Y(1) + 30, Mt, `M = ${fmt(Math.abs(Mt), 1)} kNm`, false);
      s += tx(8, H - 39, 'Reakcje (obliczeniowe, z e_i i II rzędem)', { fs: 9.5, a: 'start', c: C.ink2 }) + tx(8, H - 25, 'tabela reakcji od obciążeń – pod schematem', { fs: 9, a: 'start', c: C.mut });
    } else if (mode === 'buck') {
      // postać wyboczenia i długość wyboczeniowa
      const n = 40, amp = 22; let p = '';
      for (let i = 0; i <= n; i++) { const xi = i / n; let v = sch === 'cant' ? 1 - Math.cos(Math.PI * xi / 2) : sch === 'ffs' ? (1 - Math.cos(Math.PI * xi)) / 2 : window.EC2.m2Shape(sch, true, xi); p += `${(cx - cw / 2 - 8 - v * amp).toFixed(1)},${Y(xi).toFixed(1)} `; }
      s += `<polyline points="${p}" fill="none" stroke="${C.warn}" stroke-width="1.4" stroke-dasharray="6 3"/>`;
      // wartości: e_i (imperfekcja), e_2 (ugięcie II rzędu) w miejscu największego wygięcia, l₀, λ / λ_lim, N_B
      let iMx = 0, vMx = 0; for (let i = 0; i <= n; i++) { const xi = i / n, v = sch === 'cant' ? 1 - Math.cos(Math.PI * xi / 2) : sch === 'ffs' ? (1 - Math.cos(Math.PI * xi)) / 2 : window.EC2.m2Shape(sch, true, xi); if (Math.abs(v) > vMx) { vMx = Math.abs(v); iMx = i; } }
      const NEd = r ? Math.max(1, (B.braced ? fr.Nmid : fr.Nbot)) : 1, e2 = r && isFinite(r.M2) && r.M2 > 0 ? r.M2 / NEd : 0, ym = Y(iMx / n), xm = cx - cw / 2 - 8 - vMx * amp;
      s += `<circle cx="${xm}" cy="${ym}" r="2.8" fill="${C.warn}"/><line x1="${xm}" y1="${ym}" x2="${cx - cw / 2}" y2="${ym}" stroke="${C.warn}" stroke-width="0.8" stroke-dasharray="2 2"/>`;
      const eT = (r ? r.ei : 0) + (isFinite(e2) ? e2 : 0);
      s += tx(xm + 2, ym - 8, `${fmt(eT, 1)}`, { fs: 10, a: 'middle', c: C.red, w: 700 });
      s += tx(8, H - 52, `e_i = ${fmt(r ? r.ei : 0, 1)} mm, e_2 = ${r && r.slender ? (isFinite(r.M2) ? fmt(e2, 1) : '∞') : '0'} mm → e_i + e_2 = ${fmt(eT, 1)} mm`, { fs: 9.5, a: 'start', c: C.red, w: 600 });
      s += tx(8, H - 39, `l₀ = ${fmt(B.l0 / 1000, 2)} m (β = ${fmt(B.beta, 2)}), λ = ${fmt(B.lam, 1)} ${r && r.slender ? '>' : '≤'} λ_lim = ${r ? fmt(r.lamLim, 1) : '—'}`, { fs: 9.5, a: 'start', c: C.ink2 });
      s += tx(8, H - 25, r && r.NB ? `N_B = ${fmt(r.NB / 1e3, 0)} kN, N_Ed = ${fmt(NEd / 1e3, 0)} kN` : `N_Ed = ${fmt(NEd / 1e3, 0)} kN; wygięcie e_i + e_2 – w miejscu największego ugięcia`, { fs: 9, a: 'start', c: C.mut });
    }
    s += tx(8, H - 9, `${(oc.c.name || '').slice(0, 40)} · N_Ed,głowica = ${fmt(NT / 1e3, 0)} kN`, { fs: 9, a: 'start', c: C.mut });
  }
  // wymiary
  if (o.dims !== false) s += dimV(cx - cw / 2 - (D.nArc ? 60 : 46), Y(1), Y(0), `L = ${fmt(g.L / 1000, 2)} m`, { fs: 10 });
  // na środku słupa: klasa betonu i przekrój × długość (jak w BelkaŻB 2.10 – na środku przęsła)
  if (o.cls) s += tx(cx + 3, Y(xiLab), `${o.cls} · ${o.sec || ''} × ${fmt(g.L / 1000, 2)} m`, { fs: 8.5, rot: -90, c: C.ink2, w: 600 });
  s += tx(W - 6, 16, `l₀ = ${fmt(B.l0 / 1000, 2)} m`, { fs: 10.5, a: 'end', w: 600, c: C.warn }) + tx(W - 6, 30, `λ = ${fmt(B.lam, 1)}`, { fs: 10, a: 'end', c: C.ink2 });
  return s + '</svg>';
};

/* ------------------------------------------------------- wykres xy (interakcja) */
// o: {W, H, title, xl, yl, curves:[{pts:[[x,y]], c, fill, dash, l}], points:[{x,y,c,r,l,gov}], sym:true}
D.xyChart = function (o) {
  const W = o.W || 420, H = o.H || 380, ml = 56, mr = 16, mt = 40, mb = 42;
  const xs = [], ys = [];
  (o.curves || []).forEach(c => c.pts.forEach(p => { xs.push(p[0]); ys.push(p[1]); }));
  (o.points || []).forEach(p => { xs.push(p.x); ys.push(p.y); });
  let xmin = Math.min(0, ...xs), xmax = Math.max(0, ...xs), ymin = Math.min(0, ...ys), ymax = Math.max(0, ...ys);
  if (o.sym) { const a = Math.max(Math.abs(xmin), Math.abs(xmax)); xmin = -a; xmax = a; }
  if (o.symY) { const a = Math.max(Math.abs(ymin), Math.abs(ymax)); ymin = -a; ymax = a; }
  const px = (xmax - xmin) * 0.06 || 1, py = (ymax - ymin) * 0.06 || 1; xmin -= px; xmax += px; ymin -= py; ymax += py;
  const X = x => ml + (x - xmin) / (xmax - xmin) * (W - ml - mr), Y = y => H - mb - (y - ymin) / (ymax - ymin) * (H - mt - mb);
  let s = svgOpen(W, H, 'class="xychart"');
  s += tx(ml - 40, 16, o.title || '', { fs: 12, w: 650, a: 'start' });
  niceTicks(ymin, ymax, 7).forEach(t => { s += `<line x1="${ml}" y1="${Y(t)}" x2="${W - mr}" y2="${Y(t)}" stroke="${C.grid}"/>` + tx(ml - 5, Y(t) + 3.5, fmt(t, 0), { fs: 9.5, c: C.mut, a: 'end' }); });
  niceTicks(xmin, xmax, 7).forEach(t => { s += `<line x1="${X(t)}" y1="${mt}" x2="${X(t)}" y2="${H - mb}" stroke="${C.grid2}"/>` + tx(X(t), H - mb + 13, fmt(t, 0), { fs: 9.5, c: C.mut }); });
  s += `<line x1="${ml}" y1="${Y(0)}" x2="${W - mr}" y2="${Y(0)}" stroke="${C.concL}"/><line x1="${X(0)}" y1="${mt}" x2="${X(0)}" y2="${H - mb}" stroke="${C.concL}"/>`;
  s += tx((ml + W - mr) / 2, H - 6, o.xl || '', { fs: 10.5, c: C.ink2 }) + tx(13, (mt + H - mb) / 2, o.yl || '', { fs: 10.5, c: C.ink2, rot: -90 });
  (o.curves || []).forEach(c => {
    const pts = c.pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
    s += c.fill ? `<polygon points="${pts}" fill="${c.fill}" fill-opacity="${c.fo || 0.08}" stroke="${c.c}" stroke-width="${c.w || 1.6}" ${c.dash ? `stroke-dasharray="${c.dash}"` : ''}/>` : `<polyline points="${pts}" fill="none" stroke="${c.c}" stroke-width="${c.w || 1.6}" ${c.dash ? `stroke-dasharray="${c.dash}"` : ''}/>`;
  });
  (o.points || []).forEach(p => { s += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${p.r || 2.6}" fill="${p.c || C.acc}" ${p.gov ? `stroke="#ffffff" stroke-width="1"` : 'fill-opacity="0.75"'} ${p.ci !== undefined ? `data-ci="${p.ci}" style="cursor:pointer"` : ''}><title>${esc(p.t || '')}</title></circle>`; if (p.l) s += tx(X(p.x) + 6, Y(p.y) - 6, p.l, { fs: 9.5, c: p.c || C.acc, a: 'start', w: 600 }); });
  // legenda
  let ly = mt + 4; (o.legend || []).forEach(l => { s += `<line x1="${W - mr - 150}" y1="${ly}" x2="${W - mr - 134}" y2="${ly}" stroke="${l.c}" stroke-width="2" ${l.dash ? `stroke-dasharray="${l.dash}"` : ''}/>` + (l.dot ? `<circle cx="${W - mr - 142}" cy="${ly}" r="3" fill="${l.c}"/>` : '') + tx(W - mr - 130, ly + 3.5, l.l, { fs: 9.5, a: 'start', c: C.ink2 }); ly += 13; });
  return s + '</svg>';
};
// krzywa interakcji N–M w kierunku (zamknięta: M > 0 i M < 0)
D.interactionSVG = function (R, dir, o) {
  o = o || {};
  const U = R.dirs[dir].U;
  let loop;
  if (U.rotTab) { const t = U.rotTab; loop = t.Ns.map((N, i) => [(t.P[i] || 0) / 1e6, N / 1e3]).concat(t.Ns.map((N, i) => [-(t.Q[i] || 0) / 1e6, N / 1e3]).reverse()); }
  else {
    const P = U.pos.curve(90).map(([M, N]) => [M / 1e6, N / 1e3]);
    const Nn = U.neg.curve(90).map(([M, N]) => [-M / 1e6, N / 1e3]);
    loop = P.concat(Nn.reverse());
  }
  const pts = [];
  const res = R.res || [], govC = o.gov;
  res.forEach(q => { const r = q[dir]; r.secs.forEach(sc => { pts.push({ x: (sc.sg || 1) * sc.M / 1e6, y: sc.N / 1e3, c: q.ci === govC ? C.red : C.acc, r: q.ci === govC ? 4 : 2.4, gov: q.ci === govC, ci: q.ci, t: `${q.c.name} – ${sc.key === 'base' ? 'podstawa' : sc.key === 'top' ? 'głowica' : 'środek'}: N = ${fmt(sc.N / 1e3, 1)} kN, M = ${fmt(sc.M / 1e6, 1)} kNm, η = ${fmt(sc.u * 100, 0)}%` }); }); });
  pts.sort((a, b) => (a.gov ? 1 : 0) - (b.gov ? 1 : 0));
  return D.xyChart({ W: o.W || 420, H: o.H || 400, title: o.title || (dir === 'y' ? 'Krzywa interakcji N–M_y (płaszczyzna h)' : 'Krzywa interakcji N–M_z (płaszczyzna b)'), xl: dir === 'y' ? 'M_y [kNm]' : 'M_z [kNm]', yl: 'N [kN] (ściskanie +)', curves: [{ pts: loop, c: C.ok, fill: C.ok, fo: 0.07 }], points: pts, sym: true,
    legend: [{ c: C.ok, l: 'nośność N_Rd – M_Rd' }, { c: C.acc, l: 'kombinacje (M_Ed z II rz.)', dot: true }, { c: C.red, l: 'kombinacja decydująca', dot: true }] });
};
// kontur M_y – M_z przy N (metoda włókien)
D.contourSVG = function (R, N, pts, o) {
  o = o || {};
  if (!R.bx) return '';
  const ct = R.bx.contour(N); if (!ct) return '';
  const loop = ct.map(([My, Mz]) => [Mz / 1e6, My / 1e6]);
  loop.push(loop[0]);
  return D.xyChart({ W: o.W || 400, H: o.H || 400, title: o.title || `Kontur nośności M_z – M_y przy N = ${fmt(N / 1e3, 0)} kN`, xl: 'M_z [kNm]', yl: 'M_y [kNm]', curves: [{ pts: loop, c: C.ok, fill: C.ok, fo: 0.07 }], points: pts, sym: true, symY: true,
    legend: [{ c: C.ok, l: 'kontur M_Rd (włókna)' }, { c: C.red, l: 'M_Ed (decydujące)', dot: true }] });
};

/* -------------------------------------------- wykres wartości na wysokości słupa */
// o: {W, H, L (mm), series:[{v: Float64Array/[] (ξ = i/n), c, l, dash, fill}], title, unit, marks}
D.heightChart = function (o) {
  const W = o.W || 260, H = o.H || 380, ml = 40, mr = 16, mb = 38;
  // legenda (zawijana do szerokości wykresu); o.legend – własne pozycje legendy (np. obwiednia max / min jako jedna pozycja)
  const lgP = []; { let lx = 6, ly = 28; (o.legend || o.series.filter(se => se.l)).forEach(se => { const w = String(se.l).replace(/[_{}]/g, '').length * 5.2 + 26; if (lx > 6 && lx + w - 8 > W) { lx = 6; ly += 12; } lgP.push([lx, ly, se]); lx += w; }); }
  const mt = 42 + (lgP.length ? lgP[lgP.length - 1][1] - 28 : 0);
  const all = o.series.flatMap(s => Array.from(s.v)).concat([0]);
  let vmin = Math.min(...all), vmax = Math.max(...all); if (vmax - vmin < 1e-9) { vmax += 1; vmin -= 1; }
  const pad = (vmax - vmin) * 0.12; vmin -= pad; vmax += pad;
  const X = v => ml + (v - vmin) / (vmax - vmin) * (W - ml - mr), Y = xi => mt + (1 - xi) * (H - mt - mb);
  // dane wykresu do kursora (wartości w miejscu kursora) i znaczników (kliknięcie) – wspólne dla wykresów zakładki
  const cid = 'h' + (++D.chSeq);
  D.CH[cid] = { W, H, ml, mr, mt, mb, vmin, vmax, L: (o.L || 1000) / 1000, unit: o.cu || '', dp: o.dp !== undefined ? o.dp : 1, title: o.title || '', key: o.key || '', series: o.series.map(se => ({ v: Array.from(se.v), c: se.c, l: se.l || o.sl || '' })) };
  let s = svgOpen(W, H, `class="hchart" data-cid="${cid}"`);
  s += tx(6, 14, o.title || '', { fs: 11.5, w: 650, a: 'start' });
  niceTicks(vmin, vmax, 5).forEach(t => { s += `<line x1="${X(t)}" y1="${mt}" x2="${X(t)}" y2="${H - mb}" stroke="${C.grid}"/>` + tx(X(t), H - mb + 13, fmt(t, Math.abs(vmax - vmin) < 10 ? 1 : 0), { fs: 9.5, c: C.mut }); });
  const L = (o.L || 1000) / 1000;
  niceTicks(0, L, 5).forEach(t => { const y = Y(t / L); s += `<line x1="${ml}" y1="${y}" x2="${W - mr}" y2="${y}" stroke="${C.grid2}"/>` + tx(ml - 4, y + 3.5, fmt(t, 1), { fs: 9.5, c: C.mut, a: 'end' }); });
  s += `<line x1="${X(0)}" y1="${mt}" x2="${X(0)}" y2="${H - mb}" stroke="${C.concL}" stroke-width="1.2"/>`;
  s += tx((ml + W - mr) / 2, H - 6, o.unit || '', { fs: 10, c: C.ink2 }) + tx(11, (mt + H - mb) / 2, 'x [m] od podstawy', { fs: 9.5, c: C.ink2, rot: -90 });
  o.series.forEach(se => {
    const v = Array.from(se.v), n = v.length - 1;
    const pts = v.map((y, i) => `${X(y).toFixed(1)},${Y(i / n).toFixed(1)}`).join(' ');
    if (se.fill) s += `<polygon points="${X(0)},${Y(0)} ${pts} ${X(0)},${Y(1)}" fill="${se.fill}" fill-opacity="0.12"/>`;
    s += `<polyline points="${pts}" fill="none" stroke="${se.c}" stroke-width="${se.w || 1.6}" ${se.dash ? `stroke-dasharray="${se.dash}"` : ''}/>`;
  });
  // znaczniki z opisem – opisy bez nakładania (przesunięcie w pionie przy kolizji)
  const mbx = [];
  (o.marks || []).forEach(mk => {
    const x0 = X(mk.v) + (mk.v >= 0 ? 5 : -5), y0 = Y(mk.xi) + (mk.xi > 0.9 ? 12 : mk.xi < 0.1 ? -4 : 4), tw = String(mk.l).length * 5.6 + 2, a = mk.v >= 0 ? 'start' : 'end';
    const bx = y => [a === 'start' ? x0 : x0 - tw, y - 9, a === 'start' ? x0 + tw : x0, y + 2];
    const dy = [0, 11, -11, 22, -22, 33].find(d => { const b2 = bx(y0 + d); return !mbx.some(q => b2[0] < q[2] && b2[2] > q[0] && b2[1] < q[3] && b2[3] > q[1]); });
    const yy = y0 + (dy === undefined ? 0 : dy); mbx.push(bx(yy));
    s += `<circle cx="${X(mk.v)}" cy="${Y(mk.xi)}" r="2.8" fill="${mk.c}"/>` + tx(x0, yy, mk.l, { fs: 9.5, c: mk.c, a, w: 600 });
  });
  lgP.forEach(([lx, ly, se]) => { s += `<line x1="${lx}" y1="${ly}" x2="${lx + 14}" y2="${ly}" stroke="${se.c}" stroke-width="2" ${se.dash ? `stroke-dasharray="${se.dash}"` : ''}/>` + tx(lx + 17, ly + 3.5, se.l, { fs: 9, a: 'start', c: C.ink2 }); });
  s += `<g class="pins"></g><g class="cur" style="display:none;pointer-events:none"><line class="curl" x1="${ml}" x2="${W - mr}" y1="0" y2="0" stroke="#1d5bb8" stroke-width="1" stroke-dasharray="3 2"/><g class="curd"></g><rect class="curbg" x="0" y="0" width="10" height="10" rx="3" fill="#ffffff" fill-opacity="0.93" stroke="#c9ced6"/><text class="curtx" x="0" y="0" font-size="10" fill="#1b2230"></text></g>`;
  return s + '</svg>';
};
D.CH = {}; D.chSeq = 0; D.ss = ss;
// wartość serii wykresu wysokościowego na wysokości x [m] (interpolacja liniowa)
D.hAt = (c, se, xm) => { const v = se.v, n = v.length - 1, t = Math.max(0, Math.min(1, xm / c.L)) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i; return v[i] + (v[i + 1] - v[i]) * f; };
// rozkłady momentów kombinacji w kierunku: M0, M0 + e_i·N, M_Ed (z II rzędem)
// siła poprzeczna [kN]: I rząd z MES (bez skoków od momentów skupionych) + pochodna przyrostu od II rzędu (M₂·kształt)
D.vSeries = function (R, oc, dir) {
  const ms = D.momentSeries(R, oc, dir), n = ms.tot.length - 1, Lm = R.g.L / 1000, V1 = Array.from(oc.fr[dir].V).map(v => v / 1e3), d = ms.tot.map((t, i) => t - ms.imp[i]);
  return d.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n, i + 1); return (V1[i] || 0) + (d[b] - d[a]) / ((b - a) / n * Lm); });
};
D.momentSeries = function (R, oc, dir) {
  const r = oc[dir], fr = oc.fr, B = R.buck[dir], E = window.EC2;
  const M0 = Array.from(fr[dir].M), n = M0.length - 1;
  const M2 = isFinite(r.M2) ? r.M2 : 0;
  const sgn = v => (r.braced ? (r.tr ? r.sg : r.sEnd) : (v !== 0 ? Math.sign(v) : r.sg)) || 1;
  const imp = M0.map((v, i) => v + sgn(v) * Math.max(0, fr.Nat(i / n)) * r.ei);
  const tot = M0.map((v, i) => { const xi = i / n; const sh = r.braced ? E.m2Shape(B.sch, true, xi) : E.m2Shape(B.sch, false, xi); return imp[i] + sgn(v) * M2 * sh; });
  return { M0: M0.map(v => v / 1e6), imp: imp.map(v => v / 1e6), tot: tot.map(v => v / 1e6) };
};

// obwiednie kombinacji SGN na wysokości słupa (punkty co L/40): M_Ed (z e_i i II rzędem), M_0Ed (I rząd), V_Ed (z przyrostem od II rzędu), N_Ed;
// M_k – obwiednia kombinacji charakterystycznych (I rząd); xi / ni – indeks kombinacji decydującej w punkcie (R.res / R.combos.K)
D.envData = function (R) {
  if (R._env) return R._env;
  const E = window.EC2, n = R.res.length ? R.res[0].fr.y.M.length - 1 : 40, mk = v => new Array(n + 1).fill(v), out = { n };
  const mkE = keys => { const e = {}; keys.forEach(k => { e[k + 'x'] = mk(-Infinity); e[k + 'n'] = mk(Infinity); e[k + 'xi'] = mk(-1); e[k + 'ni'] = mk(-1); }); return e; };
  const upd = (e, k, arr, ci) => arr.forEach((v, i) => { if (v > e[k + 'x'][i]) { e[k + 'x'][i] = v; e[k + 'xi'][i] = ci; } if (v < e[k + 'n'][i]) { e[k + 'n'][i] = v; e[k + 'ni'][i] = ci; } });
  const fin = (e, keys) => keys.forEach(k => { if (!isFinite(e[k + 'x'][0])) { e[k + 'x'] = mk(0); e[k + 'n'] = mk(0); } });
  ['y', 'z'].forEach(d => {
    const e = out[d] = mkE(['M', 'M0', 'V', 'Mk']);
    R.res.forEach((q, ci) => { const ms = D.momentSeries(R, q, d); upd(e, 'M', ms.tot, ci); upd(e, 'M0', ms.M0, ci); upd(e, 'V', D.vSeries(R, q, d), ci); });
    ((R.combos && R.combos.K) || []).forEach((c, ci) => { const fr = E.superpose(R.dists, R.items, c.f, R.g); upd(e, 'Mk', Array.from(fr[d].M).map(v => v / 1e6), ci); });
    fin(e, ['M', 'M0', 'V', 'Mk']);
  });
  const eN = out.N = mkE(['N', 'Nk']);
  R.res.forEach((q, ci) => { const a = []; for (let i = 0; i <= n; i++) a.push(q.fr.Nat(i / n) / 1e3); upd(eN, 'N', a, ci); });
  ((R.combos && R.combos.K) || []).forEach((c, ci) => { const fr = E.superpose(R.dists, R.items, c.f, R.g), a = []; for (let i = 0; i <= n; i++) a.push(fr.Nat(i / n) / 1e3); upd(eN, 'Nk', a, ci); });
  fin(eN, ['N', 'Nk']);
  // reakcje podpór (siły działające na słup; H dodatnie w kierunku osi y / z): podstawa H = V(0), głowica H = −V(L)
  out.reac = { N: { max: eN.Nx[0], min: eN.Nn[0], kmax: eN.Nkx[0] } };
  ['y', 'z'].forEach(d => { const e = out[d]; out.reac[d] = { Hb: { max: e.Vx[0], min: e.Vn[0] }, Ht: { max: -e.Vn[n], min: -e.Vx[n] }, Mb: { max: e.Mx[0], min: e.Mn[0] }, Mt: { max: e.Mx[n], min: e.Mn[n] } }; });
  return (R._env = out);
};
// znaczniki obwiedni: ekstrema max / min oraz wartości w podstawie i głowicy (bez powtórzeń)
D.envMarks = function (mx, mn, c, c2, dp) {
  const n = mx.length - 1, out = [], sc = Math.max(1e-9, ...mx.map(Math.abs), ...mn.map(Math.abs)), sig = v => Math.abs(v) > 0.03 * sc;
  const add = (arr, i, col) => { const v = arr[i]; if (!sig(v) || out.some(q => Math.abs(q.xi - i / n) < 0.07 && Math.abs(q.v - v) < 0.1 * sc)) return; out.push({ xi: i / n, v, l: fmt(v, dp === undefined ? 1 : dp), c: col }); };
  const ix = mx.reduce((a, v, i) => (v > mx[a] ? i : a), 0), im = mn.reduce((a, v, i) => (v < mn[a] ? i : a), 0);
  add(mx, ix, c); add(mn, im, c); [0, n].forEach(i => { add(mx, i, c2 || c); add(mn, i, c2 || c); });
  return out;
};

// reakcje podporowe słupa (jak w BelkaŻB): obwiednia SGN (max / min) w podstawie i głowicy, obie płaszczyzny; N_k – od G i od obciążeń zmiennych
D.reacSVG = function (R, o) {
  o = o || {};
  const ev = D.envData(R), rc = ev.reac, g = R.g, n = ev.n, W = o.W || 400;
  const f1 = v => fmt(v, 1), pm = q => `${f1(q.max)} / ${f1(q.min)}`, sig = q => Math.abs(q.max) > 0.05 || Math.abs(q.min) > 0.05;
  const schOf = d => R.buck[d].sch, fixB = d => ['cant', 'fp', 'ff', 'ffs'].includes(schOf(d)), supT = d => schOf(d) !== 'cant', fixT = d => ['ff', 'ffs'].includes(schOf(d));
  // charakterystyczne N w podstawie: suma stałych (z ciężarem własnym) i każde oddziaływanie zmienne (grupa – razem)
  const NkG = [], acts = {}; let nG = 0;
  (R.items || []).forEach((it, k) => { const dd = R.dists[k]; if (!dd) return; const N0 = (dd.sw ? g.selfW * g.L : dd.Ntop + (dd.Npt ? dd.Npt.P : 0)) / 1e3; if (it.kind === 'dir') return;
    if (it.perm) { nG += N0; return; } const key = it.act || 's:' + k; if (!acts[key]) acts[key] = { id: it.act && it.act.startsWith('g:') ? (it.gname || it.id) : it.id, N: 0 }; acts[key].N += N0; });
  void NkG;
  const topL = [], botL = [];
  ['y', 'z'].forEach(d => { const P = d === 'y' ? 'h' : 'b', c = d === 'y' ? C.red : C.vio, r = rc[d];
    if (supT(d)) topL.push([`H_${P},Ed = ${pm(r.Ht)} kN`, c]);
    if (fixT(d) || sig(r.Mt) && supT(d)) topL.push([`M_${d},Ed = ${pm(r.Mt)} kNm`, c]);
  });
  botL.push([`N_Ed,max = ${f1(rc.N.max)} kN`, C.red, 650], [`N_Ed,min = ${f1(rc.N.min)} kN`, C.ink]);
  if ((R.combos.K || []).length) botL.push([`N_k,max = ${f1(rc.N.kmax)} kN (char.)`, C.ink2]);
  botL.push([`N_k,G = ${f1(nG)} kN`, C.ink2]);
  Object.values(acts).slice(0, 4).forEach(q => botL.push([`N_k,${q.id} = ${f1(q.N)} kN`, C.ink2]));
  ['y', 'z'].forEach(d => { const P = d === 'y' ? 'h' : 'b', c = d === 'y' ? C.red : C.vio, r = rc[d];
    botL.push([`H_${P},Ed = ${pm(r.Hb)} kN`, c]);
    if (fixB(d) || sig(r.Mb)) botL.push([`M_${d},Ed = ${pm(r.Mb)} kNm`, c]);
  });
  const lh = 13, hCol = Math.max(150, 30 + (topL.length + botL.length) * lh), mt = 36, H = mt + hCol + 54;
  const cx = 70, cw = 18, yT = mt, yB = mt + hCol;
  let s = svgOpen(W, H, 'class="reacsvg"');
  s += `<defs><marker id="ahRc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>`;
  s += `<rect x="${cx - cw / 2}" y="${yT}" width="${cw}" height="${yB - yT}" fill="${C.conc}" stroke="${C.concL}" stroke-width="1.2"/>`;
  const hatch = (y, w, up) => { let p = `<line x1="${cx - w / 2}" y1="${y}" x2="${cx + w / 2}" y2="${y}" stroke="${C.ink}" stroke-width="1.6"/>`; for (let i = 0; i <= 6; i++) { const xx = cx - w / 2 + i * w / 6; p += `<line x1="${xx}" y1="${y}" x2="${xx - 6}" y2="${y + (up ? -7 : 7)}" stroke="${C.gnd}" stroke-width="0.9"/>`; } return p; };
  const anyFixB = fixB('y') || fixB('z'), anySupT = supT('y') || supT('z'), anyFixT = fixT('y') || fixT('z');
  s += anyFixB ? hatch(yB, cw + 26, false) : `<path d="M${cx},${yB} l-9,13 h18 z" fill="#ffffff" stroke="${C.ink}" stroke-width="1.3"/>` + hatch(yB + 13, 30, false);
  if (anySupT) s += anyFixT ? hatch(yT, cw + 26, true) : `<path d="M${cx},${yT} l-9,-13 h18 z" fill="#ffffff" stroke="${C.ink}" stroke-width="1.3"/><line x1="${cx - 12}" y1="${yT - 13}" x2="${cx + 12}" y2="${yT - 13}" stroke="${C.ink}" stroke-width="1.6"/>`;
  // strzałki reakcji: pionowa w podstawie, poziome w podstawie i w głowicy, łuki momentów w utwierdzeniach
  s += `<line x1="${cx - 30}" y1="${yB + 40}" x2="${cx - 30}" y2="${yB + 8}" stroke="${C.red}" stroke-width="2" marker-end="url(#ahRc)"/>`;
  s += `<line x1="${cx - 44}" y1="${yB - 10}" x2="${cx - cw / 2 - 3}" y2="${yB - 10}" stroke="${C.warn}" stroke-width="1.8" marker-end="url(#ahRc)"/>`;
  if (anySupT) s += `<line x1="${cx - 44}" y1="${yT + 10}" x2="${cx - cw / 2 - 3}" y2="${yT + 10}" stroke="${C.warn}" stroke-width="1.8" marker-end="url(#ahRc)"/>`;
  if (anyFixB) s += `<path d="M${cx + cw / 2 + 8},${yB - 6} a14,14 0 0,0 0,-26" fill="none" stroke="${C.vio}" stroke-width="1.6" marker-end="url(#ahRc)"/>`;
  if (anyFixT) s += `<path d="M${cx + cw / 2 + 8},${yT + 6} a14,14 0 0,1 0,26" fill="none" stroke="${C.vio}" stroke-width="1.6" marker-end="url(#ahRc)"/>`;
  s += tx(cx, yB + 52, 'podstawa', { fs: 9.5, c: C.mut }) + (anySupT ? tx(cx, yT - 20, 'głowica', { fs: 9.5, c: C.mut }) : tx(cx, yT - 6, 'koniec swobodny', { fs: 9.5, c: C.mut }));
  s += `<line x1="${cx - 56}" y1="${yT}" x2="${cx - 56}" y2="${yB}" stroke="${C.mut}" stroke-width="0.8"/>` + tx(cx - 60, (yT + yB) / 2, `L = ${fmt(g.L / 1000, 2)} m`, { fs: 9.5, rot: -90, c: C.ink2 });
  const xt = cx + cw / 2 + 34;
  let y = yT + 4; if (anySupT) { s += tx(xt, y, 'Głowica – siły na strop / belkę:', { fs: 10, a: 'start', w: 650, c: C.ink }); y += lh; topL.forEach(([t, c, w]) => { s += tx(xt, y, t, { fs: 10, a: 'start', c, w }); y += lh; }); }
  else { s += tx(xt, y, 'Głowica – koniec swobodny (bez reakcji)', { fs: 10, a: 'start', c: C.mut }); }
  y = Math.max(y + 10, yB - botL.length * lh - 4);
  s += tx(xt, y, 'Podstawa – siły na fundament / słup niższy:', { fs: 10, a: 'start', w: 650, c: C.ink }); y += lh;
  botL.forEach(([t, c, w]) => { s += tx(xt, y, t, { fs: 10, a: 'start', c, w }); y += lh; });
  return s + '</svg>';
};

/* --------------------------------------------------------- rysunek zbrojenia słupa */
D.elevationSVG = function (R, S, o) {
  o = o || {};
  const g = R.g, lay = R.lay, sch = R.sched, T = R.ties, A = R.anch, cov = R.cov;
  if (!lay.n || !sch) return '';
  const det = S.det, L = g.L, hTop = det.hTop, found = det.base === 'found', cont = det.top === 'cont';
  // wypusty prętów: nad stropem (zakład z prętami słupa wyżej) i prętów startowych nad fundamentem – l₀ ± zmiana zadana w oknie „Wymiary pręta”
  const lT = sch.lapTop != null ? sch.lapTop : A.l0, lS = sch.lapSt != null ? sch.lapSt : A.l0;
  const zTop = L + hTop + (cont ? lT : 0), zBot = found ? -det.hF : -Math.min(400, A.l0 * 0.4);
  const span = zTop - zBot;
  const H = o.H || 720, W = o.W || 560, mt = 46, mb = 40;
  const k = (H - mt - mb) / span;
  const depth = g.dir.y.depth, wcol = Math.max(56, Math.min(150, depth * k * 2.5));
  const kx = wcol / depth, ex = Math.round(kx / k * 10) / 10;
  const bF = det.bF !== 'auto' && det.bF ? det.bF : depth + 800, bT = det.bTop !== 'auto' && det.bTop ? det.bTop : depth + 1200;
  const fw = Math.min(wcol + 150, Math.max(wcol + 30, bF * kx)), sw = Math.min(wcol + 170, Math.max(wcol + 40, bT * kx));
  // oś słupa: po lewej miejsce na wymiary (L, h, zakłady) poza obrysem stropu i fundamentu
  const wMax = Math.max(sw, found ? fw : 0, wcol + 140), cx = Math.max(150, 76 + wMax / 2);
  const Y = z => H - mb - (z - zBot) * k, X = x => cx - wcol / 2 + x * kx;
  let s = svgOpen(W, H, `class="elevsvg" data-zb="${zBot}" data-zt="${zTop}" data-k="${k}" data-hh="${H}" data-mb="${mb}" data-x0="${X(0)}" data-x1="${X(depth)}" data-l="${L}"`);
  // fundament / słup niższy (kliknięcie – wymiary)
  if (found) s += `<g class="fhit" data-el="found" style="cursor:pointer"><title>Fundament h_F = ${det.hF} mm, szerokość ${fmt(bF, 0)} mm – kliknij, aby zmienić wymiary i zakotwienie prętów startowych</title><rect x="${cx - fw / 2}" y="${Y(0)}" width="${fw}" height="${Y(zBot) - Y(0)}" fill="${C.conc}" stroke="${C.concL}"/>` + (fw / 2 - wcol / 2 >= 112 ? tx(cx + wcol / 2 + (fw / 2 - wcol / 2) / 2 + 4, Y(-det.hF * 0.42) + 3, `fundament h_F = ${det.hF}`, { fs: 9, c: C.mut }) : tx(cx + fw / 2 + 6, Y(-det.hF * 0.5) + 3, `fundament h_F = ${det.hF}`, { fs: 9, a: 'start', c: C.mut })) + '</g>';
  else s += `<g class="fhit" data-el="found" style="cursor:pointer"><title>Słup kondygnacji niższej – kliknij, aby zmienić (fundament / słup niższy)</title><rect x="${X(0)}" y="${Y(0)}" width="${wcol}" height="${Y(zBot) - Y(0)}" fill="${C.conc}" stroke="${C.concL}" stroke-dasharray="5 3"/>` + tx(cx, Y(zBot) - 4, 'słup kondygnacji niższej', { fs: 9.5, c: C.mut }) + '</g>';
  // słup – odcinki zmiennego przekroju (szerokość wg wymiaru odcinka w płaszczyźnie h)
  const PP = (S.geom.parts || []).filter(p => !g.isPoly && p.z1 > p.z0);
  const redAt = z => { const p = PP.find(q => q.z0 * 1000 <= z + 1e-6 && q.z1 * 1000 >= z - 1e-6 && z > 0 && z < L); if (!p) return 0; const dp = g.round ? p.D : p.h; return Math.max(0, (depth - dp) / 2); };
  const cuts = [...new Set([0, L].concat(PP.flatMap(p => [Math.max(0, Math.min(L, p.z0 * 1000)), Math.max(0, Math.min(L, p.z1 * 1000))])))].sort((a2, b2) => a2 - b2);
  for (let i = 0; i < cuts.length - 1; i++) { const z0 = cuts[i], z1 = cuts[i + 1]; if (z1 - z0 < 1) continue; const rd = redAt((z0 + z1) / 2); s += `<rect x="${X(rd)}" y="${Y(z1)}" width="${(depth - 2 * rd) * kx}" height="${Y(z0) - Y(z1)}" fill="${C.conc}" stroke="${C.concL}" stroke-width="1.2"/>`; if (rd > 0 && Y(z0) - Y(z1) > 40) s += tx(X(depth - rd) + 3, (Y(z0) + Y(z1)) / 2, g.round ? `⌀${depth - 2 * rd}` : `h = ${depth - 2 * rd}`, { fs: 8.5, rot: -90, c: C.mut }); }
  // strop / belka u góry (kliknięcie – wymiary)
  s += `<g class="fhit" data-el="slab" style="cursor:pointer"><title>Strop / belka nad słupem h = ${hTop} mm – kliknij, aby zmienić</title><rect x="${cx - sw / 2}" y="${Y(L + hTop)}" width="${sw}" height="${Y(L) - Y(L + hTop)}" fill="${C.conc}" stroke="${C.concL}"/>` + (sw / 2 - wcol / 2 >= 118 && Y(L) - Y(L + hTop) >= 11 ? tx(cx + wcol / 2 + (sw / 2 - wcol / 2) / 2 + 2, (Y(L) + Y(L + hTop)) / 2 + 3, `strop / belka h = ${hTop}`, { fs: 9, c: C.mut }) : tx(cx + sw / 2 + 6, (Y(L) + Y(L + hTop)) / 2 + 3, `strop / belka h = ${hTop}`, { fs: 9, a: 'start', c: C.mut })) + '</g>';
  const CK = R.crank, up = S.upSec, upD = up && up.shape !== 'other' ? (g.round ? up.D : up.h) : 0, upR = upD && upD < depth ? (depth - upD) / 2 : 0;
  if (cont) s += `<rect x="${X(upR)}" y="${Y(zTop)}" width="${(depth - 2 * upR) * kx}" height="${Y(L + hTop) - Y(zTop)}" fill="none" stroke="${C.concL}" stroke-dasharray="5 3"/>` + tx(X(depth - upR) + 6, Y(zTop) + 11, `słup kondygnacji wyższej${upR ? ` (${g.round ? '⌀' + upD : 'h = ' + upD})` : ''}`, { fs: 9, a: 'start', c: C.mut });
  // pręty: dwa skrajne w widoku (lewy / prawy)
  const ysB = lay.bars.map(q => q.y), xb = [Math.min(...ysB), Math.max(...ysB)];
  const main = sch.rows.find(r => r.kind === 'main'), start = sch.rows.find(r => r.kind === 'start');
  const zEnd = cont ? zTop : L + hTop - cov.cnom - lay.dt - main.d, zbS = -(found && start ? start.inF : 0);
  const tgt = {};
  // promień osi gięcia: φ_m/2 + ⌀/2, φ_m wg tab. 8.1N (4⌀ dla ⌀ ≤ 16, 7⌀ dla ⌀ > 16) – w skali rysunku (oś pozioma kx, pionowa k)
  const rAx = d => (d <= 16 ? 4 : 7) * d / 2 + d / 2;
  const crk = cont && CK && CK.ek > 0, sepUp = cont && CK && CK.sep;
  xb.forEach((xx, i) => {
    const sg = i === 0 ? 1 : -1, x = X(xx), dM = main.d, Rm = rAx(dM);
    // oś pręta: przesunięcia na zmianach przekroju (odgięcia 1:6 w większym odcinku) i w węźle stropu
    const pts = [[xx + sg * redAt(1), 0]];
    for (let j = 1; j < cuts.length - 1; j++) { const zc = cuts[j], rB = redAt(zc - 1), rT = redAt(zc + 1); if (Math.abs(rT - rB) < 0.5) continue; const lk = 6 * Math.abs(rT - rB); if (rT > rB) { pts.push([xx + sg * rB, zc - lk], [xx + sg * rT, zc]); } else { pts.push([xx + sg * rB, zc], [xx + sg * rT, zc + lk]); } }
    const rTop = redAt(L - 1);
    if (crk) { pts.push([xx + sg * rTop, CK.z0], [xx + sg * (rTop + CK.ek), CK.z1], [xx + sg * (rTop + CK.ek), zEnd]); }
    else if (cont && !sepUp) pts.push([xx + sg * rTop, zEnd]);
    const zE = sepUp ? L + hTop - cov.cnom - lay.dt - dM : zEnd;
    // pręt klikalny (okno „Wymiary pręta”): szeroka niewidoczna linia ułatwiająca trafienie
    s += `<g class="xbar" data-pos="${main.pos}" style="cursor:pointer"><title>Poz. ${main.pos}: ${main.n}⌀${dM} l = ${fmt(main.len, 0)} mm – kliknij, aby zmienić średnicę i wymiary pręta</title><polyline points="${pts.map(q => `${X(q[0])},${Y(q[1])}`).join(' ')} ${X(pts[pts.length - 1][0])},${Y(cont && !sepUp ? zEnd : zE)}" fill="none" stroke="transparent" stroke-width="10"/>`;
    if (!cont || sepUp) {
      // koniec w stropie: odgięcie do wnętrza (anch) lub prosty (zakład osobnymi prętami)
      const xe = xx + sg * rTop;
      if (!cont) { const leg = Math.min(main.leg, depth * 1.6), rx = Rm * kx, ry = Rm * k, xp = X(xe);
        s += `<path d="M${X(pts[0][0])},${Y(0)} ${pts.slice(1).map(q => `L${X(q[0])},${Y(q[1])}`).join(' ')} L${xp},${Y(zE - Rm)} A${rx.toFixed(2)},${ry.toFixed(2)} 0 0 ${sg > 0 ? 1 : 0} ${xp + sg * rx},${Y(zE)} H${xp + sg * leg * kx}" fill="none" stroke="${C.bar}" stroke-width="2.2" stroke-linejoin="round"><title>Pręt ⌀${dM}: odgięcie w stropie – ramię ${fmt(main.leg, 0)} mm, φ_m = ${(dM <= 16 ? 4 : 7)}⌀ = ${(dM <= 16 ? 4 : 7) * dM} mm (tab. 8.1N)</title></path>`; }
      else s += `<polyline points="${pts.map(q => `${X(q[0])},${Y(q[1])}`).join(' ')} ${X(xe)},${Y(zE)}" fill="none" stroke="${C.bar}" stroke-width="2.2"/>`;
    } else s += `<polyline points="${pts.map(q => `${X(q[0])},${Y(q[1])}`).join(' ')}" fill="none" stroke="${C.bar}" stroke-width="2.2" stroke-linejoin="round"><title>Pręt ⌀${dM}${crk ? `: odgięcie (butelkowanie) e_k = ${fmt(CK.ek, 0)} mm na ${fmt(CK.lk, 0)} mm (1:6), dalej zakład ${fmt(lT, 0)} mm w słupie wyżej` : `: zakład ${fmt(lT, 0)} mm w słupie wyżej`}</title></polyline>`;
    s += '</g>';
    // pręty słupa wyżej (zakład) – od góry stropu, po zewnętrznej stronie prętów odgiętych
    if (cont) { const xu = X(xx + sg * Math.max(upR, sepUp ? 0 : rTop)), zu0 = sepUp ? L + hTop - (A.lbd || A.l0) : L + hTop, zu1 = zTop; s += `<line x1="${xu}" y1="${Y(zu0)}" x2="${xu}" y2="${Y(zu1) - 6}" stroke="${C.mut}" stroke-width="2" stroke-dasharray="7 3"><title>${sepUp ? 'Pręty startowe słupa wyżej – zakotwione w słupie dolnym' : 'Pręty słupa wyżej – zakład z prętami odgiętymi'}</title></line>`; }
    // koniec pręta u góry – kliknięcie: odgięcie / zakład
    const xEnd = X(pts[pts.length - 1][0]);
    s += `<g class="bend" data-end="top" style="cursor:pointer"><title>${cont ? `Zakład z prętami słupa wyżej ${fmt(lT, 0)} mm (l₀ = ${fmt(A.l0, 0)} mm)${crk ? `, odgięcie 1:6 (e_k = ${fmt(CK.ek, 0)} mm)` : ''}` : `Odgięcie w stropie ${fmt(main.leg, 0)} mm`} – kliknij, aby zmienić</title><circle cx="${cont ? xEnd : X(xx + sg * rTop)}" cy="${Y(cont ? (crk ? CK.z1 : zE) : zE)}" r="7" fill="transparent" stroke="${C.acc}" stroke-width="1" stroke-dasharray="2 2"/></g>`;
    // pręty startowe: stopka w fundamencie z łukiem gięcia w skali; albo pręty słupa niższego (zakład)
    const xs = x + sg * 4;
    if (found && start) { const dS = start.d, Rs = rAx(dS), rx = Rs * kx, ry = Rs * k, leg = Math.max(Rs + 20, start.leg) * kx;
      s += `<g class="xbar" data-pos="${start.pos}" style="cursor:pointer"><path d="M${xs - sg * leg},${Y(zbS)} H${xs},${Y(zbS)} V${Y(lS)}" fill="none" stroke="transparent" stroke-width="10"/><path d="M${xs - sg * leg},${Y(zbS)} H${xs - sg * rx} A${rx.toFixed(2)},${ry.toFixed(2)} 0 0 ${sg > 0 ? 0 : 1} ${xs},${Y(zbS + Rs)} V${Y(lS)}" fill="none" stroke="${C.acc}" stroke-width="2"><title>Pręt startowy ⌀${dS}: stopka ${fmt(start.leg, 0)} mm, φ_m = ${(dS <= 16 ? 4 : 7)}⌀ = ${(dS <= 16 ? 4 : 7) * dS} mm – kliknij, aby zmienić wymiary pręta</title></path></g><g class="bend" data-end="foot" style="cursor:pointer"><title>Pręty startowe: zagłębienie ${fmt(start.inF, 0)} mm, stopka ${fmt(start.leg, 0)} mm – kliknij, aby zmienić</title><circle cx="${xs}" cy="${Y(zbS)}" r="7" fill="transparent" stroke="${C.acc}" stroke-width="1" stroke-dasharray="2 2"/></g>`; }
    else s += `<line x1="${xs}" y1="${Y(zBot)}" x2="${xs}" y2="${Y(A.l0)}" stroke="${C.mut}" stroke-width="2" stroke-dasharray="6 3"/>`;
    if (i === 1) { tgt.main = [X(xx + sg * redAt(L * 0.3)), Y(Math.min(zEnd, L) * 0.55 + 0.45 * Math.max(found && start ? lS : A.l0, 0))]; tgt.startUp = [xs, Y((found && start ? lS : A.l0) * 0.55)]; }
  });
  if (crk) { const xq = X(depth) + 6, yq = (Y(CK.z0) + Y(CK.z1)) / 2; s += tx(X(0) - 8, Y(CK.z0) + 3, `1:6`, { fs: 8.5, a: 'end', c: C.bar, w: 600 }); void xq; void yq; }
  if (sepUp) s += tx(cx, Y(L + hTop) - 6, `zmiana przekroju ${fmt(CK.red, 0)} mm > 75 – osobne pręty startowe`, { fs: 8.5, c: C.red });
  // strzemiona
  if ((R.S.geom.shape === 'circ' || R.S.geom.shape === 'ring') && R.S.stir.rk === 'spiral' && T.pos.length > 1) {
    // spirala: zwoje – przód linią ciągłą, tył przerywaną; na końcach zwoje zamykające (płaskie)
    const P = T.pos, xa = z => X(redAt(z)) + 3, xb = z => X(depth - redAt(z)) - 3;
    let d1 = `M${xa(P[0])},${Y(P[0])} L${xb(P[0])},${Y(P[0])} M${xa(P[P.length - 1])},${Y(P[P.length - 1])} L${xb(P[P.length - 1])},${Y(P[P.length - 1])}`, d2 = '';
    for (let i = 0; i < P.length - 1; i++) { const zm = (P[i] + P[i + 1]) / 2; d1 += ` M${xa(P[i])},${Y(P[i])} L${xb(zm)},${Y(zm)}`; d2 += ` M${xb(zm)},${Y(zm)} L${xa(P[i + 1])},${Y(P[i + 1])}`; }
    s += `<path d="${d1}" fill="none" stroke="${C.tie}" stroke-width="1.2"/><path d="${d2}" fill="none" stroke="${C.tie}" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3 2"/>`;
  } else T.pos.forEach(z => { const rd = redAt(z); s += `<line x1="${X(rd) + 3}" y1="${Y(z)}" x2="${X(depth - rd) - 3}" y2="${Y(z)}" stroke="${C.tie}" stroke-width="1.2"/>`; });
  if (crk && !CK.inSlab) { const zz = Math.max(0, CK.z0 - 20); s += `<line x1="${X(0) + 3}" y1="${Y(zz)}" x2="${X(depth) - 3}" y2="${Y(zz)}" stroke="${C.tie}" stroke-width="2"><title>Dodatkowe strzemię w miejscu odgięcia (siła odchylająca ≈ F/6)</title></line>`; }
  // wymiary – lewa strona
  const xl = cx - Math.max(wcol / 2 + 70, wMax / 2 + 14);
  s += dimV(xl, Y(L), Y(0), `L = ${fmt(L, 0)}`);
  s += dimV(xl, Y(L + hTop), Y(L), `${hTop}`, { fs: 9.5 });
  const lapG = (a, b, wh) => { const v = b - a, man = A.l0man || Math.abs(v - A.l0) > 0.5, bad = v < A.l0req - 0.5; return `<g class="lapdim" data-lap="${wh}" style="cursor:pointer"><title>Długość zakładu prętów ${fmt(v, 0)} mm (wymagane l₀ = ${fmt(A.l0req, 0)} mm)${man ? ' – zadana ręcznie' : ''} – kliknij, aby zmienić</title><rect x="${xl - 40}" y="${Y(b)}" width="26" height="${Y(a) - Y(b)}" fill="transparent"/>` + dimV(xl - 26, Y(b), Y(a), `l₀ = ${fmt(v, 0)}${man ? '*' : ''}`, { fs: 9.5, c: bad ? C.red : man ? C.acc : undefined }) + '</g>'; };
  s += lapG(0, found && start ? lS : A.l0, 'bot');
  if (cont) s += lapG(L + hTop, zTop, 'top');
  if (found && start) s += `<g class="fhit" data-el="found" style="cursor:pointer">${dimV(xl, Y(0), Y(zbS), `${fmt(start.inF, 0)}`, { fs: 9.5 })}</g>`;
  // strefy strzemion – prawa strona: linia wymiarowa z opisem pionowym, uchwyty granic stref (przeciąganie)
  const xr = cx + wcol / 2 + 16;
  [[50, T.zBot, T.sRed, 'bot'], [T.zBot, L - T.zTop, T.s, 'mid'], [L - T.zTop, L - 50, T.sRed, 'top']].filter(q => q[1] - q[0] > 1).forEach(([a, b, sp, kz]) => {
    const yA = Y(a), yB = Y(b), lab = `${fmt(b - a, 0)}: ⌀${lay.dt} co ${fmt(sp, 0)}`;
    s += `<g class="stzone" data-tz="${kz}" style="cursor:pointer"><title>Strefa strzemion: ${fmt(b - a, 0)} mm, ⌀${lay.dt} co ${fmt(sp, 0)} mm – kliknij, aby zmienić rozstaw lub długość strefy</title><rect x="${xr - 6}" y="${yB}" width="22" height="${Math.max(6, yA - yB)}" fill="transparent"/>` + dimV(xr, yB, yA, '', {}) +
      (yA - yB > lab.length * 5.4 + 6 ? tx(xr + 11, (yA + yB) / 2, lab, { fs: 9.5, rot: -90, c: sp < T.s ? C.tie : C.dim }) : tx(xr + 11, (yA + yB) / 2 + 3, `co ${fmt(sp, 0)}`, { fs: 8.5, c: sp < T.s ? C.tie : C.dim, a: 'start' })) + '</g>';
  });
  [['bot', T.zBot], ['top', L - T.zTop]].forEach(([kz, z]) => { if (z <= 0 || z >= L) return; s += `<g class="zdrag" data-zd="${kz}" style="cursor:ns-resize"><title>Przeciągnij, aby zmienić długość strefy zagęszczenia ${kz === 'bot' ? 'u dołu' : 'u góry'} (${fmt(kz === 'bot' ? T.zBot : T.zTop, 0)} mm)</title><rect x="${xr - 10}" y="${Y(z) - 5}" width="20" height="10" fill="transparent"/><line x1="${xr - 8}" y1="${Y(z)}" x2="${xr + 8}" y2="${Y(z)}" stroke="${C.acc}" stroke-width="2.4"/><path d="M${xr},${Y(z) - 7} l-3,3 h6z M${xr},${Y(z) + 7} l-3,-3 h6z" fill="${C.acc}"/></g>`; });
  // odnośniki pozycji: opis na półce poziomej, ukośna linia ze strzałką dokładnie do pręta / strzemienia
  const tie = sch.rows.find(r => r.kind === 'tie'), pins = sch.rows.filter(r => r.kind === 'pin');
  const zNear = zt => T.pos.reduce((a, z) => (Math.abs(z - zt) < Math.abs(a - zt) ? z : a), T.pos[0]);
  const items = [];
  items.push({ pos: main.pos, txt: `${main.n}⌀${main.d} l = ${fmt(main.len, 0)}`, t: tgt.main });
  if (start) items.push({ pos: start.pos, txt: `${start.n}⌀${start.d} l = ${fmt(start.len, 0)}`, t: tgt.startUp });
  const zT1 = zNear(L * 0.4); items.push({ pos: tie.pos, txt: tie.spiral ? `spirala ⌀${tie.d} l = ${fmt(tie.len, 0)}` : `${tie.n} szt. ⌀${tie.d} l = ${fmt(tie.len, 0)}`, t: [X(depth * 0.72), Y(zT1)] });
  sch.rows.filter(r => r.kind === 'tie' && r !== tie).forEach((r, i) => { const zq = zNear(L * (0.5 + i * 0.06)); items.push({ pos: r.pos, txt: `${r.n} szt. ⌀${r.d} l = ${fmt(r.len, 0)}`, t: [X(depth * (0.6 - i * 0.08)), Y(zq)] }); });
  pins.forEach((p, i) => { const zp = zNear(L * (0.3 - i * 0.06)); items.push({ pos: p.pos, txt: `${p.n} szt. ⌀${p.d} l = ${fmt(p.len, 0)}`, t: [X(depth * (0.4 - i * 0.1)), Y(zp)] }); });
  const xLab = xr + 46, rowH = 22;
  items.sort((a, b2) => a.t[1] - b2.t[1]);
  let yPrev = -Infinity;
  items.forEach(it => {
    let yl = Math.max(it.t[1] - 26, yPrev + rowH, Y(L) + 18); yl = Math.min(yl, found ? Y(0) - 8 : H - mb - 4); yPrev = yl;
    const tw = it.txt.length * 5.6 + 24, x0 = xLab, y0 = yl + 4;
    const dx = it.t[0] - x0, dy = it.t[1] - y0, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, ah = 7, aw = 3.2;
    const bx = it.t[0] - ux * ah, by = it.t[1] - uy * ah;
    s += `<g class="ldr" data-pos="${it.pos}" style="cursor:pointer"><title>Poz. ${it.pos} – kliknij, aby zmienić</title><rect x="${x0}" y="${yl - 13}" width="${tw}" height="18" fill="transparent"/><line x1="${x0}" y1="${y0}" x2="${x0 + tw}" y2="${y0}" stroke="${C.ink2}" stroke-width="0.9"/><line x1="${x0}" y1="${y0}" x2="${bx}" y2="${by}" stroke="${C.ink2}" stroke-width="0.9"/>` +
      `<path d="M${it.t[0]},${it.t[1]} L${bx - uy * aw},${by + ux * aw} L${bx + uy * aw},${by - ux * aw} Z" fill="${C.ink}"/>` +
      `<circle cx="${x0 + 9}" cy="${yl - 4}" r="7.5" fill="#ffffff" stroke="${C.ink}"/>` + tx(x0 + 9, yl - 0.8, String(it.pos), { fs: 9, w: 700 }) + tx(x0 + 20, yl, it.txt, { fs: 9.5, a: 'start' }) + '</g>';
  });
  // oś konstrukcyjna słupa (linia osiowa i oznaczenie pod rysunkiem) oraz koty wysokościowe (podstawa, spód i góra stropu)
  if (S.axes && S.axes.on) {
    const yb = H - mb + 22;
    s += `<g class="axel"${o.edit ? ' data-axlev="1" style="cursor:pointer"' : ''}>${o.edit ? '<title>Oś konstrukcyjna – kliknij, aby zmienić oznaczenia osi i kotę</title>' : ''}<line x1="${cx}" y1="${Y(zTop) - 8}" x2="${cx}" y2="${yb - 9}" stroke="${C.ink2}" stroke-width="0.8" stroke-dasharray="14 3 2 3"/><circle cx="${cx}" cy="${yb}" r="9" fill="#ffffff" stroke="${C.ink}" stroke-width="1.1"/>` + tx(cx, yb + 4, S.axes.h, { fs: S.axes.h.length > 2 ? 8.5 : 11, w: 700 }) + '</g>';
  }
  { const LV = window.EC2.colLevels ? window.EC2.colLevels(S) : null;
    if (S.lev && S.lev.on && (LV || o.edit)) {
      const lf = window.EC2.levFmt, xe = Math.max(cx + sw / 2, found ? cx + fw / 2 : 0, X(depth)) + 6, F = v => v.toFixed(1);
      const mark = (z, up, t1, t2, ph) => { const y = Y(z), xk = xe + 30; let q = `<line x1="${F(z === 0 ? (found ? cx + fw / 2 : X(depth)) : z <= L + 1 ? X(depth) : cx + sw / 2)}" y1="${F(y)}" x2="${F(xe + 128)}" y2="${F(y)}" stroke="${C.ink2}" stroke-width="0.7"/>`;
        q += up ? `<path d="M${F(xk)},${F(y)} l-5,8 h10 z" fill="#ffffff" stroke="${C.ink}" stroke-width="1"/><path d="M${F(xk)},${F(y)} l-5,8 h5 z" fill="${C.ink}"/>`
          : `<path d="M${F(xk)},${F(y)} l-5,-8 h10 z" fill="#ffffff" stroke="${C.ink}" stroke-width="1"/><path d="M${F(xk)},${F(y)} l-5,-8 h5 z" fill="${C.ink}"/>`;
        return q + tx(xk + 8, up ? y + 12 : y - 3, t1, { fs: 9.5, a: 'start', w: ph ? 400 : 700, c: ph ? C.mut : C.ink }) + tx(xk + 8, up ? y + 22 : y - 13, t2, { fs: 8, a: 'start', c: C.ink2 }); };
      const rl = p => (p.rel !== null ? ` (${lf(p.rel)})` : '');
      s += `<g class="level"${o.edit ? ' data-axlev="1" style="cursor:pointer"' : ''}>${o.edit ? `<title>Kota wysokościowa${LV ? '' : ' – wpisz rzędną podstawy słupa'}: kliknij, aby zmienić</title><rect x="${F(xe)}" y="${F(Y(L + hTop) - 26)}" width="130" height="${F(Y(0) - Y(L + hTop) + 34)}" fill="transparent"/>` : ''}`;
      if (!LV) s += mark(0, false, 'kota: … m n.p.m.', 'podstawa słupa – kliknij, aby wpisać', true);
      else s += mark(0, false, lf(LV.base.v), (found ? 'góra fundamentu' : 'góra stropu niższego') + rl(LV.base)) + mark(L, true, lf(LV.top.v), 'spód stropu / belki' + rl(LV.top)) + mark(L + hTop, false, lf(LV.slab.v), 'góra stropu' + rl(LV.slab));
      s += '</g>';
    }
  }
  // przekrój A–A
  const za = L * 0.5;
  s += `<g stroke="${C.ink}" stroke-width="1.2"><line x1="${X(0) - 18}" y1="${Y(za)}" x2="${X(0) - 4}" y2="${Y(za)}"/><line x1="${X(depth) + 4}" y1="${Y(za)}" x2="${X(depth) + 12}" y2="${Y(za)}"/></g>` + tx(X(0) - 22, Y(za) + 4, 'A', { fs: 11, w: 700, a: 'end' });
  s += tx(8, 16, 'Widok słupa – płaszczyzna h', { fs: 11, w: 650, a: 'start' }) + tx(8, 30, `rysunek poglądowy – skala pozioma powiększona ×${String(ex).replace('.', ',')}; wymiary w mm`, { fs: 9, a: 'start', c: C.mut });
  return s + '</svg>';
};
// wyciągi prętów (kształty z wymiarami, bez skali)
// ---- wyciąg strzemienia zamkniętego (jak w programach do zbrojenia, BelkaŻB 2.18): ramię lewe odchylone na zewnątrz, oba haki w narożu
// widoczne osobno; wymiary zewnętrzne i długości haków opisane wzdłuż odcinków. Układ lokalny: y w dół, (0,0) – lewy górny róg prostokąta B×H.
D.stirSkew = function (bw, bh, A, hl) {
  const sk = Math.min(0.32 * bh, 44, Math.max(14, 0.5 * bw)), dy = Math.max(4, Math.min(10, 0.07 * bh));
  const p2 = [0, 0], p3 = [bw, 0], p4 = [bw, bh], p5 = [0, bh], p6 = [-sk, dy], a = A * Math.PI / 180;
  const ht = A === 90 ? [0, 1] : [Math.SQRT1_2, Math.SQRT1_2];
  const Lg = Math.hypot(p6[0] - p5[0], p6[1] - p5[1]), u = [(p6[0] - p5[0]) / Lg, (p6[1] - p5[1]) / Lg];
  const hu = A === 90 ? [1, 0] : [u[0] * Math.cos(a) - u[1] * Math.sin(a), u[0] * Math.sin(a) + u[1] * Math.cos(a)];      // hak 90° – poziomo do wnętrza
  const hl2 = A === 90 ? Math.min(hl, 0.7 * sk) : hl;
  const p1 = [hl * ht[0], hl * ht[1]], p7 = [p6[0] + hl2 * hu[0], p6[1] + hl2 * hu[1]];
  const mid = (P, Q) => [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
  const nL = u[1] < 0 ? [u[1], -u[0]] : [-u[1], u[0]], nLeft = nL[0] < 0 ? nL : [-nL[0], -nL[1]], nHu = -hu[0] < 0 ? [hu[1], -hu[0]] : [-hu[1], hu[0]];
  const labs = [[mid(p2, p3), [1, 0], [0, -1], 'B'], [mid(p4, p5), [1, 0], [0, 1], 'B'], [mid(p3, p4), [0, 1], [1, 0], 'H'], [mid(p5, p6), u, nLeft, 'H'],
    [mid(p2, p1), ht, A === 90 ? [-1, 0] : [-Math.SQRT1_2, Math.SQRT1_2], 'e'], [mid(p6, p7), hu, nHu, 'e']];
  return { pts: [p1, p2, p3, p4, p5, p6, p7], labs, sk };
};
// opis wzdłuż odcinka: kąt w zakresie (−90°; 90°], linia bazowa po stronie ns; zwraca { x, y, rot }
D.segLabPos = function (M, dir, ns, fs, gap) {
  let ang = Math.atan2(dir[1], dir[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang <= -90) ang += 180;
  const ra = ang * Math.PI / 180, up = [Math.sin(ra), -Math.cos(ra)], g = gap === undefined ? 3 : gap;
  const dd = up[0] * ns[0] + up[1] * ns[1] > 0 ? g : 0.72 * fs + g;
  return { x: M[0] + ns[0] * dd, y: M[1] + ns[1] * dd, rot: Math.abs(ang) < 0.01 ? 0 : ang };
};
// łamana z zaokrąglonymi narożami (promień r; przy krótkich odcinkach mniejszy): odcinki { L: [p, q] } i łuki { A: { c, r, t1, t2, cr } }
D.filletGeom = function (pts, r) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = v => Math.hypot(v[0], v[1]), nrm = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l]; };
  const out = []; let prev = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const V = pts[i], a = sub(V, pts[i - 1]), b = sub(pts[i + 1], V), d1 = nrm(a), d2 = nrm(b);
    const cr = d1[0] * d2[1] - d1[1] * d2[0], phi = Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1])));
    if (phi < 1e-3) continue;
    let rr = r, t = rr * Math.tan(phi / 2); const lim = Math.min(len(a), len(b)) * 0.45; if (t > lim) { t = lim; rr = t / Math.tan(phi / 2); }
    const t1 = [V[0] - d1[0] * t, V[1] - d1[1] * t], t2 = [V[0] + d2[0] * t, V[1] + d2[1] * t], nn = cr > 0 ? [-d1[1], d1[0]] : [d1[1], -d1[0]];
    out.push({ L: [prev, t1] }, { A: { c: [t1[0] + nn[0] * rr, t1[1] + nn[1] * rr], r: rr, t1, t2, cr } }); prev = t2;
  }
  out.push({ L: [prev, pts[pts.length - 1]] });
  return out;
};
// wyciągi prętów jak w BelkaŻB 2.18: pręty podłużne (kształt z odgięciami, bez skali, wymiary osiowe, φm), strzemiona i szpilki w kartach
D.extractsSVG = function (R, S, o) {
  o = o || {};
  const sch = R.sched; if (!sch) return '';
  const W = o.W || 760, F = v => v.toFixed(1), hA = S.stir.hookA === 90 ? 90 : 135;
  const rowsL = sch.rows.filter(r => r.kind !== 'tie' && r.kind !== 'pin'), rowsS = sch.rows.filter(r => r.kind === 'tie' || r.kind === 'pin');
  const colOf = r => r.kind === 'tie' || r.kind === 'pin' ? C.tie : r.kind === 'start' ? C.acc : r.kind === 'startUp' ? '#3b5b8f' : C.bar;
  const maxL = Math.max(1, ...rowsL.map(r => r.len)), x0 = 190, wMax = W - x0 - 120;
  const pos = (cx, cy, r, col) => `<circle cx="${F(cx)}" cy="${F(cy)}" r="9" fill="#ffffff" stroke="${col}" stroke-width="1.2"/>` + tx(cx, cy + 3.5, String(r.pos), { fs: 9.5, w: 700, c: col });
  const km = d => (d <= 16 ? 4 : 7);
  let y = 14, s = '';
  rowsL.forEach(r => {
    const col = colOf(r), w = Math.max(160, wMax * Math.sqrt(r.len / maxL)), a = x0, b = x0 + w;
    let yb, yEnd;
    if (r.shape === 'L') {
      // pręt startowy: ramię (stopka w fundamencie) – łuk o średnicy trzpienia wg tab. 8.1N (4⌀ dla ⌀ ≤ 16, 7⌀ dla ⌀ > 16)
      const kL = Math.max(18, Math.min(46, r.leg * 0.1)), phm = km(r.d) * r.d, rr = Math.max(2.5, Math.min(kL * 0.8, (phm / 2 + r.d / 2) * kL / Math.max(1, r.leg)));
      yb = y + kL + 18; yEnd = yb + 22;
      s += `<path d="M${F(a)},${F(yb - kL)} L${F(a)},${F(yb - rr)} A${F(rr)},${F(rr)} 0 0 0 ${F(a + rr)},${F(yb)} L${F(b)},${F(yb)}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/>`;
      s += tx((a + b) / 2, yb + 14, fmt(r.straight, 0), { fs: 10, c: C.ink }) + tx(a - 5, yb - kL / 2 + 3, fmt(r.leg, 0), { fs: 9.5, a: 'end' }) + tx(a + 10, yb - 6, `φ_m = ${fmt(phm, 0)} (${km(r.d)}⌀)`, { fs: 8.5, a: 'start', c: col });
    } else if (r.shape === 'K') {
      // pręt odgięty w węźle (butelkowanie): prosty a, odgięcie e na długości l_k (1:6), prosty b – odgięcie powiększone
      const tot = r.a + r.lk + r.b, wk = 30, wa = Math.max(60, (w - wk) * r.a / tot), wb = Math.max(40, w - wa - wk), dy = 12;
      yb = y + 30; yEnd = yb + 22;
      s += `<polyline points="${F(a)},${F(yb)} ${F(a + wa)},${F(yb)} ${F(a + wa + wk)},${F(yb - dy)} ${F(a + wa + wk + wb)},${F(yb - dy)}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
      s += tx(a + wa / 2, yb - 5, fmt(r.a, 0), { fs: 10, c: C.ink }) + tx(a + wa + wk / 2, yb + 13, fmt(r.lk, 0), { fs: 9, c: C.mut }) + tx(a + wa + wk + wb / 2, yb - dy - 5, fmt(r.b, 0), { fs: 10, c: C.ink }) +
        tx(a + wa + wk + 6, yb + 4, `e = ${fmt(r.ek, 0)} (1:6)`, { fs: 8.5, a: 'start', c: col });
    } else {
      yb = y + 22; yEnd = yb + 22;
      s += `<path d="M${F(a)},${F(yb)} L${F(b)},${F(yb)}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/>` + tx((a + b) / 2, yb - 5, fmt(r.straight, 0), { fs: 10, c: C.ink });
    }
    s += `<g data-pos="${r.pos}" data-kind="${r.kind}" class="xrow"><title>${esc(r.name)} – kliknij, aby zmienić</title><rect x="4" y="${F(y)}" width="${W - 8}" height="${F(yEnd - y - 4)}" rx="4" fill="transparent"/></g>`;
    s += pos(20, yb, r, col) + tx(34, yb + 4, `${r.n}⌀${r.d}`, { fs: 11, a: 'start', w: 650, c: col }) + tx(34, yb + 17, r.name.slice(0, 30), { fs: 8.5, a: 'start', c: C.mut });
    s += tx(W - 10, yb + 4, `l = ${fmt(r.len, 0)} mm`, { fs: 10.5, a: 'end', w: 650, c: C.ink });
    y = yEnd;
  });
  // strzemiona i szpilki – karty (wymiary zewnętrzne, haki opisane wzdłuż odcinków)
  const cw = 250, chh = 232, perRow = Math.max(1, Math.floor((W - 10) / cw)), y0 = y + 6;
  rowsS.forEach((r, i) => {
    const col = C.tie, cx0 = 10 + (i % perRow) * cw, cy0 = y0 + Math.floor(i / perRow) * chh, phm = km(r.d) * r.d;
    s += `<g data-pos="${r.pos}" data-kind="${r.kind}" class="xrow xstir"><title>${esc(r.name)} – kliknij, aby zmienić średnicę, rozstaw i haki</title><rect x="${cx0}" y="${cy0}" width="${cw - 10}" height="${chh - 4}" rx="4" fill="transparent"/></g>`;
    s += pos(cx0 + 12, cy0 + 12, r, col) + tx(cx0 + 26, cy0 + 16, `${r.n} szt. ⌀${r.d} · l = ${fmt(r.len, 0)}`, { fs: 10, a: 'start', w: 650, c: col }) + tx(cx0 + 26, cy0 + 28, r.name.slice(0, 38), { fs: 8.5, a: 'start', c: C.mut });
    let l2 = 'l – w osi pręta (z hakami)';
    const hA1 = r.hA || hA, hB1 = r.hB || hA1, hkT = hA1 === hB1 ? `2×${hA1}°` : `${hA1}° + ${hB1}°`;
    if (r.shape === 'S') {
      const hA = hA1, Bs = r.bt + r.d, Hs = r.ht + r.d, k = Math.min(110 / Bs, 130 / Hs, 0.32), bx = cx0 + 70, by = cy0 + 46, bw = Math.max(Bs * k, 54), bhh = Math.max(Hs * k, 54), rad = Math.max(2.5, (phm / 2 + r.d / 2) * k);
      const hl = Math.max(12, Math.min(r.hook * k * 1.15, bw * 0.45, 30)), G = D.stirSkew(bw, bhh, hA, hl), F2 = p => `${F(bx + p[0])},${F(by + p[1])}`;
      let dP = `M${F2(G.pts[0])}`; D.filletGeom(G.pts, rad).forEach(q => { if (q.L) dP += ` L${F2(q.L[1])}`; else dP += ` L${F2(q.A.t1)} A${F(q.A.r)},${F(q.A.r)} 0 0 ${q.A.cr > 0 ? 1 : 0} ${F2(q.A.t2)}`; });
      s += `<path d="${dP}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
      const val = { B: fmt(Bs, 0), H: fmt(Hs, 0), e: fmt(r.hook, 0) };
      const P = G.labs.map(([M, dir, ns, kk]) => { const fsz = kk === 'e' ? 9 : 10; return Object.assign(D.segLabPos([bx + M[0], by + M[1]], dir, ns, fsz, kk === 'e' ? 2.5 : 3), { kk, fsz }); });
      const he = P.filter(q => q.kk === 'e'), tight = he.length === 2 && Math.hypot(he[0].x - he[1].x, he[0].y - he[1].y) < 9 + val.e.length * 6;
      P.forEach((q, j) => { if (tight && j === 4) return; s += tx(q.x, q.y, tight && j === 5 ? '2×' + val.e : val[q.kk], { fs: q.fsz, rot: q.rot, c: q.kk === 'e' ? col : C.ink, w: q.kk === 'e' ? 400 : 650 }); });
      s += tx(cx0 + 10, cy0 + chh - 22, `haki ${hkT} · φ_m = ${fmt(phm, 0)} (${km(r.d)}⌀), r = ${fmt(phm / 2, 0)} · wym. zewn.`, { fs: 8.5, a: 'start', c: C.mut });
      l2 = `l w osi: 2×(${fmt(r.bt, 0)} + ${fmt(r.ht, 0)}) + haki 2×${fmt(r.hook, 0)}`;
    } else if (r.shape === 'P') {
      // szpilka: odcinek prosty między prętami, haki owinięte wokół prętów (trzpień φm)
      const Hs = r.len - 2 * r.hook, k = Math.min(130 / Math.max(Hs, 1), 0.32), xx = cx0 + 90, by = cy0 + 46, bhh = Math.max(40, Hs * k), aR = hA1 * Math.PI / 180, bR = hB1 * Math.PI / 180;
      const Rk = Math.max(3.5, (phm / 2 + r.d / 2) * k * 1.6), eT = Math.max(9, r.hook * k * 1.2), cT = [xx + Rk, by + Rk], cB = [xx + Rk, by + bhh - Rk];
      const t1 = [cT[0] + Rk * Math.cos(Math.PI - aR), cT[1] - Rk * Math.sin(Math.PI - aR)], b1 = [cB[0] + Rk * Math.cos(Math.PI - bR), cB[1] + Rk * Math.sin(Math.PI - bR)];
      const t2 = [t1[0] + eT * Math.sin(Math.PI - aR), t1[1] + eT * Math.cos(Math.PI - aR)], b2 = [b1[0] + eT * Math.sin(Math.PI - bR), b1[1] - eT * Math.cos(Math.PI - bR)];
      s += `<path d="M${F(t2[0])},${F(t2[1])} L${F(t1[0])},${F(t1[1])} A${F(Rk)},${F(Rk)} 0 0 0 ${F(xx)},${F(cT[1])} L${F(xx)},${F(cB[1])} A${F(Rk)},${F(Rk)} 0 0 0 ${F(b1[0])},${F(b1[1])} L${F(b2[0])},${F(b2[1])}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += `<circle cx="${F(cT[0])}" cy="${F(cT[1])}" r="${F(Math.max(2, Rk - 1.8))}" fill="none" stroke="#9aa3b2" stroke-width="0.8" stroke-dasharray="2 1.5"/><circle cx="${F(cB[0])}" cy="${F(cB[1])}" r="${F(Math.max(2, Rk - 1.8))}" fill="none" stroke="#9aa3b2" stroke-width="0.8" stroke-dasharray="2 1.5"/>`;
      s += dimV(xx - 18, by, by + bhh, fmt(Hs, 0), { fs: 9.5 });
      s += tx(xx + 2 * Rk + 8, by + bhh / 2, `szpilka ⌀${r.d}`, { fs: 9, a: 'start', c: C.mut }) + tx(xx + 2 * Rk + 8, by + 10, `hak ${hA1}° · ${fmt(r.hook, 0)}`, { fs: 8.5, a: 'start', c: col }) + tx(xx + 2 * Rk + 8, by + bhh - 2, `hak ${hB1}° · ${fmt(r.hook, 0)}`, { fs: 8.5, a: 'start', c: col });
      s += tx(cx0 + 10, cy0 + chh - 22, `φ_m = ${fmt(phm, 0)} (${km(r.d)}⌀), r = ${fmt(phm / 2, 0)} · wymiar w osi prętów`, { fs: 8.5, a: 'start', c: C.mut });
      l2 = `l w osi: ${fmt(Hs, 0)} + haki 2×${fmt(r.hook, 0)}`;
    } else if (r.shape === 'O') {
      // strzemię okrągłe: obwód w osi, końce z hakami zachodzące na siebie
      const Rc = 52, cx = cx0 + 110, cy = cy0 + 46 + Rc + 10, hl = Math.max(12, Math.min(28, r.hook * 0.25)), ag = 0.22;
      const pA = [cx + Rc * Math.sin(-ag), cy - Rc * Math.cos(-ag)], pB = [cx + Rc * Math.sin(ag), cy - Rc * Math.cos(ag)];
      s += `<path d="M${F(pB[0])},${F(pB[1])} A${Rc},${Rc} 0 1 1 ${F(pA[0])},${F(pA[1])}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>`;
      s += `<path d="M${F(pA[0])},${F(pA[1])} l${F(hl * 0.92)},${F(hl * 0.4)} M${F(pB[0])},${F(pB[1])} l${F(-hl * 0.92)},${F(hl * 0.4)}" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>`;
      s += `<line x1="${F(cx - Rc)}" y1="${F(cy)}" x2="${F(cx + Rc)}" y2="${F(cy)}" stroke="#9aa3b2" stroke-width="0.8" stroke-dasharray="4 2"/>` + tx(cx, cy - 4, `⌀ ${fmt(r.Dt, 0)}`, { fs: 10, w: 650 });
      s += tx(cx + Rc + 8, cy0 + 60, `haki ${fmt(r.hook, 0)}`, { fs: 8.5, a: 'start', c: col });
      s += tx(cx0 + 10, cy0 + chh - 22, `⌀ w osi pręta · φ_m = ${fmt(phm, 0)} (${km(r.d)}⌀) · zakład końców z hakami`, { fs: 8.5, a: 'start', c: C.mut });
      l2 = `l w osi: π·${fmt(r.Dt, 0)} + haki 2×${fmt(r.hook, 0)}`;
    } else if (r.shape === 'D') {
      // romb: wierzchołki przy prętach środkowych boków, łuki wokół prętów, haki przy pręcie górnym
      const k = Math.min(150 / Math.max(r.dw, 1), 130 / Math.max(r.dh, 1), 0.32), w2 = Math.max(60, r.dw * k) / 2, h2 = Math.max(50, r.dh * k) / 2, cx = cx0 + 118, cy = cy0 + 48 + h2, rad = Math.max(3, (phm / 2 + r.d / 2) * k);
      const C4 = [[cx, cy - h2 + rad], [cx + w2 - rad, cy], [cx, cy + h2 - rad], [cx - w2 + rad, cy]], Wp = D.wrapPath(C4, rad);
      s += `<path d="${Wp.d}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>` + D.vertexHooks(C4[0], rad, Wp.T[3].an, Wp.T[0].an, Math.max(10, Math.min(r.hook * k * 1.2, h2 * 0.6)), hA1, hB1, col, 2.2);
      s += `<line x1="${F(cx - w2)}" y1="${F(cy)}" x2="${F(cx + w2)}" y2="${F(cy)}" stroke="#9aa3b2" stroke-width="0.8" stroke-dasharray="4 2"/><line x1="${F(cx)}" y1="${F(cy - h2)}" x2="${F(cx)}" y2="${F(cy + h2)}" stroke="#9aa3b2" stroke-width="0.8" stroke-dasharray="4 2"/>`;
      s += tx(cx + w2 / 2, cy - 4, fmt(r.dw, 0), { fs: 9.5, w: 650 }) + tx(cx + 4, cy + h2 / 2, fmt(r.dh, 0), { fs: 9.5, w: 650, a: 'start' });
      const sideL = Math.hypot(r.dw / 2, r.dh / 2); s += tx(cx - w2 / 2 - 8, cy - h2 / 2 - 4, fmt(sideL, 0), { fs: 9.5, c: C.ink, rot: -Math.atan2(h2, w2) * 180 / Math.PI });
      s += tx(cx0 + 10, cy0 + chh - 22, `haki ${hkT} · φ_m = ${fmt(phm, 0)} (${km(r.d)}⌀) · przekątne zewn.`, { fs: 8.5, a: 'start', c: C.mut });
      l2 = `l w osi: 4×${fmt(sideL, 0)} + haki 2×${fmt(r.hook, 0)}`;
    } else if (r.shape === 'H') {
      // spirala: widok z boku – zwoje o skoku s (przy stropach s_red), zwoje zamykające na końcach, haki
      const bw = 120, bx = cx0 + 60, by = cy0 + 46, nS = 5, pt = 26, ys = i => by + 6 + i * pt;
      let d1 = `M${F(bx)},${F(ys(0))} L${F(bx + bw)},${F(ys(0))}`, d2 = '';
      for (let i = 0; i < nS; i++) { d1 += ` M${F(bx)},${F(ys(i))} L${F(bx + bw)},${F(ys(i) + pt / 2)}`; d2 += ` M${F(bx + bw)},${F(ys(i) + pt / 2)} L${F(bx)},${F(ys(i + 1))}`; }
      d1 += ` M${F(bx)},${F(ys(nS))} L${F(bx + bw)},${F(ys(nS))}`;
      s += `<path d="${d1}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/><path d="${d2}" fill="none" stroke="${col}" stroke-opacity="0.45" stroke-width="1.6" stroke-dasharray="4 3"/>`;
      s += `<path d="M${F(bx)},${F(ys(0))} l${F(14)},${F(10)} M${F(bx + bw)},${F(ys(nS))} l${F(-14)},${F(-10)}" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>`;
      s += dimH(bx, bx + bw, by - 2, `⌀ ${fmt(r.Dt, 0)} (oś)`, { fs: 9.5 }) + dimV(bx + bw + 14, ys(1), ys(2), `s = ${fmt(r.pitch, 0)}`, { right: true, fs: 9.5 });
      s += tx(cx0 + 10, cy0 + chh - 34, `zwojów ≈ ${r.turns} · skok s = ${fmt(r.pitch, 0)}${r.pitchRed && r.pitchRed !== r.pitch ? `, przy stropach ${fmt(r.pitchRed, 0)}` : ''}`, { fs: 8.5, a: 'start', c: col });
      s += tx(cx0 + 10, cy0 + chh - 22, `zwoje zamykające na końcach · haki ${fmt(r.hook, 0)} · φ_m = ${fmt(phm, 0)}`, { fs: 8.5, a: 'start', c: C.mut });
      l2 = `l w osi: Σ√((π·${fmt(r.Dt, 0)})² + s²) + 2 zwoje + haki`;
    }
    s += tx(cx0 + 10, cy0 + chh - 10, l2, { fs: 8, a: 'start', c: C.mut });
  });
  const H = y0 + Math.ceil(rowsS.length / perRow) * chh + 6;
  return svgOpen(W, Math.max(40, H), 'class="extsvg"') + s + '</svg>';
};
})();
