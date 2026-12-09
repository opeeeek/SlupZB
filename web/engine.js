/* =====================================================================
   SłupŻB – silnik obliczeń słupów żelbetowych wg PN-EN 1992-1-1
   (wartości parametrów krajowych wg Załącznika Krajowego PL tam, gdzie
   różnią się od zalecanych), PN-EN 1990 (kombinacje), PN-EN 1992-1-2
   (odporność ogniowa – metoda A).
   Jednostki wewnętrzne: N, mm, MPa.  Wyniki: kN, kNm.
   Kierunki: „y” – zginanie M_y w płaszczyźnie wymiaru h (wysokość użyteczna wzdłuż h),
             „z” – zginanie M_z w płaszczyźnie wymiaru b.
   Znak momentu: M > 0 – rozciągana krawędź „−” (lewa na schemacie), ściskana „+”.
   ===================================================================== */
(function (root) {
'use strict';

/* ---------------------------------------------------------------- tabele */
// nazwa, fck, fck,cube, fctm, fctk0.05, fctk0.95, Ecm[GPa], εc1, εcu1, εc2, εcu2, n, εc3, εcu3 [‰]  (Tablica 3.1)
const CONC_ROWS = [
  ['C12/15', 12, 15, 1.6, 1.1, 2.0, 27, 1.8, 3.5, 2.0, 3.5, 2.0, 1.75, 3.5],
  ['C16/20', 16, 20, 1.9, 1.3, 2.5, 29, 1.9, 3.5, 2.0, 3.5, 2.0, 1.75, 3.5],
  ['C20/25', 20, 25, 2.2, 1.5, 2.9, 30, 2.0, 3.5, 2.0, 3.5, 2.0, 1.75, 3.5],
  ['C25/30', 25, 30, 2.6, 1.8, 3.3, 31, 2.1, 3.5, 2.0, 3.5, 2.0, 1.75, 3.5],
  ['C30/37', 30, 37, 2.9, 2.0, 3.8, 33, 2.2, 3.5, 2.0, 3.5, 2.0, 1.75, 3.5],
  ['C35/45', 35, 45, 3.2, 2.2, 4.2, 34, 2.25, 3.5, 2.0, 3.5, 2.0, 1.75, 3.5],
  ['C40/50', 40, 50, 3.5, 2.5, 4.6, 35, 2.3, 3.5, 2.0, 3.5, 2.0, 1.75, 3.5],
  ['C45/55', 45, 55, 3.8, 2.7, 4.9, 36, 2.4, 3.5, 2.0, 3.5, 2.0, 1.75, 3.5],
  ['C50/60', 50, 60, 4.1, 2.9, 5.3, 37, 2.45, 3.5, 2.0, 3.5, 2.0, 1.75, 3.5],
  ['C55/67', 55, 67, 4.2, 3.0, 5.5, 38, 2.5, 3.2, 2.2, 3.1, 1.75, 1.8, 3.1],
  ['C60/75', 60, 75, 4.4, 3.1, 5.7, 39, 2.6, 3.0, 2.3, 2.9, 1.6, 1.9, 2.9],
  ['C70/85', 70, 85, 4.6, 3.2, 6.0, 41, 2.7, 2.8, 2.4, 2.7, 1.45, 2.0, 2.7],
  ['C80/95', 80, 95, 4.8, 3.4, 6.3, 42, 2.8, 2.8, 2.5, 2.6, 1.4, 2.2, 2.6],
  ['C90/105', 90, 105, 5.0, 3.5, 6.6, 44, 2.8, 2.8, 2.6, 2.6, 1.4, 2.3, 2.6],
];
const CONCRETE = {}, CONC_NAMES = [];
CONC_ROWS.forEach(r => {
  CONCRETE[r[0]] = { name: r[0], fck: r[1], fckcube: r[2], fctm: r[3], fctk05: r[4], fctk95: r[5], Ecm: r[6],
    ec1: r[7], ecu1: r[8], ec2: r[9], ecu2: r[10], n: r[11], ec3: r[12], ecu3: r[13] };
  CONC_NAMES.push(r[0]);
});
const classIdx = n => CONC_NAMES.indexOf(n);

// Stal zbrojeniowa (Załącznik C)
const STEEL_LIST = [
  { id: 'B500SPn', name: 'B500SP – klasa C', fyk: 500, cls: 'C', euk: 7.5, k: 1.15 },
  { id: 'B500SP', name: 'B500SP (EPSTAL) – klasa C', fyk: 500, cls: 'C', euk: 7.5, k: 1.15 },
  { id: 'B500C', name: 'B500C – klasa C', fyk: 500, cls: 'C', euk: 7.5, k: 1.15 },
  { id: 'B500B', name: 'B500B / BSt500S – klasa B', fyk: 500, cls: 'B', euk: 5.0, k: 1.08 },
  { id: 'B500A', name: 'B500A – klasa A', fyk: 500, cls: 'A', euk: 2.5, k: 1.05 },
  { id: 'B450C', name: 'B450C – klasa C', fyk: 450, cls: 'C', euk: 7.5, k: 1.15 },
  { id: 'B400B', name: 'B400B – klasa B', fyk: 400, cls: 'B', euk: 5.0, k: 1.08 },
];
const STEEL = {}; STEEL_LIST.forEach(s => STEEL[s.id] = s);

const BAR_DIAS = [6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 32, 36, 40];
const MAIN_DIAS = [12, 14, 16, 20, 25, 28, 32];
const TIE_DIAS = [6, 8, 10, 12];
const EXPOSURES = ['X0', 'XC1', 'XC2', 'XC3', 'XC4', 'XD1', 'XD2', 'XD3', 'XS1', 'XS2', 'XS3'];
const EXP_DESC = {
  X0: 'brak zagrożenia korozją', XC1: 'karbonatyzacja – sucho lub stale mokro', XC2: 'karbonatyzacja – mokro, rzadko sucho',
  XC3: 'karbonatyzacja – umiarkowana wilgotność', XC4: 'karbonatyzacja – cyklicznie mokro i sucho',
  XD1: 'chlorki – umiarkowana wilgotność', XD2: 'chlorki – mokro, rzadko sucho', XD3: 'chlorki – cyklicznie mokro i sucho',
  XS1: 'woda morska – sól w powietrzu', XS2: 'woda morska – stałe zanurzenie', XS3: 'woda morska – strefy pływów/rozbryzgów',
  XF1: 'mróz – umiarkowane nasycenie, bez odladzaczy', XF2: 'mróz – umiarkowane nasycenie, z odladzaczami',
  XF3: 'mróz – silne nasycenie, bez odladzaczy', XF4: 'mróz – silne nasycenie, z odladzaczami',
  XA1: 'agresja chemiczna – słaba', XA2: 'agresja chemiczna – umiarkowana', XA3: 'agresja chemiczna – silna'
};
// Tablica 4.4N  cmin,dur [mm]: kolumny X0, XC1, XC2/XC3, XC4, XD1/XS1, XD2/XS2, XD3/XS3
const CMIN_DUR = [
  [10, 10, 10, 15, 20, 25, 30],
  [10, 10, 15, 20, 25, 30, 35],
  [10, 10, 20, 25, 30, 35, 40],
  [10, 15, 25, 30, 35, 40, 45],
  [15, 20, 30, 35, 40, 45, 50],
  [20, 25, 35, 40, 45, 50, 55],
];
const EXP_COL = { X0: 0, XC1: 1, XC2: 2, XC3: 2, XC4: 3, XD1: 4, XS1: 4, XD2: 5, XS2: 5, XD3: 6, XS3: 6 };
const SC_STRENGTH = { X0: 'C30/37', XC1: 'C30/37', XC2: 'C35/45', XC3: 'C35/45', XC4: 'C40/50', XD1: 'C40/50', XD2: 'C40/50', XS1: 'C40/50', XD3: 'C45/55', XS2: 'C45/55', XS3: 'C45/55' };
const MIN_CLASS = { X0: 'C12/15', XC1: 'C20/25', XC2: 'C25/30', XC3: 'C30/37', XC4: 'C30/37', XD1: 'C30/37', XD2: 'C30/37', XD3: 'C35/45',
  XS1: 'C30/37', XS2: 'C35/45', XS3: 'C35/45', XF1: 'C30/37', XF2: 'C25/30', XF3: 'C30/37', XF4: 'C30/37', XA1: 'C30/37', XA2: 'C30/37', XA3: 'C35/45' };
const WMAX = { X0: 0.4, XC1: 0.4, XC2: 0.3, XC3: 0.3, XC4: 0.3, XD1: 0.3, XD2: 0.3, XD3: 0.3, XS1: 0.3, XS2: 0.3, XS3: 0.3 };

// PN-EN 1990, Tablica A1.1 (z ZK)
const PSI = {
  A: { name: 'Kat. A – powierzchnie mieszkalne', p0: 0.7, p1: 0.5, p2: 0.3 },
  B: { name: 'Kat. B – biura', p0: 0.7, p1: 0.5, p2: 0.3 },
  C: { name: 'Kat. C – miejsca zebrań', p0: 0.7, p1: 0.7, p2: 0.6 },
  D: { name: 'Kat. D – powierzchnie handlowe', p0: 0.7, p1: 0.7, p2: 0.6 },
  E: { name: 'Kat. E – magazyny', p0: 1.0, p1: 0.9, p2: 0.8 },
  F: { name: 'Kat. F – ruch pojazdów ≤ 30 kN', p0: 0.7, p1: 0.7, p2: 0.6 },
  G: { name: 'Kat. G – ruch pojazdów 30–160 kN', p0: 0.7, p1: 0.5, p2: 0.3 },
  H: { name: 'Kat. H – dachy', p0: 0.0, p1: 0.0, p2: 0.0 },
  S: { name: 'Śnieg (H ≤ 1000 m n.p.m.)', p0: 0.5, p1: 0.2, p2: 0.0 },
  SH: { name: 'Śnieg (H > 1000 m n.p.m.)', p0: 0.7, p1: 0.5, p2: 0.2 },
  W: { name: 'Wiatr', p0: 0.6, p1: 0.2, p2: 0.0 },
  T: { name: 'Temperatura (nie pożar)', p0: 0.6, p1: 0.5, p2: 0.0 },
};
const VAR_KINDS = { imp: 'Obciążenie użytkowe', snow: 'Obciążenie śniegiem', wind: 'Oddziaływanie wiatru', temp: 'Oddziaływanie temperatury', other: 'Inne obciążenie zmienne' };
// rodzaje obciążeń (okno „Obciążenia” – kafelki jak w BelkaŻB 2.16+): N – siła pionowa (mimośrodowa), H – siła pozioma, q – poziome rozłożone,
// tr – trapezowe, tri – trójkątne, M – moment skupiony, F – siły z analizy ramy (N, momenty na końcach, H, q – pełny zestaw), T – temperatura ΔT
const LOAD_TYPES = ['N', 'H', 'q', 'tr', 'tri', 'M', 'F', 'T'];
const ALPHA_T = 1e-5;                            // współczynnik rozszerzalności cieplnej betonu (3.1.3(5))

// PN-EN 1992-1-2, Tablica 5.2a – słupy prostokątne i okrągłe (metoda A): [b_min, a, wymagane ≥ 8 prętów]
// kolumny: μ_fi = 0,2 | 0,5 | 0,7 ; ostatnia pozycja – słup eksponowany z jednej strony (μ_fi = 0,7)
const FIRE_COL = {
  R30: [[[200, 25]], [[200, 25]], [[200, 32], [300, 27]], [155, 25]],
  R60: [[[200, 25]], [[200, 36], [300, 31]], [[250, 46], [350, 40]], [155, 25]],
  R90: [[[200, 31], [300, 25]], [[300, 45], [400, 38]], [[350, 53], [450, 40, 1]], [155, 25]],
  R120: [[[250, 40], [350, 35]], [[350, 45, 1], [450, 40, 1]], [[350, 57, 1], [450, 51, 1]], [175, 35]],
  R180: [[[350, 45, 1]], [[350, 63, 1]], [[450, 70, 1]], [230, 55]],
  R240: [[[350, 61, 1]], [[450, 75, 1]], [], [295, 70]],
};
const FIRE_MIN = { R30: 30, R60: 60, R90: 90, R120: 120, R180: 180, R240: 240 };

// schematy podparcia słupa (rys. 5.7) – w każdym kierunku osobno
const SCH = {
  pp: { name: 'przegub – przegub (układ usztywniony)', short: 'przegub–przegub', braced: true, beta: 1.0, fig: 'a' },
  cant: { name: 'wspornik – utwierdzenie u dołu, góra swobodna', short: 'wspornik', braced: false, beta: 2.0, fig: 'b' },
  fp: { name: 'utwierdzenie u dołu – przegub u góry (usztywniony)', short: 'utwierdzenie–przegub', braced: true, beta: 0.7, fig: 'c' },
  ff: { name: 'utwierdzenie – utwierdzenie (usztywniony)', short: 'utwierdzenie–utwierdzenie', braced: true, beta: 0.5, fig: 'd' },
  ffs: { name: 'utwierdzenie – utwierdzenie przesuwne (nieusztywniony)', short: 'utwierdzenie–przesuwne', braced: false, beta: 1.0, fig: 'e' },
};
const DIRS = ['y', 'z'];
const SHAPES = { rect: 'prostokątny b × h', circ: 'okrągły ⌀D', ring: 'pierścieniowy ⌀D × t (rura)', T: 'teowy (T)', L: 'kątowy (L)' };

/* --------------------------------------------------------------- pomocnicze */
const area = d => Math.PI * d * d / 4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, def) => {
  if (typeof v === 'number') return isFinite(v) ? v : def;
  if (v === null || v === undefined || v === '') return def;
  const x = parseFloat(String(v).replace(',', '.').replace(/\s/g, ''));
  return isFinite(x) ? x : def;
};
const optNum = v => (v === '' || v === null || v === undefined) ? '' : num(v, '');
const interp = (tab, x) => {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) {
    const [x0, y0] = tab[i - 1], [x1, y1] = tab[i];
    return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return tab[tab.length - 1][1];
};
const ceilTo = (v, s) => Math.ceil(v / s - 1e-9) * s;
const floorTo = (v, s) => Math.floor(v / s + 1e-9) * s;
const massPerM = d => 0.00617 * d * d;          // kg/m
const mandrelMin = d => (d <= 16 ? 4 : 7) * d;  // tab. 8.1N
const NPT = 40;                                  // liczba odcinków na wysokości słupa
const XI = Array.from({ length: NPT + 1 }, (_, i) => i / NPT);

/* ---------------------------------------------------------------- stan */
function newItem(kind, o) {
  return Object.assign({ kind, name: '', cat: 'B', alt: 'low', N: 0, eh: 0, eb: 0, Hh: 0, Hb: 0, qh: 0, qb: 0, Myt: 0, Myb: 0, Mzt: 0, Mzb: 0, pm: kind === 'wind', off: false, p0: 0.7, p1: 0.5, p2: 0.3,
    lt: '', dir: 'y', grp: '', z1: '', z2: '', q1: 0, q2: 0, tri: 'up', qm: 0, zw: '', C: 0, zC: '', dT: 0 }, o || {});
}
function newRow(o) { return Object.assign({ name: '', N: 0, Myt: 0, Myb: 0, Mzt: 0, Mzb: 0, Vy: '', Vz: '', off: false }, o || {}); }
function defaultState() {
  return {
    meta: { name: 'Słup S-1', author: '', note: '', ticks: {}, repMode: 'full' },
    geom: { shape: 'rect', b: 400, h: 400, D: 400, L: 3.5, tee: { bf: 700, hf: 200, bw: 300, h: 600 }, ang: { b: 600, h: 600, tb: 250, th: 250 }, pipe: { D: 600, t: 150 } },
    buck: {
      same: true,
      y: { sch: 'pp', mode: 'auto', beta: 1.0, l0: '', k1: 0.1, k2: 0.1 },
      z: { sch: 'pp', mode: 'auto', beta: 1.0, l0: '', k1: 0.1, k2: 0.1 },
    },
    mat: { concrete: 'C30/37', steel: 'B500SPn', steelW: 'B500A', dg: 16, diag: 'parab' },
    env: { exp: 'XC1', expF: '-', expA: '-', life: 50, scSel: 'auto', qc: false, scRed: false, dcdev: 10, dcg: 0, dcst: 0, dcadd: 0, cnomSel: 'auto', cnomVal: 30, cf: { top: 'auto', bot: 'auto', lft: 'auto', rgt: 'auto' } },
    loads: {
      mode: 'cases', sw: true, comb: '610ab', gG: 1.35, gGinf: 1.0, gQ: 1.5, xi: 0.85,
      items: [], groups: [],
      direct: [],
      rqp: 0.6, rk: 0.74,
    },
    sec2: { method: 'nc', imp: 'theta', ei: '', c: '10', creep: 'calc', nsVar: 'full', V2: true, biax: '539', e0: true },
    sls: { RH: 50, t0: 28, cem: 'N', phiSel: 'auto', phi: 2.0, check: true },
    reb: { nb: 3, nh: 3, dc: 16, dm: 16, nc: 8, nci: 0, dci: 0, sMax: 200, set: false, pf: false, fc: null, edge: {}, sameD: true, vibOn: false, vib: 50 },
    stir: { d: 'auto', s: 'auto', pins: 'auto', hookA: 135, kind: 'pins', rk: 'hoop', man: false, pcs: [], pinD: '', pinHook: '', ext: 'auto', pinExt: 'auto', alt: true, b350: true },
    det: { base: 'found', top: 'cont', hTop: 300, hF: 800, cF: 50, lap: '100', sigma: 'fyd', Lmax: 12, kicker: 0, dTop: 0, dSt: 0 },
    fire: { R: '-', side: 'more', eta: 0.7, muSel: 'auto', mu: 0.7, l0fiK: 0.7 },
    coef: { gc: 1.4, gs: 1.15, gcE: 1.2, acc: 1.0, act: 1.0, k1: 0.6, k2: 0.45, k3: 0.8, phiMin: 12, eMaxFi: 0.15 },
  };
}
// przykład (wczytywany na życzenie): słup 350×350 mm, l = 4,2 m, obciążenia stałe, użytkowe i wiatr, 8⌀20 (po 3 pręty na boku – pręty środkowe utrzymane szpilkami przy boku ≥ 350 mm)
function exampleState() {
  const S = defaultState();
  S.meta.name = 'Słup S-1 (przykład)';
  S.geom.b = 350; S.geom.h = 350; S.geom.L = 4.2;
  S.loads.items = [
    newItem('perm', { name: 'Obciążenia stałe ze stropów', N: 720, Myt: 18, Myb: 9, Mzt: 6, Mzb: -4 }),
    newItem('imp', { name: 'Użytkowe – biura', cat: 'B', N: 260, Myt: 9, Myb: 4, Mzt: 3, Mzb: -2 }),
    newItem('wind', { name: 'Wiatr na ścianę zewnętrzną', qb: 1.6, pm: true }),
  ];
  S.loads.direct = [newRow({ name: 'Kombinacja 1', N: 1250, Myt: 45, Myb: 20, Mzt: 10, Mzb: -6 })];
  S.reb = Object.assign(S.reb, { nb: 3, nh: 3, dc: 20, dm: 20, set: true });   // 8⌀20 – po 3 pręty na boku, środkowe utrzymane szpilkami (bok ≥ 350 mm)
  return S;
}
function psiOf(it) {
  if (it.kind === 'imp') return PSI[it.cat] || PSI.B;
  if (it.kind === 'temp') return PSI.T;
  if (it.kind === 'snow') return it.alt === 'high' ? PSI.SH : PSI.S;
  if (it.kind === 'wind') return PSI.W;
  return { name: 'Inne (ψ podane)', p0: clamp(num(it.p0, 0.7), 0, 1), p1: clamp(num(it.p1, 0.5), 0, 1), p2: clamp(num(it.p2, 0.3), 0, 1) };
}
const ITEM_NUM = ['N', 'eh', 'eb', 'Hh', 'Hb', 'qh', 'qb', 'Myt', 'Myb', 'Mzt', 'Mzb', 'p0', 'p1', 'p2'];
// rodzaj obciążenia pozycji ze starszego projektu (bez pola lt) – z zawartości
function ltInfer(o) {
  if (o.kind === 'temp') return 'T';
  const nz = k => Math.abs(num(o[k], 0)) > 0;
  const hN = nz('N') || nz('eh') || nz('eb'), hM = ['Myt', 'Myb', 'Mzt', 'Mzb'].some(nz), hH = nz('Hh') || nz('Hb'), hQ = nz('qh') || nz('qb');
  const n = [hN, hM, hH, hQ].filter(Boolean).length;
  if (n !== 1) return 'F';
  if (hN) return 'N';
  if (hH && !(nz('Hh') && nz('Hb'))) { o.dir = nz('Hb') ? 'z' : 'y'; return 'H'; }
  if (hQ && !(nz('qh') && nz('qb'))) { o.dir = nz('qb') ? 'z' : 'y'; o.q1 = o.q2 = num(nz('qb') ? o.qb : o.qh, 0); o.qh = 0; o.qb = 0; o.z1 = ''; o.z2 = ''; return 'q'; }
  return 'F';
}
const LT_KEEP = { N: ['N', 'eh', 'eb'], H: ['Hh', 'Hb'], q: [], tr: [], tri: [], M: [], T: [], F: ['N', 'eh', 'eb', 'Hh', 'Hb', 'qh', 'qb', 'Myt', 'Myb', 'Mzt', 'Mzb'] };
function normItem(it) {
  const o = newItem((it && it.kind) || 'imp', it);
  if (!(o.kind === 'perm' || VAR_KINDS[o.kind])) o.kind = 'imp';
  ITEM_NUM.forEach(k => o[k] = num(o[k], 0));
  ['q1', 'q2', 'qm', 'C', 'dT'].forEach(k => o[k] = num(o[k], 0));
  o.zN = optNum(o.zN); o.zH = optNum(o.zH);                  // wysokość przyłożenia siły pionowej / poziomej [m] od podstawy ('' – głowica)
  o.z1 = optNum(o.z1); o.z2 = optNum(o.z2); o.zw = optNum(o.zw); o.zC = optNum(o.zC);   // odcinek obciążenia rozłożonego, wierzchołek trójkąta, wysokość momentu [m]
  o.dir = o.dir === 'z' ? 'z' : 'y';
  o.tri = ['up', 'down', 'mid', 'apex'].includes(o.tri) ? o.tri : 'up';
  o.lt = LOAD_TYPES.includes(o.lt) ? o.lt : ltInfer(o);
  if (o.lt === 'T') o.kind = 'temp'; else if (o.kind === 'temp') o.kind = 'other';
  // tylko składowe właściwe dla rodzaju obciążenia (pozostałe zerowane)
  const keep = LT_KEEP[o.lt];
  ['N', 'eh', 'eb', 'Hh', 'Hb', 'qh', 'qb', 'Myt', 'Myb', 'Mzt', 'Mzb'].forEach(k => { if (!keep.includes(k)) o[k] = 0; });
  if (o.lt === 'H') { if (o.dir === 'y') o.Hb = 0; else o.Hh = 0; }
  if (!['q', 'tr', 'tri'].includes(o.lt)) { o.q1 = 0; o.q2 = 0; o.qm = 0; }
  if (o.lt !== 'M') o.C = 0;
  if (o.lt !== 'T') o.dT = 0;
  if (o.lt !== 'N' && o.lt !== 'F') o.zN = '';
  if (o.lt !== 'H' && o.lt !== 'F') o.zH = '';
  o.grp = String(o.grp || '');
  o.name = String(o.name || ''); o.pm = !!o.pm; o.off = !!o.off;
  if (!PSI[o.cat] || ['S', 'SH', 'W', 'T'].includes(o.cat)) o.cat = 'B';
  return o;
}
// grupa obciążeń (jak BelkaŻB 2.17–2.18): obciążenia zmienne jednej grupy działają razem – jedno oddziaływanie (wszystkie albo żadne,
// jeden współczynnik); rodzaj, kategoria, ψ i dwukierunkowość (±) – z grupy. Grupa stała: sep – osobne źródło (γ_G,sup / γ_G,inf niezależnie
// od pozostałych obciążeń stałych, PN-EN 1990 tabl. A1.2(B) uw. 3)
function normGroup(g, i) {
  g = g || {};
  const kind = g.kind === 'perm' || VAR_KINDS[g.kind] ? g.kind : 'imp';
  return { id: String(g.id || ('g' + (i + 1))), name: String(g.name || ''), kind, cat: PSI[g.cat] && !['S', 'SH', 'W', 'T'].includes(g.cat) ? g.cat : 'B', alt: g.alt === 'high' ? 'high' : 'low',
    p0: clamp(num(g.p0, 0.7), 0, 1), p1: clamp(num(g.p1, 0.5), 0, 1), p2: clamp(num(g.p2, 0.3), 0, 1), sep: kind === 'perm' && g.sep === true, pm: kind !== 'perm' && (g.pm === undefined ? kind === 'wind' : g.pm === true) };
}
// czy obciążenie pasuje do grupy (stałe – grupa stała; zmienne – grupa zmienna; temperatura – tylko grupa „temperatura” i odwrotnie)
function grpFits(g, it) { return !!g && (g.kind === 'perm' ? it.kind === 'perm' : it.kind !== 'perm' && ((g.kind === 'temp') === (it.lt === 'T'))); }
function grpLabel(g) { return g ? (g.name ? (g.name.length <= 3 ? `gr. ${g.name}` : g.name) : 'grupa') : ''; }
function normRow(r) {
  const o = newRow(r);
  ['N', 'Myt', 'Myb', 'Mzt', 'Mzb'].forEach(k => o[k] = num(o[k], 0));
  o.Vy = optNum(o.Vy); o.Vz = optNum(o.Vz); o.name = String(o.name || ''); o.off = !!o.off;
  return o;
}
function mergeDef(d, s) {
  for (const k in d) {
    if (s[k] === undefined || s[k] === null) s[k] = JSON.parse(JSON.stringify(d[k]));
    else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) { if (typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = JSON.parse(JSON.stringify(d[k])); else mergeDef(d[k], s[k]); }
  }
}
function normalize(S0) {
  const D = defaultState();
  const S = JSON.parse(JSON.stringify(S0 || {}));
  mergeDef(D, S);
  const G = S.geom;
  if (!SHAPES[G.shape]) G.shape = 'rect';
  G.b = num(G.b, 400); G.h = num(G.h, 400); G.D = num(G.D, 400); G.L = num(G.L, 3.5);
  ['tee', 'ang', 'pipe'].forEach(k => Object.keys(D.geom[k]).forEach(q => { G[k][q] = num(G[k][q], D.geom[k][q]); }));
  ['y', 'z'].forEach(d => {
    const q = S.buck[d];
    if (!SCH[q.sch]) q.sch = 'pp';
    if (!['auto', 'beta', 'k', 'l0'].includes(q.mode)) q.mode = 'auto';
    q.beta = num(q.beta, 1); q.l0 = optNum(q.l0); q.k1 = Math.max(0, num(q.k1, 0.1)); q.k2 = Math.max(0, num(q.k2, 0.1));
  });
  S.buck.same = S.buck.same !== false;
  if (S.buck.same) S.buck.z = JSON.parse(JSON.stringify(S.buck.y));
  if (!CONCRETE[S.mat.concrete]) S.mat.concrete = 'C30/37';
  if (!STEEL[S.mat.steel]) S.mat.steel = 'B500SPn';
  if (!STEEL[S.mat.steelW]) S.mat.steelW = 'B500A';
  S.mat.dg = num(S.mat.dg, 16); S.mat.diag = S.mat.diag === 'rect' ? 'rect' : 'parab';
  // klasa betonu „Auto” (jak BelkaŻB 2.10.0): minimalna dla ekspozycji, wyższa – gdy wymaga jej dobór (cDes); blokada klasy (lockC)
  S.mat.autoC = S.mat.autoC === true; S.mat.lockC = S.mat.lockC === true && !S.mat.autoC; S.mat.cDes = CONCRETE[S.mat.cDes] ? S.mat.cDes : '';
  if (S.mat.autoC) { let c = minClsOf(S); if (S.mat.cDes && classIdx(S.mat.cDes) > classIdx(c)) c = S.mat.cDes; S.mat.concrete = c; }
  // kruszywo „Auto”: największa frakcja dopuszczona prześwitem prętów (8.2(2)); rozmieszczenie prętów – dla d_g = 8 mm
  S.mat.dgAuto = S.mat.dgAuto === true; if (S.mat.dgAuto) S.mat.dg = 8;
  // zmienny przekrój na wysokości (odcinki z0–z1 [m] o innym przekroju: b × h albo ⌀D)
  { const G = S.geom; G.parts = Array.isArray(G.parts) ? G.parts.map(p => ({ z0: Math.max(0, num(p.z0, 0)), z1: num(p.z1, 0), b: num(p.b, G.b), h: num(p.h, G.h), D: num(p.D, G.D) })).filter(p => p.z1 > p.z0 + 1e-6).slice(0, 6) : []; }
  ['life', 'dcdev', 'dcg', 'dcst', 'dcadd', 'cnomVal'].forEach(k => S.env[k] = num(S.env[k], D.env[k]));
  { const cf0 = S.env.cf && typeof S.env.cf === 'object' ? S.env.cf : {}; S.env.cf = {}; ['top', 'bot', 'lft', 'rgt'].forEach(k => { const v = cf0[k]; S.env.cf[k] = v === undefined || v === null || v === '' || v === 'auto' || !isFinite(+v) ? 'auto' : Math.max(0, +v); }); }
  const Lo = S.loads;
  Lo.mode = Lo.mode === 'direct' ? 'direct' : 'cases';
  Lo.items = (Array.isArray(Lo.items) ? Lo.items : []).map(normItem);
  { const seen = new Set();
    Lo.groups = (Array.isArray(Lo.groups) ? Lo.groups : []).map(normGroup).filter(g => { if (seen.has(g.id)) return false; seen.add(g.id); return true; }); }
  { const gById = {}; Lo.groups.forEach(g => { gById[g.id] = g; });
    Lo.items.forEach(it => { if (!it.grp) return; const g = gById[it.grp]; if (!grpFits(g, it)) { it.grp = ''; return; }
      if (g.kind !== 'perm') Object.assign(it, { kind: g.kind, cat: g.cat, alt: g.alt, p0: g.p0, p1: g.p1, p2: g.p2, pm: g.pm }); }); }
  Lo.direct = (Array.isArray(Lo.direct) ? Lo.direct : []).map(normRow);
  ['gG', 'gGinf', 'gQ', 'xi', 'rqp', 'rk'].forEach(k => Lo[k] = num(Lo[k], D.loads[k]));
  Lo.comb = Lo.comb === '610' ? '610' : '610ab'; Lo.sw = Lo.sw !== false;
  const R2 = S.sec2;
  if (!['nc', 'ns', 'gen'].includes(R2.method)) R2.method = 'nc';
  if (!['theta', 'l400', 'manual'].includes(R2.imp)) R2.imp = 'theta';
  R2.ei = optNum(R2.ei);
  if (!['8', '9.87', '10', '12'].includes(String(R2.c))) R2.c = '10'; R2.c = String(R2.c);
  if (!['calc', 'ignore'].includes(R2.creep)) R2.creep = 'calc';
  R2.nsVar = R2.nsVar === 'simple' ? 'simple' : 'full'; R2.V2 = R2.V2 !== false; R2.e0 = R2.e0 !== false;
  R2.biax = ['539', 'fiber'].includes(R2.biax) ? R2.biax : '539';
  ['RH', 't0', 'phi'].forEach(k => S.sls[k] = num(S.sls[k], D.sls[k]));
  if (!['auto', 'manual', 'off'].includes(S.sls.phiSel)) S.sls.phiSel = 'auto';
  const rb = S.reb;
  rb.nb = clamp(Math.round(num(rb.nb, 3)), 2, 16); rb.nh = clamp(Math.round(num(rb.nh, 3)), 2, 16); rb.nc = clamp(Math.round(num(rb.nc, 8)), 4, 40);
  rb.dc = num(rb.dc, 16); rb.dm = num(rb.dm, rb.dc); rb.set = rb.set !== false;
  rb.nci = clamp(Math.round(num(rb.nci, 0)), 0, 40); if (rb.nci > 0 && rb.nci < 4) rb.nci = 4;
  rb.sMax = Math.max(0, num(rb.sMax, 200));
  rb.dci = num(rb.dci, 0); rb.sameD = rb.sameD !== false; rb.vibOn = rb.vibOn === true; rb.vib = clamp(num(rb.vib, 50), 20, 90);
  // zbrojenie zadane osobno dla każdego boku prostokąta (pf) – liczba prętów pośrednich i ich średnica
  rb.pf = !!rb.pf;
  const fc0 = rb.fc && typeof rb.fc === 'object' ? rb.fc : {};
  rb.fc = {}; FACES.forEach(k => { const f = fc0[k] || {}, n0 = k === 'top' || k === 'bot' ? rb.nb - 2 : rb.nh - 2, o = { n: clamp(Math.round(num(f.n, n0)), 0, 14), d: num(f.d, rb.dm) };
    // druga grupa prętów pośrednich innej średnicy (n2 × ⌀d2), rozmieszczenie warstwy 1, warstwa 2 (pręty wewnątrz, przy boku)
    if (num(f.n2, 0) > 0) { o.n2 = clamp(Math.round(num(f.n2, 1)), 1, 14); o.d2 = num(f.d2, o.d); }
    if (f.place === 'corner' || f.place === 'man') { o.place = f.place; o.xs = typeof f.xs === 'string' ? f.xs : ''; }
    const q = f.L2; if (q && num(q.n, 0) > 0) o.L2 = { n: clamp(Math.round(num(q.n, 2)), 1, 14), d: num(q.d, o.d), place: q.place === 'even' ? 'even' : 'pair', gap: q.gap === '' || q.gap === undefined || q.gap === null ? '' : Math.max(0, num(q.gap, 0)) };
    rb.fc[k] = o; });
  const ed0 = rb.edge && typeof rb.edge === 'object' ? rb.edge : {};
  rb.edge = {}; Object.keys(ed0).forEach(k => { const e = ed0[k] || {}; if (!/^\d+$/.test(k)) return; const o = {}; if (e.n !== undefined && e.n !== 'auto' && e.n !== '') o.n = clamp(Math.round(num(e.n, 0)), 0, 20); if (e.d) o.d = num(e.d, rb.dm); if (Object.keys(o).length) rb.edge[k] = o; });
  const st = S.stir;
  st.d = st.d === 'auto' ? 'auto' : num(st.d, 8); st.s = st.s === 'auto' || st.s === '' ? 'auto' : num(st.s, 200);
  if (!['auto', 'all', 'none'].includes(st.pins)) st.pins = 'auto';
  if (!STIR_KIND[st.kind]) st.kind = 'pins';
  st.rk = st.rk === 'spiral' ? 'spiral' : 'hoop';
  st.man = !!st.man;
  st.pcs = Array.isArray(st.pcs) ? st.pcs.filter(p => p && ['pin', 'inner', 'diamond'].includes(p.t)).map(p => { const o = { t: p.t }; if (p.t === 'diamond') { if (Array.isArray(p.a) && p.a.length === 4) o.a = p.a.map(String); } else { o.a = String(p.a || ''); if (p.t === 'inner') o.b = String(p.b || ''); } o.d = p.d && +p.d > 0 ? +p.d : ''; o.hk = PIN_HOOK[p.hk] !== undefined ? p.hk : ''; return o; }) : [];
  st.pinD = st.pinD && +st.pinD > 0 ? +st.pinD : '';
  st.alt = st.alt !== false;     // pręty narożne i co drugi pręt pośredni utrzymane (zasada konstrukcyjna)
  st.b350 = st.b350 !== false;   // przy boku ≥ 350 mm pręt pośredni utrzymany – strzemiona min. trzycięte (zasada konstrukcyjna)
  st.pinHook = PIN_HOOK[st.pinHook] !== undefined ? st.pinHook : '';
  st.hookA = num(st.hookA, 135) === 90 ? 90 : 135;
  const optA = v => (v === 'auto' || v === '' || v === null || v === undefined || !isFinite(+v)) ? 'auto' : Math.max(0, +v);
  st.sRed = optA(st.sRed); st.zB = optA(st.zB); st.zT = optA(st.zT); st.ext = optA(st.ext); st.pinExt = optA(st.pinExt);
  const dt = S.det;
  dt.base = dt.base === 'col' ? 'col' : 'found'; dt.top = dt.top === 'anch' ? 'anch' : 'cont';
  ['hTop', 'hF', 'cF', 'Lmax', 'kicker'].forEach(k => dt[k] = num(dt[k], D.det[k]));
  if (!['50', '100'].includes(String(dt.lap))) dt.lap = '100'; dt.lap = String(dt.lap);
  dt.sigma = dt.sigma === 'actual' ? 'actual' : 'fyd';
  dt.l0Man = (dt.l0Man === 'auto' || dt.l0Man === '' || dt.l0Man == null || !isFinite(+dt.l0Man)) ? 'auto' : Math.max(0, +dt.l0Man);
  dt.crank = dt.crank === 'off' ? 'off' : 'auto';
  // przedłużenie (+) / skrócenie (−) wypustu prętów nad stropem (dTop) i prętów startowych nad fundamentem (dSt) – okno „Wymiary pręta”
  ['dTop', 'dSt'].forEach(k => { dt[k] = clamp(Math.round(num(dt[k], 0)), -5000, 5000); });
  S.upSec = S.upSec && typeof S.upSec === 'object' ? { shape: S.upSec.shape === 'circ' ? 'circ' : S.upSec.shape === 'rect' ? 'rect' : 'other', b: num(S.upSec.b, 0), h: num(S.upSec.h, 0), D: num(S.upSec.D, 0), name: String(S.upSec.name || '') } : null;
  ['legTop', 'footF', 'inF', 'bF', 'bTop'].forEach(k => { dt[k] = (dt[k] === 'auto' || dt[k] === '' || dt[k] == null || !isFinite(+dt[k])) ? 'auto' : Math.max(0, +dt[k]); });
  // osie konstrukcyjne (oznaczenia osi przechodzących przez środek słupa) i kota wysokościowa podstawy słupa [m n.p.m.] (jak w BelkaŻB 2.12–2.13)
  { const a0 = S.axes && typeof S.axes === 'object' ? S.axes : {}, t = (v, d) => String(v == null ? d : v).trim().slice(0, 8);
    S.axes = { on: a0.on === true, sec: a0.sec !== false, h: t(a0.h, 'A'), b: t(a0.b, '1') }; }
  { const l0 = S.lev && typeof S.lev === 'object' ? S.lev : {}, lv = v => (v === '' || v == null || !isFinite(+v) || Math.abs(+v) > 9000 ? '' : Math.round(+v * 1000) / 1000);
    S.lev = { on: l0.on !== false, base: lv(l0.base), zero: lv(l0.zero) }; }
  S.above = Array.isArray(S.above) ? S.above.filter(q => q && isFinite(+q.N)).map(q => ({ kind: q.kind === 'perm' || VAR_KINDS[q.kind] ? q.kind : 'perm', cat: q.cat || 'B', alt: q.alt || 'low', name: String(q.name || ''), N: +q.N, pm: !!q.pm, p0: q.p0, p1: q.p1, p2: q.p2, from: q.from || '' })) : [];
  const F = S.fire;
  if (!FIRE_COL[F.R]) F.R = '-';
  F.side = F.side === 'one' ? 'one' : 'more';
  F.eta = clamp(num(F.eta, 0.7), 0.1, 1); F.mu = clamp(num(F.mu, 0.7), 0.05, 1); F.muSel = F.muSel === 'manual' ? 'manual' : 'auto'; F.l0fiK = clamp(num(F.l0fiK, 0.7), 0.3, 2);
  Object.keys(D.coef).forEach(k => S.coef[k] = num(S.coef[k], D.coef[k]));
  S.meta.ticks = S.meta.ticks && typeof S.meta.ticks === 'object' ? S.meta.ticks : {};
  return S;
}

/* -------------------------------------------------------------- materiały */
function materials(S) {
  const c = CONCRETE[S.mat.concrete] || CONCRETE['C30/37'];
  const st = STEEL[S.mat.steel] || STEEL.B500SPn;
  const sw = STEEL[S.mat.steelW] || STEEL.B500A;
  const k = S.coef;
  st.short = st.name.split(' – ')[0].replace(' (EPSTAL)', ''); sw.short = sw.name.split(' – ')[0].replace(' (EPSTAL)', '');
  const m = { c, st, sw, fck: c.fck, fcm: c.fck + 8, fctm: c.fctm, fctk05: c.fctk05, Ecm: c.Ecm * 1000, gc: k.gc, gs: k.gs, gcE: k.gcE, acc: k.acc, act: k.act };
  m.fcd = k.acc * c.fck / k.gc;
  m.fctd = k.act * c.fctk05 / k.gc;
  m.fctdBond = k.act * Math.min(c.fctk05, CONCRETE['C60/75'].fctk05) / k.gc;
  m.lambda = c.fck <= 50 ? 0.8 : 0.8 - (c.fck - 50) / 400;
  m.eta = c.fck <= 50 ? 1.0 : 1.0 - (c.fck - 50) / 200;
  m.ec1 = c.ec1 / 1000; m.ecu1 = c.ecu1 / 1000;
  m.ec2 = c.ec2 / 1000; m.ecu2 = c.ecu2 / 1000; m.npar = c.n; m.ec3 = c.ec3 / 1000; m.ecu3 = c.ecu3 / 1000;
  m.diag = S.mat.diag === 'rect' ? 'rect' : 'parab';
  if (m.diag === 'rect') { m.ec = m.ec3; m.ecu = m.ecu3; } else { m.ec = m.ec2; m.ecu = m.ecu2; }
  m.Es = 200000; m.fyk = st.fyk; m.fyd = st.fyk / k.gs; m.eyd = m.fyd / m.Es;
  m.euk = st.euk / 100; m.eud = 0.9 * m.euk;
  m.fywk = sw.fyk; m.fywd = sw.fyk / k.gs;
  m.Ecd = m.Ecm / k.gcE;
  m.nu1 = 0.6 * (1 - c.fck / 250);
  return m;
}

/* -------------------------------------------------------------- geometria */
// pole odcinka koła o promieniu R leżącego powyżej prostej w głębokości y (0 ≤ y ≤ 2R)
function circSeg(R, y) { y = clamp(y, 0, 2 * R); const t = R - y; return R * R * Math.acos(clamp(t / R, -1, 1)) - t * Math.sqrt(Math.max(0, 2 * R * y - y * y)); }
// prostokąty składowe przekroju (bez nakładania), obrysy strzemion i obrys przekroju (T, L, prostokąt)
function shapeRects(G) {
  if (G.shape === 'T') {
    const q = G.tee, bf = q.bf, hf = q.hf, bw = q.bw, h = q.h, xl = (bf - bw) / 2, xr = xl + bw;
    return { b: bf, h, rects: [{ x0: 0, y0: 0, x1: bf, y1: hf }, { x0: xl, y0: hf, x1: xr, y1: h }],
      ties: [{ x0: 0, y0: 0, x1: bf, y1: hf, name: 'półka' }, { x0: xl, y0: 0, x1: xr, y1: h, name: 'środnik' }],
      outline: [[0, 0], [bf, 0], [bf, hf], [xr, hf], [xr, h], [xl, h], [xl, hf], [0, hf]], tmin: Math.min(bw, hf) };
  }
  if (G.shape === 'L') {
    const q = G.ang, b = q.b, h = q.h, tb = q.tb, th = q.th;
    return { b, h, rects: [{ x0: 0, y0: 0, x1: th, y1: h - tb }, { x0: 0, y0: h - tb, x1: b, y1: h }],
      ties: [{ x0: 0, y0: 0, x1: th, y1: h, name: 'ramię pionowe' }, { x0: 0, y0: h - tb, x1: b, y1: h, name: 'ramię poziome' }],
      outline: [[0, 0], [th, 0], [th, h - tb], [b, h - tb], [b, h], [0, h]], tmin: Math.min(tb, th) };
  }
  return { b: G.b, h: G.h, rects: [{ x0: 0, y0: 0, x1: G.b, y1: G.h }], ties: [{ x0: 0, y0: 0, x1: G.b, y1: G.h, name: '' }],
    outline: [[0, 0], [G.b, 0], [G.b, G.h], [0, G.h]], tmin: Math.min(G.b, G.h) };
}
// paski przekroju w kierunku zginania: {y0, y1, b (szerokość łączna), segs: [[xL, xR], …] – położenie w poprzek}
function partsOf(g, dir) {
  if (g.round) {
    const n = g.ring ? 64 : 48, R = g.D / 2, Ri = g.ring ? g.Di / 2 : 0, out = [];
    for (let i = 0; i < n; i++) {
      const y0 = g.D * i / n, y1 = g.D * (i + 1) / n, dy = y1 - y0;
      const wo = (circSeg(R, y1) - circSeg(R, y0)) / dy;
      const wi = Ri > 0 ? (circSeg(Ri, y1 - (R - Ri)) - circSeg(Ri, y0 - (R - Ri))) / dy : 0;
      out.push({ y0, y1, b: wo - wi, segs: wi > 1e-9 ? [[R - wo / 2, R - wi / 2], [R + wi / 2, R + wo / 2]] : [[R - wo / 2, R + wo / 2]] });
    }
    return out;
  }
  const rs = g.rects.map(r => dir === 'y' ? r : { x0: r.y0, x1: r.y1, y0: r.x0, y1: r.x1 });
  const ys = [...new Set(rs.flatMap(r => [r.y0, r.y1]))].sort((a, b) => a - b), out = [];
  for (let i = 0; i < ys.length - 1; i++) {
    const ya = ys[i], yb = ys[i + 1], ym = (ya + yb) / 2;
    const sg = rs.filter(r => ym > r.y0 && ym < r.y1).map(r => [r.x0, r.x1]).sort((a, b) => a[0] - b[0]), mg = [];
    sg.forEach(q => { if (mg.length && Math.abs(mg[mg.length - 1][1] - q[0]) < 1e-6) mg[mg.length - 1][1] = q[1]; else mg.push(q.slice()); });
    if (mg.length) out.push({ y0: ya, y1: yb, b: mg.reduce((a, q) => a + q[1] - q[0], 0), segs: mg });
  }
  return out;
}
const distSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; const t = L2 > 0 ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L2, 0, 1) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function grossProps(parts) {
  let A = 0, S = 0, I0 = 0;
  parts.forEach(p => { const d = p.y1 - p.y0; A += p.b * d; S += p.b * (p.y1 * p.y1 - p.y0 * p.y0) / 2; I0 += p.b * (p.y1 ** 3 - p.y0 ** 3) / 3; });
  const yc = S / A; return { A, yc, I: I0 - A * yc * yc };
}
function areaBetween(parts, ya, yb) {
  let A = 0, Ay = 0;
  parts.forEach(p => { const a = Math.max(ya, p.y0), b = Math.min(yb, p.y1); if (b > a) { A += p.b * (b - a); Ay += p.b * (b * b - a * a) / 2; } });
  return { A, Ay };
}
function geomCalc(S, R) {
  const G = S.geom, sh = G.shape;
  const g = { shape: sh, circ: sh === 'circ', ring: sh === 'ring', isPoly: sh === 'T' || sh === 'L', L: G.L * 1000 };
  g.round = g.circ || g.ring;
  if (g.round) {
    g.D = g.ring ? G.pipe.D : G.D; g.b = g.h = g.D; g.xc = g.yc = g.D / 2;
    if (g.ring) { g.t = G.pipe.t; g.Di = g.D - 2 * g.t; if (!(g.t >= 80 && g.Di >= 100)) R.errors.push('Przekrój pierścieniowy: grubość ścianki t ≥ 80 mm i średnica otworu ≥ 100 mm.'); }
    const Di = g.ring ? g.Di : 0;
    g.Ac = area(g.D) - area(Di); g.Iy = g.Iz = Math.PI * (g.D ** 4 - Di ** 4) / 64; g.Iyz = 0;
    g.u = Math.PI * (g.D + Di); g.tmin = g.ring ? g.t : g.D;
    g.dmin = g.D;
  } else {
    const sr = shapeRects(G);
    Object.assign(g, { b: sr.b, h: sr.h, rects: sr.rects, ties: sr.ties, outline: sr.outline, tmin: sr.tmin });
    if (sh === 'T' && !(G.tee.bf > G.tee.bw && G.tee.hf > 0 && G.tee.hf < G.tee.h && G.tee.bw >= 150 && G.tee.hf >= 100)) R.errors.push('Przekrój teowy: b_f > b_w ≥ 150 mm, 100 mm ≤ h_f < h.');
    if (sh === 'L' && !(G.ang.th < G.ang.b && G.ang.tb < G.ang.h && G.ang.th >= 150 && G.ang.tb >= 150)) R.errors.push('Przekrój kątowy: grubości ramion t ≥ 150 mm i mniejsze od wymiarów b, h.');
    let A = 0, Sx = 0, Sy = 0;
    g.rects.forEach(r => { const a = (r.x1 - r.x0) * (r.y1 - r.y0); A += a; Sx += a * (r.x0 + r.x1) / 2; Sy += a * (r.y0 + r.y1) / 2; });
    g.Ac = A; g.xc = Sx / A; g.yc = Sy / A;
    let Iy = 0, Iz = 0, Iyz = 0;
    g.rects.forEach(r => { const w = r.x1 - r.x0, d = r.y1 - r.y0, a = w * d, dx = (r.x0 + r.x1) / 2 - g.xc, dy = (r.y0 + r.y1) / 2 - g.yc; Iy += w * d ** 3 / 12 + a * dy * dy; Iz += d * w ** 3 / 12 + a * dx * dx; Iyz += a * dx * dy; });
    g.Iy = Iy; g.Iz = Iz; g.Iyz = Iyz;
    g.u = g.outline.reduce((a, p, k) => { const q = g.outline[(k + 1) % g.outline.length]; return a + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
    g.dmin = g.isPoly ? g.tmin : Math.min(g.b, g.h);
    // narożniki wypukłe (wymagany pręt w każdym narożu – 9.5.2(4))
    const P = g.outline, n = P.length; let sa = 0; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n]; sa += a[0] * b[1] - b[0] * a[1]; }
    g.convex = P.filter((p, k) => { const a = P[(k + n - 1) % n], c = P[(k + 1) % n]; const cr = (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]); return cr * sa > 0; });
  }
  if (!(g.b >= 150 && g.h >= 150)) R.errors.push('Wymiary przekroju muszą być ≥ 150 mm.');
  if (!(g.L >= 500 && g.L <= 60000)) R.errors.push('Wysokość słupa L musi mieścić się w granicach 0,5 ÷ 60 m.');
  g.iy = Math.sqrt(g.Iy / g.Ac); g.iz = Math.sqrt(g.Iz / g.Ac);
  const Im = (g.Iy + g.Iz) / 2, Ir = Math.sqrt(((g.Iy - g.Iz) / 2) ** 2 + g.Iyz ** 2);
  g.I1 = Im + Ir; g.I2 = Im - Ir; g.iMin = Math.sqrt(g.I2 / g.Ac); g.alpha = 0.5 * Math.atan2(-2 * g.Iyz, g.Iy - g.Iz);
  g.h0 = 2 * g.Ac / g.u;
  g.heq = g.iy * Math.sqrt(12); g.beq = g.iz * Math.sqrt(12);
  g.selfW = 25e-6 * g.Ac;            // kN/m = N/mm
  g.dmax = Math.max(g.b, g.h);
  g.parts = { y: partsOf(g, 'y'), z: partsOf(g, 'z') };
  g.dir = {
    y: { depth: g.h, width: g.b, wmin: Math.min(...g.parts.y.map(p => p.b)), I: g.Iy, i: g.iy, eq: g.heq },
    z: { depth: g.b, width: g.h, wmin: Math.min(...g.parts.z.map(p => p.b)), I: g.Iz, i: g.iz, eq: g.beq },
  };
  g.wall = sh === 'rect' && g.dmax > 4 * Math.min(g.b, g.h);
  return g;
}

