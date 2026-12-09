/* SłupŻB – testy weryfikacyjne silnika obliczeń (node tests/weryfikacja.js)
   Wartości oczekiwane liczone niezależnie (wzory podręcznikowe / ręczne), porównywane z wynikami programu. */
'use strict';
const E = require('../web/engine.js');
let nOk = 0, nBad = 0;
const near = (name, got, exp, tol) => {
  tol = tol === undefined ? 0.005 : tol;
  const ok = Math.abs(got - exp) <= tol * Math.max(1, Math.abs(exp));
  if (ok) nOk++; else nBad++;
  console.log(`${ok ? '✔' : '✖'} ${name}: ${(+got).toPrecision(6)} (oczekiwane ${(+exp).toPrecision(6)})`);
};
const truth = (name, v) => { if (v) nOk++; else nBad++; console.log(`${v ? '✔' : '✖'} ${name}`); };
// słup przykładowy z obliczeniami ręcznymi dla zbrojenia 8⌀20 (przykład programu ma od wersji 1.7 zbrojenie 12⌀16)
const ex8 = () => { const S = E.exampleState(); Object.assign(S.reb, { nb: 3, nh: 3, dc: 20, dm: 20, set: true }); return S; };

/* 1. Statyka – momenty od obciążeń jednostkowych w schematach podparcia (x od podstawy) */
{
  const L = 4000, q = 1, H = 1;
  const M = (sch, k, x) => E.unitM(sch, k, x, L)[0];
  near('wspornik, H w głowicy: M(0) = H·L', M('cant', 'H', 0), H * L);
  near('wspornik, q: M(0) = qL²/2', M('cant', 'q', 0), q * L * L / 2);
  near('przegub–przegub, q: |M(L/2)| = qL²/8', -M('pp', 'q', L / 2), q * L * L / 8);
  near('utwierdzenie–przegub, q: M(0) = qL²/8', M('fp', 'q', 0), q * L * L / 8);
  { let mx = 0; for (let i = 0; i <= 400; i++) mx = Math.max(mx, -M('fp', 'q', i * L / 400)); near('utwierdzenie–przegub, q: |M_przęsło,max| = 9qL²/128', mx, 9 * q * L * L / 128, 0.001); }
  near('utwierdzenie–utwierdzenie, q: M(0) = qL²/12', M('ff', 'q', 0), q * L * L / 12);
  near('utwierdzenie–utwierdzenie, q: |M(L/2)| = qL²/24', -M('ff', 'q', L / 2), q * L * L / 24);
  near('utwierdzenie przesuwne, H: M(0) = H·L/2', M('ffs', 'H', 0), H * L / 2);
  near('utwierdzenie przesuwne, q: M(0) = qL²/3', M('ffs', 'q', 0), q * L * L / 3);
  near('utwierdzenie przesuwne, q: M(L) = −qL²/6', M('ffs', 'q', L), -q * L * L / 6);
  near('utwierdzenie–przegub, moment w głowicy: M(0) = −M/2', M('fp', 'Ma', 0), -0.5);
  // równowaga: V = dM/dx (różnice skończone)
  ['cant', 'pp', 'fp', 'ff', 'ffs'].forEach(s => { const x = 0.37 * L, h = 1; const d = (M(s, 'q', x + h) - M(s, 'q', x - h)) / (2 * h); near(`${s}: V = dM/dx (q)`, E.unitM(s, 'q', x, L)[1], d, 1e-4); });
}

/* 2. Długości wyboczeniowe (rys. 5.7, wzory 5.15/5.16) */
{
  const S = ex8(); S.geom.L = 5;
  const g = E.geomCalc(E.normalize(S), { errors: [] });
  const B = sch => { const T = E.normalize(Object.assign({}, S, { buck: { same: false, y: { sch, mode: 'auto' }, z: { sch: 'pp', mode: 'auto' } } })); return E.bucklingDir(T, g, 'y').l0; };
  near('l₀ wspornik = 2l', B('cant'), 10000); near('l₀ utwierdzenie–przegub = 0,7l', B('fp'), 3500); near('l₀ utwierdzenie–utwierdzenie = 0,5l', B('ff'), 2500);
  const Tk = E.normalize(Object.assign({}, S, { buck: { same: false, y: { sch: 'pp', mode: 'k', k1: 0.4, k2: 0.6 }, z: { sch: 'cant', mode: 'k', k1: 0.4, k2: 0.6 } } }));
  const l15 = 0.5 * 5000 * Math.sqrt((1 + 0.4 / 0.85) * (1 + 0.6 / 1.05));
  near('l₀ wg (5.15), k₁ = 0,4, k₂ = 0,6', E.bucklingDir(Tk, g, 'y').l0, l15);
  const l16 = 5000 * Math.max(Math.sqrt(1 + 10 * 0.24 / 1.0), (1 + 0.4 / 1.4) * (1 + 0.6 / 1.6));
  near('l₀ wg (5.16), k₁ = 0,4, k₂ = 0,6', E.bucklingDir(Tk, g, 'z').l0, l16);
}