/* ---------------------------------------------------------------- otulina */
// minimalna klasa betonu dla klas ekspozycji (zał. E), nie niższa niż C20/25
function minClsOf(S) { let c0 = 'C20/25'; [S.env.exp, S.env.expF, S.env.expA].filter(e => e && e !== '-').forEach(e => { const c = MIN_CLASS[e]; if (c && classIdx(c) > classIdx(c0)) c0 = c; }); return c0; }
function coverCalc(S, m, dMain, dSw) {
  const env = S.env;
  const exp = EXP_COL[env.exp] !== undefined ? env.exp : 'XC1';
  let sc = 4; const mods = ['klasa wyjściowa S4'];
  if (+env.life >= 100) { sc += 2; mods.push('+2: projektowy okres użytkowania 100 lat'); }
  const thr = SC_STRENGTH[exp];
  const redPossible = !!(thr && classIdx(S.mat.concrete) >= classIdx(thr));
  if (redPossible && env.scRed) { sc -= 1; mods.push(`−1: klasa betonu ≥ ${thr} (tab. 4.3N, przyjęte przez projektanta)`); }
  else if (redPossible) mods.push(`możliwe −1: klasa betonu ≥ ${thr} (tab. 4.3N) – nieuwzględnione`);
  if (env.qc) { sc -= 1; mods.push('−1: zapewniona specjalna kontrola jakości'); }
  sc = clamp(sc, 1, 6);
  if (env.scSel && env.scSel !== 'auto') { sc = clamp(parseInt(String(env.scSel).replace('S', ''), 10) || 4, 1, 6); mods.push(`przyjęto ręcznie S${sc}`); }
  const cdur = CMIN_DUR[sc - 1][EXP_COL[exp]];
  const cdurRed = redPossible && !env.scRed && !(env.scSel && env.scSel !== 'auto') ? CMIN_DUR[clamp(sc - 1, 1, 6) - 1][EXP_COL[exp]] : null;
  const dg = S.mat.dg, add = dg > 32 ? 5 : 0;
  const cminb_sw = dSw + add, cminb_main = dMain + add;
  const cdurNet = cdur + env.dcg - env.dcst - env.dcadd;
  const cmin_sw = Math.max(cminb_sw, cdurNet, 10);
  const cmin_main = Math.max(cminb_main, cdurNet, 10);
  const dcdev = env.dcdev;
  const cnom_sw = cmin_sw + dcdev, cnom_main = cmin_main + dcdev;
  const req = Math.max(cnom_sw, cnom_main - dSw);
  const reqR = ceilTo(req, 5);
  const manual = env.cnomSel === 'manual';
  const cnom = manual ? Math.max(0, num(env.cnomVal, reqR)) : reqR;
  const exps = [exp]; if (env.expF && env.expF !== '-') exps.push(env.expF); if (env.expA && env.expA !== '-') exps.push(env.expA);
  let minCls = 'C12/15', minFrom = 'X0';
  exps.forEach(e => { const c = MIN_CLASS[e]; if (c && classIdx(c) > classIdx(minCls)) { minCls = c; minFrom = e; } });
  return { exp, exps, sc, mods, cdur, redPossible, scRed: !!env.scRed, cdurRed, thr, add, cminb_sw, cminb_main, cdurNet, cmin_sw, cmin_main, dcdev,
    cnom_sw, cnom_main, req, reqR, cnom, manual, dMain, dSw, minCls, minFrom, minOk: classIdx(S.mat.concrete) >= classIdx(minCls) };
}

/* --------------------------------------------------------- układ prętów */
const tieDiaAuto = dmax => TIE_DIAS.find(d => d >= Math.max(6, dmax / 4)) || 12;
// boki prostokąta: góra, dół (pręty wzdłuż b), lewy, prawy (pręty wzdłuż h)
const FACES = ['top', 'bot', 'lft', 'rgt'];
const FACE_N = { top: 'górny', bot: 'dolny', lft: 'lewy', rgt: 'prawy' };
// największa średnica prętów boku (pośrednie obu grup i warstwa 2)
const faceDias = f => Math.max(f.n ? f.d : 0, f.n2 ? f.d2 : 0, f.L2 && f.L2.n ? f.L2.d : 0);
// opis prętów boku: pośrednie (grupy średnic) i warstwa 2
function faceTxt(f) {
  if (!f) return '—';
  const cnt = {}; (f.dia || []).slice(1, -1).forEach(d => { cnt[d] = (cnt[d] || 0) + 1; });
  const mid = Object.keys(cnt).sort((a, b) => b - a).map(d => `${cnt[d]}⌀${d}`).join(' + ');
  return (mid || '—') + (f.L2 && f.L2.n ? `; warstwa 2: ${f.L2.n}⌀${f.L2.d}` : '');
}
function rectFaces(S) { const rb = S.reb; if (rb.pf && rb.fc) return rb.fc; const o = {}; FACES.forEach(k => { o[k] = { n: Math.max(0, (k === 'top' || k === 'bot' ? rb.nb : rb.nh) - 2), d: rb.dm }; }); return o; }
// największa średnica prętów podłużnych (strzemiona auto, otulina c_min,b)
function rebDmax(S) {
  const rb = S.reb, sh = S.geom.shape;
  if (sh === 'circ') return rb.dc;
  if (sh === 'ring') return Math.max(rb.dc, rb.nci ? (rb.dci || rb.dc) : 0);
  if (sh === 'rect') { if (!rb.pf) return Math.max(rb.dc, rb.dm); const F = rectFaces(S); return Math.max(rb.dc, ...FACES.map(k => faceDias(F[k]))); }
  return Math.max(rb.dc, rb.dm, ...Object.values(rb.edge || {}).map(e => e.d || 0));
}
function tieDia(S) { const dmax = rebDmax(S); return S.stir.d === 'auto' ? tieDiaAuto(dmax) : S.stir.d; }
// pręty utrzymane na boku (pos – położenia osi wzdłuż boku z prętami narożnymi na końcach, dia – średnice):
//  • opt.alt – pręty narożne i co drugi pręt: wzór symetryczny od obu naroży, żadne dwa sąsiednie pręty nieutrzymane
//    (np. 5 prętów na boku – 2 narożne i środkowy, 7 prętów – narożne, 3. i 5.);
//  • opt.n4 – bok ≥ 350 mm: co najmniej jeden pręt pośredni utrzymany (strzemiona co najmniej trzycięte; liczba – gdy > 1);
//    przy 3 prętach na boku – pręt środkowy, przy 4 prętach dobór daje 5 prętów i jedną szpilkę przy środkowym;
//  • 9.5.3(6): każdy pręt w świetle ≤ 150 mm od pręta utrzymanego – zachłannie, najmniej szpilek.
// Zasady n4 i alt – konstrukcyjne (praktyka projektowa, PN-B-03264); PN-EN 1992-1-1 wymaga tylko prętów narożnych i 150 mm.
function restrainFace(pos, dia, mode, pre, opt) {
  const n = pos.length, R = pre ? pre.slice() : new Array(n).fill(false); opt = opt || {};
  R[0] = R[n - 1] = true;
  if (mode === 'all') { R.fill(true); return R; }
  if (mode === 'none' || n <= 2) return R;
  const fillAlt = () => { for (let i = 1; i < n; i++) if (!R[i - 1] && !R[i]) R[i] = true; };
  if (opt.alt) {
    if (!R.slice(1, n - 1).some(Boolean)) for (let i = 1; i < n - 1; i++) if (Math.min(i, n - 1 - i) % 2 === 0) R[i] = true;
    fillAlt();
  }
  // n4 – liczba prętów pośrednich do utrzymania (true = 1); legs – ramiona innych strzemion przecinające bok (przekroje T, L)
  const need = opt.n4 === true ? 1 : +opt.n4 || 0;
  const near = t => { let j = -1; for (let i = 1; i < n - 1; i++) if (!R[i] && (j < 0 || Math.abs(pos[i] - t) < Math.abs(pos[j] - t) - 1e-6)) j = i; return j; };
  const lg = (opt.legs || []).filter(u => u > pos[0] + 1 && u < pos[n - 1] - 1);
  for (let k = 0; k < n && R.slice(1, n - 1).filter(Boolean).length < need; k++) {   // w środku największej przerwy między ramionami
    const u = [pos[0], pos[n - 1], ...lg, ...pos.filter((_, i) => R[i] && i > 0 && i < n - 1)].sort((a, b) => a - b); let gi = 0; for (let i = 1; i < u.length - 1; i++) if (u[i + 1] - u[i] > u[gi + 1] - u[gi]) gi = i;
    const j = near((u[gi] + u[gi + 1]) / 2); if (j > 0) R[j] = true; else break;
  }
  const clear = (i, j) => Math.abs(pos[j] - pos[i]) - (dia[i] + dia[j]) / 2;
  const covered = k => R.some((r, j) => r && clear(k, j) <= 150 + 1e-6);
  for (let guard = 0; guard < n; guard++) {
    let k = -1; for (let i = 1; i < n - 1; i++) if (!covered(i)) { k = i; break; }
    if (k < 0) break;
    let j = k; for (let t = k; t < n - 1; t++) if (clear(k, t) <= 150 + 1e-6) j = t;
    R[j] = true;
  }
  if (opt.alt) fillAlt();
  return R;
}
// boki z dwoma sąsiednimi prętami nieutrzymanymi (zasada „naroża i co drugi pręt”)
const altGap = rest => rest.some((r, j) => j > 0 && !r && !rest[j - 1]);
// opis zbrojenia podłużnego (raport, zestawienia)
function rebText(R) {
  const S = R.S, g = R.g, lay = R.lay, rb = S.reb;
  if (!lay.n) return '';
  if (g.circ) return `${lay.n}⌀${lay.dmax} równomiernie na obwodzie`;
  if (g.ring) return `${rb.nc}⌀${rb.dc} na obwodzie zewnętrznym${rb.nci ? ` i ${rb.nci}⌀${rb.dci || rb.dc} na obwodzie wewnętrznym` : ''}`;
  if (g.isPoly) { const nC = lay.bars.filter(q => q.corner).length, mid = lay.bars.filter(q => !q.corner), ds = [...new Set(mid.map(q => q.d))];
    return `${lay.n} prętów: ⌀${rb.dc} w narożach i przecięciach obrysów strzemion (${nC} szt.)` + (mid.length ? `, pośrednie ${ds.map(d => `${mid.filter(q => q.d === d).length}⌀${d}`).join(' + ')} na ścianach` + ((lay.edges || []).some(e => e.man) ? ' (liczba prętów zadana dla krawędzi)' : rb.sMax ? ` co ≤ ${rb.sMax} mm` : '') : ''); }
  const F = lay.faces, fs = FACES.map(k => F[k]);
  if (!lay.pf) return `${lay.n} prętów: narożne 4⌀${rb.dc}${lay.n > 4 ? `, pośrednie ⌀${rb.dm} (wzdłuż b: ${rb.nb} szt., wzdłuż h: ${rb.nh} szt. – z narożnymi)` : ''}`;
  return `${lay.n} prętów: narożne 4⌀${rb.dc}` + (fs.some(f => f.nm || f.L2) ? '; pośrednie – ' + fs.map(f => `bok ${FACE_N[f.k]} ${faceTxt(f)}`).join(', ') : '');
}
// ---- układ strzemion przekroju prostokątnego (jak w BelkaŻB 2.18 – rodzaj strzemion, spinki ręcznie): strzemię obwodowe +
// elementy utrzymujące pręty pośrednie: szpilki (haki owinięte wokół prętów), strzemiona wewnętrzne zamknięte (pary prętów),
// romb (pręty środkowe czterech boków). Automatycznie – pręty wymagane wg 9.5.3(6) (albo wszystkie / żadne) połączone wg rodzaju;
// ręcznie – lista elementów S.stir.pcs (klucze prętów: naroża cTL, cTR, cBL, cBR; pośrednie top1…, bot1…, lft1…, rgt1…),
// każdy z własną średnicą i hakami. Wynik: lay.pins (A, B – środki łuków haków), lay.inner, lay.diamond, lay.legs, lay.Asw.
const STIR_KIND = { pins: 'obwodowe + szpilki', inner: 'obwodowe + strzemiona wewnętrzne zamknięte', diamond: 'obwodowe + romb (pręty środkowe boków) + szpilki' };
const PIN_HOOK = { '': 'jak strzemion', '135': 'oba 135°', '90': 'oba 90°', mix: '135° + 90°' };
const pieceHooks = (S, hk) => { const h = hk || S.stir.pinHook || ''; const a = S.stir.hookA === 90 ? 90 : 135; return h === '135' ? [135, 135] : h === '90' ? [90, 90] : h === 'mix' ? [135, 90] : [a, a]; };
const pieceDia = (S, d, dt) => (d && +d > 0 ? +d : S.stir.pinD && +S.stir.pinD > 0 ? +S.stir.pinD : dt);
const faceGrp = k => (k === 'top' || k === 'bot' ? 'h' : k === 'lft' || k === 'rgt' ? 'b' : null);
const keyFace = key => (/^(top|bot|lft|rgt)\d+$/.exec(key || '') || [])[1] || null;
// elementy automatyczne z prętów utrzymywanych (b.rest) wg rodzaju strzemion
function autoPieces(S, lay) {
  const kind = S.stir.kind || 'pins', F = lay.faces, out = [], K = {};
  lay.bars.forEach(b => { K[b.key] = b; });
  const posOf = grp => {   // położenia szpilek w kierunku grp ('h' – pręty boków górnego / dolnego, wzdłuż x)
    const fa = grp === 'h' ? ['top', 'bot'] : ['lft', 'rgt'], P = [];
    fa.forEach(k => { const f = F[k]; for (let j = 1; j <= f.nm; j++) { const b = K[k + j]; if (!b || !b.rest) continue; const u = grp === 'h' ? b.x : b.y; const q = P.find(p => Math.abs(p.u - u) <= (p.d + b.d) / 2 + 5); if (q) continue; P.push({ u, d: b.d, key: b.key }); } });
    return P.sort((a, b) => a.u - b.u);
  };
  let dia = null;
  if (kind === 'diamond' && ['top', 'bot', 'lft', 'rgt'].every(k => F[k].nm > 0) && lay.bars.some(b => b.rest && keyFace(b.key))) {
    const mid = k => { const f = F[k], n = f.nm, j = n % 2 ? (n + 1) / 2 : n / 2; return k + j; };
    dia = ['top', 'rgt', 'bot', 'lft'].map(mid); out.push({ t: 'diamond', a: dia.slice() });
  }
  ['h', 'b'].forEach(grp => {
    let P = posOf(grp);
    if (dia) { const dk = grp === 'h' ? [dia[0], dia[2]] : [dia[1], dia[3]]; P = P.filter(p => !dk.some(k => { const b = K[k]; return b && Math.abs((grp === 'h' ? b.x : b.y) - p.u) <= b.d + 5; })); }
    if (kind === 'inner' && P.length >= 2) {
      const n = P.length; let i = 0, j = n - 1;
      if (n === 3) { out.push({ t: 'inner', a: P[0].key, b: P[2].key }, { t: 'pin', a: P[1].key }); return; }
      while (j - i >= 1) { out.push({ t: 'inner', a: P[i].key, b: P[i + 1].key }); if (j - 1 > i + 1) out.push({ t: 'inner', a: P[j - 1].key, b: P[j].key }); i += 2; j -= 2; }
      if (i === j) out.push({ t: 'pin', a: P[i].key });
      return;
    }
    P.forEach(p => out.push({ t: 'pin', a: p.key }));
  });
  return out;
}
function rectStirrups(S, g, lay, cf, dt) {
  const K = {}; lay.bars.forEach(b => { K[b.key] = b; });
  const F = lay.faces, st = S.stir, rinOf = d => mandrelMin(d) / 2;
  const xA0 = cf.lft + dt / 2, xA1 = g.b - cf.rgt - dt / 2, yA0 = cf.top + dt / 2, yA1 = g.h - cf.bot - dt / 2;   // osie ramion strzemienia obwodowego
  const auto = !st.man;
  let pcs = auto ? autoPieces(S, lay) : (st.pcs || []).map(p => Object.assign({}, p));
  // walidacja elementów ręcznych (pręty mogły zniknąć po zmianie zbrojenia)
  let dropped = 0;
  pcs = pcs.filter(p => {
    let ok = false;
    if (p.t === 'pin') ok = !!K[p.a] && !!keyFace(p.a);
    else if (p.t === 'inner') ok = !!K[p.a] && !!K[p.b] && faceGrp(keyFace(p.a)) && faceGrp(keyFace(p.a)) === faceGrp(keyFace(p.b)) && Math.abs(faceGrp(keyFace(p.a)) === 'h' ? K[p.a].x - K[p.b].x : K[p.a].y - K[p.b].y) > 1;
    else if (p.t === 'diamond') { const a = Array.isArray(p.a) && p.a.length === 4 ? p.a : null; if (!a && ['top', 'bot', 'lft', 'rgt'].every(k => F[k].nm > 0)) { const mid = k => { const n = F[k].nm; return k + (n % 2 ? (n + 1) / 2 : n / 2); }; p.a = ['top', 'rgt', 'bot', 'lft'].map(mid); } ok = Array.isArray(p.a) && p.a.length === 4 && p.a.every(k => K[k]); }
    if (!ok) dropped++;
    return ok;
  });
  if (dropped && !auto) lay.issues.push(`pominięto ${dropped} ${dropped === 1 ? 'element' : 'elementy'} strzemion zadane ręcznie (zmieniono pręty)`);
  // utrzymanie prętów: naroża + pręty objęte elementami
  lay.bars.forEach(b => { b.rest = !!b.corner; });
  const aligned = (grp, u, d) => lay.bars.filter(q => !q.corner && !q.layer && faceGrp(q.side) === grp && Math.abs((grp === 'h' ? q.x : q.y) - u) <= (q.d + d) / 2 + 5);
  const pins = [], inner = [], diamond = [];
  pcs.forEach((p, i) => {
    const dp = pieceDia(S, p.d, dt), [hA, hB] = pieceHooks(S, p.hk), rP = rinOf(dp);
    if (p.t === 'pin') {
      const b0 = K[p.a], grp = faceGrp(keyFace(p.a)), u = grp === 'h' ? b0.x : b0.y, al = aligned(grp, u, b0.d);
      const fa = grp === 'h' ? ['top', 'bot'] : ['lft', 'rgt'], end = k => al.find(q => q.side === k);
      const mk = (q, k) => q ? { x: q.x, y: q.y, R: Math.max(rP, q.d / 2) + dp / 2, d: q.d, key: q.key }
        : { x: grp === 'h' ? u : (k === 'lft' ? xA0 : xA1), y: grp === 'h' ? (k === 'top' ? yA0 : yA1) : u, R: Math.max(rP, dt / 2) + dp / 2, d: dt, virt: true };
      const qa = end(fa[0]), qb = end(fa[1]); al.forEach(q => { q.rest = true; });
      const A = mk(qa, fa[0]), B = mk(qb, fa[1]);
      pins.push(Object.assign(grp === 'h' ? { dir: 'h', x: u } : { dir: 'b', y: u }, { d: Math.max(qa ? qa.d : 0, qb ? qb.d : 0, b0.d), dp, hA, hB, A, B, pi: i, man: !auto, len: Math.hypot(B.x - A.x, B.y - A.y) }));
    } else if (p.t === 'inner') {
      const grp = faceGrp(keyFace(p.a)), qa = K[p.a], qb = K[p.b], ua = grp === 'h' ? qa.x : qa.y, ub = grp === 'h' ? qb.x : qb.y;
      const lo = ua < ub ? qa : qb, hi = ua < ub ? qb : qa, uLo = Math.min(ua, ub), uHi = Math.max(ua, ub);
      aligned(grp, uLo, lo.d).concat(aligned(grp, uHi, hi.d)).forEach(q => { q.rest = true; });
      const r0 = uLo - lo.d / 2 - dp / 2, r1 = uHi + hi.d / 2 + dp / 2;
      const rc = grp === 'h' ? { x0: r0, x1: r1, y0: yA0, y1: yA1 } : { x0: xA0, x1: xA1, y0: r0, y1: r1 };
      inner.push(Object.assign({ dir: grp, dp, hA, hB, pi: i, man: !auto, r: Math.max(rP, Math.max(lo.d, hi.d) / 2) + dp / 2, keys: [lo.key, hi.key] }, rc));
    } else if (p.t === 'diamond') {
      const [qt, qr, qb, ql] = p.a.map(k => K[k]); [qt, qr, qb, ql].forEach(q => { q.rest = true; });
      const o = q => q.d / 2 + dp / 2, pts = [[qt.x, qt.y - o(qt)], [qr.x + o(qr), qr.y], [qb.x, qb.y + o(qb)], [ql.x - o(ql), ql.y]];
      diamond.push({ pts, dp, hA, hB, pi: i, man: !auto, r: Math.max(rP, qt.d / 2) + dp / 2, keys: p.a.slice() });
    }
  });
  // odległości prętów nieutrzymanych od utrzymanych (wzdłuż boku)
  ['top', 'bot', 'lft', 'rgt'].forEach(k => {
    const f = F[k]; f.rest = f.pos.map((u, j) => j === 0 || j === f.pos.length - 1 ? true : !!(K[k + j] && K[k + j].rest));
    let far = 0; f.pos.forEach((u, j) => { if (f.rest[j]) return; let best = Infinity; f.pos.forEach((u2, i2) => { if (f.rest[i2]) best = Math.min(best, Math.abs(u - u2) - (f.dia[j] + f.dia[i2]) / 2); }); far = Math.max(far, best); }); f.far = far;
  });
  const agg = (A, B) => { const M = A.n >= B.n ? A : B; return { n: M.n, pos: M.pos, dia: M.dia, rest: M.rest, clear: Math.min(A.clear, B.clear), ctc: Math.max(A.ctc, B.ctc), far: Math.max(A.far, B.far) }; };
  F.b = agg(F.top, F.bot); F.h = agg(F.lft, F.rgt);
  lay.pins = pins; lay.inner = inner; lay.diamond = diamond; lay.pcs = pcs; lay.stirMan = !auto;
  // ramiona strzemion i pole przekroju strzemion do ścinania: y – ramiona równoległe do h (siła w płaszczyźnie h), z – do b
  const A0 = area(dt); let ly = 2, lz = 2, Ay = 2 * A0, Az = 2 * A0;
  pins.forEach(p => { if (p.dir === 'h') { ly += 1; Ay += area(p.dp); } else { lz += 1; Az += area(p.dp); } });
  inner.forEach(q => { if (q.dir === 'h') { ly += 2; Ay += 2 * area(q.dp); } else { lz += 2; Az += 2 * area(q.dp); } });
  diamond.forEach(q => { const [P0, P1] = q.pts, L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]) || 1, uy = Math.abs(P1[1] - P0[1]) / L, ux = Math.abs(P1[0] - P0[0]) / L; ly += 2 * uy; lz += 2 * ux; Ay += 2 * uy * area(q.dp); Az += 2 * ux * area(q.dp); });
  lay.legs = { y: Math.round(ly * 100) / 100, z: Math.round(lz * 100) / 100 }; lay.Asw = { y: Ay, z: Az };
  lay.restrained = lay.bars.filter(b => b.rest).length;
  lay.altBad = ['top', 'bot', 'lft', 'rgt'].filter(k => altGap(F[k].rest)).length;
}
function layoutBars(S, g, cov, m) {
  const rb = S.reb, dt = tieDia(S), c = cov.cnom, rin = mandrelMin(dt) / 2;
  const lay = { bars: [], dt, issues: [], faces: {}, legs: { y: 2, z: 2 }, pins: [], set: rb.set };
  const smin = d => Math.max(d, S.mat.dg + 5, 20);
  if (!rb.set) { lay.As = 0; lay.n = 0; lay.dmax = 0; lay.dmin = 0; return lay; }
  if (g.ring) {
    const d = rb.dc, di = rb.dci || rb.dc, n = rb.nc, ni = rb.nci, Rs = g.D / 2 - c - dt - d / 2, Rsi = g.Di / 2 + c + dt + di / 2;
    lay.Rs = Rs; lay.Rt = g.D / 2 - c - dt / 2; lay.Rsi = ni ? Rsi : null; lay.Rti = ni ? g.Di / 2 + c + dt / 2 : null;
    for (let k = 0; k < n; k++) { const t = (k + 0.5) * 2 * Math.PI / n; lay.bars.push({ x: g.D / 2 + Rs * Math.sin(t), y: g.D / 2 - Rs * Math.cos(t), d, A: area(d), corner: false, face: 'c', side: 'out' }); }
    for (let k = 0; k < ni; k++) { const t = (k + 0.5) * 2 * Math.PI / ni; lay.bars.push({ x: g.D / 2 + Rsi * Math.sin(t), y: g.D / 2 - Rsi * Math.cos(t), d: di, A: area(di), corner: false, face: 'ci', side: 'in' }); }
    const ch = 2 * Rs * Math.sin(Math.PI / n), chi = ni ? 2 * Rsi * Math.sin(Math.PI / ni) : Infinity;
    lay.smin = smin(Math.max(d, ni ? di : 0)); lay.faces.c = { n, clear: Math.min(ch - d, chi - di), ctc: ch, ctcIn: ni ? chi : 0, clearOut: ch - d, clearIn: ni ? chi - di : Infinity };
    if (ni && Rs - Rsi - (d + di) / 2 < lay.smin) lay.issues.push('ścianka za cienka na dwie warstwy prętów');
    if (Rs - d / 2 < g.Di / 2 + c) lay.issues.push('pręty nie mieszczą się w ściance');
    lay.legs = { y: 2, z: 2 }; lay.restrained = lay.bars.length;
  } else if (g.isPoly) {
    layoutPoly(S, g, c, dt, lay, smin);
  } else if (g.circ) {
    const d = rb.dc, n = rb.nc, Rs = g.D / 2 - c - dt - d / 2;
    lay.Rs = Rs; lay.Rt = g.D / 2 - c - dt / 2;
    for (let k = 0; k < n; k++) { const t = (k + 0.5) * 2 * Math.PI / n; lay.bars.push({ x: g.D / 2 + Rs * Math.sin(t), y: g.D / 2 - Rs * Math.cos(t), d, A: area(d), corner: false, face: 'c', side: 'out' }); }
    const chord = 2 * Rs * Math.sin(Math.PI / n);
    lay.clear = { c: chord - d }; lay.smin = smin(d);
    lay.faces.c = { n, clear: chord - d, ctc: chord };
    lay.legs = { y: 2, z: 2 }; lay.restrained = lay.bars.length;
  } else {
    // przekrój prostokątny: 4 pręty narożne ⌀_c, na każdym boku n prętów pośrednich ⌀ (osobno dla boków górnego, dolnego, lewego i prawego)
    const dc = rb.dc, F = rectFaces(S);
    const cf = {}; FACES.forEach(k => { const v = S.env.cf ? S.env.cf[k] : 'auto'; cf[k] = v === 'auto' || v === undefined ? c : v; }); lay.cf = cf;
    const rC = Math.max(dc / 2, rin - (rin - dc / 2) / Math.SQRT2), offC = Math.min(cf.top, cf.bot, cf.lft, cf.rgt) + dt + rC, off = d => Math.min(cf.top, cf.bot, cf.lft, cf.rgt) + dt + d / 2;
    lay.offC = offC; lay.rin = rin; lay.pf = !!rb.pf; lay.rC = rC; lay.offCmax = Math.max(cf.top, cf.bot, cf.lft, cf.rgt) + dt + rC;
    const cX0 = cf.lft + dt + rC, cX1 = g.b - cf.rgt - dt - rC, cY0 = cf.top + dt + rC, cY1 = g.h - cf.bot - dt - rC;
    const withM = FACES.filter(k => F[k].n > 0 || F[k].n2 > 0 || (F[k].L2 && F[k].L2.n > 0));
    lay.offM = withM.length ? Math.min(...withM.map(k => cf[k] + dt + faceDias(F[k]) / 2)) : offC;
    const add = (x, y, d, corner, face, rest, side, key) => lay.bars.push({ x, y, d, A: area(d), corner, face, rest, side, key });
    add(cX0, cY0, dc, true, 'c', true, 'c', 'cTL'); add(cX1, cY0, dc, true, 'c', true, 'c', 'cTR'); add(cX0, cY1, dc, true, 'c', true, 'c', 'cBL'); add(cX1, cY1, dc, true, 'c', true, 'c', 'cBR');
    const spread = (m, k) => { const o = []; for (let i = 0; i < k; i++) o.push(Math.round((i + 1) * (m + 1) / (k + 1)) - 1); return o; };   // k z m miejsc – symetrycznie
    const faceOf = k => {
      const f = F[k], hz = k === 'top' || k === 'bot', n1 = f.n || 0, n2 = f.n2 > 0 ? f.n2 : 0, m = n1 + n2, p0 = hz ? cX0 : cY0, p1 = hz ? cX1 : cY1;
      // średnice prętów pośrednich: grupa mniej liczna rozmieszczona symetrycznie między prętami drugiej grupy
      const dm = new Array(m).fill(f.d);
      if (n2) { const few = Math.min(n1, n2), dF = n2 <= n1 ? f.d2 : f.d; dm.fill(n2 <= n1 ? f.d : f.d2); spread(m, few).forEach(i => { dm[i] = dF; }); }
      const dia = [dc, ...dm, dc];
      let pos = [p0]; for (let j = 1; j <= m; j++) pos.push(p0 + j * (p1 - p0) / (m + 1)); pos.push(p1);
      if (m && f.place === 'corner') {   // normowo od naroży: minimalny prześwit 8.2(2), wolny środek (buława)
        const nl = Math.ceil(m / 2), P = pos.slice(); let u = p0;
        for (let j = 1; j <= nl; j++) { u += dia[j - 1] / 2 + smin(Math.max(dia[j - 1], dia[j])) + dia[j] / 2; P[j] = u; }
        u = p1; for (let j = m; j > nl; j--) { u -= dia[j + 1] / 2 + smin(Math.max(dia[j + 1], dia[j])) + dia[j] / 2; P[j] = u; }
        if (P.every((v, i) => i === 0 || v > P[i - 1])) pos = P; else lay.issues.push(`bok ${FACE_N[k]}: pręty rozmieszczone od naroży nie mieszczą się – rozmieszczono równomiernie`);
      } else if (m && f.place === 'man') {   // ręcznie – osie prętów pośrednich [mm] od lewej / górnej krawędzi przekroju
        const v = String(f.xs || '').split(/[;\s]+/).map(t => parseFloat(t.replace(',', '.'))).filter(isFinite).sort((a, b) => a - b);
        if (v.length === m && v[0] > p0 && v[m - 1] < p1) pos = [p0, ...v, p1];
        else if (String(f.xs || '').trim()) lay.issues.push(`bok ${FACE_N[k]}: położenia prętów ręcznie – podaj ${m} wartości między ${Math.round(p0)} a ${Math.round(p1)} mm (rozmieszczono równomiernie)`);
      }
      const rest = restrainFace(pos, dia, S.stir.pins, null, { alt: S.stir.alt, n4: S.stir.b350 && (hz ? g.b : g.h) >= 350 - 1e-6 });
      const cOf = d => (k === 'top' ? cf.top + dt + d / 2 : k === 'lft' ? cf.lft + dt + d / 2 : k === 'bot' ? g.h - cf.bot - dt - d / 2 : g.b - cf.rgt - dt - d / 2);
      const d1 = Math.max(f.d, n2 ? f.d2 : 0), c0 = cOf(d1);
      for (let j = 1; j <= m; j++) add(hz ? pos[j] : cOf(dia[j]), hz ? cOf(dia[j]) : pos[j], dia[j], false, hz ? 'b' : 'h', rest[j], k, k + j);
      let clear = Infinity, ctc = 0, far = 0;
      for (let j = 0; j < pos.length - 1; j++) { clear = Math.min(clear, pos[j + 1] - pos[j] - (dia[j] + dia[j + 1]) / 2); ctc = Math.max(ctc, pos[j + 1] - pos[j]); }
      pos.forEach((u, j) => { if (rest[j]) return; let best = Infinity; pos.forEach((u2, i) => { if (rest[i]) best = Math.min(best, Math.abs(u - u2) - (dia[j] + dia[i]) / 2); }); far = Math.max(far, best); });
      // warstwa 2 – pręty wewnątrz, równolegle do boku: sparowane z prętami pośrednimi warstwy 1 albo równomiernie
      let L2 = null;
      if (f.L2 && f.L2.n > 0) {
        const q = f.L2, dL = Math.max(dc, ...dm), gp = q.gap === '' ? smin(Math.max(dL, q.d)) : q.gap, off = cf[k] + dt + dL + gp + q.d / 2;
        const c2 = k === 'top' || k === 'lft' ? off : (k === 'bot' ? g.h : g.b) - off;
        let ps;
        if (q.place === 'pair' && m && q.n <= m) ps = (q.n === m ? dm.map((_, i) => i) : spread(m, q.n)).map(i => pos[i + 1]);
        else { if (q.place === 'pair') lay.issues.push(`bok ${FACE_N[k]}: w warstwie 2 więcej prętów (${q.n}) niż prętów pośrednich warstwy 1 (${m}) – rozmieszczono równomiernie`); ps = []; for (let j = 1; j <= q.n; j++) ps.push(p0 + j * (p1 - p0) / (q.n + 1)); }
        ps.forEach((u, j) => { add(hz ? u : c2, hz ? c2 : u, q.d, false, hz ? 'b' : 'h', false, k, k + 'w' + (j + 1)); lay.bars[lay.bars.length - 1].layer = 2; });
        let cl2 = Infinity; for (let j = 0; j < ps.length - 1; j++) cl2 = Math.min(cl2, ps[j + 1] - ps[j] - q.d);
        L2 = { n: q.n, d: q.d, pos: ps, c0: c2, gap: gp, gapMin: smin(Math.max(dL, q.d)), clear: cl2, place: q.place };
        if (Math.abs(c2 - c0) * 2 > (hz ? g.h : g.b) - 2 * (cf[k] + dt)) lay.issues.push(`bok ${FACE_N[k]}: warstwa 2 nie mieści się w przekroju`);
      }
      return { k, n: m + 2, nm: m, d: f.d, d2: n2 ? f.d2 : 0, pos, dia, rest, clear, ctc, far, c0, hz, L2, place: f.place || 'even' };
    };
    FACES.forEach(k => { lay.faces[k] = faceOf(k); });
    const agg = (A, B) => { const M = A.n >= B.n ? A : B; return { n: M.n, pos: M.pos, dia: M.dia, rest: M.rest, clear: Math.min(A.clear, B.clear), ctc: Math.max(A.ctc, B.ctc), far: Math.max(A.far, B.far) }; };
    lay.faces.b = agg(lay.faces.top, lay.faces.bot); lay.faces.h = agg(lay.faces.lft, lay.faces.rgt);
    lay.smin = smin(Math.max(dc, ...withM.map(k => faceDias(F[k]))));
    // strzemię obwodowe + szpilki / strzemiona wewnętrzne / romb – automatycznie albo ręcznie (S.stir.man, S.stir.pcs)
    rectStirrups(S, g, lay, cf, dt);
    { const rs = lay.bars.filter(b => b.rest); let fi = 0; lay.bars.filter(b => b.layer === 2).forEach(b => { let best = Infinity; rs.forEach(q => { best = Math.min(best, Math.hypot(b.x - q.x, b.y - q.y) - (b.d + q.d) / 2); }); fi = Math.max(fi, best); }); lay.farIn = fi; }
    if (cX1 - cX0 < 0 || cY1 - cY0 < 0) lay.issues.push('pręty nie mieszczą się w przekroju');
    // prześwit na buławę wibratora: największe pole między strzemieniem a szpilkami (8.2(4) – zagęszczenie betonu)
    const cut = (a0, a1, ps) => { const u = [a0, ...ps.sort((a, b) => a - b), a1]; let mx = 0; for (let j = 0; j < u.length - 1; j++) mx = Math.max(mx, u[j + 1] - u[j]); return mx; };
    lay.core = Math.min(cut(cf.lft + dt, g.b - cf.rgt - dt, lay.pins.filter(p => p.dir === 'h').map(p => p.x).concat(lay.inner.filter(q => q.dir === 'h').flatMap(q => [q.x0, q.x1]))), cut(cf.top + dt, g.h - cf.bot - dt, lay.pins.filter(p => p.dir === 'b').map(p => p.y).concat(lay.inner.filter(q => q.dir === 'b').flatMap(q => [q.y0, q.y1])))) - 2 * dt - Math.max(dc, ...withM.map(k => faceDias(F[k])));
  }
  lay.As = lay.bars.reduce((a, b) => a + b.A, 0);
  lay.n = lay.bars.length;
  lay.dmax = Math.max(...lay.bars.map(b => b.d)); lay.dmin = Math.min(...lay.bars.map(b => b.d));
  lay.cl = c + dt;                                   // otulina prętów podłużnych (do pręta)
  lay.a = c + dt + lay.dmax / 2;                     // odległość osi prętów od krawędzi (do odporności ogniowej)
  if (g.round) lay.a = g.D / 2 - lay.Rs;
  else lay.a = Math.min(...lay.bars.map(b => Math.min(b.x, b.y, g.b - b.x, g.h - b.y)));
  lay.cmin = lay.cf ? Math.min(lay.cf.top, lay.cf.bot, lay.cf.lft, lay.cf.rgt) : c;
  // najmniejszy odstęp w świetle między prętami (wszystkie pary)
  let mc = Infinity; const B = lay.bars;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) mc = Math.min(mc, Math.hypot(B[i].x - B[j].x, B[i].y - B[j].y) - (B[i].d + B[j].d) / 2);
  lay.minClear = mc;
  return lay;
}
// układ prętów w przekroju złożonym z prostokątów (T, L): pręty w narożach strzemion i w przecięciach ich ramion,
// pręty pośrednie na zewnętrznych ścianach co ≤ s_max, szpilki z warunku 9.5.3(6)
function layoutPoly(S, g, c, dt, lay, smin) {
  const rb = S.reb, rin = mandrelMin(dt) / 2, dc = rb.dc, dm = rb.dm, sMax = rb.sMax;
  const offC = c + dt + Math.max(dc / 2, rin - (rin - dc / 2) / Math.SQRT2), offM = c + dt + dm / 2;
  Object.assign(lay, { offC, offM, rin });
  const P = g.outline, edges = P.map((p, k) => [p, P[(k + 1) % P.length]]);
  const dOut = (x, y) => Math.min(...edges.map(([a, b]) => distSeg(x, y, a, b)));
  const B = lay.bars, sm = smin(Math.max(dc, dm));
  const find = (x, y, tol) => B.find(q => Math.hypot(q.x - x, q.y - y) < tol);
  const put = (x, y, d, rest) => { const q = find(x, y, Math.max(d, dc) + 2); if (q) { if (rest) q.rest = q.corner = true; return q; } const o = { x, y, d, A: area(d), rest, corner: rest, face: rest ? 'c' : 'm', key: 'p' + Math.round(x) + '_' + Math.round(y) }; B.push(o); return o; };
  const T = g.ties;
  T.forEach(A => T.forEach(Bt => {
    [A.x0 + offC, A.x1 - offC].forEach(x => [Bt.y0 + offC, Bt.y1 - offC].forEach(y => {
      if (x < Bt.x0 + offC - 1 || x > Bt.x1 - offC + 1 || y < A.y0 + offC - 1 || y > A.y1 - offC + 1) return;
      if (!inPoly(x, y, P) || dOut(x, y) > offC * 1.6) return;
      put(x, y, dc, true);
    }));
  }));
  // boki obrysów strzemion: {t, axis: 'x' – bok poziomy (pręty wzdłuż x), stała współrzędna, zakres}
  const sides = [];
  T.forEach(t => {
    sides.push({ t, ax: 'x', c0: t.y0 + offM, cC: t.y0 + offC, a: t.x0 + offC, b: t.x1 - offC }, { t, ax: 'x', c0: t.y1 - offM, cC: t.y1 - offC, a: t.x0 + offC, b: t.x1 - offC });
    sides.push({ t, ax: 'y', c0: t.x0 + offM, cC: t.x0 + offC, a: t.y0 + offC, b: t.y1 - offC }, { t, ax: 'y', c0: t.x1 - offM, cC: t.x1 - offC, a: t.y0 + offC, b: t.y1 - offC });
  });
  const onSide = sd => B.filter(q => (sd.ax === 'x' ? Math.abs(q.y - sd.c0) <= offC - offM + 2 && q.x >= sd.a - 2 && q.x <= sd.b + 2 : Math.abs(q.x - sd.c0) <= offC - offM + 2 && q.y >= sd.a - 2 && q.y <= sd.b + 2));
  // pręty pośrednie na zewnętrznych krawędziach obrysu: równomiernie między prętami utrzymanymi (naroża, przecięcia strzemion);
  // liczba wg rozstawu ≤ s_max albo zadana dla krawędzi (rb.edge[nr krawędzi] = {n, d})
  const EO = rb.edge || {};
  lay.edges = [];
  edges.forEach(([pa, pb], ei) => {
    const hz = Math.abs(pa[1] - pb[1]) < 1e-6, eC = hz ? pa[1] : pa[0], lo = Math.min(hz ? pa[0] : pa[1], hz ? pb[0] : pb[1]), hi = Math.max(hz ? pa[0] : pa[1], hz ? pb[0] : pb[1]);
    const mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2;
    let sg = 1; if (!inPoly(mx + (hz ? 0 : 3), my + (hz ? 3 : 0), P)) sg = -1;
    const ov = EO[ei] || {}, dE = ov.d || dm, offE = c + dt + dE / 2, cc = eC + sg * offE;
    const on = B.filter(q => { const dist = ((hz ? q.y : q.x) - eC) * sg, u = hz ? q.x : q.y; return dist >= Math.min(offC, offE) - 2 && dist <= Math.max(offC, offE) + 2 && u >= lo - offC - 2 && u <= hi + offC + 2; });
    const us = on.map(q => hz ? q.x : q.y).sort((u, v) => u - v);
    const gaps = [];
    for (let k = 0; k < us.length - 1; k++) {
      const u0 = us[k], u1 = us[k + 1], um = (u0 + u1) / 2, xm = hz ? um : cc, ym = hz ? cc : um;
      if (u1 - u0 < 1 || !inPoly(xm, ym, P) || dOut(xm, ym) > offE + 1) continue;
      gaps.push({ u0, u1, len: u1 - u0, cnt: 0 });
    }
    if (!gaps.length) return;
    if (ov.n !== undefined) { for (let i = 0; i < ov.n; i++) { const gq = gaps.reduce((a, q) => (q.len / (q.cnt + 1) > a.len / (a.cnt + 1) ? q : a)); gq.cnt++; } }
    else if (sMax > 0) gaps.forEach(gq => { gq.cnt = Math.max(0, Math.ceil(gq.len / sMax - 1e-9) - 1); });
    let placed = 0, ctc = 0;
    gaps.forEach(gq => {
      ctc = Math.max(ctc, gq.len / (gq.cnt + 1));
      for (let j = 1; j <= gq.cnt; j++) {
        const u = gq.u0 + gq.len * j / (gq.cnt + 1), x = hz ? u : cc, y = hz ? cc : u;
        if (B.some(q => Math.hypot(q.x - x, q.y - y) - (q.d + dE) / 2 < Math.min(sm, smin(dE)) - 1e-6)) continue;
        const o = put(x, y, dE, false); o.edge = ei; placed++;
      }
    });
    lay.edges.push({ ei, hz, eC, sg, lo, hi, cc, n: placed, d: dE, man: ov.n !== undefined, dman: !!ov.d, gaps: gaps.length, ctc, len: gaps.reduce((a, q) => a + q.len, 0) });
  });
  // utrzymanie prętów (≤ 150 mm w świetle od pręta utrzymanego) – po bokach strzemion; szpilki w poprzek obrysu
  let far = 0; const pins = []; lay.altBad = 0;
  const manPins = S.stir.man ? new Map((S.stir.pcs || []).filter(p => p.t === 'pin').map(p => [p.a, p])) : null;
  if (manPins) { const miss = [...manPins.keys()].filter(k => !B.some(q => q.key === k)).length; if (miss) lay.issues.push(`pominięto ${miss} ${miss === 1 ? 'szpilkę zadaną' : 'szpilki zadane'} ręcznie (zmieniono pręty)`); }
  // ramiona obrysów strzemion przecinające obrys t (przekroje T, L – ramiona środnika przechodzą przez półkę): położenia ramion pionowych (x) lub poziomych (y)
  const ov = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 20;
  const tieLegPos = (t, ax) => { const out = []; T.forEach(u => { if (ax === 'x' ? !ov(t.y0, t.y1, u.y0, u.y1) : !ov(t.x0, t.x1, u.x0, u.x1)) return; (ax === 'x' ? [u.x0, u.x1] : [u.y0, u.y1]).forEach(v => { if (v > (ax === 'x' ? t.x0 : t.y0) + 20 && v < (ax === 'x' ? t.x1 : t.y1) - 20 && !out.some(w => Math.abs(w - v) < 10)) out.push(v); }); }); return out; };
  const needOf = (t, ax) => (S.stir.b350 && (ax === 'x' ? t.x1 - t.x0 : t.y1 - t.y0) >= 350 - 1e-6 ? Math.max(0, 1 - tieLegPos(t, ax).length) : 0);
  sides.forEach(sd => {
    const on = onSide(sd);
    if (on.length < 3) return;
    on.sort((u, v) => (sd.ax === 'x' ? u.x - v.x : u.y - v.y));
    const pos = on.map(q => sd.ax === 'x' ? q.x : q.y), dia = on.map(q => q.d);
    // ręcznie: szpilka zadana przy pręcie obejmuje też pręt naprzeciw (ten sam obrys, ta sama linia)
    const cover = q => { if (!manPins) return null; if (manPins.has(q.key)) return q.key; const t = sd.t; for (const k of manPins.keys()) { const r = B.find(b => b.key === k); if (r && r !== q && r.x >= t.x0 && r.x <= t.x1 && r.y >= t.y0 && r.y <= t.y1 && (sd.ax === 'x' ? Math.abs(r.x - q.x) < 2 : Math.abs(r.y - q.y) < 2)) return k; } return null; };
    const Rr = manPins ? on.map(q => !!q.rest || !!cover(q)) : restrainFace(pos, dia, S.stir.pins, on.map(q => !!q.rest), { alt: S.stir.alt, n4: needOf(sd.t, sd.ax), legs: tieLegPos(sd.t, sd.ax) });
    if (altGap(Rr)) lay.altBad = (lay.altBad || 0) + 1;
    on.forEach((q, k) => { if (Rr[k] && !q.rest) { q.rest = true; const t = sd.t, ck = cover(q), pc = manPins && manPins.get(ck), dp = pieceDia(S, pc && pc.d, dt), [hA, hB] = pieceHooks(S, pc && pc.hk), ex = { dp, hA, hB, key: ck || q.key, keys: [q.key], man: !!manPins }; const nw = Object.assign(sd.ax === 'x' ? { dir: 'v', x: q.x + (q.d + dp) / 2, y0: t.y0 + c + dt / 2, y1: t.y1 - c - dt / 2, d: q.d, t } : { dir: 'hz', y: q.y + (q.d + dp) / 2, x0: t.x0 + c + dt / 2, x1: t.x1 - c - dt / 2, d: q.d, t }, ex);
      const dup = pins.find(p => p.t === t && p.dir === nw.dir && Math.abs(nw.dir === 'v' ? p.x - nw.x : p.y - nw.y) <= q.d + dp); if (dup) { dup.keys.push(q.key); if (ck && manPins.has(ck) && dup.key !== ck && !manPins.has(dup.key)) Object.assign(dup, { key: ck, dp, hA, hB }); } else pins.push(nw); } });   // jedna szpilka obejmuje pręty obu boków na tej samej linii
    on.forEach((q, k) => { if (Rr[k]) return; let best = Infinity; on.forEach((r, j) => { if (Rr[j]) best = Math.min(best, Math.abs(pos[k] - pos[j]) - (q.d + r.d) / 2); }); far = Math.max(far, best); });
  });
  lay.pins = pins.map(p => Object.assign(p, { len: p.dir === 'v' ? p.y1 - p.y0 : p.x1 - p.x0 }));
  lay.far = far;
  const tall = T.reduce((a, t) => (t.y1 - t.y0 > a.y1 - a.y0 ? t : a)), wide = T.reduce((a, t) => (t.x1 - t.x0 > a.x1 - a.x0 ? t : a));
  lay.legs = { y: 2 + pins.filter(p => p.dir === 'v' && p.t === tall).length, z: 2 + pins.filter(p => p.dir === 'hz' && p.t === wide).length };
  lay.tieLegs = T.map(t => ({ w: t.x1 - t.x0, h: t.y1 - t.y0, y: 2 + tieLegPos(t, 'x').length + pins.filter(p => p.dir === 'v' && p.t === t).length, z: 2 + tieLegPos(t, 'y').length + pins.filter(p => p.dir === 'hz' && p.t === t).length }));
  { const A0 = area(dt); lay.Asw = { y: 2 * A0 + pins.filter(p => p.dir === 'v' && p.t === tall).reduce((a, p) => a + area(p.dp), 0), z: 2 * A0 + pins.filter(p => p.dir === 'hz' && p.t === wide).reduce((a, p) => a + area(p.dp), 0) }; }
  lay.inner = []; lay.diamond = []; lay.pcs = pins.map(p => { const pc = manPins && manPins.get(p.key); p.pi = 0; return { t: 'pin', a: p.key, d: pc ? pc.d : '', hk: pc ? pc.hk : '' }; }); pins.forEach((p, i) => { p.pi = i; }); lay.stirMan = !!manPins;
  lay.restrained = B.filter(q => q.rest).length;
  lay.smin = sm;
  lay.ctcMax = (() => { let mx = 0; sides.forEach(sd => { const on = B.filter(q => (sd.ax === 'x' ? Math.abs(q.y - sd.c0) <= offC - offM + 2 : Math.abs(q.x - sd.c0) <= offC - offM + 2)).map(q => sd.ax === 'x' ? q.x : q.y).sort((u, v) => u - v); for (let k = 0; k < on.length - 1; k++) mx = Math.max(mx, on[k + 1] - on[k]); }); return mx; })();
}
// pręty we współrzędnych kierunku: y – głębokość mierzona od krawędzi „+” (ściskanej przy M > 0)
function barsDir(lay, g, dir) { return lay.bars.map(b => ({ y: dir === 'y' ? b.y : b.x, x: dir === 'y' ? b.x : b.y, A: b.A, d: b.d })); }