/* 3. Nośność przekroju – ściskanie osiowe i zginanie czyste (przekrój 400×400, 8⌀20, C30/37, B500) */
{
  const S = ex8(); S.geom.b = 400; S.geom.h = 400; S.reb = { nb: 3, nh: 3, dc: 20, dm: 20, set: true };
  S.loads.items = [E.newItem('perm', { N: 100 })];
  const R = E.calc(S, { fast: true });
  const m = R.m, As = R.lay.As;
  const Nrd = (400 * 400 - As) * m.fcd + As * Math.min(m.fyd, 200000 * m.ec2);      // beton netto (bez pola prętów)
  near('N_Rd (ε_c = ε_c2): (A_c − A_s)·f_cd + A_s·E_s·ε_c2', R.dirs.y.U.Nmax, Nrd, 0.001);
  near('N_Rd,min (rozciąganie): A_s·f_yd', -R.dirs.y.U.Nmin, As * m.fyd, 0.001);
  // zginanie czyste: prostokątny blok – rozwiązanie z równowagi (3 pręty u góry i u dołu, 2 w osi)
  const a = R.lay.offC, d = 400 - a, A1 = 3 * E.area(20), A2 = 3 * E.area(20), Am = 2 * E.area(20);
  let lo = 1, hi = 300, sol = null;
  for (let i = 0; i < 200; i++) {
    const x = (lo + hi) / 2, eps = y => 0.0035 * (x - y) / x;
    const sc = e => Math.max(-m.fyd, Math.min(m.fyd, 200000 * e));
    const Fc = 0.8 * x * 400 * m.fcd;
    const F = Fc + A2 * (sc(eps(a)) - (a < 0.8 * x ? m.fcd : 0)) + Am * sc(eps(200)) + A1 * sc(eps(d));
    if (F > 0) hi = x; else lo = x;
    sol = { x, M: Fc * (200 - 0.4 * x) + A2 * (sc(eps(a)) - (a < 0.8 * x ? m.fcd : 0)) * (200 - a) - A1 * sc(eps(d)) * (d - 200) };
  }
  const T = JSON.parse(JSON.stringify(S)); T.mat.diag = 'rect';
  const Rr = E.calc(T, { fast: true });
  near('M_Rd(N = 0), wykres prostokątny – obliczenie ręczne', Rr.dirs.y.U.MRd(0, 1), Math.abs(sol.M), 0.01);
}