/* ------------------------------------------- SGN przekroju: zgodność odkształceń */
function makeULS(parts, h, bars, m) {
  const gp = grossProps(parts); const yc = gp.yc;
  const yA = bars.length ? Math.max(...bars.map(b => b.y)) : h;
  const ecu = m.ecu, ec = m.ec, eud = m.eud, fcd = m.fcd;
  const sigParab = e => e <= 0 ? 0 : e >= m.ec2 ? fcd : fcd * (1 - Math.pow(1 - e / m.ec2, m.npar));
  function strains(p) {
    if (p <= 1) { const eT = -eud + p * (ecu + eud); const eB = eT + (-eud - eT) * h / yA; return [eT, eB]; }
    if (p <= 2) { const xAB = ecu / (ecu + eud) * yA; const x = xAB + (p - 1) * (h - xAB); return [ecu, ecu * (1 - h / x)]; }
    const yC = (1 - ec / ecu) * h; const eB = (p - 2) * ec; const eT = ec + (ec - eB) * yC / (h - yC); return [eT, eB];
  }
  function forces(eT, eB) {
    let N = 0, Fy = 0, block = null, x = null;
    const top = eT >= eB, emax = top ? eT : eB, emin = top ? eB : eT;
    if (emax > 0) x = emin >= 0 ? Infinity : emax * h / (emax - emin);
    if (m.diag === 'rect') {
      if (emax > 0) {
        const a = Math.min(m.lambda * x, h), s = m.eta * fcd;
        block = top ? [0, a] : [h - a, h];
        const r = areaBetween(parts, block[0], block[1]);
        N += s * r.A; Fy += s * r.Ay;
      }
    } else {
      parts.forEach(p => {
        const ns = Math.max(4, Math.round(60 * (p.y1 - p.y0) / h)), dy = (p.y1 - p.y0) / ns;
        for (let i = 0; i < ns; i++) {
          const y = p.y0 + (i + 0.5) * dy, e = eT + (eB - eT) * y / h;
          const s = sigParab(e); if (s > 0) { const F = s * p.b * dy; N += F; Fy += F * y; }
        }
      });
    }
    const bs = bars.map(b => {
      const e = eT + (eB - eT) * b.y / h;
      const ss = clamp(m.Es * e, -m.fyd, m.fyd);
      let sc = 0;
      if (m.diag === 'rect') { if (block && b.y >= block[0] && b.y <= block[1]) sc = m.eta * fcd; } else sc = sigParab(e);
      const F = b.A * (ss - sc); N += F; Fy += F * b.y;
      return { e, s: ss, y: b.y };
    });
    return { N, M: yc * N - Fy, eT, eB, x, block, bs };
  }
  const at = p => Object.assign(forces(...strains(p)), { p });
  const Nmin = at(0).N, Nmax = at(3).N;
  // tablica krzywej interakcji (szybkie M_Rd(N) przez interpolację)
  const NT = 360, tN = new Float64Array(NT + 1), tM = new Float64Array(NT + 1);
  for (let i = 0; i <= NT; i++) { const r = at(3 * i / NT); tN[i] = r.N; tM[i] = r.M; }
  function MRdFast(N) {
    if (N < Nmin - 1e-6 || N > Nmax + 1e-6) return null;
    let lo = 0, hi = NT;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (tN[mid] < N) lo = mid; else hi = mid; }
    const t = tN[hi] - tN[lo] > 1e-9 ? (N - tN[lo]) / (tN[hi] - tN[lo]) : 0;
    return tM[lo] + t * (tM[hi] - tM[lo]);
  }
  function MRd(N) {
    if (N < Nmin - 1e-6 || N > Nmax + 1e-6) return null;
    let lo = 0, hi = 3;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (at(mid).N < N) lo = mid; else hi = mid; }
    return at((lo + hi) / 2);
  }
  function curve(n) { const pts = []; n = n || 120; for (let i = 0; i <= n; i++) { const r = at(3 * i / n); pts.push([r.M, r.N]); } return pts; }
  return { yc, yA, h, at, MRd, MRdFast, curve, Nmin, Nmax };
}
// para krzywych: M > 0 (ściskana krawędź „+”, y = 0) i M < 0 (pręty odbite)
function makeDirULS(parts, h, bars, m) {
  const P = makeULS(parts, h, bars, m);
  const fl = parts.map(p => ({ y0: h - p.y1, y1: h - p.y0, b: p.b })).reverse();
  const Nn = makeULS(fl, h, bars.map(b => Object.assign({}, b, { y: h - b.y })), m);
  return {
    pos: P, neg: Nn, Nmin: Math.max(P.Nmin, Nn.Nmin), Nmax: Math.min(P.Nmax, Nn.Nmax),
    // nośność dla momentu o znaku sg przy sile N
    MRd: (N, sg) => { const v = (sg < 0 ? Nn : P).MRdFast(N); return v === null ? null : Math.max(0, v); },
    MRdX: (N, sg) => (sg < 0 ? Nn : P).MRd(N),
  };
}

/* --------------------------------------- zginanie ukośne – metoda włókien */
function pivotStrains(p, h, yA, m) {
  const ecu = m.ecu, ec = m.ec, eud = m.eud;
  if (p <= 1) { const eT = -eud + p * (ecu + eud); const eB = eT + (-eud - eT) * h / yA; return [eT, eB]; }
  if (p <= 2) { const xAB = ecu / (ecu + eud) * yA; const x = xAB + (p - 1) * (h - xAB); return [ecu, ecu * (1 - h / x)]; }
  const yC = (1 - ec / ecu) * h; const eB = (p - 2) * ec; const eT = ec + (ec - eB) * yC / (h - yC); return [eT, eB];
}
function fiberize(parts, ny0, nz0, xc) {
  const fib = [], corners = [];
  const H = parts[parts.length - 1].y1 - parts[0].y0;
  const wMax = Math.max(...parts.flatMap(p => (p.segs || [[0, p.b]]).map(q => q[1] - q[0])));
  parts.forEach(p => {
    const ny = Math.max(1, Math.round(ny0 * (p.y1 - p.y0) / H)), dy = (p.y1 - p.y0) / ny;
    (p.segs || [[xc - p.b / 2, xc + p.b / 2]]).forEach(([xL, xR]) => {
      const w = xR - xL, nz = Math.max(2, Math.round(nz0 * w / wMax)), dz = w / nz;
      for (let i = 0; i < ny; i++) for (let j = 0; j < nz; j++) fib.push({ y: p.y0 + (i + 0.5) * dy, z: xL - xc + (j + 0.5) * dz, A: dy * dz, dy, dz });
      corners.push([p.y0, xL - xc], [p.y0, xR - xc], [p.y1, xL - xc], [p.y1, xR - xc]);
    });
  });
  return { fib, corners };
}
function makeBiax(parts, bars, m, xc) {
  const { fib, corners } = fiberize(parts, parts.length > 12 ? parts.length : 40, 24, xc);
  const nf = fib.length, yc = grossProps(parts).yc;
  const bz = bars.map(b => ({ y: b.y, z: b.x - xc, A: b.A }));
  const fcd = m.fcd, rect = m.diag === 'rect', sR = m.eta * fcd;
  const sigP = e => e <= 0 ? 0 : e >= m.ec2 ? fcd : fcd * (1 - Math.pow(1 - e / m.ec2, m.npar));
  function prep(theta) {
    const c = Math.cos(theta), s = Math.sin(theta);
    let uMin = Infinity, uMax = -Infinity;
    corners.forEach(([y, z]) => { const v = y * c + z * s; uMin = Math.min(uMin, v); uMax = Math.max(uMax, v); });
    const uf = new Float64Array(nf); for (let i = 0; i < nf; i++) uf[i] = fib[i].y * c + fib[i].z * s - uMin;
    const ub = bz.map(b => b.y * c + b.z * s - uMin);
    return { hu: uMax - uMin, uf, ub, uA: ub.length ? Math.max(...ub) : uMax - uMin };
  }
  function evalP(P, p) {
    const [eT, eB] = pivotStrains(p, P.hu, Math.max(1, P.uA), m);
    const g = (eB - eT) / P.hu;
    let N = 0, My = 0, Mz = 0, blk = -1;
    if (rect && eT > 0) { const x = eB >= 0 ? Infinity : eT * P.hu / (eT - eB); blk = Math.min(m.lambda * x, P.hu); }
    for (let i = 0; i < nf; i++) {
      let s = 0;
      if (rect) { if (blk > 0 && P.uf[i] <= blk) s = sR; } else { const e = eT + g * P.uf[i]; if (e > 0) s = sigP(e); }
      if (s > 0) { const F = s * fib[i].A; N += F; My += F * (yc - fib[i].y); Mz -= F * fib[i].z; }
    }
    for (let j = 0; j < bz.length; j++) {
      const b = bz[j], uu = P.ub[j], e = eT + g * uu;
      const scc = rect ? (blk > 0 && uu <= blk ? sR : 0) : sigP(e);
      const F = b.A * (clamp(m.Es * e, -m.fyd, m.fyd) - scc);
      N += F; My += F * (yc - b.y); Mz -= F * b.z;
    }
    return { N, My, Mz };
  }
  const prepCache = new Map();
  const prepOf = th => { if (!prepCache.has(th)) prepCache.set(th, prep(th)); return prepCache.get(th); };
  const cache = {};
  // stan graniczny przy kierunku θ osi obojętnej i sile N (regula falsi po parametrze odkształceń)
  function solveAt(theta, N) {
    const P = prepOf(theta);
    let a = 0, b = 3, ra = evalP(P, a), rb = evalP(P, b);
    if (N < ra.N - 1 || N > rb.N + 1) return null;
    let fa = ra.N - N, fb = rb.N - N, side = 0, r = ra;
    for (let it = 0; it < 60; it++) {
      const c = Math.abs(fb - fa) > 1e-12 ? (a * fb - b * fa) / (fb - fa) : (a + b) / 2;
      r = evalP(P, c); const fc = r.N - N;
      if (Math.abs(fc) < 5 || b - a < 1e-9) break;
      if (fc * fb > 0) { b = c; fb = fc; if (side === -1) fa /= 2; side = -1; }
      else { a = c; fa = fc; if (side === 1) fb /= 2; side = 1; }
    }
    return r;
  }
  function contour(N) {
    const key = Math.round(N / 100);
    if (key in cache) return cache[key];
    const pts = [];
    for (let i = 0; i < 72; i++) { const r = solveAt(i * Math.PI / 36, N); if (!r) { cache[key] = null; return null; } pts.push([r.My, r.Mz]); }
    cache[key] = pts; return pts;
  }
  // nośność przy zginaniu w jednej płaszczyźnie (drugi moment = 0) – oś obojętna obrócona (przekroje niesymetryczne)
  function pure(N, comp, sg) {
    const th0 = comp === 'y' ? (sg > 0 ? 0 : Math.PI) : (sg > 0 ? Math.PI / 2 : -Math.PI / 2);
    const other = r => comp === 'y' ? r.Mz : r.My, main = r => comp === 'y' ? r.My : r.Mz;
    const f = th => { const r = solveAt(th, N); return r ? { v: other(r), m: main(r) } : null; };
    const r0 = f(th0); if (!r0) return null;
    if (Math.abs(r0.v) < 1e3) return Math.max(0, sg * r0.m);
    let lo = null, hi = null;
    for (let k = 1; k <= 14 && lo === null; k++) for (const sd of [1, -1]) {
      const th = th0 + sd * k * 0.08, q = f(th); if (!q) continue;
      if (q.v * r0.v <= 0) { lo = { th: th0, v: r0.v }; hi = { th, v: q.v }; break; }
    }
    if (lo === null) return Math.max(0, sg * r0.m);
    for (let it = 0; it < 30; it++) {
      const th = (lo.th + hi.th) / 2, q = f(th); if (!q) break;
      if (Math.abs(q.v) < 1e3 || Math.abs(hi.th - lo.th) < 1e-5) return Math.max(0, sg * q.m);
      if (q.v * lo.v > 0) lo = { th, v: q.v }; else hi = { th, v: q.v };
    }
    const q = f((lo.th + hi.th) / 2); return q ? Math.max(0, sg * q.m) : null;
  }
  function util(N, My, Mz) {
    const pts = contour(N);
    if (!pts) return { u: Infinity, MRd: 0 };
    const L = Math.hypot(My, Mz); if (L < 1) return { u: 0, MRd: 0 };
    const dx = My / L, dy = Mz / L;
    let best = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      const ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) continue;
      const s = (ax * ey - ay * ex) / den, t = (ax * dy - ay * dx) / den;
      if (s > 0 && t >= -1e-9 && t <= 1 + 1e-9) best = Math.min(best, s);
    }
    return { u: isFinite(best) ? L / best : Infinity, MRd: best };
  }
  return { contour, util, pure, solveAt };
}
// SGU: przekrój zarysowany przy zginaniu ukośnym z siłą osiową (beton nie przenosi rozciągania)
function elasticBiax(parts, bars, xc, Ec, Es, N, My, Mz) {
  const { fib, corners } = fiberize(parts, parts.length > 12 ? parts.length : 40, 16, xc);
  const yc = grossProps(parts).yc;
  const bz = bars.map(b => ({ y: b.y, z: b.x - xc, A: b.A }));
  let a = [0, 0, 0];
  const strain = (y, z) => a[0] + a[1] * (yc - y) - a[2] * z;
  const solve3 = (J, r) => {
    const M = J.map((row, i) => [...row, r[i]]);
    for (let c = 0; c < 3; c++) {
      let p = c; for (let i = c + 1; i < 3; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
      [M[c], M[p]] = [M[p], M[c]]; if (Math.abs(M[c][c]) < 1e-30) return [0, 0, 0];
      for (let i = 0; i < 3; i++) if (i !== c) { const f = M[i][c] / M[c][c]; for (let j = c; j < 4; j++) M[i][j] -= f * M[c][j]; }
    }
    return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
  };
  let conv = false;
  for (let it = 0; it < 80; it++) {
    const J = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], F = [0, 0, 0];
    const add = (k, y, z, sg, A) => { const v = [1, yc - y, -z]; for (let i = 0; i < 3; i++) { F[i] += sg * A * v[i]; for (let j = 0; j < 3; j++) J[i][j] += k * A * v[i] * v[j]; } };
    for (const f of fib) { const e = strain(f.y, f.z); if (it === 0 || e > 0) add(Ec, f.y, f.z, it === 0 ? 0 : Ec * e, f.A); }
    for (const b of bz) { const e = strain(b.y, b.z); add(Es, b.y, b.z, Es * e, b.A); }
    const res = [N - F[0], My - F[1], Mz - F[2]];
    const d = solve3(J, res);
    a = [a[0] + d[0], a[1] + d[1], a[2] + d[2]];
    if (it > 1 && Math.abs(d[0]) < 1e-10 && Math.abs(d[1]) < 1e-13 && Math.abs(d[2]) < 1e-13) { conv = true; break; }
  }
  let sc = 0, ss = 0, ssc = 0;
  for (const [y, z] of corners) { const e = strain(y, z); if (e > 0) sc = Math.max(sc, Ec * e); }
  for (const b of bz) { const e = strain(b.y, b.z); ss = Math.max(ss, -Es * e); ssc = Math.max(ssc, Es * e); }
  return { sc, ss, ssc, plane: a.slice(), conv, yc };
}

/* ------------------------------------------------- pełzanie (zał. B) */
function creepCalc(S, m, g) {
  const RH = clamp(S.sls.RH, 20, 100), t0 = Math.max(1, S.sls.t0), cem = S.sls.cem;
  const fcm = m.fcm, h0 = g.h0;
  const alpha = { S: -1, N: 0, R: 1 }[cem] ?? 0;
  const a1 = (35 / fcm) ** 0.7, a2 = (35 / fcm) ** 0.2;
  const phiRH = fcm <= 35 ? 1 + (1 - RH / 100) / (0.1 * Math.cbrt(h0)) : (1 + (1 - RH / 100) / (0.1 * Math.cbrt(h0)) * a1) * a2;
  const bfcm = 16.8 / Math.sqrt(fcm);
  const t0adj = Math.max(0.5, t0 * Math.pow(9 / (2 + Math.pow(t0, 1.2)) + 1, alpha));
  const bt0 = 1 / (0.1 + Math.pow(t0adj, 0.2));
  const phi0 = phiRH * bfcm * bt0;
  const phiCalc = phi0;                  // t = ∞ → β_c(∞, t0) = 1
  const phi = S.sls.phiSel === 'off' ? 0 : S.sls.phiSel === 'manual' ? Math.max(0, S.sls.phi) : phiCalc;
  return { RH, t0, cem, alpha, h0, a1, a2, phiRH, bfcm, t0adj, bt0, phi0, phiCalc, phi, sel: S.sls.phiSel };
}

/* ------------------------------------------------- statyka słupa (I rząd) */
// rozkład momentu M(x) = EI·w″ (x od podstawy, 0…L) od jednostkowych obciążeń w danym schemacie
function unitM(sch, kind, x, L) {
  const s = L - x;
  switch (kind) {
    case 'H':   // siła pozioma w głowicy (kierunek +)
      if (sch === 'cant') return [s, -1];
      if (sch === 'ffs') return [L / 2 - x, -1];
      return [0, 0];
    case 'q':   // obciążenie poziome równomierne na wysokości (kierunek +)
      if (sch === 'cant') return [s * s / 2, -s];
      if (sch === 'pp') return [-x * (L - x) / 2, -(L / 2 - x)];
      if (sch === 'fp') return [-(3 * L * s / 8 - s * s / 2), 3 * L / 8 - s];
      if (sch === 'ff') return [(L * L - 6 * L * x + 6 * x * x) / 12, (-6 * L + 12 * x) / 12];
      if (sch === 'ffs') return [s * s / 2 - L * L / 6, -s];
      return [0, 0];
    case 'Ma':  // moment przyłożony w głowicy (np. mimośród siły N), M(L) = +Ma
      if (sch === 'cant') return [1, 0];
      if (sch === 'pp') return [x / L, 1 / L];
      if (sch === 'fp') return [-0.5 + 1.5 * x / L, 1.5 / L];
      return [0, 0];
  }
  return [0, 0];
}
// pręt o stałej sztywności (MES, elementy belkowe Hermite'a): M(x), V(x) w punktach XI·L od siły poziomej P = 1 ('P')
// lub momentu skupionego C = 1 ('C') przyłożonych na wysokości a; konwencja jak unitM (M = EI·w'', V = dM/dx)
const FE_CACHE = new Map();
function unitFE(sch, L, a, type) {
  const key = `${sch}|${Math.round(L)}|${Math.round(a)}|${type}`;
  if (FE_CACHE.has(key)) return FE_CACHE.get(key);
  const xs = Array.from(new Set(XI.map(x => Math.round(x * L * 1000) / 1000).concat([Math.round(a * 1000) / 1000]))).sort((p, q) => p - q);
  const n = xs.length, ND = 2 * n, K = Array.from({ length: ND }, () => new Float64Array(ND)), F = new Float64Array(ND);
  for (let e = 0; e < n - 1; e++) {
    const h = xs[e + 1] - xs[e], h2 = h * h, h3 = h2 * h;
    const k = [[12 / h3, 6 / h2, -12 / h3, 6 / h2], [6 / h2, 4 / h, -6 / h2, 2 / h], [-12 / h3, -6 / h2, 12 / h3, -6 / h2], [6 / h2, 2 / h, -6 / h2, 4 / h]];
    const id = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K[id[i]][id[j]] += k[i][j];
  }
  const ka = xs.findIndex(x => Math.abs(x - Math.round(a * 1000) / 1000) < 1e-6);
  if (type === 'P') F[2 * ka] = 1; else F[2 * ka + 1] = 1;
  const fix = new Set([0]); if (sch !== 'pp') fix.add(1);
  if (sch === 'pp' || sch === 'fp' || sch === 'ff') fix.add(ND - 2);
  if (sch === 'ff' || sch === 'ffs') fix.add(ND - 1);
  const free = []; for (let i = 0; i < ND; i++) if (!fix.has(i)) free.push(i);
  const m = free.length, A = free.map(i => Float64Array.from(free.map(j => K[i][j]))), b = Float64Array.from(free.map(i => F[i]));
  for (let c = 0; c < m; c++) {
    let pv = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[pv][c])) pv = r;
    if (pv !== c) { const t = A[c]; A[c] = A[pv]; A[pv] = t; const tb = b[c]; b[c] = b[pv]; b[pv] = tb; }
    const d = A[c][c]; if (Math.abs(d) < 1e-30) continue;
    for (let r = c + 1; r < m; r++) { const f = A[r][c] / d; if (!f) continue; for (let j = c; j < m; j++) A[r][j] -= f * A[c][j]; b[r] -= f * b[c]; }
  }
  const xsol = new Float64Array(m);
  for (let r = m - 1; r >= 0; r--) { let v = b[r]; for (let j = r + 1; j < m; j++) v -= A[r][j] * xsol[j]; xsol[r] = Math.abs(A[r][r]) > 1e-30 ? v / A[r][r] : 0; }
  const u = new Float64Array(ND); free.forEach((i, k) => { u[i] = xsol[k]; });
  const el = []; for (let e = 0; e < n - 1; e++) { const h = xs[e + 1] - xs[e], h2 = h * h, wi = u[2 * e], ti = u[2 * e + 1], wj = u[2 * e + 2], tj = u[2 * e + 3];
    el.push({ Ms: -6 / h2 * wi - 4 / h * ti + 6 / h2 * wj - 2 / h * tj, Me: 6 / h2 * wi + 2 / h * ti - 6 / h2 * wj + 4 / h * tj, h }); }
  const M = new Float64Array(NPT + 1), V = new Float64Array(NPT + 1);
  XI.forEach((xi, i) => { const x = Math.round(xi * L * 1000) / 1000, k = xs.findIndex(q => Math.abs(q - x) < 1e-6); const e = el[Math.max(0, k - 1)]; if (!e) return;
    M[i] = k === 0 ? e.Ms : e.Me; V[i] = (e.Me - e.Ms) / e.h; });
  const out = { M, V }; if (FE_CACHE.size > 400) FE_CACHE.clear(); FE_CACHE.set(key, out); return out;
}
// rozkład od jednego obciążenia (wartości charakterystyczne, współczynnik 1): M[], V[] w obu kierunkach, N w głowicy
function itemDist(it, S, g) {
  const L = g.L, out = { Ntop: 0, sw: false, y: { M: new Float64Array(NPT + 1), V: new Float64Array(NPT + 1), tr: false }, z: { M: new Float64Array(NPT + 1), V: new Float64Array(NPT + 1), tr: false } };
  if (it.kind === 'sw') { out.sw = true; return out; }
  // siła pionowa w głowicy albo na wysokości z_N (np. wspornik, belka podparta w połowie wysokości) – mimośród daje moment skupiony
  const hgt = v => (v === '' || v === null || v === undefined || !isFinite(+v)) ? L : clamp(+v * 1000, 0, L);
  const aN = hgt(it.zN), aH = hgt(it.zH), topN = aN >= L - 0.5, topH = aH >= L - 0.5;
  out.Ntop = topN ? it.N * 1e3 : 0;
  if (!topN && it.N) out.Npt = { a: aN, P: it.N * 1e3 };
  const map = { y: { H: it.Hh, q: it.qh, e: it.eh, Mt: it.Myt, Mb: it.Myb, V: it.Vy }, z: { H: it.Hb, q: it.qb, e: it.eb, Mt: it.Mzt, Mzb: 0, Mb: it.Mzb, V: it.Vz } };
  DIRS.forEach(d => {
    const q = map[d], sch = S.buck[d].sch, D = out[d];
    const Hf = (q.H || 0) * 1e3, H = topH ? Hf : 0, qq = q.q || 0, Ma = topN ? out.Ntop * (q.e || 0) : 0, Mt = (q.Mt || 0) * 1e6, Mb = (q.Mb || 0) * 1e6;
    const Cpt = !topN ? it.N * 1e3 * (q.e || 0) : 0, Hpt = !topH ? Hf : 0;
    const fC = Cpt ? unitFE(sch, L, aN, 'C') : null, fP = Hpt ? unitFE(sch, L, aH, 'P') : null;
    D.tr = Math.abs(H) > 0 && (sch === 'cant' || sch === 'ffs') || Math.abs(qq) > 0 || Math.abs(Cpt) > 0 || Math.abs(Hpt) > 0;
    for (let i = 0; i <= NPT; i++) {
      const x = XI[i] * L;
      const uH = unitM(sch, 'H', x, L), uq = unitM(sch, 'q', x, L), uM = unitM(sch, 'Ma', x, L);
      D.M[i] = H * uH[0] + qq * uq[0] + Ma * uM[0] + Mb + (Mt - Mb) * XI[i] + (fC ? Cpt * fC.M[i] : 0) + (fP ? Hpt * fP.M[i] : 0);
      D.V[i] = H * uH[1] + qq * uq[1] + Ma * uM[1] + (Mt - Mb) / L + (fC ? Cpt * fC.V[i] : 0) + (fP ? Hpt * fP.V[i] : 0);
    }
    if (q.V !== undefined && q.V !== '' && q.V !== null && isFinite(+q.V)) D.Vgiven = Math.abs(+q.V) * 1e3;
  });
  // rodzaje obciążeń 2.16+: poziome rozłożone na odcinku (prostokąt / trapez / trójkąt), moment skupiony, temperatura – w płaszczyźnie it.dir
  const dd = it.dir === 'z' ? 'z' : 'y', D = out[dd], sch = S.buck[dd].sch;
  const addU = (kind, f) => { if (!f) return; for (let i = 0; i <= NPT; i++) { const u = unitM(sch, kind, XI[i] * L, L); D.M[i] += f * u[0]; D.V[i] += f * u[1]; } };
  const addFE = (fe, f) => { if (!f) return; for (let i = 0; i <= NPT; i++) { D.M[i] += f * fe.M[i]; D.V[i] += f * fe.V[i]; } };
  if (it.lt === 'q' || it.lt === 'tr' || it.lt === 'tri') {
    const pr = profOf(it, L);
    if (pr.length >= 2 && pr.some(p => Math.abs(p[1]) > 0)) {
      const uni = pr.length === 2 && pr[0][0] < 0.5 && pr[1][0] > L - 0.5 && Math.abs(pr[0][1] - pr[1][1]) < 1e-12;
      if (uni) addU('q', pr[0][1]);
      else { const segs = []; for (let k = 0; k < pr.length - 1; k++) if (pr[k + 1][0] > pr[k][0] + 1e-6) segs.push([pr[k][0], pr[k + 1][0], pr[k][1], pr[k + 1][1]]); addFE(feGen(sch, L, segs, 0), 1); }
      D.tr = true;
    }
  }
  if (it.lt === 'M' && it.C) {
    const a = hgt(it.zC), C = it.C * 1e6;
    if (a >= L - 0.5) addU('Ma', C);                     // moment w głowicy – jak moment od mimośrodu siły N
    else { addFE(unitFE(sch, L, a, 'C'), C); if (a > 0.5) D.tr = true; }
  }
  if (it.lt === 'T' && it.dT) {
    // nierównomierne ogrzanie: krzywizna wymuszona κ = α_T·ΔT/h; momenty tylko w układzie statycznie niewyznaczalnym (sztywność E_cm·I_c – bezpiecznie)
    const gd = g.dir[dd], Ecm = ((CONCRETE[S.mat.concrete] || CONCRETE['C30/37']).Ecm) * 1000, kap = ALPHA_T * it.dT / gd.depth;
    addFE(feGen(sch, L, [], 1), Ecm * gd.I * kap);
    out.therm = { dir: dd, kap, EI: Ecm * gd.I };
  }
  return out;
}
// profil obciążenia poziomego rozłożonego [[z mm, q N/mm (= kN/m)], …] od podstawy; odcinek z1–z2 [m] (puste – cała wysokość)
function profOf(it, L) {
  const zz = v => (v === '' || v === null || v === undefined || !isFinite(+v)) ? null : clamp(+v * 1000, 0, L);
  let a = zz(it.z1), b = zz(it.z2); if (a === null) a = 0; if (b === null) b = L; if (b < a) { const t = a; a = b; b = t; }
  if (b - a < 1) return [];
  if (it.lt === 'q') return [[a, +it.q1 || 0], [b, +it.q1 || 0]];
  if (it.lt === 'tr') return [[a, +it.q1 || 0], [b, +it.q2 || 0]];
  if (it.lt === 'tri') {
    const q = +it.qm || 0;
    if (it.tri === 'up') return [[a, 0], [b, q]];
    if (it.tri === 'down') return [[a, q], [b, 0]];
    let w = it.tri === 'mid' ? (a + b) / 2 : zz(it.zw); if (w === null) w = (a + b) / 2; w = clamp(w, a, b);
    return [[a, 0], [w, q], [b, 0]];
  }
  if (it.lt === 'F') { const v = +(it.dir === 'z' ? it.qb : it.qh) || 0; return v ? [[0, v], [L, v]] : []; }
  return [];
}
// pręt o stałej sztywności EI = 1 (MES, elementy Hermite'a): M(x), V(x) w punktach XI·L od obciążenia rozłożonego liniowo na odcinkach
// segs = [[z_a, z_b, q_a, q_b], …] (N/mm, kierunek +) i krzywizny wymuszonej kT na całej wysokości (M = EI(w'' − κ_T)); wartości w węzłach dokładne
const FEG_CACHE = new Map();
function feGen(sch, L, segs, kT) {
  const key = `${sch}|${Math.round(L)}|${kT}|${segs.map(q => q.map(v => (+v).toFixed(4)).join(',')).join(';')}`;
  if (FEG_CACHE.has(key)) return FEG_CACHE.get(key);
  const r3 = v => Math.round(v * 1000) / 1000;
  const xs = Array.from(new Set(XI.map(x => r3(x * L)).concat(...segs.map(q => [r3(q[0]), r3(q[1])])))).sort((p, q) => p - q);
  const n = xs.length, ND = 2 * n, K = Array.from({ length: ND }, () => new Float64Array(ND)), F = new Float64Array(ND), elq = [];
  for (let e = 0; e < n - 1; e++) {
    const x0 = xs[e], x1 = xs[e + 1], xm = (x0 + x1) / 2, h = x1 - x0, h2 = h * h, h3 = h2 * h;
    let qa = 0, qb = 0;
    segs.forEach(([za, zb, q0, q1]) => { if (xm > za && xm < zb) { const t = v => q0 + (q1 - q0) * (v - za) / (zb - za); qa += t(x0); qb += t(x1); } });
    elq.push([qa, qb]);
    const k = [[12 / h3, 6 / h2, -12 / h3, 6 / h2], [6 / h2, 4 / h, -6 / h2, 2 / h], [-12 / h3, -6 / h2, 12 / h3, -6 / h2], [6 / h2, 2 / h, -6 / h2, 4 / h]];
    const id = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K[id[i]][id[j]] += k[i][j];
    F[id[0]] += h * (7 * qa + 3 * qb) / 20; F[id[1]] += h2 * (3 * qa + 2 * qb) / 60; F[id[2]] += h * (3 * qa + 7 * qb) / 20; F[id[3]] -= h2 * (2 * qa + 3 * qb) / 60;
    F[id[1]] -= kT; F[id[3]] += kT;
  }
  const fix = new Set([0]); if (sch !== 'pp') fix.add(1);
  if (sch === 'pp' || sch === 'fp' || sch === 'ff') fix.add(ND - 2);
  if (sch === 'ff' || sch === 'ffs') fix.add(ND - 1);
  const free = []; for (let i = 0; i < ND; i++) if (!fix.has(i)) free.push(i);
  const m = free.length, A = free.map(i => Float64Array.from(free.map(j => K[i][j]))), b = Float64Array.from(free.map(i => F[i]));
  for (let c = 0; c < m; c++) {
    let pv = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[pv][c])) pv = r;
    if (pv !== c) { const t = A[c]; A[c] = A[pv]; A[pv] = t; const tb = b[c]; b[c] = b[pv]; b[pv] = tb; }
    const d = A[c][c]; if (Math.abs(d) < 1e-30) continue;
    for (let r = c + 1; r < m; r++) { const f = A[r][c] / d; if (!f) continue; for (let j = c; j < m; j++) A[r][j] -= f * A[c][j]; b[r] -= f * b[c]; }
  }
  const xsol = new Float64Array(m);
  for (let r = m - 1; r >= 0; r--) { let v = b[r]; for (let j = r + 1; j < m; j++) v -= A[r][j] * xsol[j]; xsol[r] = Math.abs(A[r][r]) > 1e-30 ? v / A[r][r] : 0; }
  const u = new Float64Array(ND); free.forEach((i, k) => { u[i] = xsol[k]; });
  const el = [];
  for (let e = 0; e < n - 1; e++) {
    const h = xs[e + 1] - xs[e], h2 = h * h, wi = u[2 * e], ti = u[2 * e + 1], wj = u[2 * e + 2], tj = u[2 * e + 3], [qa, qb] = elq[e];
    const Ms = -6 / h2 * wi - 4 / h * ti + 6 / h2 * wj - 2 / h * tj, Me = 6 / h2 * wi + 2 / h * ti - 6 / h2 * wj + 4 / h * tj, Vh = (Me - Ms) / h;
    el.push({ Ms: Ms + h2 * (3 * qa + 2 * qb) / 60 - kT, Me: Me + h2 * (2 * qa + 3 * qb) / 60 - kT, Vs: Vh - h * (7 * qa + 3 * qb) / 20, Ve: Vh + h * (3 * qa + 7 * qb) / 20 });
  }
  const M = new Float64Array(NPT + 1), V = new Float64Array(NPT + 1);
  XI.forEach((xi, i) => { const x = r3(xi * L), k = xs.findIndex(q => Math.abs(q - x) < 1e-6); if (k < 0) return; if (k === 0) { M[i] = el[0].Ms; V[i] = el[0].Vs; } else { M[i] = el[k - 1].Me; V[i] = el[k - 1].Ve; } });
  const out = { M, V }; if (FEG_CACHE.size > 400) FEG_CACHE.clear(); FEG_CACHE.set(key, out); return out;
}

/* ------------------------------------------------------ kombinacje */
function loadItems(S, g) {
  const Lo = S.loads, items = [];
  if (Lo.sw) items.push({ kind: 'sw', name: 'Ciężar własny słupa', id: 'G₀', perm: true, psi: null });
  if (Lo.mode === 'direct') {
    Lo.direct.filter(r => !r.off).forEach((r, i) => items.push(Object.assign({ kind: 'dir', id: 'K' + (i + 1), perm: false }, r, { name: r.name || `Kombinacja ${i + 1}`, eh: 0, eb: 0, Hh: 0, Hb: 0, qh: 0, qb: 0 })));
    return items;
  }
  let nG = 0, nQ = 0;
  const own = Lo.items.map((it, i) => Object.assign({}, it, { src: i })).filter(it => !it.off);
  const same = (a, b) => (a.lt === 'N' || a.lt === 'F' || !a.lt) && a.kind === b.kind && (a.kind !== 'imp' || a.cat === b.cat) && String(a.name || '').trim().toLowerCase() === String(b.name || '').trim().toLowerCase();
  (S.above || []).forEach(q => { if (!q.N) return; const t = own.find(it => same(it, q)); if (t) { t.N = (+t.N || 0) + q.N; t.fromAbove = (t.fromAbove || 0) + q.N; } else own.push(normItem(Object.assign({}, q, { fromAbove: q.N, aboveOnly: true }))); });
  const gById = {}; (Lo.groups || []).forEach(g => { gById[g.id] = g; });
  own.forEach(it => { const perm = it.kind === 'perm', g = it.grp ? gById[it.grp] : null;
    items.push(Object.assign({}, it, { id: perm ? 'G' + (++nG) : 'Q' + (++nQ), perm, psi: perm ? null : psiOf(it), act: perm ? '' : (g ? 'g:' + g.id : 's:' + items.length), srcG: perm && g && g.sep ? g.id : '', gname: g ? grpLabel(g) : '' })); });
  return items;
}
function genCombos(items, Lo) {
  const nI = items.length, U = [], K = [], QP = [];
  const perm = items.map(it => it.perm);
  const mk = (fG, fQ) => { const f = new Float64Array(nI); items.forEach((it, i) => { f[i] = it.perm ? fG : (fQ[i] || 0); }); return f; };
  if (Lo.mode === 'direct') {
    items.forEach((it, i) => {
      if (it.kind !== 'dir') return;
      const f = new Float64Array(nI); f[i] = 1; items.forEach((q, j) => { if (q.kind === 'sw') f[j] = Lo.gG; });
      const fk = new Float64Array(nI), fq = new Float64Array(nI);
      fk[i] = Lo.rk; fq[i] = Lo.rqp; items.forEach((q, j) => { if (q.kind === 'sw') { fk[j] = 1; fq[j] = 1; } });
      U.push({ name: it.name, ref: 'wprost', f, fq, lead: i, desc: it.name });
      K.push({ name: 'char. ≈ ' + it.name, f: fk }); QP.push({ name: 'q-st. ≈ ' + it.name, f: fq });
    });
    return { U, K, QP, capped: false };
  }
  // oddziaływania zmienne: obciążenie bez grupy – osobno; obciążenia jednej grupy – razem (jeden stan, jeden współczynnik)
  const acts = [], byK = {};
  items.forEach((it, i) => { if (it.perm) return; const k = it.act || ('s:' + i); let a = byK[k];
    if (!a) { a = byK[k] = { k, idx: [], i0: i, pm: false, lab: k.startsWith('g:') ? (it.gname || it.id) : it.id }; acts.push(a); }
    a.idx.push(i); if (it.pm) a.pm = true; });
  // stany oddziaływań zmiennych: 0 – brak, +1, −1 (obciążenia działające w obu kierunkach)
  const states = acts.map(a => a.pm ? [0, 1, -1] : [0, 1]);
  let total = states.reduce((a, s) => a * s.length, 1);
  const capped = total > 729;
  const subsets = [];
  if (!capped) {
    for (let t = 0; t < total; t++) {
      let r = t; const st = acts.map((_, k) => { const n = states[k].length; const v = states[k][r % n]; r = Math.floor(r / n); return v; });
      subsets.push(st);
    }
  } else {
    // zbyt wiele kombinacji – wszystkie obciążenia zmienne obecne, wiatr ± (uproszczenie)
    const pmIdx = acts.map((a, k) => a.pm ? k : -1).filter(k => k >= 0);
    for (let t = 0; t < (1 << pmIdx.length); t++) subsets.push(acts.map((a, k) => { const p = pmIdx.indexOf(k); return p < 0 ? 1 : ((t >> p) & 1 ? -1 : 1); }));
  }
  const it0 = k => items[acts[k].i0], psiA = k => it0(k).psi;
  const isH = k => it0(k).kind === 'imp' && it0(k).cat === 'H', isSW = k => it0(k).kind === 'snow' || it0(k).kind === 'wind';
  const seen = new Set();
  const push = (arr, c) => { const k = c.ref + '|' + Array.from(c.f).map(v => v.toFixed(4)).join(','); if (seen.has(k)) return; seen.add(k); arr.push(c); };
  const nm = (st, lead) => acts.map((a, k) => st[k] ? `${st[k] < 0 ? '−' : ''}${a.lab}${k === lead ? '*' : ''}` : '').filter(Boolean).join(', ');
  // źródła oddziaływań stałych: G (ciężar własny i obciążenia stałe bez grupy „osobne źródło”) oraz grupy stałe „osobne źródło” (maks. 3)
  const sepIds = [...new Set(items.filter(it => it.perm && it.srcG).map(it => it.srcG))].slice(0, 3);
  const srcOf = i => sepIds.includes(items[i].srcG) ? items[i].srcG : '';
  const srcLab = id => id ? ((items.find(it => it.srcG === id) || {}).gname || 'grupa') : 'G';
  const srcKeys = [''].concat(sepIds), assigns = [];
  for (let t = 0; t < (1 << srcKeys.length); t++) { const a = {}; srcKeys.forEach((k, j) => { a[k] = (t >> j) & 1 ? 'inf' : 'sup'; }); assigns.push(a); }
  const fGv = (as, xi) => { const f = new Float64Array(nI); items.forEach((it, i) => { if (it.perm) f[i] = as[srcOf(i)] === 'inf' ? Lo.gGinf : xi * Lo.gG; }); return f; };
  const mkv = (fG, fQ) => { const f = new Float64Array(nI); items.forEach((it, i) => { f[i] = it.perm ? fG[i] : (fQ[i] || 0); }); return f; };
  const one = new Float64Array(nI); items.forEach((it, i) => { if (it.perm) one[i] = 1; });
  const sfx = as => { const infs = srcKeys.filter(k => as[k] === 'inf'); if (!sepIds.length) return infs.length ? ', γ_G,inf' : ''; return infs.length ? `, γ_G,inf: ${infs.map(srcLab).join(', ')}` : ''; };
  const fQof = (pres, st, lead, base) => { const fQ = {}; pres.forEach(k => { const v = st[k] * base * (k === lead ? 1 : psiA(k).p0); acts[k].idx.forEach(i => { fQ[i] = v; }); }); return fQ; };
  subsets.forEach(st => {
    const pres = acts.map((a, k) => st[k] !== 0 ? k : -1).filter(k => k >= 0);
    if (pres.some(isH) && pres.some(isSW)) return;          // dach kat. H nie łączy się ze śniegiem / wiatrem
    const fq = new Float64Array(nI); items.forEach((it, i) => { if (it.perm) fq[i] = 1; });
    pres.forEach(k => acts[k].idx.forEach(i => { fq[i] = st[k] * psiA(k).p2; }));
    assigns.forEach(as => {
      const gl = srcKeys.some(k => as[k] === 'inf') ? 'inf' : 'sup', sf = sfx(as);
      if (Lo.comb === '610') {
        const fG = fGv(as, 1);
        if (!pres.length) push(U, { name: `6.10 – G${sepIds.length ? sf : (gl === 'inf' ? ' (γ_G,inf)' : '')}`, ref: '6.10', f: mkv(fG, {}), fq, lead: null, gl });
        pres.forEach(j => push(U, { name: `6.10 – ${nm(st, j)}${sf}`, ref: '6.10', f: mkv(fG, fQof(pres, st, j, Lo.gQ)), fq, lead: acts[j].i0, gl }));
      } else {
        push(U, { name: `6.10a${pres.length ? ' – ' + nm(st, null) : ''}${sf}`, ref: '6.10a', f: mkv(fGv(as, 1), fQof(pres, st, null, Lo.gQ)), fq, lead: null, gl });
        const fG2 = fGv(as, Lo.xi);
        if (!pres.length) push(U, { name: `6.10b${sf}`, ref: '6.10b', f: mkv(fG2, {}), fq, lead: null, gl });
        pres.forEach(j => push(U, { name: `6.10b – ${nm(st, j)}${sf}`, ref: '6.10b', f: mkv(fG2, fQof(pres, st, j, Lo.gQ)), fq, lead: acts[j].i0, gl }));
      }
    });
    // SGU: charakterystyczna (6.14b) i quasi-stała (6.16b)
    if (!pres.length) { push(K, { name: 'char. – G', ref: '6.14b', f: mkv(one, {}) }); push(QP, { name: 'q-st. – G', ref: '6.16b', f: mkv(one, {}) }); }
    pres.forEach(j => push(K, { name: `char. – ${nm(st, j)}`, ref: '6.14b', f: mkv(one, fQof(pres, st, j, 1)) }));
    if (pres.length) { const fQ = {}; pres.forEach(k => acts[k].idx.forEach(i => { fQ[i] = st[k] * psiA(k).p2; })); push(QP, { name: `q-st. – ${nm(st, null)}`, ref: '6.16b', f: mkv(one, fQ) }); }
  });
  return { U, K, QP, capped, total };
}
function comboDesc(c, items) {
  const ff = v => (Math.round(v * 1000) / 1000).toString().replace('.', ',');
  const parts = [], done = new Set();
  items.forEach((it, i) => { const v = c.f[i]; if (!v) return; let id = it.id;
    if (!it.perm && it.act && it.act.startsWith('g:')) { const k = it.act + '|' + v.toFixed(4); if (done.has(k)) return; done.add(k); id = it.gname || id; }   // grupa – jedno oddziaływanie
    parts.push(`${parts.length ? (v < 0 ? ' − ' : ' + ') : (v < 0 ? '−' : '')}${ff(Math.abs(v))}·${id}`); });
  return parts.join('') || '0';
}
// siły I rzędu dla wektora współczynników f
function superpose(dists, items, f, g) {
  const L = g.L, r = { Ntop: 0, Nbot: 0, Nmid: 0, Npts: [], y: { M: new Float64Array(NPT + 1), V: new Float64Array(NPT + 1), tr: false, Vg: 0 }, z: { M: new Float64Array(NPT + 1), V: new Float64Array(NPT + 1), tr: false, Vg: 0 }, swF: 0 };
  for (let k = 0; k < items.length; k++) {
    const a = f[k]; if (!a) continue;
    const d = dists[k];
    if (d.sw) { r.swF = a; continue; }
    r.Ntop += a * d.Ntop;
    if (d.Npt) { const q = r.Npts.find(p => Math.abs(p.a - d.Npt.a) < 1); if (q) q.P += a * d.Npt.P; else r.Npts.push({ a: d.Npt.a, P: a * d.Npt.P }); }
    DIRS.forEach(dd => { const A = r[dd], B = d[dd]; for (let i = 0; i <= NPT; i++) { A.M[i] += a * B.M[i]; A.V[i] += a * B.V[i]; } if (B.tr) A.tr = true; if (B.Vgiven) A.Vg += Math.abs(a) * B.Vgiven; });
  }
  const Np = xi => r.Npts.reduce((s2, p) => s2 + (xi * L < p.a - 0.5 ? p.P : 0), 0);
  r.Nat = xi => r.Ntop + r.swF * g.selfW * L * (1 - xi) + Np(xi);
  r.Nbot = r.Nat(0);
  r.Nmid = r.Nat(0.5);
  return r;
}

/* ------------------------------------- długość wyboczeniowa i smukłość */
function bucklingDir(S, g, dir) {
  const q = S.buck[dir], sc = SCH[q.sch], L = g.L, gd = g.dir[dir];
  const b = { dir, sch: q.sch, schName: sc.name, braced: sc.braced, mode: q.mode, L, i: gd.i };
  if (q.mode === 'beta') { b.beta = Math.max(0.3, q.beta); b.l0 = b.beta * L; }
  else if (q.mode === 'l0') { b.l0 = Math.max(100, num(q.l0, L / 1000) * 1000); b.beta = b.l0 / L; }
  else if (q.mode === 'k') {
    const k1 = Math.max(q.k1, 0.1), k2 = Math.max(q.k2, 0.1);
    b.k1 = k1; b.k2 = k2; b.k1in = q.k1; b.k2in = q.k2;
    if (sc.braced) { b.l0 = 0.5 * L * Math.sqrt((1 + k1 / (0.45 + k1)) * (1 + k2 / (0.45 + k2))); b.eqn = '5.15'; }
    else { const a = Math.sqrt(1 + 10 * k1 * k2 / (k1 + k2)), c = (1 + k1 / (1 + k1)) * (1 + k2 / (1 + k2)); b.la = a; b.lc = c; b.l0 = L * Math.max(a, c); b.eqn = '5.16'; }
    b.beta = b.l0 / L;
  } else { b.beta = sc.beta; b.l0 = sc.beta * L; }
  b.lam = b.l0 / gd.i;
  return b;
}
// imperfekcje (5.2): θ_i = θ_0·α_h·α_m, e_i = θ_i·l_0/2
function imperfection(S, g, B) {
  const lm = g.L / 1000, ah = clamp(2 / Math.sqrt(lm), 2 / 3, 1), am = Math.sqrt(0.5 * (1 + 1 / 1));
  const th = (1 / 200) * ah * am;
  const o = { th0: 1 / 200, ah, am, m: 1, th, mode: S.sec2.imp };
  DIRS.forEach(d => {
    const l0 = B[d].l0;
    if (S.sec2.imp === 'l400') o[d] = l0 / 400;
    else if (S.sec2.imp === 'manual') o[d] = Math.max(0, num(S.sec2.ei, 0));
    else o[d] = th * l0 / 2;
  });
  return o;
}
// kształt rozkładu momentu II rzędu na wysokości (ξ od podstawy), znormalizowany do 1 w przekroju krytycznym
function m2Shape(sch, braced, xi) {
  if (sch === 'cant') return Math.cos(Math.PI * xi / 2);
  if (sch === 'ffs' || !braced) return Math.abs(Math.cos(Math.PI * xi));
  if (sch === 'ff') return Math.max(0, Math.sin(Math.PI * xi));
  if (sch === 'fp') { const k = 4.4934, f = t => Math.sin(k * t) - k * t + k * (1 - Math.cos(k * t)); let mx = 0; for (let i = 0; i <= 40; i++) mx = Math.max(mx, Math.abs(f(i / 40))); return Math.abs(f(xi)) / mx; }
  return Math.sin(Math.PI * xi);
}

/* ------------------------------------- efekty II rzędu w jednym kierunku */
// D – dane kierunku: {B, ei, e0, U (krzywe), g, m, phiInf, dEff, Is, Ic, omega, As, Ac}
// moment obliczeniowy M_Ed(x) kombinacji w kierunku: I rząd + imperfekcja + II rząd (jak wykresy) – N·mm, punkty XI
function momentsOf(R, oc, dir) {
  const r = oc[dir], fr = oc.fr, B = R.buck[dir];
  const M0 = Array.from(fr[dir].M), n = M0.length - 1, M2 = isFinite(r.M2) ? r.M2 : 0;
  const sgn = v => (r.braced ? (r.tr ? r.sg : r.sEnd) : (v !== 0 ? Math.sign(v) : r.sg)) || 1;
  return M0.map((v, i) => v + sgn(v) * Math.max(0, fr.Nat(i / n)) * r.ei + sgn(v) * M2 * m2Shape(B.sch, !!r.braced, i / n));
}
function evalDir(D, S, fr, frq, opts) {
  const m = D.m, g = D.g, B = D.B, L = g.L, dir = D.dir;
  const M0 = fr[dir].M, V0 = fr[dir].V;
  const n = NPT, Mt = M0[n], Mb = M0[0];
  const NE = B.braced ? fr.Nmid : fr.Nbot;
  const NEd = Math.max(0, NE);
  // kierunek najbardziej niekorzystny (znak momentu o największej wartości)
  let iMax = 0; for (let i = 0; i <= n; i++) if (Math.abs(M0[i]) > Math.abs(M0[iMax])) iMax = i;
  const sg = M0[iMax] < 0 ? -1 : 1;
  const topBig = Math.abs(Mt) >= Math.abs(Mb);
  const M02s = topBig ? Mt : Mb, M01s = topBig ? Mb : Mt;
  const sEnd = M02s < 0 ? -1 : M02s > 0 ? 1 : sg;
  const M02 = Math.abs(M02s), M01 = M01s * sEnd;
  // obciążenie poprzeczne – odchyłka od rozkładu liniowego
  let dev = 0, mx = 0; for (let i = 0; i <= n; i++) { dev = Math.max(dev, Math.abs(M0[i] - (Mb + (Mt - Mb) * XI[i]))); mx = Math.max(mx, Math.abs(M0[i])); }
  const tr = fr[dir].tr && dev > 0.005 * mx + 1e3;
  const ei = D.ei, e0 = D.e0;
  const r = { dir, NEd, Ntop: fr.Ntop, Nbot: fr.Nbot, Nmid: fr.Nmid, Mt, Mb, M01, M02, sg, sEnd, tr, ei, e0, braced: B.braced, sch: B.sch, l0: B.l0, lam: B.lam };
  r.Mi = NEd * ei;
  r.M02i = M02 + NEd * ei; r.M01i = M01 + NEd * ei;
  r.M0e = Math.max(0.6 * r.M02i + 0.4 * r.M01i, 0.4 * r.M02i);
  let Mint = 0; for (let i = 0; i <= n; i++) if (XI[i] >= 0.15 - 1e-9 && XI[i] <= 0.85 + 1e-9) Mint = Math.max(Mint, Math.abs(M0[i]));
  r.Mint = Mint;
  if (B.braced) r.M0Ed = tr ? Math.max(r.M0e, Mint + NEd * ei) : r.M0e;
  else r.M0Ed = Math.max(Math.abs(Mb), B.sch === 'cant' ? 0 : Math.abs(Mt)) + NEd * ei;
  // pełzanie efektywne (5.19): φ_ef = φ(∞,t0)·M0Eqp/M0Ed
  if (D.direct) { r.rqp = S.loads.rqp; }
  else if (frq) {
    const Mq = frq[dir].M, Nq = B.braced ? frq.Nmid : frq.Nbot;
    const qa = topBig ? Mq[n] : Mq[0], qb = topBig ? Mq[0] : Mq[n], sq = qa < 0 ? -1 : 1;
    const q2 = Math.abs(qa), q1 = qb * sq;
    let qint = 0; for (let i = 0; i <= n; i++) if (XI[i] >= 0.15 && XI[i] <= 0.85) qint = Math.max(qint, Math.abs(Mq[i]));
    const q2i = q2 + Math.max(0, Nq) * ei, q1i = q1 + Math.max(0, Nq) * ei;
    let Mqp = B.braced ? Math.max(0.6 * q2i + 0.4 * q1i, 0.4 * q2i) : Math.max(Math.abs(Mq[0]), B.sch === 'cant' ? 0 : Math.abs(Mq[n])) + Math.max(0, Nq) * ei;
    if (B.braced && tr) Mqp = Math.max(Mqp, qint + Math.max(0, Nq) * ei);
    r.M0Eqp = Mqp; r.Nqp = Nq;
    r.rqp = r.M0Ed > 1e3 ? Mqp / r.M0Ed : (NEd > 0 ? Nq / NEd : 0);
  } else r.rqp = 0;
  r.rqp = clamp(r.rqp, 0, 2);
  r.phiEf = D.phiInf * r.rqp;
  r.creepIgn = false;
  if (S.sec2.creep === 'ignore' && D.phiInf <= 2 && B.lam <= 75 && NEd > 0 && r.M0Ed / NEd >= g.dir[dir].depth) { r.phiEf = 0; r.creepIgn = true; }
  // smukłość graniczna (5.13N)
  r.n = NEd / (g.Ac * m.fcd);
  r.omega = D.omega;
  r.A = 1 / (1 + 0.2 * r.phiEf);
  r.Bc = Math.sqrt(1 + 2 * r.omega);
  const M01n = M01, M02n = M02;
  r.rm = M02n > 1e3 ? M01n / M02n : 1;
  r.Cmode = !B.braced ? 'unbraced' : tr ? 'transverse' : (M02n < NEd * ei ? 'imp' : 'ends');
  r.C = r.Cmode === 'ends' ? 1.7 - r.rm : 0.7;
  r.lamLim = r.n > 1e-6 ? 20 * r.A * r.Bc * r.C / Math.sqrt(r.n) : Infinity;
  r.slender = B.lam > r.lamLim && NEd > 0;
  // metoda
  r.method = S.sec2.method;
  r.M2 = 0;
  const dEff = D.dEff;
  if (r.slender) {
    if (r.method === 'ns') {
      const k1 = Math.sqrt(m.fck / 20), k2 = Math.min(0.20, r.n * B.lam / 170);
      const rho = D.As / g.Ac;
      let Kc, Ks;
      if (S.sec2.nsVar === 'simple' && rho >= 0.01) { Ks = 0; Kc = 0.3 / (1 + 0.5 * r.phiEf); r.nsEq = '5.26'; }
      else { Ks = 1; Kc = k1 * k2 / (1 + r.phiEf); r.nsEq = '5.22'; }
      const EI = Kc * m.Ecd * D.Ic + Ks * m.Es * D.Is;
      const NB = Math.PI * Math.PI * EI / (B.l0 * B.l0);
      let beta = 1, c0 = null;
      if (B.braced && !tr) { c0 = 8; beta = Math.PI * Math.PI / 8; }
      Object.assign(r, { k1, k2, Kc, Ks, rho, EI, NB, beta, c0 });
      if (NEd >= NB) { r.unstable = true; r.amp = Infinity; r.M2 = Infinity; }
      else { r.amp = 1 + beta / (NB / NEd - 1); r.M2 = r.M0Ed * (r.amp - 1); }
    } else {
      // metoda nominalnej krzywizny (5.8.8); metoda ogólna liczona osobno (słup modelowy)
      const nu = 1 + r.omega, nbal = 0.4;
      const Kr = clamp((nu - r.n) / (nu - nbal), 0, 1);
      const beta = 0.35 + m.fck / 200 - B.lam / 150;
      const Kphi = Math.max(1, 1 + beta * r.phiEf);
      const r0 = m.eyd / (0.45 * dEff);
      const c = +S.sec2.c === 9.87 ? Math.PI * Math.PI : +S.sec2.c;
      const curv = Kr * Kphi * r0;
      const e2 = curv * B.l0 * B.l0 / c;
      Object.assign(r, { nu, nbal, Kr, betaPhi: beta, Kphi, r0, c, curv, e2, d: dEff });
      r.M2 = NEd * e2;
    }
    if (r.method === 'gen' && D.gen) {
      const G = D.gen(r, fr);
      r.gen = G;
      if (G) { if (G.unstable) { r.unstable = true; r.M2 = Infinity; } else r.M2 = Math.max(0, G.M2); }
    }
  }
  // przekroje: podstawa (0), środek (krytyczny wewnętrzny), głowica (1)
  const M2 = r.M2;
  const sec = (key, xi, N, Mfirst, add2) => {
    const Mwith = Math.abs(Mfirst) + Math.max(0, N) * ei + add2;
    const Mmin = S.sec2.e0 ? Math.max(0, N) * e0 : 0;
    return { key, xi, N, M0: Mfirst, Mimp: Math.max(0, N) * ei, M2: add2, M: Math.max(Mwith, Mmin), Mn: Math.abs(Mfirst) + add2, e0gov: Mmin > Mwith, sg: Mfirst !== 0 ? Math.sign(Mfirst) : sg };
  };
  if (B.braced) {
    const Mmid = Math.max(r.M0Ed + M2, r.M01i + 0.5 * M2);
    const mid = { key: 'mid', xi: 0.5, N: fr.Nmid, M0: r.M0Ed - NEd * ei, Mimp: NEd * ei, M2, sg: tr ? sg : sEnd };
    mid.M = Math.max(Mmid, S.sec2.e0 ? Math.max(0, fr.Nmid) * e0 : 0); mid.Mn = Math.max(Mmid - NEd * ei, 0); mid.e0gov = mid.M > Mmid + 1;
    mid.mOpt = r.M01i + 0.5 * M2 > r.M0Ed + M2 ? 'M01+0,5M2' : 'M0Ed+M2';
    r.secs = [sec('base', 0, fr.Nbot, Mb, 0), mid, sec('top', 1, fr.Ntop, Mt, 0)];
  } else {
    const sh = x => m2Shape(B.sch, false, x);
    const Mm = M0[n / 2];
    r.secs = [sec('base', 0, fr.Nbot, Mb, isFinite(M2) ? M2 * sh(0) : Infinity), sec('mid', 0.5, fr.Nmid, Mm, isFinite(M2) ? M2 * sh(0.5) : Infinity), sec('top', 1, fr.Ntop, Mt, isFinite(M2) ? M2 * sh(1) : Infinity)];
  }
  r.MEd = Math.max(...r.secs.map(s => s.M));
  // nośność przekrojów (jednokierunkowo, przy N w przekroju)
  r.secs.forEach(s => {
    const sgn = s.sg || 1;
    const MR = D.U.MRd(s.N, sgn);
    s.MRd = MR; s.u = MR === null ? Infinity : (s.M <= 1 ? 0 : (MR > 0 ? s.M / MR : Infinity));
    if (s.N > D.U.Nmax) s.u = Infinity;
  });
  r.gov = r.secs.reduce((a, s) => (s.u > a.u ? s : a));
  r.u = r.gov.u;
  // ścinanie: V_Ed = max|V0| (+ π·M₂/l₀)
  let Vm = 0; for (let i = 0; i <= n; i++) Vm = Math.max(Vm, Math.abs(V0[i]));
  if (fr[dir].Vg) Vm = Math.max(Vm, fr[dir].Vg);
  r.V0 = Vm; r.V2 = S.sec2.V2 && isFinite(M2) ? Math.PI * M2 / B.l0 : 0; r.VEd = Vm + r.V2;
  return r;
}

/* ------------------------------ metoda ogólna (5.8.6) – słup modelowy */
// zależność M–κ przy stałej sile N: beton wg 3.1.5 z f_cd i E_cd, odkształcenia ×(1 + φ_ef), stal dwuliniowa f_yd
function mkCurve(parts, h, bars, m, N, phiEf) {
  const yc = grossProps(parts).yc, k = 1.05 * m.Ecd * m.ec1 / m.fcd, cr = 1 + phiEf;
  const ecLim = m.ecu1 * cr;
  const sigC = e => { if (e <= 0) return 0; const ee = e / cr; if (ee > m.ecu1) return 0; const eta = ee / m.ec1; return Math.max(0, m.fcd * (k * eta - eta * eta) / (1 + (k - 2) * eta)); };
  const strips = []; parts.forEach(p => { const ns = Math.max(3, Math.round(80 * (p.y1 - p.y0) / h)), dy = (p.y1 - p.y0) / ns; for (let i = 0; i < ns; i++) strips.push({ y: p.y0 + (i + 0.5) * dy, A: p.b * dy }); });
  const force = (e0, kap) => { let F = 0, Mm = 0; for (const s of strips) { const e = e0 + kap * (yc - s.y); const sc = sigC(e); if (sc) { F += sc * s.A; Mm += sc * s.A * (yc - s.y); } } for (const b of bars) { const e = e0 + kap * (yc - b.y); const ss = clamp(m.Es * e, -m.fyd, m.fyd) - sigC(e); F += ss * b.A; Mm += ss * b.A * (yc - b.y); } return [F, Mm]; };
  const solve = kap => { let lo = -0.02, hi = ecLim; for (let i = 0; i < 70; i++) { const mid = (lo + hi) / 2; if (force(mid, kap)[0] < N) lo = mid; else hi = mid; } const e0 = (lo + hi) / 2; const [F, Mm] = force(e0, kap); return { e0, F, M: Mm, ok: Math.abs(F - N) < Math.max(50, 1e-4 * Math.abs(N)) }; };
  const pts = [[0, 0]];
  const kMax = 0.06 / h;
  let prev = 0, peak = 0, kPeak = 0;
  for (let i = 1; i <= 160; i++) {
    const kap = kMax * Math.pow(i / 160, 1.6);
    const s = solve(kap);
    if (!s.ok) break;
    const eTop = s.e0 + kap * yc; if (eTop > ecLim) break;
    if (s.M < prev - 1e-6) { pts.push([kap, s.M]); break; }
    pts.push([kap, s.M]); prev = s.M; if (s.M > peak) { peak = s.M; kPeak = kap; }
  }
  return { pts, Mmax: peak, kPeak };
}
function makeGen(D) {
  const g = D.g, m = D.m, B = D.B, dir = D.dir;
  const parts = g.parts[dir], h = g.dir[dir].depth, bars = D.bars;
  const cache = new Map();
  return (r) => {
    const N = r.NEd; if (!(N > 0)) return { M2: 0 };
    const key = Math.round(N / 2000) + '|' + r.phiEf.toFixed(2);
    let C = cache.get(key); if (!C) { C = mkCurve(parts, h, bars, m, N, r.phiEf); cache.set(key, C); }
    const pts = C.pts; if (pts.length < 3) return { unstable: true, note: 'brak równowagi przekroju przy N_Ed' };
    const kapOf = M => { if (M >= C.Mmax) return null; for (let i = 1; i < pts.length; i++) if (pts[i][1] >= M) { const [k0, m0] = pts[i - 1], [k1, m1] = pts[i]; return k0 + (k1 - k0) * (M - m0) / (m1 - m0); } return null; };
    // słup modelowy: usztywniony – pręt przegubowy o długości l₀ z momentami M01, M02 i łukiem wstępnym e_i;
    // nieusztywniony – wspornik o długości l₀/2 z momentem M0Ed u podstawy i pochyleniem θ_i
    const nS = 40, braced = B.braced;
    const Lm = braced ? B.l0 : B.l0 / 2;
    const xs = Array.from({ length: nS + 1 }, (_, i) => i * Lm / nS);
    const M01 = r.M01, M02 = r.M02, ei = r.ei;
    const M0 = xs.map(x => braced ? (r.tr ? Math.max(r.Mint, M02) * Math.sin(Math.PI * x / Lm) + 0 : M01 + (M02 - M01) * x / Lm) : (r.M0Ed - N * ei));
    const y0 = xs.map(x => braced ? ei * Math.sin(Math.PI * x / Lm) : ei * x / Lm);
    let y = new Float64Array(nS + 1), Mx = new Float64Array(nS + 1);
    for (let it = 0; it < 200; it++) {
      for (let i = 0; i <= nS; i++) Mx[i] = braced ? M0[i] + N * (y0[i] + y[i]) : M0[i] + N * ((y0[nS] + y[nS]) - (y0[i] + y[i]));
      const kap = new Float64Array(nS + 1);
      for (let i = 0; i <= nS; i++) { const kk = kapOf(Math.abs(Mx[i])); if (kk === null) return { unstable: true, Mmax: C.Mmax, note: 'moment przekracza maksimum zależności M–κ (utrata stateczności lub nośności)' }; kap[i] = kk * Math.sign(Mx[i] || 1); }
      // całkowanie krzywizny (y″ = κ – ugięcie w kierunku momentu)
      const yn = new Float64Array(nS + 1), dx = Lm / nS;
      if (braced) { const t = new Float64Array(nS + 1); for (let i = 1; i <= nS; i++) t[i] = t[i - 1] + (kap[i - 1] + kap[i]) / 2 * dx; const w = new Float64Array(nS + 1); for (let i = 1; i <= nS; i++) w[i] = w[i - 1] + (t[i - 1] + t[i]) / 2 * dx; for (let i = 0; i <= nS; i++) yn[i] = -(w[i] - w[nS] * i / nS); }
      else { const t = new Float64Array(nS + 1); for (let i = 1; i <= nS; i++) t[i] = t[i - 1] + (kap[i - 1] + kap[i]) / 2 * dx; for (let i = 1; i <= nS; i++) yn[i] = yn[i - 1] + (t[i - 1] + t[i]) / 2 * dx; }
      let dmax = 0; for (let i = 0; i <= nS; i++) { dmax = Math.max(dmax, Math.abs(yn[i] - y[i])); y[i] = 0.5 * y[i] + 0.5 * yn[i]; }
      if (dmax < 0.02 && it > 3) break;
      if (it === 199) return { unstable: true, Mmax: C.Mmax, note: 'brak zbieżności iteracji (utrata stateczności)' };
    }
    let Mmax = 0; for (let i = 0; i <= nS; i++) Mmax = Math.max(Mmax, Math.abs(Mx[i]));
    const M0max = braced ? r.M0Ed : r.M0Ed;
    const ymax = braced ? Math.max(...Array.from(y).map(Math.abs)) : Math.abs(y[nS]);
    return { M2: Math.max(0, Mmax - M0max), Mtot: Mmax, ymax, Lm, Mmax: C.Mmax, curve: pts };
  };
}