/* 4. Słup wzorcowy – metoda nominalnej krzywizny, obliczenie ręczne krok po kroku */
{
  const S = ex8();          // 350×350, l = 4,2 m, przegub–przegub, C30/37, 8⌀20
  const R = E.calc(S);
  const o = R.res.find(q => q.c.name === '6.10a – Q1' && q.c.gl === 'sup');
  const r = o.y, m = R.m;
  const Ac = 350 * 350, fcd = 30 / 1.4, As = 8 * E.area(20), fyd = 500 / 1.15;
  const sw = 25e-6 * Ac * 4200 * 1.35;
  const Ntop = (1.35 * 720 + 1.5 * 0.7 * 260) * 1e3, Nmid = Ntop + sw / 2;
  near('N_Ed (połowa wysokości)', r.NEd, Nmid, 1e-6);
  const ah = 2 / Math.sqrt(4.2), ei = 0.005 * ah * 4200 / 2;
  near('e_i = θ_i·l₀/2', r.ei, ei, 1e-6);
  const M02 = (1.35 * 18 + 1.05 * 9) * 1e6 + Nmid * ei, M01 = (1.35 * 9 + 1.05 * 4) * 1e6 + Nmid * ei;
  const M0e = 0.6 * M02 + 0.4 * M01;
  near('M_0e = 0,6M₀₂ + 0,4M₀₁', r.M0e, M0e, 1e-6);
  // pełzanie (zał. B): h₀ = 175 mm, RH = 50%, t₀ = 28, f_cm = 38 MPa
  const h0 = 175, fcm = 38, a1 = (35 / fcm) ** 0.7, a2 = (35 / fcm) ** 0.2;
  const phiRH = (1 + 0.5 / (0.1 * Math.cbrt(h0)) * a1) * a2, phi = phiRH * 16.8 / Math.sqrt(fcm) / (0.1 + 28 ** 0.2);
  near('φ(∞, 28)', R.creep.phi, phi, 1e-6);
  const Nq = (720 + 0.3 * 260) * 1e3 + 25e-6 * Ac * 4200 / 2;
  const q2 = (18 + 0.3 * 9) * 1e6 + Nq * ei, q1 = (9 + 0.3 * 4) * 1e6 + Nq * ei;
  const phiEf = phi * (0.6 * q2 + 0.4 * q1) / M0e;
  near('φ_ef = φ·M_0Eqp/M_0Ed', r.phiEf, phiEf, 1e-6);
  const n = Nmid / (Ac * fcd), w = As * fyd / (Ac * fcd), rm = ((1.35 * 9 + 1.05 * 4) / (1.35 * 18 + 1.05 * 9));
  const lamLim = 20 * (1 / (1 + 0.2 * phiEf)) * Math.sqrt(1 + 2 * w) * (1.7 - rm) / Math.sqrt(n);
  near('λ_lim (5.13N)', r.lamLim, lamLim, 1e-6);
  near('λ = l₀/i', r.lam, 4200 / (350 / Math.sqrt(12)), 1e-6);
  const Is0 = R.lay.bars.reduce((a, b) => a + b.A * (b.y - 175) ** 2, 0), is = Math.sqrt(Is0 / As), d = 175 + is;   // rzeczywiste położenia prętów
  const Kr = Math.min(1, (1 + w - n) / (1 + w - 0.4)), beta = 0.35 + 30 / 200 - r.lam / 150, Kphi = Math.max(1, 1 + beta * phiEf);
  const e2 = Kr * Kphi * (fyd / 200000) / (0.45 * d) * 4200 * 4200 / 10;
  near('e₂ = (1/r)·l₀²/c', r.e2, e2, 1e-6);
  near('M_Ed = M_0e + N·e₂', r.secs[1].M, M0e + Nmid * e2, 1e-6);
  // metoda nominalnej sztywności – ten sam słup
  const T = JSON.parse(JSON.stringify(S)); T.sec2.method = 'ns';
  const Rn = E.calc(T), rn = Rn.res.find(q => q.c.name === '6.10a – Q1' && q.c.gl === 'sup').y;
  const k1 = Math.sqrt(30 / 20), k2 = Math.min(0.2, n * r.lam / 170), Kc = k1 * k2 / (1 + phiEf);
  const Is = Is0, Ic = 350 ** 4 / 12, EI = Kc * 33000 / 1.2 * Ic + 200000 * Is;
  const NB = Math.PI ** 2 * EI / 4200 ** 2;
  near('EI (5.21)', rn.EI, EI, 1e-6); near('N_B = π²EI/l₀²', rn.NB, NB, 1e-6);
  near('M_Ed = M_0e·[1 + (π²/8)/(N_B/N − 1)]', rn.secs[1].M, M0e * (1 + Math.PI ** 2 / 8 / (NB / Nmid - 1)), 1e-6);
  // metoda ogólna – wynik pomiędzy krzywizną nominalną a I rzędem (sprawdzenie zgodności rzędu wielkości)
  const Tg = JSON.parse(JSON.stringify(S)); Tg.sec2.method = 'gen';
  const rg = E.calc(Tg).res.find(q => q.c.name === '6.10a – Q1' && q.c.gl === 'sup').y;
  truth(`metoda ogólna: M₀ₑ < M_Ed,gen = ${(rg.secs[1].M / 1e6).toFixed(1)} < M_Ed,NC = ${(r.secs[1].M / 1e6).toFixed(1)} kNm`, rg.secs[1].M > M0e && rg.secs[1].M < r.secs[1].M);
}

/* 5. Zginanie ukośne – wykładnik a (5.39) */
{
  const S = ex8(); const R = E.calc(S);
  const cs = R.res[0].biax.secs[0].cases[0];
  const ratio = cs.ratio, aExp = ratio <= 0.1 ? 1 : ratio <= 0.7 ? 1 + (ratio - 0.1) / 0.6 * 0.5 : 1.5 + (ratio - 0.7) / 0.3 * 0.5;
  near('a (interpolacja wg N_Ed/N_Rd)', cs.a, aExp, 1e-9);
}

/* 6. Zakład prętów (8.7.3) i zakotwienie */
{
  const S = ex8(); const R = E.calc(S); const A = R.anch, m = R.m;
  const fbd = 2.25 * 1 * 1 * Math.min(2.0, 2.0) / 1.4;         // C30/37: f_ctk,0.05 = 2,0 MPa
  near('f_bd = 2,25·η₁·η₂·f_ctd', A.fbd, fbd, 1e-9);
  near('l_b,rqd = ⌀/4·f_yd/f_bd', A.lbrqd, 20 / 4 * m.fyd / fbd, 1e-9);
  near('l₀ = α₆·l_b,rqd (α₆ = 1,5, zaokr. 10 mm)', A.l0, Math.ceil(1.5 * 20 / 4 * m.fyd / fbd / 10) * 10, 1e-9);
}