/* ------------------------------------------------ odporność ogniowa (metoda A) */
function fireCalc(S, g, m, lay, R) {
  const F = S.fire;
  if (F.R === '-' || !lay.n) return null;
  const tab = FIRE_COL[F.R];
  const b = g.round ? g.D : g.dmin, a = lay.a;
  const NEdMax = R.NEdMax;
  const NEdFi = F.eta * NEdMax;
  const uAx = R.radUtil || 1;
  const muAuto = clamp(F.eta * uAx, 0.05, 1);
  const mu = F.muSel === 'manual' ? F.mu : muAuto;
  const o = { R: F.R, Rreq: FIRE_MIN[F.R], b, a, eta: F.eta, NEdFi, mu, muAuto, uAx, side: F.side };
  // wymagane a dla danego b w kolumnie tablicy
  const aReqCol = list => { if (!list || !list.length) return null; if (b < list[0][0] - 1e-6) return null; let ar = list[0][1], need8 = !!list[0][2]; for (let i = 1; i < list.length; i++) { if (b >= list[i][0]) { ar = list[i][1]; need8 = !!list[i][2]; } else { const [b0, a0] = list[i - 1], [b1, a1] = list[i]; ar = a0 + (a1 - a0) * (b - b0) / (b1 - b0); need8 = !!list[i][2] || !!list[i - 1][2]; break; } } return { a: ar, need8 }; };
  if (F.side === 'one') {
    const [bmin, amin] = tab[3]; o.bmin = bmin; o.amin = amin; o.tabOk = b >= bmin && a >= amin - 1e-6;
  } else {
    const cols = [0.2, 0.5, 0.7].map((u, i) => ({ u, r: aReqCol(tab[i]) }));
    let r;
    if (mu <= 0.2) r = cols[0].r;
    else if (mu > 0.7 + 1e-9) r = null;
    else { const j = mu <= 0.5 ? 0 : 1; const A = cols[j], Bc = cols[j + 1]; if (A.r && Bc.r) { const t = (mu - A.u) / (Bc.u - A.u); r = { a: A.r.a + t * (Bc.r.a - A.r.a), need8: A.r.need8 || Bc.r.need8 }; } else r = Bc.r && mu >= Bc.u - 1e-9 ? Bc.r : null; }
    o.aReq = r ? r.a : null; o.need8 = r ? r.need8 : false;
    o.bmin = (() => { const j = mu <= 0.2 ? 0 : mu <= 0.5 ? 1 : 2; return tab[j] && tab[j].length ? tab[j][0][0] : null; })();
    o.tabOk = !!r && a >= r.a - 1e-6 && (!r.need8 || lay.n >= 8);
  }
  // warunki stosowania metody A
  const l0fi = F.l0fiK * g.L;
  o.l0fi = l0fi;
  o.emax = S.coef.eMaxFi * (g.round ? g.D : g.dmin);
  o.approx = g.ring ? 'Tablica 5.2a i wzór (5.7) dotyczą przekrojów pełnych – dla przekroju pierścieniowego wynik przybliżony (b = D).' : g.isPoly ? 'Tablica 5.2a dotyczy przekrojów prostokątnych i kołowych – dla przekroju złożonego przyjęto b = najmniejsza grubość ramienia, b′ = 4A_c/u (ocena przybliżona).' : '';
  o.e = R.e0fi || 0;
  o.rho = lay.As / g.Ac;
  o.condL = l0fi <= 3000 + 1e-6; o.condE = o.e <= o.emax + 1e-6; o.condA = lay.As < 0.04 * g.Ac;
  // wzór (5.7)
  const omega = lay.As * m.fyd / (g.Ac * m.fcd);
  const bp = g.round ? g.D : 4 * g.Ac / g.u;
  const Reta = 83 * (1 - mu * (1 + omega) / (0.85 / m.acc + omega));
  const Ra = 1.60 * (clamp(a, 25, 80) - 30);
  const Rl = 9.60 * (5 - clamp(l0fi / 1000, 2, 6));
  const Rb = 0.09 * clamp(bp, 200, 450);
  const Rn = lay.n > 4 ? 12 : 0;
  const sum = Reta + Ra + Rl + Rb + Rn;
  const Rcalc = sum > 0 ? 120 * Math.pow(sum / 120, 1.8) : 0;
  Object.assign(o, { omega, bp, Reta, Ra, Rl, Rb, Rn, Rcalc, formOk: Rcalc >= o.Rreq, formValid: a >= 25 && a <= 80 && bp >= 200 && bp <= 450 && l0fi <= 6000 && (g.round || g.isPoly || g.dmax <= 1.5 * g.dmin) });
  o.ok = o.condE && o.condA && ((o.condL && o.tabOk) || (o.formValid && o.formOk));
  return o;
}

/* ------------------------------------------------ zakotwienia i zakłady */
function anchCalc(S, m, lay, cov, tension) {
  const dia = lay.dmax, eta2 = dia <= 32 ? 1 : (132 - dia) / 100, eta1 = 1.0;
  const fbd = 2.25 * eta1 * eta2 * m.fctdBond;
  const sigma = m.fyd;
  const lbrqd = dia / 4 * sigma / fbd;
  const a6 = S.det.lap === '50' ? 1.4 : 1.5;
  // ściskanie: α1…α5 = 1
  const l0minC = Math.max(0.3 * a6 * lbrqd, 15 * dia, 200);
  const l0C = Math.max(a6 * lbrqd, l0minC);
  // rozciąganie: α1 = 1 (pręt prosty), α2 = 1 (bezpiecznie), α3 = α5 = 1
  const l0T = Math.max(a6 * lbrqd, l0minC);
  const l0 = ceilTo(tension ? Math.max(l0T, l0C) : l0C, 10);
  const lbminC = Math.max(0.6 * lbrqd, 10 * dia, 100);
  const lbdC = Math.max(lbrqd, lbminC);
  const lbminT = Math.max(0.3 * lbrqd, 10 * dia, 100);
  const cd = Math.min((lay.cmin !== undefined ? lay.cmin : cov.cnom) + lay.dt, 50);
  const al1 = cd > 3 * dia ? 0.7 : 1.0;
  const lbdT = Math.max(al1 * lbrqd, lbminT);
  const lbd = Math.max(lbdC, tension ? lbdT : 0);
  // długość zakładu zadana ręcznie (kliknięcie wymiaru zakładu na rysunku) – sprawdzana z wymaganą
  const l0req = l0, l0man = S.det.l0Man !== 'auto' && S.det.l0Man > 0;
  return { dia, eta1, eta2, fbd, sigma, lbrqd, a6, l0minC, l0C, l0T, l0: l0man ? ceilTo(S.det.l0Man, 10) : l0, l0req, l0man, tension, lbminC, lbdC, lbminT, al1, lbdT, lbd, cd };
}

/* ----------------------------------------------- strzemiona i zestawienie stali */
function tiesCalc(S, g, lay, anch, sh) {
  const dt = lay.dt, dminL = lay.dmin, dmaxL = lay.dmax;
  const dtReq = Math.max(6, dmaxL / 4);
  const scl = Math.min(20 * dminL, g.dmin, 400);
  const sclRed = 0.6 * scl;
  let sAuto = floorTo(scl, 25); if (sAuto < 100) sAuto = floorTo(scl, 10);
  let sShear = sh && sh.sMaxShear ? sh.sMaxShear : Infinity;
  const sMan = S.stir.s === 'auto' ? null : S.stir.s;
  let s = sMan !== null ? sMan : Math.min(sAuto, sShear >= 1e9 ? Infinity : floorTo(sShear, 10));
  s = Math.max(50, s);
  let sRed = floorTo(Math.min(sclRed, s), sclRed < 100 ? 10 : 25); if (sRed < 50) sRed = floorTo(sclRed, 5);
  sRed = Math.max(40, Math.min(sRed, s));
  const sRedMan = S.stir.sRed !== 'auto' && S.stir.sRed > 0 ? Math.max(40, S.stir.sRed) : null; if (sRedMan) sRed = sRedMan;
  const L = g.L;
  const zB0 = g.dmax;                                       // strefa przy stropie / fundamencie (9.5.3(4))
  const lapZone = dmaxL > 14 ? anch.l0 + 4 * dmaxL : 0;     // strefa zakładu (9.5.3(4), 8.7.4.2(4))
  const zBotReq = Math.min(L, Math.max(zB0, lapZone)), zTopReq = Math.min(L - zBotReq, zB0);
  const zMan = S.stir.zB !== 'auto' || S.stir.zT !== 'auto';
  const zBot = S.stir.zB !== 'auto' ? Math.min(L, S.stir.zB) : zBotReq, zTop = Math.min(L - zBot, S.stir.zT !== 'auto' ? S.stir.zT : zB0);
  const zMid = Math.max(0, L - zBot - zTop);
  const first = 50;
  const pos = [];
  const fill = (a, b, sp) => { const n = Math.max(1, Math.ceil((b - a) / sp - 1e-9)); for (let i = 0; i <= n; i++) pos.push(a + (b - a) * i / n); return (b - a) / n; };
  const pB = fill(first, Math.max(first + 1, zBot), sRed);
  let pM = null; if (zMid > 1) pM = fill(zBot, L - zTop, s);
  const pT = fill(L - zTop, L - first, sRed);
  const P = Array.from(new Set(pos.map(v => Math.round(v)))).sort((a, b) => a - b);
  const sets = P.length;
  // długości
  const c = S.env.cnomSel === 'manual' ? num(S.env.cnomVal, 30) : null;
  return { dt, dtReq, scl, sclRed, sAuto, sShear, sMan, s, sRed, sRedMan, zBot, zTop, zMid, zBotReq, zTopReq, zMan, lapZone, zB0, pos: P, sets, pB, pM, pT, cman: c };
}
// odgięcie prętów słupa dolnego w węźle stropu (butelkowanie): pręty ściskane przechodzą do słupa wyżej na długość zakładu l₀,
// odsunięte do wnętrza o e_k = ⌀ (pręty słupa wyżej układane obok, na tej samej otulinie) + zmniejszenie przekroju słupa wyżej;
// nachylenie odgięcia ≤ 1:6 (praktyka wykonawcza, np. IStructE / PN-B-03264 – pręty odgięte w węźle), odgięcie w strefie stropu
// (koniec – na poziomie górnej powierzchni stropu); przy zmniejszeniu przekroju > 75 mm – zamiast odgięcia osobne pręty startowe
function crankCalc(S, g, lay) {
  if (S.det.top !== 'cont' || !lay.n || g.isPoly) return null;
  const d = lay.dmax, up = S.upSec;
  let red = 0;
  const tp = (S.geom.parts || []).find(p => p.z1 * 1000 >= g.L - 1), B0 = tp ? tp.b : g.b, H0 = tp ? tp.h : g.h, D0 = tp ? tp.D : g.D;   // przekrój w głowicy (odcinek zmiennego przekroju)
  if (up && up.shape !== 'other') { if (g.round && up.shape === 'circ' && up.D) red = Math.max(0, (D0 - up.D) / 2); else if (!g.round && up.shape === 'rect' && up.b && up.h) red = Math.max(0, (B0 - up.b) / 2, (H0 - up.h) / 2); }
  const zT = g.L + S.det.hTop;
  if (S.det.crank === 'off') return { off: true, red, d, ek: 0, lk: 0, z0: zT, z1: zT };
  if (red > 75) return { sep: true, red, d, ek: 0, lk: 0, z0: zT, z1: zT };
  const ek = d + red, lk = Math.ceil(6 * ek / 10) * 10, z0 = zT - lk;
  return { ek, lk, z0, z1: zT, red, d, slope: 6, inSlab: lk <= S.det.hTop, Fh: 1 / 6 };
}
function schedule(S, g, lay, cov, anch, ties, crank) {
  const rows = [], dt = lay.dt, c = cov.cnom;
  // prosty odcinek haka: automatycznie max(10⌀; 75 mm) (praktyka wykonawcza; minimum wg rys. 8.5: 135° – max(5⌀; 50), 90° – max(10⌀; 70)) albo zadany
  const extOf = (d, man) => (man !== 'auto' && man > 0 ? man : Math.max(10 * d, 75));
  const hook = extOf(dt, S.stir.ext), pExt = d => extOf(d, S.stir.pinExt);
  const hookMin = S.stir.hookA === 90 ? Math.max(10 * dt, 70) : Math.max(5 * dt, 50);
  const L = g.L, top = S.det.top, base = S.det.base;
  const groups = {}; lay.bars.forEach(b => { groups[b.d] = (groups[b.d] || 0) + 1; });
  const dias = Object.keys(groups).map(Number).sort((a, b) => b - a);
  let pos = 0;
  const bendLeg = d => Math.max(12 * d, 150);
  // wypust nad stropem (zakład z prętami słupa wyżej) i prętów startowych nad fundamentem: l₀ ± zmiana zadana ręcznie
  const lapTop = Math.max(0, anch.l0 + (S.det.dTop || 0)), lapSt = Math.max(0, anch.l0 + (S.det.dSt || 0));
  dias.forEach(d => {
    const n = groups[d];
    const lTopStraight = top === 'cont' ? S.det.hTop + lapTop : S.det.hTop - c - dt - d;
    const straight = L + lTopStraight;
    const legAuto = top === 'anch' ? ceilTo(Math.max(bendLeg(d), anch.lbd - (S.det.hTop - c)), 10) : 0;
    const leg = top === 'anch' ? (S.det.legTop !== 'auto' ? S.det.legTop : legAuto) : 0;
    if (top === 'cont' && crank && crank.sep) {
      // zmiana przekroju > 75 mm: pręty słupa dolnego kończą się w stropie, słup wyżej – osobne pręty startowe zakotwione w słupie dolnym
      const st = S.det.hTop - c - dt - d;
      rows.push({ pos: ++pos, kind: 'main', name: 'Pręty podłużne słupa', d, n, len: ceilTo(L + st, 10), straight: ceilTo(L + st, 10), leg: 0, shape: 'I' });
      rows.push({ pos: ++pos, kind: 'startUp', name: 'Pręty startowe słupa wyżej', d, n, len: ceilTo(anch.lbd + S.det.hTop + lapTop, 10), straight: ceilTo(anch.lbd + S.det.hTop + lapTop, 10), leg: 0, shape: 'I', up: true, lapTop });
      return;
    }
    if (top === 'cont' && crank && crank.ek > 0) {
      const a = crank.z0, inc = Math.hypot(crank.lk, crank.ek), b = lapTop;
      rows.push({ pos: ++pos, kind: 'main', name: 'Pręty podłużne słupa (odgięte)', d, n, len: ceilTo(a + inc + b, 10), straight: ceilTo(a, 10), a: ceilTo(a, 10), b: ceilTo(b, 10), ek: crank.ek, lk: crank.lk, leg: 0, shape: 'K', lapTop });
      return;
    }
    rows.push({ pos: ++pos, kind: 'main', name: 'Pręty podłużne słupa', d, n, len: ceilTo(straight + leg, 10), straight: ceilTo(straight, 10), leg, legAuto, shape: top === 'anch' ? 'L' : 'I', lapTop: top === 'cont' ? lapTop : 0 });
  });
  if (base === 'found') dias.forEach(d => {
    const n = groups[d];
    const inF = S.det.inF !== 'auto' ? Math.min(S.det.inF, S.det.hF - S.det.cF - 20) : S.det.hF - S.det.cF - 2 * 10;   // nad siatką dolną fundamentu
    const foot = S.det.footF !== 'auto' ? S.det.footF : ceilTo(Math.max(15 * d, 200), 10);
    const above = lapSt + (S.det.kicker || 0);
    rows.push({ pos: ++pos, kind: 'start', name: 'Pręty startowe (w fundamencie)', d, n, len: ceilTo(inF + above + foot, 10), straight: ceilTo(inF + above, 10), leg: foot, inF, above, lapSt, footAuto: ceilTo(Math.max(15 * d, 200), 10), inFAuto: S.det.hF - S.det.cF - 20, shape: 'L' });
  });
  // strzemiona: okrągłe (albo spirala), zamknięte obwodowe, wewnętrzne, romb; szpilki – każdy element z własną średnicą i hakami
  const spiral = g.round && S.stir.rk === 'spiral';
  const hoop = (Dt, nm) => {
    if (!spiral) { rows.push({ pos: ++pos, kind: 'tie', name: nm, d: dt, n: ties.sets, len: ceilTo(Math.PI * Dt + 2 * hook, 10), hook, hookMin, shape: 'O', Dt }); return; }
    // spirala: zwoje o skoku jak rozstaw strzemion w strefach + po jednym zwoju zamykającym na końcach + haki
    const P = ties.pos; let Ls = 0; for (let i = 0; i < P.length - 1; i++) Ls += Math.hypot(Math.PI * Dt, P[i + 1] - P[i]);
    rows.push({ pos: ++pos, kind: 'tie', name: nm.replace('Strzemiona okrągłe zewnętrzne', 'Spirala zewnętrzna').replace('Strzemiona okrągłe wewnętrzne', 'Spirala wewnętrzna').replace('Strzemiona okrągłe', 'Spirala'), d: dt, n: 1, len: ceilTo(Ls + 2 * Math.PI * Dt + 2 * hook, 10), hook, hookMin, shape: 'H', Dt, turns: Math.max(1, P.length - 1) + 2, pitch: ties.s, pitchRed: ties.sRed, spiral: true });
  };
  const cf = lay.cf || { top: c, bot: c, lft: c, rgt: c };
  const rtie = (t, nm) => { const bt = (t.x1 - t.x0) - (g.isPoly ? 2 * c : cf.lft + cf.rgt) - dt, ht = (t.y1 - t.y0) - (g.isPoly ? 2 * c : cf.top + cf.bot) - dt; rows.push({ pos: ++pos, kind: 'tie', name: nm, d: dt, n: ties.sets, len: ceilTo(2 * (bt + ht) + 2 * hook, 10), hook, hookMin, shape: 'S', bt, ht, hA: S.stir.hookA, hB: S.stir.hookA }); };
  if (g.circ) hoop(g.D - 2 * c - dt, 'Strzemiona okrągłe');
  else if (g.ring) { hoop(g.D - 2 * c - dt, 'Strzemiona okrągłe zewnętrzne'); if (lay.Rti) hoop(2 * lay.Rti, 'Strzemiona okrągłe wewnętrzne'); }
  else if (g.isPoly) g.ties.forEach(t => rtie(t, `Strzemiona zamknięte – ${t.name}`));
  else rtie(g.ties[0], 'Strzemiona zamknięte');
  const hkMinOf = (a, d) => (a === 90 ? Math.max(10 * d, 70) : Math.max(5 * d, 50));
  const grpRows = (items, keyOf, mk) => { const G = new Map(); items.forEach(it => { const k = keyOf(it); if (!G.has(k)) G.set(k, []); G.get(k).push(it); }); [...G.values()].forEach(list => rows.push(Object.assign({ pos: ++pos }, mk(list[0], list.length)))); };
  const DIRN = { h: 'w kierunku h', b: 'w kierunku b' };
  grpRows(lay.inner || [], q => [q.dir, Math.round(q.x1 - q.x0), Math.round(q.y1 - q.y0), q.dp, q.hA, q.hB].join('|'), (q, n) => { const bt = q.x1 - q.x0, ht = q.y1 - q.y0, hk = extOf(q.dp, S.stir.ext);
    return { kind: 'tie', sub: 'inner', name: `Strzemiona wewnętrzne (${DIRN[q.dir]})`, d: q.dp, n: n * ties.sets, len: ceilTo(2 * (bt + ht) + 2 * hk, 10), hook: hk, hookMin: hkMinOf(q.hA, q.dp), shape: 'S', bt, ht, hA: q.hA, hB: q.hB, man: q.man }; });
  grpRows(lay.diamond || [], q => [q.dp, q.hA].join('|'), (q, n) => { const P = q.pts, per = P.reduce((a, p, i) => a + Math.hypot(P[(i + 1) % 4][0] - p[0], P[(i + 1) % 4][1] - p[1]), 0), hk = extOf(q.dp, S.stir.ext);
    return { kind: 'tie', sub: 'diamond', name: 'Strzemiona – romb', d: q.dp, n: n * ties.sets, len: ceilTo(per + 2 * hk, 10), hook: hk, hookMin: hkMinOf(q.hA, q.dp), shape: 'D', dw: P[1][0] - P[3][0], dh: P[2][1] - P[0][1], hA: q.hA, hB: q.hB, man: q.man }; });
  if (g.isPoly && lay.pins.length) {
    grpRows(lay.pins, p => [ceilTo(p.len + 2 * pExt(p.dp), 10), p.dp, p.hA, p.hB].join('|'), (p, n) => ({ kind: 'pin', name: 'Szpilki', d: p.dp, n: n * ties.sets, len: ceilTo(p.len + 2 * pExt(p.dp), 10), hook: pExt(p.dp), hookMin: Math.max(hkMinOf(p.hA, p.dp), hkMinOf(p.hB, p.dp)), shape: 'P', hA: p.hA, hB: p.hB, man: p.man }));
  } else if (lay.pins.length) {
    const straight = p => p.A && p.B ? Math.hypot(p.B.x - p.A.x, p.B.y - p.A.y) + p.A.R + p.B.R : (p.dir === 'h' ? g.h - cf.top - cf.bot : g.b - cf.lft - cf.rgt);
    grpRows(lay.pins, p => [p.dir, ceilTo(straight(p) + 2 * pExt(p.dp), 10), p.dp, p.hA, p.hB].join('|'), (p, n) => ({ kind: 'pin', name: `Szpilki (${DIRN[p.dir]})`, d: p.dp, n: n * ties.sets, len: ceilTo(straight(p) + 2 * pExt(p.dp), 10), hook: pExt(p.dp), hookMin: Math.max(hkMinOf(p.hA, p.dp), hkMinOf(p.hB, p.dp)), shape: 'P', hA: p.hA, hB: p.hB, man: p.man }));
  }
  rows.forEach(r => { r.tot = r.n * r.len / 1000; r.kg = r.tot * massPerM(r.d); r.steel = r.kind === 'tie' || r.kind === 'pin' ? 'W' : 'L'; });
  const byD = {}; rows.forEach(r => { const k = r.steel + r.d; byD[k] = byD[k] || { d: r.d, steel: r.steel, m: 0, kg: 0 }; byD[k].m += r.tot; byD[k].kg += r.kg; });
  const tot = rows.reduce((a, r) => a + r.kg, 0);
  const tooLong = rows.filter(r => S.det.Lmax > 0 && r.len > S.det.Lmax * 1000);
  return { rows, byD: Object.values(byD).sort((a, b) => a.steel.localeCompare(b.steel) || a.d - b.d), tot, hook, hookMin, tooLong, lapTop: top === 'cont' ? lapTop : null, lapSt: base === 'found' ? lapSt : null };
}

/* ======================================================================
   GŁÓWNA PROCEDURA
   ====================================================================== */
function calc(S0, opts) {
  opts = opts || {};
  const S = normalize(S0);
  const R = { S, errors: [], warns: [], infos: [], checks: [] };
  const m = R.m = materials(S);
  const g = R.g = geomCalc(S, R);
  if (R.errors.length) return R;
  const dt0 = tieDia(S);
  const cov = R.cov = coverCalc(S, m, S.reb.set ? rebDmax(S) : 12, dt0);
  const lay = R.lay = layoutBars(S, g, cov, m);
  { const lim = lay.n > 1 && isFinite(lay.minClear) ? lay.minClear - 5 : Infinity, sel = [32, 22, 16, 8].find(v => v <= lim) || 8; R.dg = { auto: S.mat.dgAuto, lim, sel: S.mat.dgAuto ? sel : S.mat.dg }; }
  R.bare = !lay.n;
  const cr = R.creep = creepCalc(S, m, g);
  // długości wyboczeniowe, imperfekcje
  const B = R.buck = { y: bucklingDir(S, g, 'y'), z: bucklingDir(S, g, 'z') };
  const imp = R.imp = imperfection(S, g, B);
  // obciążenia i kombinacje
  const items = R.items = loadItems(S, g);
  const dists = R.dists = items.map(it => itemDist(it, S, g));
  const C = R.combos = genCombos(items, S.loads);
  if (!C.U.length) R.warns.push('Brak obciążeń – dodaj obciążenia w zakładce Dane.');
  if (C.capped) R.infos.push(`Liczba wariantów obciążeń zmiennych przekracza 729 – przyjęto wszystkie obciążenia zmienne jednocześnie (obciążenia dwukierunkowe ±).`);
  // dane kierunków
  const dirs = R.dirs = {};
  DIRS.forEach(d => {
    const gd = g.dir[d], bars = barsDir(lay, g, d);
    const D = { dir: d, g, m, B: B[d], ei: imp[d], e0: Math.max(gd.depth / 30, 20), phiInf: cr.phi, bars, direct: S.loads.mode === 'direct' };
    D.As = lay.As; D.omega = lay.As * m.fyd / (g.Ac * m.fcd);
    const ycG = gd.depth / 2;
    D.Is = bars.reduce((a, b) => a + b.A * (b.y - ycG) ** 2, 0);
    D.Ic = gd.I;
    D.is = lay.As > 0 ? Math.sqrt(D.Is / lay.As) : 0;
    D.dEff = gd.depth / 2 + D.is;
    D.U = lay.n ? makeDirULS(g.parts[d], gd.depth, bars, m) : makeDirULS(g.parts[d], gd.depth, [], m);
    if (S.sec2.method === 'gen' && lay.n) D.gen = makeGen(D);
    dirs[d] = D;
  });
  R.NRd0 = g.Ac * m.fcd + lay.As * m.fyd;
  if (lay.n) R.bx = makeBiax(g.parts.y, barsDir(lay, g, 'y'), m, g.xc);
  // przekroje T i L: nośność w płaszczyźnie przy zerowym momencie w drugiej płaszczyźnie (oś obojętna obrócona, metoda włókien)
  if (lay.n && g.isPoly) DIRS.forEach(d => {
    const U = dirs[d].U, nG = 24, lo = U.Nmin, hi = U.Nmax, Ns = [], P = [], Q = [];
    for (let i = 0; i <= nG; i++) { const N = lo + (hi - lo) * (0.5 * (1 - Math.cos(Math.PI * i / nG))); Ns.push(N); }
    Ns.forEach((N, i) => { const e = i === 0 || i === nG; P.push(e ? Math.max(0, U.MRd(N, 1)) : R.bx.pure(N, d, 1)); Q.push(e ? Math.max(0, U.MRd(N, -1)) : R.bx.pure(N, d, -1)); });
    const look = (arr, N) => { if (N < lo - 1e-6 || N > hi + 1e-6) return null; let k = 0; while (k < nG - 1 && Ns[k + 1] < N) k++; const t = Ns[k + 1] > Ns[k] ? (N - Ns[k]) / (Ns[k + 1] - Ns[k]) : 0; const a = arr[k], b = arr[k + 1]; if (a === null || b === null) return null; return Math.max(0, a + t * (b - a)); };
    U.parMRd = U.MRd; U.MRd = (N, sg) => look(sg < 0 ? Q : P, N); U.rotTab = { Ns, P, Q };
  });
  // ocena wszystkich kombinacji SGN
  const res = R.res = [];
  C.U.forEach((c, ci) => {
    const fr = superpose(dists, items, c.f, g);
    const frq = c.fq ? superpose(dists, items, c.fq, g) : null;
    const ry = evalDir(dirs.y, S, fr, frq), rz = evalDir(dirs.z, S, fr, frq);
    const o = { ci, c, fr, y: ry, z: rz };
    o.biax = biaxQuick(R, o);
    o.u = Math.max(ry.u, rz.u, o.biax.u539 || 0);
    res.push(o);
  });
  R.NEdMax = res.length ? Math.max(...res.map(o => o.fr.Nbot)) : 0;
  R.NEdMin = res.length ? Math.min(...res.map(o => o.fr.Ntop)) : 0;
  // zmienny przekrój na wysokości słupa (odcinki o innym przekroju): te same pręty w geometrii odcinka, nośność M_Rd(N_Ed) odcinka
  // przy M_Ed(z) (z imperfekcją i efektami II rzędu przekroju podstawowego) i N_Ed(z) w punktach odcinka
  R.parts = []; R.partRes = [];
  if ((S.geom.parts || []).length && (S.geom.shape === 'rect' || S.geom.shape === 'circ')) {
    S.geom.parts.forEach((p, pi) => {
      const z0 = clamp(p.z0, 0, S.geom.L) * 1000, z1 = clamp(p.z1, 0, S.geom.L) * 1000; if (z1 - z0 < 1) return;
      const Sp = JSON.parse(JSON.stringify(S)); Sp.geom.parts = []; if (S.geom.shape === 'rect') { Sp.geom.b = p.b; Sp.geom.h = p.h; } else Sp.geom.D = p.D;
      const Rp = { errors: [], warns: [], infos: [] }; let gp; try { gp = geomCalc(Sp, Rp); } catch (e) { gp = null; }
      if (!gp || Rp.errors.length) { R.warns.push(`Odcinek ${pi + 1} zmiennego przekroju: ${Rp.errors.join(' ') || 'błędne wymiary'}`); return; }
      const lp = layoutBars(Sp, gp, cov, m), U = {};
      DIRS.forEach(d => { U[d] = makeDirULS(gp.parts[d], gp.dir[d].depth, lay.n ? barsDir(lp, gp, d) : [], m); });
      R.parts.push({ pi, z0, z1, g: gp, lay: lp, U, S: Sp, lab: S.geom.shape === 'rect' ? `${p.b}×${p.h}` : `⌀${p.D}` });
    });
    R.parts.forEach(P => DIRS.forEach(d => {
      let best = null;
      res.forEach(o => {
        const tot = momentsOf(R, o, d), n = tot.length - 1, zs = [P.z0, (P.z0 + P.z1) / 2, P.z1].concat(XI.map(x => x * g.L).filter(z => z > P.z0 && z < P.z1));
        zs.forEach(z => {
          const xi = clamp(z / g.L, 0, 1), i = Math.round(xi * n), N = o.fr.Nat(xi), e0 = Math.max(P.g.dir[d].depth / 30, 20), Mv = tot[i];
          const M = Math.max(Math.abs(Mv), S.sec2.e0 ? Math.max(0, N) * e0 : 0), MRd = P.U[d].MRd(N, Mv >= 0 ? 1 : -1), u = MRd === null ? Infinity : MRd > 0 ? M / MRd : (M > 0 ? Infinity : 0);
          if (!best || u > best.u) best = { u, z, M, MRd: MRd === null ? 0 : MRd, N, ci: o.ci, c: o.c };
        });
      });
      if (best) R.partRes.push(Object.assign({ P, d }, best));
    }));
  }
  // zginanie ukośne – metoda włókien dla kombinacji decydujących
  if (lay.n && res.length && !opts.fast) {
    const cand = res.slice().sort((a, b) => (b.biax.u539 || b.u) - (a.biax.u539 || a.u)).slice(0, 4);
    cand.forEach(o => { o.biax.fib = fiberBiax(R, o); });
  }
  // ścinanie
  R.sh = shearCalc(R, S);
  // strzemiona, zakotwienia
  const tension = res.some(o => hasTension(R, o));
  R.anch = anchCalc(S, m, lay.n ? lay : Object.assign({}, lay, { dmax: 16 }), cov, tension);
  const gT = R.parts && R.parts.length ? Object.assign({}, g, { dmin: Math.min(g.dmin, ...R.parts.map(P => P.g.dmin)) }) : g;   // rozstaw strzemion – także w odcinkach o mniejszym przekroju
  R.ties = tiesCalc(S, gT, lay.n ? lay : Object.assign({}, lay, { dmin: 12, dmax: 12, dt: dt0 }), R.anch, R.sh);
  // SGU
  R.sls = lay.n && S.sls.check !== false ? slsCalc(R, S) : null;
  // odporność ogniowa
  if (lay.n && res.length) {
    const gv = res.reduce((a, o) => (o.fr.Nbot > a.fr.Nbot ? o : a));
    R.radUtil = radialUtil(R, gv);
    const Nf = gv.fr.Nbot; R.e0fi = Nf > 0 ? Math.max(Math.abs(gv.y.Mb), Math.abs(gv.y.Mt), Math.abs(gv.z.Mb), Math.abs(gv.z.Mt)) / Nf : 0;
  }
  R.fire = lay.n ? fireCalc(S, g, m, lay, R) : null;
  R.crank = lay.n ? crankCalc(S, g, lay) : null;
  R.sched = lay.n ? schedule(S, g, lay, cov, R.anch, R.ties, R.crank) : null;
  checksCalc(R, S);
  const bad = R.checks.filter(c => c.status === 'fail');
  R.ok = !R.errors.length && !bad.length && res.length > 0;
  R.maxUtil = R.checks.filter(c => c.status !== 'info' && isFinite(c.ratio) && ETA_IDS.has(c.id) && (c.id !== 'biaxF' || S.sec2.biax === 'fiber')).reduce((a, c) => Math.max(a, c.ratio), 0);
  return R;
}

// czy pod obciążeniem obliczeniowym występuje rozciąganie (przekrój niezarysowany, krawędź najbardziej rozciągana)
function hasTension(R, o) {
  const g = R.g, Wy = g.Iy / Math.max(g.yc, g.h - g.yc), Wz = g.Iz / Math.max(g.xc, g.b - g.xc);
  return [0, 1, 2].some(i => { const sy = o.y.secs[i], sz = o.z.secs[i]; return sy.N / g.Ac - sy.M / Wy - sz.Mn / Wz < 0 || sy.N / g.Ac - sy.Mn / Wy - sz.M / Wz < 0; });
}
// SGU: przekrój zarysowany przy zginaniu w jednej płaszczyźnie z siłą N (ściskanie +), M ≥ 0 – ściskana krawędź y = 0
function crackedUni(parts, h, bars, N, M, Ec, Es) {
  const yc = grossProps(parts).yc;
  const st = x => { // oś obojętna na głębokości x; κ z równowagi momentów względem środka, potem N
    const strips = []; parts.forEach(p => { const ns = 40, dy = (p.y1 - p.y0) / ns; for (let i = 0; i < ns; i++) strips.push({ y: p.y0 + (i + 0.5) * dy, A: p.b * dy }); });
    let FN = 0, FM = 0; // dla κ = 1: ε(y) = (x − y)
    strips.forEach(s => { const e = x - s.y; if (e > 0) { FN += Ec * e * s.A; FM += Ec * e * s.A * (yc - s.y); } });
    bars.forEach(b => { const e = x - b.y; FN += Es * e * b.A; FM += Es * e * b.A * (yc - b.y); });
    return { FN, FM };
  };
  // szukane x: stosunek M/N równy FM/FN (mimośród)
  const target = N !== 0 ? M / N : Infinity;
  const f = x => { const q = st(x); return N !== 0 ? q.FM - target * q.FN : q.FN; };
  let lo = 1e-3 * h, hi = 20 * h, flo = f(lo), fhi = f(hi);
  if (flo * fhi > 0) { const q = st(hi); const k = N / q.FN; return { x: hi, k, sc: Ec * k * hi, ss: 0, full: true }; }
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2, fm = f(mid); if (fm * flo > 0) { lo = mid; flo = fm; } else hi = mid; }
  const x = (lo + hi) / 2, q = st(x), k = N !== 0 ? N / q.FN : M / q.FM;
  const ymax = Math.max(...bars.map(b => b.y));
  return { x, k, sc: Ec * k * x, ss: Math.max(0, -Es * k * (x - ymax)) };
}
// 5.8.9 – uproszczone kryteria i wzór (5.39) w przekrojach podstawy, środka i głowicy
function biaxQuick(R, o) {
  const g = R.g, m = R.m, lay = R.lay, S = R.S;
  const out = { secs: [], u539: 0 };
  const NRd = R.NRd0;
  const lamOk = R.buck.y.lam / R.buck.z.lam <= 2 && R.buck.z.lam / R.buck.y.lam <= 2;
  ['base', 'mid', 'top'].forEach((k, i) => {
    const sy = o.y.secs[i], sz = o.z.secs[i], N = sy.N;
    const cases = [
      { imp: 'y', My: sy.M, Mz: sz.Mn },
      { imp: 'z', My: sy.Mn, Mz: sz.M },
    ];
    const ry = R.dirs.y.U.MRd(N, sy.sg || 1), rz = R.dirs.z.U.MRd(N, sz.sg || 1);
    const ratio = NRd > 0 ? N / NRd : 0;
    const a = g.round ? 2 : ratio <= 0.1 ? 1.0 : ratio >= 1 ? 2.0 : ratio <= 0.7 ? 1.0 + (ratio - 0.1) / 0.6 * 0.5 : 1.5 + (ratio - 0.7) / 0.3 * 0.5;
    cases.forEach(cs => {
      const ey = N > 0 ? cs.Mz / N : Infinity, ez = N > 0 ? cs.My / N : Infinity;   // e_y – w kierunku b (od M_z), e_z – w kierunku h (od M_y)
      const relB = ey / g.beq, relH = ez / g.heq;
      const rr = relH > 0 ? relB / relH : Infinity;
      const eccOk = rr <= 0.2 || rr >= 5;
      cs.relB = relB; cs.relH = relH; cs.rr = rr; cs.lamOk = lamOk; cs.eccOk = eccOk; cs.req = !(lamOk && eccOk);
      cs.MRdy = ry; cs.MRdz = rz; cs.a = a; cs.NRd = NRd; cs.ratio = ratio;
      cs.v = (ry === null || rz === null) ? Infinity : Math.pow(cs.Mz / Math.max(rz, 1e-9), a) + Math.pow(cs.My / Math.max(ry, 1e-9), a);
      if (cs.Mz < 1 && cs.My < 1) cs.v = 0;
    });
    const gov = cases.reduce((p, q) => ((q.req ? q.v : -1) > (p.req ? p.v : -1) ? q : p));
    out.secs.push({ key: k, N, cases, gov });
  });
  out.gov = out.secs.reduce((p, q) => ((q.gov.req ? q.gov.v : -1) > (p.gov.req ? p.gov.v : -1) ? q : p));
  out.req = out.secs.some(s => s.cases.some(c => c.req));
  out.u539 = out.req ? Math.max(...out.secs.map(s => Math.max(...s.cases.map(c => c.req ? c.v : 0)))) : 0;
  return out;
}
function fiberBiax(R, o) {
  const bx = R.bx; let best = null;
  o.biax.secs.forEach(s => s.cases.forEach(cs => {
    const sy = o.y.secs.find(q => q.key === s.key), sz = o.z.secs.find(q => q.key === s.key);
    const My = cs.My * (sy.sg || 1), Mz = cs.Mz * (sz.sg || 1);
    const u = bx.util(s.N, My, Mz);
    if (!best || u.u > best.u) best = { u: u.u, MRd: u.MRd, N: s.N, My, Mz, key: s.key, imp: cs.imp };
  }));
  return best;
}
// wykorzystanie „promieniowe” (N i M zwiększane proporcjonalnie) – do μ_fi
function radialUtil(R, o) {
  let worst = 0;
  DIRS.forEach(d => {
    const s = o[d].gov; if (!s || !(s.N > 0)) return;
    const U = R.dirs[d].U, sg = s.sg || 1;
    const fits = k => { const M = U.MRd(k * s.N, sg); return M !== null && M >= k * s.M; };
    if (!fits(1)) { worst = Math.max(worst, 1); return; }
    let lo = 1, hi = 50; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    worst = Math.max(worst, 1 / lo);
  });
  return worst || 0;
}

/* ------------------------------------------------------------ ścinanie */
function shearCalc(R, S) {
  const g = R.g, m = R.m, lay = R.lay, out = {};
  if (!R.res.length) return out;
  let sMaxShear = Infinity;
  DIRS.forEach(d => {
    const gd = g.dir[d];
    const gov = R.res.reduce((a, o) => (o[d].VEd > a[d].VEd ? o : a));
    const VEd = gov[d].VEd;
    const Nmin = gov.fr.Ntop, Nmax = gov.fr.Nbot;
    let bw, dd;
    if (g.round) { bw = g.ring ? 2 * g.t : g.D; dd = g.D / 2 + 2 * (lay.Rs || g.D / 2 - 50) / Math.PI; }
    else { bw = g.isPoly ? gd.wmin : gd.width; const bars = barsDir(lay, g, d); dd = bars.length ? Math.max(...bars.map(b => b.y)) : gd.depth - 50; }
    const z = 0.9 * dd;
    const bars = barsDir(lay, g, d);
    const Asl = bars.filter(b => b.y > gd.depth / 2 + 1).reduce((a, b) => a + b.A, 0);
    const k = Math.min(2, 1 + Math.sqrt(200 / dd));
    const rhoL = Math.min(0.02, Asl / (bw * dd));
    const scp = Math.min(Math.max(Nmin, -1e12) / g.Ac, 0.2 * m.fcd);
    const CRd = 0.18 / m.gc, k1 = 0.15;
    const vmin = 0.035 * Math.pow(k, 1.5) * Math.sqrt(m.fck);
    const VRdc1 = (CRd * k * Math.cbrt(100 * rhoL * m.fck) + k1 * scp) * bw * dd;
    const VRdc2 = (vmin + k1 * scp) * bw * dd;
    const VRdc = Math.max(VRdc1, VRdc2, 0);
    const acwOf = sc => { const r = sc / m.fcd; if (r <= 0) return 1; if (r <= 0.25) return 1 + r; if (r <= 0.5) return 1.25; return Math.max(0, 2.5 * (1 - r)); };
    const acw = Math.min(acwOf(Math.max(0, Nmin) / g.Ac), acwOf(Math.max(0, Nmax) / g.Ac));
    const legs = g.round ? 2 : lay.legs[d];
    const Asw = !g.round && lay.Asw ? lay.Asw[d] : legs * area(lay.dt);
    const VRdmaxOf = cot => acw * bw * z * m.nu1 * m.fcd / (cot + 1 / cot);
    let cot = 2.5; while (cot > 1 && VRdmaxOf(cot) < VEd) cot = Math.max(1, cot - 0.05);
    const VRdmax = VRdmaxOf(cot);
    const sReq = VEd > VRdc ? Asw * z * m.fywd * cot / VEd : Infinity;
    if (VEd > VRdc) sMaxShear = Math.min(sMaxShear, sReq);
    out[d] = { gov, VEd, V0: gov[d].V0, V2: gov[d].V2, bw, d: dd, z, Asl, k, rhoL, scp, CRd, k1, vmin, VRdc1, VRdc2, VRdc, acw, legs, Asw, cot, VRdmax, sReq, needs: VEd > VRdc, Nmin, Nmax };
  });
  out.sMaxShear = sMaxShear;
  return out;
}
function shearFinal(R) {
  const sh = R.sh, m = R.m, ties = R.ties;
  DIRS.forEach(d => { const q = sh[d]; if (!q) return; q.s = ties.s; q.VRds = q.Asw / ties.s * q.z * m.fywd * q.cot; });
}

/* ---------------------------------------------------------------- SGU */
function slsCalc(R, S) {
  const g = R.g, m = R.m, lay = R.lay, C = R.combos, dists = R.dists, items = R.items;
  const bars = barsDir(lay, g, 'y'), xc = g.xc, parts = g.parts.y;
  const Wy = g.Iy / Math.max(g.yc, g.h - g.yc), Wz = g.Iz / Math.max(g.xc, g.b - g.xc);
  const proxy = fr => [0, NPT / 2, NPT].map(i => ({ i, N: fr.Nat(XI[i]), My: fr.y.M[i], Mz: fr.z.M[i] }));
  const pick = (list, Ec) => {
    const all = []; list.forEach(c => { const fr = superpose(dists, items, c.f, g); proxy(fr).forEach(p => all.push(Object.assign(p, { c }))); });
    const pc = q => Math.max(0, q.N) / g.Ac + Math.abs(q.My) / Wy + Math.abs(q.Mz) / Wz;
    const ps = q => Math.abs(q.My) / Wy + Math.abs(q.Mz) / Wz - q.N / g.Ac;
    const sel = new Set([...all.slice().sort((a, b) => pc(b) - pc(a)).slice(0, 3), ...all.slice().sort((a, b) => ps(b) - ps(a)).slice(0, 3)]);
    let wc = null, ws = null;
    sel.forEach(q => { const r = elasticBiax(parts, bars, xc, Ec, m.Es, q.N, q.My, q.Mz); const o = Object.assign({}, q, r); if (!wc || r.sc > wc.sc) wc = o; if (!ws || r.ss > ws.ss) ws = o; });
    return { wc, ws };
  };
  const phi = R.creep.phi;
  const Eeff = m.Ecm / (1 + phi);
  const K = C.K.length ? pick(C.K, m.Ecm) : null;
  const KL = C.K.length ? pick(C.K, Eeff) : null;
  const Q = C.QP.length ? pick(C.QP, Eeff) : null;
  const o = { Eeff, K, KL, Q };
  o.sck = K && K.wc ? K.wc.sc : 0;
  o.ssk = Math.max(K && K.ws ? K.ws.ss : 0, KL && KL.ws ? KL.ws.ss : 0);
  o.scqp = Q && Q.wc ? Q.wc.sc : 0;
  o.ssqp = Q && Q.ws ? Q.ws.ss : 0;
  o.lim = { sck: S.coef.k1 * m.fck, scqp: S.coef.k2 * m.fck, ssk: S.coef.k3 * m.fyk };
  o.needSck = ['XD1', 'XD2', 'XD3', 'XS1', 'XS2', 'XS3'].includes(R.cov.exp) || (S.env.expF && S.env.expF !== '-');
  // szerokość rys (7.3.4) – gdy w kombinacji quasi-stałej pręty są rozciągane
  if (Q && Q.ws && Q.ws.ss > 1) {
    const q = Q.ws; const dir = Math.abs(q.My) / Wy >= Math.abs(q.Mz) / Wz ? 'y' : 'z';
    const gd = g.dir[dir], Mv = dir === 'y' ? q.My : q.Mz, sg = Mv >= 0 ? 1 : -1;
    const bd = barsDir(lay, g, dir), bb = sg > 0 ? bd : bd.map(b => Object.assign({}, b, { y: gd.depth - b.y }));
    const cu = crackedUni(g.parts[dir], gd.depth, bb, q.N, Math.abs(Mv), Eeff, m.Es);
    const x = clamp(cu.x, 1, gd.depth);
    const dmax = Math.max(...bb.map(b => b.y));
    const ht = Math.max(1, Math.min(2.5 * (gd.depth - dmax), (gd.depth - x) / 3, gd.depth / 2));
    const tens = bb.filter(b => b.y >= gd.depth - ht - 1e-6);
    const AsT = Math.max(tens.reduce((a, b) => a + b.A, 0), bb.filter(b => b.y >= dmax - 1).reduce((a, b) => a + b.A, 0));
    const Aceff = gd.width * ht;
    const rho = Math.max(AsT / Aceff, 1e-4);
    const ae = m.Es / m.Ecm, kt = 0.4, fct = m.fctm;
    const ss = Math.max(cu.ss, 0);
    const de1 = (ss - kt * fct / rho * (1 + ae * rho)) / m.Es, de2 = 0.6 * ss / m.Es;
    const de = Math.max(de1, de2);
    const c = (lay.cmin !== undefined ? lay.cmin : R.cov.cnom) + lay.dt, phiB = lay.dmax;
    const k1 = 0.8, k2 = 0.5, k3 = 3.4, k4 = 0.425;
    const spacing = g.round ? (lay.faces.c ? lay.faces.c.ctc : 0) : g.isPoly ? lay.ctcMax : (dir === 'y' ? lay.faces.b.ctc : lay.faces.h.ctc);
    let sr = k3 * c + k1 * k2 * k4 * phiB / rho, srNote = '7.11';
    if (spacing > 5 * (c + phiB / 2)) { sr = 1.3 * (gd.depth - x); srNote = '7.14'; }
    const wk = sr * de;
    o.wk = { dir, N: q.N, M: Math.abs(Mv), x, ht, AsT, Aceff, rho, ae, kt, fct, ss, de1, de2, de, c, phiB, sr, srNote, wk, wmax: WMAX[R.cov.exp] || 0.3, spacing, k1, k2, k3, k4, cname: q.c.name };
  }
  return o;
}

/* --------------------------------------------------------------- sprawdzenia */
const ETA_IDS = new Set(['My', 'Mz', 'biax', 'biaxF', 'Nmax', 'stab', 'Vy', 'Vz', 'Vmaxy', 'Vmaxz', 'sck', 'ssk', 'wk', 'scqp', 'gen', 'Mpart']);
function checksCalc(R, S) {
  const C = R.checks, g = R.g, m = R.m, lay = R.lay, cov = R.cov;
  const add = (grp, id, name, ref, Ed, Rd, unit, opt) => {
    opt = opt || {};
    const ratio = opt.ratio !== undefined ? opt.ratio : (opt.rel === '≥' ? (Ed > 0 ? (Rd > 0 ? Ed / Rd : Infinity) : 0) : (Rd > 0 ? Ed / Rd : (Ed > 0 ? Infinity : 0)));
    const status = opt.status || (ratio <= 1 + 1e-6 ? 'ok' : (opt.soft ? 'warn' : 'fail'));
    // klucz stały (bez wartości liczbowych w nazwie) – znaczniki „sprawdzone” w Podsumowaniu
    let key = id + '|' + String(name).replace(/\d+(?:[.,]\d+)?/g, '#'); while (C.some(q => q.key === key)) key += '+';
    C.push({ grp, id, name, ref, Ed, Rd, unit, ratio, status, rel: opt.rel || '≤', note: opt.note || '', fmt: opt.fmt, at: opt.at || null, sec: opt.sec || null, key });
    return C[C.length - 1];
  };
  const gK = 'Otulina i trwałość', gD = 'Konstrukcja (rozdz. 8 i 9.5)', gN = 'SGN – ściskanie ze zginaniem', gS = 'SGN – smukłość i efekty II rzędu', gV = 'SGN – ścinanie', gU = 'SGU – naprężenia i rysy', gF = 'Odporność ogniowa (PN-EN 1992-1-2)';
  // otulina
  add(gK, 'cnom', 'Otulina nominalna c_nom (do strzemion)', '4.4.1', cov.reqR, cov.cnom, 'mm', { rel: '≥', note: cov.manual ? `przyjęto ręcznie; wymagane ${cov.req.toFixed(0)} mm → ${cov.reqR} mm` : `wymagane ${cov.req.toFixed(0)} mm → zaokr. ${cov.reqR} mm`, sec: 'cov' });
  if (lay.cf) ['top', 'bot', 'lft', 'rgt'].forEach(k => { if (S.env.cf && S.env.cf[k] !== 'auto') add(gK, 'cnomF', `Otulina boku ${FACE_N[k]} c_nom (zadana dla boku)`, '4.4.1', cov.reqR, lay.cf[k], 'mm', { rel: '≥', note: `wymagane ${cov.reqR} mm`, sec: 'cov', at: { face: k } }); });
  if (R.dg && R.dg.auto) add(gK, 'dg', `Maksymalny wymiar kruszywa d_g = ${R.dg.sel} mm (dobrany automatycznie)`, '8.2(2)', R.dg.sel, isFinite(R.dg.lim) ? R.dg.lim : 999, 'mm', { status: 'info', ratio: 0, note: isFinite(R.dg.lim) ? `najmniejszy prześwit prętów ${Math.round(R.dg.lim + 5)} mm → d_g ≤ ${Math.round(R.dg.lim)} mm; typoszereg 8 / 16 / 22 / 32 mm` : 'brak ograniczenia od prześwitu prętów – przyjęto 32 mm', sec: 'cov' });
  const mc = add(gK, 'minclass', 'Minimalna klasa betonu dla ekspozycji', 'Zał. E', classIdx(cov.minCls), classIdx(S.mat.concrete), '', { rel: '≥', soft: true, ratio: cov.minOk ? 0 : 1.01, status: cov.minOk ? 'ok' : 'warn', note: `${S.mat.concrete} vs min. ${cov.minCls} (${cov.minFrom})`, fmt: 'text', sec: 'cov' });
  mc.EdTxt = cov.minCls; mc.RdTxt = S.mat.concrete;
  if (g.wall) add(gD, 'wall', 'Element o h > 4b – ściana, nie słup (9.5.1)', '9.5.1', g.dmax / g.dmin, 4, '', { soft: true, note: 'zastosuj wymagania dla ścian (9.6)', sec: 'det' });
  if (!lay.n) {
    add(gD, 'bare', 'Brak zbrojenia podłużnego – dobierz zbrojenie', '9.5.2', 1, 0, '', { ratio: Infinity, status: 'fail', note: 'zakładka Przekrój i zbrojenie: „Dobierz zbrojenie”', sec: 'det' });
  }
  const res = R.res;
  if (!res.length) return;
  // --- SGN: odcinki zmiennego przekroju (te same pręty w geometrii odcinka)
  (R.partRes || []).forEach(q => {
    const P = q.P, pl = q.d === 'y' ? 'h' : 'b', zt = `${(P.z0 / 1000).toFixed(2)}–${(P.z1 / 1000).toFixed(2)} m`;
    add(gN, 'Mpart', `Odcinek ${P.pi + 1} (z = ${zt}, ${P.lab}) – zginanie z siłą podłużną w płaszczyźnie ${pl}: M_Ed ≤ M_Rd(N_Ed)`, '6.1', q.M / 1e6, q.MRd / 1e6, 'kNm', { ratio: q.u, note: `z = ${(q.z / 1000).toFixed(2)} m; N_Ed = ${(q.N / 1e3).toFixed(1)} kN; ${q.c.name}; II rząd – dla przekroju podstawowego`, at: { part: P.pi, dir: q.d }, sec: 'uls' + q.d });
  });
  (R.parts || []).forEach(P => {
    if (P.lay.issues.length) add(gD, 'fitP', `Odcinek ${P.pi + 1} (${P.lab}) – rozmieszczenie prętów`, '8.2', 1, 0, '', { ratio: Infinity, status: 'fail', note: P.lay.issues.join('; '), fmt: 'text', at: { part: P.pi }, sec: 'det' });
    if (lay.n && P.lay.minClear < P.lay.smin - 0.5) add(gD, 'spP', `Odcinek ${P.pi + 1} (${P.lab}) – odstęp prętów w świetle ≥ max(⌀; d_g + 5 mm; 20 mm)`, '8.2(2)', P.lay.smin, P.lay.minClear, 'mm', { rel: '≥', at: { part: P.pi }, sec: 'det' });
    DIRS.forEach(d => { if (P.g.dir[d].i < g.dir[d].i - 1) add(gS, 'lamPart', `Odcinek ${P.pi + 1} (${P.lab}) ma mniejszy promień bezwładności w płaszczyźnie ${d === 'y' ? 'h' : 'b'} niż przekrój podstawowy`, '5.8.3.2', g.dir[d].i, P.g.dir[d].i, 'mm', { rel: '≥', soft: true, status: 'warn', ratio: g.dir[d].i / P.g.dir[d].i, note: 'smukłość i efekty II rzędu liczone dla przekroju podstawowego – przyjmij mniejszy przekrój jako podstawowy (bezpiecznie) albo skróć odcinek', at: { part: P.pi }, sec: 'slen' }); });
    if (R.ties && P.g.dmin < g.dmin && R.ties.s > Math.min(20 * lay.dmin, P.g.dmin, 400) + 0.5) add(gD, 'stP', `Odcinek ${P.pi + 1} (${P.lab}) – rozstaw strzemion s ≤ min(20⌀; b; 400 mm)`, '9.5.3(3)', R.ties.s, Math.min(20 * lay.dmin, P.g.dmin, 400), 'mm', { at: { part: P.pi }, sec: 'ties' });
  });
  // --- SGN: zginanie z siłą podłużną (jednokierunkowo)
  const govOf = d => res.reduce((a, o) => (o[d].u > a[d].u ? o : a));
  if (lay.n) {
    DIRS.forEach(d => {
      const o = govOf(d), r = o[d], s = r.gov;
      const nm = d === 'y' ? 'Zginanie z siłą podłużną w płaszczyźnie h: M_Ed,y ≤ M_Rd,y(N_Ed)' : 'Zginanie z siłą podłużną w płaszczyźnie b: M_Ed,z ≤ M_Rd,z(N_Ed)';
      const where = { base: 'podstawa', mid: 'strefa środkowa', top: 'głowica' }[s.key];
      add(gN, d === 'y' ? 'My' : 'Mz', nm, '6.1', s.M / 1e6, s.MRd === null ? 0 : s.MRd / 1e6, 'kNm', { ratio: s.u, note: `${where}; N_Ed = ${(s.N / 1e3).toFixed(1)} kN; ${o.c.name}`, at: { ci: o.ci, dir: d, sec: s.key }, sec: 'uls' + d });
    });
    // nośność na ściskanie osiowe
    const oN = res.reduce((a, o) => (o.fr.Nbot > a.fr.Nbot ? o : a));
    const Nmax = Math.min(R.dirs.y.U.Nmax, R.dirs.z.U.Nmax);
    add(gN, 'Nmax', 'Ściskanie: N_Ed ≤ N_Rd (przekrój, ε_c ≤ ε_c2)', '6.1(5)', oN.fr.Nbot / 1e3, Nmax / 1e3, 'kN', { note: oN.c.name, at: { ci: oN.ci }, sec: 'ulsN' });
    // zginanie ukośne
    const ob = res.reduce((a, o) => ((o.biax.u539 || 0) > (a.biax.u539 || 0) ? o : a));
    if (!ob.biax.req) add(gN, 'biax', 'Zginanie ukośne – kryteria 5.38a, 5.38b spełnione (sprawdzenie osobno w kierunkach wystarcza)', '5.8.9(3)', 0, 1, '', { ratio: 0, status: 'ok', note: 'λ_y/λ_z ≤ 2, λ_z/λ_y ≤ 2 i stosunek mimośrodów względnych ≤ 0,2 lub ≥ 5 we wszystkich kombinacjach', fmt: 'text', sec: 'biax' });
    else {
      const cs = ob.biax.gov.gov;
      add(gN, 'biax', 'Zginanie ukośne: (M_Edz/M_Rdz)^a + (M_Edy/M_Rdy)^a ≤ 1,0', '5.8.9(4)', ob.biax.u539, 1, '', { note: `a = ${cs.a.toFixed(2)}; ${{ base: 'podstawa', mid: 'strefa środkowa', top: 'głowica' }[ob.biax.gov.key]}; imperfekcja w kierunku ${cs.imp === 'y' ? 'h' : 'b'}; ${ob.c.name}`, at: { ci: ob.ci, sec: ob.biax.gov.key }, sec: 'biax' });
    }
    const fibs = res.filter(o => o.biax.fib).map(o => ({ o, f: o.biax.fib }));
    if (fibs.length) {
      const w = fibs.reduce((a, q) => (q.f.u > a.f.u ? q : a));
      const asCheck = S.sec2.biax === 'fiber';
      add(gN, 'biaxF', 'Zginanie ukośne – kontur nośności M_y–M_z przy N_Ed (metoda włókien)', '6.1', Math.hypot(w.f.My, w.f.Mz) / 1e6, w.f.MRd / 1e6, 'kNm', { ratio: w.f.u, status: asCheck ? undefined : 'info', note: `${{ base: 'podstawa', mid: 'strefa środkowa', top: 'głowica' }[w.f.key]}; N_Ed = ${(w.f.N / 1e3).toFixed(1)} kN; ${asCheck ? 'kryterium decydujące (wybór w opcjach)' : 'sprawdzenie dokładne – informacyjnie (decyduje wzór 5.39)'}`, at: { ci: w.o.ci, sec: w.f.key }, sec: 'biax' });
    }
    // --- smukłość
    DIRS.forEach(d => {
      const o = res.reduce((a, q) => ((q[d].lam / q[d].lamLim) > (a[d].lam / a[d].lamLim) ? q : a));
      const r = o[d];
      add(gS, 'lam' + d, `Smukłość w płaszczyźnie ${d === 'y' ? 'h' : 'b'}: λ = l₀/i ≤ λ_lim (efekty II rzędu ${r.slender ? 'uwzględnione' : 'pomijalne'})`, '5.8.3.1', r.lam, r.lamLim, '', { status: 'info', ratio: r.lam / r.lamLim, note: `l₀ = ${(r.l0 / 1000).toFixed(2)} m; ${o.c.name}`, at: { ci: o.ci, dir: d }, sec: 'slen' + d });
      if (S.sec2.method === 'ns') {
        const os = res.filter(q => q[d].NB).reduce((a, q) => (!a || q[d].NEd / q[d].NB > a[d].NEd / a[d].NB ? q : a), null);
        if (os) add(gS, 'stab', `Stateczność (metoda nominalnej sztywności) w płaszczyźnie ${d === 'y' ? 'h' : 'b'}: N_Ed < N_B`, '5.8.7.3', os[d].NEd / 1e3, os[d].NB / 1e3, 'kN', { note: `EI = ${(os[d].EI / 1e12).toFixed(2)} MNm²`, at: { ci: os.ci, dir: d }, sec: 'slen' + d });
      }
      if (S.sec2.method === 'gen') {
        const og = res.find(q => q[d].unstable);
        if (og) add(gS, 'gen', `Metoda ogólna (5.8.6) w płaszczyźnie ${d === 'y' ? 'h' : 'b'}: brak stanu równowagi`, '5.8.6', 1, 0, '', { ratio: Infinity, status: 'fail', note: (og[d].gen && og[d].gen.note) || 'utrata stateczności', at: { ci: og.ci, dir: d }, sec: 'slen' + d });
      }
    });
    if (g.isPoly && Math.abs(g.Iyz) > 1e-6 * g.Iy) {
      const l0 = Math.max(R.buck.y.l0, R.buck.z.l0), lp = l0 / g.iMin, lmx = Math.max(R.buck.y.lam, R.buck.z.lam);
      add(gS, 'lamP', 'Smukłość względem osi głównej najmniejszej bezwładności (przekrój niesymetryczny)', '5.8.3.2', lp, lmx, '', { status: 'info', ratio: lp / lmx, note: `i_min = ${g.iMin.toFixed(1)} mm (oś obrócona o ${(g.alpha * 180 / Math.PI).toFixed(0)}°), λ = ${lp.toFixed(1)} przy l₀ = ${(l0 / 1000).toFixed(2)} m; analiza II rzędu w płaszczyznach h i b (λ_y, λ_z) – przy słupie swobodnym w kierunku osi głównej porównaj z λ_min`, sec: 'sleny' });
    }
    const lmax = Math.max(R.buck.y.lam, R.buck.z.lam);
    if (lmax > 140) add(gS, 'lam140', 'Smukłość bardzo duża (λ > 140) – zalecane powiększenie przekroju', '5.8.3', lmax, 140, '', { soft: true, sec: 'sleny' });
  }
  // --- ścinanie
  shearFinal(R);
  if (lay.n) DIRS.forEach(d => {
    const q = R.sh[d]; if (!q) return;
    const pl = d === 'y' ? 'h' : 'b';
    if (!q.needs) add(gV, 'V' + d, `Ścinanie w płaszczyźnie ${pl}: V_Ed ≤ V_Rd,c (zbrojenie obliczeniowo zbędne)`, '6.2.2', q.VEd / 1e3, q.VRdc / 1e3, 'kN', { note: q.gov.c.name, at: { ci: q.gov.ci, dir: d }, sec: 'shear' + d });
    else add(gV, 'V' + d, `Ścinanie w płaszczyźnie ${pl}: V_Ed ≤ V_Rd,s (strzemiona)`, '6.2.3(3)', q.VEd / 1e3, q.VRds / 1e3, 'kN', { note: `cot θ = ${q.cot.toFixed(2)}, ${q.legs} ramion, s = ${R.ties.s} mm`, at: { ci: q.gov.ci, dir: d }, sec: 'shear' + d });
    add(gV, 'Vmax' + d, `Ściskane krzyżulce betonowe w płaszczyźnie ${pl}: V_Ed ≤ V_Rd,max`, '6.2.3(3)', q.VEd / 1e3, q.VRdmax / 1e3, 'kN', { note: `α_cw = ${q.acw.toFixed(3)}`, sec: 'shear' + d });
  });
  // --- konstrukcja
  if (lay.n) {
    const NmaxEd = R.NEdMax;
    const AsMin = Math.max(0.10 * Math.max(0, NmaxEd) / m.fyd, 0.002 * g.Ac);
    R.AsMin = AsMin; R.AsMax = 0.04 * g.Ac;
    add(gD, 'asmin', 'Zbrojenie podłużne A_s ≥ A_s,min = max(0,10·N_Ed/f_yd; 0,002·A_c)', '9.5.2(2)', AsMin, lay.As, 'mm²', { rel: '≥', sec: 'det' });
    add(gD, 'asmax', 'Zbrojenie podłużne A_s ≤ A_s,max = 0,04·A_c (poza zakładami)', '9.5.2(3)', lay.As, 0.04 * g.Ac, 'mm²', { sec: 'det' });
    const lapF = S.det.lap === '100' ? 2 : 1.5;
    add(gD, 'asmaxl', `Zbrojenie w strefie zakładu ≤ 0,08·A_c (${S.det.lap === '100' ? 'wszystkie pręty łączone w jednym przekroju' : '50% prętów łączonych'})`, '9.5.2(3)', lapF * lay.As, 0.08 * g.Ac, 'mm²', { sec: 'det' });
    add(gD, 'phimin', 'Średnica prętów podłużnych ⌀ ≥ ⌀_min', '9.5.2(1)', S.coef.phiMin, lay.dmin, 'mm', { rel: '≥', sec: 'det' });
    if (g.round) add(gD, 'nbars', `Liczba prętów w słupie ${g.ring ? 'pierścieniowym' : 'okrągłym'} ≥ 4 (zalecane ≥ 6)`, '9.5.2(4)', 4, lay.n, 'szt.', { rel: '≥', note: lay.n < 6 ? 'zalecane co najmniej 6 prętów' : '', sec: 'det' });
    else { const nC = g.convex.length, hit = g.convex.filter(([x, y]) => lay.bars.some(q => Math.hypot(q.x - x, q.y - y) <= (lay.offCmax || lay.offC || 50) * 1.5 + 2)).length; add(gD, 'nbars', 'Pręt w każdym narożu przekroju', '9.5.2(4)', nC, hit, 'szt.', { rel: '≥', ratio: hit >= nC ? nC / Math.max(hit, 1) : Infinity, status: hit >= nC ? 'ok' : 'fail', sec: 'det', note: `naroży wypukłych: ${nC}` }); }
    const clr = lay.minClear;
    if (lay.n > 1) add(gD, 'sp', 'Odstęp prętów w świetle ≥ max(⌀; d_g + 5 mm; 20 mm)', '8.2(2)', lay.smin, clr, 'mm', { rel: '≥', sec: 'det' });
    if (lay.core !== undefined && S.reb.vibOn) add(gD, 'vib', `Prześwit na buławę wibratora ⌀${S.reb.vib} mm (pole między strzemieniem i szpilkami)`, '8.2(4)', S.reb.vib + 10, lay.core, 'mm', { rel: '≥', soft: true, note: 'zagęszczanie betonu buławą wprowadzaną od góry wewnątrz zbrojenia; wyłącz opcję przy innym sposobie zagęszczania', sec: 'det' });
    if (lay.issues.length) add(gD, 'fit', 'Rozmieszczenie prętów w przekroju', '8.2', 1, 0, '', { ratio: Infinity, status: 'fail', note: lay.issues.join('; '), fmt: 'text', sec: 'det' });
    if (!g.round) {
      const far = g.isPoly ? lay.far : Math.max(lay.faces.b.far, lay.faces.h.far, lay.farIn || 0);
      const nIn = (lay.inner || []).length, nDm = (lay.diamond || []).length, nP = lay.pins.length;
      const parts = [];
      if (nP) parts.push(`szpilki: ${nP}` + (g.isPoly ? '' : ` (w kierunku h: ${lay.pins.filter(p => p.dir === 'h').length}, b: ${lay.pins.filter(p => p.dir === 'b').length})`));
      if (nIn) parts.push(`strzemiona wewnętrzne: ${nIn}`);
      if (nDm) parts.push('romb');
      add(gD, 'tied', 'Każdy pręt w odległości ≤ 150 mm (w świetle) od pręta utrzymanego strzemieniem', '9.5.3(6)', far, 150, 'mm', { note: (parts.length ? parts.join(', ') : (g.isPoly ? 'pręty utrzymane strzemionami (naroża i przecięcia obrysów)' : 'tylko pręty narożne utrzymane')) + (lay.stirMan ? ' – układ zadany ręcznie' : ''), sec: 'ties' });
      // zasady konstrukcyjne (wyłączane w oknie Strzemiona): naroża i co drugi pręt; pręt pośredni utrzymany przy boku ≥ 350 mm
      if (S.stir.alt && lay.altBad !== undefined) add(gD, 'alt', 'Pręty narożne i co drugi pręt pośredni utrzymane strzemieniem lub szpilką', 'zasada konstrukcyjna', lay.altBad, 0, 'szt.', { soft: true, ratio: lay.altBad ? Infinity : 0, status: lay.altBad ? 'warn' : 'ok', note: lay.altBad ? `${g.isPoly ? 'boków obrysów strzemion' : 'boków'} z dwoma sąsiednimi prętami nieutrzymanymi: ${lay.altBad} – dodaj szpilki (klik w pręt, klawisz S) albo wybierz „szpilki automatycznie”; PN-EN 1992-1-1 9.5.3(6) wymaga tylko pręta narożnego i odległości ≤ 150 mm – regułę można wyłączyć w oknie Strzemiona` : 'np. 5 prętów na boku – utrzymane 2 narożne i środkowy; reguła wyłączana w oknie Strzemiona', sec: 'ties' });
      if (S.stir.b350) {
        const req = [];
        if (g.isPoly) (lay.tieLegs || []).forEach((t, i) => { if (t.w >= 350 - 1e-6) req.push({ l: t.y, w: t.w, txt: `obrys ${i + 1}: szerokość ${Math.round(t.w)} mm – ${t.y} ramion pionowych` }); if (t.h >= 350 - 1e-6) req.push({ l: t.z, w: t.h, txt: `obrys ${i + 1}: wysokość ${Math.round(t.h)} mm – ${t.z} ramion poziomych` }); });
        else { if (g.b >= 350 - 1e-6) req.push({ l: lay.legs.y, w: g.b, txt: `bok b = ${g.b} mm – ramion równoległych do h: ${+lay.legs.y.toFixed(2)}` }); if (g.h >= 350 - 1e-6) req.push({ l: lay.legs.z, w: g.h, txt: `bok h = ${g.h} mm – ramion równoległych do b: ${+lay.legs.z.toFixed(2)}` }); }
        if (req.length) { const w = req.reduce((a, q) => (q.l < a.l ? q : a)), bad = w.l < 3 - 1e-6;
          add(gD, 'leg350', 'Przy boku przekroju ≥ 350 mm pręt pośredni utrzymany szpilką lub strzemieniem (strzemiona co najmniej trzycięte)', 'zasada konstrukcyjna', 3, w.l, 'szt.', { rel: '≥', soft: true, ratio: 3 / Math.max(w.l, 1e-9), status: bad ? 'warn' : 'ok', note: req.map(q => q.txt).join('; ') + (bad ? ' – potrzebny pręt pośredni utrzymany na boku (szpilka przy pręcie środkowym); przy samych prętach narożnych dodaj pręt środkowy, przy 4 prętach na boku – piąty pręt' : '') + '; zasada konstrukcyjna (w PN-EN 1992-1-1 – rozstaw ramion i 9.5.3(6)), wyłączana w oknie Strzemiona', sec: 'ties' }); }
      }
    }
    const T = R.ties;
    add(gD, 'phit', 'Średnica strzemion ⌀_t ≥ max(6 mm; ⌀_max/4)', '9.5.3(1)', T.dtReq, lay.dt, 'mm', { rel: '≥', sec: 'ties' });
    const dps = [...(lay.pins || []), ...(lay.inner || []), ...(lay.diamond || [])].map(q => q.dp).filter(v => v > 0);
    if (dps.length && Math.min(...dps) !== lay.dt) add(gD, 'phip', 'Średnica szpilek i strzemion wewnętrznych ⌀ ≥ max(6 mm; ⌀_max/4)', '9.5.3(1)', T.dtReq, Math.min(...dps), 'mm', { rel: '≥', sec: 'ties' });
    if (R.sched && (S.stir.ext !== 'auto' || S.stir.pinExt !== 'auto')) {
      const hr = R.sched.rows.filter(r => (r.kind === 'tie' || r.kind === 'pin') && r.hook && r.hookMin);
      if (hr.length) { const w = hr.reduce((a, r) => (r.hook / r.hookMin < a.hook / a.hookMin ? r : a)); add(gD, 'hook', `Długość prostego odcinka haka (${w.hA === 90 || (w.hB === 90 && w.kind === 'pin') ? '90°: ≥ max(10⌀; 70 mm)' : '135°: ≥ max(5⌀; 50 mm)'}) – zadana ręcznie`, '8.5, rys. 8.5', w.hookMin, w.hook, 'mm', { rel: '≥', note: `${w.name} ⌀${w.d}`, sec: 'ties' }); }
    }
    add(gD, 'st', 'Rozstaw strzemion s ≤ s_cl,tmax = min(20⌀_min; b; 400 mm)', '9.5.3(3)', T.s, T.scl, 'mm', { sec: 'ties' });
    add(gD, 'st2', 'Rozstaw strzemion przy stropach i w strefie zakładów ≤ 0,6·s_cl,tmax', '9.5.3(4)', T.sRed, T.sclRed, 'mm', { sec: 'ties' });
    if (T.zMan) { const req = Math.max(T.zBotReq, T.zTopReq), short = Math.max(T.zBotReq - T.zBot, Math.min(T.zTopReq, g.L - T.zBot) - T.zTop); add(gD, 'stz', 'Długość stref zagęszczenia strzemion (przy stropach i w strefie zakładu) – zadana ręcznie', '9.5.3(4)', Math.max(T.zBotReq, T.zTopReq), Math.max(T.zBotReq, T.zTopReq) - Math.max(0, short), 'mm', { rel: '≥', note: `dół ${Math.round(T.zBot)} mm (wymagane ${Math.round(T.zBotReq)}), góra ${Math.round(T.zTop)} mm (wymagane ${Math.round(T.zTopReq)})`, sec: 'ties' }); }
    if (R.anch && R.anch.l0man) add(gD, 'lap', 'Długość zakładu prętów l₀ – zadana ręcznie', '8.7.3', R.anch.l0req, R.anch.l0, 'mm', { rel: '≥', sec: 'anch' });
    const sch = R.sched;
    if (sch && R.anch && ((S.det.dTop && sch.lapTop !== null) || (S.det.dSt && sch.lapSt !== null))) {
      const L2 = [sch.lapTop !== null && S.det.dTop ? ['nad stropem', sch.lapTop, S.det.dTop] : null, sch.lapSt !== null && S.det.dSt ? ['prętów startowych nad fundamentem', sch.lapSt, S.det.dSt] : null].filter(Boolean), w = L2.reduce((a, q) => (q[1] < a[1] ? q : a));
      add(gD, 'lapE', 'Długość zakładu prętów – przedłużenie / skrócenie końca pręta zadane ręcznie', '8.7.3', R.anch.l0req, w[1], 'mm', { rel: '≥', note: L2.map(q => `${q[0]}: ${Math.round(q[1])} mm (${q[2] > 0 ? '+' : '−'}${Math.abs(q[2])} mm)`).join('; '), sec: 'anch' });
    }
    if (sch && sch.tooLong.length) add(gD, 'Lmax', `Długość pręta ≤ L_max = ${S.det.Lmax} m`, '—', Math.max(...sch.tooLong.map(r => r.len)) / 1000, S.det.Lmax, 'm', { soft: true, note: 'podziel pręty zakładem', sec: 'sched' });
    if (S.det.base === 'found') {
      const av = S.det.inF !== 'auto' ? Math.min(S.det.inF, S.det.hF - S.det.cF - 20) : S.det.hF - S.det.cF - 20;
      add(gD, 'anchF', 'Zakotwienie prętów startowych w fundamencie: h_F − c ≥ l_bd', '8.4.4', R.anch.lbd, av, 'mm', { rel: '≥', ratio: av > 0 ? R.anch.lbd / av : Infinity, soft: true, note: `${R.anch.tension ? 'pręty rozciągane – z odgięciem α₁' : 'pręty ściskane – odgięcie nie skraca zakotwienia'}; zwiększ wysokość fundamentu lub zastosuj mniejsze średnice`, sec: 'anch' });
    }
  }
  // --- SGU
  const L = R.sls;
  if (L) {
    if (L.needSck) add(gU, 'sck', 'Naprężenia ściskające w betonie (kombinacja char.) σ_c ≤ k₁·f_ck', '7.2(2)', L.sck, L.lim.sck, 'MPa', { sec: 'sls' });
    else add(gU, 'sck', 'Naprężenia ściskające w betonie (kombinacja char.) σ_c ≤ k₁·f_ck – wymagane tylko w klasach XD, XF, XS', '7.2(2)', L.sck, L.lim.sck, 'MPa', { status: 'info', sec: 'sls' });
    add(gU, 'scqp', 'Liniowość pełzania: σ_c (kombinacja quasi-stała) ≤ k₂·f_ck', '7.2(3)', L.scqp, L.lim.scqp, 'MPa', { soft: true, note: 'przy przekroczeniu – pełzanie nieliniowe', sec: 'sls' });
    add(gU, 'ssk', 'Naprężenia w stali (kombinacja char.) σ_s ≤ k₃·f_yk', '7.2(5)', L.ssk, L.lim.ssk, 'MPa', { sec: 'sls' });
    if (L.wk) add(gU, 'wk', 'Szerokość rys (kombinacja quasi-stała) w_k ≤ w_max', '7.3.4', L.wk.wk, L.wk.wmax, 'mm', { sec: 'sls' });
    else add(gU, 'wk', 'Rysy – brak rozciągania prętów w kombinacji quasi-stałej (przekrój ściśnięty)', '7.3', 0, 1, 'mm', { ratio: 0, status: 'ok', fmt: 'text', sec: 'sls' });
  }
  // --- pożar
  const F = R.fire;
  if (F) {
    const RR = F.R;
    if (F.side === 'one') add(gF, 'fireT', `${RR}: wymiar i odległość osi prętów (tab. 5.2a, ekspozycja jednostronna) b ≥ ${F.bmin} mm, a ≥ ${F.amin} mm`, 'PN-EN 1992-1-2, 5.3.2', F.amin, F.a, 'mm', { rel: '≥', ratio: F.tabOk ? F.amin / F.a : Infinity, status: F.tabOk ? 'ok' : 'fail', sec: 'fire' });
    else add(gF, 'fireT', `${RR}: tablica 5.2a (μ_fi = ${F.mu.toFixed(2)}) – odległość osi prętów a ≥ a_min${F.need8 ? ', ≥ 8 prętów' : ''}`, 'PN-EN 1992-1-2, 5.3.2', F.aReq === null ? 0 : F.aReq, F.a, 'mm', { rel: '≥', ratio: F.aReq === null ? Infinity : F.aReq / F.a, status: F.tabOk ? 'ok' : (F.formValid && F.formOk ? 'info' : 'fail'), note: F.aReq === null ? `wymiar b = ${F.b} mm mniejszy od minimalnego w tablicy` : `b = ${F.b} mm${F.bmin ? `, b_min = ${F.bmin} mm` : ''}`, sec: 'fire' });
    add(gF, 'fireF', `${RR}: wzór (5.7) – R = ${F.Rcalc.toFixed(0)} min ≥ ${F.Rreq} min`, 'PN-EN 1992-1-2, (5.7)', F.Rreq, F.Rcalc, 'min', { rel: '≥', status: F.formValid ? (F.formOk ? 'ok' : (F.tabOk ? 'info' : 'fail')) : 'info', note: F.formValid ? '' : 'poza zakresem stosowania wzoru (a, b′, l₀,fi, h ≤ 1,5b)', sec: 'fire' });
    add(gF, 'fireC', 'Warunki metody A: l₀,fi ≤ 3 m, e ≤ e_max, A_s < 0,04·A_c', 'PN-EN 1992-1-2, 5.3.2(2)', F.l0fi / 1000, 3, 'm', { status: F.condE && F.condA ? (F.condL ? 'ok' : 'warn') : 'fail', ratio: F.l0fi / 3000, note: `l₀,fi = ${(F.l0fi / 1000).toFixed(2)} m; e = ${F.e.toFixed(0)} mm ≤ e_max = ${F.emax.toFixed(0)} mm ${F.condE ? '✔' : '✖'}; A_s/A_c = ${(F.rho * 100).toFixed(2)}%${F.condL ? '' : '; l₀,fi > 3 m – tablica nie ma zastosowania (decyduje wzór 5.7)'}`, sec: 'fire' });
  }
  // odhaczanie (ticks) – domyślnie wszystkie
}