/* 7. Odporność ogniowa – wzór (5.7) */
{
  const S = ex8(); S.fire.R = 'R60'; S.fire.muSel = 'manual'; S.fire.mu = 0.5; S.fire.l0fiK = 0.7;
  const R = E.calc(S); const F = R.fire, m = R.m;
  const w = R.lay.As * m.fyd / (350 * 350 * m.fcd), a = F.a;
  const Reta = 83 * (1 - 0.5 * (1 + w) / (0.85 + w)), Ra = 1.6 * (a - 30), Rl = 9.6 * (5 - 0.7 * 4.2), Rb = 0.09 * 350, Rn = 12;
  near('R wg (5.7)', F.Rcalc, 120 * Math.pow((Reta + Ra + Rl + Rb + Rn) / 120, 1.8), 1e-9);
  truth(`tablica 5.2a, R60, μ = 0,5, b = 350: a_min = ${F.aReq} mm (oczekiwane 31 mm – interpolacja 300/31…)`, Math.abs(F.aReq - 31) < 1e-9);
}

/* 8. Wymagania konstrukcyjne 9.5 */
{
  const S = ex8(); const R = E.calc(S);
  near('A_s,min = max(0,1·N_Ed/f_yd; 0,002·A_c)', R.AsMin, Math.max(0.1 * R.NEdMax / R.m.fyd, 0.002 * 350 * 350), 1e-9);
  near('s_cl,tmax = min(20⌀; b; 400)', R.ties.scl, Math.min(20 * 20, 350, 400), 1e-9);
  truth('⌀_t ≥ max(6; ⌀/4)', R.lay.dt >= Math.max(6, 20 / 4));
}

/* 9. Kombinacje: 1 obciążenie stałe + użytkowe + wiatr ± (6.10a/b) */
{
  const S = ex8(); const R = E.calc(S);
  truth(`liczba kombinacji SGN: ${R.combos.U.length} (> 0, w tym γ_G,inf i wiatr ±)`, R.combos.U.length >= 20 && R.combos.U.some(c => c.gl === 'inf') && R.combos.U.some(c => Array.from(c.f).some(v => v < 0)));
}

/* 10. Dobór zbrojenia i przekroju – wynik spełnia wszystkie warunki */
{
  const S = ex8(); S.loads.items[0].N = 1500;
  const A = E.autoReb(S);
  truth(`dobór zbrojenia: ${A.ok ? A.cand.n + '⌀' + A.cand.d : A.msg}`, A.ok && A.R.ok);
  const D = E.designDims(Object.assign(S, { geom: Object.assign(S.geom, { b: 250, h: 250 }) }));
  truth(`dobór przekroju: ${D.ok ? D.size.b + '×' + D.size.h + ' mm' : D.msg}`, D.ok && D.R.ok);
}

/* 11. Przekroje T, L i pierścieniowe – charakterystyki geometryczne i nośność */
{
  const mk = (shape, f) => { const S = ex8(); S.geom.shape = shape; if (f) f(S); return S; };
  // T: b_f = 700, h_f = 200, b_w = 300, h = 600
  { const R = E.calc(mk('T'), { fast: true }), g = R.g;
    const A1 = 700 * 200, A2 = 300 * 400, yc = (A1 * 100 + A2 * 400) / (A1 + A2);
    near('T: A_c', g.Ac, A1 + A2, 1e-9); near('T: y_c (od góry)', g.yc, yc, 1e-9);
    near('T: I_y', g.Iy, 700 * 200 ** 3 / 12 + A1 * (100 - yc) ** 2 + 300 * 400 ** 3 / 12 + A2 * (400 - yc) ** 2, 1e-9);
    near('T: I_z', g.Iz, 200 * 700 ** 3 / 12 + 400 * 300 ** 3 / 12, 1e-9);
    near('T: obwód u', g.u, 2 * 700 + 2 * 600, 1e-9);
    truth(`T: pręt w każdym z 6 naroży wypukłych (${R.checks.find(c => c.id === 'nbars').note})`, R.checks.find(c => c.id === 'nbars').status === 'ok');
    const m = R.m, As = R.lay.As;
    near('T: N_Rd = (A_c − A_s)·f_cd + A_s·E_s·ε_c2', R.dirs.y.U.Nmax, (g.Ac - As) * m.fcd + As * Math.min(m.fyd, 200000 * m.ec2), 0.002);
  }
  // L: 600 × 600, ramiona 250 – równoramienny: I_y = I_z, I_yz ≠ 0, osie główne pod 45°
  { const R = E.calc(mk('L'), { fast: true }), g = R.g;
    const r1 = { A: 250 * 350, x: 125, y: 175 }, r2 = { A: 600 * 250, x: 300, y: 475 }, A = r1.A + r2.A;
    const xc = (r1.A * r1.x + r2.A * r2.x) / A, yc = (r1.A * r1.y + r2.A * r2.y) / A;
    near('L: A_c', g.Ac, A, 1e-9); near('L: x_c', g.xc, xc, 1e-9); near('L: y_c', g.yc, yc, 1e-9);
    near('L: I_y = I_z (równoramienny)', g.Iy, g.Iz, 1e-9);
    const Iyz = r1.A * (r1.x - xc) * (r1.y - yc) + r2.A * (r2.x - xc) * (r2.y - yc);
    near('L: I_yz', g.Iyz, Iyz, 1e-9); near('L: I_min = I_y − |I_yz|', g.I2, g.Iy - Math.abs(Iyz), 1e-9);
    truth(`L: 8 prętów (naroża, przecięcie ramion strzemion) przy s_max = 0`, E.calc(mk('L', S => { S.reb.sMax = 0; }), { fast: true }).lay.n === 8);
  }
  // pierścień ⌀600 × 150
  { const R = E.calc(mk('ring'), { fast: true }), g = R.g, Di = 300;
    near('pierścień: A_c = π(D² − D_i²)/4', g.Ac, Math.PI * (600 ** 2 - Di ** 2) / 4, 1e-9);
    near('pierścień: I = π(D⁴ − D_i⁴)/64', g.Iy, Math.PI * (600 ** 4 - Di ** 4) / 64, 1e-9);
    near('pierścień: A_c z pasków (całkowanie numeryczne)', g.parts.y.reduce((a, p) => a + p.b * (p.y1 - p.y0), 0), g.Ac, 1e-9);
    const m = R.m, As = R.lay.As;
    near('pierścień: N_Rd = (A_c − A_s)·f_cd + A_s·E_s·ε_c2', R.dirs.y.U.Nmax, (g.Ac - As) * m.fcd + As * Math.min(m.fyd, 200000 * m.ec2), 0.003);
  }
  // spójność: kontur M_y–M_z (włókna) w kierunku M_z = 0 ≈ M_Rd,y z krzywej interakcji (T i L)
  ['T', 'L'].forEach(sh => {
    const R = E.calc(mk(sh)), N = 1.0e6;
    const u = R.bx.util(N, 100e6, 0), MRd = 100e6 / u.u, MRdy = R.dirs.y.U.MRd(N, 1);
    near(`${sh}: kontur włókien przy M_z = 0 vs krzywa interakcji M_Rd,y(N = 1000 kN)`, MRd, MRdy, sh === 'L' ? 0.06 : 0.02);
  });
  // dobór zbrojenia spełnia wszystkie warunki
  ['T', 'L', 'ring'].forEach(sh => { const A = E.autoReb(mk(sh, S => { S.loads.items[0].N = 2000; })); truth(`${sh}: dobór zbrojenia (${A.ok ? A.cand.n + '⌀' + A.cand.d : A.msg})`, A.ok && A.R.ok); });
}

/* 12. Nowy projekt – pusty start */
{
  const R = E.calc(E.defaultState());
  truth('nowy projekt: bez obciążeń zmiennych i bez zbrojenia, obliczenia bez błędów', !R.errors.length && R.bare && E.defaultState().loads.items.length === 0);
}