/* ======================================================================
   DOBÓR ZBROJENIA I PRZEKROJU
   ====================================================================== */
const NODES = new Set(['minclass', 'lam140', 'wall', 'Lmax', 'anchF']);
function badChecks(R, eta) {
  eta = eta || 1;
  return (R && R.checks ? R.checks : []).filter(c => c.status === 'fail' || (c.status === 'warn' && !NODES.has(c.id) && c.id !== 'scqp') || (eta < 1 && ETA_IDS.has(c.id) && c.status !== 'info' && isFinite(c.ratio) && c.ratio > eta + 1e-9));
}
// kandydaci zbrojenia: jedna średnica, liczby prętów na ścianach
function rebCandidates(S, g, cov) {
  const out = [], dt = tieDiaAuto(32), c = cov.cnom;
  const dias = MAIN_DIAS.filter(d => d >= S.coef.phiMin && d !== 14);
  const dFix = S.reb.fixD ? +S.reb.fixD : 0;
  const m = materials(S);
  // „jedna średnica na boku” wyłączona (S.reb.sameD = false): także pręty pośrednie o 1–2 średnice mniejsze od narożnych
  const dmOf = d => (S.reb.sameD === false ? [d, ...dias.filter(x => x < d).slice(-2).reverse()] : [d]);
  (dFix ? [dFix] : dias).forEach(d => {
    const smin = Math.max(d, S.mat.dg + 5, 20);
    if (g.isPoly) {
      dmOf(d).forEach(dm => [0, 300, 250, 200, 150, 120, 100].forEach(sMax => {
        const T = JSON.parse(JSON.stringify(S)); Object.assign(T.reb, { set: true, dc: d, dm, sMax });
        const L = layoutBars(T, g, coverCalc(T, m, d, tieDia(T)), m);
        if (!L.issues.length && L.minClear >= L.smin - 0.5 && !out.some(q => q.d === d && q.dm === dm && q.n === L.n)) out.push({ d, dm, sMax, As: L.As, n: L.n });
      }));
      return;
    }
    if (g.ring) {
      const tt = tieDiaAuto(d), Rs = g.D / 2 - c - tt - d / 2, Rsi = g.Di / 2 + c + tt + d / 2;
      for (let n = 6; n <= 40; n++) {
        const chord = 2 * Rs * Math.sin(Math.PI / n); if (chord - d < smin) break;
        out.push({ d, nc: n, nci: 0, As: n * area(d), n });
        const ni = Math.max(4, Math.round(n * Rsi / Rs));
        if (Rs - Rsi - d >= smin && 2 * Rsi * Math.sin(Math.PI / ni) - d >= smin) out.push({ d, nc: n, nci: ni, As: (n + ni) * area(d), n: n + ni });
      }
      return;
    }
    if (g.circ) {
      const Rs = g.D / 2 - c - tieDiaAuto(d) - d / 2;
      for (let n = 6; n <= 40; n++) { const chord = 2 * Rs * Math.sin(Math.PI / n); if (chord - d < smin) break; out.push({ d, nc: n, As: n * area(d), n }); }
      return;
    }
    const t = tieDiaAuto(d), off = c + t + d / 2;
    const maxN = L => { const span = L - 2 * off; let n = 2; while (n < 16 && span / n - d >= smin) n++; return n; };
    const nbM = maxN(g.b), nhM = maxN(g.h);
    // zasady konstrukcyjne: bok ≥ 350 mm – co najmniej 3 pręty (pręt środkowy utrzymany szpilką); „naroża i co drugi pręt” –
    // nieparzysta liczba prętów na boku (2, 3, 5, 7…), żeby utrzymać symetrycznie co drugi pręt: zamiast 4 prętów – 5 i jedna szpilka
    const on = S.stir.pins !== 'none', r3 = on && S.stir.b350, odd = on && S.stir.alt;
    const nb0 = r3 && g.b >= 350 - 1e-6 && nbM >= 3 ? 3 : 2, nh0 = r3 && g.h >= 350 - 1e-6 && nhM >= 3 ? 3 : 2;
    const okN = n => !odd || n === 2 || n % 2 === 1;
    for (let nb = nb0; nb <= nbM; nb++) for (let nh = nh0; nh <= nhM; nh++) {
      if (!okN(nb) || !okN(nh)) continue;
      const n = 2 * nb + 2 * nh - 4;
      dmOf(d).forEach(dm => { if (dm !== d && n === 4) return; out.push({ d, dm, nb, nh, As: 4 * area(d) + (n - 4) * area(dm), n }); });
    }
  });
  return out.sort((a, b) => a.As - b.As || a.n - b.n);
}
function applyCand(S, cd) {
  const T = JSON.parse(JSON.stringify(S));
  T.reb.set = true; T.reb.dc = cd.d; T.reb.dm = cd.dm || cd.d; T.reb.pf = false; T.reb.edge = {}; T.reb.dci = 0;
  if (T.stir && T.stir.man) { T.stir.man = false; T.stir.pcs = []; }   // nowy układ prętów – szpilki i strzemiona wewnętrzne wg rodzaju (automatycznie)
  if (cd.sMax !== undefined) T.reb.sMax = cd.sMax;
  else if (cd.nc) { T.reb.nc = cd.nc; T.reb.nci = cd.nci || 0; }
  else { T.reb.nb = cd.nb; T.reb.nh = cd.nh; }
  return T;
}
// „Wyczyść zbrojenie” (jak w BelkaŻB): pręty podłużne usunięte; z o.stir – także strzemiona, szpilki i strzemiona wewnętrzne:
// powrót do ustawień domyślnych (średnica i rozstaw automatycznie, obwodowe + szpilki automatycznie, haki domyślne);
// zasady konstrukcyjne (co drugi pręt, pręt pośredni przy boku ≥ 350 mm), haki 135°/90° i buława wibratora pozostają bez zmian
// „Wyczyść zbrojenie” (jak w BelkaŻB): usuwa pręty podłużne; strzemię zostaje z ustawieniami (średnica, rozstaw, rodzaj, haki),
// elementy zadane ręcznie przy prętach (szpilki, strzemiona wewnętrzne) – usunięte razem z prętami; o.stir – także strzemiona domyślne
function clearReb(S, o) {
  const rb = S.reb; rb.set = false; rb.pf = false; rb.edge = {}; rb.fixD = '';
  S.stir.man = false; S.stir.pcs = [];
  if (o && o.stir) {
    const D0 = defaultState().stir;
    Object.assign(S.stir, { d: D0.d, s: D0.s, pins: D0.pins, kind: D0.kind, rk: D0.rk, man: false, pcs: [], pinD: D0.pinD, pinHook: D0.pinHook, ext: D0.ext, pinExt: D0.pinExt, sRed: 'auto', zB: 'auto', zT: 'auto' });
  }
  return S;
}
function autoReb(S0, opts) {
  opts = opts || {};
  const eta = opts.eta || 1;
  const S = normalize(S0);
  const R0 = calc(Object.assign({}, S, { reb: Object.assign({}, S.reb, { set: true, dc: 16, dm: 16 }) }), { fast: true });
  if (R0.errors.length) return { ok: false, S, msg: R0.errors.join(' ') };
  const AsMin = Math.max(0.10 * Math.max(0, R0.NEdMax) / R0.m.fyd, 0.002 * R0.g.Ac), AsMax = 0.04 * R0.g.Ac;
  const list = rebCandidates(S, R0.g, R0.cov).filter(c => c.As >= AsMin - 0.5 && c.As <= AsMax + 0.5);
  if (!list.length) return { ok: false, S, msg: 'Brak układów prętów mieszczących się w przekroju między A_s,min i A_s,max.' };
  let tried = 0, best = null, bestBad = Infinity;
  const memo = new Map();
  const quick = i => {
    if (memo.has(i)) return memo.get(i);
    const T = applyCand(S, list[i]); const Rq = calc(T, { fast: true }); tried++;
    const b = badChecks(Rq, eta).filter(c => c.id !== 'biaxF' && !(S.stir.pins === 'none' && (c.id === 'alt' || c.id === 'leg350')));
    const r = { T, R: Rq, bad: b, ok: !b.length };
    if (b.length < bestBad) { bestBad = b.length; best = { S: T, R: Rq, cand: list[i], bad: b }; }
    memo.set(i, r); return r;
  };
  const full = i => { const q = quick(i); const Rf = calc(q.T); const b2 = badChecks(Rf, eta).filter(c => !(S.stir.pins === 'none' && (c.id === 'alt' || c.id === 'leg350'))); if (b2.length < bestBad || (b2.length === 0)) { bestBad = b2.length; best = { S: q.T, R: Rf, cand: list[i], bad: b2 }; } return { ok: !b2.length, R: Rf, T: q.T }; };
  // największe zbrojenie – czy przekrój w ogóle wystarcza
  const last = list.length - 1;
  if (!quick(last).ok) {
    // spróbuj kilku największych (inne rozmieszczenie)
    let any = -1; for (let i = last - 1; i >= Math.max(0, last - 8); i--) if (quick(i).ok) { any = i; break; }
    if (any < 0) return { ok: false, S: best ? best.S : S, R: best ? best.R : null, best, tried, tooSmall: true, msg: 'Przekrój za mały – nawet przy A_s ≈ 4%·A_c nie są spełnione warunki: ' + (best ? best.bad.map(c => c.name).slice(0, 3).join('; ') : '') };
  }
  // bisekcja po liście uporządkowanej wg A_s, potem przegląd od dołu
  let lo = 0, hi = last;
  if (quick(0).ok) hi = 0;
  else { while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (quick(mid).ok) hi = mid; else lo = mid; } }
  const start = Math.max(0, hi - 12);
  for (let i = start; i <= last; i++) {
    if (!quick(i).ok) continue;
    const f = full(i);
    if (f.ok) return { ok: true, S: f.T, R: f.R, cand: list[i], tried };
    if (tried > (opts.maxTry || 300)) break;
  }
  return { ok: false, S: best ? best.S : S, R: best ? best.R : null, best, tried, msg: best ? 'Nie znaleziono zbrojenia spełniającego wszystkie warunki: ' + best.bad.map(c => c.name).slice(0, 3).join('; ') : 'Brak kandydatów zbrojenia.' };
}
// kandydaci wymiarów przekroju: zachowana proporcja h/b (co 50 mm), rosnąco
function dimCandidates(S0) {
  const S = normalize(S0), out = [], G = S.geom, r50 = v => Math.max(50, Math.round(v / 50) * 50), r10 = v => Math.round(v / 10) * 10, seen = new Set();
  const push = o => { const k = JSON.stringify(o); if (seen.has(k)) return; seen.add(k); out.push(o); };
  if (G.shape === 'circ') { for (let D = 250; D <= 1500; D += 50) push({ D, A: area(D) }); }
  else if (G.shape === 'ring') {
    for (let k = 0.5; k <= 3.0 + 1e-9; k += 0.05) { const D = r50(G.pipe.D * k), t = Math.max(100, r10(G.pipe.t * k)); if (D - 2 * t < 100) continue; push({ pipe: { D, t }, A: area(D) - area(D - 2 * t) }); }
  } else if (G.shape === 'T') {
    const q = G.tee; for (let k = 0.5; k <= 3.0 + 1e-9; k += 0.05) { const bf = r50(q.bf * k), h = r50(q.h * k), bw = Math.max(150, r10(q.bw * k)), hf = Math.max(100, r10(q.hf * k)); if (!(bf > bw && hf < h)) continue; push({ tee: { bf, hf, bw, h }, A: bf * hf + bw * (h - hf) }); }
  } else if (G.shape === 'L') {
    const q = G.ang; for (let k = 0.5; k <= 3.0 + 1e-9; k += 0.05) { const b = r50(q.b * k), h = r50(q.h * k), tb = Math.max(150, r10(q.tb * k)), th = Math.max(150, r10(q.th * k)); if (!(th < b && tb < h)) continue; push({ ang: { b, h, tb, th }, A: th * (h - tb) + b * tb }); }
  } else {
    const r = G.h / G.b;
    for (let b = 200; b <= 1200; b += 50) { const h = Math.max(200, Math.round(b * r / 50) * 50); if (h > 1500) break; push({ b, h, A: b * h }); }
  }
  return out.sort((a, b) => a.A - b.A);
}
function applyDims(S, sz) { const T = JSON.parse(JSON.stringify(S)); if (sz.pipe) T.geom.pipe = Object.assign({}, sz.pipe); else if (sz.tee) T.geom.tee = Object.assign({}, sz.tee); else if (sz.ang) T.geom.ang = Object.assign({}, sz.ang); else if (sz.D) T.geom.D = sz.D; else { T.geom.b = sz.b; T.geom.h = sz.h; } return T; }
function dimLabel(sz) { if (sz.pipe) return `⌀${sz.pipe.D} × ${sz.pipe.t}`; if (sz.tee) return `T ${sz.tee.bf}×${sz.tee.hf} / ${sz.tee.bw}×${sz.tee.h}`; if (sz.ang) return `L ${sz.ang.b}×${sz.ang.h}, t = ${sz.ang.th}/${sz.ang.tb}`; if (sz.D) return `⌀${sz.D}`; return `${sz.b} × ${sz.h}`; }
// jeden krok doboru przekroju (wywoływany kolejno przez interfejs – postęp, przerwanie)
function tryDims(S0, sz, opts) {
  const T = applyDims(normalize(S0), sz);
  const r = autoReb(T, { eta: opts && opts.eta, maxTry: 150 });
  return r.ok ? { ok: true, S: opts && opts.dimsOnly ? Object.assign(T, { reb: S0.reb }) : r.S, R: r.R, size: sz } : { ok: false, tooSmall: r.tooSmall, msg: r.msg };
}
function designDims(S0, opts) {
  opts = opts || {};
  const t0 = Date.now();
  for (const sz of dimCandidates(S0)) { const r = tryDims(S0, sz, opts); if (r.ok) return Object.assign(r, { ms: Date.now() - t0 }); if (Date.now() - t0 > (opts.timeout || 60000)) break; }
  return { ok: false, S: normalize(S0), msg: 'Nie znaleziono przekroju spełniającego warunki.' };
}

// rzędna: +215,350 / −1,200 / ±0,000 (3 miejsca po przecinku)
function levFmt(v) { if (v === '' || v == null || !isFinite(+v)) return ''; const r = Math.round(+v * 1000) / 1000; return (Math.abs(r) < 5e-4 ? '±' : r > 0 ? '+' : '−') + Math.abs(r).toFixed(3).replace('.', ','); }
// koty słupa: podstawa (góra fundamentu / stropu niższego), spód stropu nad słupem (podstawa + L), góra stropu (+ h_stropu); rzędne względne – gdy podano ±0,000
function colLevels(S) {
  const L = S.lev || {}; if (L.base === '' || L.base == null) return null;
  const b = +L.base, z = L.zero !== '' && L.zero != null ? +L.zero : null, Lm = S.geom.L, ht = (S.det.hTop || 0) / 1000;
  const pt = v => ({ v, rel: z !== null ? v - z : null });
  return { base: pt(b), top: pt(b + Lm), slab: pt(b + Lm + ht), zero: z };
}
/* ------------------------------------------------------------ optymalizacja (wariantowanie) – jak w BelkaŻB 2.18 */
// ceny przykładowe (do edycji w zakładce): beton [zł/m³] wg klasy, stal z robocizną [zł/kg], deskowanie [zł/m²]
const OPT_PRICE = { conc: { 'C12/15': 340, 'C16/20': 355, 'C20/25': 370, 'C25/30': 390, 'C30/37': 410, 'C35/45': 440, 'C40/50': 475, 'C45/55': 515, 'C50/60': 560 }, steel: 5.5, form: 80 };
// objętość betonu i powierzchnia deskowania słupa (boki na wysokości w świetle; odcinki zmiennego przekroju)
function optQty(S, g) {
  const G = S.geom, L = g.L / 1000, per = sh => sh === 'circ' ? Math.PI * G.D : sh === 'ring' ? Math.PI * G.pipe.D : sh === 'T' ? 2 * (G.tee.bf + G.tee.h) : sh === 'L' ? 2 * (G.ang.b + G.ang.h) : 2 * (G.b + G.h);
  let V = g.Ac / 1e6 * L, A = per(G.shape) / 1000 * L;
  (G.parts || []).forEach(p => { const z0 = clamp(p.z0, 0, G.L), z1 = clamp(p.z1, 0, G.L), dz = Math.max(0, z1 - z0); if (!dz) return;
    if (G.shape === 'rect') { V += (p.b * p.h - g.Ac) / 1e6 * dz; A += (2 * (p.b + p.h) - per('rect')) / 1000 * dz; }
    else if (G.shape === 'circ') { V += (area(p.D) - g.Ac) / 1e6 * dz; A += Math.PI * (p.D - G.D) / 1000 * dz; } });
  return { V: Math.max(0, V), A: Math.max(0, A) };
}
// wskaźniki rozwiązania (wariantu albo bieżącego projektu): masa stali, beton, deskowanie, koszt, liczba prętów i średnic, wytężenie, warunki niespełnione
function optMetrics(R, o, okAuto) {
  o = o || {};
  const S = R.S || o.S, eta = o.eta || 1, bad = badChecks(R, eta), sc = R.sched, q = optQty(S, R.g), P = Object.assign({}, OPT_PRICE, o.price || {}), cls = S.mat.concrete, pc = (P.conc || {})[cls] || OPT_PRICE.conc[cls] || 400;
  const rows = sc ? sc.rows : [], lon = rows.filter(x => x.kind === 'main'), all = [...new Set(rows.map(x => x.d))].sort((a, b) => a - b);
  const mass = sc ? sc.tot : 0, short = c => String(c.name).replace(/\s*\(.*$/, '').replace(/ [≤≥].*$/, '').replace(/\s*\|.*$/, '');
  const lay = R.lay, dsL = lay && lay.n ? [...new Set(lay.bars.map(b => b.d))].sort((a, b) => b - a) : [];
  const desc = lay && lay.n ? (dsL.length === 1 ? `${lay.n}⌀${dsL[0]}` : dsL.map(d => `${lay.bars.filter(b => b.d === d).length}⌀${d}`).join(' + ')) : '—';
  const cost = q.V * pc + mass * (+P.steel || 0) + q.A * (+P.form || 0);
  const G = S.geom;
  return { ok: (okAuto === undefined ? true : okAuto) && !bad.length && !R.errors.length, fails: [...new Set(bad.map(c => c.id))], failTxt: [...new Set(bad.map(short))].slice(0, 4),
    b: G.shape === 'rect' ? G.b : G.shape === 'circ' ? G.D : 0, h: G.shape === 'rect' ? G.h : G.shape === 'circ' ? G.D : 0, shape: G.shape, cls, d: dsL[0] || 0, ds: lay ? lay.dt : 0, legs: lay && lay.legs ? `${lay.legs.y}×${lay.legs.z}` : '', s: R.ties ? R.ties.s : 0, sRed: R.ties ? R.ties.sRed : 0, nPin: lay && lay.pins ? lay.pins.length : 0,
    reb: desc, nBars: lay ? lay.n : 0, As: lay ? lay.As : 0, rho: lay && R.g.Ac ? lay.As / R.g.Ac : 0, mass, vol: q.V, form: q.A, cost, kgm3: q.V > 0 ? mass / q.V : 0,
    nDia: all.length, diasAll: all, eta: R.maxUtil || 0 };
}
// ocena wariantu: wymiary (b×h albo D), klasa betonu, średnica prętów podłużnych, średnica strzemion → dobór zbrojenia (jak „Dobierz zbrojenie”) i wskaźniki
function optVariant(S0, v, o) {
  o = o || {};
  const S = JSON.parse(JSON.stringify(S0)), t0 = Date.now();
  if (S.geom.shape === 'rect') { if (v.b > 0) S.geom.b = v.b; if (v.h > 0) S.geom.h = v.h; }
  else if (S.geom.shape === 'circ' && v.h > 0) S.geom.D = v.h;
  if (v.cls) { S.mat.concrete = v.cls; S.mat.autoC = false; S.mat.lockC = true; S.mat.cDes = ''; }
  S.reb.fixD = v.d > 0 ? String(v.d) : '';
  if (v.ds > 0) S.stir.d = v.ds;
  if (o.sAuto !== false) S.stir.s = 'auto';
  let r;
  try { r = autoReb(normalize(S), { eta: o.eta || 1, maxTry: o.maxTry || 160 }); }
  catch (e) { return { v, ok: false, err: String(e && e.message || e), fails: [], ms: Date.now() - t0 }; }
  const R = r.R; if (!R || R.errors.length) return { v, ok: false, err: R && R.errors.length ? R.errors[0] : (r.msg || 'brak wyniku'), fails: [], failTxt: [r.msg || 'brak wyniku'], dimFail: !!r.tooSmall, ms: Date.now() - t0 };
  R.S = r.S;
  const m = optMetrics(R, o, !!r.ok); if (!r.ok && !m.failTxt.length && r.msg) m.failTxt = [r.msg];
  return Object.assign(m, { v, S: r.S, dimFail: !!r.tooSmall, ms: Date.now() - t0 });
}
// lista wariantów (iloczyn kartezjański); kolejność: h malejąco w grupach – do pomijania przekrojów mniejszych od niespełniającego
function optVariants(p) {
  const L = a => (a && a.length ? a : [0]), out = [];
  L(p.b).forEach(b => L(p.cls).forEach(cls => L(p.d).forEach(d => L(p.ds).forEach(ds => {
    const grp = [b, cls, d, ds].join('|');
    L(p.h).slice().sort((u, w) => w - u).forEach(h => out.push({ b, h, cls: cls || '', d, ds, grp }));
  }))));
  return out;
}

const API = {
  OPT_PRICE, optQty, optMetrics, optVariant, optVariants, levFmt, colLevels,
  calc, normalize, defaultState, exampleState, faceTxt, faceDias, STIR_KIND, PIN_HOOK, SHAPES, shapeRects, inPoly, materials, coverCalc, geomCalc, layoutBars, makeULS, makeDirULS, makeBiax, elasticBiax, creepCalc,
  bucklingDir, imperfection, unitM, itemDist, genCombos, comboDesc, superpose, evalDir, m2Shape, fireCalc, anchCalc, schedule,
  autoReb, clearReb, designDims, dimCandidates, applyDims, dimLabel, tryDims, badChecks, rebCandidates, applyCand, newItem, newRow, psiOf, normItem, normRow, tieDia, tieDiaAuto, barsDir, partsOf, mkCurve,
  LOAD_TYPES, ALPHA_T, profOf, feGen, normGroup, grpFits, grpLabel, ltInfer,
  CONCRETE, CONC_NAMES, STEEL, STEEL_LIST, BAR_DIAS, MAIN_DIAS, TIE_DIAS, EXPOSURES, EXP_DESC, PSI, VAR_KINDS, SCH, DIRS, FIRE_COL, FIRE_MIN, WMAX, MIN_CLASS, CMIN_DUR,
  area, num, clamp, massPerM, mandrelMin, classIdx, ETA_IDS, NPT, XI, FACES, FACE_N, rectFaces, rebDmax, rebText, unitFE, unitM, minClsOf,
};
if (typeof module !== 'undefined' && module.exports) module.exports = API;
root.EC2 = API;
})(typeof window !== 'undefined' ? window : globalThis);