/* 13. Strzemiona i szpilki zadawane ręcznie (rodzaj strzemion, szpilki, strzemiona wewnętrzne, romb, spirala) */
{
  const W = f => { const S = ex8(); S.geom.b = 700; S.geom.h = 600; S.reb.nb = 6; S.reb.nh = 5; if (f) f(S); return S; };
  const A6 = Math.PI * 36 / 4, A8 = Math.PI * 64 / 4, A10 = Math.PI * 100 / 4;
  // automatycznie: szpilki tylko przy prętach wymaganych (≤ 150 mm), każdy pręt pośredni ≤ 150 mm od utrzymanego
  { const R = E.calc(W()), L = R.lay, far = Math.max(L.faces.b.far, L.faces.h.far);
    truth(`auto: szpilki przy prętach wymaganych (${L.pins.length}), odległość ${Math.round(far)} mm ≤ 150 mm`, L.pins.length > 0 && far <= 150 && !L.stirMan); }
  // ręcznie: szpilka ⌀8 przy pręcie górnym 1 – ramiona i A_sw w kierunku h
  { const R = E.calc(W(S => { S.stir.man = true; S.stir.pcs = [{ t: 'pin', a: 'top1', d: 8, hk: 'mix' }]; })), L = R.lay, p = L.pins[0];
    truth('ręcznie: jedna szpilka, kierunek h, haki 135° + 90°', L.pins.length === 1 && p.dir === 'h' && p.hA === 135 && p.hB === 90 && L.stirMan);
    near('ręcznie: A_sw,y = 2·A(⌀6) + A(⌀8)', L.Asw.y, 2 * A6 + A8, 1e-9); near('ręcznie: A_sw,z = 2·A(⌀6)', L.Asw.z, 2 * A6, 1e-9);
    truth('ręcznie: pręt górny 1 i dolny 1 utrzymane szpilką', L.bars.find(b => b.key === 'top1').rest && L.bars.find(b => b.key === 'bot1').rest);
    const row = R.sched.rows.find(r => r.kind === 'pin'), ln = p.len + p.A.R + p.B.R + 2 * Math.max(10 * 8, 75);
    near('zestawienie: długość szpilki = odcinek między prętami + łuki + 2 haki (zaokr. 10 mm)', row.len, Math.ceil(ln / 10) * 10, 1e-9);
    truth('sprawdzenie 9.5.3(6) niespełnione przy zbyt małej liczbie szpilek', R.checks.find(c => c.id === 'tied').status === 'fail'); }
  // strzemię wewnętrzne ⌀10 (pręty górne 1–3): +2 ramiona w kierunku h
  { const R = E.calc(W(S => { S.stir.man = true; S.stir.pcs = [{ t: 'inner', a: 'top1', b: 'top3', d: 10 }]; })), L = R.lay;
    truth('strzemię wewnętrzne: 4 ramiona równoległe do h', L.legs.y === 4 && L.legs.z === 2 && L.inner.length === 1);
    near('strzemię wewnętrzne: A_sw,y = 2·A(⌀6) + 2·A(⌀10)', L.Asw.y, 2 * A6 + 2 * A10, 1e-9);
    const q = L.inner[0], r = R.sched.rows.find(x => x.sub === 'inner');
    near('zestawienie: długość strzemienia wewnętrznego 2(b + h) + 2 haki', r.len, Math.ceil((2 * (q.x1 - q.x0 + q.y1 - q.y0) + 2 * 100) / 10) * 10, 1e-9); }
  // romb: rzut ramion na kierunki h i b
  { const R = E.calc(W(S => { S.stir.kind = 'diamond'; S.stir.pins = 'all'; })), L = R.lay;
    truth(`romb automatycznie (${L.diamond.length}) + szpilki pozostałych prętów, wszystkie pręty utrzymane`, L.diamond.length === 1 && L.bars.every(b => b.rest));
    const P = L.diamond[0].pts, dx = Math.abs(P[1][0] - P[0][0]), dy = Math.abs(P[1][1] - P[0][1]), l = Math.hypot(dx, dy);
    near('romb: A_sw,z zawiera 2·A(⌀6)·cos α', L.Asw.z - 2 * A6 - L.pins.filter(p => p.dir === 'b').length * A6, 2 * A6 * dx / l, 1e-9); }
  // rodzaj „strzemiona wewnętrzne” przy wszystkich prętach – pary prętów
  { const L = E.calc(W(S => { S.stir.kind = 'inner'; S.stir.pins = 'all'; })).lay;
    truth(`rodzaj „strzemiona wewnętrzne”: ${L.inner.length} strzemion + ${L.pins.length} szpilek, wszystkie pręty utrzymane`, L.inner.length >= 2 && L.bars.every(b => b.rest)); }
  // element zadany przy pręcie, którego nie ma – pominięty z ostrzeżeniem
  { const L = E.calc(W(S => { S.stir.man = true; S.stir.pcs = [{ t: 'pin', a: 'top9' }]; })).lay;
    truth('ręcznie: szpilka przy nieistniejącym pręcie pominięta (komunikat)', L.pins.length === 0 && L.issues.some(t => /pominięto/.test(t))); }
  // dobór zbrojenia przywraca automatyczny układ strzemion
  { const A = E.autoReb(W(S => { S.stir.man = true; S.stir.pcs = [{ t: 'pin', a: 'top9' }]; S.loads.items[0].N = 2500; }));
    truth('dobór zbrojenia: układ strzemion automatyczny (ręczne elementy dotyczyły poprzednich prętów)', A.ok && !A.S.stir.man); }
  // hak zadany ręcznie krótszy niż minimum → niespełnione
  { const R = E.calc(W(S => { S.stir.ext = 40; }));
    truth('hak 135° o prostym odcinku 40 mm < max(5⌀; 50) – niespełnione', R.checks.find(c => c.id === 'hook').status === 'fail'); }
  // spirala: długość = Σ √((π·D_t)² + Δz²) + 2 zwoje + 2 haki
  { const S = ex8(); S.geom.shape = 'circ'; S.geom.D = 500; S.stir.rk = 'spiral'; const R = E.calc(S), T = R.ties, r = R.sched.rows.find(x => x.spiral), Dt = r.Dt;
    let Ls = 0; for (let i = 0; i < T.pos.length - 1; i++) Ls += Math.hypot(Math.PI * Dt, T.pos[i + 1] - T.pos[i]);
    near('spirala: długość pręta', r.len, Math.ceil((Ls + 2 * Math.PI * Dt + 2 * r.hook) / 10) * 10, 1e-9);
    truth('spirala: jeden pręt w zestawieniu', r.n === 1 && r.shape === 'H'); }
}

console.log('\n14. Zasady konstrukcyjne: naroża i co drugi pręt, pręt pośredni utrzymany przy boku ≥ 350 mm');
{
  const Q = (b, h, n, f) => { const S = ex8(); Object.assign(S.geom, { b, h }); Object.assign(S.reb, { set: true, pf: false, nb: n, nh: n, dc: 16, dm: 16 }); if (f) f(S); return E.calc(S); };
  const pat = (R, k) => R.lay.faces[k].rest.map(r => (r ? 'R' : 'u')).join('');
  const ck = (R, id) => R.checks.find(c => c.id === id);
  { const R = Q(300, 300, 5);
    truth(`5 prętów na boku 300 mm: utrzymane 2 narożne i środkowy (${pat(R, 'top')})`, pat(R, 'top') === 'RuRuR' && pat(R, 'lft') === 'RuRuR');
    truth('bok < 350 mm: bez wymogu pręta pośredniego', !ck(R, 'leg350') && ck(R, 'alt').status === 'ok'); }
  { const R = Q(400, 400, 5);
    truth(`bok 400 mm, 5 prętów: utrzymany tylko środkowy (${pat(R, 'top')}), jedna szpilka w każdym kierunku, 3 ramiona`, pat(R, 'top') === 'RuRuR' && R.lay.pins.length === 2 && R.lay.legs.y === 3 && R.lay.legs.z === 3 && ck(R, 'leg350').status === 'ok');
    const Ri = Q(400, 400, 5, S => { S.stir.kind = 'inner'; });
    truth(`rodzaj „strzemiona wewnętrzne”, jeden pręt pośredni utrzymany – szpilka (${Ri.lay.inner.length} wewn., ${Ri.lay.pins.length} szpilek)`, !Ri.lay.inner.length && Ri.lay.pins.length === 2); }
  { const R = Q(400, 400, 3);
    truth(`bok 400 mm, 3 pręty: szpilka przy środkowym (${pat(R, 'top')}), bez uwag`, pat(R, 'top') === 'RRR' && R.lay.pins.length === 2 && ck(R, 'leg350').status === 'ok'); }
  { const R = Q(400, 400, 4);
    truth(`bok 400 mm, 4 pręty (ręcznie): jedna szpilka na kierunek (${pat(R, 'top')}), bez „pajęczyny”`, R.lay.pins.length === 2 && !/uu/.test(pat(R, 'top')) && ck(R, 'leg350').status === 'ok'); }
  { const R = Q(400, 400, 2);
    truth('bok 400 mm, tylko pręty narożne: 2 ramiona – uwaga (warunek miękki)', R.lay.legs.y === 2 && ck(R, 'leg350').status === 'warn'); }
  { const R = Q(600, 600, 7);
    truth(`7 prętów na boku: co drugi pręt (${pat(R, 'top')})`, pat(R, 'top') === 'RuRuRuR' && ck(R, 'alt').status === 'ok'); }
  { const R = Q(500, 500, 8);
    truth(`8 prętów na boku: żadne dwa sąsiednie pręty nieutrzymane (${pat(R, 'top')})`, !/uu/.test(pat(R, 'top')) && ck(R, 'alt').status === 'ok'); }
  { const R = Q(300, 300, 4, S => { S.stir.pins = 'none'; });
    truth('bez szpilek, 4 pręty na boku: dwa sąsiednie nieutrzymane – uwaga „co drugi pręt”', ck(R, 'alt').status === 'warn'); }
  { const R = Q(300, 300, 5, S => { S.stir.man = true; S.stir.pcs = []; });
    truth('układ ręczny bez szpilek, 5 prętów na boku – uwaga „co drugi pręt”', ck(R, 'alt').status === 'warn'); }
  { const R = Q(400, 400, 5, S => { S.stir.alt = false; S.stir.b350 = false; });
    truth(`zasady wyłączone: tylko 9.5.3(6) (${pat(R, 'top')}), bez sprawdzeń alt i leg350`, !ck(R, 'alt') && !ck(R, 'leg350') && R.lay.legs.y < 3); }
  { const R = E.calc(E.exampleState());
    truth(`przykład programu (350×350, 8⌀20): szpilki przy prętach środkowych (${R.lay.pins.length}), bez uwag`, R.lay.n === 8 && R.lay.pins.length === 2 && R.lay.legs.y === 3 && !R.checks.some(c => c.status === 'warn' || c.status === 'fail')); }
  { const r = E.autoReb(ex8());
    truth(`dobór przy boku 350 mm: co najmniej 3 pręty na boku, liczba nieparzysta (${r.R.lay.n}⌀${r.R.lay.dmax}, ${r.S.reb.nb}/${r.S.reb.nh})`, r.ok && r.S.reb.nb >= 3 && r.S.reb.nh >= 3 && r.S.reb.nb % 2 === 1 && r.S.reb.nh % 2 === 1 && ck(r.R, 'leg350').status === 'ok'); }
  { const S = ex8(); S.geom.b = 400; S.geom.h = 400; S.loads.items[0].N = 1900; S.loads.items[0].Myt = 110; S.loads.items[0].Mzt = 55; const r = E.autoReb(S);
    const ns = [r.S.reb.nb, r.S.reb.nh];
    truth(`dobór 400×400 przy większym obciążeniu: bez 4 i 6 prętów na boku (${r.R.lay.n}⌀${r.R.lay.dmax}, ${ns.join('/')}), szpilek ${r.R.lay.pins.length}`, r.ok && ns.every(n => n === 2 || n % 2 === 1) && ['top', 'lft'].every(k => !/uu/.test(pat(r.R, k)))); }
  { const S = ex8(); S.geom.shape = 'T'; const r = E.autoReb(S);
    truth('teownik: ramiona strzemienia środnika liczone w półce – dobór spełnia warunek pręta pośredniego', r.ok && ck(r.R, 'leg350').status === 'ok'); }
}

// ---- 1.9: okno „Wymiary pręta” – przedłużenie / skrócenie wypustów prętów, zmiana średnicy, długości w zestawieniu
console.log('\n== Wymiary pręta: wypusty nad stropem i nad fundamentem ==');
{
  const R0 = E.calc(E.exampleState()), m0 = R0.sched.rows.find(r => r.kind === 'main'), s0 = R0.sched.rows.find(r => r.kind === 'start');
  const S1 = E.exampleState(); S1.det.dTop = 150; S1.det.dSt = 100; const R1 = E.calc(S1), m1 = R1.sched.rows.find(r => r.kind === 'main'), s1 = R1.sched.rows.find(r => r.kind === 'start');
  truth(`przedłużenie wypustu nad stropem o 150 mm: pręt ${m0.len} → ${m1.len} mm, zakład ${R1.sched.lapTop} mm`, m1.len - m0.len === 150 && R1.sched.lapTop === R1.anch.l0 + 150);
  truth(`przedłużenie prętów startowych o 100 mm: ${s0.len} → ${s1.len} mm, zakład ${R1.sched.lapSt} mm`, s1.len - s0.len === 100 && R1.sched.lapSt === R1.anch.l0 + 100);
  const c1 = R1.checks.find(c => c.id === 'lapE');
  truth('przedłużenie: sprawdzenie zakładu spełnione', c1 && c1.status === 'ok');
  const S2 = E.exampleState(); S2.det.dTop = -200; const R2 = E.calc(S2), c2 = R2.checks.find(c => c.id === 'lapE');
  truth(`skrócenie wypustu o 200 mm: zakład ${R2.sched.lapTop} mm < l₀ = ${R2.anch.l0req} mm – warunek niespełniony`, c2 && c2.status === 'fail');
  truth('bez zmian wypustów: brak sprawdzenia „lapE”', !R0.checks.some(c => c.id === 'lapE'));
  const S3 = E.exampleState(); S3.det.top = 'anch'; S3.det.dTop = 300; const R3 = E.calc(S3);
  truth('ostatnia kondygnacja (zakotwienie w stropie): przedłużenie wypustu nie zmienia pręta', R3.sched.lapTop === null && R3.sched.rows[0].shape === 'L' && !R3.checks.some(c => c.id === 'lapE'));
  const S4 = E.exampleState(); S4.det.dTop = '9999'; const n4 = E.normalize(S4);
  truth('normalizacja: wypust ograniczony do ±5000 mm', n4.det.dTop === 5000);
}

console.log(`\nWynik: ${nOk} zgodnych, ${nBad} niezgodnych.`);
process.exit(nBad ? 1 : 0);
