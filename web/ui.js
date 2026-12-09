/* SłupŻB – interfejs użytkownika */
(function () {
'use strict';
const E = window.EC2, Dw = window.SZD;
const U = window.SZ = {};
let S = E.defaultState();
let R = null, filePath = '', dirty = false, rendered = {}, selCombo = null, schDiag = 'M', chSrc = 'env', schDims = true, schSel = false;
let noComb = (() => { try { return localStorage.getItem('sz.nocomb') === '1'; } catch (e) { return false; } })();

/* ------------------------------------------------------------ narzędzia */
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cnm = s => esc(s).replace(/γ_G,inf/g, 'γ<sub>G,inf</sub>').replace(/γ_G,sup/g, 'γ<sub>G,sup</sub>');   // nazwa kombinacji z indeksami
const fmt = Dw.fmt;
const sym = s => esc(s).replace(/_\{([^}]*)\}/g, '<sub>$1</sub>').replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>')
  .replace(/_([0-9A-Za-ząćęłńóśźżθφλ]+(?:,[0-9A-Za-ząćęłńóśźż]+)*)/g, '<sub>$1</sub>');
const getP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setP = (o, p, v) => { const ks = p.split('.'); let a = o; for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] === undefined || a[ks[i]] === null) a[ks[i]] = {}; a = a[ks[i]]; } a[ks[ks.length - 1]] = v; };
const parseNum = s => { if (typeof s === 'number') return s; const x = parseFloat(String(s).replace(',', '.').replace(/\s/g, '')); return isFinite(x) ? x : null; };
const showNum = v => (v === '' || v === null || v === undefined) ? '' : String(v).replace('.', ',');
const rng = (a, b, st) => { const r = []; for (let v = a; v <= b + 1e-9; v += st) r.push(+v.toFixed(3)); return r; };
const PL = d => d === 'y' ? 'h' : 'b';
Object.assign(U, { esc, fmt, sym, getP });

/* ---------------------------------------------------------- definicja pól */
const CIRC = s => s.geom.shape === 'circ';
const SHP = s => s.geom.shape, RECT = s => SHP(s) === 'rect', ROUND = s => SHP(s) === 'circ' || SHP(s) === 'ring', POLY = s => SHP(s) === 'T' || SHP(s) === 'L';
const shapeTxt = s => { const G = s.geom; return SHP(s) === 'circ' ? `⌀${G.D}` : SHP(s) === 'ring' ? `⌀${G.pipe.D} × ${G.pipe.t}` : SHP(s) === 'T' ? `T ${G.tee.bf}×${G.tee.hf} / ${G.tee.bw}×${G.tee.h}` : SHP(s) === 'L' ? `L ${G.ang.b}×${G.ang.h} (t ${G.ang.th}/${G.ang.tb})` : `${G.b} × ${G.h}`; };
const DIMF = (pre) => [
  { k: 'geom.b', t: 'num', l: 'Wymiar b (wzdłuż osi y)', u: 'mm', list: [250, 300, 350, 400, 450, 500, 600, 700, 800], min: 150, show: RECT, re: true },
  { k: 'geom.h', t: 'num', l: 'Wymiar h (wzdłuż osi z)', u: 'mm', list: [250, 300, 350, 400, 450, 500, 600, 700, 800, 1000], min: 150, show: RECT, re: true },
  { k: 'geom.D', t: 'num', l: 'Średnica D', u: 'mm', list: [300, 350, 400, 450, 500, 600, 700, 800, 1000], min: 200, show: CIRC, re: true },
  { k: 'geom.pipe.D', t: 'num', l: 'Średnica zewnętrzna D', u: 'mm', list: [400, 500, 600, 700, 800, 1000, 1200, 1500], min: 300, show: s => SHP(s) === 'ring', re: true },
  { k: 'geom.pipe.t', t: 'num', l: 'Grubość ścianki t', u: 'mm', list: [100, 120, 150, 180, 200, 250, 300], min: 80, show: s => SHP(s) === 'ring', re: true },
  { k: 'geom.tee.bf', t: 'num', l: 'Szerokość półki b_{f}', u: 'mm', list: [500, 600, 700, 800, 1000, 1200], min: 200, show: s => SHP(s) === 'T', re: true },
  { k: 'geom.tee.hf', t: 'num', l: 'Grubość półki h_{f}', u: 'mm', list: [150, 180, 200, 250, 300], min: 100, show: s => SHP(s) === 'T', re: true },
  { k: 'geom.tee.bw', t: 'num', l: 'Grubość środnika b_{w}', u: 'mm', list: [200, 250, 300, 350, 400], min: 150, show: s => SHP(s) === 'T', re: true },
  { k: 'geom.tee.h', t: 'num', l: 'Wysokość całkowita h', u: 'mm', list: [400, 500, 600, 700, 800, 1000], min: 250, show: s => SHP(s) === 'T', re: true },
  { k: 'geom.ang.b', t: 'num', l: 'Wymiar b (ramię poziome)', u: 'mm', list: [400, 500, 600, 700, 800, 1000], min: 250, show: s => SHP(s) === 'L', re: true },
  { k: 'geom.ang.h', t: 'num', l: 'Wymiar h (ramię pionowe)', u: 'mm', list: [400, 500, 600, 700, 800, 1000], min: 250, show: s => SHP(s) === 'L', re: true },
  { k: 'geom.ang.th', t: 'num', l: 'Grubość ramienia pionowego t_{h}', u: 'mm', list: [200, 250, 300, 350, 400], min: 150, show: s => SHP(s) === 'L', re: true },
  { k: 'geom.ang.tb', t: 'num', l: 'Grubość ramienia poziomego t_{b}', u: 'mm', list: [200, 250, 300, 350, 400], min: 150, show: s => SHP(s) === 'L', re: true },
];
const SAME = s => s.buck.same;
const DIR_LBL = (s, d) => s.buck.same ? '' : (d === 'y' ? 'płaszczyzna h: ' : 'płaszczyzna b: ');
function buckFields(d) {
  return [
    { k: `buck.${d}.sch`, t: 'sel', l: s => DIR_LBL(s, d) + 'Warunki podparcia (rys. 5.7)', o: () => Object.entries(E.SCH).map(([k, v]) => [k, `${v.name} – β = ${String(v.beta).replace('.', ',')}`]), wide: true, re: true, show: s => d === 'y' || !s.buck.same },
    { k: `buck.${d}.mode`, t: 'sel', l: s => DIR_LBL(s, d) + 'Długość wyboczeniowa l₀', o: [['auto', 'wg schematu podparcia (β z rys. 5.7)'], ['beta', 'współczynnik β podany'], ['k', 'z podatności węzłów k₁, k₂ (wzory 5.15 / 5.16)'], ['l0', 'długość l₀ podana']], wide: true, re: true, show: s => d === 'y' || !s.buck.same },
    { k: `buck.${d}.beta`, t: 'num', l: 'Współczynnik β (l₀ = β·l)', list: [0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 1.0, 1.2, 1.5, 2.0, 2.5], min: 0.3, show: s => (d === 'y' || !s.buck.same) && s.buck[d].mode === 'beta' },
    { k: `buck.${d}.l0`, t: 'num', l: 'Długość wyboczeniowa l₀', u: 'm', list: [2, 2.5, 3, 3.5, 4, 5, 6, 8, 10], min: 0.1, show: s => (d === 'y' || !s.buck.same) && s.buck[d].mode === 'l0' },
    { k: `buck.${d}.k1`, t: 'num', l: 'k₁ – podatność węzła dolnego', list: [0, 0.1, 0.2, 0.5, 1, 2, 5, 10], min: 0, show: s => (d === 'y' || !s.buck.same) && s.buck[d].mode === 'k' },
    { k: `buck.${d}.k2`, t: 'num', l: 'k₂ – podatność węzła górnego', list: [0, 0.1, 0.2, 0.5, 1, 2, 5, 10], min: 0, show: s => (d === 'y' || !s.buck.same) && s.buck[d].mode === 'k' },
  ];
}
const GROUPS = [
  { id: 'geo', title: 'Przekrój, wysokość i podparcie', items: [
    { t: 'html', h: () => presetHTML() },
    { k: 'geom.shape', t: 'sel', l: 'Kształt przekroju', o: () => Object.entries(E.SHAPES), wide: true, re: true },
    ...DIMF(),
    { t: 'html', h: () => partsHTML() },
    { t: 'hint', h: s => POLY(s) && R && R.g && R.g.isPoly ? `A<sub>c</sub> = ${fmt(R.g.Ac / 1e6, 4)} m², środek ciężkości: x<sub>c</sub> = ${fmt(R.g.xc, 0)}, y<sub>c</sub> = ${fmt(R.g.yc, 0)} mm od lewej i górnej krawędzi; i<sub>y</sub> = ${fmt(R.g.iy, 1)}, i<sub>z</sub> = ${fmt(R.g.iz, 1)}${Math.abs(R.g.Iyz) > 1 ? `, i<sub>min</sub> = ${fmt(R.g.iMin, 1)} mm (oś główna)` : ''} mm` : '' },
    { k: 'geom.L', t: 'num', l: 'Wysokość słupa w świetle l', u: 'm', list: [2.5, 2.8, 3.0, 3.3, 3.5, 4.0, 4.5, 5.0, 6.0, 7.0, 8.0, 10.0], min: 0.5, max: 60 },
    { t: 'sub', l: 'Warunki podparcia i długość wyboczeniowa' },
    { k: 'buck.same', t: 'chk', l: 'Jednakowe w obu płaszczyznach (h i b)', re: true },
    ...buckFields('y'), ...buckFields('z'),
    { t: 'hint', exT: 'Jak wybrać warunki podparcia?', h: () => hintBuck() },
  ] },
  { id: 'mat', title: 'Materiały', items: [
    { t: 'html', h: () => concHTML() },
    { k: 'mat.steel', t: 'sel', l: 'Stal zbrojenia podłużnego', o: () => E.STEEL_LIST.map(s => [s.id, s.name]), wide: true },
    { k: 'mat.steelW', t: 'sel', l: 'Stal strzemion', o: () => E.STEEL_LIST.map(s => [s.id, s.name]), wide: true },
    { t: 'html', h: () => dgHTML() },
    { k: 'mat.diag', t: 'sel', l: 'Wykres σ–ε betonu (nośność przekroju)', o: [['parab', 'parabola-prostokąt (3.1.7(1))'], ['rect', 'prostokątny (3.1.7(3))']], wide: true },
    { t: 'hint', h: s => { const m = E.materials(E.normalize(s)); return `f<sub>cd</sub> = ${fmt(m.fcd)} MPa · E<sub>cm</sub> = ${fmt(m.Ecm / 1000, 0)} GPa · E<sub>cd</sub> = E<sub>cm</sub>/γ<sub>cE</sub> = ${fmt(m.Ecd / 1000, 1)} GPa · f<sub>yd</sub> = ${fmt(m.fyd)} MPa · ε<sub>yd</sub> = ${fmt(m.eyd * 1000, 2)}‰ · f<sub>ywd</sub> = ${fmt(m.fywd)} MPa`; } },
  ] },
  { id: 'env', title: 'Środowisko i otulina', items: [
    { k: 'env.exp', t: 'sel', l: 'Klasa ekspozycji (korozja)', o: () => E.EXPOSURES.map(x => [x, `${x} – ${E.EXP_DESC[x]}`]), wide: true },
    { t: 'hint', h: s => `${window.SZN && window.SZN.EXP && window.SZN.EXP[s.env.exp] ? `Np.: ${window.SZN.EXP[s.env.exp]}. ` : ''}<button class="lnk" data-expall="1">przykłady wszystkich klas ekspozycji</button>` },
    { k: 'env.expF', t: 'sel', l: 'Zamrażanie/rozmrażanie', o: [['-', 'brak'], ...['XF1', 'XF2', 'XF3', 'XF4'].map(x => [x, `${x} – ${E.EXP_DESC[x]}`])], wide: true },
    { k: 'env.expA', t: 'sel', l: 'Agresja chemiczna', o: [['-', 'brak'], ...['XA1', 'XA2', 'XA3'].map(x => [x, `${x} – ${E.EXP_DESC[x]}`])], wide: true },
    { k: 'env.life', t: 'sel', l: 'Projektowy okres użytkowania', o: [[50, '50 lat'], [100, '100 lat']], num: true },
    { k: 'env.scSel', t: 'sel', l: 'Klasa konstrukcji', o: [['auto', 'automatycznie (tab. 4.3N)'], ...[1, 2, 3, 4, 5, 6].map(i => ['S' + i, 'S' + i])] },
    { k: 'env.qc', t: 'chk', l: 'Specjalna kontrola jakości produkcji betonu (−1 klasa)' },
    { k: 'env.scRed', t: 'chk', l: 'Obniżenie klasy konstrukcji o 1 za klasę wytrzymałości betonu (tab. 4.3N)' },
    { k: 'env.dcdev', t: 'sel', l: 'Odchyłka wykonawcza Δc_{dev}', o: [[0, '0 mm'], [5, '5 mm'], [10, '10 mm'], [15, '15 mm']], num: true },
    { k: 'env.dcg', t: 'sel', l: 'Δc_{dur,γ} (dodatek bezp.)', o: [[0, '0 mm'], [5, '5 mm'], [10, '10 mm']], num: true },
    { k: 'env.cnomSel', t: 'sel', l: 'Otulina c_{nom} (do strzemion)', o: [['auto', 'automatycznie – wymagana (zaokr. do 5 mm)'], ['manual', 'podana ręcznie']], wide: true, re: true },
    { k: 'env.cnomVal', t: 'num', l: 'Przyjęta otulina c_{nom}', u: 'mm', list: rng(15, 80, 5), min: 0, show: s => s.env.cnomSel === 'manual' },
    { t: 'hint', h: () => R && R.cov ? `Klasa konstrukcji <b>S${R.cov.sc}</b>, c<sub>min,dur</sub> = ${R.cov.cdur} mm, c<sub>min,b</sub> = ${R.cov.cminb_main} mm (pręt) / ${R.cov.cminb_sw} mm (strzemię) → c<sub>nom</sub> wymagane <b>${R.cov.reqR} mm</b>, przyjęto <b>${R.cov.cnom} mm</b>${R.cov.manual && R.cov.cnom < R.cov.reqR ? ' <span style="color:var(--fail)">– mniej niż wymagane</span>' : ''}. Min. klasa betonu: ${R.cov.minCls}.` + (R.cov.redPossible && !R.cov.scRed && R.cov.cdurRed !== null ? ` ℹ Możliwe obniżenie klasy konstrukcji (beton ≥ ${R.cov.thr}): c<sub>min,dur</sub> ${R.cov.cdur} → ${R.cov.cdurRed} mm – zaznacz pole powyżej.` : '') : '' },
  ] },
  { id: 'load', title: 'Obciążenia i kombinacje', items: [
    { k: 'loads.mode', t: 'sel', l: 'Sposób zadania obciążeń', o: [['cases', 'obciążenia charakterystyczne → kombinacje automatycznie (PN-EN 1990)'], ['direct', 'siły obliczeniowe wprost (z programu statycznego)']], wide: true, re: true },
    { k: 'loads.sw', t: 'chk', l: 'Ciężar własny słupa (25 kN/m³) – dodawany do N na wysokości' },
    { k: 'loads.comb', t: 'sel', l: 'Kombinacja SGN (PN-EN 1990)', o: [['610ab', 'wzory 6.10a i 6.10b'], ['610', 'wzór 6.10']], wide: true, show: s => s.loads.mode === 'cases' },
    { k: 'loads.gG', t: 'num', l: 'γ_{G,sup}', list: [1.0, 1.15, 1.35], min: 0, show: s => s.loads.mode === 'cases' || s.loads.sw },
    { k: 'loads.gGinf', t: 'num', l: 'γ_{G,inf} (działanie korzystne)', list: [0.9, 1.0], min: 0, show: s => s.loads.mode === 'cases' },
    { k: 'loads.gQ', t: 'num', l: 'γ_{Q}', list: [0, 1.0, 1.5], min: 0, show: s => s.loads.mode === 'cases' },
    { k: 'loads.xi', t: 'num', l: 'ξ (redukcja obc. stałych w 6.10b)', list: [0.85, 0.9, 1.0], show: s => s.loads.mode === 'cases' && s.loads.comb === '610ab', min: 0 },
    { k: 'loads.rqp', t: 'num', l: 'Stosunek M_{0Eqp}/M_{0Ed} (pełzanie, kombinacja quasi-stała)', list: [0.4, 0.5, 0.6, 0.7, 0.8], min: 0, max: 1.5, show: s => s.loads.mode === 'direct' },
    { k: 'loads.rk', t: 'num', l: 'Siły charakterystyczne / obliczeniowe (SGU)', list: [0.67, 0.7, 0.74, 0.8], min: 0, max: 1, show: s => s.loads.mode === 'direct' },
    { t: 'hint', h: s => s.loads.mode === 'cases' ? 'Obciążenia dodajesz w panelu po prawej („Zestawienie obciążeń”) – kliknij wiersz, aby zmienić wartości. Program tworzy wszystkie kombinacje SGN: każde obciążenie zmienne obecne lub nie, kolejno jako wiodące, obciążenia dwukierunkowe (wiatr) z oboma znakami, ciężar stały z γ<sub>G,sup</sub> i γ<sub>G,inf</sub>.' : 'Siły obliczeniowe z programu statycznego (N i momenty I rzędu na końcach) wpisujesz w tabeli po prawej. Program dodaje imperfekcje, efekty II rzędu i mimośród minimalny. Do SGU siły charakterystyczne przyjmowane są jako ułamek obliczeniowych, a do pełzania – stosunek M<sub>0Eqp</sub>/M<sub>0Ed</sub>.' },
  ] },
  { id: 'sec2', title: 'Smukłość i efekty II rzędu', items: [
    { k: 'sec2.method', t: 'sel', l: 'Metoda analizy II rzędu', o: [['nc', 'nominalnej krzywizny (5.8.8)'], ['ns', 'nominalnej sztywności (5.8.7)'], ['gen', 'ogólna – analiza nieliniowa (5.8.6)']], wide: true, re: true },
    { k: 'sec2.c', t: 'sel', l: 'Współczynnik c (rozkład krzywizny)', o: [['10', '10 (≈ π², zwykle)'], ['9.87', 'π² = 9,87'], ['8', '8 (stały moment I rzędu)'], ['12', '12']], show: s => s.sec2.method === 'nc' },
    { k: 'sec2.nsVar', t: 'sel', l: 'Sztywność nominalna EI', o: [['full', 'wzory (5.21)–(5.22): K_c = k₁k₂/(1+φ_ef), K_s = 1'], ['simple', 'wzór (5.26): K_c = 0,3/(1+0,5φ_ef), K_s = 0 (ρ ≥ 0,01)']], wide: true, show: s => s.sec2.method === 'ns' },
    { k: 'sec2.imp', t: 'sel', l: 'Imperfekcje geometryczne (5.2)', o: [['theta', 'e_i = θ_i·l₀/2 (θ₀ = 1/200, α_h, α_m)'], ['l400', 'e_i = l₀/400 (uproszczenie 5.2(9))'], ['manual', 'e_i podany']], wide: true, re: true },
    { k: 'sec2.ei', t: 'num', l: 'Mimośród niezamierzony e_{i}', u: 'mm', list: [5, 10, 15, 20, 25], min: 0, show: s => s.sec2.imp === 'manual' },
    { k: 'sec2.e0', t: 'chk', l: 'Mimośród minimalny e₀ = max(h/30; 20 mm) (6.1(4))' },
    { k: 'sec2.creep', t: 'sel', l: 'Pełzanie efektywne φ_{ef}', o: [['calc', 'φ_ef = φ(∞,t₀)·M_0Eqp/M_0Ed (5.19)'], ['ignore', 'pomijane, gdy spełnione warunki 5.8.4(4)']], wide: true },
    { k: 'sec2.V2', t: 'chk', l: 'Siła poprzeczna od efektów II rzędu V ≈ π·M₂/l₀ (bezpiecznie)' },
    { k: 'sec2.biax', t: 'sel', l: 'Zginanie ukośne – kryterium decydujące', o: [['539', 'wzór (5.39) – 5.8.9(4)'], ['fiber', 'kontur nośności M_y–M_z (metoda włókien, 6.1)']], wide: true },
    { t: 'hint', h: () => hintSlender() },
  ] },
  { id: 'sls', title: 'Pełzanie i SGU', items: [
    { k: 'sls.phiSel', t: 'sel', l: 'Współczynnik pełzania φ(∞,t₀)', o: [['auto', 'obliczany wg zał. B'], ['manual', 'podany'], ['off', 'pominięty (φ = 0)']], wide: true, re: true },
    { k: 'sls.phi', t: 'num', l: 'φ(∞, t₀)', list: [1.0, 1.5, 2.0, 2.5, 3.0], min: 0, show: s => s.sls.phiSel === 'manual' },
    { k: 'sls.RH', t: 'sel', l: 'Wilgotność względna RH', o: [[40, '40% (ogrzewane wnętrza)'], [50, '50% (wnętrza)'], [60, '60%'], [70, '70%'], [80, '80% (na zewnątrz)'], [90, '90%']], num: true, wide: true, show: s => s.sls.phiSel === 'auto' },
    { k: 'sls.t0', t: 'sel', l: 'Wiek betonu przy obciążeniu t₀', o: [3, 7, 10, 14, 21, 28, 60, 90].map(v => [v, v + ' dni']), num: true, show: s => s.sls.phiSel === 'auto' },
    { k: 'sls.cem', t: 'sel', l: 'Klasa cementu', o: [['S', 'S (wolnowiążący)'], ['N', 'N (normalny)'], ['R', 'R (szybkowiążący)']], show: s => s.sls.phiSel === 'auto' },
    { k: 'sls.check', t: 'chk', l: 'Sprawdzenia SGU: naprężenia (7.2) i szerokość rys (7.3)' },
    { t: 'hint', h: () => R && R.creep ? `φ(∞, t₀) = <b>${fmt(R.creep.phi, 2)}</b>${R.creep.sel === 'auto' ? ` (h₀ = ${fmt(R.creep.h0, 0)} mm, RH = ${R.creep.RH}%, t₀ = ${R.creep.t0} d)` : ''}` : '' },
  ] },
  { id: 'det', title: 'Zbrojenie – strzemiona, zakłady, zakotwienia', items: [
    { k: 'reb.fixD', t: 'sel', l: 'Średnica prętów przy doborze zbrojenia', o: [['', 'automatycznie – najmniejsza masa stali'], ...E.MAIN_DIAS.filter(d => d !== 14).map(d => [String(d), '⌀' + d])], wide: true },
    { k: 'stir.d', t: 'sel', l: 'Średnica strzemion ⌀_{t}', o: [['auto', 'auto: max(6; ⌀/4)'], ...E.TIE_DIAS.map(d => [d, '⌀' + d])], re: true },
    { k: 'stir.s', t: 'num', auto: true, l: 'Rozstaw strzemion s (poza strefami zagęszczenia)', u: 'mm', list: ['auto', 100, 150, 200, 250, 300, 350, 400], ph: 'auto' },
    { k: 'stir.sRed', t: 'num', auto: true, l: 'Rozstaw w strefach zagęszczenia s_{red}', u: 'mm', list: ['auto', 75, 100, 125, 150, 175, 200, 225], ph: 'auto' },
    { k: 'stir.zB', t: 'num', auto: true, l: 'Długość strefy zagęszczenia u dołu', u: 'mm', list: ['auto', 400, 500, 600, 800, 1000, 1200, 1500, 2000], ph: 'auto' },
    { k: 'stir.zT', t: 'num', auto: true, l: 'Długość strefy zagęszczenia u góry', u: 'mm', list: ['auto', 300, 400, 500, 600, 800, 1000], ph: 'auto' },
    { k: 'stir.pins', t: 'sel', l: 'Szpilki / strzemiona wewnętrzne', o: [['auto', 'gdzie wymagane (9.5.3(6): ≤ 150 mm)'], ['all', 'przy każdym pręcie'], ['none', 'brak – tylko strzemię obwodowe']], wide: true, re: true, show: s => !ROUND(s) },
    { k: 'det.base', t: 'sel', l: 'Dół słupa', o: [['found', 'fundament – pręty startowe'], ['col', 'słup kondygnacji niższej – zakład nad stropem']], wide: true, re: true },
    { k: 'det.hF', t: 'num', l: 'Wysokość fundamentu h_{F}', u: 'mm', list: [400, 500, 600, 700, 800, 1000, 1200], min: 200, show: s => s.det.base === 'found' },
    { k: 'det.top', t: 'sel', l: 'Góra słupa', o: [['cont', 'pręty przedłużone na zakład do słupa wyżej'], ['anch', 'ostatnia kondygnacja – pręty zakotwione w stropie / belce']], wide: true },
    { k: 'det.hTop', t: 'num', l: 'Grubość stropu / wysokość belki nad słupem', u: 'mm', list: [200, 250, 300, 400, 500, 600, 700], min: 100 },
    { k: 'det.lap', t: 'sel', l: 'Udział prętów łączonych w jednym przekroju', o: [['100', 'wszystkie pręty (α₆ = 1,5)'], ['50', '50% prętów (α₆ = 1,4)']], wide: true },
    { k: 'det.Lmax', t: 'sel', l: 'Maks. długość pręta (handlowa)', o: [[6, '6 m'], [8, '8 m'], [10, '10 m'], [12, '12 m'], [14, '14 m'], [0, 'bez ograniczeń']], num: true },
    { t: 'hint', h: () => R && R.ties && R.lay.n ? `Strzemiona ⌀${R.lay.dt}: s<sub>cl,tmax</sub> = min(20⌀<sub>min</sub>; b; 400) = ${fmt(R.ties.scl, 0)} mm → przyjęto <b>s = ${R.ties.s} mm</b>; przy stropach (na długości ${fmt(R.ties.zB0, 0)} mm) i w strefie zakładu – <b>s = ${R.ties.sRed} mm</b> (≤ 0,6·s<sub>cl,tmax</sub>). Zakład prętów l₀ = <b>${fmt(R.anch.l0, 0)} mm</b> (${R.anch.tension ? 'pręty rozciągane' : 'pręty ściskane'}).` : '' },
  ] },
  { id: 'fire', title: 'Odporność ogniowa (PN-EN 1992-1-2)', items: [
    { k: 'fire.R', t: 'sel', l: 'Wymagana klasa odporności ogniowej', o: [['-', 'nie sprawdzać'], ...Object.keys(E.FIRE_COL).map(k => [k, k])] , re: true },
    { k: 'fire.side', t: 'sel', l: 'Ekspozycja na ogień', o: [['more', 'z więcej niż jednej strony'], ['one', 'z jednej strony (μ_fi ≤ 0,7)']], wide: true, show: s => s.fire.R !== '-' },
    { k: 'fire.eta', t: 'num', l: 'η_{fi} = N_{Ed,fi}/N_{Ed} (2.4.2(3))', list: [0.5, 0.6, 0.65, 0.7], min: 0.1, max: 1, show: s => s.fire.R !== '-' },
    { k: 'fire.muSel', t: 'sel', l: 'Stopień wykorzystania μ_{fi}', o: [['auto', 'obliczany: η_fi·N_Ed/N_Rd'], ['manual', 'podany (np. 0,7 – bezpiecznie)']], wide: true, re: true, show: s => s.fire.R !== '-' },
    { k: 'fire.mu', t: 'num', l: 'μ_{fi}', list: [0.2, 0.5, 0.7], min: 0.05, max: 1, show: s => s.fire.R !== '-' && s.fire.muSel === 'manual' },
    { k: 'fire.l0fiK', t: 'sel', l: 'Długość efektywna w pożarze l_{0,fi}', o: [[0.5, '0,5·l – kondygnacja pośrednia'], [0.7, '0,7·l – kondygnacja najwyższa'], [1.0, '1,0·l']], num: true, wide: true, show: s => s.fire.R !== '-' },
    { t: 'hint', h: () => fireHint() },
  ] },
  { id: 'coef', title: 'Współczynniki i parametry krajowe', closed: true, items: [
    { k: 'coef.gc', t: 'num', l: 'γ_{c}', list: [1.4, 1.5], min: 1 },
    { k: 'coef.gs', t: 'num', l: 'γ_{s}', list: [1.15], min: 1 },
    { k: 'coef.gcE', t: 'num', l: 'γ_{cE} (E_{cd} = E_{cm}/γ_{cE})', list: [1.2], min: 1 },
    { k: 'coef.acc', t: 'num', l: 'α_{cc}', list: [0.85, 1.0], min: 0.5, max: 1 },
    { k: 'coef.phiMin', t: 'num', l: '⌀_{min} prętów podłużnych (9.5.2(1))', u: 'mm', list: [8, 10, 12], min: 6 },
    { k: 'coef.k1', t: 'num', l: 'k₁ (σ_c ≤ k₁f_ck, char.)', list: [0.6], min: 0 },
    { k: 'coef.k2', t: 'num', l: 'k₂ (σ_c ≤ k₂f_ck, q-st.)', list: [0.45], min: 0 },
    { k: 'coef.k3', t: 'num', l: 'k₃ (σ_s ≤ k₃f_yk)', list: [0.8], min: 0 },
    { k: 'coef.eMaxFi', t: 'num', l: 'e_{max}/b w metodzie A (pożar)', list: [0.15, 0.25, 0.5], min: 0 },
  ] },
];
const POP = {
  reb: [
    { k: 'reb.pf', t: 'chk', l: 'Zbrojenie zadane osobno dla każdego boku (góra, dół, lewy, prawy)', re: true, show: RECT },
    { k: 'reb.nb', t: 'sel', l: 'Liczba prętów wzdłuż boku b (z narożnymi)', o: () => rng(2, 12, 1).map(v => [v, String(v)]), num: true, re: true, show: s => RECT(s) && !s.reb.pf },
    { k: 'reb.nh', t: 'sel', l: 'Liczba prętów wzdłuż boku h (z narożnymi)', o: () => rng(2, 12, 1).map(v => [v, String(v)]), num: true, re: true, show: s => RECT(s) && !s.reb.pf },
    { k: 'reb.nc', t: 'sel', l: s => SHP(s) === 'ring' ? 'Liczba prętów – obwód zewnętrzny' : 'Liczba prętów na obwodzie', o: () => rng(4, 40, 1).map(v => [v, String(v)]), num: true, re: true, show: ROUND },
    { k: 'reb.nci', t: 'sel', l: 'Liczba prętów – obwód wewnętrzny', o: () => [[0, 'brak (jedna warstwa)'], ...rng(4, 40, 1).map(v => [v, String(v)])], num: true, re: true, show: s => SHP(s) === 'ring' },
    { k: 'reb.dc', t: 'sel', l: s => ROUND(s) ? 'Średnica prętów' : POLY(s) ? 'Średnica prętów w narożach i przecięciach strzemion' : 'Średnica prętów narożnych', o: () => E.MAIN_DIAS.map(d => [d, '⌀' + d]), num: true, re: true, wide: true },
    { k: 'reb.dm', t: 'sel', l: 'Średnica prętów pośrednich', o: () => E.MAIN_DIAS.map(d => [d, '⌀' + d]), num: true, re: true, show: s => !ROUND(s) && !(RECT(s) && s.reb.pf) },
    ...['top', 'bot', 'lft', 'rgt'].flatMap(q => [
      { k: `reb.fc.${q}.n`, t: 'sel', l: `Bok ${E.FACE_N[q]} – pręty pośrednie (bez narożnych)`, o: () => rng(0, 14, 1).map(v => [v, String(v)]), num: true, re: true, show: s => RECT(s) && s.reb.pf },
      { k: `reb.fc.${q}.d`, t: 'sel', l: `Bok ${E.FACE_N[q]} – średnica`, o: () => E.MAIN_DIAS.map(d => [d, '⌀' + d]), num: true, re: true, show: s => RECT(s) && s.reb.pf && s.reb.fc && s.reb.fc[q].n > 0 }]),
    { k: 'reb.dci', t: 'sel', l: 'Średnica prętów – obwód wewnętrzny', o: () => [[0, 'jak na obwodzie zewnętrznym'], ...E.MAIN_DIAS.map(d => [d, '⌀' + d])], num: true, re: true, show: s => SHP(s) === 'ring' && s.reb.nci > 0 },
    { k: 'reb.sMax', t: 'sel', l: 'Pręty pośrednie na ścianach – rozstaw osiowy ≤', o: [[0, 'brak – tylko naroża i przecięcia strzemion'], [300, '300 mm'], [250, '250 mm'], [200, '200 mm'], [150, '150 mm'], [120, '120 mm'], [100, '100 mm']], num: true, re: true, wide: true, show: POLY },
    { t: 'hint', h: s => POLY(s) && Object.keys(s.reb.edge || {}).length ? `Liczba lub średnica prętów zadana osobno dla ${Object.keys(s.reb.edge).length} krawędzi (kliknięcie krawędzi przekroju). <button class="lnk" data-edgeclr="1">przywróć rozstaw automatyczny</button>` : '' },
    { t: 'hint', h: () => rebHint() },
  ],
  cov: [
    { k: 'env.cnomSel', t: 'sel', l: 'Otulina c_{nom} (do strzemion)', o: [['auto', 'automatycznie – wymagana (zaokr. do 5 mm)'], ['manual', 'podana ręcznie']], wide: true, re: true },
    { k: 'env.cnomVal', t: 'num', l: 'Przyjęta otulina c_{nom}', u: 'mm', list: rng(15, 80, 5), min: 0, show: s => s.env.cnomSel === 'manual' },
    { k: 'env.exp', t: 'sel', l: 'Klasa ekspozycji (korozja)', o: () => E.EXPOSURES.map(x => [x, `${x} – ${E.EXP_DESC[x]}`]), wide: true },
    { k: 'env.dcdev', t: 'sel', l: 'Odchyłka wykonawcza Δc_{dev}', o: [[0, '0 mm'], [5, '5 mm'], [10, '10 mm'], [15, '15 mm']], num: true },
    { t: 'sub', l: 'Otulina poszczególnych boków', show: RECT },
    ...[['top', 'górnego', 'g'], ['bot', 'dolnego', 'd'], ['lft', 'lewego', 'l'], ['rgt', 'prawego', 'p']].map(([q, nm, ix]) => ({ k: `env.cf.${q}`, t: 'num', l: `Otulina boku ${nm} c_{nom,${ix}}`, u: 'mm', list: ['auto', 20, 25, 30, 35, 40, 45, 50, 60, 70, 80], auto: true, blankAuto: true, ph: () => `auto: ${R && R.cov ? R.cov.cnom : ''}`, min: 0, show: RECT, re: true })),
    { t: 'hint', h: () => R && R.cov ? `Klasa konstrukcji <b>S${R.cov.sc}</b>, c<sub>min,dur</sub> = ${R.cov.cdur} mm, c<sub>min,b</sub> = ${R.cov.cminb_main} mm (pręt) / ${R.cov.cminb_sw} mm (strzemię) → c<sub>nom</sub> wymagane <b>${R.cov.reqR} mm</b>, przyjęto <b>${R.cov.cnom} mm</b>${R.cov.manual && R.cov.cnom < R.cov.reqR ? ' <span style="color:var(--fail)">– mniej niż wymagane</span>' : ''}.${R.fire ? ` Odporność ogniowa ${R.fire.R}: odległość osi prętów a = ${fmt(R.fire.a, 0)} mm${R.fire.aReq ? ` (wymagane ≥ ${fmt(R.fire.aReq, 0)} mm)` : ''}.` : ''}` : '' },
  ],
  tie: [
    { k: 'stir.d', t: 'sel', l: 'Średnica strzemion ⌀_{t}', o: [['auto', 'auto: max(6; ⌀/4)'], ...E.TIE_DIAS.map(d => [d, '⌀' + d])], re: true },
    { k: 'stir.s', t: 'num', auto: true, l: 'Rozstaw podstawowy s', u: 'mm', list: ['auto', 100, 150, 200, 250, 300, 350, 400], ph: 'auto' },
    { k: 'stir.rk', t: 'sel', l: 'Zbrojenie poprzeczne', o: [['hoop', 'strzemiona okrągłe (zamknięte, z zakładem końców)'], ['spiral', 'spirala (uzwojenie ciągłe o skoku s)']], wide: true, re: true, show: s => ROUND(s) },
    { k: 'stir.kind', t: 'sel', l: 'Rodzaj strzemion', o: () => Object.entries(E.STIR_KIND), wide: true, re: true, show: s => RECT(s) },
    { k: 'stir.pins', t: 'sel', l: 'Utrzymanie prętów pośrednich', o: [['auto', 'automatycznie – 9.5.3(6) (≤ 150 mm) i zasady poniżej'], ['all', 'każdy pręt pośredni'], ['none', 'brak (tylko strzemię obwodowe)']], wide: true, re: true, show: s => !ROUND(s) },
    { k: 'stir.alt', t: 'chk', l: 'Pręty narożne i co drugi pręt pośredni utrzymane strzemieniem lub szpilką (np. 5 prętów na boku – 2 narożne i środkowy)', re: true, show: s => !ROUND(s) },
    { k: 'stir.b350', t: 'chk', l: 'Przy boku przekroju ≥ 350 mm pręt pośredni utrzymany szpilką – strzemiona co najmniej trzycięte (dobór automatyczny i sprawdzenie)', re: true, show: s => !ROUND(s) },
    { t: 'hint', h: () => 'Zasady konstrukcyjne (jak w BelkaŻB; praktyka projektowa, PN-B-03264): przy „automatycznie” szpilki lub strzemiona wewnętrzne są dodawane tak, aby je spełnić; przy układzie ręcznym – tylko sprawdzane (uwaga w Podsumowaniu). PN-EN 1992-1-1 9.5.3(6) wymaga utrzymania prętów narożnych i każdego pręta w świetle ≤ 150 mm od pręta utrzymanego. „Dobierz zbrojenie” daje nieparzystą liczbę prętów na boku (2, 3, 5, 7…), żeby co drugi pręt był utrzymany symetrycznie – zamiast 4 prętów 5 i jedna szpilka przy środkowym; przy boku ≥ 350 mm co najmniej 3 pręty (szpilka przy środkowym).', show: s => !ROUND(s) },
    { k: 'stir.hookA', t: 'sel', l: 'Haki strzemion', o: [[135, '135° (zalecane)'], [90, '90°']], num: true },
    { k: 'stir.ext', t: 'num', auto: true, l: 'Prosty odcinek haka strzemion', u: 'mm', list: ['auto', 50, 60, 70, 75, 80, 100, 120, 150], ph: 'auto', min: 0 },
    { t: 'sub', l: 'Szpilki i strzemiona wewnętrzne (wartości domyślne elementów)', show: s => !ROUND(s) },
    { k: 'stir.pinD', t: 'sel', l: 'Średnica szpilek', o: [['', 'jak strzemion'], ...E.TIE_DIAS.map(d => [d, '⌀' + d])], show: s => !ROUND(s) },
    { k: 'stir.pinHook', t: 'sel', l: 'Haki szpilek', o: () => Object.entries(E.PIN_HOOK), show: s => !ROUND(s) },
    { k: 'stir.pinExt', t: 'num', auto: true, l: 'Prosty odcinek haka szpilek', u: 'mm', list: ['auto', 50, 60, 70, 75, 80, 100, 120, 150], ph: 'auto', min: 0, show: s => !ROUND(s) },
    { t: 'hint', h: () => R && R.ties ? `Wymagane: ⌀<sub>t</sub> ≥ ${fmt(R.ties.dtReq, 1)} mm; s ≤ ${fmt(R.ties.scl, 0)} mm (strefy przy stropach i zakładach ≤ ${fmt(R.ties.sclRed, 0)} mm)${isFinite(R.ties.sShear) ? `; ze ścinania s ≤ ${fmt(R.ties.sShear, 0)} mm` : ''}. Hak: 135° – prosty odcinek ≥ max(5⌀; 50 mm), 90° – ≥ max(10⌀; 70 mm) (rys. 8.5); „auto” = max(10⌀; 75 mm).` : '' },
  ],
  geo: [
    { k: 'geom.shape', t: 'sel', l: 'Kształt przekroju', o: () => Object.entries(E.SHAPES), wide: true, re: true },
    ...DIMF(),
    { k: 'env.cnomSel', t: 'sel', l: 'Otulina c_{nom}', o: [['auto', 'automatycznie – wymagana'], ['manual', 'podana ręcznie']], wide: true, re: true },
    { k: 'env.cnomVal', t: 'num', l: 'Przyjęta otulina c_{nom}', u: 'mm', list: rng(15, 80, 5), min: 0, show: s => s.env.cnomSel === 'manual' },
  ],
};
POP.schY = [...buckFields('y').map(f => Object.assign({}, f, { show: f.k.endsWith('.sch') || f.k.endsWith('.mode') ? undefined : s => s.buck.y.mode === (f.k.endsWith('beta') ? 'beta' : f.k.endsWith('l0') ? 'l0' : 'k'), l: typeof f.l === 'function' ? f.l(Object.assign({}, S, { buck: { same: true } })) : f.l })), { k: 'buck.same', t: 'chk', l: 'Jednakowe w obu płaszczyznach', re: true }];
POP.schZ = [...buckFields('z').map(f => Object.assign({}, f, { show: f.k.endsWith('.sch') || f.k.endsWith('.mode') ? undefined : s => s.buck.z.mode === (f.k.endsWith('beta') ? 'beta' : f.k.endsWith('l0') ? 'l0' : 'k'), l: typeof f.l === 'function' ? f.l(Object.assign({}, S, { buck: { same: true } })) : f.l })), { k: 'buck.same', t: 'chk', l: 'Jednakowe w obu płaszczyznach', re: true }];

// odporność ogniowa – wynik na bieżąco i podpowiedź, co zmienić (otulina, wymiary przekroju, stopień wykorzystania)
function fireHint() {
  if (!R || !R.fire) return '';
  const F = R.fire, tips = [];
  if (!F.ok) {
    if (F.bmin && F.b < F.bmin) tips.push(`zwiększ mniejszy wymiar przekroju do b ≥ ${F.bmin} mm`);
    if (F.aReq !== null && F.aReq !== undefined && F.a < F.aReq - 1e-6) { const dA = Math.ceil((F.aReq - F.a) / 5) * 5; tips.push(`zwiększ otulinę c<sub>nom</sub> z ${R.cov.cnom} do ≥ ${R.cov.cnom + dA} mm (odległość osi a = ${fmt(F.a, 0)} → ≥ ${fmt(F.aReq, 0)} mm)`); }
    if (F.aReq === null) tips.push('przekrój mniejszy od najmniejszego w tablicy 5.2a – zwiększ wymiary');
    if (S.fire.muSel === 'manual' && S.fire.mu >= 0.5) tips.push('przyjmij μ<sub>fi</sub> obliczany (zwykle mniejszy niż 0,7)');
    if (F.need8 && R.lay.n < 8) tips.push('zastosuj co najmniej 8 prętów');
  }
  return `<span style="color:var(--${F.ok ? 'ok' : 'fail'})">${F.ok ? '✔' : '✖'}</span> ${esc(F.R)}: a = ${fmt(F.a, 0)} mm (oś pręta od krawędzi), μ<sub>fi</sub> = ${fmt(F.mu, 2)}, l<sub>0,fi</sub> = ${fmt(F.l0fi / 1000, 2)} m; ${F.aReq !== null && F.aReq !== undefined ? `tab. 5.2a: a ≥ ${fmt(F.aReq, 0)} mm` : 'poza tab. 5.2a'}; wzór (5.7): R = ${fmt(F.Rcalc, 0)} min → <b style="color:var(--${F.ok ? 'ok' : 'fail'})">${F.ok ? 'spełnione' : 'niespełnione'}</b>${tips.length ? `<br><b>Co zmienić:</b> ${tips.join('; ')}.` : ''}`;
}
// przykłady klas ekspozycji
function expAll() {
  const X = (window.SZN && window.SZN.EXP) || {}, m = $('#modal');
  const rows = [...E.EXPOSURES, 'XF1', 'XF2', 'XF3', 'XF4', 'XA1', 'XA2', 'XA3'].map(c => `<tr><td><b>${c}</b></td><td>${esc(E.EXP_DESC[c] || '')}</td><td>${esc(X[c] || '')}</td></tr>`).join('');
  m.innerHTML = `<div class="dlg norm"><h3>Klasy ekspozycji – przykłady elementów</h3><p>Przykłady orientacyjne (por. PN-EN 1992-1-1, tab. 4.1 i PN-EN 206); o klasie decydują rzeczywiste warunki środowiska słupa.</p><div class="tscroll"><table class="sched exptab"><tr><th>Klasa</th><th>Środowisko</th><th>Przykłady elementów i obiektów</th></tr>${rows}</table></div><div class="dbtn"><button class="btn pri" id="nClose">Zamknij</button></div></div>`;
  m.style.display = 'flex'; popRedraw = null; $('#nClose', m).onclick = closeModal;
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-expall]')) { e.preventDefault(); expAll(); } });
function hintBuck() {
  const t = 'Schemat podparcia określa rozkład momentów od obciążeń poziomych (H, q, mimośród) i domyślną długość wyboczeniową l₀ = β·l (rys. 5.7). <b>Układ usztywniony</b> (przegub–przegub, utwierdzenie–przegub, utwierdzenie–utwierdzenie): głowica nie przesuwa się poziomo (stężenia, ściany, trzony) – efekty II rzędu w środkowej części słupa, momenty końcowe bez przyrostu. <b>Układ nieusztywniony</b> (wspornik, utwierdzenie przesuwne): przemieszczenie głowicy swobodne – efekty II rzędu dodają się do momentów na końcach. Przy ramach liczonych programem statycznym podaj podatności węzłów k₁, k₂ = (θ/M)·(EI/l) (0 – utwierdzenie, ∞ – przegub; norma zaleca k ≥ 0,1).';
  if (!R || !R.buck) return ['', t];
  const b = R.buck; const row = d => `${PL(d)}: l₀ = <b>${fmt(b[d].l0 / 1000, 2)} m</b> (β = ${fmt(b[d].beta, 2)}), i = ${fmt(b[d].i, 1)} mm, <b>λ = ${fmt(b[d].lam, 1)}</b>`;
  return [`${row('y')} · ${row('z')} · e<sub>i</sub> = ${fmt(R.imp.y, 1)} / ${fmt(R.imp.z, 1)} mm`, t];
}
function hintSlender() {
  if (!R || !R.res || !R.res.length) return '';
  const g = d => R.res.reduce((a, q) => (q[d].u > a[d].u ? q : a))[d];
  const row = d => { const r = g(d); return `${PL(d)}: λ = ${fmt(r.lam, 1)} ${r.slender ? '>' : '≤'} λ<sub>lim</sub> = ${fmt(r.lamLim, 1)} → ${r.slender ? `<b>M₂ = ${fmt(r.M2 / 1e6, 1)} kNm</b>` : 'efekty II rzędu pomijalne'}, φ<sub>ef</sub> = ${fmt(r.phiEf, 2)}`; };
  return [row('y') + '<br>' + row('z'), 'Smukłość graniczna λ<sub>lim</sub> = 20·A·B·C/√n (5.13N) zależy od pełzania (A), zbrojenia (B), stosunku momentów końcowych (C) i siły względnej n. Gdy λ > λ<sub>lim</sub>, moment obliczeniowy powiększa się o efekty II rzędu wybraną metodą. Wartości dla kombinacji decydującej.'];
}
function rebHint() {
  if (!R || !R.lay) return '';
  const L = R.lay, g = R.g;
  if (!L.n) return 'Brak zbrojenia – użyj „Dobierz zbrojenie” albo wybierz liczbę i średnicę prętów.';
  const clr = L.minClear;
  return `${L.n} prętów, A<sub>s</sub> = <b>${fmt(L.As, 0)} mm²</b>, ρ = ${fmt(L.As / g.Ac * 100, 2)}% (A<sub>s,min</sub> = ${fmt(R.AsMin || 0, 0)}, A<sub>s,max</sub> = ${fmt(0.04 * g.Ac, 0)} mm²); odstęp w świetle ${fmt(clr, 0)} mm ${clr >= L.smin ? '≥' : '<'} ${fmt(L.smin, 0)} mm${!g.circ ? `; szpilki: ${L.pins.length}` : ''}.`;
}

/* ------------------------------------------------------------- formularze */
const exDetails = (ex, t) => ex ? `<details class="exh"><summary>${t || 'Objaśnienie'}</summary><div>${ex}</div></details>` : '';
function hintHTML(f) { const h = f.h(S); if (!h) return ''; if (Array.isArray(h)) return (h[0] || '') + exDetails(h[1], f.exT); return f.ex ? exDetails(h, f.exT) : h; }
const lab = f => sym(typeof f.l === 'function' ? f.l(S) : f.l);
function fieldsHTML(items, gid) {
  let html = '';
  items.forEach((f, i) => {
    if (f.show && !f.show(S)) return;
    const id = `f_${gid}_${i}`;
    if (f.t === 'hint') { const h = hintHTML(f); html += `<div class="hint" data-hint="${gid}_${i}"${h ? '' : ' style="display:none"'}>${h}</div>`; return; }
    if (f.t === 'sub') { html += `<div class="lsub">${sym(f.l)}</div>`; return; }
    if (f.t === 'html') { html += f.h(S); return; }
    if (f.t === 'sel') {
      const v = getP(S, f.k); const opts = typeof f.o === 'function' ? f.o(S) : f.o;
      html += `<div class="row ${f.wide ? 'wide' : ''}"><label for="${id}">${lab(f)}</label><select id="${id}" data-k="${f.k}" data-num="${f.num ? 1 : ''}" data-re="${f.re ? 1 : ''}">${opts.map(([val, l]) => `<option value="${esc(val)}" ${String(val) === String(v === undefined ? '' : v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${f.wide ? '' : '<span></span>'}</div>`;
    } else if (f.t === 'num') {
      const v = getP(S, f.k);
      const isDim = /^geom\.(b|h|D|pipe\.|tee\.|ang\.)/.test(f.k);
      const ph = typeof f.ph === 'function' ? f.ph(S) : f.ph;
      html += `<div class="row"><label for="${id}">${lab(f)}</label><div class="combo"><input id="${id}" data-k="${f.k}" value="${f.blankAuto && v === 'auto' ? '' : esc(showNum(v))}" ${ph ? `placeholder="${esc(ph)}"` : ''} ${f.auto ? 'data-auto="1"' : ''} data-min="${f.min !== undefined ? f.min : ''}" data-max="${f.max !== undefined ? f.max : ''}" data-re="${f.re ? 1 : ''}" autocomplete="off" spellcheck="false"><button tabindex="-1" data-list="${esc(JSON.stringify(f.list || []))}" aria-label="lista">▾</button></div><span class="unit">${esc(f.u || '')}${isDim ? dimBadgeF(f.k) : ''}</span></div>`;
    } else if (f.t === 'chk') {
      html += `<label class="chk"><input type="checkbox" data-k="${f.k}" data-re="${f.re ? 1 : ''}" ${getP(S, f.k) ? 'checked' : ''}><span>${lab(f)}</span></label>`;
    }
  });
  return html;
}
function renderInputs() {
  renderAutoBar();
  const host = $('#inputs'), pane = $('#p-data'), st = pane ? pane.scrollTop : 0;
  const openState = {}; $$('details.grp', host).forEach(d => openState[d.dataset.id] = d.open);
  host.innerHTML = GROUPS.map(G => { const open = openState[G.id] !== undefined ? openState[G.id] : !G.closed; return `<details class="grp" data-id="${G.id}" ${open ? 'open' : ''}><summary>${esc(G.title)}</summary><div class="fields">${fieldsHTML(G.items, G.id)}</div></details>`; }).join('');
  if (pane) pane.scrollTop = st;
  bindInputs(host);
}
function refreshHints() {
  const all = GROUPS.map(G => [G.id, G.items]).concat(Object.entries(POP).map(([k, v]) => ['pop_' + k, v]));
  all.forEach(([gid, items]) => items.forEach((f, i) => {
    if (f.t !== 'hint') return;
    const el = $(`[data-hint="${gid}_${i}"]`); if (!el) return;
    const open = !!el.querySelector('details.exh[open]'), h = hintHTML(f); el.innerHTML = h; el.style.display = h ? '' : 'none'; if (open) { const d = el.querySelector('details.exh'); if (d) d.open = true; }
  }));
}
// schematy statyczne słupów (jak „Schemat statyczny” w BelkaŻB): typowe przypadki podparcia w obu płaszczyznach
const PRESETS = [
  ['pp', 'Przegub – przegub (słup usztywniony, np. wewnętrzny budynku)', { y: { sch: 'pp', mode: 'auto' } }],
  ['cant', 'Wspornik – utwierdzony u dołu, wolny u góry (hala, wiata, maszt)', { y: { sch: 'cant', mode: 'auto' } }],
  ['fp', 'Utwierdzony u dołu, przegub u góry (usztywniony)', { y: { sch: 'fp', mode: 'auto' } }],
  ['ff', 'Utwierdzony obustronnie (usztywniony)', { y: { sch: 'ff', mode: 'auto' } }],
  ['ffs', 'Utwierdzony obustronnie, głowica przesuwna (rama nieusztywniona)', { y: { sch: 'ffs', mode: 'auto' } }],
  ['kb', 'Słup ramy usztywnionej – podatności węzłów k₁, k₂ (wzór 5.15)', { y: { sch: 'pp', mode: 'k', k1: 0.2, k2: 0.2 } }],
  ['ku', 'Słup ramy nieusztywnionej – podatności węzłów k₁, k₂ (wzór 5.16)', { y: { sch: 'ffs', mode: 'k', k1: 0.2, k2: 0.2 } }],
  ['hall', 'Słup hali: wspornik w płaszczyźnie h, przegub–przegub w płaszczyźnie b (stężenia)', { y: { sch: 'cant', mode: 'auto' }, z: { sch: 'pp', mode: 'auto' } }],
  ['hall2', 'Słup hali ze stężeniem w połowie wysokości w płaszczyźnie b (l₀,b = 0,5·l)', { y: { sch: 'cant', mode: 'auto' }, z: { sch: 'pp', mode: 'beta', beta: 0.5 } }],
  ['top', 'Słup ostatniej kondygnacji: utwierdzony u dołu, przegub u góry, pręty kotwione w stropie', { y: { sch: 'fp', mode: 'auto' }, det: { top: 'anch' } }],
];
function presetOf(st) {
  const by = st.buck.y, bz = st.buck.same ? st.buck.y : st.buck.z;
  for (const [k, , p] of PRESETS) {
    const qy = p.y, qz = p.z || p.y, eq = (b, q) => b.sch === q.sch && b.mode === q.mode && (q.mode !== 'beta' || Math.abs(b.beta - q.beta) < 1e-9);
    if (eq(by, qy) && eq(bz, qz) && (!p.det || st.det.top === p.det.top) && (p.z ? !st.buck.same : true)) return k;
  }
  return 'manual';
}
const SCH_ICON = (k) => {
  const p = (PRESETS.find(q => q[0] === k) || [])[2]; if (!p) return '';
  const one = (sch, x) => { const t = 12, b = 68; let s = `<line x1="${x}" y1="${t}" x2="${x}" y2="${b}" stroke="#39414f" stroke-width="3"/>`;
    const hat = (y, up) => { let q = `<line x1="${x - 10}" y1="${y}" x2="${x + 10}" y2="${y}" stroke="#1b2230" stroke-width="1.5"/>`; for (let i = 0; i < 5; i++) q += `<line x1="${x - 10 + i * 5}" y1="${y}" x2="${x - 14 + i * 5}" y2="${y + (up ? -4 : 4)}" stroke="#5d6778" stroke-width="0.8"/>`; return q; };
    const pin = (y, up) => `<path d="M${x},${y} l-5,${up ? -8 : 8} h10 z" fill="#ffffff" stroke="#1b2230" stroke-width="1.1"/>`;
    if (sch === 'pp') s += pin(b, false) + pin(t, true); else if (sch === 'fp') s += hat(b, false) + pin(t, true); else if (sch === 'ff') s += hat(b, false) + hat(t, true); else if (sch === 'ffs') s += hat(b, false) + hat(t - 3, true) + `<circle cx="${x - 4}" cy="${t - 1}" r="1.6" fill="none" stroke="#1b2230"/><circle cx="${x + 4}" cy="${t - 1}" r="1.6" fill="none" stroke="#1b2230"/>`; else if (sch === 'cant') s += hat(b, false);
    return s; };
  const y = p.y, z = p.z || p.y;
  return `<svg width="70" height="80" viewBox="0 0 70 80" class="schic">${one(y.sch, 22)}${one(z.sch, 50)}<text x="22" y="79" font-size="8" text-anchor="middle" fill="#7a8494">h</text><text x="50" y="79" font-size="8" text-anchor="middle" fill="#7a8494">b</text></svg>`;
};
function presetHTML() {
  const cur = presetOf(S);
  return `<div class="row wide"><label for="fPreset">Schemat statyczny</label><select id="fPreset" data-preset="1">${PRESETS.map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}<option value="manual" ${cur === 'manual' ? 'selected' : ''}>Inny – warunki podparcia ustawione poniżej</option></select></div><div class="rowbtn"><button type="button" class="btn sm" id="presetBtn" title="Typowe schematy statyczne słupów z rysunkiem">Schematy typowe…</button></div>`;
}
function applyPreset(k) {
  const p = (PRESETS.find(q => q[0] === k) || [])[2]; if (!p) return;
  const set = (d, q) => { Object.assign(S.buck[d], { sch: q.sch, mode: q.mode }); if (q.beta !== undefined) S.buck[d].beta = q.beta; if (q.k1 !== undefined) { S.buck[d].k1 = q.k1; S.buck[d].k2 = q.k2; } };
  set('y', p.y); if (p.z) { S.buck.same = false; set('z', p.z); } else { S.buck.same = true; S.buck.z = JSON.parse(JSON.stringify(S.buck.y)); }
  if (p.det) Object.assign(S.det, p.det);
  changed(true);
}
function presetPopup() {
  const m = $('#modal'), cur = presetOf(S);
  m.innerHTML = `<div class="dlg wide"><h3>Schematy statyczne słupów</h3><div class="pcards">${PRESETS.map(([k, l]) => `<button class="pcard ${cur === k ? 'on' : ''}" data-pk="${k}">${SCH_ICON(k)}<span>${esc(l)}</span></button>`).join('')}</div>
    <p class="hint keep">Schemat określa podparcie słupa w płaszczyznach h i b: długość wyboczeniową l₀ = β·l (rys. 5.7), rozkład momentów od obciążeń poziomych i mimośrodu oraz to, czy układ jest usztywniony. Po wyborze można zmienić szczegóły (warunki podparcia, β, l₀, k₁, k₂) w Danych albo klikając podporę na schemacie.</p><div class="dbtn"><button class="btn pri" id="pcClose">Zamknij</button></div></div>`;
  m.style.display = 'flex'; popRedraw = null; $('#pcClose', m).onclick = closeModal;
  $$('[data-pk]', m).forEach(b => b.onclick = () => { closeModal(); applyPreset(b.dataset.pk); toast(`Schemat statyczny: ${(PRESETS.find(q => q[0] === b.dataset.pk) || [])[1]}.`, 3000); });
}
// klasa betonu: lista z „Auto” (minimalna dla ekspozycji, wyższa – gdy wymaga jej dobór), blokada klasy, tabela parametrów klas (jak BelkaŻB 2.10)
const LOCK_SVG = on => `<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.2 7 V4.8 a2.8 2.8 0 0 1 5.6 0 ${on ? 'V7' : 'V5.6'}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
function concHTML() {
  const a = S.mat.autoC, lk = S.mat.lockC, mc = E.minClsOf(S);
  const opts = `<option value="auto" ${a ? 'selected' : ''}>Auto${a ? ` – ${esc(S.mat.concrete)}` : ''}</option>` + E.CONC_NAMES.map(n => `<option value="${n}" ${!a && n === S.mat.concrete ? 'selected' : ''}>${n}</option>`).join('');
  let info = '';
  if (a) info = `Klasa <b>Auto</b> – obecnie przyjęta <b>${esc(S.mat.concrete)}</b>: ${S.mat.cDes && E.classIdx(S.mat.cDes) > E.classIdx(mc) ? `podniesiona w doborze (przy niższej nie dało się spełnić wszystkich warunków); minimalna dla ekspozycji – ${mc}` : `minimalna dla klas ekspozycji ${[S.env.exp, S.env.expF, S.env.expA].filter(e => e && e !== '-').join(', ')} (zał. E)`}. „Dobierz zbrojenie” / „Dobierz wszystko” podnoszą ją tylko wtedy, gdy przy niższej klasie nie da się spełnić warunków.`;
  else if (lk) info = `Klasa <b>${esc(S.mat.concrete)}</b> zablokowana – dobór jej nie zmienia${E.classIdx(S.mat.concrete) < E.classIdx(mc) ? ` (uwaga: niższa od minimalnej dla ekspozycji – ${mc})` : ''}.`;
  else if (E.classIdx(S.mat.concrete) < E.classIdx(mc)) info = `Klasa niższa od minimalnej dla ekspozycji (zał. E): ${mc}.`;
  return `<div class="row concrow"><label for="fConc">Klasa betonu</label><div class="concbox"><select id="fConc" data-conc="1" title="Auto – klasa dobierana automatycznie">${opts}</select><button type="button" class="btn sm lockb${lk ? ' on' : ''}" id="concLock" aria-pressed="${lk ? 'true' : 'false'}" title="${lk ? 'Klasa zablokowana – kliknij, aby odblokować' : 'Zablokuj klasę – dobór zbrojenia i przekroju nie zmieni klasy betonu'}">${LOCK_SVG(lk)}</button></div><span></span></div>
    <div class="rowbtn"><button type="button" class="btn sm" id="concTab" title="f_ck, f_cm, f_ctm, E_cm, odkształcenia graniczne – PN-EN 1992-1-1, tablica 3.1">Parametry klas betonu…</button></div>${info ? `<div class="hint keep info">${info}</div>` : ''}`;
}
// maksymalny wymiar kruszywa: „Auto” – największa frakcja, przy której prześwity prętów spełniają 8.2(2)
function dgHTML() {
  const a = S.mat.dgAuto, dg = R && R.dg ? R.dg : null;
  const opts = `<option value="auto" ${a ? 'selected' : ''}>Auto${a && dg ? ` – ${dg.sel} mm` : ''}</option>` + [8, 16, 22, 32].map(v => `<option value="${v}" ${!a && +S.mat.dg === v ? 'selected' : ''}>${v} mm</option>`).join('');
  const info = a ? (dg ? `Kruszywo <b>Auto</b> – dobrano <b>d<sub>g</sub> = ${dg.sel} mm</b>: ${isFinite(dg.lim) ? `najmniejszy prześwit prętów ${fmt(dg.lim + 5, 0)} mm, a 8.2(2) wymaga s ≥ d<sub>g</sub> + 5 mm → d<sub>g</sub> ≤ ${fmt(dg.lim, 0)} mm` : 'brak ograniczenia od prześwitu prętów'}; typoszereg 8 / 16 / 22 / 32 mm.` : 'Kruszywo Auto – wartość po obliczeniu.') :
    (dg && isFinite(dg.lim) && dg.lim < S.mat.dg ? `Uwaga: najmniejszy prześwit prętów ${fmt(dg.lim + 5, 0)} mm – dla d<sub>g</sub> = ${S.mat.dg} mm wymagane ≥ ${S.mat.dg + 5} mm (8.2(2)).` : '');
  return `<div class="row"><label for="fDg">Maks. wymiar kruszywa d<sub>g</sub></label><select id="fDg" data-dg="1">${opts}</select><span></span></div>${info ? `<div class="hint keep info">${info}</div>` : ''}`;
}
function concTablePopup() {
  const m = $('#modal'), cur = S.mat.concrete;
  const rows = E.CONC_NAMES.map(n => { const q = E.materials(Object.assign({}, S, { mat: Object.assign({}, S.mat, { concrete: n, autoC: false }) })); return `<tr class="${n === cur ? 'selr' : ''}" data-cls="${n}" style="cursor:pointer" title="Kliknij, aby przyjąć tę klasę"><td><b>${n}</b></td><td class="n">${fmt(q.fck, 0)}</td><td class="n">${fmt(q.fck + 8, 0)}</td><td class="n">${fmt(q.fctm, 1)}</td><td class="n">${fmt(q.Ecm / 1000, 0)}</td><td class="n">${fmt(q.ec2 * 1000, 2)}</td><td class="n">${fmt(q.ecu2 * 1000, 2)}</td><td class="n">${fmt(q.npar, 2)}</td><td class="n">${fmt(q.fcd, 1)}</td></tr>`; }).join('');
  m.innerHTML = `<div class="dlg wide"><h3>Parametry klas betonu (PN-EN 1992-1-1, tablica 3.1)</h3><div class="tscroll"><table class="sched"><thead><tr><th>Klasa</th><th>f<sub>ck</sub> [MPa]</th><th>f<sub>cm</sub> [MPa]</th><th>f<sub>ctm</sub> [MPa]</th><th>E<sub>cm</sub> [GPa]</th><th>ε<sub>c2</sub> [‰]</th><th>ε<sub>cu2</sub> [‰]</th><th>n</th><th>f<sub>cd</sub> [MPa]</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="hint keep">f<sub>cd</sub> = α<sub>cc</sub>·f<sub>ck</sub>/γ<sub>C</sub> (α<sub>cc</sub> = ${fmt(S.coef.acc, 2)}, γ<sub>C</sub> = ${fmt(S.coef.gc, 2)} – z danych). Kliknij wiersz, aby przyjąć klasę (wyłącza „Auto”).</p><div class="dbtn"><button class="btn pri" id="ctClose">Zamknij</button></div></div>`;
  m.style.display = 'flex'; popRedraw = null; $('#ctClose', m).onclick = closeModal;
  $$('tr[data-cls]', m).forEach(tr => tr.addEventListener('click', () => { S.mat.concrete = tr.dataset.cls; S.mat.autoC = false; closeModal(); changed(true); }));
}
// zmienny przekrój na wysokości słupa (jak „+ zmienny przekrój w tym przęśle” w BelkaŻB): odcinki od–do z innym b × h albo ⌀D
function partsHTML() {
  const G = S.geom, sh = G.shape; if (sh !== 'rect' && sh !== 'circ') return '';
  const P = G.parts || [];
  const res = d => R && R.partRes ? R.partRes.filter(q => q.P.pi === d) : [];
  const rows = P.map((p, i) => { const rr = res(i), u = rr.length ? Math.max(...rr.map(q => q.u)) : null;
    return `<div class="partrow"><div><b class="pl">odcinek ${i + 1}</b> z = <input class="txt n" data-pt="${i}.z0" value="${esc(showNum(p.z0))}" inputmode="decimal"> … <input class="txt n" data-pt="${i}.z1" value="${esc(showNum(p.z1))}" inputmode="decimal"> m${u !== null ? ` <b class="pu" style="color:var(--${u > 1 ? 'fail' : 'ok'})">η = ${isFinite(u) ? fmt(u * 100, 0) : '∞'}%</b>` : ''}</div><div>${sh === 'rect' ? `b × h = <input class="txt n" data-pt="${i}.b" value="${esc(showNum(p.b))}" inputmode="decimal"> × <input class="txt n" data-pt="${i}.h" value="${esc(showNum(p.h))}" inputmode="decimal">` : `⌀D = <input class="txt n" data-pt="${i}.D" value="${esc(showNum(p.D))}" inputmode="decimal">`} mm <button class="del" data-ptdel="${i}" title="Usuń odcinek">×</button></div></div>`; }).join('');
  return `<div class="parts">${rows}<button class="lnk" id="ptAdd">+ zmienny przekrój na wysokości słupa</button>${P.length ? '<details class="hint"><summary>Jak liczony jest zmienny przekrój?</summary>W odcinku – inny przekrój, te same pręty (rozmieszczone w przekroju odcinka). Sprawdzane: M<sub>Ed</sub> ≤ M<sub>Rd</sub>(N<sub>Ed</sub>) przekroju odcinka w jego punktach (z imperfekcją i II rzędem przekroju podstawowego), rozstaw prętów, strzemiona; smukłość – dla przekroju podstawowego (uwaga przy mniejszym odcinku). Pręty przy zmianie przekroju – odgięcie 1:6 lub osobne pręty (detal).</details>' : ''}</div>`;
}
function bindParts(host) {
  const a = $('#ptAdd', host); if (a) a.onclick = () => { const G = S.geom; G.parts = G.parts || []; const L = G.L; G.parts.push({ z0: +(L * 0.75).toFixed(2), z1: L, b: Math.max(200, G.b - 50), h: Math.max(200, G.h - 50), D: Math.max(250, G.D - 50) }); changed(true); };
  $$('[data-pt]', host).forEach(inp => inp.addEventListener('change', () => { const [i, k] = inp.dataset.pt.split('.'), v = parseNum(inp.value); if (v === null || v < 0) { inp.classList.add('bad'); return; } S.geom.parts[+i][k] = v; changed(true); }));
  $$('[data-ptdel]', host).forEach(b => b.onclick = () => { S.geom.parts.splice(+b.dataset.ptdel, 1); changed(true); });
}
function bindMat(host) {
  const ps = $('select[data-preset]', host); if (ps) ps.addEventListener('change', () => { if (ps.value !== 'manual') applyPreset(ps.value); });
  const pb = $('#presetBtn', host); if (pb) pb.onclick = () => presetPopup();
  bindParts(host);
  const cs = $('select[data-conc]', host);
  if (cs) cs.addEventListener('change', () => { if (cs.value === 'auto') { S.mat.autoC = true; S.mat.lockC = false; S.mat.cDes = ''; } else { S.mat.autoC = false; S.mat.concrete = cs.value; } changed(true); });
  const lk = $('#concLock', host);
  if (lk) lk.onclick = () => { S.mat.lockC = !S.mat.lockC; if (S.mat.lockC) S.mat.autoC = false; changed(true); toast(S.mat.lockC ? `Klasa betonu ${S.mat.concrete} zablokowana – dobór jej nie zmieni.` : 'Klasa betonu odblokowana – dobór może ją podnieść, gdy przy niższej nie da się spełnić warunków.', 2500); };
  const ct = $('#concTab', host); if (ct) ct.onclick = () => concTablePopup();
  const dg = $('select[data-dg]', host);
  if (dg) dg.addEventListener('change', () => { if (dg.value === 'auto') S.mat.dgAuto = true; else { S.mat.dgAuto = false; S.mat.dg = +dg.value; } changed(true); });
}
function bindInputs(host) {
  bindMat(host);
  $$('select[data-k]', host).forEach(el => el.addEventListener('change', () => {
    let v = el.value; if (el.dataset.num) v = parseNum(v);
    setP(S, el.dataset.k, v);
    if (el.dataset.k.startsWith('buck.y') && S.buck.same) S.buck.z = JSON.parse(JSON.stringify(S.buck.y));
    changed(!!el.dataset.re);
  }));
  $$('input[type=checkbox][data-k]', host).forEach(el => el.addEventListener('change', () => {
    if (el.dataset.k === 'reb.pf' && el.checked) { ensurePF(); changed(true); return; }
    setP(S, el.dataset.k, el.checked); if (el.dataset.k === 'buck.same' && el.checked) S.buck.z = JSON.parse(JSON.stringify(S.buck.y)); changed(!!el.dataset.re); }));
  $$('.combo input', host).forEach(el => {
    el.addEventListener('input', () => numInput(el, false));
    el.addEventListener('change', () => numInput(el, true));
    el.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && e.altKey) { openList(el.nextElementSibling); e.preventDefault(); } });
  });
  $$('.combo button', host).forEach(b => b.addEventListener('mousedown', e => { e.preventDefault(); openList(b); }));
}
function numInput(el, final) {
  const raw = el.value.trim(), k = el.dataset.k;
  const min = el.dataset.min !== '' ? parseFloat(el.dataset.min) : null, max = el.dataset.max ? parseFloat(el.dataset.max) : null;
  if (el.dataset.auto && (raw === '' || /^auto/i.test(raw))) { el.classList.remove('bad'); setP(S, k, 'auto'); if (final) el.value = 'auto'; changed(false); return; }
  if (raw === '' && /\.l0$|sec2\.ei/.test(k)) { el.classList.remove('bad'); setP(S, k, ''); changed(false); return; }
  const v = parseNum(raw);
  const bad = v === null || (min !== null && v < min) || (max !== null && v > max);
  el.classList.toggle('bad', bad); if (bad) return;
  setP(S, k, v);
  if (k.startsWith('buck.y') && S.buck.same) S.buck.z = JSON.parse(JSON.stringify(S.buck.y));
  if (final) el.value = showNum(v);
  changed(final && !!el.dataset.re);
}
let popFor = null;
function openList(btn) {
  const pop = $('#pop'); const inp = btn.previousElementSibling;
  if (popFor === inp && pop.style.display === 'block') { closeList(); return; }
  const list = JSON.parse(btn.dataset.list || '[]');
  pop.innerHTML = list.map(v => `<div data-v="${esc(String(v))}" class="${String(v) === String(parseNum(inp.value) ?? inp.value) ? 'cur' : ''}">${v === '' ? (inp.placeholder || '—') : esc(showNum(v))}</div>`).join('');
  const r = inp.parentElement.getBoundingClientRect();
  pop.style.display = 'block'; pop.style.minWidth = r.width + 'px';
  const ph = Math.min(260, pop.scrollHeight), below = window.innerHeight - r.bottom > ph + 6;
  pop.style.left = r.left + 'px'; pop.style.top = (below ? r.bottom + 2 : r.top - ph - 2) + 'px';
  popFor = inp;
  $$('div', pop).forEach(d => d.addEventListener('mousedown', e => { e.preventDefault(); inp.value = showNum(d.dataset.v); numInput(inp, true); closeList(); inp.focus(); }));
}
function closeList() { $('#pop').style.display = 'none'; popFor = null; }
document.addEventListener('mousedown', e => { if (!e.target.closest('#pop') && !e.target.closest('.combo button')) closeList(); });
window.addEventListener('resize', closeList);

/* ----------------------------------------------------------- obliczenia */
let tmr = null, popRedraw = null;
function changed(rerender) {
  dirty = true; updateTitle();
  if (rerender) { renderInputs(); }
  clearTimeout(tmr); tmr = setTimeout(recalc, 60);
  autosave();
}
function recalc() {
  stackPrep();
  try { R = E.calc(S); } catch (e) { R = { errors: ['Błąd obliczeń: ' + e.message], checks: [], S, res: [] }; console.error(e); }
  U.R = R; U.S = S;
  if (S.mat.autoC && R && R.S && R.S.mat && R.S.mat.concrete !== S.mat.concrete) { S.mat.concrete = R.S.mat.concrete; setTimeout(renderInputs, 0); }   // klasa Auto – przyjęta na bieżąco
  syncTicks();
  if (selCombo !== null && (!R.res || !R.res[selCombo])) selCombo = null;
  refreshHints();
  renderStatus();
  renderDsum();
  rendered = {};
  renderActive();
  dimQueue();
  if (popRedraw && $('#modal').style.display === 'flex') popRedraw();
}
function renderActive() {
  const t = $('.tabs button.on').dataset.tab;
  if (rendered[t]) return; rendered[t] = true;
  const el = $('#p-' + t);
  try {
    if (t === 'data') renderDataSide();
    else if (t === 'sec') renderSection(el);
    else if (t === 'chart') renderCharts(el);
    else if (t === 'elev') renderElev(el);
    else if (t === 'opt') optRender(el);
    else if (t === 'sum') renderSummary(el);
    else if (t === 'report') renderReport(el);
  } catch (e) { console.error(e); el.insertAdjacentHTML('afterbegin', `<div class="msg err">Błąd rysowania: ${esc(e.message)}</div>`); }
}
const errBox = () => R && R.errors && R.errors.length ? `<div class="msgs">${R.errors.map(e => `<div class="msg err">${esc(e)}</div>`).join('')}</div>` : '';

/* ------------------------------------------------- szybkie sprawdzenia */
const DSUM = [
  ['SGN', 'N + M', x => /^(My|Mz|Nmax|biax|biaxF)$/.test(x.id)],
  ['II rząd', 'smukłość', x => /^(stab|gen|lam140)$/.test(x.id)],
  ['SGN', 'ścinanie', x => /^V/.test(x.id)],
  ['SGU', 'naprężenia, rysy', x => /^(sck|scqp|ssk|wk)$/.test(x.id)],
  ['', 'konstrukcja', x => /^Konstrukcja|^Otulina/.test(x.grp)],
  ['', 'pożar', x => /^Odporność/.test(x.grp)],
];
function dsumHTML() {
  if (!R || !R.checks) return '';
  if (R.errors && R.errors.length) return `<div class="dsum"><span class="dsb fail">✖ błąd danych – wyniki niedostępne</span></div>`;
  let h = '<div class="dsum">';
  if (R.bare) h += `<button class="dsb fail" data-auto="1">✖ <b>brak zbrojenia</b> – dobierz</button>`;
  DSUM.forEach(([a, l, pr], gi) => {
    const cs = R.checks.filter(pr).filter(x => x.status !== 'info'); if (!cs.length) return;
    const st = cs.some(x => x.status === 'fail') ? 'fail' : cs.some(x => x.status === 'warn') ? 'warn' : 'ok';
    const rv = x => isFinite(x.ratio) ? x.ratio : 9.99, w = cs.reduce((p, q) => (rv(q) > rv(p) ? q : p));
    const bad = cs.filter(x => x.status === 'fail').length;
    h += `<button class="dsb ${st}" data-dg="${gi}" title="${esc(w.name.replace(/_\{?([^}]*)\}?/g, '$1'))}${isFinite(w.ratio) ? ' – ' + fmt(w.ratio * 100, 0) + '%' : ''} · kliknij, aby przejść do Podsumowania"><span class="ic">${st === 'fail' ? '✖' : st === 'warn' ? '!' : '✔'}</span>${a ? `<b>${a}</b> ` : ''}${l}<span class="pc">${isFinite(w.ratio) ? fmt(w.ratio * 100, 0) + '%' : '∞'}</span>${bad ? `<span class="nb">${bad}</span>` : ''}</button>`;
  });
  if (R.res && R.res.length) { const sl = DIRS().some(d => R.res.some(q => q[d].slender)); h += `<button class="dsb ${sl ? 'warn' : 'ok'}" data-dslen="1" title="Smukłość λ względem λ_lim – kliknij, aby przejść do Podsumowania (smukłość i efekty II rzędu)"><span class="ic">λ</span>${sl ? 'słup smukły – II rząd' : 'efekty II rzędu pomijalne'}</button>`; }
  return h + '</div>';
}
const DIRS = () => ['y', 'z'];
function renderDsum() {
  $$('#dsum, .dsumx').forEach(el => {
    el.innerHTML = dsumHTML();
    $$('[data-auto]', el).forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); doAutoReb(); }));
    // smukłość – Podsumowanie: wiersz smukłości decydującej (λ > λ_lim) albo pierwszy wiersz grupy „smukłość i efekty II rzędu”
    $$('[data-dslen]', el).forEach(b => b.addEventListener('click', () => { const c = R.checks; let i = c.findIndex(x => /^lam[yz]?$/.test(x.id) && x.ratio > 1); if (i < 0) i = c.findIndex(x => /smukłość/i.test(x.grp)); goSum(i); }));
    // klik w podgląd wyniku – Podsumowanie, wiersz warunku niespełnionego (albo z uwagą, albo decydującego) z wyróżnieniem
    $$('[data-dg]', el).forEach(b => b.addEventListener('click', () => {
      const pr = DSUM[+b.dataset.dg][2], c = R.checks;
      let i = c.findIndex(x => pr(x) && x.status === 'fail'); if (i < 0) i = c.findIndex(x => pr(x) && x.status === 'warn');
      if (i < 0) { let best = -1; c.forEach((x, j) => { if (pr(x) && x.status !== 'info' && (best < 0 || (isFinite(x.ratio) ? x.ratio : 9) > (isFinite(c[best].ratio) ? c[best].ratio : 9))) best = j; }); i = best; }
      goSum(i);
    }));
  });
  requestAnimationFrame(() => { const x = $$('.pane.on > .dsumx')[0]; if (x && x.offsetHeight) document.documentElement.style.setProperty('--dsh', x.offsetHeight + 'px'); });
}
// przejście do Podsumowania – wiersz sprawdzenia i (wszystkie) wiersze niespełnione wyróżnione
function goSum(i) {
  closeModal(); U.selectTab('sum');
  setTimeout(() => { const tr = $(`#p-sum tr[data-ci="${i}"]`); if (!tr) return; tr.scrollIntoView({ block: 'center' }); flash(tr); const g = $('.goto', tr); if (g) g.focus({ preventScroll: true }); }, 70);
}
function renderStatus() {
  const el = $('#status');
  const set = (cls, txt) => { el.className = cls; el.textContent = txt; };
  if (!R || (R.errors && R.errors.length)) { set('fail', '✖ Błąd danych'); return; }
  const fails = R.checks.filter(c => c.status === 'fail').length, warns = R.checks.filter(c => c.status === 'warn').length;
  if (fails) set('fail', `✖ Niespełnione warunki: ${fails}`);
  else if (warns) set('warn', `✔ Nośność OK · uwagi: ${warns} · η = ${fmt(R.maxUtil * 100, 0)}%`);
  else set('ok', `✔ Wszystkie warunki spełnione · η = ${fmt(R.maxUtil * 100, 0)}%`);
}
function flash(el) { if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2200); }
U.flash = flash;
// czerwone podświetlenie elementu do zmiany (pole, strefa przekroju) – trwa do kliknięcia poza oknem lub Esc
let hlgT = 0;
function hlg(t) {
  const els = (Array.isArray(t) ? t : [t]).flatMap(x => typeof x === 'string' ? $$(x) : x ? [x] : []);
  els.forEach((el, i) => {
    const box = el.closest && !(el instanceof SVGElement) ? (el.closest('.row, tr, label.chk, .zl') || el) : el;
    if (i === 0 && box.scrollIntoView) box.scrollIntoView({ block: 'center' });
    box.classList.remove('hlg'); void (box.offsetWidth || box.getBBox); box.classList.add('hlg');
  });
  if (els.length) hlgT = Date.now();
  return els.length;
}
const hlgOff = () => $$('.hlg').forEach(x => x.classList.remove('hlg'));
document.addEventListener('pointerdown', e => { if (Date.now() - hlgT < 400) return; if (e.target.closest && e.target.closest('#nmodal .dlg, #modal .dlg')) return; hlgOff(); }, true);
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; hlgOff(); if (schSel && !$('#modal .dlg') && !(document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) { schSel = false; rendered.data = false; renderActive(); } });
// powiększanie rysunków: Ctrl + kółko – zoom względem kursora (viewBox), przeciąganie – przesuw, dwuklik lub „✕” w rogu – 100%
const ZSVG = new WeakMap();
function zsvgOf(t) {
  let svg = t && t.closest ? t.closest('svg') : null; if (!svg) return null;
  for (let p = svg.parentElement && svg.parentElement.closest('svg'); p; p = p.parentElement && p.parentElement.closest('svg')) svg = p;
  if (svg.closest('button, .nozoom')) return null;
  const r = svg.getBoundingClientRect(); return r.width >= 120 && r.height >= 80 ? svg : null;
}
function zsvgGet(svg) {
  let z = ZSVG.get(svg);
  if (!z) { const vb = svg.viewBox && svg.viewBox.baseVal, r = svg.getBoundingClientRect(); const b = vb && vb.width > 0 ? { x: vb.x, y: vb.y, w: vb.width, h: vb.height } : { x: 0, y: 0, w: +svg.getAttribute('width') || r.width, h: +svg.getAttribute('height') || r.height };
    z = { b, v: Object.assign({}, b), had: svg.hasAttribute('viewBox') }; ZSVG.set(svg, z); }
  return z;
}
function zsvgApply(svg, z) {
  const b = z.b, v = z.v, k = b.w / v.w;
  let ov = svg.querySelector(':scope > g.zsvgov');
  if (k <= 1.001) { z.v = Object.assign({}, b); if (z.had) svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`); else svg.removeAttribute('viewBox'); if (ov) ov.remove(); return; }
  v.x = Math.min(b.x + b.w - v.w, Math.max(b.x, v.x)); v.y = Math.min(b.y + b.h - v.h, Math.max(b.y, v.y));
  svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
  if (!ov) { ov = document.createElementNS('http://www.w3.org/2000/svg', 'g'); ov.setAttribute('class', 'zsvgov'); svg.appendChild(ov); }
  const r = svg.getBoundingClientRect(), u = v.w / Math.max(1, r.width), txt = `${Math.round(k * 100)}% ✕`, tw = (txt.length * 6.4 + 10) * u, th = 18 * u;
  ov.innerHTML = `<title>Przywróć widok 100% (albo dwuklik na rysunku)</title><rect x="${v.x + v.w - tw - 4 * u}" y="${v.y + 4 * u}" width="${tw}" height="${th}" rx="${4 * u}" fill="#1d5bb8" fill-opacity="0.88"/><text x="${v.x + v.w - tw / 2 - 4 * u}" y="${v.y + 4 * u + th * 0.68}" font-size="${11 * u}" text-anchor="middle" fill="#fff" font-weight="600">${txt}</text>`;
}
const zsvgReset = svg => { const z = ZSVG.get(svg); if (!z) return; z.v = Object.assign({}, z.b); zsvgApply(svg, z); };
let zsDrag = null;
document.addEventListener('wheel', e => {
  if (!e.ctrlKey) return; const svg = zsvgOf(e.target); if (!svg) return;
  e.preventDefault(); const z = zsvgGet(svg), v = z.v, k0 = z.b.w / v.w, k = Math.max(1, Math.min(10, k0 * Math.exp(-e.deltaY * 0.0022)));
  let pt = null; try { const m = svg.getScreenCTM().inverse(), p0 = svg.createSVGPoint(); p0.x = e.clientX; p0.y = e.clientY; pt = p0.matrixTransform(m); } catch (er) { pt = { x: v.x + v.w / 2, y: v.y + v.h / 2 }; }
  const w2 = z.b.w / k, h2 = z.b.h / k; z.v = { x: pt.x - (pt.x - v.x) * w2 / v.w, y: pt.y - (pt.y - v.y) * h2 / v.h, w: w2, h: h2 };
  zsvgApply(svg, z);
}, { passive: false });
document.addEventListener('pointerdown', e => { if (e.button !== 0) return; const svg = zsvgOf(e.target); if (!svg) return; const z = ZSVG.get(svg); if (!z || z.b.w / z.v.w <= 1.001) return;
  if (e.target.closest('g.zsvgov')) { zsvgReset(svg); e.preventDefault(); return; }
  zsDrag = { svg, z, x0: e.clientX, y0: e.clientY, v0: Object.assign({}, z.v), moved: false }; });
document.addEventListener('pointermove', e => { if (!zsDrag) return; const dx = e.clientX - zsDrag.x0, dy = e.clientY - zsDrag.y0; if (!zsDrag.moved && Math.hypot(dx, dy) < 5) return; zsDrag.moved = true;
  const r = zsDrag.svg.getBoundingClientRect(), u = zsDrag.v0.w / Math.max(1, r.width); zsDrag.z.v = Object.assign({}, zsDrag.v0, { x: zsDrag.v0.x - dx * u, y: zsDrag.v0.y - dy * u }); zsvgApply(zsDrag.svg, zsDrag.z); });
document.addEventListener('pointerup', () => { if (zsDrag && zsDrag.moved) { const stop = ev => { ev.stopPropagation(); ev.preventDefault(); window.removeEventListener('click', stop, true); }; window.addEventListener('click', stop, true); setTimeout(() => window.removeEventListener('click', stop, true), 50); } zsDrag = null; });
document.addEventListener('dblclick', e => { const svg = zsvgOf(e.target); if (!svg) return; const z = ZSVG.get(svg); if (z && z.b.w / z.v.w > 1.001) { e.preventDefault(); e.stopPropagation(); zsvgReset(svg); } }, true);
// znaczniki „sprawdzone”: warunek, który przestał być spełniony – odznaczany; który zaczął być spełniony (lub nowy spełniony) – zaznaczany
const SAT = c => c.status === 'ok' || c.status === 'info';
let prevStat = null;
function syncTicks() {
  if (!R || !R.checks || !R.checks.length || (R.errors && R.errors.length)) return;
  const T = S.meta.ticks = S.meta.ticks || {};
  let ch = false;
  if (!S.meta.ticksInit) {
    Object.keys(T).forEach(k => { if (!R.checks.some(c => c.key === k)) delete T[k]; });
    if (!Object.keys(T).length) R.checks.forEach(c => { if (SAT(c)) T[c.key] = true; });
    S.meta.ticksInit = true; ch = true;
  } else if (prevStat) {
    R.checks.forEach(c => {
      const p = prevStat[c.key], now = SAT(c);
      if ((p === undefined || p === false) && now && !T[c.key]) { T[c.key] = true; ch = true; }
      else if (p === true && !now && T[c.key]) { delete T[c.key]; ch = true; }
    });
  }
  prevStat = {}; R.checks.forEach(c => { prevStat[c.key] = SAT(c); });
  if (ch) autosave();
}
// „pokaż →”: przejście z Podsumowania do miejsca, którego dotyczy warunek – z czerwonym podświetleniem tego, co zmienić
function gotoCheck(c) {
  const id = c.id, at = c.at || {};
  const go = (tab, fn) => { closeModal(); U.selectTab(tab); setTimeout(() => { try { fn && fn(); } catch (e) { console.error(e); } }, 90); };
  const inPop = (open, sels) => { open(); setTimeout(() => { if (!hlg(sels.map(q => '#modal ' + q))) hlg('#modal .dlg'); }, 60); };
  const dat = sels => go('data', () => { $$('#inputs details.grp').forEach(d => { if (sels.some(q => d.querySelector(q.replace('#inputs ', '')))) d.open = true; }); hlg(sels); });
  const barZ = dir => { const L = R.lay, g = R.g; if (g.round) return ['#p-sec .ringz']; if (g.isPoly) return ['#p-sec .facez', '#p-sec .cornz'];
    return dir === 'y' ? ['#p-sec .facez[data-z="f:top"]', '#p-sec .facez[data-z="f:bot"]', '#p-sec .cornz'] : dir === 'z' ? ['#p-sec .facez[data-z="f:lft"]', '#p-sec .facez[data-z="f:rgt"]', '#p-sec .cornz'] : ['#p-sec .facez', '#p-sec .cornz']; };
  const sec = sels => go('sec', () => { if (!hlg(sels)) hlg('#p-sec .rebbar'); });
  const dims = ['#inputs [data-k="geom.b"]', '#inputs [data-k="geom.h"]', '#inputs [data-k="geom.D"]', '#inputs [data-k="geom.pipe.D"]', '#inputs [data-k="geom.pipe.t"]', '#inputs [data-k^="geom.tee"]', '#inputs [data-k^="geom.ang"]'];
  if (R.bare || id === 'bare') return sec(['#sbAuto']);
  if (id === 'cnom') return go('sec', () => inPop(() => covPopup(), ['[data-k="env.cnomSel"]', '[data-k="env.cnomVal"]']));
  if (id === 'cnomF' && at.face) return go('sec', () => inPop(() => facePopup(at.face, 'cov'), ['#fcC']));
  if (id === 'minclass') return dat(['#inputs [data-k="mat.concrete"]', '#inputs [data-k="env.exp"]']);
  if (id === 'wall' || id === 'lam140' || id === 'lamP') return dat(dims);
  if (id === 'stab' || id === 'gen' || /^lam/.test(id)) { const d = at.dir || (/płaszczyźnie b/.test(c.name) ? 'z' : 'y'); return dat([`#inputs [data-k="buck.${S.buck.same ? 'y' : d}.sch"]`, `#inputs [data-k="buck.${S.buck.same ? 'y' : d}.mode"]`, ...dims]); }
  if (['My', 'Mz', 'Nmax', 'biax', 'biaxF', 'asmin', 'asmax', 'asmaxl', 'phimin', 'nbars', 'fit'].includes(id)) return sec([...barZ(id === 'My' ? 'y' : id === 'Mz' ? 'z' : ''), '#sbAuto']);
  if (id === 'sp') { const L = R.lay, F = L.faces; if (!R.g.round && !R.g.isPoly && F.top) return sec(['top', 'bot', 'lft', 'rgt'].filter(k => F[k].clear < L.smin - 0.5).map(k => `#p-sec .facez[data-z="f:${k}"]`).concat(L.minClear < L.smin - 0.5 ? ['#p-sec .cornz'] : [])); return sec(barZ('')); }
  if (id === 'tied') return go('sec', () => inPop(() => tiePopup(), ['[data-k="stir.pins"]']));
  if (id === 'alt') return go('sec', () => inPop(() => tiePopup(), ['[data-k="stir.alt"]', '[data-k="stir.pins"]']));
  if (id === 'leg350') return go('sec', () => inPop(() => tiePopup(), ['[data-k="stir.b350"]', '[data-k="stir.kind"]']));
  if (id === 'vib') return go('sec', () => { hlg(['#vibOn', '#p-sec .inz']); });
  if (id === 'phit') return go('sec', () => inPop(() => tiePopup(), ['[data-k="stir.d"]']));
  if (id === 'phip') return go('sec', () => inPop(() => tiePopup(), ['[data-k="stir.pinD"]', '.tpcs']));
  if (id === 'hook') return go('sec', () => inPop(() => tiePopup(), ['[data-k="stir.ext"]', '[data-k="stir.pinExt"]']));
  if (id === 'st' || id === 'st2' || /^V[yz]$/.test(id)) return go('sec', () => inPop(() => tiePopup(), ['[data-k="stir.s"]', '[data-k="stir.d"]']));
  if (/^Vmax/.test(id)) return dat(dims);
  // zakłady, zakotwienie i długości prętów – zakładka Zbrojenie słupa, okno „Wymiary pręta” (jak w BelkaŻB)
  const posK = k => { const r = R.sched && R.sched.rows.find(q => q.kind === k); return r ? r.pos : null; };
  if (id === 'lapE') return go('elev', () => { const top = S.det.dTop && R.sched.lapTop != null && (R.sched.lapSt == null || !S.det.dSt || R.sched.lapTop <= R.sched.lapSt); barPopup(top ? (posK('main') || posK('startUp')) : posK('start'), 'T'); });
  if (id === 'lap') return go('elev', () => inPop(() => lapPopup(), ['#lpL']));
  if (id === 'Lmax') return go('elev', () => { const lg = (R.sched.tooLong || []).map(r => `#p-elev .xbars [data-pos="${r.pos}"]`); if (!hlg(lg)) hlg(['#p-elev .xbars']); });
  if (id === 'anchF') return posK('start') ? go('elev', () => barPopup(posK('start'), 'B')) : dat(['#inputs [data-k="det.hF"]', '#inputs [data-k="det.base"]']);
  if (['sck', 'scqp', 'ssk', 'wk'].includes(id)) return sec([...barZ(''), '#p-sec .zdim']);
  if (/^fire/.test(id)) return dat(['#inputs [data-k="fire.R"]', '#inputs [data-k="fire.muSel"]', ...dims, '#inputs [data-k="env.cnomSel"]']);
  return go('sum', () => { const i = R.checks.indexOf(c); const tr = $(`#p-sum tr[data-ci="${i}"]`); if (tr) { tr.scrollIntoView({ block: 'center' }); flash(tr); } });
}
U.gotoCheck = gotoCheck;

/* ---------------------------------------------------- automatyczny dobór */
function renderAutoBar() {
  const el = $('#autobar'); if (!el) return;
  const eta = (S.design && S.design.eta) || 100;
  el.innerHTML = `<div class="autobar"><button class="btn sm" id="adDims" title="Najmniejszy przekrój (co 50 mm, z zachowaniem proporcji h/b) spełniający wszystkie warunki z dobranym zbrojeniem">⚙ Dobierz przekrój</button><button class="btn sm" id="adReb" title="Najmniejsza masa stali przy bieżącym przekroju – wszystkie sprawdzenia spełnione">⚙ Dobierz zbrojenie</button><button class="btn sm pri" id="adAll" title="Przekrój i zbrojenie">⚙ Dobierz wszystko</button><label class="ateta">wytężenie ≤ <input class="txt" id="adEta" value="${eta}" inputmode="decimal"> %</label></div>`;
  $('#adReb').onclick = () => doAutoReb();
  $('#adDims').onclick = () => runDesign(false);
  $('#adAll').onclick = () => runDesign(true);
  $('#adEta').onchange = e => { const v = parseNum(e.target.value); S.design = S.design || {}; S.design.eta = v && v >= 50 && v <= 100 ? v : 100; e.target.value = S.design.eta; dirty = true; autosave(); };
}
const etaOf = () => ((S.design && S.design.eta) || 100) / 100;
function applyResult(newS, msg) { const name = S.meta.name; S = E.normalize(newS); S.meta.name = name; if (COLS) COLS[curC] = S; dirty = true; renderInputs(); recalc(); updateTitle(); autosave(); if (msg) toast(msg, 5000); }
// dobór zbrojenia przy klasie betonu „Auto” (bez blokady): gdy przy obecnej klasie nie da się spełnić warunków – kolejne wyższe klasy
function autoRebCls(S0) {
  let r = E.autoReb(S0, { eta: etaOf() });
  if (r.ok || !S0.mat.autoC || S0.mat.lockC) return r;
  const i0 = E.CONC_NAMES.indexOf(S0.mat.concrete);
  for (let i = i0 + 1; i < Math.min(E.CONC_NAMES.length, i0 + 5); i++) {
    const T = JSON.parse(JSON.stringify(S0)); T.mat.cDes = E.CONC_NAMES[i]; T.mat.concrete = E.CONC_NAMES[i];
    const q = E.autoReb(T, { eta: etaOf() }); if (q.ok) { q.S.mat.autoC = true; q.S.mat.cDes = E.CONC_NAMES[i]; q.cls = E.CONC_NAMES[i]; return q; }
  }
  return r;
}
// „Dobierz zbrojenie wymagane” (jak w BelkaŻB): to samo zbrojenie, które pokazuje wykres M w Danych (dobór w tle); gdy jeszcze nie gotowe – dobór teraz
const barsDesc = bs => { const c = {}; bs.forEach(b => { c[b.d] = (c[b.d] || 0) + 1; }); return Object.keys(c).map(Number).sort((a, b) => b - a).map(d => `${c[d]}⌀${d}`).join(' + '); };
function doAutoReb() {
  const seed = dimSt.key === dimKey() && dimSt.auto && dimSt.auto.ok ? dimSt.auto : null;
  if (!seed) toast('Dobór zbrojenia…', 1200);
  setTimeout(() => {
    const r = seed || autoRebCls(S);
    if (r.ok) { const L = r.R.lay; applyResult(r.S, `Dobrano zbrojenie (jak na wykresie M): ${barsDesc(L.bars)}, A_s = ${fmt(L.As, 0)} mm²; strzemiona ⌀${L.dt}${L.pins && L.pins.length ? ` + szpilki (${L.pins.length})` : ''}${L.inner && L.inner.length ? ` + strzemiona wewnętrzne (${L.inner.length})` : ''}${r.cls ? `; klasa betonu podniesiona do ${r.cls}` : ''} – wszystkie warunki spełnione.`); }
    else cannotPopup(r);
  }, seed ? 0 : 30);
}
// pasek zbrojenia zakładki Przekrój i zbrojenie (jak w BelkaŻB): dobór, czyszczenie, tablica pól; strzemiona; jedna średnica; buława wibratora
function rebBarHTML() {
  const g = R.g, L = R.lay, T = R.ties, vOn = S.reb.vibOn === true;
  let h = `<div class="rebbar"><button class="btn sm pri" id="sbAuto" title="Dobór zbrojenia wymaganego wg schematu i obciążeń z zakładki Dane (to samo, co opis na wykresie M): pręty podłużne o najmniejszej masie spełniające SGN z efektami II rzędu, A_s,min, odstępy 8.2, SGU i pożar; strzemiona, szpilki i strzemiona wewnętrzne automatycznie">Dobierz zbrojenie wymagane</button>`;
  h += `<button class="btn sm" id="sbClr" title="Usuń całe zbrojenie: pręty podłużne i ustawienia strzemion – szpilki, strzemiona wewnętrzne, średnice, rozstawy i haki elementów (powrót do domyślnych – automatycznie)">Wyczyść zbrojenie</button><button class="btn sm" id="sbAreas" title="Pola przekroju A_s [mm²] dla n prętów ⌀ oraz masa 1 m pręta">Tablica pól przekroju prętów</button><span class="sp"></span>`;
  h += `<button class="btn sm" id="sbTie" title="Strzemiona, szpilki i strzemiona wewnętrzne: średnica, rozstaw, rodzaj, haki; edytor elementów (klik w pręt – szpilka)">Strzemiona${L.n ? `: <b>⌀${L.dt} co ${T.s}${g.round ? '' : L.pins.length || (L.inner || []).length || (L.diamond || []).length ? ` · ${Number.isInteger(L.legs.y) && Number.isInteger(L.legs.z) ? `${Math.max(L.legs.y, L.legs.z)}-cięte` : 'z elementami'}` : ' · dwucięte'}</b>` : ''}</button>`;
  if (!g.round) h += `<label class="vib vibon" title="Dobór zbrojenia: pręty jednej średnicy w całym przekroju (narożne i pośrednie). Wyłączone – dopuszczone pręty pośrednie o 1–2 średnice mniejsze od narożnych."><input type="checkbox" id="sameD" ${S.reb.sameD !== false ? 'checked' : ''}>Jedna średnica na boku</label>`;
  if (!g.round && !g.isPoly) h += `<label class="vib vibon" title="Uwzględniaj prześwit na buławę wibratora (8.2(4)) w doborze i sprawdzeniu zbrojenia – pole między strzemieniem i szpilkami; wyłącz przy innym sposobie zagęszczania (SCC, wibratory przyczepne)"><input type="checkbox" id="vibOn" ${vOn ? 'checked' : ''}>Buława wibratora</label><label class="vib${vOn ? '' : ' off'}">⌀ <span class="combo sm2"><input id="vibD" value="${esc(showNum(S.reb.vib))}" inputmode="decimal" ${vOn ? '' : 'disabled'} autocomplete="off" title="Średnica buławy wibratora [mm] (20–90 mm) – prześwit ≥ ⌀ + 10 mm"><button tabindex="-1" data-list='[35,40,45,50,55,60,70]' aria-label="lista">▾</button></span> mm</label>`;
  return h + '</div>';
}
function bindRebBar(el) {
  const on = (id, f) => { const b = $('#' + id, el); if (b) b.onclick = f; };
  on('sbAuto', () => doAutoReb()); on('sbClr', () => clearReb()); on('sbAreas', () => areasPopup()); on('sbTie', () => tiePopup());
  const sd = $('#sameD', el); if (sd) sd.addEventListener('change', () => { S.reb.sameD = sd.checked; changed(false); toast(sd.checked ? 'Dobór zbrojenia: jedna średnica prętów w przekroju – kliknij „Dobierz zbrojenie wymagane”.' : 'Dobór zbrojenia: dopuszczone pręty pośrednie o mniejszej średnicy niż narożne – kliknij „Dobierz zbrojenie wymagane”.', 3500); });
  const vo = $('#vibOn', el), vd = $('#vibD', el);
  if (vo) vo.addEventListener('change', () => { S.reb.vibOn = vo.checked; changed(false); });
  if (vd) { const ap = fin => { const x = parseNum(vd.value), bad = x === null || x < 20 || x > 90; vd.classList.toggle('bad', bad); if (bad) return; if (x !== S.reb.vib) { S.reb.vib = x; changed(false); } if (fin) vd.value = showNum(x); };
    vd.addEventListener('input', () => ap(false)); vd.addEventListener('change', () => ap(true)); vd.nextElementSibling.addEventListener('mousedown', e => { e.preventDefault(); openList(vd.nextElementSibling); }); vd.dataset.k = 'reb.vib'; vd.dataset.min = '20'; vd.dataset.max = '90'; }
}
// „Wyczyść zbrojenie” (jak w BelkaŻB): pręty podłużne i strzemiona – szpilki, strzemiona wewnętrzne, romb, spirala, średnice,
// rozstawy i haki elementów wracają do domyślnych (automatycznie); zakłady i zakończenia prętów – automatycznie
function clearReb() {
  E.clearReb(S);
  S.det.l0Man = 'auto'; S.det.legTop = 'auto'; S.det.footF = 'auto'; S.det.inF = 'auto';
  barSel = []; changed(true);
  toast('Usunięto pręty podłużne – strzemię zostaje (szpilki znikają razem z prętami). Kliknij bok przekroju, aby dodać pręty, albo „Dobierz zbrojenie wymagane”.', 4500);
}
// okno: czego nie da się spełnić samym zbrojeniem – lista warunków i przyczyna, „Dobierz wszystko” (jak BelkaŻB 2.10.0)
function cannotPopup(r) {
  const bad = (r.best && r.best.bad) || (r.R ? E.badChecks(r.R, etaOf()) : []);
  const m = $('#modal'), lockNote = S.mat.lockC ? ' Klasa betonu jest zablokowana – odblokuj ją (Materiały), aby dobór mógł ją podnieść.' : !S.mat.autoC ? ' Klasa betonu ustawiona ręcznie – „Auto” pozwala ją podnieść w doborze.' : '';
  m.innerHTML = `<div class="dlg"><h3>Nie da się spełnić wszystkich warunków samym zbrojeniem</h3>
    <p>${esc(r.tooSmall ? 'Przekrój za mały – nawet przy największym możliwym zbrojeniu (A_s ≈ 4% A_c, odstępy prętów 8.2) nie są spełnione warunki:' : (r.msg || 'Nie znaleziono zbrojenia spełniającego wszystkie warunki.').replace(/:.*$/, ':'))}</p>
    ${bad.length ? `<ul class="badlist">${bad.slice(0, 10).map(c => `<li><span class="st ${c.status}">${STL[c.status]}</span> ${sym(c.name)}${isFinite(c.ratio) ? ` – ${fmt(c.ratio * 100, 0)}%` : ''}${c.note ? ` <small>(${sym(c.note)})</small>` : ''}</li>`).join('')}</ul>` : ''}
    <p class="hint keep">Przyczyna: ${r.tooSmall ? 'za mały przekrój dla sił (II rząd, ściskanie, rozstaw prętów)' : 'warunki zależne od wymiarów przekroju, betonu lub strzemion'}.${lockNote} „Dobierz wszystko” – najmniejszy przekrój z dobranym zbrojeniem spełniający wszystkie warunki.</p>
    <div class="dbtn">${r.S && r.R ? '<button class="btn" id="cpBest">Przyjmij najlepsze zbrojenie mimo to</button>' : ''}<span style="flex:1"></span><button class="btn" id="cpClose">Zamknij</button><button class="btn pri" id="cpAll">⚙ Dobierz wszystko</button></div></div>`;
  m.style.display = 'flex'; popRedraw = null;
  $('#cpClose', m).onclick = closeModal;
  $('#cpAll', m).onclick = () => { closeModal(); runDesign(true); };
  const b = $('#cpBest', m); if (b) b.onclick = () => { closeModal(); applyResult(r.S, 'Przyjęto zbrojenie z doboru – nie wszystkie warunki są spełnione (Podsumowanie).'); };
}
function runDesign(withReb) {
  const sizes = E.dimCandidates(S); let i = 0, stop = false; const t0 = Date.now();
  const m = $('#modal');
  m.innerHTML = `<div class="dlg sm"><h3>Dobór przekroju</h3><p id="dgMsg">Sprawdzanie przekrojów…</p><div class="prog"><i id="dgBar" style="width:0%"></i></div><div class="dbtn"><button class="btn" id="dgStop">Przerwij</button></div></div>`;
  m.style.display = 'flex'; $('#dgStop').onclick = () => { stop = true; };
  const step = () => {
    if (stop) { m.style.display = 'none'; toast('Przerwano dobór.'); return; }
    if (i >= sizes.length) { m.style.display = 'none'; toast('Nie znaleziono przekroju spełniającego warunki (do 1200 mm).', 5000); return; }
    const sz = sizes[i++];
    $('#dgMsg').textContent = `Sprawdzanie ${sz.D ? '⌀' + sz.D : sz.b + ' × ' + sz.h} mm…`; $('#dgBar').style.width = (i / sizes.length * 100) + '%';
    const r = E.tryDims(S, sz, { eta: etaOf(), dimsOnly: !withReb });
    if (r.ok) {
      m.style.display = 'none';
      const lay = r.R.lay;
      applyResult(r.S, `Dobrano (${((Date.now() - t0) / 1000).toFixed(1)} s): przekrój ${sz.D ? '⌀' + sz.D : sz.b + ' × ' + sz.h} mm` + (withReb ? `, zbrojenie ${lay.n}⌀${lay.dmax}` : ' (zbrojenie bez zmian – sprawdzone doborem)') + '.');
      return;
    }
    setTimeout(step, 0);
  };
  setTimeout(step, 30);
}

/* ------------------------------- dobór w tle: zbrojenie wymagane, ocena wymiarów przekroju */
// po każdej zmianie danych (z przerwą): dobór zbrojenia przy obecnych wymiarach (opis na wykresie M) i najmniejszy przekrój
// spełniający wszystkie warunki (✔ – wymiary wystarczające, ✖ – za małe, ? – większe niż potrzeba; kliknięcie przyjmuje propozycję)
let dimSt = { key: '' }, dimT = 0;
const dimKey = () => JSON.stringify([S.geom, S.buck, S.mat, S.env, S.loads, S.sec2, S.sls, S.stir, S.det, S.fire, S.coef, S.reb.fixD, S.reb.vib, S.reb.vibOn, S.design]);
function dimQueue() {
  if (!R || (R.errors && R.errors.length) || !hasLoads()) { if (dimSt.key) { dimSt = { key: '' }; dimRepaint(); } return; }
  const key = dimKey(); if (dimSt.key === key) { if (dimSt.done) return; } else { dimSt = { key, pend: true }; }
  clearTimeout(dimT); dimT = setTimeout(() => dimRun(key), 450);
}
function dimRun(key) {
  if (dimSt.key !== key) return;
  let a = null; try { a = E.autoReb(S, { eta: etaOf() }); } catch (e) { console.error(e); }
  dimSt.auto = a; dimSt.pend = false; dimRepaint();
  let sizes = []; try { sizes = E.dimCandidates(S); } catch (e) { sizes = []; }
  const curA = R && R.g ? R.g.Ac : Infinity; let i = 0;
  const step = () => {
    if (dimSt.key !== key) return;
    if (i >= sizes.length) { dimSt.done = true; dimSt.dimsDone = true; dimRepaint(); return; }
    const sz = sizes[i++];
    if (a && a.ok && sz.A > curA * 1.0001) { dimSt.done = true; dimSt.dimsDone = true; dimSt.best = null; dimRepaint(); return; }      // obecny przekrój spełnia – mniejszego nie ma
    let r = null; try { r = E.tryDims(S, sz, { eta: etaOf() }); } catch (e) { r = null; }
    if (r && r.ok) { dimSt.best = { sz, lab: E.dimLabel(sz), S: r.S, n: r.R.lay.n, d: r.R.lay.dmax }; dimSt.done = true; dimSt.dimsDone = true; dimRepaint(); return; }
    setTimeout(step, 0);
  };
  setTimeout(step, 20);
}
function dimRepaint() {
  const on = $('.tabs button.on'); if (on && on.dataset.tab === 'data') { rendered.data = false; renderDataSide(); } else rendered.data = false;
  $$('[data-dimst]').forEach(el => { el.outerHTML = el.dataset.dimst === '1' ? dimBadge() : dimBadgeF(el.dataset.dimst); });
}
const sameSz = (sz) => { const G = S.geom; if (sz.D) return G.shape === 'circ' && sz.D === G.D; if (sz.pipe) return G.pipe.D === sz.pipe.D && G.pipe.t === sz.pipe.t; if (sz.tee) return JSON.stringify(sz.tee) === JSON.stringify({ bf: G.tee.bf, hf: G.tee.hf, bw: G.tee.bw, h: G.tee.h }); if (sz.ang) return sz.ang.b === G.ang.b && sz.ang.h === G.ang.h && sz.ang.tb === G.ang.tb && sz.ang.th === G.ang.th; return sz.b === G.b && sz.h === G.h; };
function dimState() {
  if (!dimSt.key || dimSt.key !== dimKey()) return null;
  const a = dimSt.auto; if (!a) return { st: 'pend' };
  if (!dimSt.dimsDone) return { st: a.ok ? 'ok' : 'pend', pend: true };
  const b = dimSt.best;
  if (!a.ok) return b ? { st: 'bad', b } : { st: 'none' };
  if (b && !sameSz(b.sz)) return { st: 'big', b };
  return { st: 'ok' };
}
function dimBadge() {
  const d = dimState(), sh = shapeTxt(S);
  if (!d) return '<span class="dimst" data-dimst="1"></span>';
  if (d.st === 'pend') return `<span class="dimst" data-dimst="1"><i class="dpend" title="Sprawdzanie wymiarów przekroju…"></i></span>`;
  if (d.st === 'ok') return `<span class="dimst ok" data-dimst="1" title="${esc(`Przekrój ${sh} mm – wystarczający${d.pend ? '' : ' i najmniejszy możliwy'}: zbrojenie dobrane dla tych wymiarów spełnia wszystkie warunki.`)}">✔</span>`;
  if (d.st === 'none') return `<span class="dimst bad" data-dimst="1" title="Nie znaleziono przekroju spełniającego wszystkie warunki (do 1200 mm) – zmień schemat, obciążenia lub materiały.">✖</span>`;
  if (d.st === 'bad') return `<span class="dimst bad" data-dimst="1" data-dsug="1" role="button" tabindex="0">✖<span class="dimtip"><b>Przekrój ${esc(sh)} mm – za mały.</b> Przy tych wymiarach nie da się spełnić wszystkich warunków samym zbrojeniem. Proponowany przekrój: <b>${esc(d.b.lab)} mm</b> ze zbrojeniem ${d.b.n}⌀${d.b.d} – kliknij ✖, aby przyjąć.</span></span>`;
  return `<span class="dimst big" data-dimst="1" data-dsug="1" role="button" tabindex="0">?<span class="dimtip"><b>Przekrój ${esc(sh)} mm spełnia wszystkie warunki, ale jest większy niż potrzeba.</b> Wystarczy <b>${esc(d.b.lab)} mm</b> (zbrojenie ${d.b.n}⌀${d.b.d}) – kliknij ?, aby przyjąć; możesz też zostawić obecne wymiary.</span></span>`;
}
// znacznik przy polu wymiaru (Dane, jak przy b i h w BelkaŻB): ✔ – wymiar wystarczający, ✖ – do zwiększenia, ? – można zmniejszyć;
// kliknięcie ✖ / ? przyjmuje proponowany przekrój (sprawdzony doborem zbrojenia i kompletem warunków)
function dimBadgeF(k) {
  const d = dimState(), nm = { 'geom.b': 'Wymiar b', 'geom.h': 'Wymiar h', 'geom.D': 'Średnica D' }[k] || 'Wymiar', cur = getP(S, k);
  if (!d) return `<span class="dimst" data-dimst="${k}"></span>`;
  if (d.st === 'pend') return `<span class="dimst" data-dimst="${k}"><i class="dpend" title="Sprawdzanie wymiarów przekroju…"></i></span>`;
  const pv = d.b ? getP(d.b.sz, k.replace(/^geom\./, '')) : null;
  if (d.st === 'none') return `<span class="dimst bad" data-dimst="${k}" title="Nie znaleziono przekroju spełniającego wszystkie warunki – zmień schemat, obciążenia lub materiały.">✖</span>`;
  if (d.st === 'bad' && pv !== null && pv !== undefined && pv > cur) return `<span class="dimst bad" data-dimst="${k}" data-dsug="1" role="button" tabindex="0">✖<span class="dimtip"><b>${nm} ${cur} mm – do zwiększenia → ${pv} mm.</b> Przy obecnych wymiarach nie da się spełnić wszystkich warunków samym zbrojeniem. Proponowany przekrój: <b>${esc(d.b.lab)} mm</b> (${d.b.n}⌀${d.b.d}) – kliknij ✖, aby przyjąć.</span></span>`;
  if (d.st === 'big' && pv !== null && pv !== undefined && pv < cur) return `<span class="dimst big" data-dimst="${k}" data-dsug="1" role="button" tabindex="0">?<span class="dimtip"><b>${nm} ${cur} mm – większy niż potrzeba: wystarczy ${pv} mm.</b> Przekrój ${esc(d.b.lab)} mm (${d.b.n}⌀${d.b.d}) spełnia wszystkie warunki – kliknij ?, aby przyjąć; możesz też zostawić obecny wymiar.</span></span>`;
  return `<span class="dimst ok" data-dimst="${k}" title="${esc(`${nm} ${cur} mm – ${d.st === 'bad' ? 'bez zmian (do poprawy inny wymiar)' : 'wystarczający'}.`)}">✔</span>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#inputs [data-dsug]'); if (b) { e.preventDefault(); applyDimSug(); } });
function dimSugHTML() {
  const d = dimState(); if (!d || (d.st !== 'bad' && d.st !== 'big')) return '';
  return `<p class="hint keep" style="margin-top:6px">${d.st === 'bad' ? '✖ Przekrój za mały' : '? Przekrój większy niż potrzeba'} – ${d.st === 'bad' ? 'proponowany' : 'wystarczy'} <b>${esc(d.b.lab)} mm</b> (${d.b.n}⌀${d.b.d}). <button class="lnk" data-dsug="1">przyjmij</button></p>`;
}
function applyDimSug() { const d = dimState(); if (!d || !d.b) return; applyResult(d.b.S, `Przyjęto przekrój ${d.b.lab} mm ze zbrojeniem ${d.b.n}⌀${d.b.d}.`); }
// dane do schematu: nośność M_Rd(N_Ed(x)) zbrojenia przyjętego i wymaganego, opis prętów
function schemeExtra(d, ci) {
  const o = {}, res = R.res || []; if (!res.length) return o;
  const oc = ci !== null && ci !== undefined && res[ci] ? res[ci] : res.reduce((a, q) => (q[d].u > a[d].u ? q : a));
  const ms = Dw.momentSeries(R, oc, d), n = ms.tot.length - 1;
  const mrdOf = RR => { const U2 = RR && RR.dirs && RR.dirs[d] && RR.dirs[d].U; if (!U2) return null; const out = []; for (let i = 0; i <= n; i++) { const N = oc.fr.Nat(i / n), v = U2.MRd(N, ms.tot[i] >= 0 ? 1 : -1); out.push(v === null || !isFinite(v) ? 0 : v / 1e6); } return out; };
  const a = dimSt.key === dimKey() ? dimSt.auto : null;
  if (!hasLoads()) return o;
  if (!a) o.prop = { pend: true };
  else if (!a.ok) o.prop = { err: true };
  else { const L2 = a.R.lay; o.prop = { txt: `${L2.n}⌀${L2.dmax}${L2.dmin !== L2.dmax ? '/' + L2.dmin : ''}` }; o.mrdP = mrdOf(a.R); }
  return o;
}
// wybór średnicy prętów (klik w opis zbrojenia na wykresie M): liczba prętów dobierana do średnicy, wszystkie warunki
let dselList = null;
function dselPopup() {
  const m = $('#modal'), cur = S.reb.fixD ? +S.reb.fixD : 0, DS = E.MAIN_DIAS.filter(d => d >= S.coef.phiMin && d !== 14);
  let ap = false; try { ap = localStorage.getItem('sz.dsApply') !== '0'; } catch (e) { ap = true; }
  const a = dimSt.key === dimKey() ? dimSt.auto : null;
  const key = dimKey(); if (!dselList || dselList.key !== key) dselList = { key, r: {} };
  const row = d => { const r = dselList.r[d]; return `<tr data-dsd="${d}" class="${cur === d ? 'selr' : ''}"><td><b>⌀${d}</b></td><td>${r === undefined ? '<i class="dpend"></i>' : r.ok ? `${r.n}⌀${d}` : '—'}</td><td class="n">${r && r.ok ? fmt(r.As, 0) : ''}</td><td class="n">${r && r.ok ? fmt(r.As * 7.85e-3, 1) : ''}</td><td class="n">${r && r.ok ? fmt(r.eta * 100, 0) + '%' : r ? '<small>nie mieści się / niespełnione</small>' : ''}</td></tr>`; };
  const draw = () => {
    m.innerHTML = `<div class="dlg barpop dselpop"><h3>Średnica prętów podłużnych</h3>
      <p class="hint keep">Obecnie: ${R.lay.n ? `<b>${R.lay.n}⌀${R.lay.dmax}</b> (przyjęte)` : 'brak zbrojenia'}${a && a.ok ? ` · zbrojenie wymagane (${cur ? 'średnica wybrana' : 'najmniejsza masa stali'}): <b>${a.R.lay.n}⌀${a.R.lay.dmax}</b>` : ''}</p>
      <div class="tscroll"><table class="reqt dsel"><thead><tr><th>⌀</th><th>pręty</th><th>A<sub>s</sub> [mm²]</th><th>masa [kg/m]</th><th>η</th></tr></thead><tbody><tr data-dsd="0" class="${cur ? '' : 'selr'}"><td colspan="5"><b>automatycznie</b> – najmniejsza masa stali${a && a.ok && !cur ? `: ${a.R.lay.n}⌀${a.R.lay.dmax}` : ''}</td></tr>${DS.map(row).join('')}</tbody></table></div>
      <p class="hint keep">Liczba prętów dobrana do średnicy tak, aby spełnić wszystkie warunki (SGN, II rząd, A<sub>s,min</sub>, rozstaw prętów 8.2, SGU, pożar) przy wytężeniu ≤ ${fmt(etaOf() * 100, 0)}%. Wybór obowiązuje też w „Dobierz zbrojenie” i w doborze przekroju (Dane → Zbrojenie: „Średnica prętów przy doborze”).</p>
      <label class="chk sm"><input type="checkbox" id="dsApply" ${ap ? 'checked' : ''}><span>Od razu zastosuj w zbrojeniu słupa (zastępuje obecne zbrojenie podłużne)</span></label>
      <div class="dbtn"><span style="flex:1"></span><button class="btn" id="dsCancel">Anuluj</button></div></div>`;
    $('#dsCancel', m).onclick = closeModal;
    $$('tr[data-dsd]', m).forEach(tr => tr.addEventListener('click', () => {
      const d = +tr.dataset.dsd || 0, apply = $('#dsApply', m).checked; try { localStorage.setItem('sz.dsApply', apply ? '1' : '0'); } catch (e) { /* */ }
      const r = d ? dselList.r[d] : null; if (d && r && !r.ok) { toast(`Prętami ⌀${d} nie da się spełnić wszystkich warunków przy tych wymiarach.`, 4000); return; }
      S.reb.fixD = d ? String(d) : ''; closeModal();
      if (apply) { if (r && r.S) applyResult(Object.assign(r.S, { reb: Object.assign({}, r.S.reb, { fixD: S.reb.fixD }) }), `Przyjęto zbrojenie ${r.n}⌀${d}.`); else doAutoReb(); }
      else { dirty = true; renderInputs(); recalc(); autosave(); }
    }));
  };
  draw(); m.style.display = 'flex'; popRedraw = null;
  // obliczenie wariantów (kolejno, w tle)
  let i = 0; const todo = DS.filter(d => dselList.r[d] === undefined);
  const step = () => { if (!$('#modal .dselpop') || dselList.key !== key || i >= todo.length) return; const d = todo[i++];
    try { const T = JSON.parse(JSON.stringify(S)); T.reb.fixD = String(d); const r = E.autoReb(T, { eta: etaOf() }); dselList.r[d] = r.ok ? { ok: true, n: r.R.lay.n, As: r.R.lay.As, eta: r.R.maxUtil, S: r.S } : { ok: false }; } catch (e) { dselList.r[d] = { ok: false }; }
    if ($('#modal .dselpop')) { const cb = $('#dsApply', m), on = cb ? cb.checked : ap; draw(); const cb2 = $('#dsApply', m); if (cb2) cb2.checked = on; }
    setTimeout(step, 0); };
  setTimeout(step, 30);
}
// kliknięcie strzałki obciążenia na schemacie bez wskazania pozycji: okno obciążeń (albo tabela sił obliczeniowych)
function loadsPick(kind, dir) {
  if (S.loads.mode === 'direct') { const t = $('#dataside table.dt'); if (t) { t.scrollIntoView({ block: 'center' }); flash(t); } return; }
  loadsListPopup({ dir });
}
// legenda obciążeń nad schematem: pole uwzględnij / pomiń przy każdym obciążeniu; ciężar własny wyłączony – wyszarzony „(pominięty)”
function legendHTML() {
  if (S.loads.mode === 'direct') return '';
  const its = S.loads.items;
  const chip = (k, on, lab, title, col) => `<span class="lgi ${on ? '' : 'off'}" title="${esc(title)}"><input type="checkbox" data-lgoff="${k}" ${on ? 'checked' : ''}><i style="background:${col}"></i><button class="lnk" data-lgopen="${k}">${lab}</button></span>`;
  let h = chip('sw', S.loads.sw, `G₀ ciężar własny${S.loads.sw ? '' : ' (pominięty)'}`, S.loads.sw ? 'Ciężar własny słupa – odznacz, aby pominąć' : 'Ciężar własny pominięty – zaznacz, aby uwzględnić', '#39414f');
  its.forEach((it, i) => { const g = it.grp ? grpById(it.grp) : null; h += chip(i, !it.off, `${it.off ? (it.kind === 'perm' ? 'G' : 'Q') : idOf(i)} ${esc((it.name || LT[ltOf(it)].n).slice(0, 26))}${g ? ` <small>[${esc(g.name)}]</small>` : ''}${it.off ? ' (pominięte)' : ''}`, `${LT[ltOf(it)].n} · ${CHAR_NAME[it.kind] || ''}${g ? ' · grupa ' + g.name : ''} – kliknij nazwę, aby zmienić`, KCOL(it.kind)); });
  if (S.above && S.above.length) h += `<span class="lgi" title="Obciążenia z kondygnacji wyżej"><i style="background:#9aa3b0"></i>z kondygnacji wyżej: ${fmt(S.above.reduce((a, q) => a + q.N, 0), 0)} kN</span>`;
  return `<div class="legend">${h}<button class="btn sm" data-stool="add" title="Dodaj obciążenie – wybór rodzaju">+ obciążenie</button></div>`;
}
// przyciski nad schematem i menu kontekstowe
function schTool(k) {
  if (k === 'dims') { schDims = !schDims; rendered.data = false; renderActive(); return; }
  if (k === 'sup') return schPopup('y');
  if (k === 'add' || k === 'loads') return loadsListPopup({});
  if (k === 'groups') return groupsPopup();
  if (k === 'sec') return secWinPopup();
}
function ctxMenu(x, y, items) {
  let m = $('#ctxmenu'); if (!m) { m = document.createElement('div'); m.id = 'ctxmenu'; document.body.appendChild(m); }
  m.innerHTML = items.map(([l], i) => `<button data-cm="${i}">${esc(l)}</button>`).join('');
  m.style.display = 'block'; const r = m.getBoundingClientRect(); m.style.left = Math.min(x, window.innerWidth - r.width - 6) + 'px'; m.style.top = Math.min(y, window.innerHeight - r.height - 6) + 'px';
  const close = () => { m.style.display = 'none'; document.removeEventListener('mousedown', out, true); document.removeEventListener('keydown', esc1, true); };
  const out = e => { if (!e.target.closest('#ctxmenu')) close(); }, esc1 = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('mousedown', out, true); document.addEventListener('keydown', esc1, true);
  $$('[data-cm]', m).forEach(b => b.onclick = () => { close(); items[+b.dataset.cm][1](); });
}
// okno „Przekrój” (z paska nad schematem) – jak w BelkaŻB: pasek doboru, karta przekroju z klikalnymi strefami, wymiary wpisywane w karcie
function secWinPopup() {
  const m = $('#modal');
  const draw = () => {
    if (!R || !R.g || R.errors.length) { m.innerHTML = `<div class="dlg secwin"><h3>Przekrój</h3>${errBox()}<div class="dbtn"><button class="btn pri" id="swClose">Zamknij</button></div></div>`; m.style.display = 'flex'; $('#swClose', m).onclick = closeModal; return; }
    const fl = GEO_F[S.geom.shape] || GEO_F.rect, gv = k => k.split('.').reduce((o, q) => (o ? o[q] : undefined), S.geom), L = R.lay;
    const lab = k => ({ b: 'b', h: 'h', D: 'D', 'pipe.D': 'D', 'pipe.t': 't', 'tee.bf': 'b<sub>f</sub>', 'tee.hf': 'h<sub>f</sub>', 'tee.bw': 'b<sub>w</sub>', 'tee.h': 'h', 'ang.b': 'b', 'ang.h': 'h', 'ang.th': 't<sub>h</sub>', 'ang.tb': 't<sub>b</sub>' }[k] || k);
    const nm = l => l.replace(/_\{(\w+)\}/g, '$1');
    const geoIn = fl.map(([k, l, mn], j) => `${j ? '<span>×</span>' : ''}<input class="txt sm" data-swg="${k}" data-mn="${mn}" value="${esc(showNum(gv(k)))}" inputmode="numeric" title="${esc(nm(l))} [mm] (≥ ${mn} mm)" aria-label="${esc(nm(l))}">`).join('');
    const parts = (S.geom.parts || []).filter(q => q && q.to > q.from);
    const tie = R.ties ? `strzemiona ⌀${L.dt || S.stir.d} co ${R.ties.s} mm (przy stropach ${R.ties.sRed} mm)` : '';
    const pins = L.pins && L.pins.length ? `, szpilki ${L.pins.length}` : '', inner = L.inner && L.inner.length ? `, strzemiona wewnętrzne ${L.inner.length}` : '';
    const rd = L.n ? `zbrojenie ${L.n}⌀${L.dmax}${L.dmin !== L.dmax ? '/' + L.dmin : ''} · A<sub>s</sub> = ${fmt(L.As, 0)} mm² (ρ = ${fmt(L.As / R.g.Ac * 100, 2)}%)` : 'brak zbrojenia podłużnego';
    const card = `<div class="swcard"><div class="mst">${esc(S.meta.name || 'Słup')} – ${esc(shapeTxt(S))} mm · ${esc(S.mat.concrete)} ${dimBadge()}</div><div class="secedit">${Dw.sectionSVG(R, { W: 270, H: 280, edit: true })}</div>
      <div class="swgeo"><label>${fl.map(([k]) => lab(k)).join(' × ')}</label>${geoIn}<span>mm</span><button class="lnk" id="swGeo" title="Okno „Wymiary przekroju” – kształt i wszystkie wymiary">kształt…</button></div>
      <div class="msd">${rd}<br>${tie}${pins}${inner} · c<sub>nom</sub> = ${R.cov.cnom} mm${parts.length ? `<br>zmienny przekrój: ${parts.map(q => `${fmt(q.from, 2)}–${fmt(q.to, 2)} m – ${q.D ? '⌀' + q.D : `${q.b}×${q.h}`}`).join('; ')}` : ''}</div></div>`;
    m.innerHTML = `<div class="dlg fpop secwin"><h3>Przekrój słupa</h3>
      <div class="swbar"><button class="btn sm" data-swd="dims" title="Najmniejszy przekrój spełniający wszystkie warunki (klasa betonu bez zmian)">⚙ Dobierz przekrój</button><button class="btn sm" data-swd="reb" title="Zbrojenie dla obecnego przekroju – wszystkie warunki z Podsumowania">⚙ Dobierz zbrojenie</button><button class="btn sm pri" data-swd="all" title="Przekrój, zbrojenie, strzemiona i klasa betonu (gdy nie zablokowana)">⚙ Dobierz wszystko</button><button class="btn sm" data-swd="areas" title="Pola przekroju A_s dla n prętów ⌀ oraz masa 1 m pręta">Tablica pól przekroju prętów</button><button class="btn sm" data-swd="cov" title="Klasa ekspozycji, otulina nominalna i otuliny boków">Otulina…</button><button class="btn sm" data-swd="ties" title="Strzemiona, szpilki i strzemiona wewnętrzne">Strzemiona…</button></div>
      <div class="swcards">${card}<div style="flex:1;min-width:240px">${secPropsHTML()}${dimSugHTML()}</div></div>
      <p class="hint">Kliknij bok przekroju (zbrojenie, otulina, wymiar i obciążenie boku), naroże, wnętrze (strzemiona), wymiar albo opis otuliny, aby zmienić zbrojenie, wymiary lub otulinę. Wymiary – wpisz i zatwierdź (Enter lub opuszczenie pola).</p>
      <div class="dbtn"><button class="btn pri" id="swClose">Zamknij</button></div></div>`;
    m.style.display = 'flex'; applyFailMarks(m);
    $('#swClose', m).onclick = closeModal;
    $('#swGeo', m).onclick = () => geoPopup();
    $$('svg.secedit [data-z]', m).forEach(z => z.addEventListener('click', ev => { ev.stopPropagation(); zoneClick(z.dataset.z); }));
    $$('[data-dsug]', m).forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); closeModal(); applyDimSug(); }));
    $$('input[data-swg]', m).forEach(inp => { const ap = () => { const v = parseNum(inp.value), k = inp.dataset.swg; if (v === null || v < +inp.dataset.mn) { inp.classList.add('bad'); return; } inp.classList.remove('bad');
      if (gv(k) === v) return; setP(S, 'geom.' + k, v); popRedraw = draw; changed(true); };
      inp.addEventListener('change', ap); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ap(); } }); });
    $$('[data-swd]', m).forEach(b => b.addEventListener('click', () => { const k = b.dataset.swd;
      if (k === 'dims') { closeModal(); runDesign(false); } else if (k === 'reb') { closeModal(); doAutoReb(); } else if (k === 'all') { closeModal(); runDesign(true); }
      else if (k === 'areas') areasPopup(); else if (k === 'cov') covPopup(); else if (k === 'ties') zoneClick('ties'); }));
  };
  draw(); popRedraw = draw;
}
// dwuklik na słupie: okno obciążeń – nowe obciążenia w płaszczyźnie schematu i na wysokości kliknięcia
function colLoadPopup(dir, z) { loadsListPopup({ dir, z }); }
// podsumowanie obciążeń pod schematem: suma N charakterystycznych, obliczeniowe max/min
function loadSumHTML() {
  if (!R || !R.items || !R.items.length || !R.res || !R.res.length) return '';
  const it = R.items, G = it.filter(q => q.perm && q.kind !== 'sw').reduce((a, q) => a + (+q.N || 0), 0), Q = it.filter(q => !q.perm && q.kind !== 'dir').reduce((a, q) => a + (+q.N || 0), 0), sw = R.g.selfW * R.g.L / 1e3;
  const nmax = R.res.reduce((a, q) => (q.fr.Nbot > a.fr.Nbot ? q : a)), nmin = R.res.reduce((a, q) => (q.fr.Ntop < a.fr.Ntop ? q : a));
  return `<div class="combsum xres"><b>Obciążenia:</b> ${S.loads.mode === 'cases' ? `N<sub>k</sub>: stałe G = ${fmt(G, 0)} kN${S.loads.sw ? ` + ciężar własny ${fmt(sw, 1)} kN` : ''}, zmienne ΣQ = ${fmt(Q, 0)} kN; ` : ''}N<sub>Ed,max</sub> = <b>${fmt(nmax.fr.Nbot / 1e3, 0)} kN</b> (podstawa, ${esc(nmax.c.name)}), N<sub>Ed,min</sub> = ${fmt(nmin.fr.Ntop / 1e3, 0)} kN (głowica, ${esc(nmin.c.name)}); kombinacji SGN: ${R.res.length}${S.loads.mode === 'cases' ? ` – wg wzorów ${S.loads.comb === '610' ? '6.10' : '6.10a i 6.10b'} PN-EN 1990` : ''}.</div>`;
}
// reakcje podpór (siły na fundament) – od każdego obciążenia (charakterystyczne, I rząd) i dla kombinacji (obliczeniowe, z II rzędem)
function reacTableHTML(ci) {
  if (!R || !R.items || !R.res || !R.res.length) return '';
  const n = 40, f1 = v => fmt(v, 1), dd = R.dists, L = R.g.L;
  const rows = R.items.map((it, k) => { const q = dd[k]; const N0 = q.sw ? R.g.selfW * L / 1e3 : q.Ntop / 1e3; return `<tr><td><b>${esc(it.id)}</b> ${esc(it.name || '')}</td><td class="n">${fmt(N0, 1)}</td><td class="n">${q.sw ? '0,0' : f1(q.y.V[0] / 1e3)}</td><td class="n">${q.sw ? '0,0' : f1(q.z.V[0] / 1e3)}</td><td class="n">${q.sw ? '0,0' : f1(q.y.M[0] / 1e6)}</td><td class="n">${q.sw ? '0,0' : f1(q.z.M[0] / 1e6)}</td></tr>`; }).join('');
  const oc = ci !== null && ci !== undefined && R.res[ci] ? R.res[ci] : null;
  const dRow = o => { const v = d => { const ms = Dw.momentSeries(R, o, d), Lm = L / 1000; return { V: (ms.tot[1] - ms.tot[0]) / (Lm / n), M: ms.tot[0] }; }; const y = v('y'), z = v('z'); return `<tr class="tot"><td>${cnm(o.c.name)} <small>(obliczeniowe, z e<sub>i</sub> i II rzędem)</small></td><td class="n">${fmt(o.fr.Nbot / 1e3, 1)}</td><td class="n">${f1(y.V)}</td><td class="n">${f1(z.V)}</td><td class="n">${f1(y.M)}</td><td class="n">${f1(z.M)}</td></tr>`; };
  const govs = oc ? [oc] : [...new Set([R.res.reduce((a, q) => (q.fr.Nbot > a.fr.Nbot ? q : a)), R.res.reduce((a, q) => (q.y.u > a.y.u ? q : a)), R.res.reduce((a, q) => (q.z.u > a.z.u ? q : a))])];
  return `<h4 style="margin-top:10px">Reakcje w podstawie słupa (siły na fundament)</h4><div class="tscroll"><table class="ldsum xres"><thead><tr><th>Obciążenie / kombinacja</th><th>N [kN]</th><th>H<sub>h</sub> [kN]</th><th>H<sub>b</sub> [kN]</th><th>M<sub>y</sub> [kNm]</th><th>M<sub>z</sub> [kNm]</th></tr></thead><tbody>${rows}${govs.map(dRow).join('')}</tbody></table></div><p class="hint keep">Wartości charakterystyczne od poszczególnych obciążeń (I rząd) oraz obliczeniowe dla kombinacji ${oc ? 'wybranej' : 'decydujących (N<sub>max</sub>, η<sub>y</sub>, η<sub>z</sub>)'}; M w podstawie – gdy słup jest w niej utwierdzony.</p>`;
}

/* --------------------------------------------------- panel Danych: schemat */
function renderDataSide() {
  const el = $('#dataside'); if (!el) return;
  if (!R || R.errors.length) { el.innerHTML = colTabsHTML() + errBox(); return; }
  const W = Math.max(240, Math.min(340, (el.clientWidth || 640) / 2 - 18));
  const res = R.res || [];
  const ci = selCombo;
  const comboSel = `<select id="dsCombo" class="cmbsel" title="Kombinacja pokazana na schemacie"><option value="">kombinacja decydująca (dla każdej płaszczyzny)</option>${res.map((q, i) => `<option value="${i}" ${ci === i ? 'selected' : ''}>${cnm(q.c.name)}</option>`).join('')}</select>`;
  let h = colTabsHTML() + stackBoxHTML();
  const SD = [['M', 'M + pręty', 'Momenty M_Ed i nośność M_Rd; opis – zbrojenie wymagane z doboru (kliknij, aby wybrać średnicę)'], ['V', 'V + strzemiona', 'Siła poprzeczna i strefy strzemion'], ['N', 'N', 'Siła podłużna'], ['R', 'reakcje', 'Reakcje podpór – siły na fundament'], ['buck', 'wyboczenie', 'Postać wyboczenia i długość l₀'], ['none', 'bez wykresu', 'Tylko schemat i obciążenia']];
  h += `<div class="box"><div class="schhead"><h4>Schemat statyczny i obciążenia</h4><div class="schtools"><button class="btn sm" data-stool="loads" title="Okno obciążeń słupa: wybór rodzaju nowego obciążenia, lista, edycja">Obciążenia</button><button class="btn sm" data-stool="groups" title="Grupy obciążeń: obciążenia jednej grupy działają razem (jedno oddziaływanie)">Grupy${grpList().length ? ` <span class="bcnt">${grpList().length}</span>` : ''}</button><button class="btn sm" data-stool="sec" title="Okno przekroju: wymiary, otulina, zbrojenie, dobór">Przekrój</button><button class="btn sm" data-stool="sup" title="Warunki podparcia i długość wyboczeniowa">Podparcie</button><button class="btn sm ${schDims ? 'on' : ''}" data-stool="dims" title="Pokaż / ukryj linie wymiarowe">Wymiary</button></div></div>
    <div class="schsel">${schSel ? `Zaznaczony: <b>${esc(/^słup/i.test(S.meta.name || '') ? S.meta.name : 'słup ' + (S.meta.name || ''))}</b> (${esc(shapeTxt(S))} mm, L = ${fmt(S.geom.L, 2)} m) · <button class="lnk" data-stool="loads">obciążenia…</button> · <button class="lnk" data-stool="sec">przekrój…</button> · <button class="lnk" data-stool="sup">podparcie…</button> · <button class="lnk" id="selClr">odznacz (Esc)</button>` : '<span class="mut">Lewy przycisk – zaznacz słup, dwuklik – dodaj obciążenie w tym miejscu, prawy – menu (obciążenia, przekrój, podparcie, wymiary). Kliknij strzałkę obciążenia – aby je zmienić.</span>'}</div>
    ${legendHTML()}
    <div class="schpair" id="schPair">${['y', 'z'].map(d => `<div class="schemewrap">${Dw.schemeSVG(R, S, d, Object.assign({ W, H: 470, diag: schDiag, combo: ci === null ? undefined : ci, dims: schDims, cls: S.mat.concrete, sec: shapeTxt(S), sel: schSel }, schemeExtra(d, ci)))}</div>`).join('')}</div>
    <div class="schunder"><div class="seg">${SD.map(([k, l, t]) => `<button class="${schDiag === k ? 'on' : ''}" data-sd="${k}" title="${esc(t)}">${l}</button>`).join('')}</div>${comboSel}</div>
    ${loadSumHTML()}
    ${schDiag === 'R' ? reacTableHTML(ci) : ''}
    <p class="hint">Obciążenia – każde osobno (G1, Q1…, wartości charakterystyczne; kolor jak w legendzie), N<sub>Ed</sub> i wykresy – siły obliczeniowe wybranej kombinacji. Lewy przycisk – zaznacz słup, dwuklik – dodaj obciążenie w tym miejscu; podporę – warunki podparcia i długość wyboczeniową; strzałkę obciążenia – aby je zmienić; opis zbrojenia wymaganego – wybór średnicy; strefę strzemion (widok V) – rozstaw i długość strefy. Prawy przycisk myszy na schemacie – menu. M<sub>Ed</sub> z imperfekcją e<sub>i</sub> i efektami II rzędu. Ctrl + kółko – powiększenie.</p></div>`;
  h += `<div class="box"><div class="schhead"><h4>Przekrój ${dimBadge()}</h4><span class="hint keep" style="margin:0">kliknij przekrój – zbrojenie, wymiary</span></div><div class="minisec2">${Dw.sectionSVG(R, { W: 220, H: 220, small: true, edit: true })}<div>${secPropsHTML()}${dimSugHTML()}</div></div></div>`;
  h += S.loads.mode === 'cases' ? loadTableHTML() : directTableHTML();
  h += combosBoxHTML();
  el.innerHTML = h;
  bindDataSide(el);
}
function secPropsHTML() {
  const g = R.g, L = R.lay;
  return `<table class="kv"><tr><td>Przekrój</td><td>${esc(shapeTxt(S))} mm</td></tr><tr><td>A<sub>c</sub></td><td>${fmt(g.Ac / 1e6, 4)} m²</td></tr><tr><td>Zbrojenie</td><td>${L.n ? `${L.n}⌀${L.dmax}${L.dmin !== L.dmax ? '/' + L.dmin : ''}` : '—'}</td></tr><tr><td>A<sub>s</sub> / ρ</td><td>${L.n ? `${fmt(L.As, 0)} mm² / ${fmt(L.As / g.Ac * 100, 2)}%` : '—'}</td></tr><tr><td>Strzemiona</td><td>${L.n ? `⌀${L.dt} co ${R.ties.s} / ${R.ties.sRed} mm` : '—'}</td></tr><tr><td>c<sub>nom</sub></td><td>${R.cov.cnom} mm</td></tr><tr><td>λ<sub>y</sub> / λ<sub>z</sub></td><td>${fmt(R.buck.y.lam, 1)} / ${fmt(R.buck.z.lam, 1)}</td></tr></table>`;
}
const KIND_N = { perm: 'stałe', imp: 'użytkowe', snow: 'śnieg', wind: 'wiatr', temp: 'temperatura', other: 'zmienne' };
function loadTableHTML() {
  const its = S.loads.items;
  const rows = its.map((it, i) => { const lt = ltOf(it), g = it.grp ? grpById(it.grp) : null;
    return `<tr data-openload="${i}" class="${it.off ? 'off' : ''}"><td><input type="checkbox" data-loff="${i}" ${it.off ? '' : 'checked'} title="uwzględnij w obliczeniach"></td><td><b>${idOf(i)}</b></td><td class="lic">${ltIcon(lt, true)}</td><td>${esc(it.name || LT[lt].n)}<small> · ${esc(LT[lt].n)}</small></td><td>${esc(KIND_N[it.kind] || '')}${it.kind === 'imp' ? ' ' + esc(it.cat) : ''}${it.pm ? ' ±' : ''}${g ? `<small> · gr. ${esc(g.name)}</small>` : ''}</td><td class="hs">${loadValTxt(it)}</td></tr>`; }).join('');
  const swRow = `<tr class="${S.loads.sw ? '' : 'off'}"><td><input type="checkbox" data-lsw2="1" ${S.loads.sw ? 'checked' : ''} title="uwzględnij ciężar własny"></td><td><b>G₀</b></td><td></td><td>Ciężar własny słupa</td><td>stałe</td><td class="hs">${R && R.g ? `${fmt(R.g.selfW, 2)} kN/m · ${fmt(R.g.selfW * R.g.L / 1e3, 1)} kN` : ''}${S.loads.sw ? '' : ' (pominięty)'}</td></tr>`;
  return `<div class="box"><div class="schhead"><h4>Zestawienie obciążeń (wartości charakterystyczne)</h4>${grpList().length ? `<button class="btn sm" data-stool="groups">Grupy (${grpList().length})</button>` : ''}</div>
    <div class="tscroll"><table class="ldsum lt"><thead><tr><th></th><th></th><th></th><th>Nazwa · rodzaj obciążenia</th><th>Charakter</th><th>Wartości i położenie</th></tr></thead><tbody>${swRow}${rows || '<tr><td colspan="6" class="lnone">Brak obciążeń – dodaj je przyciskami poniżej (albo dwuklikiem na słupie) lub <button class="lnk" data-example="1">wczytaj przykład</button>.</td></tr>'}</tbody></table></div>
    ${STACK && S.above && S.above.length ? `<p class="hint keep"><b>Z kondygnacji wyżej (w głowicy, charakterystyczne):</b> ${S.above.map(q => `${esc(q.name || KIND_N[q.kind])} ${fmt(q.N, 1)} kN <small>(${esc(q.from)})</small>`).join('; ')} – łączone z siłami pionowymi tej kondygnacji o tej samej nazwie i rodzaju.</p>` : ''}
    <div class="addbar"><span>Dodaj:</span>${LTYPES.map(t => `<button class="btn sm ltb" data-addl="${t.id}" title="${esc(t.n)} – ${esc(t.d)}">${ltIcon(t.id, true)}${esc(t.n)}</button>`).join('')}</div>
    <p class="hint">Znak momentu: M &gt; 0 – rozciągana krawędź „−” (lewa na schemacie). Siły H, q i mimośród e &gt; 0 – w kierunku „+”. Wysokości z od podstawy słupa. Obciążenia jednej grupy działają razem (jedno oddziaływanie). Kliknij wiersz, aby edytować.</p></div>`;
}
function directTableHTML() {
  const rows = S.loads.direct.map((r, i) => `<tr><td><input type="checkbox" data-doff="${i}" ${r.off ? '' : 'checked'}></td><td><input class="txt" data-dr="${i}.name" value="${esc(r.name)}"></td>${['N', 'Myt', 'Myb', 'Mzt', 'Mzb', 'Vy', 'Vz'].map(k => `<td><input class="txt n" data-dr="${i}.${k}" value="${esc(showNum(r[k]))}" ${k[0] === 'V' ? 'placeholder="auto"' : ''}></td>`).join('')}<td><button class="del" data-ddel="${i}" title="Usuń">×</button></td></tr>`).join('');
  return `<div class="box"><div class="schhead"><h4>Siły obliczeniowe (I rzędu, bez imperfekcji)</h4></div><div class="tscroll"><table class="ldsum dt"><thead><tr><th></th><th>Nazwa</th><th>N<sub>Ed</sub> [kN]</th><th>M<sub>y,góra</sub></th><th>M<sub>y,dół</sub></th><th>M<sub>z,góra</sub></th><th>M<sub>z,dół</sub></th><th>V<sub>y</sub></th><th>V<sub>z</sub></th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
  <div class="addbar"><button class="btn sm" id="drAdd">+ kombinacja</button><button class="btn sm" id="drPaste" title="Wklej wiersze z arkusza (kolumny: nazwa, N, My,góra, My,dół, Mz,góra, Mz,dół)">Wklej z arkusza…</button></div>
  <p class="hint">N w głowicy słupa (ściskanie +); momenty w kNm na końcach słupa (M &gt; 0 – rozciągana krawędź „−”); V<sub>y</sub>, V<sub>z</sub> – opcjonalnie (puste: z różnicy momentów). Ciężar własny dodawany z γ<sub>G</sub>.</p></div>`;
}
function combosBoxHTML() {
  const res = R.res || []; if (!res.length) return '';
  const top = res.slice().sort((a, b) => b.u - a.u).slice(0, 6);
  return `<div class="box"><div class="schhead"><h4>Kombinacje decydujące</h4><span class="hint">${res.length} kombinacji SGN${R.combos.capped ? ' (uproszczone)' : ''}</span></div><div class="tscroll"><table class="ldsum"><thead><tr><th>Kombinacja</th><th>N<sub>Ed</sub> [kN]</th><th>M<sub>Ed,y</sub></th><th>M<sub>Ed,z</sub></th><th>η</th></tr></thead><tbody>${top.map(q => `<tr data-selc="${q.ci}" style="cursor:pointer"><td>${cnm(q.c.name)}<br><small>${esc(E.comboDesc(q.c, R.items))}</small></td><td class="n">${fmt(q.fr.Nbot / 1e3, 0)}</td><td class="n">${fmt(q.y.MEd / 1e6, 1)}</td><td class="n">${fmt(q.z.MEd / 1e6, 1)}</td><td class="n"><b>${isFinite(q.u) ? fmt(q.u * 100, 0) + '%' : '∞'}</b></td></tr>`).join('')}</tbody></table></div></div>`;
}
function bindDataSide(el) {
  $$('[data-sd]', el).forEach(b => b.onclick = () => { schDiag = b.dataset.sd; rendered.data = false; renderActive(); });
  $$('[data-dsel]', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); dselPopup(); }));
  $$('.schemesvg .mhit', el).forEach(r => r.addEventListener('click', ev => { const svg = r.closest('svg'), bb = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, py = vb.y + (ev.clientY - bb.top) * vb.height / bb.height, mt = +svg.dataset.mt, hh = +svg.dataset.hh, L = +svg.dataset.l; const z = Math.max(0, Math.min(L, (1 - (py - mt) / hh) * L)); zSecPopup(Math.round(z / 10) * 10); }));
  $$('[data-ld]', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); const li = g.dataset.li; if (li !== undefined && li !== '' && S.loads.items[+li]) loadPopup(+li); else loadsPick(g.dataset.ld, g.closest('svg').dataset.dir); }));
  $$('.schemesvg [data-tz]', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); stirZonePopup(g.dataset.tz); }));
  // pasek nad schematem, legenda obciążeń (uwzględnij / pomiń), menu pod prawym przyciskiem
  $$('[data-stool]', el).forEach(b => b.addEventListener('click', () => schTool(b.dataset.stool)));
  $$('[data-lgoff]', el).forEach(cb => cb.addEventListener('change', () => { const k = cb.dataset.lgoff; if (k === 'sw') S.loads.sw = cb.checked; else { const it = S.loads.items[+k]; if (it) it.off = !cb.checked; } changed(false); }));
  $$('[data-lgopen]', el).forEach(b => b.addEventListener('click', () => { const k = b.dataset.lgopen; if (k === 'sw') { S.loads.sw = !S.loads.sw; changed(false); } else loadPopup(+k); }));
  const sp = $('#schPair', el); if (sp) sp.addEventListener('contextmenu', ev => { ev.preventDefault(); if (ev.target.closest('.schcol') && !schSel) { schSel = true; $$('.schemesvg .schcol', el).forEach(g => { g.classList.add('sel'); $$('rect', g).forEach(q => { q.setAttribute('stroke', Dw.C.acc); q.setAttribute('stroke-width', '2.2'); q.setAttribute('fill', '#dbe7fb'); }); }); } const svg = ev.target.closest('svg.schemesvg'); let z = null, dir = svg ? svg.dataset.dir : 'y'; if (svg) { const bb = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, py = vb.y + (ev.clientY - bb.top) * vb.height / bb.height; z = Math.max(0, Math.min(+svg.dataset.l, (1 - (py - +svg.dataset.mt) / +svg.dataset.hh) * +svg.dataset.l)); } ctxMenu(ev.clientX, ev.clientY, [['Dodaj obciążenie w tym miejscu…', () => colLoadPopup(dir, Math.round((z === null ? S.geom.L * 1000 : z) / 50) * 50)], ['Obciążenia…', () => schTool('loads')], ['Grupy obciążeń…', () => schTool('groups')], ['Przekrój…', () => schTool('sec')], [`Warunki podparcia – płaszczyzna ${PL(dir)}…`, () => schPopup(dir)], ...(z !== null && R && R.lay && R.lay.n ? [[`Przekrój i siły na wysokości ${fmt(z / 1000, 2)} m…`, () => zSecPopup(Math.round(z / 10) * 10)]] : []), [schDims ? 'Ukryj wymiary' : 'Pokaż wymiary', () => schTool('dims')]]); });
  $$('[data-dsug]', el).forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); applyDimSug(); }));
  const cs = $('#dsCombo', el); if (cs) cs.onchange = () => { selCombo = cs.value === '' ? null : +cs.value; rendered = {}; renderActive(); };
  $$('[data-sch]', el).forEach(g => g.addEventListener('click', () => schPopup(g.dataset.sch)));
  const zAt = (r, ev) => { const svg = r.closest('svg'), bb = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, py = vb.y + (ev.clientY - bb.top) * vb.height / bb.height, mt = +svg.dataset.mt, hh = +svg.dataset.hh, L = +svg.dataset.l; return Math.max(0, Math.min(L, (1 - (py - mt) / hh) * L)); };
  $$('.schemesvg .schcol', el).forEach(r => { r.addEventListener('click', ev => { ev.stopPropagation(); if (ev.detail > 1) return; schSel = !schSel; rendered.data = false; renderActive(); }); r.addEventListener('dblclick', ev => { ev.stopPropagation(); schSel = true; colLoadPopup(r.dataset.col, Math.round(zAt(r, ev) / 50) * 50); }); });
  const scl = $('#selClr', el); if (scl) scl.onclick = () => { schSel = false; rendered.data = false; renderActive(); };
  $$('.minisec2 [data-z="cov"]', el).forEach(z => z.addEventListener('click', ev => { ev.stopPropagation(); covPopup(); }));
  $$('.minisec2 svg', el).forEach(s => s.addEventListener('click', () => rebPopup()));
  $$('[data-openload]', el).forEach(tr => tr.addEventListener('click', e => { if (e.target.closest('input')) return; loadPopup(+tr.dataset.openload); }));
  $$('[data-loff]', el).forEach(cb => cb.addEventListener('change', () => { S.loads.items[+cb.dataset.loff].off = !cb.checked; changed(false); }));
  $$('[data-addl]', el).forEach(b => b.addEventListener('click', () => { const i = newLoad(b.dataset.addl, {}); changed(false); loadPopup(i, { isNew: true }); }));
  $$('[data-lsw2]', el).forEach(cb => cb.addEventListener('change', () => { S.loads.sw = cb.checked; changed(false); }));
  $$('[data-selc]', el).forEach(tr => tr.addEventListener('click', () => { selCombo = +tr.dataset.selc; rendered = {}; renderActive(); }));
  // tabela sił wprost
  $$('[data-dr]', el).forEach(inp => inp.addEventListener('input', () => {
    const [i, k] = inp.dataset.dr.split('.'); const r = S.loads.direct[+i];
    if (k === 'name') { r.name = inp.value; changed(false); return; }
    const raw = inp.value.trim(); if (raw === '' && k[0] === 'V') { r[k] = ''; inp.classList.remove('bad'); changed(false); return; }
    const v = raw === '' ? 0 : parseNum(raw); inp.classList.toggle('bad', v === null); if (v === null) return; r[k] = v; changed(false);
  }));
  $$('[data-doff]', el).forEach(cb => cb.addEventListener('change', () => { S.loads.direct[+cb.dataset.doff].off = !cb.checked; changed(false); }));
  $$('[data-ddel]', el).forEach(b => b.addEventListener('click', () => { S.loads.direct.splice(+b.dataset.ddel, 1); changed(false); rendered.data = false; }));
  const ad = $('#drAdd', el); if (ad) ad.onclick = () => { S.loads.direct.push(E.normRow({ name: `Kombinacja ${S.loads.direct.length + 1}`, N: 1000 })); changed(false); };
  const ps = $('#drPaste', el); if (ps) ps.onclick = () => pastePopup();
  $$('[data-example]', el).forEach(bt => bt.addEventListener('click', e => { e.stopPropagation(); loadExample(); }));
}
async function loadExample() {
  if (dirty && !(await ask('Wczytać przykładowy słup? Bieżące dane tego słupa zostaną zastąpione.', 'Wczytaj przykład'))) return;
  const ex = E.exampleState(); ex.meta.name = S.meta.name && S.meta.name !== 'Słup S-1' ? S.meta.name : ex.meta.name;
  S = E.normalize(ex); if (COLS) COLS[curC] = S; selCombo = null; dirty = true;
  $('#projName').value = S.meta.name; renderInputs(); recalc(); updateTitle(); autosave();
  ['#dataside', '#inputs', '#p-data'].forEach(q => { const el = $(q); if (el) el.scrollTop = 0; }); window.scrollTo(0, 0);
  toast('Wczytano przykład: słup 350 × 350 mm, l = 4,2 m, obciążenia stałe, użytkowe i wiatr, zbrojenie 8⌀20 (strzemię obwodowe + szpilki przy prętach środkowych).', 4500);
}
// zbrojenie wymagane dla przekroju bez zbrojenia (najmniejsza masa stali spełniająca wszystkie warunki) – liczone na żądanie, pamiętane
let reqCache = { key: '', r: null };
const reqKey = () => JSON.stringify([S.geom, S.buck, S.mat, S.env, S.loads, S.sec2, S.sls, S.stir, S.det, S.fire, S.coef, S.reb.fixD, S.design]);
const hasLoads = () => S.loads.mode === 'direct' ? S.loads.direct.some(r => !r.off) : (S.loads.items.some(i => !i.off) || (S.above || []).some(q => q.N));
function reqRebHTML() {
  if (!hasLoads()) return '<div class="msg wrn">Przekrój bez zbrojenia i bez obciążeń. Dodaj obciążenia w zakładce Dane (albo wczytaj przykład) – program pokaże tu zbrojenie wymagane; możesz też zadać pręty ręcznie.</div>';
  return `<div class="msg wrn reqreb" id="reqReb">Przekrój bez zbrojenia podłużnego – obliczanie zbrojenia wymaganego…</div>`;
}
function fillReqReb(el) {
  const box = $('#reqReb', el); if (!box) return;
  const show = r => {
    if (!r.ok) { box.innerHTML = `Przekrój bez zbrojenia podłużnego. <b>Zbrojenia wymaganego nie znaleziono</b>: ${esc(r.msg || '')} – zwiększ przekrój („Dobierz przekrój” w zakładce Dane).`; return; }
    const c = r.cand, L = r.R.lay;
    box.innerHTML = `Przekrój bez zbrojenia podłużnego. <b>Zbrojenie wymagane</b> (najmniejsza masa stali spełniająca wszystkie sprawdzenia przy wytężeniu ≤ ${fmt(etaOf() * 100, 0)}%): <b>${L.n}⌀${c.d}</b>, A<sub>s</sub> = ${fmt(L.As, 0)} mm² (ρ = ${fmt(L.As / r.R.g.Ac * 100, 2)}%), strzemiona ⌀${L.dt}; A<sub>s,min</sub> = ${fmt(r.R.AsMin, 0)} mm², η = ${fmt(r.R.maxUtil * 100, 0)}%. <button class="btn sm pri" id="reqApply">Przyjmij to zbrojenie</button>`;
    $('#reqApply', box).onclick = () => applyResult(r.S, `Przyjęto zbrojenie wymagane: ${L.n}⌀${c.d}.`);
  };
  const k = reqKey(); if (reqCache.key === k && reqCache.r) { show(reqCache.r); return; }
  setTimeout(() => { if (!$('#reqReb')) return; const r = E.autoReb(S, { eta: etaOf() }); reqCache = { key: k, r }; show(r); }, 30);
}
function pastePopup() {
  const m = $('#modal');
  m.innerHTML = `<div class="dlg"><h3>Wklej siły z arkusza</h3><p>Każdy wiersz: <b>nazwa; N; M<sub>y,góra</sub>; M<sub>y,dół</sub>; M<sub>z,góra</sub>; M<sub>z,dół</sub></b> (separator: tabulator, średnik; przecinek dziesiętny dozwolony). Jednostki: kN, kNm.</p><textarea id="psTxt" class="txt" style="width:100%;height:180px;font-family:var(--mono)"></textarea><label class="chk"><input type="checkbox" id="psRep" checked> zastąp istniejące wiersze</label><div class="dbtn"><button class="btn" id="psCan">Anuluj</button><button class="btn pri" id="psOk">Wstaw</button></div></div>`;
  m.style.display = 'flex';
  $('#psCan').onclick = () => { m.style.display = 'none'; };
  $('#psOk').onclick = () => {
    const rows = $('#psTxt').value.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => l.split(/\t|;/).map(s => s.trim()));
    const out = rows.map((c, i) => { const nums = c.map(parseNum); const hasName = nums[0] === null; const o = hasName ? c.slice(1) : c; const n = o.map(parseNum); return E.normRow({ name: hasName ? c[0] : `Kombinacja ${i + 1}`, N: n[0] || 0, Myt: n[1] || 0, Myb: n[2] || 0, Mzt: n[3] || 0, Mzb: n[4] || 0 }); }).filter(r => r.N || r.Myt || r.Mzt);
    if (!out.length) { toast('Nie rozpoznano żadnego wiersza.'); return; }
    if ($('#psRep').checked) S.loads.direct = out; else S.loads.direct.push(...out);
    m.style.display = 'none'; changed(false); toast(`Wstawiono wierszy: ${out.length}.`);
  };
}

/* ------------------------------------------------------------- okna (popupy) */
function closeModal() { $('#modal').style.display = 'none'; popRedraw = null; }
function fieldPopup(title, items, gid, extra, cls) {
  const m = $('#modal');
  const draw = () => {
    const sc = $('.dlg', m) ? $('.dlg', m).scrollTop : 0;
    m.innerHTML = `<div class="dlg fpop ${cls || ''}"><h3>${title}</h3><div class="fields">${fieldsHTML(items, 'pop_' + gid)}</div>${extra ? extra() : ''}<div class="dbtn"><button class="btn pri" id="fpClose">Zamknij</button></div></div>`;
    bindInputs(m); $('#fpClose', m).onclick = closeModal;
    $('.dlg', m).scrollTop = sc;
    if (cls === 'rebpop') { const pv = $('.rbprev', m); if (pv) pv.innerHTML = R && R.g ? Dw.sectionSVG(R, { W: 300, H: 300 }) : ''; }
  };
  popRedraw = () => { if ($('#modal .fpop')) { const ae = document.activeElement, id = ae && ae.id; draw(); if (id && $('#' + id)) { const el = $('#' + id); el.focus(); if (el.setSelectionRange && el.value) try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* */ } } } };
  draw(); m.style.display = 'flex';
}
function rebPopup() { fieldPopup('Zbrojenie podłużne', POP.reb, 'reb', () => `<div class="rbprev"></div><div class="dbtn" style="justify-content:flex-start"><button class="btn sm" id="rbAuto">⚙ Dobierz zbrojenie</button><button class="btn sm" id="rbClr">Wyczyść zbrojenie</button></div>`, 'rebpop');
  const bind = () => { const a = $('#rbAuto'); if (a) a.onclick = () => { closeModal(); doAutoReb(); }; const c = $('#rbClr'); if (c) c.onclick = () => { closeModal(); clearReb(); }; };
  bind(); const pr = popRedraw; popRedraw = () => { pr(); bind(); };
  if (!S.reb.set) { S.reb.set = true; changed(false); }
}
// ---- okno „Strzemiona i szpilki”: parametry + edytor elementów (jak w BelkaŻB 2.18 – spinki ręcznie): klik w pręt – szpilka,
// dwa pręty – strzemię wewnętrzne, romb, usuwanie; lista elementów ze średnicą i hakami; każda zmiana przełącza na układ ręczny
const tieUI = { tool: 'pin', pick: null, sel: null };
const PC_N = { pin: 'Szpilka', inner: 'Strzemię wewnętrzne', diamond: 'Romb' };
function barNm(key) {
  const C = { cTL: 'narożny lewy górny', cTR: 'narożny prawy górny', cBL: 'narożny lewy dolny', cBR: 'narożny prawy dolny' };
  if (C[key]) return C[key];
  const m = /^(top|bot|lft|rgt)(\d+)$/.exec(key || ''); if (m) return `${{ top: 'górny', bot: 'dolny', lft: 'lewy', rgt: 'prawy' }[m[1]]} ${m[2]}`;
  const b = R && R.lay ? R.lay.bars.find(q => q.key === key) : null; return b ? `pręt (${fmt(b.x, 0)}; ${fmt(b.y, 0)})` : String(key || '');
}
const tiePcs = () => (R && R.lay && R.lay.pcs ? R.lay.pcs : []).map(p => Object.assign({}, p, Array.isArray(p.a) ? { a: p.a.slice() } : {}));
function tieSet(pcs, msg) { S.stir.man = true; S.stir.pcs = pcs; changed(false); if (msg) toast(msg); }
// indeks elementu obejmującego pręt (szpilka – pręty skrajne A/B, strzemię wewnętrzne – pary prętów, romb – pręty środkowe)
function pcOfBar(key, types) {
  const L = R.lay;
  return (L.pcs || []).findIndex((p, i) => {
    if (types && !types.includes(p.t)) return false;
    if (p.t === 'pin') { const q = L.pins.find(x => x.pi === i); return p.a === key || (q && ((q.A && q.A.key === key) || (q.B && q.B.key === key) || q.key === key || (q.keys && q.keys.includes(key)))); }
    if (p.t === 'inner') { const q = (L.inner || []).find(x => x.pi === i); return p.a === key || p.b === key || (q && q.keys.includes(key)); }
    if (p.t === 'diamond') return Array.isArray(p.a) && p.a.includes(key);
    return false;
  });
}
const sideGrp = b => (b.layer ? null : b.side === 'top' || b.side === 'bot' ? 'h' : b.side === 'lft' || b.side === 'rgt' ? 'b' : null);
function tieTogglePin(bis) {
  const L = R.lay, pcs = tiePcs(); let add = 0, del = 0, cor = 0;
  bis.map(i => L.bars[i]).filter(Boolean).forEach(b => {
    if (b.corner) { cor++; return; }
    const i = pcOfBar(b.key, ['pin']); if (i >= 0) { const k = pcs.findIndex(p => p.t === 'pin' && p.a === L.pcs[i].a); if (k >= 0) { pcs.splice(k, 1); del++; } return; }
    if (pcs.some(p => p.t === 'pin' && p.a === b.key)) return;
    pcs.push({ t: 'pin', a: b.key, d: '', hk: '' }); add++;
  });
  if (!add && !del) { toast(cor ? 'Pręty narożne są utrzymane strzemieniem obwodowym.' : 'Brak zmian.'); return; }
  tieUI.sel = add && !del ? pcs.length - 1 : null;
  tieSet(pcs, [add ? `dodano ${add === 1 ? 'szpilkę' : add + ' szpilki'}` : '', del ? `usunięto ${del === 1 ? 'szpilkę' : del + ' szpilki'}` : ''].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) + ' – układ strzemion ręczny.');
}
function tieAddInner(b1, b2) {
  if (!b1 || !b2 || b1.key === b2.key) return false;
  if (b1.corner || b2.corner) { toast('Strzemię wewnętrzne obejmuje pręty pośrednie (narożne są w strzemieniu obwodowym).'); return false; }
  const g1 = sideGrp(b1), g2 = sideGrp(b2);
  if (!g1 || g1 !== g2) { toast('Strzemię wewnętrzne łączy dwa pręty boków górnego / dolnego (ramiona równoległe do h) albo lewego / prawego (ramiona równoległe do b).', 5000); return false; }
  const pcs = tiePcs(); pcs.push({ t: 'inner', a: b1.key, b: b2.key, d: '', hk: '' }); tieUI.sel = pcs.length - 1;
  tieSet(pcs, 'Dodano strzemię wewnętrzne – układ strzemion ręczny.'); return true;
}
function tieDiamond() {
  const L = R.lay, pcs = tiePcs(), k = pcs.findIndex(p => p.t === 'diamond');
  if (k >= 0) { pcs.splice(k, 1); tieUI.sel = null; tieSet(pcs, 'Usunięto romb.'); return; }
  if (!E.FACES.every(q => L.faces[q] && L.faces[q].nm > 0)) { toast('Romb wymaga prętów pośrednich na wszystkich czterech bokach.'); return; }
  pcs.push({ t: 'diamond', d: '', hk: '' }); tieUI.sel = pcs.length - 1; tieSet(pcs, 'Dodano romb (pręty środkowe boków) – układ strzemion ręczny.');
}
function tieDel(i) { const pcs = tiePcs(); if (!pcs[i]) return; const t = pcs[i].t; pcs.splice(i, 1); tieUI.sel = null; tieSet(pcs, `Usunięto: ${PC_N[t].toLowerCase()}.`); }
function tieExtra() {
  if (!R || !R.lay || !R.lay.n || R.errors.length) return '<p class="hint">Brak zbrojenia podłużnego – dodaj pręty, aby rozmieścić strzemiona i szpilki.</p>';
  const L = R.lay, g = R.g;
  if (g.round) return `<div class="tprev"><div class="tsvg">${Dw.sectionSVG(R, { W: 320, H: 320 })}</div><p class="hint">${S.stir.rk === 'spiral' ? 'Spirala: uzwojenie ciągłe o skoku równym rozstawowi strzemion w strefach (przy stropach i zakładach – zagęszczonym), na końcach po jednym zwoju zamykającym.' : 'Strzemiona okrągłe zamknięte z zakładem końców i hakami.'}</p></div>`;
  const rect = !g.isPoly, tools = rect ? [['pin', '⟂ Szpilka', 'kliknij pręt pośredni – dodaj lub usuń szpilkę'], ['inner', '▭ Strzemię wewnętrzne', 'kliknij kolejno dwa pręty tego samego kierunku (boki górny / dolny albo lewy / prawy)'], ['del', '✕ Usuń', 'kliknij element (szpilkę, strzemię, romb) albo pręt – usuń element']] : [['pin', '⟂ Szpilka', 'kliknij pręt – dodaj lub usuń szpilkę'], ['del', '✕ Usuń', 'kliknij szpilkę albo pręt – usuń szpilkę']];
  if (!tools.some(t => t[0] === tieUI.tool)) tieUI.tool = 'pin';
  const tip = { pin: 'kliknij – szpilka (dodaj / usuń)', inner: tieUI.pick === null ? 'kliknij – pierwszy pręt strzemienia wewnętrznego' : 'kliknij – drugi pręt strzemienia wewnętrznego', del: 'kliknij – usuń element obejmujący pręt' }[tieUI.tool];
  const help = tools.find(t => t[0] === tieUI.tool)[2] + (tieUI.tool === 'inner' && tieUI.pick !== null ? ` · wybrano: <b>${esc(barNm(L.bars[tieUI.pick] ? L.bars[tieUI.pick].key : ''))}</b> (Esc – anuluj)` : '');
  let h = `<div class="tprev"><div class="ttools">${tools.map(([id, n, d]) => `<button class="btn sm${tieUI.tool === id ? ' on' : ''}" data-ttool="${id}" title="${esc(d)}">${n}</button>`).join('')}${rect ? `<button class="btn sm" data-tdia="1" title="Dodaj lub usuń romb obejmujący pręty środkowe czterech boków">◇ Romb</button>` : ''}</div>`;
  h += `<div class="tsvg">${Dw.sectionSVG(R, { W: 340, H: 340, pick: true, pickTip: tip, pickSel: tieUI.pick !== null ? [tieUI.pick] : [], selPc: tieUI.sel })}</div><p class="hint" style="margin:4px 0 0">${help}</p></div>`;
  const dDef = +S.stir.pinD > 0 ? +S.stir.pinD : L.dt, hDef = E.PIN_HOOK[S.stir.pinHook || ''];
  const desc = (p, i) => {
    if (p.t === 'pin') { const q = L.pins.find(x => x.pi === i); return q && q.A ? `${esc(barNm(q.A.virt ? '' : q.A.key) || 'strzemię')} – ${esc(q.B.virt ? 'strzemię' : barNm(q.B.key))}${q.dir ? ` <small>(w kierunku ${q.dir === 'h' ? 'h' : 'b'})</small>` : ''}` : esc(barNm(p.a)); }
    if (p.t === 'inner') return `${esc(barNm(p.a))} + ${esc(barNm(p.b))}`;
    return Array.isArray(p.a) ? p.a.map(k => esc(barNm(k))).join(', ') : 'pręty środkowe boków';
  };
  const pcs = L.pcs || [];
  h += `<div class="tlist"><div class="tstat ${L.stirMan ? 'man' : ''}">${L.stirMan ? '✎ Układ strzemion <b>zadany ręcznie</b> – rodzaj strzemion i opcja utrzymania prętów nie zmieniają elementów.' : '⚙ Układ <b>automatyczny</b> (wg rodzaju strzemion i wymagań 9.5.3(6)) – każda zmiana elementów przełącza na układ ręczny.'}${L.stirMan ? ' <button class="btn sm" id="tAuto">Przywróć automatyczny</button>' : ''}</div>`;
  if (pcs.length) h += `<table class="kv tpcs"><thead><tr><th>#</th><th>element</th><th>pręty</th><th>⌀</th><th>haki</th><th></th></tr></thead><tbody>${pcs.map((p, i) => `<tr data-tprow="${i}" class="${tieUI.sel === i ? 'sel' : ''}"><td>${i + 1}</td><td>${PC_N[p.t]}</td><td>${desc(p, i)}</td><td><select data-tpd="${i}"><option value="">⌀${dDef} (domyśl.)</option>${E.TIE_DIAS.map(d => `<option value="${d}" ${+p.d === d ? 'selected' : ''}>⌀${d}</option>`).join('')}</select></td><td><select data-tph="${i}">${Object.entries(E.PIN_HOOK).map(([v, n]) => `<option value="${v}" ${String(p.hk || '') === v ? 'selected' : ''}>${v === '' ? `${p.t === 'pin' ? hDef : (S.stir.hookA === 90 ? '90°' : '135°')} (domyśl.)` : n}</option>`).join('')}</select></td><td><button class="btn sm" data-tpx="${i}" title="Usuń element">✕</button></td></tr>`).join('')}</tbody></table>`;
  else h += `<p class="hint">Brak elementów wewnętrznych – pręty pośrednie ${L.restrained > 4 ? '' : 'nie są '}utrzymane wyłącznie strzemieniem obwodowym. Wybierz narzędzie i kliknij pręty na rysunku.</p>`;
  const iss = L.issues.filter(t => /strzemion|szpilk/.test(t)); if (iss.length) h += `<p class="hint" style="color:var(--red)">${iss.map(esc).join('; ')}</p>`;
  const far = g.isPoly ? L.far : Math.max(L.faces.b.far, L.faces.h.far);
  h += `<p class="hint">Ramiona strzemion: ${L.legs ? `${fmt(L.legs.y, 2)} (równoległe do h) × ${fmt(L.legs.z, 2)} (równoległe do b)` : '—'} · pręt najdalej od utrzymanego: ${fmt(far, 0)} mm ${far <= 150 ? '≤' : '>'} 150 mm (9.5.3(6)) ${far <= 150 ? '<span class="ok">✔</span>' : '<span class="fail">✖</span>'}</p></div>`;
  return h;
}
function tieBind() {
  const m = $('#modal'); if (!$('.tiepop', m)) return;
  $$('[data-ttool]', m).forEach(b => b.onclick = () => { tieUI.tool = b.dataset.ttool; tieUI.pick = null; popRedraw(); });
  const dia = $('[data-tdia]', m); if (dia) dia.onclick = () => tieDiamond();
  const sv = $('.tsvg', m);
  if (sv && !R.g.round) sv.onclick = e => {
    const hb = e.target.closest('.barhit'), pc = e.target.closest('[data-z^="pc:"]');
    if (hb) { const bi = +hb.dataset.bi, b = R.lay.bars[bi];
      if (tieUI.tool === 'pin') return tieTogglePin([bi]);
      if (tieUI.tool === 'inner') { if (tieUI.pick === null || !R.lay.bars[tieUI.pick]) { if (b.corner) { toast('Wybierz pręt pośredni.'); return; } tieUI.pick = bi; popRedraw(); return; } const a = R.lay.bars[tieUI.pick]; tieUI.pick = null; if (!tieAddInner(a, b)) popRedraw(); return; }
      if (tieUI.tool === 'del') { const i = pcOfBar(b.key); if (i >= 0) tieDel(i); else toast('Pręt nie jest objęty szpilką ani strzemieniem wewnętrznym.'); return; } }
    if (pc) { const i = +pc.dataset.z.slice(3); if (tieUI.tool === 'del') tieDel(i); else { tieUI.sel = tieUI.sel === i ? null : i; popRedraw(); } }
  };
  const setPc = (i, f) => { const pcs = tiePcs(); if (!pcs[i]) return; f(pcs[i]); tieUI.sel = i; tieSet(pcs); };
  $$('[data-tpd]', m).forEach(el => el.onchange = () => setPc(+el.dataset.tpd, p => { p.d = el.value === '' ? '' : +el.value; }));
  $$('[data-tph]', m).forEach(el => el.onchange = () => setPc(+el.dataset.tph, p => { p.hk = el.value; }));
  $$('[data-tpx]', m).forEach(el => el.onclick = ev => { ev.stopPropagation(); tieDel(+el.dataset.tpx); });
  $$('[data-tprow]', m).forEach(tr => tr.onclick = ev => { if (ev.target.closest('select, button')) return; const i = +tr.dataset.tprow; tieUI.sel = tieUI.sel === i ? null : i; popRedraw(); });
  const au = $('#tAuto', m); if (au) au.onclick = () => { S.stir.man = false; S.stir.pcs = []; tieUI.sel = null; tieUI.pick = null; changed(false); toast('Przywrócono automatyczny układ strzemion i szpilek.'); };
}
function tiePopup(opt) {
  opt = opt || {}; tieUI.pick = null; tieUI.sel = opt.sel !== undefined ? opt.sel : null;
  fieldPopup('Strzemiona i szpilki', POP.tie, 'tie', tieExtra, 'tiepop');
  tieBind(); const pr = popRedraw; popRedraw = () => { pr(); tieBind(); };
}
U.tiePopup = o => tiePopup(o);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && tieUI.pick !== null && $('#modal .tiepop')) { tieUI.pick = null; e.stopPropagation(); e.preventDefault(); if (popRedraw) popRedraw(); } }, true);
const GEO_F = { rect: [['b', 'Szerokość b (wzdłuż osi y)', 150], ['h', 'Wysokość h (wzdłuż osi z)', 150]], circ: [['D', 'Średnica D', 200]], ring: [['pipe.D', 'Średnica zewnętrzna D', 300], ['pipe.t', 'Grubość ścianki t', 80]],
  T: [['tee.bf', 'Szerokość półki b_{f}', 200], ['tee.hf', 'Grubość półki h_{f}', 100], ['tee.bw', 'Grubość środnika b_{w}', 150], ['tee.h', 'Wysokość całkowita h', 250]],
  L: [['ang.b', 'Wymiar b (ramię poziome)', 250], ['ang.h', 'Wymiar h (ramię pionowe)', 250], ['ang.th', 'Grubość ramienia pionowego t_{h}', 150], ['ang.tb', 'Grubość ramienia poziomego t_{b}', 150]] };
function geoPopup() {
  const W = JSON.parse(JSON.stringify(S.geom)), m = $('#modal');
  const gv = k => k.split('.').reduce((o, q) => (o ? o[q] : undefined), W), sv = (k, v) => { const ps = k.split('.'); let o = W; ps.slice(0, -1).forEach(q => { o = o[q]; }); o[ps[ps.length - 1]] = v; };
  const err = () => { const e = []; (GEO_F[W.shape] || GEO_F.rect).forEach(([k, l, mn]) => { const v = gv(k); if (!(v >= mn)) e.push(`${l.replace(/_\{(\w+)\}/g, '$1')} ≥ ${mn} mm`); });
    if (W.shape === 'ring' && !(W.pipe.t < W.pipe.D / 2 - 50)) e.push('t < D/2 − 50 mm');
    if (W.shape === 'T' && !(W.tee.hf < W.tee.h - 100 && W.tee.bw < W.tee.bf)) e.push('h_f < h − 100 mm i b_w < b_f');
    if (W.shape === 'L' && !(W.ang.th < W.ang.b - 100 && W.ang.tb < W.ang.h - 100)) e.push('t_h < b − 100 mm i t_b < h − 100 mm');
    return e; };
  const draw = () => {
    const fl = GEO_F[W.shape] || GEO_F.rect;
    m.innerHTML = `<div class="dlg geopop"><h3>Wymiary przekroju</h3>
      ${fl.map(([k, l, mn]) => `<div class="zg"><span style="min-width:230px">${sym(l)}</span><input class="txt" data-gw="${k}" data-min="${mn}" value="${esc(showNum(gv(k)))}" spellcheck="false" autocomplete="off" inputmode="decimal"><span>mm</span></div>`).join('')}
      <div class="zg"><span style="min-width:230px">Kształt</span><select data-gws>${Object.entries(E.SHAPES).map(([v, l]) => `<option value="${v}" ${W.shape === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      <div class="iss" id="gErr" style="display:none"></div>
      <p class="hint keep">Ciężar własny, smukłość, nośność, rozmieszczenie prętów i strzemion zostaną przeliczone po zastosowaniu. Wysokość słupa i warunki podparcia – zakładka Dane.</p>
      <div class="hint">${exDetails('Oś y przekroju biegnie wzdłuż wymiaru b, oś z – wzdłuż h: moment M<sub>y</sub> zgina słup w płaszczyźnie h (wykorzystuje wysokość h), M<sub>z</sub> – w płaszczyźnie b. PN-EN 1992-1-1 nie podaje najmniejszego wymiaru słupa – decydują smukłość (5.8.3), nośność, odporność ogniowa (tab. 5.2a), otulina (4.4.1) i rozmieszczenie prętów (8.2); w praktyce b ≥ 200–250 mm. Przy boku ≥ 350 mm program dodaje pręt pośredni ze szpilką (zasada konstrukcyjna, okno Strzemiona).', 'Objaśnienie')}</div>
      <div class="dbtn"><span style="flex:1"></span><button class="btn" id="gCancel">Anuluj</button><button class="btn pri" id="gOk">Zastosuj</button></div></div>`;
    m.style.display = 'flex';
    $$('input[data-gw]', m).forEach(el => el.addEventListener('input', () => { const v = parseNum(el.value), bad = v === null || v < +el.dataset.min; el.classList.toggle('bad', bad); if (!bad) sv(el.dataset.gw, v); }));
    const sh = $('select[data-gws]', m); sh.onchange = () => { W.shape = sh.value; draw(); };
    $('#gCancel', m).onclick = closeModal;
    $('#gOk', m).onclick = () => { const e = err(); $$('input[data-gw].bad', m).forEach(el => { const f = (GEO_F[W.shape] || GEO_F.rect).find(q => q[0] === el.dataset.gw); const t = f ? `${f[1].replace(/_\{(\w+)\}/g, '$1')} ≥ ${f[2]} mm` : ''; if (t && !e.includes(t)) e.push(t); }); if (e.length) { const g = $('#gErr', m); g.style.display = ''; g.innerHTML = 'Popraw: ' + e.map(sym).join(', '); return; } S.geom = Object.assign(S.geom, W); closeModal(); changed(true); };
    $$('input[data-gw]', m).forEach(el => el.addEventListener('keydown', ev => { if (ev.key === 'Enter') $('#gOk', m).click(); }));
  };
  popRedraw = null; draw();
}
function schPopup(d) { fieldPopup(`Warunki podparcia – płaszczyzna ${PL(d)} (zginanie M<sub>${d}</sub>)`, d === 'y' ? POP.schY : POP.schZ, d === 'y' ? 'schY' : 'schZ', () => R && R.buck ? `<p class="hint">l₀ = <b>${fmt(R.buck[d].l0 / 1000, 2)} m</b>, λ = ${fmt(R.buck[d].lam, 1)}${R.buck[d].eqn ? ` (wzór ${R.buck[d].eqn})` : ''}. ${S.buck.same ? 'Zmiana dotyczy obu płaszczyzn.' : ''}</p>` : '');
  // przy wspólnych warunkach – edycja płaszczyzny z, gdy same=true, przenosi się na y
  if (d === 'z' && S.buck.same) { fieldPopup('Warunki podparcia – obie płaszczyzny', POP.schY, 'schY'); }
}
/* ---------- obciążenia: najpierw rodzaj obciążenia (kafelki), potem grupa / charakter (stałe, zmienne), nazwa, wartości i położenie –
   podgląd geometrii na żywo; grupy obciążeń (jak BelkaŻB 2.16–2.18) */
const LTYPES = [
  { id: 'N', n: 'Siła pionowa', d: 'siła N [kN] (ściskanie +) w głowicy albo na wysokości z (wspornik, belka oparta mimośrodowo) – z mimośrodami e_h, e_b (moment N·e)' },
  { id: 'H', n: 'Siła pozioma', d: 'siła skupiona H [kN] w płaszczyźnie h lub b – w głowicy albo na wysokości z' },
  { id: 'q', n: 'Obciążenie rozłożone', d: 'q [kN/m] równomierne poziome (parcie wiatru, gruntu) – na całej wysokości albo na odcinku od – do' },
  { id: 'tr', n: 'Obciążenie trapezowe', d: 'q₁ → q₂ [kN/m] liniowo zmienne na odcinku od – do (q₁ na dole, q₂ u góry odcinka) – np. parcie gruntu lub wody' },
  { id: 'tri', n: 'Obciążenie trójkątne', d: 'trójkąt o wartości szczytowej q_max [kN/m] – malejący ku górze, rosnący ku górze, symetryczny albo z wierzchołkiem na wysokości z_w' },
  { id: 'M', n: 'Moment skupiony', d: 'moment zginający M [kNm] przyłożony w głowicy albo na wysokości z (np. od wspornika lub belki utwierdzonej w słupie)' },
  { id: 'F', n: 'Siły z analizy ramy', d: 'wyniki obliczeń ramy dla jednego przypadku obciążenia: N, momenty na końcach słupa w płaszczyznach h i b (głowica / podstawa), siły H i obciążenia poziome q' },
  { id: 'T', n: 'Temperatura', d: 'ΔT [K] – różnica temperatur przeciwległych boków przekroju (PN-EN 1991-1-5); w słupie statycznie niewyznaczalnym wywołuje momenty' },
];
const LT = Object.fromEntries(LTYPES.map(t => [t.id, t]));
const CHARS = [['perm', 'stałe (G)'], ['imp', 'zmienne – użytkowe'], ['snow', 'zmienne – śnieg'], ['wind', 'zmienne – wiatr'], ['other', 'zmienne – inne (ψ podane)']];
const CHAR_NAME = { perm: 'stałe', imp: 'użytkowe', snow: 'śnieg', wind: 'wiatr', temp: 'temperatura', other: 'inne zmienne' };
const CHAR_DEFN = { perm: 'Stałe', imp: 'Użytkowe', snow: 'Śnieg', wind: 'Wiatr', temp: 'Temperatura', other: 'Inne' };
const TRI_N = { up: 'rosnący ku górze', down: 'malejący ku górze', mid: 'symetryczny', apex: 'z wierzchołkiem' };
const chLabel = c => c === 'temp' ? 'zmienne – temperatura' : (CHARS.find(q => q[0] === c) || [c, c])[1];
const ltOf = it => (it && E.LOAD_TYPES.includes(it.lt)) ? it.lt : 'F';
const KCOL = k => (Dw.KC && Dw.KC[k]) || '#5d6778';
const colName = () => /^słup/i.test(S.meta.name || '') ? S.meta.name : 'słup ' + (S.meta.name || '');
let lastChar = 'perm';
function hintLoadList() {
  return 'Obciążenia zadajesz <b>na schemacie</b>: dwuklik na słupie (w miejscu przyłożenia) albo przycisk „Obciążenia” nad schematem → wybierz <b>rodzaj obciążenia</b> (siła pionowa, siła pozioma, rozłożone, trapezowe, trójkątne, moment skupiony, siły z analizy ramy, temperatura), a potem grupę albo charakter (stałe / zmienne), nazwę, wartości i położenie – podgląd geometrii odświeża się na żywo. Kliknij obciążenie na schemacie, aby je zmienić. Obciążenia jednej <b>grupy</b> działają razem (jedno oddziaływanie: wszystkie albo żadne, jeden współczynnik) – grupy dodajesz, nazywasz i przypisujesz do nich obciążenia przyciskiem „Grupy”. Zestawienie obciążeń – pod schematem.';
}
// ikona rodzaju obciążenia (kafelki okna „Obciążenia”, wiersze listy) – słup pionowy
function ltIcon(id, small) {
  const w = small ? 30 : 46, h = small ? 18 : 28, c = 'currentColor', xc = w - (small ? 6 : 9), sw = small ? 2.2 : 3;
  const colL = (y0, x) => `<line x1="${x === undefined ? xc : x}" y1="${y0 === undefined ? 1.5 : y0}" x2="${x === undefined ? xc : x}" y2="${h - 1.5}" stroke="${c}" stroke-width="${sw}"/>`;
  const harr = (x1, x2, y) => x2 - x1 < 3 ? '' : `<line x1="${x1.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x2 - 2.5).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${c}" stroke-width="1.1"/><path d="M${x2.toFixed(1)},${y.toFixed(1)} l-3.4,-2.2 v4.4 z" fill="${c}"/>`;
  const x0 = 3, xe = xc - sw / 2 - 0.6;
  let g = '';
  if (id === 'N') { const x = w / 2, yt = h * 0.42; g = colL(yt, x) + `<line x1="${x}" y1="1" x2="${x}" y2="${(yt - 3).toFixed(1)}" stroke="${c}" stroke-width="1.2"/><path d="M${x},${(yt - 0.5).toFixed(1)} l-2.4,-3.6 h4.8 z" fill="${c}"/>`; }
  else if (id === 'H') g = colL() + harr(x0, xe, h * 0.3);
  else if (id === 'q') { g = colL() + `<rect x="${x0}" y="2" width="2" height="${h - 4}" fill="${c}" opacity="0.4"/>`; for (let i = 0; i < 4; i++) g += harr(x0 + 2, xe, 3.5 + i * (h - 7) / 3); }
  else if (id === 'tr' || id === 'tri') {
    const xt = id === 'tri' ? xe : xe - (xe - x0) * 0.45, yb = h - 2;
    g = colL() + `<path d="M${xe.toFixed(1)},2 L${xt.toFixed(1)},2 L${x0},${yb} L${xe.toFixed(1)},${yb} Z" fill="${c}" opacity="0.18" stroke="${c}" stroke-width="0.8"/>`;
    for (let i = 0; i < 4; i++) { const y = 3.5 + i * (h - 7) / 3, xa = xt + (x0 - xt) * (y - 2) / (yb - 2); g += harr(xa, xe, y); }
  }
  else if (id === 'M') { const r = small ? 5 : 8, cy = h / 2; g = colL() + `<path d="M${xc},${(cy - r).toFixed(1)} A${r},${r} 0 1,0 ${(xc - 1).toFixed(1)},${(cy + r).toFixed(1)}" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M${(xc + 1.5).toFixed(1)},${(cy + r).toFixed(1)} l-4,-2.6 v5.2 z" fill="${c}"/><circle cx="${xc}" cy="${cy}" r="1.8" fill="${c}"/>`; }
  else if (id === 'F') { const r = small ? 3.6 : 5.5, yt = small ? 6 : 9; g = colL(yt) + `<line x1="${xc}" y1="0.5" x2="${xc}" y2="${yt - 3}" stroke="${c}" stroke-width="1.1"/><path d="M${xc},${yt - 0.5} l-2.2,-3.2 h4.4 z" fill="${c}"/>` +
    `<path d="M${xc - 1.5},${yt + 1} A${r},${r} 0 0,0 ${xc - 1.5},${yt + 1 + 2 * r}" fill="none" stroke="${c}" stroke-width="1.2"/><path d="M${xc - 1.5},${h - 2.5 - 2 * r} A${r},${r} 0 0,0 ${xc - 1.5},${h - 2.5}" fill="none" stroke="${c}" stroke-width="1.2"/>` +
    `<text x="${x0}" y="${small ? 11 : 17}" font-size="${small ? 7 : 9}" font-weight="700" fill="${c}">N,M</text>`; }
  else if (id === 'T') { const xm = (x0 + xe) / 2 + 2; g = `<rect x="${x0 + 4}" y="1.5" width="${(xm - x0 - 4).toFixed(1)}" height="${h - 3}" fill="#c0262d" opacity="0.28"/><rect x="${xm.toFixed(1)}" y="1.5" width="${(xe + 3 - xm).toFixed(1)}" height="${h - 3}" fill="#1d5bb8" opacity="0.22"/><text x="${xm.toFixed(1)}" y="${h / 2 + (small ? 2.5 : 3.5)}" font-size="${small ? 7 : 9.5}" text-anchor="middle" fill="${c}" font-weight="700">ΔT</text>`; }
  return `<svg class="lticon" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${g}</svg>`;
}
// identyfikator obciążenia jak w obliczeniach (G1, Q1… – obciążenia uwzględniane, kolejno)
function idOf(i) { const its = S.loads.items, it = its[i]; if (!it || it.off) return '–'; let n = 0; for (let j = 0; j <= i; j++) if (!its[j].off && (its[j].kind === 'perm') === (it.kind === 'perm')) n++; return (it.kind === 'perm' ? 'G' : 'Q') + n; }
// grupy obciążeń
const grpList = () => (S.loads.groups = Array.isArray(S.loads.groups) ? S.loads.groups : []);
const grpById = id => grpList().find(g => g.id === id) || null;
const grpMembers = id => S.loads.items.map((it, i) => ({ i, it })).filter(q => q.it.grp === id);
const grpFitsLt = (g, lt) => !!g && ((g.kind === 'temp') === (lt === 'T'));
const psiF = v => fmt(+v, 2);
function grpDesc(g) {
  if (!g) return '';
  if (g.kind === 'imp') return `użytkowe – ${(E.PSI[g.cat] || E.PSI.B).name.replace(/^Kat\. /, 'kat. ')}`;
  if (g.kind === 'snow') return g.alt === 'high' ? 'śnieg (H > 1000 m)' : 'śnieg';
  if (g.kind === 'other') return `inne (ψ₀ = ${psiF(g.p0)}, ψ₁ = ${psiF(g.p1)}, ψ₂ = ${psiF(g.p2)})`;
  return CHAR_NAME[g.kind] || g.kind;
}
function grpNew(from) {
  const used = new Set(grpList().map(g => g.name)), abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let name = abc.find(c => !used.has(c)); if (!name) { let n = 1; while (used.has('G' + n)) n++; name = 'G' + n; }
  let id; do { id = 'g' + Math.random().toString(36).slice(2, 8); } while (grpById(id));
  const k = from && from.kind ? from.kind : 'imp';
  const g = E.normGroup({ id, name, kind: k, cat: from && from.cat, alt: from && from.alt, p0: from && from.p0, p1: from && from.p1, p2: from && from.p2, pm: from && k !== 'perm' ? !!from.pm : undefined }, 0);
  grpList().push(g); return g;
}
// zmiana charakteru obciążenia (stałe / zmienne) – nazwa automatyczna („Stałe 1”, „Wiatr”…) aktualizowana
function setChar(it, ch, fromGrp) {
  const auto = !it.name || new RegExp(`^(${Object.values(CHAR_DEFN).join('|')})( \\d+)?$`).test(it.name);
  const was = it.kind; it.kind = ch;
  if (ch === 'imp' && (!E.PSI[it.cat] || ['S', 'SH', 'W', 'T'].includes(it.cat))) it.cat = 'B';
  if (ch === 'perm') it.pm = false; else if (!fromGrp && was !== ch) it.pm = ch === 'wind';
  if (!fromGrp && it.grp) { const g = grpById(it.grp); if (!g || g.kind !== ch) it.grp = ''; }
  if (auto) { const n = S.loads.items.filter(q => q !== it && q.kind === ch).length + 1; it.name = ['snow', 'wind', 'temp'].includes(ch) && n === 1 ? CHAR_DEFN[ch] : `${CHAR_DEFN[ch]} ${n}`; }
  if (ch !== 'temp') lastChar = ch;
}
// synchronizacja obciążenia z grupą (rodzaj, kategoria, ψ, ± – z grupy)
function grpSyncItem(it) {
  const g = it.grp && grpById(it.grp); if (!g) return;
  if (!grpFitsLt(g, ltOf(it))) { it.grp = ''; return; }
  if (it.kind !== g.kind) setChar(it, g.kind, true);
  if (g.kind !== 'perm') Object.assign(it, { cat: g.cat, alt: g.alt, p0: g.p0, p1: g.p1, p2: g.p2, pm: g.pm });
}
// nowe obciążenie danego rodzaju; ctx.z – wysokość kliknięcia [mm], ctx.dir – płaszczyzna schematu
function newLoad(lt, ctx) {
  ctx = ctx || {};
  const ch = lt === 'T' ? 'temp' : lastChar, dir = ctx.dir === 'z' ? 'z' : 'y', Lmm = S.geom.L * 1000;
  const zc = ctx.z !== undefined && ctx.z !== null && ctx.z < Lmm - 100 ? +(Math.max(0, ctx.z) / 1000).toFixed(2) : '';
  const it = E.newItem(ch, { lt, dir, name: '' });
  if (lt === 'N') { it.N = 100; it.zN = zc; }
  else if (lt === 'H') { it[dir === 'z' ? 'Hb' : 'Hh'] = 5; it.zH = zc; }
  else if (lt === 'q') it.q1 = 1;
  else if (lt === 'tr') { it.q1 = 4; it.q2 = 1; }
  else if (lt === 'tri') { it.tri = 'down'; it.qm = 5; }
  else if (lt === 'M') { it.C = 10; it.zC = zc; }
  else if (lt === 'F') it.N = 100;
  else if (lt === 'T') it.dT = 10;
  S.loads.items.push(it); setChar(it, ch);
  const i = S.loads.items.length - 1; S.loads.items[i] = E.normItem(it);
  return i;
}
// krótki opis wartości obciążenia (lista, zestawienie)
function loadValTxt(it) {
  const lt = ltOf(it), pl = it.dir === 'z' ? 'b' : 'h', f2 = v => fmt(+v || 0, 2), pm = it.pm ? '±' : '';
  const zt = v => v === '' || v === undefined || v === null ? 'głowica' : `z = ${f2(v)} m`;
  const rg = (it.z1 !== '' && it.z1 !== undefined) || (it.z2 !== '' && it.z2 !== undefined) ? ` (${it.z1 === '' || it.z1 === undefined ? 0 : f2(it.z1)}÷${it.z2 === '' || it.z2 === undefined ? 'L' : f2(it.z2)} m)` : '';
  if (lt === 'N') return `N = ${fmt(+it.N || 0, 1)} kN${+it.eh || +it.eb ? `, e<sub>h</sub> / e<sub>b</sub> = ${fmt(+it.eh || 0, 0)} / ${fmt(+it.eb || 0, 0)} mm` : ''}, ${zt(it.zN)}`;
  if (lt === 'H') return `H<sub>${pl}</sub> = ${pm}${f2(it.dir === 'z' ? it.Hb : it.Hh)} kN, ${zt(it.zH)}`;
  if (lt === 'q') return `q<sub>${pl}</sub> = ${pm}${f2(it.q1)} kN/m${rg}`;
  if (lt === 'tr') return `q<sub>${pl}</sub> = ${pm}${f2(it.q1)} → ${f2(it.q2)} kN/m${rg}`;
  if (lt === 'tri') return `q<sub>${pl},max</sub> = ${pm}${f2(it.qm)} kN/m, ${TRI_N[it.tri] || ''}${it.tri === 'apex' ? ` z<sub>w</sub> = ${it.zw === '' || it.zw === undefined ? 'środek' : f2(it.zw) + ' m'}` : ''}${rg}`;
  if (lt === 'M') return `M<sub>${it.dir === 'z' ? 'z' : 'y'}</sub> = ${pm}${f2(it.C)} kNm, ${zt(it.zC)}`;
  if (lt === 'T') return `ΔT = ${fmt(+it.dT || 0, 1)} K (płaszczyzna ${pl})`;
  const p = [];
  if (+it.N) p.push(`N = ${fmt(+it.N, 1)} kN`);
  if (+it.Myt || +it.Myb) p.push(`M<sub>y</sub> = ${f2(it.Myt)} / ${f2(it.Myb)} kNm`);
  if (+it.Mzt || +it.Mzb) p.push(`M<sub>z</sub> = ${f2(it.Mzt)} / ${f2(it.Mzb)} kNm`);
  if (+it.Hh) p.push(`H<sub>h</sub> = ${pm}${f2(it.Hh)} kN`); if (+it.Hb) p.push(`H<sub>b</sub> = ${pm}${f2(it.Hb)} kN`);
  if (+it.qh) p.push(`q<sub>h</sub> = ${pm}${f2(it.qh)} kN/m`); if (+it.qb) p.push(`q<sub>b</sub> = ${pm}${f2(it.qb)} kN/m`);
  if (+it.eh || +it.eb) p.push(`e = ${fmt(+it.eh || 0, 0)} / ${fmt(+it.eb || 0, 0)} mm`);
  return p.join(', ') || '—';
}
function loadLineHTML(i, it) {
  const lt = ltOf(it), g = it.grp ? grpById(it.grp) : null;
  return `<div class="lline${it.off ? ' off' : ''}" data-open="${i}" style="border-left-color:${KCOL(it.kind)}" title="Kliknij, aby zmienić">
    <span class="lid"><input type="checkbox" data-lon="${i}" ${it.off ? '' : 'checked'} title="uwzględnij w obliczeniach"> ${idOf(i)}</span><span class="lic">${ltIcon(lt, true)}</span><span class="lnm"><b>${esc(it.name || LT[lt].n)}</b><small>${esc(LT[lt].n)} · ${esc(CHAR_NAME[it.kind] || it.kind)}${it.kind === 'imp' ? ' ' + esc(it.cat) : ''}${g ? ` · grupa <b>${esc(g.name)}</b>` : ''}${it.off ? ' · wyłączone' : ''}</small></span>
    <span class="lval">${loadValTxt(it)}</span><button class="del" data-ldel="${i}" title="Usuń obciążenie">×</button></div>`;
}
// okno obciążeń słupa: wybór rodzaju nowego obciążenia (kafelki), lista obciążeń, grupy
function loadsListPopup(ctx) {
  ctx = ctx || {};
  if (S.loads.mode === 'direct') { toast('Tryb sił obliczeniowych wprost – siły zadaje się w tabeli pod schematem (przełącz „Sposób zadania obciążeń”, aby zadawać obciążenia charakterystyczne).', 5000); return; }
  const m = $('#modal');
  const draw = () => {
    const Lm = S.geom.L, zIn = ctx.z !== undefined && ctx.z !== null && ctx.z < Lm * 1000 - 100;
    let h = `<div class="dlg fpop lpop lpop2"><h3>Obciążenia – ${esc(colName())}</h3>${exDetails(hintLoadList())}
      <p class="hint">Słup ${esc(shapeTxt(S))} mm, wysokość L = ${fmt(Lm, 2)} m; płaszczyzna h – zginanie M<sub>y</sub>, płaszczyzna b – zginanie M<sub>z</sub>${ctx.dir ? ` (nowe obciążenia poziome – w płaszczyźnie ${PL(ctx.dir)})` : ''}${zIn ? `; siły i momenty nowych obciążeń – na wysokości kliknięcia z = ${fmt(ctx.z / 1000, 2)} m` : ''}. Wysokości od podstawy słupa, wartości charakterystyczne.</p>`;
    h += `<h4 class="lsec">Dodaj obciążenie – wybierz rodzaj</h4><div class="ltiles">${LTYPES.map(t => `<button type="button" class="ltile" data-lt="${t.id}" title="${esc(t.d)}">${ltIcon(t.id)}<span>${esc(t.n)}</span></button>`).join('')}</div>`;
    const lines = S.loads.items.map((it, i) => loadLineHTML(i, it)).join('');
    h += `<h4 class="lsec">Obciążenia słupa</h4><label class="chk sm lswrow"><input type="checkbox" id="lSw" ${S.loads.sw ? 'checked' : ''}><span><b>G₀</b> ciężar własny słupa${R && R.g ? ` – ${fmt(R.g.selfW, 2)} kN/m × ${fmt(R.g.L / 1000, 2)} m = ${fmt(R.g.selfW * R.g.L / 1e3, 1)} kN` : ''}${S.loads.sw ? '' : ' (pominięty)'}</span></label>
      <div class="llist">${lines || '<p class="lnone">Brak obciążeń – wybierz rodzaj obciążenia powyżej.</p>'}</div>`;
    if (STACK && S.above && S.above.length) h += `<p class="hint keep"><b>Z kondygnacji wyżej (w głowicy, charakterystyczne):</b> ${S.above.map(q => `${esc(q.name || CHAR_NAME[q.kind] || '')} ${fmt(q.N, 1)} kN <small>(${esc(q.from)})</small>`).join('; ')} – łączone z siłami pionowymi tej kondygnacji o tej samej nazwie i rodzaju.</p>`;
    h += `<div class="dbtn"><button class="btn" id="lGroups" title="Grupy obciążeń: obciążenia jednej grupy działają razem (jedno oddziaływanie)">Grupy obciążeń…${grpList().length ? ` (${grpList().length})` : ''}</button><span style="flex:1"></span><button class="btn pri" id="nClose">Zamknij</button></div></div>`;
    const keep = $('.dlg.lpop', m) ? $('.dlg.lpop', m).scrollTop : 0;
    m.innerHTML = h; m.style.display = 'flex';
    $('.dlg.lpop', m).scrollTop = keep;
    $$('.ltile', m).forEach(b => b.addEventListener('click', () => { const i = newLoad(b.dataset.lt, ctx); changed(false); loadPopup(i, { isNew: true, back: ctx }); }));
    $$('.lline', m).forEach(row => row.addEventListener('click', ev => { if (ev.target.closest('.del') || ev.target.closest('input')) return; loadPopup(+row.dataset.open, { back: ctx }); }));
    $$('[data-ldel]', m).forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); S.loads.items.splice(+b.dataset.ldel, 1); changed(false); draw(); }));
    $$('[data-lon]', m).forEach(cb => cb.addEventListener('change', ev => { ev.stopPropagation(); const it = S.loads.items[+cb.dataset.lon]; if (it) it.off = !cb.checked; changed(false); }));
    $('#lSw', m).onchange = e => { S.loads.sw = e.target.checked; changed(false); };
    $('#lGroups', m).onclick = () => groupsPopup(() => loadsListPopup(ctx));
    $('#nClose', m).onclick = closeModal;
  };
  popRedraw = draw;
  draw();
}
// okno jednego obciążenia: grupa i rodzaj, nazwa, wartości i położenie wg rodzaju obciążenia, podgląd geometrii na żywo
function loadPopup(i0, o) {
  o = o || {};
  const it = S.loads.items[i0]; if (!it) return;
  if (!E.LOAD_TYPES.includes(it.lt)) Object.assign(it, E.normItem(it));          // starszy projekt – rodzaj z zawartości
  const m = $('#modal');
  const back = () => { if (o.back) loadsListPopup(o.back); else closeModal(); };
  const draw = () => {
    const i = S.loads.items.indexOf(it); if (i < 0) { back(); return; }
    const lt = ltOf(it), ch = it.kind, g = it.grp ? grpById(it.grp) : null, dir = it.dir === 'z' ? 'z' : 'y', pl = PL(dir), Lm = S.geom.L;
    const inp = (fld, ph, cls, opt) => `<input class="txt ${cls || ''}" data-lf="${fld}"${opt ? ' data-opt="1"' : ''} value="${esc(showNum(it[fld] === undefined ? '' : it[fld]))}"${ph ? ` placeholder="${ph}"` : ''} spellcheck="false" autocomplete="off" inputmode="decimal">`;
    const row = (lab, body) => `<div class="lfr"><span class="lfl">${lab}</span><div class="lfv">${body}</div></div>`;
    let hc = '';
    const gsL = grpList().filter(q => grpFitsLt(q, lt));
    hc += row('Grupa obciążeń', `<select id="lfGrp"><option value="">— bez grupy – rodzaj wybierasz poniżej —</option>${gsL.map(q => `<option value="${esc(q.id)}" ${it.grp === q.id ? 'selected' : ''}>grupa ${esc(q.name)} – ${esc(chLabel(q.kind))}${['imp', 'snow', 'other'].includes(q.kind) ? ` (${esc(grpDesc(q))})` : ''} · ${grpMembers(q.id).length} obc.</option>`).join('')}<option value="__new">+ nowa grupa…</option></select><button type="button" class="btn sm" id="lfGrpM" title="Okno grup obciążeń: dodawanie, nazwy, rodzaj, przypisywanie obciążeń">Grupy…</button>`);
    if (g) hc += row('Rodzaj', `<span class="lfix"><b>${esc(chLabel(g.kind))}</b>${['imp', 'snow', 'other'].includes(g.kind) ? ` – ${esc(grpDesc(g))}` : ''}${g.kind !== 'perm' && g.pm ? ' · dwukierunkowe (±)' : ''} <span class="lx">(z grupy ${esc(g.name)} – zmiana w oknie „Grupy”)</span></span>`);
    else if (lt === 'T') hc += row('Rodzaj', `<span class="lfix">zmienne – temperatura (PN-EN 1991-1-5): ψ₀ = 0,6 · ψ₁ = 0,5 · ψ₂ = 0</span>`);
    else hc += row('Rodzaj', `<select id="lfChar">${CHARS.map(([v, l]) => `<option value="${v}" ${ch === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
    if (ch === 'imp' && !g) hc += row('Kategoria', `<select data-ls="cat">${['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(c => `<option value="${c}" ${it.cat === c ? 'selected' : ''}>${esc(E.PSI[c].name)}</option>`).join('')}</select>`);
    if (ch === 'snow' && !g) hc += row('Położenie', `<select data-ls="alt"><option value="low" ${it.alt !== 'high' ? 'selected' : ''}>H ≤ 1000 m n.p.m.</option><option value="high" ${it.alt === 'high' ? 'selected' : ''}>H > 1000 m n.p.m.</option></select>`);
    if (ch === 'other' && !g) hc += row('ψ₀ · ψ₁ · ψ₂', `${inp('p0', '', 'sm')}${inp('p1', '', 'sm')}${inp('p2', '', 'sm')}`);
    if (ch !== 'perm' && !g) hc += row('', `<label class="chk sm"><input type="checkbox" id="lfPm" ${it.pm ? 'checked' : ''}><span>obciążenie dwukierunkowe (±) – kombinacje z oboma znakami (np. wiatr)</span></label>`);
    const memTxt = g ? grpMembers(g.id).map(q => esc(q.it.name || '—')).join(', ') : '';
    if (g && g.kind === 'perm') hc += `<p class="hint lfh">Grupa <b>${esc(g.name)}</b> – obciążenia stałe: działają zawsze${g.sep ? '; <b>osobne źródło</b> – w SGN z γ<sub>G,sup</sub> albo γ<sub>G,inf</sub> niezależnie od pozostałych obciążeń stałych' : ' – razem z pozostałymi obciążeniami stałymi (G, jeden współczynnik γ<sub>G</sub>)'}. Członkowie: ${memTxt}.</p>`;
    else if (g) hc += `<p class="hint lfh">Grupa <b>${esc(g.name)}</b> (${esc(grpDesc(g))}): obciążenia grupy działają razem – jako jedno oddziaływanie zmienne (wszystkie albo żadne; jeden współczynnik – wiodące lub ψ₀)${g.pm ? '; dwukierunkowe – oba znaki' : ''}. Członkowie: ${memTxt}.</p>`;
    else if (ch === 'perm') hc += `<p class="hint lfh">Obciążenia stałe działają zawsze razem (G) – w kombinacjach γ<sub>G,sup</sub> albo γ<sub>G,inf</sub> dla całości (osobne źródło – grupa stała z opcją „osobne źródło”).</p>`;
    else { const ps = E.psiOf(Object.assign({}, it, { kind: ch })); hc += `<div class="lpsi">ψ₀ = ${psiF(ps.p0)} · ψ₁ = ${psiF(ps.p1)} · ψ₂ = ${psiF(ps.p2)} – obciążenie działa samodzielnie (osobne oddziaływanie)</div>`; }
    hc += row('Nazwa', `<input class="txt lname" data-ln="1" value="${esc(it.name)}" placeholder="nazwa" spellcheck="false" autocomplete="off">`);
    const dirSel = row('Płaszczyzna', `<select id="lfDir"><option value="y" ${dir === 'y' ? 'selected' : ''}>h – zginanie My (kierunek „+” osi y)</option><option value="z" ${dir === 'z' ? 'selected' : ''}>b – zginanie Mz (kierunek „+” osi z)</option></select>`);
    const zSel = (fld, lab) => { const top = it[fld] === '' || it[fld] === undefined || it[fld] === null; return row(lab, `<select data-zsel="${fld}"><option value="top" ${top ? 'selected' : ''}>w głowicy słupa</option><option value="z" ${!top ? 'selected' : ''}>na wysokości z od podstawy</option></select>${!top ? inp(fld, '', 'sm', true) + '<span class="u">m</span>' : ''}<span class="lx">L = ${fmt(Lm, 2)} m</span>`); };
    const rngRow = row('Od – do', `${inp('z1', '0', 'sm', true)}<span>÷</span>${inp('z2', 'L', 'sm', true)}<span class="u">m</span><span class="lx">od podstawy słupa, L = ${fmt(Lm, 2)} m (puste – cała wysokość)</span>`);
    let hv = '';
    if (lt === 'N') {
      hv += row('N<sub>k</sub>', `${inp('N', '0')}<span class="u">kN</span><span class="lx">ściskanie +</span>`);
      hv += row('Mimośród e<sub>h</sub> · e<sub>b</sub>', `${inp('eh', '0', 'sm')}<span>·</span>${inp('eb', '0', 'sm')}<span class="u">mm</span><span class="lx">e<sub>h</sub> – w płaszczyźnie h (M<sub>y</sub> = N·e<sub>h</sub>), e<sub>b</sub> – w płaszczyźnie b; + w kierunku „+”</span>`);
      hv += zSel('zN', 'Miejsce przyłożenia');
      hv += tribHTML(it);
    } else if (lt === 'H') {
      hv += dirSel + row('H<sub>k</sub>', `<input class="txt" data-lh="1" value="${esc(showNum(dir === 'z' ? it.Hb : it.Hh))}" placeholder="0" spellcheck="false" autocomplete="off" inputmode="decimal"><span class="u">kN</span><span class="lx">+ w kierunku „+” osi ${dir}</span>`) + zSel('zH', 'Miejsce przyłożenia');
    } else if (lt === 'q') {
      hv += dirSel + row('q<sub>k</sub>', `${inp('q1', '0')}<span class="u">kN/m</span><span class="lx">równomierne, + w kierunku „+” osi ${dir}</span>`) + rngRow;
    } else if (lt === 'tr') {
      hv += dirSel + row('q<sub>k,1</sub> → q<sub>k,2</sub>', `${inp('q1', '0')}<span>→</span>${inp('q2', '0')}<span class="u">kN/m</span><span class="lx">q₁ na dole, q₂ u góry odcinka od – do; + w kierunku „+” osi ${dir}</span>`) + rngRow;
    } else if (lt === 'tri') {
      hv += dirSel + row('Trójkąt', `<select id="lfTri">${[['down', '◣ malejący ku górze – q max na dole odcinka (np. parcie wody)'], ['up', '◤ rosnący ku górze – q max u góry odcinka'], ['mid', '◀ symetryczny – wierzchołek w środku odcinka od – do'], ['apex', '◁ z wierzchołkiem na zadanej wysokości z_w']].map(([v, l]) => `<option value="${v}" ${it.tri === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
      hv += row('q<sub>k,max</sub>', `${inp('qm', '0')}<span class="u">kN/m</span><span class="lx">wartość w wierzchołku; + w kierunku „+” osi ${dir}</span>`) + rngRow;
      if (it.tri === 'apex') hv += row('Wierzchołek z<sub>w</sub>', `${inp('zw', 'środek', 'sm', true)}<span class="u">m</span><span class="lx">od podstawy słupa (L = ${fmt(Lm, 2)} m)</span>`);
    } else if (lt === 'M') {
      hv += dirSel + row('M<sub>k</sub>', `${inp('C', '0')}<span class="u">kNm</span><span class="lx">znak jak moment M<sub>${dir}</sub> &gt; 0 (rozciągana krawędź „−”)</span>`) + zSel('zC', 'Miejsce przyłożenia');
    } else if (lt === 'T') {
      const gd = R && R.g ? R.g.dir[dir] : null, dep = gd ? gd.depth : (dir === 'y' ? S.geom.h : S.geom.b);
      hv += dirSel + row('ΔT', `${inp('dT', '0')}<span class="u">K</span><span class="lx">różnica temperatur boków przekroju w płaszczyźnie ${pl} (+ strona „+” cieplejsza)</span>`);
      hv += `<p class="hint lfh">Krzywizna wymuszona κ = α<sub>T</sub>·ΔT/h = 1·10⁻⁵ · ${fmt(+it.dT || 0, 1)} / ${fmt(dep, 0)} mm = ${fmt(1e-5 * (+it.dT || 0) / dep * 1e6, 3)}·10⁻⁶ 1/mm (α<sub>T</sub> wg PN-EN 1992-1-1, 3.1.3(5)). Momenty powstają tylko w słupie statycznie niewyznaczalnym w tej płaszczyźnie (utwierdzenie u dołu i podparcie lub utwierdzenie u góry; sztywność E<sub>cm</sub>·I<sub>c</sub> – przekrój niezarysowany, bezpiecznie); słup wspornikowy lub przegubowy tylko się wygina. Równomierna zmiana temperatury – bez wpływu na momenty.</p>`;
    } else {
      hv += row('N<sub>k</sub>', `${inp('N', '0')}<span class="u">kN</span><span class="lx">ściskanie +</span>`);
      hv += row('Mimośród e<sub>h</sub> · e<sub>b</sub>', `${inp('eh', '0', 'sm')}<span>·</span>${inp('eb', '0', 'sm')}<span class="u">mm</span>`);
      hv += zSel('zN', 'Siła N – miejsce');
      hv += row('M<sub>y</sub> głowica · podstawa', `${inp('Myt', '0', 'sm')}<span>·</span>${inp('Myb', '0', 'sm')}<span class="u">kNm</span><span class="lx">płaszczyzna h; M &gt; 0 – rozciągana krawędź „−”</span>`);
      hv += row('M<sub>z</sub> głowica · podstawa', `${inp('Mzt', '0', 'sm')}<span>·</span>${inp('Mzb', '0', 'sm')}<span class="u">kNm</span><span class="lx">płaszczyzna b</span>`);
      hv += row('H<sub>h</sub> · H<sub>b</sub>', `${inp('Hh', '0', 'sm')}<span>·</span>${inp('Hb', '0', 'sm')}<span class="u">kN</span><span class="lx">siły skupione poziome</span>`) + zSel('zH', 'Siły H – miejsce');
      hv += row('q<sub>h</sub> · q<sub>b</sub>', `${inp('qh', '0', 'sm')}<span>·</span>${inp('qb', '0', 'sm')}<span class="u">kN/m</span><span class="lx">na całej wysokości</span>`);
      hv += tribHTML(it);
    }
    const col = KCOL(ch);
    m.innerHTML = `<div class="dlg fpop lpop lform" style="border-top:4px solid ${col}"><h3><span class="lid">${idOf(i)}</span> ${ltIcon(lt, true)} ${esc(LT[lt].n)} – ${esc(colName())}</h3>
      <p class="hint">${esc(LT[lt].d)}. Wysokości mierzone od podstawy słupa (L = ${fmt(Lm, 2)} m). Wartości charakterystyczne.</p>
      <div class="lfsec"><div class="lfh4">1. Grupa i rodzaj</div>${hc}</div>
      <div class="lfsec"><div class="lfh4">2. Wartości i położenie</div><div class="lfprev" id="lfPrev" title="Podgląd geometrii obciążenia – odświeżany podczas wpisywania">${loadPreviewSVG(it)}</div>${hv}</div>
      <div class="dbtn"><button class="btn dng" id="lfDel">Usuń</button><label class="chk sm" title="Odznaczone – obciążenie pomijane w obliczeniach i na wykresach"><input type="checkbox" id="lfOn" ${it.off ? '' : 'checked'}><span>uwzględniaj</span></label><span style="flex:1"></span>${o.isNew ? '<button class="btn" id="lfCancel">Anuluj</button>' : ''}<button class="btn pri" id="nClose">${o.isNew ? 'Dodaj' : o.back ? 'OK' : 'Zamknij'}</button></div></div>`;
    m.style.display = 'flex';
    const upd = () => { const pv = $('#lfPrev', m); if (pv) pv.innerHTML = loadPreviewSVG(it); };
    $$('[data-lf]', m).forEach(el => el.addEventListener('input', () => {
      const f = el.dataset.lf, raw = el.value.trim();
      if (raw === '' && el.dataset.opt) { it[f] = ''; el.classList.remove('bad'); changed(false); upd(); return; }
      const v = raw === '' ? 0 : parseNum(raw);
      const bad = v === null || (/^p[012]$/.test(f) && (v < 0 || v > 1)) || (/^z/.test(f) && (v < 0 || v > Lm + 1e-9));
      el.classList.toggle('bad', !!bad); if (bad) return;
      it[f] = v; changed(false); upd();
    }));
    const hI = $('[data-lh]', m); if (hI) hI.addEventListener('input', () => { const raw = hI.value.trim(), v = raw === '' ? 0 : parseNum(raw); hI.classList.toggle('bad', v === null); if (v === null) return; if (dir === 'z') { it.Hb = v; it.Hh = 0; } else { it.Hh = v; it.Hb = 0; } changed(false); upd(); });
    const nI = $('[data-ln]', m); if (nI) nI.addEventListener('input', () => { it.name = nI.value; changed(false); });
    $$('[data-ls]', m).forEach(sl => sl.addEventListener('change', () => { it[sl.dataset.ls] = sl.value; changed(false); draw(); }));
    const cs = $('#lfChar', m); if (cs) cs.onchange = () => { setChar(it, cs.value); changed(false); draw(); };
    const pmC = $('#lfPm', m); if (pmC) pmC.onchange = () => { it.pm = pmC.checked; changed(false); upd(); };
    const ds = $('#lfDir', m); if (ds) ds.onchange = () => { const nd = ds.value; if (lt === 'H') { const v = +(dir === 'z' ? it.Hb : it.Hh) || 0; it.Hh = nd === 'y' ? v : 0; it.Hb = nd === 'z' ? v : 0; } it.dir = nd; changed(false); draw(); };
    $$('[data-zsel]', m).forEach(sl => sl.addEventListener('change', () => { const f = sl.dataset.zsel; it[f] = sl.value === 'top' ? '' : +(o.back && o.back.z !== undefined && o.back.z !== null && o.back.z < Lm * 1000 - 100 ? o.back.z / 1000 : Lm / 2).toFixed(2); changed(false); draw(); }));
    const tq = $('#lfTri', m); if (tq) tq.onchange = () => { it.tri = tq.value; if (it.tri === 'apex' && (it.zw === '' || it.zw === undefined)) { const a = it.z1 === '' ? 0 : +it.z1, b = it.z2 === '' ? Lm : +it.z2; it.zw = +((a + b) / 2).toFixed(2); } changed(false); draw(); };
    const gs = $('#lfGrp', m); if (gs) gs.onchange = () => { const v = gs.value; if (v === '__new') { const ng = grpNew(it); it.grp = ng.id; toast(`Utworzono grupę „${ng.name}” – nazwę i rodzaj zmienisz w oknie „Grupy obciążeń”.`, 4500); } else it.grp = v; grpSyncItem(it); changed(false); draw(); };
    const gm = $('#lfGrpM', m); if (gm) gm.onclick = () => groupsPopup(() => { const k = S.loads.items.indexOf(it); if (k >= 0) loadPopup(k, o); else back(); });
    $('#lfOn', m).onchange = e => { it.off = !e.target.checked; changed(false); draw(); };
    $('#lfDel', m).onclick = () => { const k = S.loads.items.indexOf(it); if (k >= 0) S.loads.items.splice(k, 1); changed(false); back(); };
    const cc = $('#lfCancel', m); if (cc) cc.onclick = () => { const k = S.loads.items.indexOf(it); if (k >= 0) S.loads.items.splice(k, 1); changed(false); back(); };
    // „Dodaj” – obciążenie dodane, okno zamykane; „OK” (z listy obciążeń) – powrót do listy; „Zamknij” – zamknięcie
    $('#nClose', m).onclick = () => { if (o.isNew) { closeModal(); toast(`Dodano: ${it.name || LT[lt].n}.`, 1800); } else back(); };
    bindTrib(m, it, draw);
  };
  popRedraw = null;
  draw();
}
// podgląd geometrii obciążenia (okno obciążenia): słup z podporami w płaszczyźnie obciążenia, obciążenie w skali, wartości i łańcuch wymiarów
function loadPreviewSVG(it0) {
  let it; try { it = E.normItem(JSON.parse(JSON.stringify(it0))); } catch (e) { it = it0; }
  const W = 640, H = 236, Lmm = S.geom.L * 1000, yT = 30, yB = 206, cx = 300, cw = 20, lt = ltOf(it), col = KCOL(it.kind);
  const dir = lt === 'N' ? (Math.abs(+it.eb || 0) > Math.abs(+it.eh || 0) ? 'z' : 'y') : lt === 'F' ? 'y' : (it.dir === 'z' ? 'z' : 'y');
  const sch = (S.buck[dir] || S.buck.y).sch, Y = z => yB - Math.max(0, Math.min(1, z / Lmm)) * (yB - yT), f2 = v => fmt(v, 2);
  const T = (x, y, t, o) => Dw.tx(x, y, t, Object.assign({ fs: 11, c: col, w: 600 }, o || {}));
  const zOf = v => v === '' || v === undefined || v === null || !isFinite(+v) ? null : Math.max(0, Math.min(Lmm, +v * 1000));
  const xl = cx - cw / 2, xr = cx + cw / 2, ink = '#1b2230', gnd = '#5d6778';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMid meet" class="lprevsvg"><rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`;
  s += Dw.tx(10, 16, `Płaszczyzna ${PL(dir)} – ${(E.SCH[sch] || { name: '' }).name.replace(/ \(.*\)/, '')}`, { fs: 11, a: 'start', c: '#3d4656', w: 600 });
  // słup (temperatura – boki ciepły / zimny)
  if (lt === 'T') { const hot = (+it.dT || 0) >= 0; s += `<rect x="${xl}" y="${yT}" width="${cw / 2}" height="${yB - yT}" fill="${hot ? '#f3c4c6' : '#c9d9f3'}"/><rect x="${cx}" y="${yT}" width="${cw / 2}" height="${yB - yT}" fill="${hot ? '#c9d9f3' : '#f3c4c6'}"/><rect x="${xl}" y="${yT}" width="${cw}" height="${yB - yT}" fill="none" stroke="#7b8494" stroke-width="1.2"/>`; }
  else s += `<rect x="${xl}" y="${yT}" width="${cw}" height="${yB - yT}" fill="#e9ecf1" stroke="#7b8494" stroke-width="1.2"/>`;
  // podpory: podstawa – utwierdzenie (kreskowanie) lub przegub; głowica – wg schematu
  const hatch = (y, up) => { let p = `<line x1="${cx - 24}" y1="${y}" x2="${cx + 24}" y2="${y}" stroke="${ink}" stroke-width="1.6"/>`; for (let k = 0; k <= 6; k++) { const x = cx - 24 + k * 8; p += `<line x1="${x}" y1="${y}" x2="${x - 6}" y2="${y + (up ? -6 : 6)}" stroke="${gnd}" stroke-width="0.9"/>`; } return p; };
  if (sch === 'pp') s += `<path d="M${cx},${yB} l-9,13 h18 z" fill="#fff" stroke="${ink}" stroke-width="1.3"/>` + hatch(yB + 13, false); else s += hatch(yB, false);
  if (sch === 'pp' || sch === 'fp') s += `<path d="M${cx},${yT} l-9,-13 h18 z" fill="#fff" stroke="${ink}" stroke-width="1.3"/>` + hatch(yT - 13, true);
  else if (sch === 'ff') s += hatch(yT, true);
  else if (sch === 'ffs') s += `<circle cx="${cx - 10}" cy="${yT - 4}" r="3.5" fill="#fff" stroke="${ink}"/><circle cx="${cx + 10}" cy="${yT - 4}" r="3.5" fill="#fff" stroke="${ink}"/>` + hatch(yT - 8, true);
  const marks = [0, Lmm];
  const arrH = (z, v, lab) => { const y = Y(z), sg = v >= 0 ? 1 : -1, xa = sg > 0 ? xl - 2 : xr + 2; marks.push(z); return `<g stroke="${col}" fill="${col}"><line x1="${xa - sg * 60}" y1="${y}" x2="${xa - sg * 8}" y2="${y}" stroke-width="1.8"/><path d="M${xa},${y} l${-sg * 9},-4.5 v9 z"/></g>` + T(xa - sg * 64, y + 4, lab, { a: sg > 0 ? 'end' : 'start' }); };
  const arcM = (z, v, lab) => { const y = Y(z), r = 15, x0 = cx - 4, ye = v >= 0 ? y + r : y - r; marks.push(z); return `<path d="M${x0},${y - r} A${r},${r} 0 0,0 ${x0},${y + r}" fill="none" stroke="${col}" stroke-width="1.7"/><path d="M${x0 + 2},${ye} l-8,-4 v8 z" fill="${col}"/><circle cx="${cx}" cy="${y}" r="2.4" fill="${col}"/>` + T(x0 - r - 6, y + 4, lab, { a: 'end' }); };
  if (lt === 'N' || lt === 'F') {
    const z = zOf(it.zN), e = +(dir === 'y' ? it.eh : it.eb) || 0, e2 = +(dir === 'y' ? it.eb : it.eh) || 0, N = +it.N || 0;
    if (N) {
      if (z === null) { const x = cx + Math.max(-cw / 2, Math.min(cw / 2, e / 40)); s += `<g stroke="${col}" fill="${col}"><line x1="${x}" y1="${yT - 26}" x2="${x}" y2="${yT - 8}" stroke-width="2"/><path d="M${x - 5},${yT - 9} l5,9 l5,-9 z"/></g>` + T(x - 34, yT - 16, `N_k = ${fmt(N, 1)} kN`, { a: 'end' }) + (e || e2 ? T(x + 34, yT - 16, `e_${PL(dir)} = ${fmt(e, 0)} mm${e2 ? `, e_${PL(dir === 'y' ? 'z' : 'y')} = ${fmt(e2, 0)} mm` : ''}`, { a: 'start', w: 400 }) : ''); }
      else { const y = Y(z), sg = e >= 0 ? 1 : -1, xb = sg > 0 ? xr : xl; marks.push(z); s += `<path d="M${xb},${y} h${sg * 22} v9 h${-sg * 22} z" fill="#e9ecf1" stroke="#7b8494"/><g stroke="${col}" fill="${col}"><line x1="${xb + sg * 14}" y1="${y - 30}" x2="${xb + sg * 14}" y2="${y - 7}" stroke-width="2"/><path d="M${xb + sg * 14 - 5},${y - 8} l5,8 l5,-8 z"/></g>` + T(xb + sg * 26, y - 16, `N_k = ${fmt(N, 1)} kN${e ? `, e = ${fmt(e, 0)} mm (M = ${fmt(N * e / 1000, 1)} kNm)` : ''}`, { a: sg > 0 ? 'start' : 'end' }); }
    }
  }
  if (lt === 'F') {
    const pM = (v, z, k) => v ? arcM(z, v, `M_y,${k} = ${f2(v)} kNm`) : '';
    s += pM(+it.Myt || 0, Lmm - 16, 'gł') + pM(+it.Myb || 0, 16, 'p');
    if (+it.Hh) s += arrH(zOf(it.zH) === null ? Lmm : zOf(it.zH), +it.Hh, `H_h = ${f2(+it.Hh)} kN`);
    if (+it.qh) { const sg = it.qh > 0 ? 1 : -1, xa = sg > 0 ? xl - 2 : xr + 2; let q = ''; for (let k = 1; k < 9; k++) { const y = Y(k * Lmm / 9); q += `<line x1="${xa - sg * 30}" y1="${y}" x2="${xa - sg * 6}" y2="${y}"/><path d="M${xa},${y} l${-sg * 6},-3 v6 z"/>`; } s += `<g stroke="${col}" fill="${col}" stroke-width="1.2">${q}<line x1="${xa - sg * 30}" y1="${Y(Lmm)}" x2="${xa - sg * 30}" y2="${Y(0)}"/></g>` + T(xa - sg * 34, Y(Lmm / 2), `q_h = ${f2(+it.qh)} kN/m`, { a: sg > 0 ? 'end' : 'start' }); }
    const zb = [+it.Mzt || +it.Mzb ? `M_z = ${f2(+it.Mzt || 0)} / ${f2(+it.Mzb || 0)} kNm` : '', +it.Hb ? `H_b = ${f2(+it.Hb)} kN` : '', +it.qb ? `q_b = ${f2(+it.qb)} kN/m` : ''].filter(Boolean).join(', ');
    if (zb) s += T(10, H - 8, `płaszczyzna b: ${zb}`, { a: 'start', fs: 10.5, w: 500 });
  }
  if (lt === 'H') { const v = +(dir === 'z' ? it.Hb : it.Hh) || 0, z = zOf(it.zH); if (v) s += arrH(z === null ? Lmm : z, v, `H_k = ${it.pm ? '±' : ''}${f2(v)} kN`); }
  if (lt === 'M') { const v = +it.C || 0, z = zOf(it.zC); if (v) s += arcM(z === null ? Lmm : z, v, `M_k = ${it.pm ? '±' : ''}${f2(v)} kNm`); }
  if (lt === 'q' || lt === 'tr' || lt === 'tri') {
    const pr = E.profOf(it, Lmm);
    if (pr.length >= 2) {
      const qmx = Math.max(1e-9, ...pr.map(p => Math.abs(p[1]))), sc = 70 / qmx, sgAll = pr.reduce((a, p) => a + p[1], 0) >= 0 ? 1 : -1, xf = sgAll > 0 ? xl - 2 : xr + 2;
      const X = q => xf - sgAll * Math.abs(q) * sc, qAt = z => { for (let k = 0; k < pr.length - 1; k++) { const [za, qa] = pr[k], [zb, qb] = pr[k + 1]; if (z >= za - 1e-6 && z <= zb + 1e-6 && zb > za) return qa + (qb - qa) * (z - za) / (zb - za); } return 0; };
      s += `<path d="M${xf},${Y(pr[0][0])} ${pr.map(p => `L${X(p[1]).toFixed(1)},${Y(p[0]).toFixed(1)}`).join(' ')} L${xf},${Y(pr[pr.length - 1][0])} Z" fill="${col}" fill-opacity="0.13" stroke="${col}" stroke-width="1.2"/>`;
      const za = pr[0][0], zb = pr[pr.length - 1][0], nA = Math.max(3, Math.round((Y(za) - Y(zb)) / 16));
      let ar = ''; for (let k = 0; k <= nA; k++) { const z = za + (zb - za) * k / nA, q = qAt(z), y = Y(z); if (Math.abs(q) * sc < 7) continue; ar += `<line x1="${X(q).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(xf - sgAll * 6).toFixed(1)}" y2="${y.toFixed(1)}"/><path d="M${xf},${y.toFixed(1)} l${-sgAll * 6},-3 v6 z"/>`; }
      s += `<g stroke="${col}" fill="${col}" stroke-width="1.1">${ar}</g>`;
      const pm = it.pm ? '±' : '';
      pr.forEach((p, k) => { if (Math.abs(p[1]) < 1e-9 && pr.length > 2 && (k === 0 || k === pr.length - 1)) return; if (k > 0 && k < pr.length - 1 && pr.length === 2) return; const dup = pr.findIndex(q => Math.abs(q[1] - p[1]) < 1e-9 && Math.abs(q[0] - p[0]) < 1) !== k; if (dup) return; if (lt === 'q' && k > 0) return; s += T(X(p[1]) - sgAll * 5, Math.max(yT + 4, Math.min(yB, Y(p[0]) + (k === 0 ? -4 : 12))), `${lt === 'q' ? 'q_k' : 'q'} = ${pm}${f2(p[1])} kN/m`, { a: sgAll > 0 ? 'end' : 'start', fs: 10.5 }); });
      marks.push(za, zb); if (pr.length === 3) marks.push(pr[1][0]);
    }
  }
  if (lt === 'T') s += T(cx - cw / 2 - 10, (yT + yB) / 2, `ΔT = ${fmt(+it.dT || 0, 1)} K`, { a: 'end' }) + T(cx + cw / 2 + 10, (yT + yB) / 2 + 16, `κ = α_T·ΔT/h`, { a: 'start', fs: 10, w: 400, c: '#3d4656' });
  // łańcuch wymiarów (wysokości od podstawy)
  const xd = cx + 150, mk = Array.from(new Set(marks.map(z => Math.round(z)))).sort((a, b) => a - b);
  s += `<line x1="${xd}" y1="${Y(0)}" x2="${xd}" y2="${Y(Lmm)}" stroke="#5d6778" stroke-width="0.9"/>`;
  mk.forEach(z => { s += `<line x1="${xd - 5}" y1="${Y(z) + 5}" x2="${xd + 5}" y2="${Y(z) - 5}" stroke="#5d6778" stroke-width="0.9"/><line x1="${cx + cw / 2 + 4}" y1="${Y(z)}" x2="${xd + 3}" y2="${Y(z)}" stroke="#c4cad4" stroke-width="0.6" stroke-dasharray="2 3"/>`; });
  for (let k = 0; k < mk.length - 1; k++) { const a = mk[k], b = mk[k + 1]; if (Y(a) - Y(b) < 11) continue; s += Dw.tx(xd + 8, (Y(a) + Y(b)) / 2 + 4, f2((b - a) / 1000), { fs: 10.5, a: 'start', c: '#3d4656' }); }
  s += Dw.tx(xd + 60, Y(Lmm / 2) + 4, `słup: L = ${f2(Lmm / 1000)} m`, { fs: 10.5, a: 'start', c: '#3d4656' });
  return s + '</svg>';
}
// okno grup obciążeń: nazwa, rodzaj (kategoria, ψ), osobne źródło / dwukierunkowe, członkowie, przypisywanie obciążeń
function groupsPopup(onClose) {
  const m = $('#modal');
  const draw = () => {
    const gl = grpList(), cand = S.loads.items.map((it, i) => ({ i, it }));
    let h = `<div class="dlg fpop grppop"><h3>Grupy obciążeń</h3>${exDetails(`<b>Rodzaj obciążenia wynika z grupy</b> – obciążenie przypisane do grupy przyjmuje jej rodzaj (stałe / zmienne z kategorią i ψ). Grupa <b>zmienna</b>: obciążenia działają razem – jako jedno oddziaływanie (jak grupa „EWENTUALNIE” w programach do obliczeń ram): wszystkie albo żadne, z jednym współczynnikiem (wiodące γ<sub>Q</sub> albo γ<sub>Q</sub>·ψ₀); „dwukierunkowe (±)” – grupa działa z oboma znakami (np. wiatr z dwóch stron). Grupa <b>stała</b>: obciążenia działają zawsze; „osobne źródło” – w kombinacjach SGN grupa z γ<sub>G,sup</sub> albo γ<sub>G,inf</sub> niezależnie od pozostałych obciążeń stałych (PN-EN 1990, tabl. A1.2(B), uwaga 3). Obciążenia bez grupy: stałe – razem (G), zmienne – każde osobno.`)}`;
    if (!gl.length) h += `<p class="lnone">Brak grup – dodaj grupę przyciskiem „+ nowa grupa”, nazwij ją i przypisz do niej obciążenia (lista „Przypisz obciążenia” w karcie grupy albo pole „Grupa obciążeń” w oknie obciążenia).</p>`;
    else {
      h += `<div class="gsum"><div class="lfh4">Wykaz grup (${gl.length})</div><table class="gtab"><thead><tr><th>Grupa</th><th>Rodzaj</th><th>ψ₀ · ψ₁ · ψ₂</th><th>Źródło / znak</th><th>Obciążenia</th></tr></thead><tbody>${gl.map(g => { const mem = grpMembers(g.id), ps = g.kind === 'perm' ? null : E.psiOf(g);
        return `<tr data-gjump="${esc(g.id)}" title="Przejdź do karty grupy"><td><span class="lid" style="border-color:${KCOL(g.kind)}">${esc(g.name || '?')}</span></td><td>${esc(g.kind === 'perm' ? 'stałe (G)' : grpDesc(g))}</td><td>${ps ? `${psiF(ps.p0)} · ${psiF(ps.p1)} · ${psiF(ps.p2)}` : '—'}</td><td>${g.kind === 'perm' ? (g.sep ? 'osobne źródło γ<sub>G</sub>' : '—') : g.pm ? 'dwukierunkowe ±' : 'jeden znak'}</td><td>${mem.length ? mem.map(q => `${esc(idOf(q.i))}${q.it.name ? ' ' + esc(q.it.name) : ''}`).join(', ') : '<span class="lnone">brak</span>'}</td></tr>`; }).join('')}</tbody></table></div>`;
      const free = cand.filter(q => !q.it.grp);
      if (free.length) h += `<p class="hint">Obciążenia bez grupy (stałe – w G, zmienne – osobno): ${free.map(q => `${esc(idOf(q.i))}${q.it.name ? ' ' + esc(q.it.name) : ''}`).join(', ')}.</p>`;
    }
    const kinds = [['perm', 'stałe (G)'], ['imp', 'zmienne – użytkowe'], ['snow', 'zmienne – śnieg'], ['wind', 'zmienne – wiatr'], ['temp', 'zmienne – temperatura'], ['other', 'zmienne – inne (ψ podane)']];
    gl.forEach(g => {
      const mem = grpMembers(g.id), id = esc(g.id);
      h += `<div class="grow" data-gcard="${id}" style="border-left-color:${KCOL(g.kind)}"><div class="lrow"><span class="lid">${esc(g.name || '?')}</span><input class="txt lname" data-gf="${id}.name" value="${esc(g.name)}" placeholder="nazwa grupy" spellcheck="false" autocomplete="off"><button class="del" data-gdel="${id}" title="Usuń grupę (obciążenia pozostają, bez grupy)">×</button></div>
        <div class="lrow"><select data-gf="${id}.kind"${mem.length ? ' title="Zmiana rodzaju zmienia rodzaj wszystkich obciążeń grupy"' : ''}>${kinds.map(([v, l]) => `<option value="${v}" ${g.kind === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`
        + (g.kind === 'imp' ? `<select data-gf="${id}.cat">${['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(c => `<option value="${c}" ${g.cat === c ? 'selected' : ''}>${esc(E.PSI[c].name)}</option>`).join('')}</select>` : '')
        + (g.kind === 'snow' ? `<select data-gf="${id}.alt"><option value="low" ${g.alt !== 'high' ? 'selected' : ''}>H ≤ 1000 m n.p.m.</option><option value="high" ${g.alt === 'high' ? 'selected' : ''}>H > 1000 m n.p.m.</option></select>` : '')
        + (g.kind === 'other' ? ['p0', 'p1', 'p2'].map((q, j) => `<span>ψ${'₀₁₂'[j]}</span><input class="txt sm" data-gf="${id}.${q}" value="${esc(showNum(g[q]))}" autocomplete="off">`).join('') : '') + `</div>`
        + (g.kind === 'perm' ? `<div class="lrow flags"><label class="chk sm" title="PN-EN 1990, tabl. A1.2(B), uwaga 3: wartości charakterystyczne wszystkich oddziaływań stałych z jednego źródła mnoży się przez γ_G,sup, gdy całkowity efekt jest niekorzystny, albo przez γ_G,inf, gdy korzystny. Zaznaczone: obciążenia tej grupy to osobne źródło – w kombinacjach SGN z γ_G,sup albo γ_G,inf niezależnie od pozostałych obciążeń stałych (np. obciążenie odciążające słup). Niezaznaczone: razem z pozostałymi obciążeniami stałymi (G)."><input type="checkbox" data-gfc="${id}.sep" ${g.sep ? 'checked' : ''}><span>osobne źródło (γ<sub>G,sup</sub> / γ<sub>G,inf</sub> niezależnie od pozostałych obciążeń stałych)</span></label></div>` : '')
        + (g.kind !== 'perm' ? `<div class="lrow flags"><label class="chk sm" title="Grupa działa z oboma znakami (np. wiatr z dwóch stron) – kombinacje z +1 i −1"><input type="checkbox" data-gfc="${id}.pm" ${g.pm ? 'checked' : ''}><span>dwukierunkowe (±)</span></label>${g.kind !== 'other' ? `<span class="lpsi">${(() => { const ps = E.psiOf(g); return `ψ₀ = ${psiF(ps.p0)} · ψ₁ = ${psiF(ps.p1)} · ψ₂ = ${psiF(ps.p2)}`; })()}</span>` : ''}</div>` : '')
        + `<div class="gmem">W grupie: ${mem.length ? mem.map(q => `<button type="button" class="lnk" data-gopen="${q.i}" title="Otwórz okno obciążenia">${esc(idOf(q.i))} ${esc(q.it.name || '—')}</button>`).join(' · ') : '<span class="lnone">brak obciążeń</span>'}</div>`
        + (() => { const cs = cand.filter(q => grpFitsLt(g, ltOf(q.it)));
          if (!cs.length) return `<div class="gas"><span class="lnone">Brak obciążeń, które można przypisać do tej grupy${g.kind === 'temp' ? ' (tylko temperatura)' : ''} – dodaj je w oknie „Obciążenia”.</span></div>`;
          return `<details class="gas"${mem.length ? '' : ' open'}><summary>Przypisz obciążenia (zaznaczone – w grupie ${esc(g.name || '?')}; rodzaj obciążenia zmieni się na: ${esc(chLabel(g.kind))})</summary>${cs.map(q => { const lt = ltOf(q.it), og = q.it.grp && q.it.grp !== g.id ? grpById(q.it.grp) : null;
            return `<label class="chk sm gas1"><input type="checkbox" data-gas="${id}|${q.i}" ${q.it.grp === g.id ? 'checked' : ''}><span>${ltIcon(lt, true)} <b>${esc(idOf(q.i))}</b> ${esc(q.it.name || LT[lt].n)} – ${loadValTxt(q.it)}${og ? ` <span class="gin">(teraz w gr. ${esc(og.name)})</span>` : !q.it.grp && q.it.kind !== g.kind ? ` <span class="gin">(teraz: ${esc(CHAR_NAME[q.it.kind] || '')})</span>` : ''}</span></label>`; }).join('')}</details>`; })()
        + `</div>`;
    });
    h += `<div class="dbtn"><button class="btn" id="gAdd">+ nowa grupa</button><span style="flex:1"></span><button class="btn pri" id="gClose">${onClose ? 'Wróć' : 'Zamknij'}</button></div></div>`;
    m.innerHTML = h; m.style.display = 'flex';
    const resync = g => grpMembers(g.id).forEach(q => grpSyncItem(q.it));
    $$('[data-gf]', m).forEach(el => { const [gid, f] = el.dataset.gf.split('.'), g = grpById(gid); if (!g) return;
      if (el.tagName === 'SELECT') el.addEventListener('change', () => { g[f] = el.value; if (f === 'kind') { g.sep = false; g.pm = g.kind === 'wind'; } resync(g); changed(false); draw(); });
      else el.addEventListener('input', () => { if (f === 'name') { g.name = el.value; $$(`[data-gcard="${gid}"] .lid, [data-gjump="${gid}"] .lid`, m).forEach(l => { l.textContent = g.name || '?'; }); changed(false); return; } const v = parseNum(el.value); const bad = v === null || v < 0 || v > 1; el.classList.toggle('bad', bad); if (bad) return; g[f] = v; resync(g); changed(false); }); });
    $$('[data-gfc]', m).forEach(el => { const [gid, f] = el.dataset.gfc.split('.'), g = grpById(gid); if (!g) return; el.addEventListener('change', () => { g[f] = el.checked; resync(g); changed(false); draw(); }); });
    $$('[data-gdel]', m).forEach(b => b.addEventListener('click', () => { const gid = b.dataset.gdel; grpMembers(gid).forEach(q => { q.it.grp = ''; }); S.loads.groups = grpList().filter(g => g.id !== gid); changed(false); draw(); }));
    $$('[data-gopen]', m).forEach(b => b.addEventListener('click', () => loadPopup(+b.dataset.gopen, {})));
    $$('[data-gas]', m).forEach(el => el.addEventListener('change', () => { const [gid, ii] = el.dataset.gas.split('|'), it = S.loads.items[+ii]; if (!it) return;
      if (el.checked) { it.grp = gid; grpSyncItem(it); } else if (it.grp === gid) it.grp = '';
      changed(false); draw(); }));
    $$('[data-gjump]', m).forEach(tr => tr.addEventListener('click', () => { const c = m.querySelector(`[data-gcard="${tr.dataset.gjump}"]`); if (c) { c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 900); } }));
    $('#gAdd', m).onclick = () => { grpNew({ kind: 'imp' }); changed(false); draw(); };
    $('#gClose', m).onclick = () => { if (onClose) onClose(); else closeModal(); };
  };
  popRedraw = null;
  draw();
}
U.groupsPopup = () => groupsPopup();
// zbieranie obciążenia z pola (PN-EN 1991-1-1): N = w·A·n (·α_n dla obciążeń użytkowych kat. A–D, 6.3.1.2(11))
const QK = { A: 2.0, B: 3.0, C: 5.0, D: 5.0, E: 7.5, F: 2.5, G: 5.0, H: 0.4 };
function tribOf(it) {
  const t = Object.assign({ A: 0, n: 1, w: '', an: true }, it.trib || {});
  const wDef = it.kind === 'imp' ? QK[it.cat] || 3.0 : it.kind === 'snow' ? 1.2 : it.kind === 'perm' ? 6.0 : 0;
  const w = t.w === '' || t.w === undefined ? wDef : +t.w, n = Math.max(1, Math.round(+t.n || 1));
  const p0 = it.kind === 'imp' && E.psiOf ? E.psiOf(it).p0 : 0, anOk = it.kind === 'imp' && /^[ABCD]$/.test(it.cat) && n > 2;
  const an = anOk && t.an ? Math.min(1, (2 + (n - 2) * p0) / n) : 1;
  return { A: +t.A || 0, n, w, wDef, an, anOk, useAn: !!t.an, N: (+t.A || 0) * w * n * an };
}
function tribHTML(it) {
  if (it.kind === 'wind') return '';
  const q = tribOf(it), open = !!(it.trib && it.trib.open);
  return `<details class="exh trib" ${open ? 'open' : ''}><summary>Zbieranie obciążenia z pola (pole × obciążenie × kondygnacje)</summary><div class="fields">
    <div class="row"><label>Pole zbierania A (z jednej kondygnacji)</label><input class="txt n" data-tb="A" value="${esc(showNum(q.A || ''))}" placeholder="np. 30" inputmode="decimal"><span class="unit">m²</span></div>
    <div class="row"><label>${it.kind === 'imp' ? `Obciążenie q<sub>k</sub> (kat. ${esc(it.cat)}: do ${fmt(q.wDef, 1)} kN/m²)` : it.kind === 'snow' ? 'Obciążenie śniegiem s [kN/m²]' : 'Obciążenie g<sub>k</sub> (strop, wykończenie, ścianki)'}</label><input class="txt n" data-tb="w" value="${esc(showNum(it.trib && it.trib.w !== '' && it.trib.w !== undefined ? it.trib.w : ''))}" placeholder="${showNum(q.wDef)}" inputmode="decimal"><span class="unit">kN/m²</span></div>
    <div class="row"><label>Liczba kondygnacji nad słupem n</label><input class="txt n" data-tb="n" value="${q.n}" inputmode="numeric"><span class="unit"></span></div>
    ${it.kind === 'imp' ? `<label class="chk"><input type="checkbox" data-tbc="an" ${q.useAn ? 'checked' : ''} ${q.anOk ? '' : 'disabled'}><span>redukcja α<sub>n</sub> = (2 + (n − 2)ψ₀)/n (PN-EN 1991-1-1, 6.3.1.2(11); kat. A–D, n > 2)${q.anOk ? ` = ${fmt(q.an, 3)}` : ''}</span></label>` : ''}
    <p class="hint keep">N = ${fmt(q.w, 2)} · ${fmt(q.A, 2)} · ${q.n}${q.an < 1 ? ` · ${fmt(q.an, 3)}` : ''} = <b>${fmt(q.N, 1)} kN</b> <button class="btn sm" data-tbset="1" ${q.N > 0 ? '' : 'disabled'}>Przyjmij N = ${fmt(q.N, 1)} kN</button></p></div></details>`;
}
function bindTrib(m, it, redraw) {
  const d = $('details.trib', m); if (!d) return;
  d.addEventListener('toggle', () => { it.trib = Object.assign({}, it.trib || {}, { open: d.open }); });
  $$('[data-tb]', d).forEach(inp => inp.addEventListener('change', () => { const k = inp.dataset.tb, raw = inp.value.trim(); const v = raw === '' ? '' : parseNum(raw); if (v === null) { inp.classList.add('bad'); return; } it.trib = Object.assign({}, it.trib || {}, { [k]: v, open: true }); autosave(); redraw(); }));
  $$('[data-tbc]', d).forEach(cb => cb.addEventListener('change', () => { it.trib = Object.assign({}, it.trib || {}, { an: cb.checked, open: true }); autosave(); redraw(); }));
  const b = $('[data-tbset]', d); if (b) b.onclick = () => { const q = tribOf(it); it.N = +q.N.toFixed(1); changed(false); redraw(); toast(`Przyjęto N = ${fmt(it.N, 1)} kN z pola zbierania.`); };
}
function ask(msg, okLabel, danger) {
  return new Promise(res => {
    const m = $('#modal');
    m.innerHTML = `<div class="dlg sm"><p>${msg}</p><div class="dbtn"><button class="btn" data-a="0">Anuluj</button><button class="btn ${danger ? 'dng' : 'pri'}" data-a="1">${okLabel}</button></div></div>`;
    m.style.display = 'flex';
    const done = v => { m.style.display = 'none'; m.onclick = null; document.removeEventListener('keydown', kd, true); res(v); };
    const kd = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
    document.addEventListener('keydown', kd, true);
    m.onclick = e => { const b = e.target.closest('[data-a]'); if (b) done(b.dataset.a === '1'); else if (e.target === m) done(false); };
    $('[data-a="1"]', m).focus();
  });
}

/* ------------------------------------------------------ zakładka Przekrój */
function govOf(d) { return R.res.reduce((a, q) => (q[d].u > a[d].u ? q : a)); }
function renderSection(el) {
  if (!R || R.errors.length) { el.innerHTML = errBox(); return; }
  const g = R.g, L = R.lay, T = R.ties;
  const fails = { bars: R.checks.some(c => /^(sp|asmin|asmax|phimin|nbars)$/.test(c.id) && c.status === 'fail'), ties: R.checks.some(c => /^(tied|phit|st|st2)$/.test(c.id) && c.status === 'fail') };
  let h = `<div class="dsumx"></div><div class="h2">Przekrój i zbrojenie <small>${g.round ? 'kliknij obwód z prętami' : g.isPoly ? 'kliknij krawędź (pręty pośrednie tej krawędzi), naroże' : 'kliknij bok przekroju (pręty tylko na tym boku), naroże'}, wnętrze (strzemiona), pas otuliny lub wymiar; klik w pręt – zaznaczenie, Delete – usunięcie</small></div>`;
  const vOn = S.reb.vibOn === true;
  h += rebBarHTML();
  if (!L.n) h += reqRebHTML();
  h += `<div class="flex"><div class="box"><h4>Przekrój słupa – ${esc(shapeTxt(S))} mm<small> · ${esc(S.mat.concrete)}${S.geom.parts && S.geom.parts.some(q => q && q.to > q.from) ? ' · przekrój podstawowy (zmienny na wysokości – zakładka Zbrojenie słupa)' : ''}</small></h4>${Dw.sectionSVG(R, { W: 400, H: 400, edit: true, fail: fails })}</div>${L.n ? '<div class="box xres" style="min-width:320px;flex:1">' : ''}`;
  if (L.n) {
    const clr = L.minClear, far = g.isPoly ? L.far : g.round ? 0 : Math.max(L.faces.b.far, L.faces.h.far);
    const row = (a, req, prov, ok) => `<tr><td>${a}</td><td>${req}</td><td>${prov}</td><td class="${ok ? 'yes' : 'no'}">${ok ? 'TAK' : 'NIE'}</td></tr>`;
    h += `<h4>Zbrojenie podłużne – wymagane i przyjęte</h4><table class="reqt"><thead><tr><th>Warunek</th><th>wymagane</th><th>przyjęte</th><th>spełniony</th></tr></thead><tbody>
      ${row('A<sub>s,min</sub> = max(0,10·N<sub>Ed</sub>/f<sub>yd</sub>; 0,002·A<sub>c</sub>) – 9.5.2(2)', `≥ ${fmt(R.AsMin, 0)} mm²`, `${fmt(L.As, 0)} mm²`, L.As >= R.AsMin - 0.5)}
      ${row('A<sub>s,max</sub> = 0,04·A<sub>c</sub> – 9.5.2(3)', `≤ ${fmt(0.04 * g.Ac, 0)} mm²`, `${fmt(L.As, 0)} mm²`, L.As <= 0.04 * g.Ac + 0.5)}
      ${row('⌀ ≥ ⌀<sub>min</sub> – 9.5.2(1)', `≥ ${S.coef.phiMin} mm`, `⌀${L.dmin}`, L.dmin >= S.coef.phiMin)}
      ${row('odstęp w świetle – 8.2(2)', `≥ ${fmt(L.smin, 0)} mm`, `${fmt(clr, 0)} mm`, clr >= L.smin - 0.5)}
      ${!g.round ? row('pręt ≤ 150 mm od utrzymanego – 9.5.3(6)', '≤ 150 mm', `${fmt(far, 0)} mm`, far <= 150) : ''}
      ${L.core !== undefined && S.reb.vibOn === true ? row('prześwit na buławę ⌀' + S.reb.vib + ' – 8.2(4)', `≥ ${fmt(S.reb.vib + 10, 0)} mm`, `${fmt(L.core, 0)} mm`, L.core >= S.reb.vib + 10) : ''}
      </tbody></table>
      ${facesTableHTML()}
      <h4 style="margin-top:12px">Strzemiona</h4><table class="reqt"><thead><tr><th>Warunek</th><th>wymagane</th><th>przyjęte</th><th>spełniony</th></tr></thead><tbody>
      ${row('⌀<sub>t</sub> ≥ max(6; ⌀<sub>max</sub>/4) – 9.5.3(1)', `≥ ${fmt(T.dtReq, 1)} mm`, `⌀${L.dt}`, L.dt >= T.dtReq - 1e-9)}
      ${row('s ≤ s<sub>cl,tmax</sub> = min(20⌀<sub>min</sub>; b; 400) – 9.5.3(3)', `≤ ${fmt(T.scl, 0)} mm`, `${T.s} mm`, T.s <= T.scl + 0.5)}
      ${row('przy stropach i zakładach ≤ 0,6·s<sub>cl,tmax</sub> – 9.5.3(4)', `≤ ${fmt(T.sclRed, 0)} mm`, `${T.sRed} mm`, T.sRed <= T.sclRed + 0.5)}
      ${isFinite(T.sShear) ? row('ścinanie: s ≤ A<sub>sw</sub>·z·f<sub>ywd</sub>·cot θ/V<sub>Ed</sub> – 6.2.3', `≤ ${fmt(T.sShear, 0)} mm`, `${T.s} mm`, T.s <= T.sShear + 0.5) : ''}
      </tbody></table>
      <table class="kv" style="margin-top:10px"><tr><td>Ramiona strzemion (ścinanie w płaszczyźnie h / b)</td><td>${g.round ? 2 : L.legs.y} / ${g.round ? 2 : L.legs.z}</td><td></td></tr><tr><td>N<sub>Rd</sub> = A<sub>c</sub>·f<sub>cd</sub> + A<sub>s</sub>·f<sub>yd</sub></td><td>${fmt(R.NRd0 / 1e3, 0)}</td><td>kN</td></tr><tr><td>Stopień zbrojenia ρ / ω</td><td>${fmt(L.As / g.Ac * 100, 2)}% / ${fmt(R.dirs.y.omega, 3)}</td><td></td></tr><tr><td>Odległość osi prętów od krawędzi a</td><td>${fmt(L.a, 0)}</td><td>mm</td></tr></table>`;
  }
  h += L.n ? `</div></div>` : `</div>`;
  if (L.n && R.res.length) {
    h += `<div class="h2" style="margin-top:16px">Stan graniczny przekroju – kombinacja decydująca <small>odkształcenia w stanie granicznym nośności przy N<sub>Ed</sub> (zgodność odkształceń)</small></div><div class="flex">`;
    ['y', 'z'].forEach(d => { const o = govOf(d), s = o[d].gov; h += `<div class="box xres"><h4>Płaszczyzna ${PL(d)} – ${s.key === 'base' ? 'podstawa' : s.key === 'top' ? 'głowica' : 'strefa środkowa'} <small>${cnm(o.c.name)}</small></h4>${Dw.strainSVG(R, d, s, { W: 330, H: 300 })}<table class="kv"><tr><td>M<sub>Ed,${d}</sub> / M<sub>Rd,${d}</sub></td><td>${fmt(s.M / 1e6, 1)} / ${fmt(s.MRd / 1e6, 1)}</td><td>kNm (${isFinite(s.u) ? fmt(s.u * 100, 0) : '∞'}%)</td></tr></table></div>`; });
    h += `</div>`;
  }
  // charakterystyki SGU (jak w BelkaŻB): moduły, siły kombinacji charakterystycznej i quasi-stałej, naprężenia, rysy
  if (L.n && R.sls) {
    const q = R.sls, m = R.m, wk = q.wk, kc = q.K && q.K.wc, pos = i => i === 0 ? 'podstawa' : i === 40 ? 'głowica' : 'strefa środkowa';
    h += `<div class="h2" style="margin-top:18px">Charakterystyki SGU<small>α<sub>e</sub> = E<sub>s</sub>/E<sub>cm</sub> = ${fmt(m.Es / m.Ecm, 2)}, α<sub>e,t</sub> = E<sub>s</sub>/E<sub>c,eff</sub> = ${fmt(m.Es / q.Eeff, 2)}</small></div><div class="flex"><div class="box xres"><h4>Przekrój zarysowany – kombinacje SGU</h4><table class="kv">
      <tr><td>E<sub>c,eff</sub> = E<sub>cm</sub>/(1 + φ)</td><td>${fmt(q.Eeff / 1000, 2)}</td><td>GPa</td></tr>
      ${kc ? `<tr><td>N<sub>Ek</sub> / M<sub>Ek,y</sub> / M<sub>Ek,z</sub></td><td>${fmt(kc.N / 1e3, 1)} / ${fmt(kc.My / 1e6, 1)} / ${fmt(kc.Mz / 1e6, 1)}</td><td>kN, kNm <small class="mut">${esc(kc.c.name)}, ${pos(kc.i)}</small></td></tr>` : ''}
      <tr><td>σ<sub>c</sub> / σ<sub>s</sub> (char.)</td><td>${fmt(q.sck, 1)} / ${fmt(q.ssk, 0)}</td><td>MPa <small class="mut">≤ ${fmt(q.lim.sck, 1)} / ${fmt(q.lim.ssk, 0)}</small></td></tr>
      <tr><td>σ<sub>c,qp</sub> (quasi-stała)</td><td>${fmt(q.scqp, 1)}</td><td>MPa <small class="mut">≤ ${fmt(q.lim.scqp, 1)}</small></td></tr>
      ${wk ? `<tr><td>x<sub>II</sub> / σ<sub>s,qp</sub></td><td>${fmt(wk.x, 1)} / ${fmt(wk.ss, 0)}</td><td>mm / MPa <small class="mut">płaszczyzna ${PL(wk.dir)}</small></td></tr><tr><td>s<sub>r,max</sub></td><td>${fmt(wk.sr, 0)}</td><td>mm</td></tr><tr><td>w<sub>k</sub></td><td>${fmt(wk.wk, 3)}</td><td>mm <small class="mut">≤ ${fmt(wk.wmax, 1)}</small></td></tr>` : `<tr><td>w<sub>k</sub></td><td>0,000</td><td>mm <small class="mut">pręty nie są rozciągane w kombinacji quasi-stałej</small></td></tr>`}
    </table></div></div>`;
  }
  el.innerHTML = h; renderDsum();
  if (!L.n) fillReqReb(el);
  bindRebBar(el);
  $$('[data-z]', el).forEach(z => z.addEventListener('click', ev => { ev.stopPropagation(); zoneClick(z.dataset.z); }));
  $$('[data-face]', el).forEach(tr => tr.addEventListener('click', () => zoneClick(tr.dataset.face)));
  applyFailMarks(el); barSelPaint();
}
// tabela boków przekroju (prostokąt), krawędzi (T, L) i obwodów (okrągły, pierścieniowy) – kliknięcie wiersza: zmiana zbrojenia tego boku
function facesTableHTML() {
  const L = R.lay, g = R.g; if (!L.n) return '';
  const sm = L.smin, ok = v => `<td class="${v ? 'yes' : 'no'}">${v ? 'TAK' : 'NIE'}</td>`;
  let rows = '';
  if (g.round) {
    const F = L.faces.c;
    rows += `<tr data-face="ring:out" class="xclick"><td>obwód${g.ring ? ' zewnętrzny' : ''}</td><td>${S.reb.nc}⌀${S.reb.dc}</td><td>${fmt(F.ctc, 0)}</td><td>${fmt(F.clearOut !== undefined ? F.clearOut : F.clear, 0)}</td>${ok((F.clearOut !== undefined ? F.clearOut : F.clear) >= sm - 0.5)}</tr>`;
    if (g.ring) rows += `<tr data-face="ring:in" class="xclick"><td>obwód wewnętrzny</td><td>${S.reb.nci ? `${S.reb.nci}⌀${S.reb.dci || S.reb.dc}` : '—'}</td><td>${S.reb.nci ? fmt(F.ctcIn, 0) : '—'}</td><td>${S.reb.nci ? fmt(F.clearIn, 0) : '—'}</td>${S.reb.nci ? ok(F.clearIn >= sm - 0.5) : '<td></td>'}</tr>`;
  } else if (g.isPoly) {
    (L.edges || []).forEach((e, i) => { rows += `<tr data-face="e:${e.ei}" class="xclick"><td>krawędź ${i + 1} (${e.hz ? 'pozioma' : 'pionowa'}, ${fmt(e.len, 0)} mm)</td><td>${e.n ? `${e.n}⌀${e.d}` : '—'}${e.man ? ' <small>zadane</small>' : ''}</td><td>${fmt(e.ctc, 0)}</td><td></td><td></td></tr>`; });
  } else {
    E.FACES.forEach(q => { const f = L.faces[q]; rows += `<tr data-face="f:${q}" class="xclick"><td>bok ${E.FACE_N[q]}</td><td>2⌀${S.reb.dc}${f.nm || f.L2 ? ` + ${E.faceTxt(f)}` : ''}</td><td>${fmt(f.ctc, 0)}</td><td>${fmt(f.clear, 0)}</td>${ok(f.clear >= sm - 0.5)}</tr>`; });
  }
  return `<h4 style="margin-top:12px">${g.round ? 'Obwody prętów' : g.isPoly ? 'Krawędzie – pręty pośrednie' : 'Boki przekroju'} <small>kliknij wiersz lub ${g.round ? 'obwód' : g.isPoly ? 'krawędź' : 'bok'} na rysunku</small></h4><table class="reqt"><thead><tr><th>${g.round ? 'Obwód' : g.isPoly ? 'Krawędź' : 'Bok'}</th><th>pręty</th><th>rozstaw osiowy [mm]</th><th>w świetle [mm]</th><th>≥ ${fmt(sm, 0)} mm</th></tr></thead><tbody>${rows}</tbody></table>`;
}
function zoneClick(z) {
  if (z === 'bars') return R && R.lay && !R.lay.n && $('#p-sec svg.secedit') ? (R.g.round ? ringPopup() : R.g.isPoly ? cornerPopup() : faceRebDlg('top')) : rebPopup();
  if (z === 'ties') return tiePopup();
  if (z.startsWith('pc:')) return tiePopup({ sel: +z.slice(3) });
  if (z === 'dims') return geoPopup();
  if (z === 'cov') return covPopup();
  if (z === 'corner') return cornerPopup();
  if (z.startsWith('f:')) return facePopup(z.slice(2), 'reb');
  if (z.startsWith('cv:')) return facePopup(z.slice(3), 'cov');
  if (z.startsWith('e:')) return edgePopup(+z.slice(2));
  if (z.startsWith('ring:')) return ringPopup(z.slice(5));
}
// zbrojenie zadawane osobno na bokach prostokąta
function ensurePF() { if (S.reb.pf) return; const F = E.rectFaces(Object.assign({}, S, { reb: Object.assign({}, S.reb, { pf: false }) })); S.reb.fc = JSON.parse(JSON.stringify(F)); S.reb.pf = true; }
const OPP = { top: 'bot', bot: 'top', lft: 'rgt', rgt: 'lft' };
let faceApply = 'one';
function miniPop(title, body, onBind, opts) {
  const m = $('#modal'); opts = opts || {};
  const draw = () => {
    const sc = $('.dlg', m) ? $('.dlg', m).scrollTop : 0;
    m.innerHTML = `<div class="dlg fpop rebpop"><h3>${title}</h3>${body()}${opts.noPrev ? '' : '<div class="rbprev"></div>'}<div class="dbtn">${opts.extra ? opts.extra() : ''}<span style="flex:1"></span><button class="btn pri" id="mpOk">Zamknij</button></div></div>`;
    const pv = $('.rbprev', m); if (pv && R && R.g && !R.errors.length) pv.innerHTML = Dw.sectionSVG(R, { W: 300, H: 300 });
    $('#mpOk', m).onclick = closeModal; $('.dlg', m).scrollTop = sc;
    onBind(m);
  };
  draw(); m.style.display = 'flex'; popRedraw = draw;
}
const selHTML = (id, opts, cur) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
// okno boku przekroju (prostokąt): zbrojenie boku, otulina boku, wymiar, obciążenie przyłożone do boku
let faceTab = 'reb';
const FACE_PL = { top: ['y', 1, 'h'], bot: ['y', -1, 'h'], lft: ['z', 1, 'b'], rgt: ['z', -1, 'b'] };   // płaszczyzna, znak kierunku „+” (krawędź „+”: górna / lewa), wymiar
let faceLd = { kind: 'perm', type: 'N', v: 100, e: '', kindH: 'wind' };
// ---- okno strefy zbrojenia (jak okno strefy BelkaŻB): grupy prętów n × ⌀, „+ pręty …”, podgląd przekroju z prętami strefy,
// A_s strefy i przekroju, zbrojenie wymagane, odstępy 8.2(2), buława, utrzymanie prętów; zmiany – po „Zastosuj” (Anuluj – bez zmian)
const dOptsZ = (v, ds) => (ds || E.MAIN_DIAS).map(d => `<option value="${d}" ${+d === +v ? 'selected' : ''}>⌀${d}</option>`).join('');
const nOptsZ = (v, a, b) => rng(a, b, 1).map(n => `<option value="${n}" ${n === +v ? 'selected' : ''}>${n}</option>`).join('');
const reqAuto = () => (dimSt.key === dimKey() && dimSt.auto && dimSt.auto.ok ? dimSt.auto : null);
function rebZone(o) {
  const m = $('#modal');
  const draw = () => {
    const keep = $('.dlg', m) ? $('.dlg', m).scrollTop : 0;
    const full = !(o.empty && o.empty());
    m.innerHTML = `<div class="dlg zpop rebzone"><h3>${o.title}</h3>${o.tabs ? o.tabs() : ''}<div class="zcols"><div class="zed">${o.rows()}</div><div class="zprev" id="zPrev"></div></div><div class="dbtn">${o.allLbl && full ? `<button class="btn" id="zAll" title="${esc(o.allTip || '')}">${o.allLbl}</button>` : ''}${o.extraBtn && full ? o.extraBtn() : ''}<span style="flex:1"></span><button class="btn" id="zCancel">Anuluj</button><button class="btn pri" id="zOk">Zastosuj</button></div></div>`;
    m.style.display = 'flex'; $('.dlg', m).scrollTop = keep;
    const RR = zonePrev($('#zPrev', m), o); if (o.info) { const zi = $('#zInfo', m); if (zi) zi.innerHTML = RR ? o.info(RR) : ''; } if (o.infos && RR) o.infos(RR, m);
    o.bind(m, draw);
    $('#zCancel', m).onclick = closeModal;
    $('#zOk', m).onclick = () => { o.apply(false); closeModal(); changed(true); };
    const za = $('#zAll', m); if (za) za.onclick = () => { o.apply(true); closeModal(); changed(true); };
    $$('[data-ftab]', m).forEach(b => b.onclick = () => o.tab(b.dataset.ftab));
  };
  popRedraw = null; draw();
}
function zonePrev(box, o) {
  if (!box) return null;
  if (o.empty && o.empty()) { box.innerHTML = '<p class="hint keep">Brak prętów – dodaj je przyciskiem po lewej stronie. Podgląd przekroju, pola zbrojenia i warunki pojawią się po dodaniu prętów.</p>'; return null; }
  let RR = null, err = '';
  try { RR = E.calc(o.state(), { fast: true }); } catch (e) { err = e.message; }
  if (!RR || RR.errors.length) { box.innerHTML = `<p class="hint keep">${esc(err || (RR && RR.errors[0]) || 'Podgląd niedostępny.')}</p>`; return null; }
  const L = RR.lay, own = L.bars.filter(o.hl), A = own.reduce((a, b) => a + b.A, 0), a = reqAuto();
  let h = Dw.sectionSVG(RR, { W: 330, H: 330, hl: o.hl });
  h += `<table class="kv"><tr><td>A<sub>s</sub> ${o.zoneLbl}</td><td>${fmt(A, 0)}</td><td>mm² (${own.length ? barsDesc(own) : 'brak'})</td></tr><tr><td>A<sub>s</sub> przekroju</td><td>${fmt(L.As, 0)}</td><td>mm² (${barsDesc(L.bars)}; ρ = ${fmt(L.As / RR.g.Ac * 100, 2)}%)</td></tr>`;
  if (a) h += `<tr><td>Zbrojenie wymagane</td><td>${fmt(a.R.lay.As, 0)}</td><td>mm² (${barsDesc(a.R.lay.bars)} – dobór, wszystkie warunki)</td></tr>`;
  h += `<tr><td>A<sub>s,min</sub> / A<sub>s,max</sub></td><td>${fmt(RR.AsMin, 0)} / ${fmt(0.04 * RR.g.Ac, 0)}</td><td>mm² (9.5.2)</td></tr>`;
  const nm = RR.checks.filter(c => ['My', 'Mz', 'biax', 'Nmax'].includes(c.id) && isFinite(c.ratio)).reduce((x, c) => Math.max(x, c.ratio), 0);
  if (RR.res && RR.res.length) h += `<tr><td>Wytężenie N + M</td><td>${fmt(nm * 100, 0)}%</td><td>${nm <= 1 + 1e-6 ? 'nośność wystarczająca' : '– za mało zbrojenia'}</td></tr>`;
  if (L.core !== undefined) h += S.reb.vibOn ? `<tr><td>Prześwit na buławę ⌀${S.reb.vib}</td><td>${fmt(L.core, 0)}</td><td>mm ${L.core >= S.reb.vib + 10 ? '≥' : '<'} ${S.reb.vib + 10} mm</td></tr>` : `<tr><td>Prześwit na buławę</td><td>${fmt(L.core, 0)}</td><td>mm (nie uwzględniany)</td></tr>`;
  if (!RR.g.round) h += `<tr><td>Strzemiona</td><td>⌀${L.dt}</td><td>${L.pins.length ? `+ ${L.pins.length} szpil${L.pins.length === 1 ? 'ka' : L.pins.length < 5 ? 'ki' : 'ek'}` : ''}${(L.inner || []).length ? ` + ${L.inner.length} wewn.` : ''}${(L.diamond || []).length ? ' + romb' : ''}${!L.pins.length && !(L.inner || []).length && !(L.diamond || []).length ? 'tylko obwodowe' : ''}${L.stirMan ? ' (ręcznie)' : ''}; ramiona ${+L.legs.y.toFixed(2)} / ${+L.legs.z.toFixed(2)}</td></tr>`;
  h += '</table>';
  const ids = ['sp', 'fit', 'nbars', 'asmin', 'asmax', 'phimin', 'tied', 'alt', 'leg350', 'vib', 'My', 'Mz', 'biax', 'Nmax'];
  const bad = RR.checks.filter(c => ids.includes(c.id) && (c.status === 'fail' || c.status === 'warn'));
  h += bad.length ? `<div class="iss">${bad.map(c => `${c.status === 'fail' ? '✖' : '⚠'} ${sym(c.name)}${c.id === 'sp' || c.id === 'fit' ? ` <small>(${sym(c.note || `${fmt(c.Rd, 0)} < ${fmt(c.Ed, 0)} mm`)})</small>` : ''}`).join('<br>')}</div>` : `<div class="okm">✔ Odstępy prętów wg 8.2(2)${S.reb.vibOn && L.core !== undefined ? ', prześwit na buławę (8.2(4))' : ''}, utrzymanie prętów (9.5.3(6)${!RR.g.round && (S.stir.alt || S.stir.b350) ? ' i zasady konstrukcyjne' : ''}) i nośność N + M spełnione.</div>`;
  box.innerHTML = h; themeSvgIn(box);
  return RR;
}
// zbrojenie do wstawienia, gdy przekrój go nie ma: wymagane z doboru albo pręty narożne ⌀16
function seedReb() {
  const a = reqAuto(); if (a) return JSON.parse(JSON.stringify(a.S.reb));
  return Object.assign(JSON.parse(JSON.stringify(S.reb)), { set: true, pf: false, nb: 2, nh: 2, dc: 16, dm: 16, nc: Math.max(6, S.reb.nc || 6), nci: 0, edge: {}, sMax: 0 });
}
const emptyHTML = what => { const a = reqAuto(); return `<div class="zl"><p class="hint keep">Brak zbrojenia podłużnego w przekroju${what ? ` (${what})` : ''}.</p><div class="zg"><button class="addb" data-zseed="req" ${a ? '' : 'disabled title="Zbrojenie wymagane – po dodaniu obciążeń (dobór w tle)"'}>+ zbrojenie wymagane${a ? `: ${barsDesc(a.R.lay.bars)}` : ''}</button><button class="addb" data-zseed="min">+ pręty${R.g.round ? ' na obwodzie' : ' narożne'} ⌀16</button></div></div>`; };
const bindSeed = (m, W, draw, put) => $$('[data-zseed]', m).forEach(b => b.onclick = () => { const rb = b.dataset.zseed === 'req' && reqAuto() ? JSON.parse(JSON.stringify(reqAuto().S.reb)) : Object.assign(seedReb(), b.dataset.zseed === 'min' ? { nb: 2, nh: 2, dc: 16, dm: 16, pf: false, nc: 6, nci: 0, edge: {}, sMax: 0 } : {}); put(rb); draw(); });
const stateWith = rb => { const T = JSON.parse(JSON.stringify(S)); T.reb = Object.assign(T.reb, rb); return T; };
// grupy prętów boku do okna (jak warstwa strefy BelkaŻB): grupa 0 – pręty o średnicy narożnych (z 2 narożnymi), dalej inne średnice
const grpsOf = (f, dc) => { const G = [{ n: 2, d: dc }]; const ad = (n, d) => { if (!(n > 0)) return; if (+d === +dc) G[0].n += n; else { const q = G.find((x, i) => i > 0 && +x.d === +d); if (q) q.n += n; else G.push({ n, d }); } }; ad(f.n, f.d); ad(f.n2 || 0, f.d2); return G; };
const putGrps = (f, G) => { const I = []; if (G[0].n > 2) I.push({ n: G[0].n - 2, d: G[0].d }); G.slice(1).forEach(q => { if (q.n > 0) I.push({ n: q.n, d: q.d }); }); f.n = I[0] ? I[0].n : 0; f.d = I[0] ? I[0].d : G[0].d; if (I[1]) { f.n2 = I[1].n; f.d2 = I[1].d; } else { delete f.n2; delete f.d2; } };
const midGrps = G => (G[0].n > 2 ? 1 : 0) + G.length - 1;
const FACE_PLACE = [['even', 'równomiernie na długości boku'], ['corner', 'normowo od naroży – wolny środek (buława)'], ['man', 'ręcznie – osie prętów pośrednich']];
function faceRebDlg(k) {
  const rb0 = S.reb.set ? JSON.parse(JSON.stringify(S.reb)) : null;
  const W = { set: !!rb0, dc: rb0 ? rb0.dc : 16, fc: rb0 ? JSON.parse(JSON.stringify(rb0.pf && rb0.fc ? rb0.fc : E.rectFaces(S))) : null };
  const put = rb => { W.set = true; W.dc = rb.dc; W.fc = JSON.parse(JSON.stringify(E.rectFaces(stateWith(rb)))); };
  const hz = k === 'top' || k === 'bot', lenK = hz ? 'b' : 'h', fromE = hz ? 'lewej' : 'górnej';
  const F = () => W.fc[k];
  let lastRR = null;
  const posTxt = (RR, L2) => { const f = RR && RR.lay.faces[k]; if (!f) return ''; return (L2 ? (f.L2 ? f.L2.pos : []) : f.pos.slice(1, -1)).map(u => Math.round(u)).join('; '); };
  rebZone({
    title: `Bok ${E.FACE_N[k]} przekroju – pręty (na całej wysokości słupa)`, zoneLbl: `boku ${E.FACE_N[k]}`,
    tabs: () => `<div class="seg wrap" style="margin-bottom:8px">${[['reb', 'Zbrojenie boku'], ['cov', 'Otulina boku'], ['dim', `Wymiar ${lenK}`], ['load', 'Obciążenie na boku']].map(([q, l]) => `<button data-ftab="${q}" class="${q === 'reb' ? 'on' : ''}">${l}</button>`).join('')}</div>`,
    tab: t => facePopup(k, t),
    empty: () => !W.set,
    rows: () => {
      if (!W.set) { const a = reqAuto(); return `<p class="hint keep">Brak prętów w przekroju (zbrojenie wyczyszczone) – strzemię pozostaje.</p><div><button class="addb" data-zseed="min">+ dodaj warstwę (pręty narożne 4⌀16)</button> <button class="addb" data-zseed="req" ${a ? '' : 'disabled title="Zbrojenie wymagane – po dodaniu obciążeń (dobór w tle)"'}>+ zbrojenie wymagane${a ? `: ${barsDesc(a.R.lay.bars)}` : ''}</button></div>`; }
      const f = F(), G = grpsOf(f, W.dc), mg = midGrps(G);
      let h = `<div class="zl"><h5>Warstwa 1 (przy krawędzi boku, ${lenK} = ${S.geom[lenK]} mm)${mg ? '<span class="sp"></span><button class="del sm" data-zl1del title="Usuń pręty pośrednie warstwy 1 – zostają pręty narożne (wspólne z bokami sąsiednimi)">×</button>' : ''}</h5>`;
      G.forEach((q, j) => {
        const nMin = j === 0 ? 2 : 1, nMax = j === 0 ? (mg >= 2 && G[0].n === 2 ? 2 : 16) : 14;
        h += `<div class="zg"><select data-zgn="${j}" aria-label="liczba prętów">${nOptsZ(q.n, nMin, Math.max(nMin, nMax))}</select><span>×</span><select data-zgd="${j}" aria-label="średnica">${dOptsZ(q.d)}</select>${j === 0 ? `<small class="mut">w tym 2 narożne – średnica wspólna z narożami boków sąsiednich</small>` : `<button class="del sm" data-zgdel="${j}" title="Usuń grupę">×</button>`}</div>`;
      });
      if (mg < 2) h += `<div class="zg"><button class="addp" data-zgadd>+ pręty innej średnicy w tej warstwie</button></div>`;
      h += `<div class="zg"><span>Rozmieszczenie</span><select data-zpl>${FACE_PLACE.map(([v, l]) => `<option value="${v}" ${(f.place || 'even') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
      if (f.place === 'man') h += `<div class="zg"><span>osie [mm] od ${fromE} krawędzi</span><input class="txt wide" data-zxs value="${esc(f.xs || '')}" placeholder="${esc(posTxt(lastRR || R, false))}" spellcheck="false" autocomplete="off"></div>`;
      h += `<div class="zg" data-zi="1"></div></div>`;
      if (f.L2) {
        const q = f.L2;
        h += `<div class="zl"><h5>Warstwa 2 (wewnętrzna)<span class="sp"></span><button class="del sm" data-zl2del title="Usuń warstwę">×</button></h5>
          <div class="zg"><select data-zl2n aria-label="liczba prętów">${nOptsZ(q.n, 1, 14)}</select><span>×</span><select data-zl2d aria-label="średnica">${dOptsZ(q.d)}</select></div>
          <div class="zg"><span>Rozmieszczenie</span><select data-zl2p><option value="pair" ${q.place !== 'even' ? 'selected' : ''}>sparowane – zlicowane z prętami pośrednimi warstwy 1</option><option value="even" ${q.place === 'even' ? 'selected' : ''}>równomiernie na długości boku</option></select></div>
          <div class="zg"><span>Odstęp w świetle od warstwy 1</span><input class="txt" data-zl2g value="${q.gap === '' || q.gap === undefined ? '' : esc(showNum(q.gap))}" placeholder="normowy" spellcheck="false" autocomplete="off"><span>mm</span></div>
          <div class="zg" data-zi="2"></div>
          <p class="hint">Pręty warstwy 2 nie są obejmowane szpilkami – sprawdzana odległość w świetle ≤ 150 mm od pręta utrzymanego (9.5.3(6)).</p></div>`;
      } else h += `<div><button class="addb" data-zl2add>+ dodaj warstwę</button></div>`;
      h += `<div class="hint">${exDetails(`Rozmieszczenie: <b>równomiernie</b> – pręty pośrednie na całej długości boku między prętami narożnymi; <b>normowo od naroży</b> – w minimalnym prześwicie s<sub>min</sub> = max(⌀; d<sub>g</sub> + 5; 20 mm) (8.2(2)) od obu naroży, z wolnym środkiem na buławę wibratora; <b>ręcznie</b> – położenia osi prętów pośrednich od ${fromE} krawędzi przekroju. Pręty innej średnicy – rozmieszczone symetrycznie między prętami pierwszej grupy. <b>Warstwa 2</b> – pręty wewnątrz przekroju, równolegle do boku: <b>sparowane</b> z prętami pośrednimi warstwy 1 (te same osie) albo <b>równomiernie</b>; odstęp w świetle od warstwy 1 – normowy (s<sub>min</sub>) lub zadany. Pręty narożne (4 szt.) są wspólne dla sąsiednich boków. Szpilki – automatycznie (9.5.3(6), naroża i co drugi pręt, pręt pośredni przy boku ≥ 350 mm) albo ręcznie: klik w pręt na rysunku – klawisz S.`, 'Sposoby rozmieszczenia prętów')}</div>`;
      return h;
    },
    infos: (RR, m) => {
      lastRR = RR; const f = RR && RR.lay.faces[k]; if (!f) return; const sm = RR.lay.smin;
      const z1 = $('[data-zi="1"]', m); if (z1) { const ok = f.clear >= sm - 0.5; z1.innerHTML = `<span class="${ok ? 'okm' : 'iss'}">x [mm] od ${fromE} krawędzi: ${f.pos.map(u => Math.round(u)).join('; ')} · prześwit min. ${fmt(f.clear, 0)} mm ${ok ? '≥' : '<'} ${fmt(sm, 0)} mm · utrzymane: ${f.rest.map(r => (r ? '●' : '○')).join('')}</span>`; }
      const z2 = $('[data-zi="2"]', m); if (z2 && f.L2) { const L = f.L2, okC = !(L.n > 1) || L.clear >= sm - 0.5, okG = L.gap >= L.gapMin - 0.5;
        z2.innerHTML = `<span class="${okC && okG ? 'okm' : 'iss'}">x [mm] od ${fromE} krawędzi: ${L.pos.map(u => Math.round(u)).join('; ')}${L.n > 1 ? ` · prześwit min. ${fmt(L.clear, 0)} mm ${okC ? '≥' : '<'} ${fmt(sm, 0)} mm` : ''} · odstęp od warstwy 1: ${fmt(L.gap, 0)} mm (min. ${fmt(L.gapMin, 0)})</span>`; }
      const xi = $('[data-zxs]', m); if (xi) xi.placeholder = posTxt(RR, false);
    },
    hl: b => b.side === k || (b.corner && ((k === 'top' && b.y < R.g.h / 2) || (k === 'bot' && b.y > R.g.h / 2) || (k === 'lft' && b.x < R.g.b / 2) || (k === 'rgt' && b.x > R.g.b / 2))),
    state: () => stateWith({ set: true, pf: true, dc: W.dc, fc: W.fc }),
    bind: (m, draw) => {
      bindSeed(m, W, draw, put);
      const G = () => grpsOf(F(), W.dc), setG = Gn => { if (+Gn[0].d !== +W.dc) W.dc = +Gn[0].d; putGrps(F(), Gn); };
      $$('[data-zgn]', m).forEach(el => el.onchange = () => { const Gn = G(); Gn[+el.dataset.zgn].n = +el.value; setG(Gn); draw(); });
      $$('[data-zgd]', m).forEach(el => el.onchange = () => { const Gn = G(), j = +el.dataset.zgd, v = +el.value, o = Gn.findIndex((q, i) => i !== j && +q.d === v);
        if (o < 0) Gn[j].d = v;
        else if (j === 0) { Gn[0] = { n: Gn[0].n + Gn[o].n, d: v }; Gn.splice(o, 1); }
        else { Gn[o].n += Gn[j].n; Gn.splice(j, 1); }
        setG(Gn); draw(); });
      $$('[data-zgdel]', m).forEach(b => b.onclick = () => { const Gn = G(); Gn.splice(+b.dataset.zgdel, 1); setG(Gn); draw(); });
      const ga = $('[data-zgadd]', m); if (ga) ga.onclick = () => { const Gn = G(), ds = E.MAIN_DIAS, used = Gn.map(q => +q.d); let d = ds.slice().reverse().find(x => x < Gn[0].d && !used.includes(x)) || ds.find(x => !used.includes(x)); Gn.push({ n: 1, d }); setG(Gn); draw(); };
      const pl = $('[data-zpl]', m); if (pl) pl.onchange = () => { const f = F(); if (pl.value === 'even') { delete f.place; delete f.xs; } else { if (pl.value === 'man' && !f.xs) f.xs = posTxt(lastRR || R, false); f.place = pl.value; } draw(); };
      const xs = $('[data-zxs]', m); if (xs) xs.onchange = () => { F().xs = xs.value; draw(); };
      const l2a = $('[data-zl2add]', m); if (l2a) l2a.onclick = () => { const f = F(), mm = (f.n || 0) + (f.n2 || 0); f.L2 = { n: mm ? Math.min(2, mm) : 2, d: f.n ? f.d : W.dc, place: mm ? 'pair' : 'even', gap: '' }; draw(); };
      const l2d = $('[data-zl2del]', m); if (l2d) l2d.onclick = () => { delete F().L2; draw(); };
      const l1d = $('[data-zl1del]', m); if (l1d) l1d.onclick = () => { const f = F(); f.n = 0; delete f.n2; delete f.d2; delete f.place; delete f.xs; draw(); };
      const l2 = (sel, fn) => { const el = $(sel, m); if (el) el.onchange = () => { fn(el.value, el); draw(); }; };
      l2('[data-zl2n]', v => { F().L2.n = +v; });
      l2('[data-zl2d]', v => { F().L2.d = +v; });
      l2('[data-zl2p]', v => { F().L2.place = v; });
      l2('[data-zl2g]', (v, el) => { const x = parseNum(v); F().L2.gap = String(v).trim() === '' || x === null || x < 0 ? '' : x; });
      const zo = $('#zOpp', m); if (zo) zo.onclick = () => { W.fc[OPP[k]] = JSON.parse(JSON.stringify(W.fc[k])); S.reb.set = true; S.reb.pf = true; S.reb.dc = W.dc; S.reb.fc = W.fc; barSel = []; closeModal(); changed(true); };
    },
    apply: all => { if (!W.set) return; if (all) E.FACES.forEach(q => { W.fc[q] = JSON.parse(JSON.stringify(W.fc[k])); }); S.reb.set = true; S.reb.pf = true; S.reb.dc = W.dc; S.reb.fc = W.fc; barSel = []; },
    allLbl: 'Zastosuj do wszystkich boków', allTip: 'Pręty tego boku (warstwy, grupy, rozmieszczenie) na wszystkich czterech bokach',
    extraBtn: () => `<button class="btn" id="zOpp" title="Pręty tego boku (warstwy, grupy, rozmieszczenie) także na boku przeciwległym">Zastosuj też do boku ${{ top: 'dolnego', bot: 'górnego', lft: 'prawego', rgt: 'lewego' }[k]}</button>`,
  });
}
function facePopup(k, tab) {
  if (tab) faceTab = tab;
  if (faceTab === 'reb') return faceRebDlg(k);
  const [dir, sgn, dimK] = FACE_PL[k], lenK = k === 'top' || k === 'bot' ? 'b' : 'h';
  miniPop(`Bok ${E.FACE_N[k]} przekroju`, () => {
    const t = faceTab, L = R && R.lay && R.lay.faces && R.lay.faces[k];
    let h = `<div class="seg wrap" style="margin-bottom:8px">${[['reb', 'Zbrojenie boku'], ['cov', 'Otulina boku'], ['dim', `Wymiar ${lenK}`], ['load', 'Obciążenie na boku']].map(([q, l]) => `<button data-ftab="${q}" class="${t === q ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    if (t === 'cov') {
      const v = S.env.cf ? S.env.cf[k] : 'auto', req = R && R.cov ? R.cov.reqR : 0, cn = R && R.cov ? R.cov.cnom : 0;
      h += `<div class="fields"><div class="row"><label>Otulina boku ${E.FACE_N[k]} c<sub>nom</sub> (do strzemion)</label><div class="combo"><input id="fcC" value="${v === 'auto' ? '' : esc(showNum(v))}" placeholder="auto ${cn}" autocomplete="off"><button tabindex="-1" data-list='["", 20, 25, 30, 35, 40, 45, 50, 60, 70, 80]' aria-label="lista">▾</button></div><span class="unit">mm</span></div></div>
        <div class="hint keep">Puste pole – otulina jak dla całego przekroju (c<sub>nom</sub> = ${cn} mm; wymagana ${req} mm). Większa otulina na jednym boku – np. ściana zewnętrzna, odporność ogniowa z jednej strony, beton układany na gruncie. Mniejsza od wymaganej – warunek niespełniony (Podsumowanie). <button class="lnk" id="fcAll">otulina całego przekroju…</button></div>`;
    } else if (t === 'dim') {
      const v = S.geom[lenK];
      h += `<div class="fields"><div class="row"><label>Wymiar ${lenK} (${lenK === 'b' ? 'długość boków górnego i dolnego' : 'długość boków lewego i prawego'})</label><div class="combo"><input id="fdV" value="${esc(showNum(v))}" autocomplete="off" inputmode="decimal"><button tabindex="-1" data-list='[250, 300, 350, 400, 450, 500, 600, 700, 800, 1000]' aria-label="lista">▾</button></div><span class="unit">mm</span></div></div>
        <div class="hint keep">Bok ${E.FACE_N[k]} ma długość ${lenK} = ${v} mm. Zmiana wymiaru przelicza rozstaw prętów na bokach, nośność i smukłość; ✔/✖/? przy przekroju (Dane) ocenia, czy wymiary wystarczają.</div>`;
    } else {
      const dep = dimK === 'b' ? S.geom.b : S.geom.h, eDef = dep / 2;
      const KD = [['perm', 'stałe (G)'], ['imp', 'użytkowe (Q)'], ['snow', 'śnieg (Q)'], ['wind', 'wiatr (Q, ±)'], ['other', 'inne zmienne']];
      h += `<div class="seg wrap" style="margin-bottom:6px">${[['N', 'Siła pionowa na krawędzi boku (mimośrodowa)'], ['q', 'Parcie poziome na bok (q na wysokości)'], ['H', 'Siła pozioma na bok (H)']].map(([q, l]) => `<button data-fl="${q}" class="${faceLd.type === q ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="fields"><div class="row wide"><label>Rodzaj obciążenia</label>${selHTML('flK', KD, faceLd.type === 'N' ? faceLd.kind : faceLd.kindH)}</div>
        <div class="row"><label>${faceLd.type === 'N' ? 'N – wartość charakterystyczna (ściskanie)' : faceLd.type === 'q' ? 'q – parcie na bok' : 'H – siła na bok'}</label><input class="txt n" id="flV" value="${esc(showNum(faceLd.v))}" inputmode="decimal"><span class="unit">${faceLd.type === 'q' ? 'kN/m' : 'kN'}</span></div>
        ${faceLd.type === 'N' ? `<div class="row"><label>Mimośród od osi słupa w stronę boku e</label><input class="txt n" id="flE" value="${esc(showNum(faceLd.e))}" placeholder="${showNum(eDef)} (krawędź)" inputmode="decimal"><span class="unit">mm</span></div><div class="row"><label>Wysokość przyłożenia z od podstawy (puste – głowica)</label><input class="txt n" id="flZ" value="${esc(showNum(faceLd.z || ''))}" placeholder="głowica" inputmode="decimal"><span class="unit">m</span></div>` : ''}
        ${faceLd.type === 'H' ? `<div class="row"><label>Wysokość przyłożenia z od podstawy (puste – głowica)</label><input class="txt n" id="flZ" value="${esc(showNum(faceLd.z || ''))}" placeholder="głowica" inputmode="decimal"><span class="unit">m</span></div>` : ''}</div>
        <div class="hint keep">${faceLd.type === 'N' ? `Siła pionowa przyłożona po stronie boku ${E.FACE_N[k]} (np. belka lub strop oparta na wsporniku / krawędzi słupa): mimośród e<sub>${dimK}</sub> = ${sgn > 0 ? '+' : '−'}e (w płaszczyźnie ${PL(dir)}), domyślnie krawędź słupa (${showNum(eDef)} mm).` : `Obciążenie poziome działające na bok ${E.FACE_N[k]}, skierowane do wnętrza przekroju (płaszczyzna ${PL(dir)}, znak ${sgn > 0 ? '−' : '+'}).`} Po dodaniu otworzy się okno obciążenia.</div>
        <div class="dbtn" style="justify-content:flex-start"><button class="btn pri" id="flAdd">Dodaj obciążenie na ten bok</button></div>`;
    }
    return h;
  }, m => {
    $$('[data-ftab]', m).forEach(b => b.onclick = () => { faceTab = b.dataset.ftab; if (faceTab === 'reb') faceRebDlg(k); else popRedraw(); });
    const numCombo = (inp, apply) => { if (!inp) return; const ap = () => apply(inp.value.trim()); inp.addEventListener('change', ap); inp.addEventListener('keydown', e => { if (e.key === 'Enter') ap(); }); const btn = inp.nextElementSibling; if (btn) btn.addEventListener('mousedown', e => { e.preventDefault(); openList(btn); }); };
    numCombo($('#fcC', m), raw => { const v = raw === '' ? 'auto' : parseNum(raw); if (v === null || (v !== 'auto' && (v < 0 || v > 200))) { $('#fcC', m).classList.add('bad'); return; } S.env.cf = Object.assign({ top: 'auto', bot: 'auto', lft: 'auto', rgt: 'auto' }, S.env.cf || {}, { [k]: v }); changed(false); });
    const fa = $('#fcAll', m); if (fa) fa.onclick = () => covPopup();
    numCombo($('#fdV', m), raw => { const v = parseNum(raw); if (v === null || v < 150 || v > 3000) { $('#fdV', m).classList.add('bad'); return; } S.geom[lenK] = v; changed(true); });
    $$('[data-fl]', m).forEach(b => b.onclick = () => { faceLd.type = b.dataset.fl; faceLd.v = faceLd.type === 'q' ? 1 : faceLd.type === 'H' ? 5 : 100; popRedraw(); });
    const fk = $('#flK', m); if (fk) fk.onchange = e => { if (faceLd.type === 'N') faceLd.kind = e.target.value; else faceLd.kindH = e.target.value; };
    const add = $('#flAdd', m); if (add) add.onclick = () => {
      if (S.loads.mode === 'direct') { toast('Tryb sił obliczeniowych wprost – przełącz „Sposób zadania obciążeń” w Danych.', 4000); return; }
      const v = parseNum($('#flV', m).value); if (v === null) { $('#flV', m).classList.add('bad'); return; }
      faceLd.v = v; const zEl = $('#flZ', m), zr = zEl ? zEl.value.trim() : '', z = zr === '' ? '' : parseNum(zr); faceLd.z = z === null ? '' : z;
      const kind = faceLd.type === 'N' ? faceLd.kind : faceLd.kindH, ax = dimK === 'h' ? 'h' : 'b';
      const o = { pm: kind === 'wind', N: 0 };
      if (faceLd.type === 'N') { const er = $('#flE', m).value.trim(), e = er === '' ? (dimK === 'b' ? S.geom.b : S.geom.h) / 2 : parseNum(er); faceLd.e = er; o.N = v; o['e' + ax] = sgn * Math.abs(e || 0); if (z !== '' && z !== null) o.zN = z; o.name = `Siła na boku ${E.FACE_N[k]}${z !== '' && z !== null ? ` (z = ${fmt(z, 2)} m)` : ''}`; }
      else if (faceLd.type === 'q') { o['q' + ax] = -sgn * Math.abs(v); o.name = `Parcie na bok ${E.FACE_N[k]}`; }
      else { o['H' + ax] = -sgn * Math.abs(v); if (z !== '' && z !== null) o.zH = z; o.name = `Siła pozioma na bok ${E.FACE_N[k]}`; }
      S.loads.items.push(E.normItem(E.newItem(kind, o))); changed(false); loadPopup(S.loads.items.length - 1);
    };
  });
}
function cornerPopup() {
  if (R.g.round) return ringPopup('out');
  const poly = POLY(S), W = { set: !!S.reb.set, rb: JSON.parse(JSON.stringify(S.reb.set ? S.reb : seedReb())) };
  const nC = poly ? R.lay.bars.filter(q => q.corner).length || 4 : 4;
  rebZone({
    title: poly ? 'Pręty w narożach i przecięciach strzemion' : 'Pręty narożne', zoneLbl: 'naroży',
    empty: () => !W.set,
    rows: () => !W.set ? emptyHTML() : `<div class="zl"><h5>${poly ? 'Naroża i przecięcia obrysów strzemion' : 'Naroża przekroju'}</h5><div class="zg"><span class="zfix">${nC}</span><span>×</span><select data-zdc aria-label="średnica">${dOptsZ(W.rb.dc)}</select><span>${poly ? 'w narożach i przecięciach' : 'narożne'}</span></div><p class="hint keep">W każdym narożu przekroju co najmniej jeden pręt (9.5.2(4)); pręty narożne są utrzymane strzemieniem. Pręty pośrednie – kliknij ${poly ? 'krawędź' : 'bok'} przekroju.</p></div>`,
    hl: b => !!b.corner,
    state: () => stateWith(Object.assign({}, W.rb, { set: true })),
    bind: (m, draw) => { bindSeed(m, W, draw, rb => { W.set = true; W.rb = rb; }); const el = $('[data-zdc]', m); if (el) el.onchange = e => { W.rb.dc = +e.target.value; draw(); }; },
    apply: () => { if (!W.set) return; if (!S.reb.set) Object.assign(S.reb, W.rb); S.reb.set = true; S.reb.dc = W.rb.dc; barSel = []; },
  });
}
function edgePopup(ei) {
  const e0 = (R.lay.edges || []).find(q => q.ei === ei) || {}, W = { set: !!S.reb.set, rb: JSON.parse(JSON.stringify(S.reb.set ? S.reb : seedReb())) };
  W.rb.edge = W.rb.edge || {};
  rebZone({
    title: 'Krawędź przekroju – pręty pośrednie', zoneLbl: 'krawędzi',
    empty: () => !W.set,
    rows: () => {
      if (!W.set) return emptyHTML();
      const ov = W.rb.edge[ei] || {};
      return `<div class="zl"><h5>Krawędź ${e0.hz ? 'pozioma' : 'pionowa'}<span class="sp"></span></h5>
        <div class="zg"><select data-zn aria-label="liczba prętów"><option value="auto" ${ov.n === undefined ? 'selected' : ''}>auto – rozstaw ≤ ${W.rb.sMax || '—'} mm</option>${rng(0, 20, 1).map(v => `<option value="${v}" ${ov.n === v ? 'selected' : ''}>${v}</option>`).join('')}</select><span>×</span><select data-zd aria-label="średnica"><option value="auto" ${!ov.d ? 'selected' : ''}>⌀${W.rb.dm} (jak pośrednie)</option>${dOptsZ(ov.d || 0)}</select><span>pośrednie</span></div>
        <div class="zg"><span>Rozmieszczenie</span><span class="mut">równomiernie między prętami w narożach i przecięciach strzemion</span></div>
        <div class="zg" id="zInfo"></div></div>`;
    },
    info: RR => { const e = (RR.lay.edges || []).find(q => q.ei === ei); return e ? `<span class="okm">długość między prętami utrzymanymi ${fmt(e.len || 0, 0)} mm · ${e.n || 0} prętów pośrednich ⌀${e.d || W.rb.dm} · rozstaw osiowy ≤ ${fmt(e.ctc || 0, 0)} mm</span>` : ''; },
    hl: b => b.edge === ei,
    state: () => stateWith(Object.assign({}, W.rb, { set: true })),
    bind: (m, draw) => {
      bindSeed(m, W, draw, rb => { W.set = true; W.rb = rb; W.rb.edge = W.rb.edge || {}; });
      const set = (key, v) => { const o = Object.assign({}, W.rb.edge[ei] || {}); if (v === 'auto') delete o[key]; else o[key] = +v; if (Object.keys(o).length) W.rb.edge[ei] = o; else delete W.rb.edge[ei]; draw(); };
      const n = $('[data-zn]', m), d = $('[data-zd]', m); if (n) n.onchange = e => set('n', e.target.value); if (d) d.onchange = e => set('d', e.target.value);
    },
    apply: all => { if (!W.set) return; if (all) { const o = W.rb.edge[ei]; W.rb.edge = {}; if (o) (R.lay.edges || []).forEach(q => { W.rb.edge[q.ei] = Object.assign({}, o); }); } Object.assign(S.reb, W.rb, { set: true }); barSel = []; },
    allLbl: 'Zastosuj do wszystkich krawędzi', allTip: 'Liczba i średnica prętów pośrednich tej krawędzi na wszystkich krawędziach (puste – wg rozstawu s_max)',
  });
}
function ringPopup() {
  const ring = SHP(S) === 'ring', W = { set: !!S.reb.set, rb: JSON.parse(JSON.stringify(S.reb.set ? S.reb : seedReb())) };
  rebZone({
    title: ring ? 'Pręty na obwodach przekroju pierścieniowego' : 'Pręty na obwodzie', zoneLbl: 'obwodów',
    empty: () => !W.set,
    rows: () => {
      if (!W.set) return emptyHTML('');
      const rb = W.rb;
      let h = `<div class="zl"><h5>${ring ? 'Obwód zewnętrzny (warstwa 1)' : 'Obwód'}</h5><div class="zg"><select data-zn="out" aria-label="liczba prętów">${nOptsZ(rb.nc, 4, 40)}</select><span>×</span><select data-zd="out" aria-label="średnica">${dOptsZ(rb.dc)}</select><span>równomiernie na obwodzie</span></div></div>`;
      if (ring) h += rb.nci ? `<div class="zl"><h5>Obwód wewnętrzny (warstwa 2)<span class="sp"></span><button class="del sm" data-zdl title="Usuń warstwę wewnętrzną">×</button></h5><div class="zg"><select data-zn="in" aria-label="liczba prętów">${nOptsZ(rb.nci, 4, 40)}</select><span>×</span><select data-zd="in" aria-label="średnica"><option value="0" ${rb.dci ? '' : 'selected'}>⌀${rb.dc} (jak zewnętrzny)</option>${dOptsZ(rb.dci || 0)}</select></div></div>` : `<div><button class="addb" data-zaddl>+ dodaj warstwę (obwód wewnętrzny)</button></div>`;
      h += `<div class="zg" id="zInfo"></div><p class="hint keep">W słupie okrągłym co najmniej 4 pręty (9.5.2(4)), zalecane ≥ 6; odstęp w świetle ≥ max(⌀; d<sub>g</sub> + 5; 20 mm) (8.2(2)).</p>`;
      return h;
    },
    info: RR => { const F = RR.lay.faces && RR.lay.faces.c; if (!F) return ''; const cl = F.clearOut !== undefined ? F.clearOut : F.clear, ok = F.clear >= RR.lay.smin - 0.5;
      return `<span class="${ok ? 'okm' : 'iss'}">rozstaw osiowy ${fmt(F.ctc, 0)} mm, w świetle ${fmt(cl, 0)} mm${F.ctcIn ? `; wewnętrzny ${fmt(F.ctcIn, 0)} / ${fmt(F.clearIn, 0)} mm` : ''} (wymagane ≥ ${fmt(RR.lay.smin, 0)} mm)</span>`; },
    hl: () => true,
    state: () => stateWith(Object.assign({}, W.rb, { set: true })),
    bind: (m, draw) => {
      bindSeed(m, W, draw, rb => { W.set = true; W.rb = rb; });
      $$('[data-zn]', m).forEach(el => el.onchange = e => { W.rb[el.dataset.zn === 'in' ? 'nci' : 'nc'] = +e.target.value; draw(); });
      $$('[data-zd]', m).forEach(el => el.onchange = e => { W.rb[el.dataset.zd === 'in' ? 'dci' : 'dc'] = +e.target.value; draw(); });
      const ad = $('[data-zaddl]', m); if (ad) ad.onclick = () => { W.rb.nci = Math.max(4, Math.round(W.rb.nc * 0.6)); W.rb.dci = 0; draw(); };
      const dl = $('[data-zdl]', m); if (dl) dl.onclick = () => { W.rb.nci = 0; draw(); };
    },
    apply: () => { if (!W.set) return; Object.assign(S.reb, W.rb, { set: true }); barSel = []; },
  });
}
function covPopup() {
  fieldPopup('Otulina zbrojenia (4.4.1)', POP.cov, 'cov', () => `<div class="hint">${exDetails('Otulina nominalna c<sub>nom</sub> = c<sub>min</sub> + Δc<sub>dev</sub> (4.1), c<sub>min</sub> = max(c<sub>min,b</sub>; c<sub>min,dur</sub> + Δc<sub>dur,γ</sub> − Δc<sub>dur,st</sub> − Δc<sub>dur,add</sub>; 10 mm) (4.2). c<sub>min,b</sub> – ze względu na przyczepność: średnica pręta (pręty podłużne) albo strzemienia (tab. 4.2); c<sub>min,dur</sub> – ze względu na trwałość: klasa ekspozycji i klasa konstrukcji (tab. 4.3N, 4.4N; klasa S4 dla 50 lat, korekty wg klasy betonu). Otulina podawana do strzemion (zbrojenia najbliższego powierzchni); pręty podłużne mają otulinę c<sub>nom</sub> + ⌀<sub>t</sub>. Otulina poszczególnych boków – puste pole: jak dla całego przekroju; większa np. przy ścianie zewnętrznej albo odporności ogniowej z jednej strony; mniejsza od wymaganej – warunek niespełniony.', 'Objaśnienie otuliny')}</div>`);
}
// tablica pól przekroju prętów (n × A_s)
function areasPopup() {
  const m = $('#modal'), ds = E.BAR_DIAS.filter(d => d >= 6), need = R && R.AsMin ? R.AsMin : 0;
  const rows = ds.map(d => `<tr><td><b>⌀${d}</b></td>${rng(1, 12, 1).map(n => { const A = n * E.area(d); return `<td class="n ${need && A >= need ? 'ok' : ''}">${fmt(A, 0)}</td>`; }).join('')}<td class="n">${fmt(E.massPerM(d), 3)}</td></tr>`).join('');
  m.innerHTML = `<div class="dlg wide"><h3>Pola przekroju prętów A<sub>s</sub> [mm²]</h3><p class="hint keep">Kolumny – liczba prętów; ${need ? `wyróżnione – pola ≥ A<sub>s,min</sub> = ${fmt(need, 0)} mm² tego słupa; ` : ''}ostatnia kolumna – masa 1 m pręta.</p><div class="tscroll"><table class="sched areas"><thead><tr><th>⌀</th>${rng(1, 12, 1).map(n => `<th>${n}</th>`).join('')}<th>kg/m</th></tr></thead><tbody>${rows}</tbody></table></div><div class="dbtn"><button class="btn pri" id="arClose">Zamknij</button></div></div>`;
  m.style.display = 'flex'; $('#arClose', m).onclick = closeModal;
}
// niespełnione warunki → części przekroju podświetlone na czerwono (do kliknięcia)
const zfOff = new Set();
function failMarks() {
  if (!R || !R.checks || R.bare || !R.lay.n) return [];
  const out = new Map(), L = R.lay, g = R.g;
  const add = (sel, c) => { if (!out.has(sel)) out.set(sel, []); out.get(sel).push(c.key); };
  const bars = d => g.round ? ['.ringz'] : g.isPoly ? ['.facez', '.cornz'] : d === 'y' ? ['.facez[data-z="f:top"]', '.facez[data-z="f:bot"]', '.cornz'] : d === 'z' ? ['.facez[data-z="f:lft"]', '.facez[data-z="f:rgt"]', '.cornz'] : ['.facez', '.cornz'];
  R.checks.filter(c => c.status === 'fail').forEach(c => {
    const id = c.id;
    if (id === 'cnom') return add('.covz', c);
    if (id === 'cnomF' && c.at && c.at.face) return add(`.covz[data-z="cv:${c.at.face}"]`, c);
    if (['tied', 'st', 'st2', 'phit', 'Vy', 'Vz'].includes(id)) { add('.inz', c); add('.tieh', c); return; }
    if (id === 'sp') { if (!g.round && !g.isPoly) E.FACES.filter(k => L.faces[k].clear < L.smin - 0.5).forEach(k => add(`.facez[data-z="f:${k}"]`, c)); else bars('').forEach(q => add(q, c)); return; }
    if (/^fire/.test(id)) { add('.covz', c); return; }
    if (['My', 'Mz', 'Nmax', 'biax', 'biaxF', 'asmin', 'asmax', 'asmaxl', 'phimin', 'nbars', 'fit', 'wk', 'ssk'].includes(id)) bars(id === 'My' ? 'y' : id === 'Mz' ? 'z' : '').forEach(q => add(q, c));
  });
  return [...out.entries()].map(([sel, ks]) => ({ sel, key: sel + '|' + ks.sort().join(',') }));
}
function applyFailMarks(root) {
  if (!root) return;
  failMarks().forEach(q => { if (zfOff.has(q.key)) return; $$('svg.secedit ' + q.sel, root).forEach(el => { el.classList.add('zfail'); el.dataset.zf = q.key; }); });
}
document.addEventListener('pointerdown', e => { const z = e.target.closest && e.target.closest('.zfail'); if (!z) return; zfOff.add(z.dataset.zf); $$('.zfail').forEach(x => { if (x.dataset.zf === z.dataset.zf) x.classList.remove('zfail'); }); }, true);
// zaznaczanie i usuwanie prętów w przekroju (klik – zaznacz, Ctrl/Shift + klik – kilka, Delete – usuń, Esc – anuluj)
let barSel = [];
function barSelPaint() {
  $$('.barhit.on').forEach(c => c.classList.remove('on')); $$('.barbar').forEach(e => e.remove());
  const svg = $('#p-sec svg.secedit'); if (!svg || !R || !R.lay) { barSel = []; return; }
  barSel = barSel.filter(i => R.lay.bars[i]);
  if (!barSel.length) return;
  barSel.forEach(i => { const c = $(`.barhit[data-bi="${i}"]`, svg); if (c) c.classList.add('on'); });
  const ds = barSel.map(i => { const b = R.lay.bars[i]; return `⌀${b.d}${b.corner ? ' narożny' : b.layer === 2 ? ' (warstwa 2)' : ''}`; });
  const bar = document.createElement('div'); bar.className = 'barbar';
  const selB = barSel.map(i => R.lay.bars[i]), inner = !R.g.round && !R.g.isPoly && selB.length === 2 && selB.every(b => !b.corner) && sideGrp(selB[0]) && sideGrp(selB[0]) === sideGrp(selB[1]);
  const pinBtn = !R.g.round && selB.some(b => !b.corner && !b.layer) ? `<button class="btn sm" data-bpin="1" title="Dodaj lub usuń szpilki przy zaznaczonych prętach (klawisz S) – układ strzemion ręczny">⟂ Szpilka (S)</button>` : '';
  bar.innerHTML = `<span>Zaznaczono ${barSel.length === 1 ? 'pręt' : barSel.length + (barSel.length % 10 >= 2 && barSel.length % 10 <= 4 && (barSel.length % 100 < 12 || barSel.length % 100 > 14) ? ' pręty' : ' prętów')}: <b>${esc(ds.join(', '))}</b></span>${pinBtn}${inner ? `<button class="btn sm" data-binner="1" title="Strzemię wewnętrzne obejmujące zaznaczone pręty (i pręty naprzeciw)">▭ Strzemię wewnętrzne</button>` : ''}<button class="btn sm danger" data-bdel="1" title="Usuń zaznaczone pręty (klawisz Delete)">Usuń (Delete)</button><button class="btn sm" data-besc="1" title="Anuluj zaznaczenie (Esc)">Anuluj</button>`;
  const host = svg.closest('.secbox') || svg.closest('.box') || svg.parentElement; host.appendChild(bar);
}
function deleteSelBars() {
  if (!barSel.length || !R || !R.lay) return;
  const L = R.lay, g = R.g, sel = barSel.map(i => L.bars[i]).filter(Boolean); let n = 0, skip = 0;
  if (g.circ) { const k = Math.min(sel.length, Math.max(0, S.reb.nc - 4)); S.reb.nc -= k; n = k; skip = sel.length - k; }
  else if (g.ring) { const o = sel.filter(b => b.side !== 'in').length, i2 = sel.filter(b => b.side === 'in').length; const ko = Math.min(o, Math.max(0, S.reb.nc - 4)); S.reb.nc -= ko; let ni = S.reb.nci - i2; if (ni > 0 && ni < 4) ni = 0; n = ko + (S.reb.nci - Math.max(0, ni)); S.reb.nci = Math.max(0, ni); skip = sel.length - n; }
  else if (g.isPoly) { const cnt = {}; sel.forEach(b => { if (b.corner || b.edge === undefined) { skip++; return; } cnt[b.edge] = (cnt[b.edge] || 0) + 1; });
    Object.entries(cnt).forEach(([ei, k]) => { const e = (L.edges || []).find(q => q.ei === +ei); const cur = e ? e.n : 0; S.reb.edge[ei] = Object.assign({}, S.reb.edge[ei] || {}, { n: Math.max(0, cur - k) }); n += Math.min(k, cur); }); }
  else { ensurePF(); sel.forEach(b => { const f = S.reb.fc[b.side]; if (b.corner || !f) { skip++; return; }
      if (b.layer === 2) { if (f.L2 && f.L2.n > 0) { f.L2.n--; n++; if (!f.L2.n) delete f.L2; } return; }
      if (f.n2 > 0 && +b.d === +f.d2 && +f.d2 !== +f.d) { f.n2--; n++; if (!f.n2) { delete f.n2; delete f.d2; } }
      else if (f.n > 0) { f.n--; n++; if (!f.n && f.n2 > 0) { f.n = f.n2; f.d = f.d2; delete f.n2; delete f.d2; } }
      else if (f.n2 > 0) { f.n2--; n++; if (!f.n2) { delete f.n2; delete f.d2; } }
      if (f.place === 'man') { delete f.place; delete f.xs; } }); }
  barSel = []; $$('.barbar').forEach(e => e.remove());
  if (n) changed(true);
  toast(n ? `Usunięto ${n} ${n === 1 ? 'pręt' : n < 5 ? 'pręty' : 'prętów'} – pozostałe pręty na boku rozmieszczone równomiernie.${skip ? ` Pręty narożne (lub minimalna liczba prętów na obwodzie) pozostały – wymagane 9.5.2(4).` : ''}` : 'Pręty narożne i minimalna liczba prętów są wymagane (9.5.2(4)) – zmień ich średnicę, klikając naroże.', 4500);
}
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('#p-sec .barhit');
  if (c) { e.preventDefault(); e.stopPropagation(); const bi = +c.dataset.bi, i = barSel.indexOf(bi);
    if (e.ctrlKey || e.metaKey || e.shiftKey) { if (i >= 0) barSel.splice(i, 1); else barSel.push(bi); }
    else barSel = i >= 0 && barSel.length === 1 ? [] : [bi];
    barSelPaint(); return; }
  if (e.target.closest && e.target.closest('[data-bdel]')) { e.preventDefault(); deleteSelBars(); return; }
  if (e.target.closest && e.target.closest('[data-bpin]')) { e.preventDefault(); const s0 = barSel.slice(); barSel = []; tieTogglePin(s0); return; }
  if (e.target.closest && e.target.closest('[data-binner]')) { e.preventDefault(); const [a, b] = barSel.map(i => R.lay.bars[i]); barSel = []; tieAddInner(a, b); return; }
  if (e.target.closest && e.target.closest('[data-besc]')) { e.preventDefault(); barSel = []; barSelPaint(); return; }
  if (e.target.closest && e.target.closest('[data-edgeclr]')) { e.preventDefault(); S.reb.edge = {}; changed(true); }
}, true);
document.addEventListener('keydown', e => {
  if (!barSel.length) return;
  if (e.target && e.target.closest && e.target.closest('input, textarea, select')) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelBars(); }
  else if ((e.key === 's' || e.key === 'S') && !e.ctrlKey && !e.metaKey && R && R.g && !R.g.round) { e.preventDefault(); const s0 = barSel.slice(); barSel = []; tieTogglePin(s0); }
  else if (e.key === 'Escape') { barSel = []; barSelPaint(); e.stopPropagation(); }
}, true);

/* --------------------------------------------------------- zakładka Wykresy */
function renderCharts(el) {
  if (!R || R.errors.length || !R.res.length) { el.innerHTML = errBox() || '<p class="hint">Brak kombinacji – dodaj obciążenia.</p>'; return; }
  const res = R.res;
  const oc = d => selCombo !== null ? res[selCombo] : govOf(d);
  let h = `<div class="dsumx"></div><div class="h2">Wykresy na wysokości słupa <small>schemat, reakcje, M, V i N; niżej – krzywe interakcji N–M i tabela kombinacji (kliknij punkt na krzywej lub wiersz tabeli – wybór kombinacji)</small></div>`;
  // wykresy na wysokości słupa: obwiednia kombinacji SGN (max / min) – jak w BelkaŻB, kombinacja (składniki M_Ed: M₀, e_i, II rząd),
  // pojedyncze obciążenie (charakterystyczne) albo – „bez obwiedni” – wszystkie obciążenia osobno (G razem, każde oddziaływanie zmienne)
  const src = chSrc === 'comb' ? 'comb' : typeof chSrc === 'number' && R.items[chSrc] ? chSrc : 'env';
  h += `<label class="chk sm" style="margin:6px 0 6px"><input type="checkbox" id="noComb" ${noComb ? 'checked' : ''}><span>Wykresy M i V bez obwiedni – od poszczególnych obciążeń (wartości charakterystyczne, bez kombinacji); odznaczone – obwiednie kombinacji SGN</span></label>`;
  h += `<div class="rebbar"><span class="ttl">Wykresy na wysokości:</span><select id="chSrc" ${noComb ? 'disabled title="Odznacz „bez obwiedni”, aby wybrać"' : ''}><option value="env" ${src === 'env' ? 'selected' : ''}>obwiednia kombinacji SGN (max / min)</option><option value="comb" ${src === 'comb' ? 'selected' : ''}>kombinacja ${selCombo !== null ? 'wybrana' : 'decydująca'} – składniki momentu (M₀, eᵢ, II rząd)</option>${R.items.map((it, k) => `<option value="${k}" ${src === k ? 'selected' : ''}>obciążenie ${esc(it.id)} – ${esc(it.name || '')} (charakterystyczne)</option>`).join('')}</select><button class="btn sm" id="pinClr" style="display:none" title="Usuń wszystkie znaczniki z wykresów (albo prawy przycisk myszy na wykresie)">Usuń znaczniki</button><span class="hint keep" style="margin:0">Najedź kursorem – wartości na danej wysokości na wszystkich wykresach; kliknij – znacznik; kliknij wartość znacznika – jak obliczono; prawy przycisk – usuń znaczniki.</span></div><div class="flex">`;
  // schemat statyczny z obciążeniami (jak w BelkaŻB – nad wykresami): obie płaszczyzny, klik w obciążenie – zmiana
  h += `<div class="box schch"><div class="schpair">${['y', 'z'].map(d => `<div class="schemewrap">${Dw.schemeSVG(R, S, d, { W: 230, H: 470, mb: 36, diag: 'none', combo: selCombo === null ? undefined : selCombo, dims: true, cxf: 0.5 })}</div>`).join('')}</div><p class="hint keep" style="max-width:470px">Schemat statyczny i obciążenia (charakterystyczne, każde osobno) – kliknij obciążenie, aby je zmienić; podporę – warunki podparcia.</p></div>`;
  // reakcje podporowe – obwiednia SGN, charakterystyczne od G i obciążeń zmiennych; tabela od poszczególnych obciążeń
  h += `<div class="box reacbox"><div class="h2" style="margin:0 0 4px">Reakcje podporowe<small>R<sub>Ed</sub> – obwiednia SGN (max / min, z e<sub>i</sub> i II rzędem); N<sub>k</sub> – charakterystyczne; H dodatnie w kierunku osi y / z (siły działające na słup)</small></div>${Dw.reacSVG(R, { W: 400 })}${reacTableHTML(selCombo)}</div>`;
  const n = 40, Hc = 400;
  if (noComb) {
    // bez kombinacji: G (wszystkie stałe razem, z ciężarem własnym) i każde oddziaływanie zmienne osobno (grupa – jedno); dwukierunkowe – linia przerywana (−)
    const pal = ['#1d5bb8', '#1d7f3c', '#6a3fb5', '#0e8fa8', '#b5651d', '#8a2027'], zero = () => new Array(n + 1).fill(0), acts = [], byAct = {};
    const G = { l: 'G (stałe)', c: '#4a5466', w: 2, M: { y: zero(), z: zero() }, V: { y: zero(), z: zero() }, N: zero() };
    R.items.forEach((it, k) => {
      const dd = R.dists[k]; let A;
      if (it.perm) A = G;
      else { const key = it.act || 's:' + k; A = byAct[key]; if (!A) { A = byAct[key] = { l: (it.act && it.act.startsWith('g:') ? (it.gname || it.id) : `${it.id} ${it.name || ''}`).trim().slice(0, 24), c: pal[acts.length % pal.length], w: 1.4, pm: !!it.pm, M: { y: zero(), z: zero() }, V: { y: zero(), z: zero() }, N: zero() }; acts.push(A); } }
      ['y', 'z'].forEach(d => { if (dd.sw) return; for (let i = 0; i <= n; i++) { A.M[d][i] += dd[d].M[i] / 1e6; A.V[d][i] += dd[d].V[i] / 1e3; } });
      for (let i = 0; i <= n; i++) { const xi = i / n; A.N[i] += (dd.sw ? R.g.selfW * R.g.L * (1 - xi) : dd.Ntop + (dd.Npt && xi * R.g.L < dd.Npt.a - 0.5 ? dd.Npt.P : 0)) / 1e3; }
    });
    const all = [G, ...acts], nz = v => v.some(x => Math.abs(x) > 1e-6);
    const ser = get => all.flatMap(A => { const v = get(A); if (!nz(v) && A !== G) return []; const out = [{ v, c: A.c, l: A.l, w: A.w }]; if (A.pm && nz(v)) out.push({ v: v.map(x => -x), c: A.c, w: A.w, dash: '5 3' }); return out; });
    const mks = (se, dp) => se.filter(q => q.l).flatMap(q => { const sc = Math.max(1e-9, ...se.flatMap(z => z.v.map(Math.abs))), i = q.v.reduce((a, v, j) => (Math.abs(v) > Math.abs(q.v[a]) ? j : a), 0); return Math.abs(q.v[i]) > 0.03 * sc ? [{ xi: i / n, v: q.v[i], l: fmt(q.v[i], dp === undefined ? 1 : dp), c: q.c }] : []; });
    ['y', 'z'].forEach(d => { const se = ser(A => A.M[d]); h += `<div class="box">${Dw.heightChart({ W: 270, H: Hc, L: R.g.L, key: 'M' + d, cu: 'kNm', title: `M_${d} – płaszczyzna ${PL(d)} [kNm] (charakt.)`, unit: `M_${d} [kNm]`, series: se, marks: mks(se) })}</div>`; });
    ['y', 'z'].forEach(d => { const se = ser(A => A.V[d]); h += `<div class="box">${Dw.heightChart({ W: 250, H: Hc, L: R.g.L, key: 'V', cu: 'kN', title: `V_${PL(d)} – płaszczyzna ${PL(d)} [kN] (charakt.)`, unit: `V_${PL(d)} [kN]`, series: se, marks: mks(se) })}</div>`; });
    { const se = all.filter(A => nz(A.N) || A === G).map(A => ({ v: A.N, c: A.c, l: A.l, w: A.w })); h += `<div class="box">${Dw.heightChart({ W: 230, H: Hc, L: R.g.L, key: 'N', cu: 'kN', dp: 0, title: 'N [kN] (charakt.)', unit: 'N [kN]', series: se, marks: mks(se, 0) })}<p class="hint keep" style="max-width:230px">Wartości charakterystyczne I rzędu, bez współczynników, imperfekcji i efektów II rzędu. Obciążenia dwukierunkowe (±) – linia przerywana: znak przeciwny.</p></div>`; }
  } else if (src === 'env') {
    // obwiednie kombinacji SGN: M_Ed (z e_i i II rzędem) max / min, M_0Ed (I rząd), M_k (kombinacje charakterystyczne); V_Ed, N_Ed max / min
    const ev = Dw.envData(R), selO = selCombo !== null ? res[selCombo] : null, K = (R.combos.K || []).length > 0;
    const cRow = (lab, arr, idx, unit, dp) => { const i = arr.reduce((a, v, j) => (lab.includes('min') ? (v < arr[a] ? j : a) : (v > arr[a] ? j : a)), 0), ci = idx[i]; const q = res[ci]; return `<tr ${q ? `data-selc="${ci}" style="cursor:pointer" title="Kliknij – pokaż tę kombinację"` : ''}><td>${lab}</td><td class="val">${fmt(arr[i], dp === undefined ? 1 : dp)} ${unit}</td><td><small>x = ${fmt(i / n * R.g.L / 1000, 2)} m${q ? ` · ${cnm(q.c.name)}` : ''}</small></td></tr>`; };
    ['y', 'z'].forEach(d => {
      const e = ev[d], se = [{ v: e.Mx, c: Dw.C.red, fill: Dw.C.red, w: 2, l: 'M_Ed,max' }, { v: e.Mn, c: Dw.C.red, fill: Dw.C.red, w: 2, l: 'M_Ed,min' }, { v: e.M0x, c: Dw.C.acc, dash: '6 3', w: 1.2, l: 'M_0Ed,max' }, { v: e.M0n, c: Dw.C.acc, dash: '6 3', w: 1.2, l: 'M_0Ed,min' }];
      const lg = [{ l: 'M_Ed max/min', c: Dw.C.red }, { l: 'M_0Ed (I rz.)', c: Dw.C.acc, dash: '6 3' }];
      if (K) { se.push({ v: e.Mkx, c: Dw.C.ok, dash: '2 3', w: 1.2, l: 'M_k,max' }, { v: e.Mkn, c: Dw.C.ok, dash: '2 3', w: 1.2, l: 'M_k,min' }); lg.push({ l: 'M_k (char.)', c: Dw.C.ok, dash: '2 3' }); }
      if (selO) { se.push({ v: Dw.momentSeries(R, selO, d).tot, c: '#1b2230', w: 1.3, l: `M_Ed (${selCombo + 1})` }); lg.push({ l: `komb. ${selCombo + 1}`, c: '#1b2230' }); }
      h += `<div class="box">${Dw.heightChart({ W: 270, H: Hc, L: R.g.L, key: 'M' + d, cu: 'kNm', title: `M_${d} – płaszczyzna ${PL(d)} [kNm] – obwiednia`, unit: `M_${d} [kNm]`, series: se, legend: lg, marks: Dw.envMarks(e.Mx, e.Mn, Dw.C.red, '#9a3b40') })}
        <table class="kv xres envtab">${cRow('M<sub>Ed,max</sub>', e.Mx, e.Mxi, 'kNm')}${cRow('M<sub>Ed,min</sub>', e.Mn, e.Mni, 'kNm')}${cRow('M<sub>0Ed,max</sub>', e.M0x, e.M0xi, 'kNm')}${cRow('M<sub>0Ed,min</sub>', e.M0n, e.M0ni, 'kNm')}</table></div>`;
    });
    { const ey = ev.y, ez = ev.z, se = [{ v: ey.Vx, c: Dw.C.red, w: 1.8, l: 'V_h,max' }, { v: ey.Vn, c: Dw.C.red, w: 1.8, l: 'V_h,min' }, { v: ez.Vx, c: Dw.C.vio, w: 1.8, l: 'V_b,max' }, { v: ez.Vn, c: Dw.C.vio, w: 1.8, l: 'V_b,min' }];
      const mk = Dw.envMarks(ey.Vx, ey.Vn, Dw.C.red).concat(Dw.envMarks(ez.Vx, ez.Vn, Dw.C.vio));
      h += `<div class="box">${Dw.heightChart({ W: 250, H: Hc, L: R.g.L, key: 'V', cu: 'kN', title: 'V_Ed [kN] – obwiednia', unit: 'V [kN]', series: se, legend: [{ l: 'V_h max/min', c: Dw.C.red }, { l: 'V_b max/min', c: Dw.C.vio }], marks: mk })}
        <table class="kv xres envtab">${cRow('V<sub>h,max</sub>', ey.Vx, ey.Vxi, 'kN')}${cRow('V<sub>h,min</sub>', ey.Vn, ey.Vni, 'kN')}${cRow('V<sub>b,max</sub>', ez.Vx, ez.Vxi, 'kN')}${cRow('V<sub>b,min</sub>', ez.Vn, ez.Vni, 'kN')}</table></div>`; }
    { const eN = ev.N, se = [{ v: eN.Nx, c: Dw.C.vio, fill: Dw.C.vio, w: 1.8, l: 'N_Ed,max' }, { v: eN.Nn, c: Dw.C.vio, dash: '5 3', w: 1.4, l: 'N_Ed,min' }];
      h += `<div class="box">${Dw.heightChart({ W: 210, H: Hc, L: R.g.L, key: 'N', cu: 'kN', dp: 0, title: 'N_Ed [kN] – obwiednia', unit: 'N [kN]', series: se, legend: [{ l: 'max', c: Dw.C.vio }, { l: 'min', c: Dw.C.vio, dash: '5 3' }], marks: Dw.envMarks(eN.Nx, eN.Nn, Dw.C.vio, Dw.C.vio, 0) })}<p class="hint keep" style="max-width:210px">Obwiednie wszystkich ${res.length} kombinacji SGN: M<sub>Ed</sub> z imperfekcją e<sub>i</sub> i efektami II rzędu (kierunek niekorzystny – jak w obliczeniach), M<sub>0Ed</sub> – I rząd${K ? ', M<sub>k</sub> – kombinacje charakterystyczne (SGU)' : ''}. Kliknij wiersz tabeli – kombinacja decydująca w tym miejscu.</p></div>`; }
  } else if (src === 'comb') {
    ['y', 'z'].forEach(d => {
      const o = oc(d), ms = Dw.momentSeries(R, o, d), r = o[d];
      const mk = r.secs.map(s => ({ xi: s.xi, v: (s.sg || 1) * s.M / 1e6 * (Math.sign(ms.tot[Math.round(s.xi * 40)] || 1) * (s.sg || 1)), l: fmt(s.M / 1e6, 1), c: Dw.C.red }));
      h += `<div class="box">${Dw.heightChart({ W: 270, H: Hc, L: R.g.L, key: 'M' + d, cu: 'kNm', title: `M_${d} – płaszczyzna ${PL(d)} [kNm]`, unit: `M_${d} [kNm]`, series: [{ v: ms.tot, c: Dw.C.red, fill: Dw.C.red, l: 'M_Ed' }, { v: ms.imp, c: Dw.C.warn, dash: '3 3', w: 1.2, l: '+ e_i' }, { v: ms.M0, c: Dw.C.acc, dash: '6 3', w: 1.3, l: 'M₀' }], marks: mk })}
        <table class="kv xres"><tr><td>Kombinacja</td><td colspan="2">${cnm(o.c.name)}</td></tr><tr><td>λ / λ<sub>lim</sub></td><td>${fmt(r.lam, 1)} / ${fmt(r.lamLim, 1)}</td><td>${r.slender ? 'smukły' : 'krępy'}</td></tr><tr><td>M<sub>0Ed</sub> / M<sub>2</sub></td><td>${fmt(r.M0Ed / 1e6, 1)} / ${isFinite(r.M2) ? fmt(r.M2 / 1e6, 1) : '∞'}</td><td>kNm</td></tr><tr><td>e<sub>i</sub> / φ<sub>ef</sub></td><td>${fmt(r.ei, 1)} mm / ${fmt(r.phiEf, 2)}</td><td></td></tr></table></div>`;
    });
    // siła poprzeczna (I rząd) i przyrost od II rzędu (pochodna M_Ed)
    { const V = d => { const o = oc(d); const v1 = Array.from(o.fr[d].V).map(x => x / 1e3); const v2 = Dw.vSeries(R, o, d); return { v1, v2 }; };
      const Vy = V('y'), Vz = V('z');
      h += `<div class="box">${Dw.heightChart({ W: 250, H: Hc, L: R.g.L, key: 'V', cu: 'kN', title: 'V_Ed [kN] – siła poprzeczna', unit: 'V [kN]', series: [{ v: Vy.v2, c: Dw.C.red, l: 'V_h' }, { v: Vz.v2, c: Dw.C.vio, l: 'V_b' }, { v: Vy.v1, c: Dw.C.red, dash: '4 3', w: 1, l: '' }, { v: Vz.v1, c: Dw.C.vio, dash: '4 3', w: 1, l: '' }] })}<p class="hint keep" style="max-width:250px">Linie ciągłe – V = dM<sub>Ed</sub>/dx (z imperfekcją i II rzędem), przerywane – I rząd. Płaszczyzna h – V<sub>h</sub>, b – V<sub>b</sub>.</p></div>`; }
    { const o = selCombo !== null ? res[selCombo] : govOf('y'), fr = o.fr; const Nv = []; for (let i = 0; i <= n; i++) Nv.push(fr.Nat(i / n) / 1e3);
      h += `<div class="box">${Dw.heightChart({ W: 200, H: Hc, L: R.g.L, key: 'N', cu: 'kN', dp: 0, title: 'N_Ed [kN]', unit: 'N [kN]', series: [{ v: Nv, c: Dw.C.vio, fill: Dw.C.vio, l: '' }], sl: 'N_Ed', marks: [{ xi: 0, v: Nv[0], l: fmt(Nv[0], 0), c: Dw.C.vio }, { xi: 1, v: Nv[n], l: fmt(Nv[n], 0), c: Dw.C.vio }] })}</div>`; }
    // mimośród dodatkowy (imperfekcja + II rząd): e = (M_Ed − M₀)/N_Ed
    { const e = d => { const o = oc(d), ms = Dw.momentSeries(R, o, d); return ms.tot.map((m, i) => { const N = o.fr.Nat(i / n); return N > 1 ? Math.abs(m - ms.M0[i]) * 1e6 / N : 0; }); };
      h += `<div class="box">${Dw.heightChart({ W: 230, H: Hc, L: R.g.L, key: 'e', cu: 'mm', title: 'e_i + e_2 [mm] – wygięcie', unit: 'e [mm]', series: [{ v: e('y'), c: Dw.C.red, l: 'e_h' }, { v: e('z'), c: Dw.C.vio, l: 'e_b' }] })}<p class="hint keep" style="max-width:230px">Mimośród dodatkowy (M<sub>Ed</sub> − M<sub>0</sub>)/N<sub>Ed</sub>: imperfekcja e<sub>i</sub> i ugięcie II rzędu e<sub>2</sub> w każdej płaszczyźnie.</p></div>`; }
  } else {
    const it = R.items[src], dd = R.dists[src];
    const Mk = d => dd.sw ? new Array(n + 1).fill(0) : Array.from(dd[d].M).map(v => v / 1e6), Vk = d => dd.sw ? new Array(n + 1).fill(0) : Array.from(dd[d].V).map(v => v / 1e3);
    const Nk = []; for (let i = 0; i <= n; i++) Nk.push(dd.sw ? R.g.selfW * R.g.L * (1 - i / n) / 1e3 : dd.Ntop / 1e3);
    ['y', 'z'].forEach(d => { h += `<div class="box">${Dw.heightChart({ W: 270, H: Hc, L: R.g.L, key: 'M' + d, cu: 'kNm', title: `M_${d} – ${esc(it.id)} [kNm] (charakt.)`, unit: `M_${d} [kNm]`, series: [{ v: Mk(d), c: Dw.C.acc, fill: Dw.C.acc, l: 'M_k' }] })}</div>`; });
    h += `<div class="box">${Dw.heightChart({ W: 250, H: Hc, L: R.g.L, key: 'V', cu: 'kN', title: `V – ${esc(it.id)} [kN] (charakt.)`, unit: 'V [kN]', series: [{ v: Vk('y'), c: Dw.C.red, l: 'V_h' }, { v: Vk('z'), c: Dw.C.vio, l: 'V_b' }] })}</div>`;
    h += `<div class="box">${Dw.heightChart({ W: 200, H: Hc, L: R.g.L, key: 'N', cu: 'kN', dp: 0, title: `N – ${esc(it.id)} [kN]`, unit: 'N [kN]', series: [{ v: Nk, c: Dw.C.vio, fill: Dw.C.vio, l: '' }], sl: 'N_k' })}<p class="hint keep" style="max-width:200px">${esc(it.name || '')}: wartości charakterystyczne (bez współczynników, imperfekcji i II rzędu).</p></div>`;
  }
  h += `</div>`;
  // krzywe interakcji N–M (pod wykresami – jak układ zakładki wykresów BelkaŻB: najpierw wykresy na długości elementu)
  h += `<div class="h2" style="margin-top:16px">Krzywe interakcji N–M <small>nośność przekroju przy zbrojeniu przyjętym; punkty – kombinacje SGN (kliknij punkt – wybór kombinacji)</small></div>`;
  h += `<div class="rebbar"><span class="ttl">Kombinacja:</span><select id="chCombo"><option value="">decydująca w każdej płaszczyźnie</option>${res.map((q, i) => `<option value="${i}" ${selCombo === i ? 'selected' : ''}>${cnm(q.c.name)} – η = ${isFinite(q.u) ? fmt(q.u * 100, 0) : '∞'}%</option>`).join('')}</select></div>`;
  h += `<div class="flex">`;
  if (!R.lay.n) h += `<p class="hint keep">Krzywe interakcji – po zadaniu zbrojenia podłużnego (zakładka Przekrój i zbrojenie: „Dobierz zbrojenie wymagane”).</p>`;
  ['y', 'z'].forEach(d => { if (R.lay.n) h += `<div class="box">${Dw.interactionSVG(R, d, { W: 430, H: 400, gov: oc(d).ci })}</div>`; });
  if (R.bx) {
    const ob = res.filter(q => q.biax.fib).reduce((a, q) => (!a || q.biax.fib.u > a.biax.fib.u ? q : a), null);
    const o = selCombo !== null ? res[selCombo] : ob;
    if (o) { const f = o.biax.fib || (() => { const s = o.biax.gov; const cs = s.gov; const sy = o.y.secs.find(q => q.key === s.key), sz = o.z.secs.find(q => q.key === s.key); return { N: s.N, My: cs.My * (sy.sg || 1), Mz: cs.Mz * (sz.sg || 1), u: NaN, key: s.key }; })();
      h += `<div class="box">${Dw.contourSVG(R, f.N, [{ x: f.Mz / 1e6, y: f.My / 1e6, c: Dw.C.red, r: 4.5, gov: true, l: isFinite(f.u) ? fmt(f.u * 100, 0) + '%' : '' }], { W: 380, H: 380 })}<p class="hint">Zginanie ukośne – kontur nośności przy N<sub>Ed</sub> = ${fmt(f.N / 1e3, 0)} kN (${f.key === 'base' ? 'podstawa' : f.key === 'top' ? 'głowica' : 'strefa środkowa'}), metoda włókien.</p></div>`; }
  }
  h += `</div>`;
  // tabela kombinacji
  h += `<div class="h2" style="margin-top:16px">Kombinacje SGN <small>${res.length} kombinacji · η – największe wykorzystanie (zginanie w obu płaszczyznach, zginanie ukośne)</small></div><div class="tscroll"><table class="ctab ccomb"><thead><tr><th>#</th><th>Kombinacja</th><th>Wzór</th><th style="text-align:right">N<sub>Ed</sub> [kN]</th><th style="text-align:right">M<sub>Ed,y</sub></th><th style="text-align:right">M<sub>Ed,z</sub></th><th style="text-align:right">η<sub>y</sub></th><th style="text-align:right">η<sub>z</sub></th><th style="text-align:right">5.39</th><th style="text-align:right">V<sub>Ed</sub> [kN]</th></tr></thead><tbody>`;
  const pc = v => isFinite(v) ? fmt(v * 100, 0) + '%' : '∞';
  res.forEach((q, i) => { h += `<tr data-selc="${i}" class="${selCombo === i ? 'selr' : ''}" style="cursor:pointer"><td>${i + 1}</td><td>${cnm(q.c.name)}</td><td><small>${esc(E.comboDesc(q.c, R.items))}</small></td><td class="val">${fmt(q.fr.Nbot / 1e3, 0)}</td><td class="val">${fmt(q.y.MEd / 1e6, 1)}</td><td class="val">${fmt(q.z.MEd / 1e6, 1)}</td><td class="val">${pc(q.y.u)}</td><td class="val">${pc(q.z.u)}</td><td class="val">${q.biax.req ? pc(q.biax.u539) : '—'}</td><td class="val">${fmt(Math.max(q.y.VEd, q.z.VEd) / 1e3, 1)}</td></tr>`; });
  h += `</tbody></table></div>`;
  el.innerHTML = h; renderDsum();
  $('#chCombo', el).onchange = e => { selCombo = e.target.value === '' ? null : +e.target.value; rendered = {}; renderActive(); };
  $('#chSrc', el).onchange = e => { const v = e.target.value; chSrc = v === 'env' || v === 'comb' ? v : +v; rendered.chart = false; renderActive(); };
  { const nc = $('#noComb', el); if (nc) nc.onchange = () => { noComb = nc.checked; try { localStorage.setItem('sz.nocomb', noComb ? '1' : '0'); } catch (e) { /* */ } const y = window.scrollY; rendered.chart = false; renderActive(); window.scrollTo(0, y); }; }
  bindHCursor(el);
  $$('[data-selc]', el).forEach(tr => tr.addEventListener('click', () => { selCombo = +tr.dataset.selc; rendered = {}; renderActive(); }));
  $$('circle[data-ci]', el).forEach(c => c.addEventListener('click', () => { selCombo = +c.dataset.ci; rendered = {}; renderActive(); }));
  $$('.schch [data-ld]', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); const li = g.dataset.li; if (li !== undefined && li !== '' && S.loads.items[+li]) loadPopup(+li); else loadsPick(g.dataset.ld, g.closest('svg').dataset.dir); }));
  $$('.schch [data-sch]', el).forEach(g => g.addEventListener('click', () => schPopup(g.dataset.sch)));
  $$('.schch .schcol', el).forEach(r => r.addEventListener('dblclick', ev => { const svg = r.closest('svg'), bb = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, py = vb.y + (ev.clientY - bb.top) * vb.height / bb.height; const z = Math.max(0, Math.min(+svg.dataset.l, (1 - (py - +svg.dataset.mt) / +svg.dataset.hh) * +svg.dataset.l)); colLoadPopup(r.dataset.col, Math.round(z / 50) * 50); }));
}

// wspólny kursor wykresów wysokościowych zakładki – wartości na wysokości kursora; kliknięcie – znacznik (≤ 8), ponowne kliknięcie
// przy znaczniku – usunięcie, prawy przycisk – usunięcie wszystkich; kliknięcie wartości znacznika – jak obliczono
const hPins = [];
const hsym = t => Dw.ss(String(t || ''));
function hY(c, xm) { return c.mt + (1 - xm / c.L) * (c.H - c.mt - c.mb); }
function hX(c, v) { return c.ml + (v - c.vmin) / (c.vmax - c.vmin) * (c.W - c.ml - c.mr); }
function bindHCursor(root) {
  const svgs = $$('svg.hchart', root); if (!svgs.length) return;
  const xmOf = (svg, ev) => { const c = Dw.CH[svg.dataset.cid]; if (!c) return null; const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; const py = vb.y + (ev.clientY - r.top) * vb.height / r.height; const xm = (1 - (py - c.mt) / (c.H - c.mt - c.mb)) * c.L; return xm < -1e-9 || xm > c.L + 1e-9 ? null : Math.max(0, Math.min(c.L, xm)); };
  const show = xm => svgs.forEach(svg => {
    const c = Dw.CH[svg.dataset.cid]; if (!c) return; const g = $('.cur', svg);
    if (xm === null) { g.style.display = 'none'; return; }
    const py = hY(c, xm); let dots = ''; const rows = [], seen = [];
    c.series.forEach(se => { const v = Dw.hAt(c, se, xm); if (!isFinite(v)) return; dots += `<circle cx="${hX(c, v).toFixed(1)}" cy="${py.toFixed(1)}" r="2.6" fill="${se.c}"/>`; if (!se.l || seen.includes(se.l)) return; seen.push(se.l); rows.push([se.l, fmt(v, c.dp), se.c]); });
    g.style.display = '';
    const ln = $('.curl', g); ln.setAttribute('y1', py); ln.setAttribute('y2', py);
    $('.curd', g).innerHTML = dots;
    const lines = [[`x = ${fmt(xm, 2)} m`, '', '#1b2230'], ...rows.map(([l, v, col]) => [`${hsym(l)} = ${v}${c.unit ? ' ' + c.unit : ''}`, '', col])];
    const tw = Math.max(...lines.map(q => q[0].replace(/<[^>]*>/g, '').length)) * 5.4 + 12, th = lines.length * 12 + 6;
    const bx = Math.max(c.ml + 2, Math.min(c.W - c.mr - tw - 2, c.W - c.mr - tw - 2)), by = py - th - 6 > c.mt ? py - th - 6 : py + 6;
    const bg = $('.curbg', g); bg.setAttribute('x', bx); bg.setAttribute('y', by); bg.setAttribute('width', tw); bg.setAttribute('height', th);
    const tc = c => { let h = String(c).replace('#', '').toLowerCase(); if (h.length === 3) h = h.replace(/./g, x => x + x); return `style="fill:var(--sv-${h}, #${h})"`; };
    $('.curtx', g).innerHTML = lines.map((q, i) => `<tspan x="${bx + 6}" y="${by + 13 + i * 12}" ${tc(q[2])} ${i === 0 ? 'font-weight="600"' : ''}>${q[0]}</tspan>`).join('');
  });
  svgs.forEach(svg => {
    svg.style.cursor = 'crosshair';
    svg.addEventListener('mousemove', ev => show(xmOf(svg, ev)));
    svg.addEventListener('touchmove', ev => { if (ev.touches[0]) show(xmOf(svg, ev.touches[0])); }, { passive: true });
    svg.addEventListener('mouseleave', () => show(null));
    svg.addEventListener('click', ev => {
      const lab = ev.target.closest && ev.target.closest('.pinlab'); if (lab) { chartExplain(svg, +lab.dataset.xm); return; }
      const c = Dw.CH[svg.dataset.cid], xm = xmOf(svg, ev); if (!c || xm === null) return;
      const tol = 7 * c.L / (c.H - c.mt - c.mb), j = hPins.findIndex(v => Math.abs(v - xm) <= tol);
      if (j >= 0) hPins.splice(j, 1); else { hPins.push(+xm.toFixed(3)); if (hPins.length > 8) hPins.shift(); }
      svgs.forEach(drawHPins); upd();
    });
    svg.addEventListener('contextmenu', ev => { if (!hPins.length) return; ev.preventDefault(); hPins.length = 0; svgs.forEach(drawHPins); upd(); toast('Usunięto znaczniki z wykresów.', 1500); });
  });
  const upd = () => { const b = $('#pinClr', root); if (b) b.style.display = hPins.length ? '' : 'none'; };
  const pc = $('#pinClr', root); if (pc) pc.onclick = () => { hPins.length = 0; svgs.forEach(drawHPins); upd(); };
  svgs.forEach(drawHPins); upd();
}
function drawHPins(svg) {
  const c = Dw.CH[svg.dataset.cid]; if (!c) return; const g = $('g.pins', svg); if (!g) return;
  const boxes = []; let s = '';
  hPins.forEach(xm => {
    if (xm < -1e-9 || xm > c.L + 1e-9) return;
    const py = hY(c, xm);
    s += `<line x1="${c.ml}" y1="${py.toFixed(1)}" x2="${c.W - c.mr}" y2="${py.toFixed(1)}" stroke="#a35d00" stroke-width="0.8" stroke-dasharray="2 3" pointer-events="none"/>`;
    const xt = `x = ${fmt(xm, 2)}`, xw = xt.length * 5.2 + 6; boxes.push([c.ml, py - 6, c.ml + xw, py + 6]);
    s += `<rect x="${c.ml}" y="${(py - 6).toFixed(1)}" width="${xw.toFixed(1)}" height="12" rx="2" fill="#a35d00" fill-opacity="0.9" pointer-events="none"/><text x="${(c.ml + xw / 2).toFixed(1)}" y="${(py + 3.2).toFixed(1)}" font-size="9" fill="#ffffff" font-weight="600" text-anchor="middle" pointer-events="none">${xt}</text>`;
    const seen = [];
    c.series.forEach(se => {
      const v = Dw.hAt(c, se, xm); if (!isFinite(v) || seen.some(q => Math.abs(q - v) < 1e-6)) return; seen.push(v);
      const px = hX(c, v), lab = fmt(v, c.dp), tw = lab.length * 5.7 + 4;
      s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3" fill="${se.c}" stroke="#ffffff" stroke-width="0.8" pointer-events="none"/>`;
      const cand = [[px + 5, py - 4, 'start'], [px - 5, py - 4, 'end'], [px + 5, py + 11, 'start'], [px - 5, py + 11, 'end'], [px + 5, py - 15, 'start'], [px - 5, py + 22, 'end']];
      const box = ([x, y, a]) => { let bx = a === 'start' ? x : x - tw; bx = Math.max(2, Math.min(c.W - tw - 2, bx)); return [bx, y - 9, bx + tw, y + 2]; };
      const ok = cand.find(q => { const b = box(q); return b[1] > c.mt - 4 && b[3] < c.H - c.mb + 4 && !boxes.some(z => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]); }) || cand[0];
      const b = box(ok); boxes.push(b);
      s += `<g class="pinlab" data-xm="${xm}" style="cursor:pointer"><title>${esc(`${(se.l || '').replace(/_/g, '')} x = ${fmt(xm, 2)} m: ${lab}${c.unit ? ' ' + c.unit : ''} – kliknij: jak obliczono`)}</title><rect x="${b[0].toFixed(1)}" y="${b[1].toFixed(1)}" width="${tw.toFixed(1)}" height="11" rx="2" fill="#ffffff" fill-opacity="0.88"/><text x="${(b[0] + tw / 2).toFixed(1)}" y="${ok[1].toFixed(1)}" font-size="10" font-weight="650" fill="${se.c}" text-anchor="middle">${lab}</text></g>`;
    });
  });
  g.innerHTML = s; themeSvgIn(svg.parentNode || svg);
}
// „jak obliczono” w miejscu wykresu: przekrój najbliższy (podstawa, strefa środkowa, głowica) w płaszczyźnie wykresu
function chartExplain(svg, xm) {
  const c = Dw.CH[svg.dataset.cid]; if (!c || !R) return;
  const k = c.key, xi = xm / c.L, where = xi < 0.2 ? 'podstawa' : xi > 0.8 ? 'głowica' : 'strefa środkowa';
  const v = c.series[0] ? Dw.hAt(c, c.series[0], xm) : null, val = v !== null && isFinite(v) ? `${fmt(v, c.dp)}${c.unit ? ' ' + c.unit : ''}` : '';
  const at = `x = ${fmt(xm, 2)} m`;
  if (k === 'My' || k === 'Mz') { const d = k[1]; return explainRowPopup(`MEd MRd płaszczyzna ${PL(d)}`, `płaszczyzna ${PL(d)}`, `Moment M_${d} – ${at}: ${val} (${where})`, 'Nośność przekroju – zginanie', val, '', `moment M_${d} na wysokości ${at}`); }
  if (k === 'V') return explainRowPopup('VEd VRd ścinanie', '', `Siła poprzeczna – ${at}: ${val}`, 'Ścinanie', val, '', `siła poprzeczna na wysokości ${at}`);
  if (k === 'N') return explainRowPopup('NEd N_Ed', '', `Siła podłużna – ${at}: ${val}`, 'kombinacje obciążeń', val, '', `siła podłużna na wysokości ${at}`);
  if (k === 'e') return explainRowPopup('e2 M2 e_i', '', `Mimośród dodatkowy – ${at}: ${val}`, 'Efekty II rzędu', val, '', `mimośród e_i + e_2 na wysokości ${at}`);
}

/* ------------------------------------------------- zakładka Optymalizacja (jak w BelkaŻB 2.18) */
// warianty wymiarów przekroju, klas betonu i średnic prętów; w każdym pełny dobór zbrojenia („Dobierz zbrojenie”) i sprawdzenie wszystkich warunków
const OPT_GOALS = [
  ['cost', 'Najniższy koszt', 'beton + stal + deskowanie (ceny poniżej)'],
  ['mass', 'Najmniejsza masa stali', 'pręty podłużne, strzemiona, szpilki, pręty startowe'],
  ['kgm3', 'Najmniejszy stopień zbrojenia', 'kg stali na m³ betonu'],
  ['vol', 'Najmniejsza objętość betonu', 'najmniejszy przekrój'],
  ['h', 'Najmniejszy wymiar h', 'przekrój okrągły – średnica D; przy równym – niższy koszt'],
  ['b', 'Najmniejszy wymiar b', 'przy równym – niższy koszt'],
  ['cls', 'Najniższa klasa betonu', 'przy równej – niższy koszt'],
  ['bars', 'Najmniej prętów podłużnych', 'liczba prętów w przekroju; przy równej – mniejsza masa'],
  ['dia', 'Najmniej różnych średnic', 'prostsze zbrojenie; potem mniej prętów'],
  ['eta', 'Najlepsze wykorzystanie nośności', 'największe η w granicy limitu'],
  ['res', 'Największy zapas nośności', 'najmniejsze η'],
];
const OPT_KEY = { cost: r => r.cost, mass: r => r.mass, kgm3: r => r.kgm3, vol: r => r.vol, h: r => r.h * 1e7 + r.cost, b: r => r.b * 1e7 + r.cost, cls: r => E.classIdx(r.cls) * 1e7 + r.cost, bars: r => r.nBars * 1e7 + r.mass, dia: r => r.nDia * 1e9 + r.nBars * 1e5 + r.mass, eta: r => -r.eta, res: r => r.eta };
const OPT_NUM = { cost: r => r.cost, mass: r => r.mass, kgm3: r => r.kgm3, vol: r => r.vol, h: r => r.h, b: r => r.b, cls: r => parseInt(String(r.cls).slice(1), 10) || 0, bars: r => r.nBars, dia: r => r.nDia, eta: r => r.eta * 100, res: r => r.eta * 100 };
const OPT_TXT = { cost: v => `${fmt(v, 0)} zł`, mass: v => `${fmt(v, 1)} kg`, kgm3: v => `${fmt(v, 0)} kg/m³`, vol: v => `${fmt(v, 3)} m³`, h: v => `${fmt(v, 0)} mm`, b: v => `${fmt(v, 0)} mm`, cls: v => `f_ck = ${fmt(v, 0)} MPa`, bars: v => `${fmt(v, 0)} szt.`, dia: v => `${fmt(v, 0)} ⌀`, eta: v => `${fmt(v, 0)}%`, res: v => `${fmt(v, 0)}%` };
const OPT_DB = [12, 16, 20, 25, 28, 32], OPT_DS = [6, 8, 10, 12];
const OPT = { set: null, res: [], run: null, sort: null, all: false, prev: null, at: null, last: null };
const OPT_WCODE = 'self.onmessage=function(e){var m=e.data;if(m.ping){postMessage({pong:1});return;}if(m.base){self.B=m.base;return;}var r;try{r=EC2.optVariant(self.B,m.v,m.o);}catch(err){r={v:m.v,ok:false,err:String(err&&err.message||err),fails:[]};}postMessage({id:m.id,r:r});};';
const optDims = () => S.geom.shape === 'rect' ? 'rect' : S.geom.shape === 'circ' ? 'circ' : 'fixed';
const optKey = () => S.geom.shape + '|' + (S.geom.shape === 'rect' ? S.geom.b + 'x' + S.geom.h : S.geom.shape === 'circ' ? S.geom.D : '');
function optMainD() { return R && R.lay && R.lay.n ? Math.max(...R.lay.bars.map(b => b.d)) : 16; }
function optDefaults() {
  const r50 = v => Math.round(v / 50) * 50, G = S.geom, dm = optDims();
  const b = Math.round(+G.b || 300), h = Math.round(dm === 'circ' ? +G.D || 400 : +G.h || 300);
  const mc = E.classIdx(E.minClsOf(S)), cmax = E.classIdx('C50/60'), cls = E.CONC_NAMES.filter((n, i) => i >= mc && i <= Math.min(mc + 2, cmax));
  const d0 = optMainD(), i0 = OPT_DB.reduce((a, d, i) => (Math.abs(d - d0) < Math.abs(OPT_DB[a] - d0) ? i : a), 0), j0 = Math.max(0, Math.min(i0 - 1, OPT_DB.length - 3)), dB = OPT_DB.slice(j0, j0 + 3);
  return { key: optKey(), dimsEd: false,
    b: { on: dm === 'rect', a: Math.max(200, r50(b - 50)), z: Math.max(200, r50(b + 100)), s: 50 },
    h: { on: dm !== 'fixed', a: Math.max(200, r50(h - 50)), z: Math.max(250, r50(h + 150)), s: 50 },
    cls: { on: true, list: cls }, d: { on: true, list: dB }, ds: { on: false, list: [8, 10] },
    goal: 'cost', eta: 100, sAuto: true, okOnly: true, price: JSON.parse(JSON.stringify(E.OPT_PRICE)) };
}
function optInit() {
  if (OPT.set && (OPT.set.dimsEd || OPT.set.key === optKey())) return;
  const d = optDefaults();
  if (OPT.set) { ['cls', 'd', 'ds', 'goal', 'eta', 'sAuto', 'okOnly', 'price'].forEach(k => { d[k] = OPT.set[k]; }); OPT.set = d; return; }
  let sv = null; try { sv = JSON.parse(localStorage.getItem('sz.opt') || 'null'); } catch (e) { sv = null; }
  if (sv && typeof sv === 'object') {
    if (sv.ds && Array.isArray(sv.ds.list)) d.ds = { on: !!sv.ds.on, list: sv.ds.list.filter(v => OPT_DS.includes(+v)).map(Number) };
    if (sv.d && Array.isArray(sv.d.list) && sv.d.list.length) d.d = { on: !!sv.d.on, list: sv.d.list.filter(v => OPT_DB.includes(+v)).map(Number) };
    if (OPT_GOALS.some(g => g[0] === sv.goal)) d.goal = sv.goal;
    if (+sv.eta >= 50 && +sv.eta <= 100) d.eta = +sv.eta;
    if (typeof sv.okOnly === 'boolean') d.okOnly = sv.okOnly; if (typeof sv.sAuto === 'boolean') d.sAuto = sv.sAuto;
    if (sv.price && typeof sv.price === 'object') { if (+sv.price.steel >= 0) d.price.steel = +sv.price.steel; if (+sv.price.form >= 0) d.price.form = +sv.price.form; Object.keys(sv.price.conc || {}).forEach(c => { if (d.price.conc[c] !== undefined && +sv.price.conc[c] > 0) d.price.conc[c] = +sv.price.conc[c]; }); }
  }
  OPT.set = d;
}
function optStore() { try { const q = OPT.set; localStorage.setItem('sz.opt', JSON.stringify({ d: q.d, ds: q.ds, goal: q.goal, eta: q.eta, sAuto: q.sAuto, okOnly: q.okOnly, price: q.price })); } catch (e) { /* pamięć przeglądarki niedostępna */ } }
const optRange = q => { const a = +q.a, z = +q.z, st = Math.max(10, +q.s || 50), out = []; if (!(a > 0)) return []; if (!(z >= a)) return [Math.round(a)]; for (let v = a; v <= z + 1e-9 && out.length < 41; v += st) out.push(Math.round(v)); return out; };
function optParams() {
  const q = OPT.set, dm = optDims(), L = (on, arr, fb) => (on ? (arr.length ? arr : fb) : fb);
  return { b: dm === 'rect' ? L(q.b.on, optRange(q.b), [0]) : [0], h: dm !== 'fixed' ? L(q.h.on, optRange(q.h), [0]) : [0], cls: L(q.cls.on, q.cls.list, ['']), d: L(q.d.on, q.d.list, [0]), ds: L(q.ds.on, q.ds.list, [0]) };
}
const optThreads = () => Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1));
function optCountTxt() {
  const p = optParams(), n = p.b.length * p.h.length * p.cls.length * p.d.length * p.ds.length;
  const t1 = n * 0.12 / optThreads(), t2 = n * 0.35;
  const tt = v => v < 60 ? `${Math.max(1, Math.round(v))} s` : `${Math.round(v / 60)} min`;
  return { n, html: `<b>${n}</b> ${n === 1 ? 'wariant' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'warianty' : 'wariantów'}` + (n ? ` · szacowany czas ${tt(t1)}–${tt(Math.max(t1, t2 / optThreads() * 1.6))}` : '') + (n > 3000 ? ' – <b class="ofail">za dużo (najwyżej 3000), zawęź zakres</b>' : n > 600 ? ' – dużo wariantów, obliczenia mogą potrwać' : '') };
}
const optCost = r => { const P = OPT.set.price, pc = (P.conc || {})[r.cls] || E.OPT_PRICE.conc[r.cls] || 400; return r.vol * pc + r.mass * (+P.steel || 0) + r.form * (+P.form || 0); };
function optRank(list) {
  const g = OPT.set.goal, f = OPT_KEY[g], lim = OPT.set.eta / 100;
  list.forEach(r => { if (!r.pruned && r.vol !== undefined) r.cost = optCost(r); });
  const ok = list.filter(r => r.ok && !r.pruned && (g !== 'eta' || r.eta <= lim + 1e-9)), bad = list.filter(r => !ok.includes(r));
  ok.sort((a, b) => f(a) - f(b)); bad.sort((a, b) => (a.pruned ? 1 : 0) - (b.pruned ? 1 : 0) || (a.fails || []).length - (b.fails || []).length || (a.cost || 0) - (b.cost || 0));
  return { ok, bad };
}
const optDimTxt = r => r.shape === 'circ' || (r.b === r.h && optDims() === 'circ') ? `⌀${r.h}` : r.b && r.h ? `${r.b}×${r.h}` : shapeTxt(S);
/* ---------- obliczenia */
function optStart() {
  if (OPT.run) return;
  if (!R || (R.errors && R.errors.length) || !R.res || !R.res.length) { toast('Najpierw popraw dane – obliczenia bieżącego projektu kończą się błędem albo brak kombinacji obciążeń.'); return; }
  const c = optCountTxt(); if (!c.n) { toast('Brak wariantów – sprawdź zakres.'); return; } if (c.n > 3000) { toast(`Za dużo wariantów (${c.n}) – zawęź zakres (najwyżej 3000).`, 5000); return; }
  const list = E.optVariants(optParams());
  const base = JSON.parse(JSON.stringify(S)), o = { eta: OPT.set.eta / 100, price: OPT.set.price, sAuto: OPT.set.sAuto !== false };
  OPT.res = []; OPT.sort = null; OPT.all = false; OPT.at = new Date(); OPT.etaAt = OPT.set.eta; OPT.set.dimsEd = true;
  const run = OPT.run = { list, i: 0, done: 0, skip: 0, seq: 0, busy: 0, total: list.length, t0: Date.now(), prune: {}, base, o, cancel: false, mode: 'main', ws: [] };
  optRender($('#p-opt'));
  optWorkers(run, ok => { if (run !== OPT.run) return; run.mode = ok ? 'worker' : 'main'; optProgress(); optPump(run); });
}
function optWorkers(run, cb) {
  let src = ''; try { const el = document.getElementById('engsrc'); src = el ? el.textContent : ''; } catch (e) { src = ''; }
  if (!src || src.length < 1000 || typeof Worker === 'undefined' || typeof Blob === 'undefined' || !window.URL) { cb(false); return; }
  let url; try { url = URL.createObjectURL(new Blob([src + '\n' + OPT_WCODE], { type: 'text/javascript' })); } catch (e) { cb(false); return; }
  const n = optThreads(), ws = []; let fin = false, tm = null;
  const end = ok => { if (fin) return; fin = true; clearTimeout(tm); const good = ws.filter(w => w._ok && !w._dead);
    ws.filter(w => !good.includes(w)).forEach(w => { try { w.terminate(); } catch (e) { /* */ } });
    try { URL.revokeObjectURL(url); } catch (e) { /* */ }
    run.ws = ok ? good : []; if (!ok) good.forEach(w => { try { w.terminate(); } catch (e) { /* */ } }); cb(ok && good.length > 0); };
  tm = setTimeout(() => end(ws.some(w => w._ok)), 3000);
  for (let i = 0; i < n; i++) {
    let w; try { w = new Worker(url); } catch (e) { break; }
    w.onmessage = ev => { const m = ev.data || {}; if (m.pong) { w._ok = true; if (ws.every(x => x._ok || x._dead)) end(true); return; } optGot(run, w, m); };
    w.onerror = ev => { if (ev && ev.preventDefault) ev.preventDefault(); if (!w._ok) { w._dead = true; if (ws.every(x => x._ok || x._dead)) end(ws.some(x => x._ok)); } else optWErr(run, w); };
    ws.push(w);
    try { w.postMessage({ base: run.base }); w.postMessage({ ping: 1 }); } catch (e) { w._dead = true; }
  }
  if (!ws.length || ws.every(w => w._dead)) end(false);
}
function optNext(run) {
  while (run.i < run.list.length) {
    const v = run.list[run.i++], hf = run.prune[v.grp];
    if (v.h > 0 && hf && v.h < hf) { OPT.res.push({ v, pruned: true, ok: false, fails: [], failTxt: [`pominięty – mniejszy od ${v.b > 0 ? v.b + '×' : optDims() === 'circ' ? '⌀' : 'h = '}${hf} mm, który nie spełnia warunków nawet przy największym zbrojeniu`], b: v.b || +run.base.geom.b, h: v.h, shape: run.base.geom.shape, cls: v.cls || run.base.mat.concrete }); run.skip++; run.done++; continue; }
    return v;
  }
  return null;
}
function optPump(run) {
  if (run !== OPT.run) return;
  if (run.cancel) { optFinish(run); return; }
  if (run.mode === 'worker') {
    run.ws.forEach(w => { if (w._job || run.cancel) return; const v = optNext(run); if (!v) return; w._job = { id: ++run.seq, v }; run.busy++; try { w.postMessage({ id: w._job.id, v, o: run.o }); } catch (e) { optWErr(run, w); } });
    if (!run.busy && run.i >= run.list.length) optFinish(run); else optProgress();
    return;
  }
  const v = optNext(run); if (!v) { optFinish(run); return; }
  setTimeout(() => { if (run !== OPT.run) return; if (run.cancel) { optFinish(run); return; }
    let r; try { r = E.optVariant(run.base, v, run.o); } catch (e) { r = { v, ok: false, err: e.message, fails: [] }; }
    optAdd(run, r); optPump(run); }, 0);
}
function optGot(run, w, m) { if (run !== OPT.run) return; const j = w._job; w._job = null; run.busy = Math.max(0, run.busy - 1); optAdd(run, m.r || { v: j && j.v, ok: false, fails: [] }); optPump(run); }
function optWErr(run, w) {
  const j = w._job; w._job = null; w._dead = true; try { w.terminate(); } catch (e) { /* */ }
  run.ws = run.ws.filter(x => x !== w);
  if (j) { run.busy = Math.max(0, run.busy - 1); optAdd(run, { v: j.v, ok: false, err: 'błąd wątku roboczego', fails: [], failTxt: ['błąd obliczeń wariantu'] }); }
  if (!run.ws.length) run.mode = 'main';
  optPump(run);
}
function optAdd(run, r) {
  run.done++; r.v = r.v || {}; if (r.err && !r.failTxt) r.failTxt = [String(r.err)];
  if (r.b === undefined) { const G = run.base.geom; r.shape = G.shape; r.b = r.v.b || (G.shape === 'circ' ? r.v.h || G.D : +G.b || 0); r.h = r.v.h || (G.shape === 'circ' ? G.D : +G.h || 0); r.cls = r.v.cls || run.base.mat.concrete; }
  OPT.res.push(r);
  if (r.dimFail && r.v.h > 0) { const k = r.v.grp; if (!run.prune[k] || r.v.h > run.prune[k]) run.prune[k] = r.v.h; }
  if (Date.now() - (run.lastP || 0) > 250) { run.lastP = Date.now(); optProgress(); }
}
function optFinish(run) {
  if (run.fin) return; run.fin = true;
  (run.ws || []).forEach(w => { try { w.terminate(); } catch (e) { /* */ } }); run.ws = [];
  if (OPT.run === run) OPT.run = null;
  OPT.last = { total: run.total, done: run.done, skip: run.skip, ms: Date.now() - run.t0, mode: run.mode, cancel: run.cancel, nOk: OPT.res.filter(r => r.ok).length };
  optStore();
  const on = $('.tabs button.on'); if (on && on.dataset.tab === 'opt') optRender($('#p-opt')); else { rendered.opt = false; toast(`Optymalizacja zakończona: ${OPT.last.nOk} z ${OPT.last.done} wariantów spełnia wszystkie warunki – wyniki w zakładce „Optymalizacja”.`, 5000); }
}
function optProgress() {
  const run = OPT.run, el = $('#optProgTxt'), bar = $('#optProgBar'); if (!el) return;
  if (!run) { el.innerHTML = ''; if (bar) bar.style.width = '0'; return; }
  const p = run.total ? run.done / run.total : 0, sp = (Date.now() - run.t0) / 1000, rest = p > 0.02 ? sp * (1 - p) / p : null;
  if (bar) bar.style.width = (100 * p).toFixed(1) + '%';
  el.innerHTML = `Obliczono <b>${run.done}</b> z ${run.total}${run.skip ? ` (pominięto ${run.skip})` : ''} · ${run.mode === 'worker' ? `${run.ws.length} ${run.ws.length === 1 ? 'wątek' : run.ws.length < 5 ? 'wątki' : 'wątków'}` : 'wątek główny'} · ${fmt(sp, 0)} s${rest !== null ? ` · pozostało ok. ${rest < 60 ? fmt(Math.max(1, rest), 0) + ' s' : fmt(rest / 60, 0) + ' min'}` : ''} · spełnia warunki: <b>${OPT.res.filter(r => r.ok).length}</b>`;
}
/* ---------- zastosowanie wariantu */
function optApply(r) {
  if (!r || !r.S) return;
  OPT.prev = JSON.parse(JSON.stringify(S));
  const N = E.normalize(JSON.parse(JSON.stringify(r.S)));
  if (S.geom.shape === 'rect') { S.geom.b = N.geom.b; S.geom.h = N.geom.h; } else if (S.geom.shape === 'circ') S.geom.D = N.geom.D;
  S.reb = N.reb; delete S.reb.fixD; S.stir = N.stir;
  if (r.v && r.v.cls) { S.mat.concrete = N.mat.concrete; S.mat.autoC = false; S.mat.cDes = ''; S.mat.lockC = true; }
  if (COLS) COLS[curC] = S;
  prevStat = null; changed(true);
  toast(`Zastosowano wariant ${optDimTxt(r)} mm, ${r.cls}, ${r.reb}. „Przywróć poprzedni projekt” w zakładce Optymalizacja cofa zmianę.`, 6000);
  rendered.opt = false;
}
function optRestore() { if (!OPT.prev) return; S = E.normalize(OPT.prev); if (COLS) COLS[curC] = S; OPT.prev = null; prevStat = null; changed(true); toast('Przywrócono projekt sprzed zastosowania wariantu.'); rendered.opt = false; }
/* ---------- widok */
function optChips(key, all, fmtv, low) {
  const q = OPT.set[key];
  return `<div class="ochips">${all.map(v => `<button type="button" class="ochip${q.list.includes(v) ? ' on' : ''}${low && low(v) ? ' low' : ''}" data-chip="${key}" data-v="${v}" ${q.on ? '' : 'disabled'}${low && low(v) ? ' title="niższa od minimalnej klasy dla klasy ekspozycji (tabl. E.1N)"' : ''}>${fmtv(v)}</button>`).join('')}</div>`;
}
function optSetHTML() {
  const q = OPT.set, mc = E.classIdx(E.minClsOf(S)), dm = optDims();
  const rng = k => `<span class="orng">od <input class="oin" data-r="${k}.a" value="${q[k].a}" inputmode="numeric" ${q[k].on ? '' : 'disabled'}> do <input class="oin" data-r="${k}.z" value="${q[k].z}" inputmode="numeric" ${q[k].on ? '' : 'disabled'}> co <input class="oin" data-r="${k}.s" value="${q[k].s}" inputmode="numeric" ${q[k].on ? '' : 'disabled'}> mm</span>`;
  const row = (k, lab, body, off) => `<div class="oprow${q[k].on ? '' : ' off'}"><label class="chk"><input type="checkbox" data-on="${k}" ${q[k].on ? 'checked' : ''}><span>${lab}</span></label><div class="opbody">${body}${q[k].on ? '' : `<div class="ocur">${off}</div>`}</div></div>`;
  const cnt = optCountTxt();
  const gOpts = OPT_GOALS.filter(([k]) => dm === 'rect' || k !== 'b').filter(([k]) => dm !== 'fixed' || k !== 'h').map(([k, t, d]) => `<label class="orad${q.goal === k ? ' on' : ''}"><input type="radio" name="ogoal" value="${k}" ${q.goal === k ? 'checked' : ''}><span><b>${dm === 'circ' && k === 'h' ? 'Najmniejsza średnica D' : t}</b><small>${dm === 'circ' && k === 'h' ? 'przy równej – niższy koszt' : d}</small></span></label>`).join('');
  const clsP = [...new Set([...q.cls.list, S.mat.concrete])].sort((a, b) => E.classIdx(a) - E.classIdx(b));
  const dimRows = dm === 'rect' ? row('b', 'Wymiar b', rng('b'), `bez zmian – b = ${S.geom.b} mm`) + row('h', 'Wymiar h', rng('h'), `bez zmian – h = ${S.geom.h} mm`)
    : dm === 'circ' ? row('h', 'Średnica D', rng('h'), `bez zmian – D = ${S.geom.D} mm`)
    : `<div class="oprow off"><span class="chk"><span>Wymiary przekroju</span></span><div class="opbody"><div class="ocur">bez zmian – ${esc(shapeTxt(S))} mm (wariantowanie wymiarów – dla przekroju prostokątnego i okrągłego)</div></div></div>`;
  return `<div class="optgrid">
    <div class="box optset"><div class="opth">1. Zakres wariantów</div>
      ${dimRows}
      ${row('cls', 'Klasa betonu', optChips('cls', E.CONC_NAMES.filter(n => E.classIdx(n) <= E.classIdx('C50/60') && E.classIdx(n) >= E.classIdx('C16/20')), v => v, v => E.classIdx(v) < mc), `bez zmian – ${S.mat.autoC ? `Auto (${esc(S.mat.concrete)})` : esc(S.mat.concrete)}`)}
      ${row('d', 'Średnica prętów podłużnych', optChips('d', OPT_DB.filter(d => d >= S.coef.phiMin), v => '⌀' + v), 'dobór automatyczny (jak „Dobierz zbrojenie”)')}
      ${row('ds', 'Średnica strzemion', optChips('ds', OPT_DS, v => '⌀' + v), `${S.stir.d === 'auto' ? 'automatycznie wg ⌀ prętów (9.5.3(1))' : '⌀' + S.stir.d} – program może ją zwiększyć, gdy wymaga tego ⌀ prętów`)}
      <p class="hint">${(S.geom.parts || []).length ? 'Odcinki o zmiennym przekroju pozostają bez zmian. ' : ''}${COLS && COLS.length > 1 ? 'Wariantowany jest bieżący słup (zakładka u góry schematu). ' : ''}Liczba i układ prętów, strzemiona, szpilki i rozstawy dobierane są w każdym wariancie automatycznie – tak, by spełnić wszystkie warunki z Podsumowania (SGN, SGU, konstrukcyjne, pożar).</p>
      <div class="ocount" id="optCount">${cnt.html}</div>
    </div>
    <div class="box optgoal"><div class="opth">2. Cel optymalizacji</div><div class="orads">${gOpts}</div>
      <div class="opth">3. Warunki i ceny</div>
      <div class="oprow2"><label for="optEta">Dopuszczalne wykorzystanie η ≤</label><span><input class="oin" id="optEta" value="${q.eta}" inputmode="numeric"> %</span></div>
      <label class="chk"><input type="checkbox" id="optSA" ${q.sAuto !== false ? 'checked' : ''}><span>Rozstaw strzemion dobierany automatycznie w każdym wariancie</span></label>
      <details class="oprice"><summary>Ceny jednostkowe – przykładowe, wpisz własne</summary>
        <div class="opgrid">${clsP.map(c => `<label>${c}<span><input class="oin" data-pc="${c}" value="${q.price.conc[c] !== undefined ? q.price.conc[c] : ''}" inputmode="decimal"> zł/m³</span></label>`).join('')}
        <label>Stal zbrojeniowa z robocizną<span><input class="oin" data-ps="steel" value="${q.price.steel}" inputmode="decimal"> zł/kg</span></label>
        <label>Deskowanie (boki słupa)<span><input class="oin" data-ps="form" value="${q.price.form}" inputmode="decimal"> zł/m²</span></label></div>
        <p class="hint">Koszt = V<sub>betonu</sub>·cena klasy + masa stali·cena stali + powierzchnia deskowania·cena deskowania. Zmiana cen przelicza ranking bez ponownych obliczeń.</p></details>
    </div></div>
    <div class="optbar"><button class="btn pri" id="optGo" ${OPT.run ? 'disabled' : ''}>Oblicz warianty</button><button class="btn" id="optStop" ${OPT.run ? '' : 'disabled'}>Przerwij</button><button class="btn" id="optDef" ${OPT.run ? 'disabled' : ''} title="Zakres wokół bieżącego przekroju, klasa minimalna i dwie wyższe, średnice wokół obecnej">Zakres domyślny</button>
      <span class="oprog"><i id="optProgBar" style="width:0"></i></span><span class="oprogt" id="optProgTxt"></span></div>`;
}
function optResHTML() {
  if (!OPT.res.length) return OPT.run ? '' : `<div class="hint keep oempty">Ustaw zakres wariantów i cel, potem „Oblicz warianty”. Dla każdego wariantu program dobiera zbrojenie tak jak „Dobierz zbrojenie” (wszystkie warunki SGN i SGU, wymagania konstrukcyjne) i liczy masę stali, beton, deskowanie, koszt, liczbę prętów i średnic oraz wykorzystanie nośności. Najlepszy wariant można od razu zastosować w projekcie.</div>`;
  const g = OPT.set.goal, gT = (OPT_GOALS.find(x => x[0] === g) || OPT_GOALS[0])[1], { ok, bad } = optRank(OPT.res), best = ok[0], L = OPT.last;
  let cur = null; try { if (R && !R.errors.length && R.lay && R.lay.n) { cur = E.optMetrics(R, { eta: OPT.set.eta / 100, price: OPT.set.price }); cur.cost = optCost(cur); } } catch (e) { cur = null; }
  const pct = (a, b) => (b > 0 ? (Math.abs(a - b) / b < 0.005 ? 'bez zmian' : `${a <= b ? '−' : '+'}${fmt(Math.abs(a - b) / b * 100, 0)}%`) : '');
  const at = OPT.at ? `${String(OPT.at.getHours()).padStart(2, '0')}:${String(OPT.at.getMinutes()).padStart(2, '0')}` : '';
  let h = `<div class="optres">`;
  h += `<p class="hint keep">Wyniki z ${at} – dla danych z tej chwili${L ? ` · obliczono ${L.done - L.skip} z ${L.total} wariantów${L.skip ? `, pominięto ${L.skip} (przekroje mniejsze od niespełniających)` : ''}${L.cancel ? ', <b>przerwano</b>' : ''} · ${fmt(L.ms / 1000, 0)} s (${L.mode === 'worker' ? 'wątki robocze' : 'wątek główny'})` : ''} · <b>${ok.length}</b> spełnia wszystkie warunki${OPT.etaAt !== OPT.set.eta ? ` · <b>limit η zmieniony (${OPT.etaAt}% → ${OPT.set.eta}%) – oblicz ponownie</b>` : ''}</p>`;
  if (best) {
    const val = OPT_NUM[g], vb = val(best), vc = cur ? val(cur) : null;
    h += `<div class="obest"><div class="obh">Najlepszy wariant – ${esc(gT.toLowerCase())}</div>
      <div class="obv"><b>${optDimTxt(best)} mm</b> · ${esc(best.cls)} · ${esc(best.reb)} (ρ = ${fmt(best.rho * 100, 2)}%) · strzemiona ⌀${best.ds} co ${best.s}${best.sRed && best.sRed < best.s ? ` / ${best.sRed}` : ''} mm${best.nPin ? ` · szpilki ${best.nPin}` : ''}</div>
      <div class="obm"><span><small>koszt</small>${fmt(best.cost, 0)} zł</span><span><small>stal</small>${fmt(best.mass, 1)} kg</span><span><small>beton</small>${fmt(best.vol, 3)} m³</span><span><small>stopień zbrojenia</small>${fmt(best.kgm3, 0)} kg/m³</span><span><small>pręty podłużne</small>${best.nBars} szt.</span><span><small>średnice</small>${best.diasAll.map(d => '⌀' + d).join(' ')}</span><span><small>wykorzystanie</small>η = ${fmt(best.eta * 100, 0)}%</span></div>
      ${cur ? `<div class="obc">Obecny projekt (${optDimTxt(cur)} mm, ${esc(cur.cls)}, ${esc(cur.reb)}): ${OPT_TXT[g](vc)} → ${OPT_TXT[g](vb)}${['cost', 'mass', 'kgm3', 'vol'].includes(g) && vc > 0 ? ` (${pct(vb, vc)})` : ''}${cur.ok ? '' : ' · obecny projekt nie spełnia wszystkich warunków'}</div>` : ''}
      <div class="obb"><button class="btn pri" data-oapply="${OPT.res.indexOf(best)}">Zastosuj w projekcie</button>${OPT.prev ? '<button class="btn" id="optUndo">Przywróć poprzedni projekt</button>' : ''}</div></div>`;
    h += optChart(ok.slice(0, 12), g, cur);
  } else h += `<div class="msg warn">Żaden wariant nie spełnia wszystkich warunków${OPT.set.goal === 'eta' ? ` przy η ≤ ${OPT.set.eta}%` : ''}. Rozszerz zakres (większe wymiary, wyższe klasy betonu, inne średnice) – w tabeli poniżej powody niespełnienia.</div>${OPT.prev ? '<div class="obb"><button class="btn" id="optUndo">Przywróć poprzedni projekt</button></div>' : ''}`;
  const sk = OPT.sort, rows0 = OPT.set.okOnly ? ok : ok.concat(bad);
  let rows = rows0.slice();
  if (sk) { const F = { bh: r => r.h * 1e4 + r.b, cls: r => E.classIdx(r.cls), mass: r => r.mass, kgm3: r => r.kgm3, vol: r => r.vol, cost: r => r.cost, bars: r => r.nBars, dia: r => r.nDia, eta: r => r.eta }[sk.k];
    if (F) rows.sort((a, b) => { const va = a.pruned || a.vol === undefined ? Infinity : F(a), vb = b.pruned || b.vol === undefined ? Infinity : F(b); return (va === vb ? 0 : va < vb ? -1 : 1) * (va === Infinity || vb === Infinity ? 1 : sk.d); }); }
  const nAll = rows.length, lim = OPT.all ? nAll : Math.min(nAll, 60); rows = rows.slice(0, lim);
  const th = (k, t, tit) => `<th${k ? ` data-sk="${k}" class="srt${sk && sk.k === k ? ' on' : ''}"` : ''}${tit ? ` title="${tit}"` : ''}>${t}${sk && sk.k === k ? (sk.d > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  h += `<div class="otools"><div class="opth">Warianty</div><label class="chk sm"><input type="checkbox" id="optOkOnly" ${OPT.set.okOnly ? 'checked' : ''}> tylko spełniające wszystkie warunki</label>${sk ? '<button class="lnk" id="optSortRst">sortuj wg celu</button>' : ''}</div>`;
  h += `<div class="tscroll"><table class="otab"><thead><tr><th>#</th>${th('bh', optDims() === 'circ' ? 'D [mm]' : 'b×h [mm]')}${th('cls', 'Beton')}${th('', 'Zbrojenie podłużne')}${th('', 'Strzemiona')}${th('mass', 'Stal [kg]')}${th('kgm3', 'kg/m³')}${th('vol', 'Beton [m³]')}${th('cost', 'Koszt [zł]')}${th('bars', 'Pręty [szt.]', 'pręty podłużne w przekroju')}${th('dia', 'Średnice')}${th('eta', 'η max')}<th>Warunki</th><th></th></tr></thead><tbody>`;
  rows.forEach(r => {
    const i = OPT.res.indexOf(r), rank = ok.indexOf(r);
    if (r.pruned || r.vol === undefined) { h += `<tr class="obad opr"><td></td><td>${optDimTxt(r)}</td><td>${esc(r.cls || '')}</td><td colspan="9" class="ofail">${esc((r.failTxt || []).join('; ') || 'brak wyniku')}</td><td></td><td></td></tr>`; return; }
    h += `<tr class="${r === best ? 'obst' : ''}${r.ok ? '' : ' obad'}"><td>${rank >= 0 ? rank + 1 : ''}</td><td><b>${optDimTxt(r)}</b></td><td>${esc(r.cls)}</td><td>${esc(r.reb)} <small class="ocur">ρ = ${fmt(r.rho * 100, 2)}%</small></td><td class="nw">⌀${r.ds} co ${r.s}${r.sRed && r.sRed < r.s ? `/${r.sRed}` : ''}${r.nPin ? ` +${r.nPin} szp.` : ''}</td>
      <td class="n">${fmt(r.mass, 1)}</td><td class="n">${fmt(r.kgm3, 0)}</td><td class="n">${fmt(r.vol, 3)}</td><td class="n">${fmt(r.cost, 0)}</td><td class="n">${r.nBars}</td><td>${r.diasAll.map(d => '⌀' + d).join(' ')}</td><td class="n">${fmt(r.eta * 100, 0)}%</td>
      <td>${r.ok ? '<span class="st ok">spełnione</span>' : `<span class="ofail">${esc((r.failTxt || []).join('; '))}</span>`}</td><td>${r.S ? `<button class="btn sm" data-oapply="${i}">Zastosuj</button>` : ''}</td></tr>`;
  });
  h += `</tbody></table></div>`;
  if (nAll > lim) h += `<button class="btn sm" id="optMore">Pokaż wszystkie (${nAll})</button>`;
  h += `<p class="hint">Kliknij nagłówek kolumny, aby posortować. „Zastosuj” przenosi do projektu wymiary, klasę betonu, zbrojenie podłużne i strzemiona wariantu (pozostałe dane bez zmian).</p></div>`;
  return h;
}
// ranking najlepszych wariantów: wykres punktowy wartości celu, linia przerywana – obecny projekt
function optChart(list, g, cur) {
  if (!list.length) return '';
  const W = 760, rowH = 22, top = 58, padL = 290, padR = 96, H = top + list.length * rowH + 8, val = OPT_NUM[g], tx = (x, y, t, o) => `<text x="${x}" y="${y}" font-size="${o.fs || 11}" text-anchor="${o.a || 'middle'}" fill="${o.c || '#1b2230'}"${o.w ? ` font-weight="${o.w}"` : ''}>${t}</text>`;
  const vals = list.map(val), vc = cur && isFinite(val(cur)) && val(cur) > 0 ? val(cur) : null, all = vc !== null ? vals.concat(vc) : vals;
  let lo = Math.min(...all), hi = Math.max(...all); if (hi - lo < 1e-9) { lo -= 1; hi += 1; } const pad = (hi - lo) * 0.06; lo -= pad; hi += pad;
  const X = v => padL + (W - padL - padR) * (v - lo) / (hi - lo), gT = (OPT_GOALS.find(x => x[0] === g) || OPT_GOALS[0])[1];
  let s = `<svg class="ochart" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" role="img" aria-label="Ranking wariantów – ${esc(gT)}">`;
  s += tx(8, 16, `Najlepsze warianty – ${esc(gT.toLowerCase())}`, { fs: 12, a: 'start', w: 650 });
  s += `<line x1="${padL}" y1="${top - 6}" x2="${W - padR}" y2="${top - 6}" stroke="#cfd4db" stroke-width="1"/>` + tx(padL, top - 12, esc(OPT_TXT[g](lo + pad).replace('_ck', 'ck')), { fs: 10, a: 'start', c: '#7a8494' }) + tx(W - padR, top - 12, esc(OPT_TXT[g](hi - pad).replace('_ck', 'ck')), { fs: 10, a: 'end', c: '#7a8494' });
  list.forEach((r, i) => {
    const y = top + i * rowH + rowH / 2, v = vals[i], lab = `${optDimTxt(r)} · ${r.cls} · ${r.reb || ''}`, c = i === 0 ? '#1d7f3c' : '#1d5bb8';
    if (i % 2 === 0) s += `<rect x="${padL - 4}" y="${(y - rowH / 2).toFixed(1)}" width="${W - padL - padR + 8}" height="${rowH}" fill="#f3f4f6"/>`;
    s += tx(padL - 10, y + 4, esc(lab.length > 44 ? lab.slice(0, 43) + '…' : lab), { fs: 11, a: 'end', c: i === 0 ? '#1d7f3c' : '#39414f', w: i === 0 ? 650 : null });
    s += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${X(v).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${c}" stroke-width="2" opacity=".35"/><circle cx="${X(v).toFixed(1)}" cy="${y.toFixed(1)}" r="${i === 0 ? 5.5 : 4.5}" fill="${c}"><title>${esc(lab)}: ${esc(OPT_TXT[g](v))}</title></circle>`;
    s += tx(W - padR + 10, y + 4, esc(OPT_TXT[g](v).replace('_ck', 'ck')), { fs: 11, a: 'start', c: i === 0 ? '#1d7f3c' : '#39414f', w: i === 0 ? 650 : null });
  });
  if (vc !== null) { const x = X(vc); s += `<line x1="${x.toFixed(1)}" y1="${top - 6}" x2="${x.toFixed(1)}" y2="${H - 4}" stroke="#a35d00" stroke-width="1.4" stroke-dasharray="5 3"/>` + tx(Math.min(Math.max(x, padL + 60), W - padR - 60), 32, `obecny projekt: ${esc(OPT_TXT[g](vc).replace('_ck', 'ck'))}`, { fs: 10.5, c: '#a35d00' }); }
  return s + '</svg>';
}
function optRender(el) {
  if (!el) return; optInit();
  el.innerHTML = `<div class="dsumx"></div><div class="h2">Optymalizacja – wariantowanie przekroju, betonu i zbrojenia<small>warianty wymiarów, klas betonu i średnic prętów; w każdym pełny dobór zbrojenia i sprawdzenie wszystkich warunków</small></div>
    ${optSetHTML()}<div id="optOut">${optResHTML()}</div>`;
  renderDsum();
  optBind(el); themeSvgIn(el); optProgress();
}
function optOutRender() { const o = $('#optOut'); if (!o) return; o.innerHTML = optResHTML(); optBindOut(o); themeSvgIn(o); }
function optBind(el) {
  const q = OPT.set, cnt = () => { const c = $('#optCount', el); if (c) c.innerHTML = optCountTxt().html; };
  $$('[data-on]', el).forEach(c => c.addEventListener('change', () => { q[c.dataset.on].on = c.checked; if (c.dataset.on === 'b' || c.dataset.on === 'h') q.dimsEd = true; optStore(); optRender(el); }));
  $$('[data-chip]', el).forEach(b => b.addEventListener('click', () => { const k = b.dataset.chip, v = k === 'cls' ? b.dataset.v : +b.dataset.v, L = q[k].list; const i = L.indexOf(v); if (i >= 0) L.splice(i, 1); else L.push(v);
    L.sort((a, c) => (k === 'cls' ? E.classIdx(a) - E.classIdx(c) : a - c)); optStore(); optRender(el); }));
  $$('[data-r]', el).forEach(inp => inp.addEventListener('input', () => { const [k, f] = inp.dataset.r.split('.'), v = parseNum(inp.value); inp.classList.toggle('bad', !(v > 0)); if (v > 0) { q[k][f] = v; q.dimsEd = true; } cnt(); }));
  $$('input[name="ogoal"]', el).forEach(r => r.addEventListener('change', () => { q.goal = r.value; OPT.sort = null; $$('.orad', el).forEach(l => l.classList.toggle('on', l.contains(r) && r.checked)); optStore(); optOutRender(); }));
  const sa = $('#optSA', el); if (sa) sa.addEventListener('change', () => { q.sAuto = sa.checked; optStore(); });
  const eta = $('#optEta', el); if (eta) eta.addEventListener('change', () => { const v = parseNum(eta.value); if (v === null || v < 50 || v > 100) { eta.classList.add('bad'); toast('Dopuszczalne wykorzystanie: od 50 do 100%.'); return; } eta.classList.remove('bad'); q.eta = Math.round(v); optStore(); optOutRender(); });
  $$('[data-pc]', el).forEach(inp => inp.addEventListener('change', () => { const v = parseNum(inp.value); if (v > 0) { q.price.conc[inp.dataset.pc] = v; optStore(); optOutRender(); } }));
  $$('[data-ps]', el).forEach(inp => inp.addEventListener('change', () => { const v = parseNum(inp.value); if (v !== null && v >= 0) { q.price[inp.dataset.ps] = v; optStore(); optOutRender(); } }));
  const go = $('#optGo', el); if (go) go.onclick = optStart;
  const st = $('#optStop', el); if (st) st.onclick = () => { if (OPT.run) { OPT.run.cancel = true; if (OPT.run.mode === 'worker') optFinish(OPT.run); } };
  const df = $('#optDef', el); if (df) df.onclick = () => { const keep = { goal: q.goal, eta: q.eta, sAuto: q.sAuto, okOnly: q.okOnly, price: q.price }; OPT.set = Object.assign(optDefaults(), keep); optStore(); optRender(el); };
  optBindOut($('#optOut', el));
}
function optBindOut(o) {
  if (!o) return;
  $$('[data-oapply]', o).forEach(b => b.addEventListener('click', () => optApply(OPT.res[+b.dataset.oapply])));
  const u = $('#optUndo', o); if (u) u.onclick = optRestore;
  const ok = $('#optOkOnly', o); if (ok) ok.addEventListener('change', () => { OPT.set.okOnly = ok.checked; optStore(); optOutRender(); });
  const mr = $('#optMore', o); if (mr) mr.onclick = () => { OPT.all = true; optOutRender(); };
  const rs = $('#optSortRst', o); if (rs) rs.onclick = () => { OPT.sort = null; optOutRender(); };
  $$('th[data-sk]', o).forEach(t => t.addEventListener('click', () => { const k = t.dataset.sk; OPT.sort = OPT.sort && OPT.sort.k === k ? { k, d: -OPT.sort.d } : { k, d: 1 }; optOutRender(); }));
}

/* ------------------------------------------------- zakładka Zbrojenie słupa */
// zestawienie stali zbrojeniowej (jak w BelkaŻB): pozycje, długość 1 szt. i całkowita, masa w kolumnach średnic, razem, masa całkowita,
// objętość betonu i wskaźnik zbrojenia [kg/m³]
function scheduleHTML() {
  const sc = R.sched; if (!sc) return '';
  const two = R.m.st.short !== R.m.sw.short;
  const cols = [...new Map(sc.rows.map(r => [(two ? r.steel : '') + r.d, { k: (two ? r.steel : '') + r.d, d: r.d, steel: r.steel }])).values()].sort((a, b) => a.d - b.d || a.steel.localeCompare(b.steel));
  const kOf = r => (two ? r.steel : '') + r.d, q = E.optQty(S, R.g), tot = sc.tot;
  let h = `<div class="tscroll"><table class="sched"><tr><th>Poz.</th><th>Opis</th><th>⌀ [mm]</th><th>Liczba [szt.]</th><th>Długość 1 szt. [m]</th><th>Długość całk. [m]</th>${cols.map(c => `<th>⌀${c.d} [kg]${two ? `<br><small>${esc(c.steel === 'W' ? R.m.sw.short : R.m.st.short)}</small>` : ''}</th>`).join('')}</tr>`;
  sc.rows.forEach(r => { const cl = ['main', 'start', 'startUp'].includes(r.kind) || r.kind === 'tie' || r.kind === 'pin';
    h += `<tr${cl ? ` class="clk" data-spos="${r.pos}" title="Kliknij, aby zmienić ${r.kind === 'tie' || r.kind === 'pin' ? 'strzemiona' : 'wymiary pręta'}"` : ''}><td class="n">${r.pos}</td><td>${esc(r.name)}</td><td class="n">${r.d}</td><td class="n">${r.n}</td><td class="n">${fmt(r.len / 1000, 2)}</td><td class="n">${fmt(r.tot, 2)}</td>${cols.map(c => `<td class="n">${kOf(r) === c.k ? fmt(r.kg, 1) : ''}</td>`).join('')}</tr>`; });
  const sum = c => sc.rows.filter(r => kOf(r) === c.k).reduce((a, r) => a + r.kg, 0);
  h += `<tr class="tot"><td colspan="6">Razem [kg] (masa 1 m: 0,00617·⌀²)</td>${cols.map(c => `<td class="n">${fmt(sum(c), 1)}</td>`).join('')}</tr>`;
  h += `<tr class="tot"><td colspan="6">Masa całkowita stali [kg] · objętość betonu ${fmt(q.V, 3)} m³ · wskaźnik ${q.V > 0 ? fmt(tot / q.V, 0) : '—'} kg/m³</td><td class="n" colspan="${cols.length}">${fmt(tot, 1)}</td></tr></table></div>`;
  return h;
}
// zakotwienie prętów startowych w fundamencie i prętów w stropie ostatniej kondygnacji (jak „Zakotwienie prętów na podporach skrajnych”)
function endAnchHTML() {
  const A = R.anch, sc = R.sched, rows = [], c = R.cov.cnom; if (!sc || !A) return '';
  const st = sc.rows.find(r => r.kind === 'start'), mn = sc.rows.find(r => r.kind === 'main');
  const mand = d => `<br><small>gięcie na trzpieniu φ<sub>m</sub> = <b>${fmt(E.mandrelMin(d), 0)} mm</b> (tab. 8.1N – ${d <= 16 ? '4' : '7'}⌀)</small>`;
  if (st) { const ok = st.inF >= A.lbd - 0.5; rows.push(['Fundament (h<sub>F</sub> = ' + S.det.hF + ' mm)', `startowe ${st.n}⌀${st.d}`, A.lbd, st.inF, `${ok ? 'zagłębienie ≥ l<sub>bd</sub> ✔' : `<span style="color:var(--fail)">✖ zagłębienie &lt; l<sub>bd</sub> – zwiększ h<sub>F</sub> lub zmniejsz ⌀</span>`}; ${st.leg > 0 ? `stopka <b>${fmt(st.leg, 0)} mm</b> na siatce dolnej${A.tension ? '' : ' (pręty ściskane – odgięcie nie skraca zakotwienia, 8.4.1(2))'}` : 'pręty proste'}${st.leg > 0 ? mand(st.d) : ''}`, st.pos]); }
  if (mn && S.det.top === 'anch') { const av = S.det.hTop - c; rows.push([`Strop nad słupem (h = ${S.det.hTop} mm)`, `słupa ${mn.n}⌀${mn.d}`, A.lbd, av, `odgięte do wnętrza: ramię <b>${fmt(mn.leg, 0)} mm</b>${A.lbd > av ? ` (l<sub>bd</sub> − (h − c) = ${fmt(A.lbd - av, 0)} mm)` : ''}${mn.leg + av >= A.lbd - 0.5 ? ' ✔' : ' <span style="color:var(--fail)">✖ za krótkie</span>'}${mand(mn.d)}`, mn.pos]); }
  if (!rows.length) return '';
  return `<div class="h2" style="margin-top:16px">Zakotwienie prętów w fundamencie i w stropie<small>pręty startowe – zagłębienie w fundamencie (h<sub>F</sub> − c<sub>F</sub> − 20 mm) ≥ l<sub>bd</sub>; ostatnia kondygnacja – odgięcie w stropie (8.4.4); kliknij wiersz, aby zmienić</small></div><div class="tscroll"><table class="sched"><tr><th>Miejsce</th><th>Pręty</th><th>l<sub>bd</sub> pręta prostego [mm]</th><th>dostępne [mm]</th><th>Rozwiązanie</th></tr>${rows.map(r => `<tr class="clk" data-spos="${r[5]}"><td>${r[0]}</td><td>${r[1]}</td><td class="n">${fmt(r[2], 0)}</td><td class="n">${fmt(r[3], 0)}</td><td>${r[4]}</td></tr>`).join('')}</table></div>`;
}
// długości zakotwienia i zakładów (jak w BelkaŻB): miejsce, przyczepność, f_bd, σ_sd, l_b,rqd, α₁, α₂, l_bd, l₀
function anchTableHTML() {
  const A = R.anch, sc = R.sched; if (!sc || !A) return '';
  const st = sc.rows.find(r => r.kind === 'start'), mn = sc.rows.find(r => r.kind === 'main' || r.kind === 'startUp'), d = A.dia;
  const cells = al1 => `<td>dobra</td><td class="n">${fmt(A.fbd, 2)}</td><td class="n">${fmt(A.sigma, 0)}</td><td class="n">${fmt(A.lbrqd, 0)}</td><td class="n">${fmt(al1, 2)}</td><td class="n">${fmt(1, 3)}</td>`;
  const lapTxt = v => v == null ? '—' : `${fmt(v, 0)}${Math.abs(v - A.l0req) > 0.5 ? `<br><small>wymagane ${fmt(A.l0req, 0)}</small>` : ''}`;
  const rows = [];
  if (st) { rows.push(`<tr><td>Podstawa słupa</td><td>startowe ⌀${d} – zakład z prętami słupa (${A.tension ? 'rozciągane' : 'ściskane'})</td>${cells(1)}<td class="n"><b>${fmt(A.lbd, 0)}</b></td><td class="n"><b>${lapTxt(sc.lapSt)}</b></td></tr>`);
    rows.push(`<tr><td>Fundament</td><td>startowe ⌀${d} – zakotwienie w fundamencie</td>${cells(A.tension ? A.al1 : 1)}<td class="n"><b>${fmt(A.lbd, 0)}</b></td><td class="n">—</td></tr>`); }
  else rows.push(`<tr><td>Podstawa słupa</td><td>⌀${d} – zakład z prętami słupa niższego</td>${cells(1)}<td class="n"><b>${fmt(A.lbd, 0)}</b></td><td class="n"><b>${lapTxt(A.l0)}</b></td></tr>`);
  if (mn && S.det.top === 'cont') rows.push(`<tr><td>Strop nad słupem</td><td>⌀${d} – zakład z prętami słupa wyżej${R.crank && R.crank.ek > 0 ? ' (pręty odgięte 1:6)' : ''}</td>${cells(1)}<td class="n"><b>${fmt(A.lbd, 0)}</b></td><td class="n"><b>${lapTxt(sc.lapTop)}</b></td></tr>`);
  if (mn && S.det.top === 'anch') rows.push(`<tr><td>Strop nad słupem</td><td>⌀${d} – zakotwienie, odgięcie w stropie</td>${cells(A.tension ? A.al1 : 1)}<td class="n"><b>${fmt(A.lbd, 0)}</b></td><td class="n">—</td></tr>`);
  return `<div class="h2" style="margin-top:16px">Długości zakotwienia i zakładów<small>pręty pionowe – dobre warunki przyczepności (8.4.2(2)); σ<sub>sd</sub> = ${A.sigma >= R.m.fyd - 0.5 ? 'f<sub>yd</sub>' : 'naprężenie obliczeniowe'}; α₆ = ${fmt(A.a6, 1)} (${S.det.lap === '50' ? '50%' : '100%'} prętów łączonych w przekroju) – 8.4.3, 8.4.4, 8.7.3</small></div><div class="tscroll"><table class="sched"><tr><th>Miejsce</th><th>Pręty</th><th>Przyczepność</th><th>f<sub>bd</sub> [MPa]</th><th>σ<sub>sd</sub> [MPa]</th><th>l<sub>b,rqd</sub> [mm]</th><th>α₁</th><th>α₂</th><th>l<sub>bd</sub> [mm]</th><th>l<sub>0</sub> (α₆=${fmt(A.a6, 1)}) [mm]</th></tr>${rows.join('')}</table></div>`;
}
let view3d = false;
const V3 = { yaw: -0.6, pitch: 0.32, k: 1, px: 0, py: 0, mode: 'rot' };
function renderElev(el) {
  if (!R || R.errors.length) { el.innerHTML = errBox(); return; }
  if (!R.lay.n) { el.innerHTML = `<div class="dsumx"></div><div class="h2">Zbrojenie słupa</div>${reqRebHTML()}<p><button class="btn pri" id="elAuto">Dobierz zbrojenie wymagane</button></p>`; renderDsum(); fillReqReb(el); $('#elAuto', el).onclick = () => doAutoReb(); return; }
  const T = R.ties, A = R.anch;
  const W2 = Math.max(520, Math.min(760, el.clientWidth - 40 - 360));
  let h = `<div class="dsumx"></div><div class="h2">Zbrojenie słupa <small>przesuń kursor po słupie – obok przekrój na tej wysokości; kliknij słup – przekrój i siły w tym miejscu; kliknij strefę strzemion lub wymiar zakładu, aby zmienić</small><span style="float:right;display:flex;gap:6px"><button class="btn sm${S.axes.on ? ' on' : ''}" id="elAx" aria-pressed="${S.axes.on}" title="Pokaż / ukryj oś konstrukcyjną w widoku słupa (także w raporcie i DXF)">Osie</button><button class="btn sm" id="elLev" title="Oznaczenia osi i kota wysokościowa (m n.p.m., ±0,000)">Kota i osie…</button><button class="btn sm pri" id="elDxf">Eksport DXF</button></span></div>`;
  h += `<div class="flex"><div class="box elevbox"><div class="v3sw segsw sm" role="tablist" aria-label="Widok"><button data-v3="2d" class="${view3d ? '' : 'on'}">2D</button><button data-v3="3d" class="${view3d ? 'on' : ''}" title="Widok przestrzenny zbrojenia – obrót, przesuw i powiększenie">3D</button></div>`;
  if (view3d) h += `<div class="v3tools segsw sm" role="toolbar" aria-label="Sterowanie widokiem 3D"><button data-v3m="rot" class="${V3.mode === 'pan' ? '' : 'on'}" title="Przeciąganie lewym przyciskiem obraca widok">⟳ Obrót</button><button data-v3m="pan" class="${V3.mode === 'pan' ? 'on' : ''}" title="Przeciąganie lewym przyciskiem przesuwa widok">✥ Przesuw</button><button data-v3z="1" title="Powiększ">+</button><button data-v3z="-1" title="Pomniejsz">−</button><button data-v3r="1" title="Widok domyślny">⌂</button></div><canvas class="v3d" width="${Math.round(W2)}" height="760"></canvas><p class="hint keep" style="margin:4px 0 0;max-width:${Math.round(W2)}px">Lewy przycisk – obrót lub przesuw (wg trybu) · prawy przycisk albo Shift + przeciągnij – przesuw · Ctrl + kółko lub +/− – powiększenie · dwa palce – przesuw i powiększenie · dwuklik – widok domyślny.</p>`;
  else h += `<div class="elevwrap">${Dw.elevationSVG(R, S, { W: W2, H: 760, edit: true })}</div><div class="elevleg"><span><i style="border-color:var(--sv-1d2a3f)"></i>pręty podłużne słupa</span>${S.det.base === 'found' ? '<span><i style="border-color:var(--sv-1d5bb8)"></i>pręty startowe</span>' : ''}${S.det.top === 'cont' ? '<span><i class="ds" style="border-color:var(--sv-7a8494)"></i>pręty słupa wyżej</span>' : ''}<span><i style="border-color:var(--sv-9b1c22)"></i>strzemiona</span><span>① – nr pozycji w zestawieniu stali; kliknij pręt, opis lub koniec pręta (kółko) – wymiary pręta; l₀ – zakład [mm]</span></div>`;
  h += `</div><div style="display:flex;flex-direction:column;gap:14px;min-width:300px;flex:1"><div class="box hsec" id="hsec"></div>
    <div class="box xres"><h4>Strzemiona i zakłady</h4><table class="kv">
      <tr><td>Strzemiona</td><td>⌀${R.lay.dt} (${esc(R.m.sw.short)})</td><td></td></tr>
      <tr><td>Rozstaw w części środkowej s</td><td>${T.s}</td><td>mm</td></tr>
      <tr><td>Rozstaw przy stropach i w strefie zakładu${T.sRedMan ? ' (zadany)' : ''}</td><td>${T.sRed}</td><td>mm</td></tr>
      <tr><td>Strefa zagęszczenia u dołu${T.zMan ? ' (zadana)' : ` (max(b, h)${T.lapZone ? '; zakład + 4⌀' : ''})`}</td><td>${fmt(T.zBot, 0)}</td><td>mm</td></tr>
      <tr><td>Strefa zagęszczenia u góry</td><td>${fmt(T.zTop, 0)}</td><td>mm</td></tr>
      <tr><td>Liczba strzemion w słupie</td><td>${T.sets}</td><td>szt.</td></tr>
      <tr><td>Długość zakładu l₀ (${A.tension ? 'pręty rozciągane' : 'pręty ściskane'}, α₆ = ${fmt(A.a6, 1)})${A.l0man ? ` – zadana, wymagana ${fmt(A.l0req, 0)}` : ''}</td><td>${fmt(A.l0, 0)}</td><td>mm</td></tr>
      <tr><td>Długość zakotwienia l<sub>bd</sub></td><td>${fmt(A.lbd, 0)}</td><td>mm</td></tr></table>
      <p class="hint">Strzemiona zagęszczone (9.5.3(4)) na długości równej większemu wymiarowi przekroju nad stropem/fundamentem i pod stropem${T.lapZone ? ', a także na długości zakładu prętów ⌀ > 14 mm' : ''}. W strefie zakładu prętów ściskanych – strzemię w odległości ≤ 4⌀ za końcem zakładu (8.7.4.2(4)).</p>
      <div class="dbtn" style="justify-content:flex-start"><button class="btn sm" id="elZone">Strefy strzemion…</button><button class="btn sm" id="elLap">Zakład…</button><button class="btn sm" id="elTie">Strzemiona…</button></div></div></div></div>`;
  const manE = S.det.dTop || S.det.dSt || S.det.legTop !== 'auto' || S.det.footF !== 'auto' || S.det.inF !== 'auto' || S.det.l0Man !== 'auto';
  h += `<p style="margin:8px 0 0;display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" id="elAreas" title="Pola przekroju A_s [cm²] dla n prętów ⌀ oraz masa 1 m pręta">Tablica pól przekroju prętów</button>${manE ? '<button class="btn sm" id="elReset" title="Wypusty, zakład, odgięcia i stopki prętów – wartości automatyczne">Przywróć automatyczne wymiary prętów</button>' : ''}</p>`;
  h += endAnchHTML();
  h += `<div class="h2" style="margin-top:16px">Wyciągi prętów <small>kształty i wymiary prętów (bez skali) – długości osiowe [mm], φ<sub>m</sub> – średnica trzpienia gięcia (tab. 8.1N); strzemiona – wymiary zewnętrzne, haki ${S.stir.hookA === 90 ? 90 : 135}° (rys. 8.5: 135° – max(5⌀; 50 mm), 90° – max(10⌀; 70 mm)); kliknij pręt lub strzemię, aby zmienić</small></div><div class="box xbars"><div class="tscroll">${Dw.extractsSVG(R, S, { W: Math.max(600, Math.min(1400, (el.clientWidth || 1000) - 40)) })}</div></div>`;
  h += `<div class="h2" style="margin-top:16px">Zestawienie stali zbrojeniowej<small>orientacyjne – długości osiowe z odgięciami i hakami; słup L = ${fmt(R.g.L / 1000, 2)} m${S.det.base === 'found' ? ' z prętami startowymi w fundamencie' : ''}${S.det.top === 'cont' ? ', z wypustem do słupa wyżej' : ''}; bez naddatku na odpady</small></div>${scheduleHTML()}`;
  h += anchTableHTML();
  el.innerHTML = h; renderDsum();
  $('#elDxf', el).onclick = () => exportDXF();
  $('#elAx', el).onclick = () => { S.axes.on = !S.axes.on; changed(true); };
  $('#elLev', el).onclick = () => axLevPopup(E.colLevels(S) ? null : 'lev');
  $$('[data-axlev]', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); axLevPopup(g.classList.contains('level') && !E.colLevels(S) ? 'lev' : null); }));
  if (ART) { $('#elDxf', el).hidden = true; $('.h2', el).insertAdjacentHTML('beforeend', '<small>eksport DXF i raport .odt – w programie SlupZB.exe lub w pliku app.html</small>'); }
  $$('[data-v3]', el).forEach(b => b.addEventListener('click', () => { view3d = b.dataset.v3 === '3d'; rendered.elev = false; renderElev(el); }));
  const cv = $('canvas.v3d', el); if (cv) draw3D(cv);
  $('#elAreas', el).onclick = () => areasPopup();
  const eR = $('#elReset', el); if (eR) eR.onclick = () => { Object.assign(S.det, { dTop: 0, dSt: 0, legTop: 'auto', footF: 'auto', inF: 'auto', l0Man: 'auto' }); changed(true); toast('Wymiary prętów (wypusty, zakład, odgięcia, stopki) – wartości automatyczne.', 3000); };
  $$('table.sched tr.clk', el).forEach(tr => tr.addEventListener('click', () => { const r = R.sched.rows.find(q => String(q.pos) === tr.dataset.spos); if (!r) return; if (r.kind === 'tie' || r.kind === 'pin') tiePopup(); else barPopup(r.pos); }));
  $('#elZone', el).onclick = () => stirZonePopup('bot'); $('#elLap', el).onclick = () => lapPopup(); $('#elTie', el).onclick = () => tiePopup();
  $$('.elevsvg .stzone', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); stirZonePopup(g.dataset.tz); }));
  $$('.elevsvg .lapdim', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); lapPopup(g.dataset.lap); }));
  $$('.elevsvg .fhit', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); if (g.dataset.el === 'slab') slabPopup(); else foundPopup(); }));
  const posOf = k => { const r = R.sched.rows.find(q => q.kind === k); return r ? r.pos : null; };
  $$('.elevsvg .bend', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); if (g.dataset.end === 'foot') barPopup(posOf('start'), 'B'); else barPopup(posOf('main') || posOf('startUp'), 'T'); }));
  $$('.elevsvg .xbar, .elevsvg .ldr[data-pos]', el).forEach(g => g.addEventListener('click', ev => { ev.stopPropagation(); const r = R.sched.rows.find(q => String(q.pos) === g.dataset.pos); if (!r) return; if (r.kind === 'tie' || r.kind === 'pin') tiePopup(); else barPopup(r.pos); }));
  $$('.xbars svg', el).forEach(sv => { sv.style.cursor = 'pointer'; sv.addEventListener('click', ev => { const t = ev.target.closest('[data-pos]'); const r = t ? R.sched.rows.find(q => String(q.pos) === t.dataset.pos) : null; if (!r) return; if (r.kind === 'tie' || r.kind === 'pin') tiePopup(); else barPopup(r.pos); }); });
  bindElevHover(el);
}
// przekrój na wysokości z: pręty słupa (+ pręty startowe w strefie zakładu), strzemiona w tym miejscu, siły
function zInfo(z) {
  const T = R.ties, A = R.anch, L = R.g.L, n = 40, xi = Math.max(0, Math.min(1, z / L));
  const zone = z < T.zBot ? 'strefa zagęszczenia u dołu' : z > L - T.zTop ? 'strefa zagęszczenia u góry' : 'część środkowa';
  const sp = z < T.zBot || z > L - T.zTop ? T.sRed : T.s, lap = z >= 0 && z <= (R.sched && R.sched.lapSt != null ? R.sched.lapSt : A.l0);
  const rows = ['y', 'z'].map(d => { const o = govOf(d), ms = Dw.momentSeries(R, o, d), i = Math.round(xi * n), M = ms.tot[i], N = o.fr.Nat(xi), U2 = R.dirs[d].U, MRd = U2 ? U2.MRd(N, M >= 0 ? 1 : -1) : null; return { d, o, M, N, MRd: MRd === null ? NaN : MRd / 1e6 }; });
  return { z, zone, sp, lap, rows };
}
function hoverSecHTML(z) {
  const q = zInfo(z);
  return `<h4>Przekrój na wysokości z = ${fmt(z / 1000, 2)} m <small>· ${q.zone}${q.lap ? ' · strefa zakładu (pręty startowe ○)' : ''}</small></h4>${Dw.sectionSVG(R, { W: 300, H: 300, starter: q.lap })}
    <table class="kv"><tr><td>Zbrojenie</td><td>${R.lay.n}⌀${R.lay.dmax}${q.lap ? ` + ${R.lay.n}⌀${R.lay.dmax} (startowe)` : ''}</td></tr><tr><td>Strzemiona</td><td>⌀${R.lay.dt} co ${q.sp} mm</td></tr>
    ${q.rows.map(r => `<tr><td>M<sub>Ed,${r.d}</sub> / M<sub>Rd,${r.d}</sub></td><td>${fmt(r.M, 1)} / ${fmt(r.MRd, 1)} kNm <small>(${esc(r.o.c.name)})</small></td></tr>`).join('')}<tr><td>N<sub>Ed</sub></td><td>${fmt(q.rows[0].N / 1e3, 0)} kN</td></tr></table>`;
}
function bindElevHover(el) {
  const svg = $('svg.elevsvg', el), hs = $('#hsec', el); if (!hs) return;
  const show = z => { hs.innerHTML = hoverSecHTML(Math.max(0, Math.min(R.g.L, z))); };
  show(R.g.L / 2);
  if (!svg) return;
  const zb = +svg.dataset.zb, k = +svg.dataset.k, Hh = +svg.dataset.hh, mb = +svg.dataset.mb, x0 = +svg.dataset.x0, x1 = +svg.dataset.x1, L = +svg.dataset.l;
  const ns = 'http://www.w3.org/2000/svg', cur = document.createElementNS(ns, 'line');
  cur.setAttribute('x1', x0 - 10); cur.setAttribute('x2', x1 + 10); cur.setAttribute('stroke-width', '1.4'); cur.setAttribute('stroke-dasharray', '4 3'); cur.style.stroke = 'var(--acc)'; cur.style.display = 'none'; cur.style.pointerEvents = 'none'; svg.appendChild(cur);
  const zOf = ev => { const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; const px = vb.x + (ev.clientX - r.left) * vb.width / r.width, py = vb.y + (ev.clientY - r.top) * vb.height / r.height; return { z: zb + (Hh - mb - py) / k, px, py }; };
  const inside = q => q.px >= x0 - 12 && q.px <= x1 + 12 && q.z >= 0 && q.z <= L;
  let pend = null, last = null;
  svg.addEventListener('mousemove', ev => { const q = zOf(ev); if (!inside(q)) { cur.style.display = 'none'; return; } cur.setAttribute('y1', q.py); cur.setAttribute('y2', q.py); cur.style.display = ''; svg.style.cursor = 'crosshair'; const zz = Math.round(q.z / 10) * 10; if (zz === last) return; last = zz; if (!pend) pend = requestAnimationFrame(() => { pend = null; show(last); }); });
  svg.addEventListener('mouseleave', () => { cur.style.display = 'none'; svg.style.cursor = ''; });
  svg.addEventListener('click', ev => { if (ev.target.closest('.stzone, .lapdim, .fhit, .bend, .zdrag, .ldr, .xbar')) return; const q = zOf(ev); if (inside(q)) zSecPopup(Math.round(q.z / 10) * 10); });
  // przeciąganie granicy strefy zagęszczenia strzemion (dół / góra) – długość strefy zadana ręcznie, co 50 mm
  $$('.zdrag', svg).forEach(hd => hd.addEventListener('pointerdown', ev => {
    ev.preventDefault(); ev.stopPropagation(); const kz = hd.dataset.zd; hd.setPointerCapture(ev.pointerId);
    const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text'); lbl.setAttribute('font-size', '10'); lbl.setAttribute('font-weight', '700'); lbl.style.fill = 'var(--acc)'; svg.appendChild(lbl);
    let val = null;
    const mv = e2 => { const q = zOf(e2), z = Math.max(0, Math.min(L, q.z)); val = Math.round((kz === 'bot' ? z : L - z) / 50) * 50; val = Math.max(0, Math.min(L, val)); hd.setAttribute('transform', `translate(0,${q.py - (+hd.querySelector('line').getAttribute('y1'))})`); lbl.setAttribute('x', x1 + 30); lbl.setAttribute('y', q.py + 4); lbl.textContent = `strefa ${kz === 'bot' ? 'u dołu' : 'u góry'}: ${val} mm`; };
    const up = () => { hd.removeEventListener('pointermove', mv); hd.removeEventListener('pointerup', up); lbl.remove(); if (val !== null) { S.stir[kz === 'bot' ? 'zB' : 'zT'] = val; changed(true); toast(`Strefa zagęszczenia ${kz === 'bot' ? 'u dołu' : 'u góry'}: ${val} mm (zadana ręcznie – przywrócenie: Strefy strzemion… → auto).`, 3500); } };
    hd.addEventListener('pointermove', mv); hd.addEventListener('pointerup', up);
  }));
}
function zSecPopup(z) {
  const L = R.g.L, m = $('#modal'), q = zInfo(z);
  m.innerHTML = `<div class="dlg secpop xres"><h3>Przekrój słupa na wysokości z = ${fmt(z / 1000, 2)} m</h3>
    <div class="secnav"><button class="btn sm" data-dz="-500">▼ 0,5 m</button><button class="btn sm" data-dz="-100">▼ 0,1 m</button><label>z = <input class="txt sm" id="zsZ" value="${fmt(z / 1000, 2)}"> m</label><button class="btn sm" data-dz="100">0,1 m ▲</button><button class="btn sm" data-dz="500">0,5 m ▲</button></div>
    <div class="flex" style="gap:8px;justify-content:center">${Dw.sectionSVG(R, { W: 330, H: 330, edit: true, starter: q.lap })}</div>
    <div class="secedbar"><span>Zmień:</span><button class="btn sm" data-zz="bars">Pręty podłużne</button><button class="btn sm" data-zz="ties">Strzemiona</button><button class="btn sm" data-zz="zone">Strefy strzemion</button><button class="btn sm" data-zz="dims">Wymiary</button><button class="btn sm" data-zz="cov">Otulina</button></div>
    <table class="kv"><tr><td>Miejsce</td><td colspan="2">${q.zone}${q.lap ? ' – strefa zakładu prętów' : ''}</td></tr><tr><td>Strzemiona</td><td colspan="2">⌀${R.lay.dt} co ${q.sp} mm</td></tr>
    ${q.rows.map(r => `<tr><td>Płaszczyzna ${PL(r.d)}: M<sub>Ed,${r.d}</sub> / M<sub>Rd,${r.d}</sub>(N<sub>Ed</sub>)</td><td>${fmt(r.M, 1)} / ${fmt(r.MRd, 1)}</td><td>kNm (${isFinite(r.MRd) && r.MRd > 0 ? fmt(Math.abs(r.M) / r.MRd * 100, 0) : '∞'}%) – ${esc(r.o.c.name)}</td></tr>`).join('')}
    <tr><td>N<sub>Ed</sub></td><td>${fmt(q.rows[0].N / 1e3, 0)}</td><td>kN</td></tr></table>
    <p class="hint keep">Momenty z imperfekcją i efektami II rzędu (kombinacje decydujące w każdej płaszczyźnie); M<sub>Rd</sub> przy N<sub>Ed</sub> na tej wysokości. Kliknij wiersz – jak obliczono.</p>
    <div class="dbtn"><button class="btn pri" id="nClose">Zamknij</button></div></div>`;
  m.style.display = 'flex'; popRedraw = null;
  $('#nClose', m).onclick = closeModal;
  $$('[data-dz]', m).forEach(b => b.onclick = () => zSecPopup(Math.max(0, Math.min(L, z + +b.dataset.dz))));
  const inp = $('#zsZ', m); inp.addEventListener('change', () => { const v = parseNum(inp.value); if (v !== null) zSecPopup(Math.max(0, Math.min(L, v * 1000))); }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.dispatchEvent(new Event('change')); });
  $$('[data-zz]', m).forEach(b => b.onclick = () => { const k = b.dataset.zz; if (k === 'zone') stirZonePopup(z < R.ties.zBot ? 'bot' : z > L - R.ties.zTop ? 'top' : 'mid'); else zoneClick(k); });
  $$('svg.secedit [data-z]', m).forEach(zn => zn.addEventListener('click', ev => { ev.stopPropagation(); zoneClick(zn.dataset.z); }));
}
// strefy strzemion: rozstaw w strefie i długość stref zagęszczenia (auto albo zadane)
function stirZonePopup(kz) {
  const T = R.ties;
  const opt = (v, list, auto) => [['auto', auto], ...list.map(x => [x, x + ' mm'])];
  miniPop('Strefy strzemion', () => `<div class="fields">
      <div class="row"><label>Rozstaw w części środkowej s</label>${selHTML('szS', opt(0, [100, 125, 150, 175, 200, 225, 250, 300, 350, 400], `auto (${T.sMan ? T.s : T.sAuto} mm)`), S.stir.s)}<span></span></div>
      <div class="row"><label>Rozstaw w strefach zagęszczenia s<sub>red</sub></label>${selHTML('szR', opt(0, [50, 75, 100, 125, 150, 175, 200, 225, 240], `auto (≤ 0,6·s_cl,tmax = ${fmt(T.sclRed, 0)} mm)`), S.stir.sRed)}<span></span></div>
      <div class="row"><label>Długość strefy u dołu</label>${selHTML('szB', opt(0, [300, 400, 500, 600, 700, 800, 1000, 1200, 1500, 2000], `auto (${fmt(T.zBotReq, 0)} mm)`), S.stir.zB)}<span></span></div>
      <div class="row"><label>Długość strefy u góry</label>${selHTML('szT', opt(0, [300, 400, 500, 600, 700, 800, 1000], `auto (${fmt(T.zTopReq, 0)} mm)`), S.stir.zT)}<span></span></div></div>
    <div class="hint keep">Wymagane (9.5.3(3), (4)): s ≤ s<sub>cl,tmax</sub> = ${fmt(T.scl, 0)} mm; przy stropach i w strefie zakładu s ≤ ${fmt(T.sclRed, 0)} mm na długości ≥ max(b, h) = ${fmt(T.zB0, 0)} mm${T.lapZone ? ` (u dołu – długość zakładu + 4⌀ = ${fmt(T.lapZone, 0)} mm)` : ''}. Teraz: dół ${fmt(T.zBot, 0)} mm co ${T.sRed}, środek co ${T.s}, góra ${fmt(T.zTop, 0)} mm co ${T.sRed}; ${T.sets} strzemion.${kz ? ` Kliknięta strefa: ${kz === 'bot' ? 'dolna' : kz === 'top' ? 'górna' : 'środkowa'}.` : ''}</div>`,
    m => { const set = (k, v) => { S.stir[k] = v === 'auto' ? 'auto' : +v; changed(true); }; $('#szS', m).onchange = e => set('s', e.target.value); $('#szR', m).onchange = e => set('sRed', e.target.value); $('#szB', m).onchange = e => set('zB', e.target.value); $('#szT', m).onchange = e => set('zT', e.target.value); }, { noPrev: true });
  const sel = { bot: '#szB', top: '#szT', mid: '#szS' }[kz]; if (sel) setTimeout(() => hlg('#modal ' + sel), 50);
}
// długość zakładu prętów (auto – wymagana, albo zadana; mniejsza od wymaganej – warunek niespełniony)
// fundament / słup niższy: wymiary fundamentu, otulina dolna, zagłębienie i stopka prętów startowych
const optInp = (id, v, ph, list, unit) => `<div class="combo"><input id="${id}" value="${v === 'auto' || v === '' || v === undefined ? '' : esc(showNum(v))}" placeholder="${esc(ph)}" autocomplete="off" inputmode="decimal"><button tabindex="-1" data-list='${JSON.stringify(list)}' aria-label="lista">▾</button></div><span class="unit">${unit || 'mm'}</span>`;
function bindOpt(m, id, set, opts) {
  const inp = $('#' + id, m); if (!inp) return; opts = opts || {};
  const ap = () => { const raw = inp.value.trim(); if (raw === '') { inp.classList.remove('bad'); set(opts.req ? null : 'auto'); return; } const v = parseNum(raw); const bad = v === null || (opts.min !== undefined && v < opts.min) || (opts.max !== undefined && v > opts.max); inp.classList.toggle('bad', bad); if (!bad) set(v); };
  inp.addEventListener('change', ap); inp.addEventListener('keydown', e => { if (e.key === 'Enter') ap(); });
  const b = inp.nextElementSibling; if (b) b.addEventListener('mousedown', e => { e.preventDefault(); openList(b); });
}
function foundPopup() {
  const D0 = R && R.g ? R.g.dir.y.depth : 400;
  miniPop('Dół słupa – fundament / słup niższy', () => {
    const st = R && R.sched ? R.sched.rows.find(r => r.kind === 'start') : null, A = R && R.anch;
    return `<div class="fields"><div class="row wide"><label>Dół słupa</label>${selHTML('fdB', [['found', 'fundament – pręty startowe'], ['col', 'słup kondygnacji niższej – zakład nad stropem']], S.det.base)}</div>
      ${S.det.base === 'found' ? `<div class="row"><label>Wysokość fundamentu h<sub>F</sub></label>${optInp('fdH', S.det.hF, '', [400, 500, 600, 700, 800, 1000, 1200, 1500])}</div>
      <div class="row"><label>Szerokość fundamentu (rysunek)</label>${optInp('fdW', S.det.bF, `auto ${D0 + 800}`, ['', 800, 1000, 1200, 1500, 2000, 2500, 3000])}</div>
      <div class="row"><label>Otulina dolna fundamentu c<sub>F</sub></label>${optInp('fdC', S.det.cF, '', [40, 50, 60, 75])}</div>
      <div class="row"><label>Zagłębienie prętów startowych w fundamencie</label>${optInp('fdI', S.det.inF, `auto ${S.det.hF - S.det.cF - 20}`, ['', 300, 400, 500, 600, 700, 800, 1000])}</div>
      <div class="row"><label>Stopka (odgięcie) prętów startowych</label>${optInp('fdF', S.det.footF, `auto ${st ? st.leg : 200}`, ['', 150, 200, 250, 300, 400])}</div>` : ''}</div>
      <div class="hint keep">${S.det.base === 'found' ? `Pręty startowe sięgają nad siatkę dolną fundamentu (h<sub>F</sub> − c<sub>F</sub> − 20 mm) i wychodzą ponad fundament na długość zakładu l₀ = ${A ? fmt(A.l0, 0) : '—'} mm. Wymagane zakotwienie l<sub>bd</sub> = ${A ? fmt(A.lbd, 0) : '—'} mm ${st && A ? (st.inF >= A.lbd ? '≤' : '>') : ''} ${st ? fmt(st.inF, 0) + ' mm (zagłębienie)' : ''}. Puste pole – wartość automatyczna.` : 'Pręty słupa niższego wychodzą ponad strop na długość zakładu (zakładka Zbrojenie słupa, wymiar l₀).'}</div>`;
  }, m => {
    $('#fdB', m).onchange = e => { S.det.base = e.target.value; changed(true); };
    bindOpt(m, 'fdH', v => { if (v !== null && v !== 'auto') { S.det.hF = v; changed(true); } }, { min: 200, max: 4000, req: true });
    bindOpt(m, 'fdW', v => { S.det.bF = v; changed(true); }, { min: 200, max: 10000 });
    bindOpt(m, 'fdC', v => { if (v !== null && v !== 'auto') { S.det.cF = v; changed(true); } }, { min: 20, max: 150, req: true });
    bindOpt(m, 'fdI', v => { S.det.inF = v; changed(true); }, { min: 100, max: 4000 });
    bindOpt(m, 'fdF', v => { S.det.footF = v; changed(true); }, { min: 0, max: 2000 });
  }, { noPrev: true });
}
// góra słupa – strop / belka: grubość, szerokość (rysunek), zakończenie prętów (zakład / odgięcie)
function slabPopup() {
  const D0 = R && R.g ? R.g.dir.y.depth : 400;
  miniPop('Góra słupa – strop / belka', () => {
    const mn = R && R.sched ? R.sched.rows.find(r => r.kind === 'main') : null;
    return `<div class="fields"><div class="row wide"><label>Góra słupa</label>${selHTML('sbT', [['cont', 'pręty przedłużone na zakład do słupa wyżej'], ['anch', 'ostatnia kondygnacja – pręty zakotwione w stropie / belce']], S.det.top)}</div>
      <div class="row"><label>Grubość stropu / wysokość belki</label>${optInp('sbH', S.det.hTop, '', [200, 250, 300, 400, 500, 600, 700])}</div>
      <div class="row"><label>Szerokość stropu / belki (rysunek)</label>${optInp('sbW', S.det.bTop, `auto ${D0 + 1200}`, ['', 600, 1000, 1500, 2000, 3000])}</div>
      ${S.det.top === 'anch' ? `<div class="row"><label>Odgięcie prętów w stropie (długość ramienia)</label>${optInp('sbL', S.det.legTop, `auto ${mn ? mn.leg : 200}`, ['', 150, 200, 250, 300, 400, 500])}</div>` : ''}
      ${S.det.top === 'cont' ? `<div class="row wide"><label>Pręty w węźle (butelkowanie)</label>${selHTML('sbK', [['auto', 'odgięte do wnętrza 1:6 – pręty słupa wyżej obok (zalecane)'], ['off', 'proste – bez odgięcia (pręty słupa wyżej wewnątrz)']], S.det.crank)}</div>
      ${STACK ? `<div class="row wide"><label>Słup wyżej</label><span class="hint keep" style="margin:0">${S.upSec ? `${esc(S.upSec.name || 'kondygnacja wyżej')}: ${S.upSec.shape === 'circ' ? '⌀' + S.upSec.D : S.upSec.b + ' × ' + S.upSec.h} mm` : '—'} (z modelu wielokondygnacyjnego)</span></div>` : `<div class="row"><label>Słup wyżej – przekrój b × h [mm] (puste: taki sam)</label><div class="fl2"><input class="txt n" id="sbUb" value="${S.upSec && S.upSec.b ? S.upSec.b : ''}" placeholder="${S.geom.shape === 'circ' ? '⌀D' : S.geom.b}"><input class="txt n" id="sbUh" value="${S.upSec && S.upSec.h ? S.upSec.h : ''}" placeholder="${S.geom.shape === 'circ' ? '' : S.geom.h}" ${S.geom.shape === 'circ' ? 'disabled' : ''}></div></div>`}` : ''}</div>
      <div class="hint keep">${S.det.top === 'anch' ? `Pręty kończą się pod zbrojeniem stropu (otulina + strzemię) i są odgięte do wnętrza; ramię automatycznie max(12⌀; 150 mm; l<sub>bd</sub> − (h − c)).` : `Pręty wychodzą ponad strop na długość zakładu l₀ = ${R && R.anch ? fmt(R.anch.l0, 0) : '—'} mm (zmiana: wymiar zakładu na rysunku).${R && R.crank && R.crank.ek ? ` Odgięcie (butelkowanie): odsunięcie e<sub>k</sub> = ${fmt(R.crank.ek, 0)} mm (⌀${R.crank.d}${R.crank.red ? ` + zmniejszenie przekroju ${fmt(R.crank.red, 0)} mm` : ''}) na długości ${fmt(R.crank.lk, 0)} mm (1:6)${R.crank.inSlab ? ', w grubości stropu' : ' – początek poniżej spodu stropu: w miejscu odgięcia dodatkowe strzemię (siła odchylająca ≈ F/6)'}.` : ''}${R && R.crank && R.crank.sep ? ` Zmniejszenie przekroju ${fmt(R.crank.red, 0)} mm > 75 mm – pręty kończą się w stropie, słup wyżej ma osobne pręty startowe (l<sub>bd</sub> w słupie dolnym + strop + l₀).` : ''}`} Puste pole – wartość automatyczna.</div>`;
  }, m => {
    $('#sbT', m).onchange = e => { S.det.top = e.target.value; changed(true); };
    bindOpt(m, 'sbH', v => { if (v !== null && v !== 'auto') { S.det.hTop = v; changed(true); } }, { min: 100, max: 3000, req: true });
    bindOpt(m, 'sbW', v => { S.det.bTop = v; changed(true); }, { min: 200, max: 20000 });
    bindOpt(m, 'sbL', v => { S.det.legTop = v; changed(true); }, { min: 0, max: 3000 });
    const k = $('#sbK', m); if (k) k.onchange = e => { S.det.crank = e.target.value; changed(true); };
    const up = () => { const b = parseNum($('#sbUb', m).value), h = S.geom.shape === 'circ' ? b : parseNum($('#sbUh', m).value); if (!b && !h) S.upSec = null; else S.upSec = { shape: S.geom.shape === 'circ' ? 'circ' : S.geom.shape === 'rect' ? 'rect' : 'other', b: b || S.geom.b, h: h || S.geom.h, D: b || S.geom.D, name: 'słup wyżej' }; changed(true); };
    ['sbUb', 'sbUh'].forEach(id => { const i = $('#' + id, m); if (i) i.addEventListener('change', up); });
  }, { noPrev: true });
}
// okno „Osie i kota wysokościowa” (jak w BelkaŻB 2.12–2.13): oznaczenia osi konstrukcyjnych przez środek słupa, rzędna podstawy słupa
// [m n.p.m.] z poziomem ±0,000 (rzędna względna liczona w obie strony); koty: podstawa, spód i góra stropu – widok słupa, raport, DXF
function axLevPopup(focus) {
  const m = $('#modal'), A = S.axes, Lv = S.lev, n3 = v => (v === '' || v == null ? '' : (+v).toFixed(3).replace('.', ',')), pn = v => { const t = String(v || '').trim().replace(/−/g, '-').replace(/^\+/, '').replace(/^±/, ''); return t === '' ? '' : parseNum(t); };
  const rel0 = Lv.base !== '' && Lv.zero !== '' ? Math.round((Lv.base - Lv.zero) * 1000) / 1000 : '';
  m.innerHTML = `<div class="dlg barpop axpop"><h3>Osie i kota wysokościowa</h3>
    <div class="zl"><div class="opth">Osie konstrukcyjne</div>
      <label class="chk"><input type="checkbox" id="axOn" ${A.on ? 'checked' : ''}><span>Pokaż oś słupa w widoku zbrojenia (zakładka Zbrojenie słupa, raport, DXF)</span></label>
      <label class="chk"><input type="checkbox" id="axSec" ${A.sec ? 'checked' : ''}><span>Osie na przekroju poprzecznym (obie osie przez środek przekroju)</span></label>
      <div class="zg"><span>Oś w widoku słupa (płaszczyzna h)</span><input class="txt" id="axH" value="${esc(A.h)}" maxlength="8" style="width:80px"><small class="mut">np. A, B, 1, A'</small></div>
      <div class="zg"><span>Oś prostopadła (płaszczyzna b)</span><input class="txt" id="axB" value="${esc(A.b)}" maxlength="8" style="width:80px"><small class="mut">słup w przecięciu osi, np. B/3</small></div>
      <div class="opth">Kota wysokościowa</div>
      <label class="chk"><input type="checkbox" id="lvOn" ${Lv.on ? 'checked' : ''}><span>Pokaż koty w widoku słupa – podstawa (góra fundamentu / stropu niższego), spód i góra stropu nad słupem</span></label>
      <div class="zg"><span>Podstawa słupa</span><input class="txt" id="lvBase" value="${n3(Lv.base)}" placeholder="np. 212,350" inputmode="decimal" style="width:110px"><span>m n.p.m.</span></div>
      <div class="zg"><span>Poziom ±0,000</span><input class="txt" id="lvZero" value="${n3(Lv.zero)}" placeholder="opcjonalnie" inputmode="decimal" style="width:110px"><span>m n.p.m.</span></div>
      <div class="zg"><span>Podstawa względem ±0,000</span><input class="txt" id="lvRel" value="${n3(rel0)}" placeholder="np. −0,150" inputmode="decimal" style="width:110px"><span>m</span></div>
      <p class="hint keep" id="lvInfo"></p></div>
    <div class="iss" id="lvErr" style="display:none"></div>
    <div class="dbtn"><span class="sp"></span><button class="btn" id="lvCancel">Anuluj</button><button class="btn pri" id="lvOk">Zastosuj</button></div></div>`;
  m.style.display = 'flex'; popRedraw = null;
  const base = $('#lvBase', m), zero = $('#lvZero', m), rel = $('#lvRel', m), info = $('#lvInfo', m);
  const showInfo = () => { const b = pn(base.value), z = pn(zero.value);
    if (typeof b !== 'number') { info.innerHTML = 'Wpisz rzędną podstawy słupa w m n.p.m. (albo poziom ±0,000 i rzędną względną) – koty pojawią się w widoku słupa, w raporcie i w DXF.'; return; }
    const Lm = S.geom.L, ht = S.det.hTop / 1000, r = v => typeof z === 'number' ? ` (${E.levFmt(v - z)})` : '';
    info.innerHTML = `Podstawa <b>${E.levFmt(b)}</b>${r(b)}; spód stropu <b>${E.levFmt(b + Lm)}</b>${r(b + Lm)} (L = ${fmt(Lm, 2)} m); góra stropu <b>${E.levFmt(b + Lm + ht)}</b>${r(b + Lm + ht)} (h = ${S.det.hTop} mm) – m n.p.m.`; };
  base.addEventListener('input', () => { const b = pn(base.value), z = pn(zero.value); if (typeof b === 'number' && typeof z === 'number') rel.value = n3(b - z); showInfo(); });
  zero.addEventListener('input', () => { const b = pn(base.value), z = pn(zero.value), r = pn(rel.value); if (typeof z === 'number' && typeof b === 'number') rel.value = n3(b - z); else if (typeof z === 'number' && typeof r === 'number') base.value = n3(z + r); showInfo(); });
  rel.addEventListener('input', () => { const z = pn(zero.value), r = pn(rel.value); if (typeof z === 'number' && typeof r === 'number') base.value = n3(z + r); showInfo(); });
  showInfo();
  const close = () => { m.style.display = 'none'; };
  $('#lvCancel', m).onclick = close;
  $('#lvOk', m).onclick = () => {
    const err = $('#lvErr', m), bad = t => { err.textContent = t; err.style.display = ''; };
    const b = pn(base.value), z = pn(zero.value);
    if (b === null || (b !== '' && Math.abs(b) > 9000)) { base.classList.add('bad'); return bad('Rzędna podstawy słupa: liczba w m n.p.m. (np. 212,350).'); }
    if (z === null || (z !== '' && Math.abs(z) > 9000)) { zero.classList.add('bad'); return bad('Poziom ±0,000: liczba w m n.p.m. albo puste pole.'); }
    S.axes = { on: $('#axOn', m).checked, sec: $('#axSec', m).checked, h: $('#axH', m).value.trim().slice(0, 8) || 'A', b: $('#axB', m).value.trim().slice(0, 8) || '1' };
    S.lev = { on: $('#lvOn', m).checked, base: b, zero: z };
    close(); changed(true);
  };
  m.querySelectorAll('input.txt').forEach(inp => inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); $('#lvOk', m).click(); } }));
  const f = focus === 'lev' ? base : focus === 'ax' ? $('#axH', m) : null; if (f) setTimeout(() => { f.focus(); f.select && f.select(); }, 30);
}
U.axLevPopup = axLevPopup;
function lapPopup(wh) {
  // wartości odświeżane przy każdym przerysowaniu okna (po zmianie obliczenia są liczone od nowa)
  let A = R.anch, cur = null; const key = wh === 'top' ? 'dTop' : wh === 'bot' && R.sched && R.sched.lapSt != null ? 'dSt' : null;
  const upd0 = () => { A = R.anch; const sc = R.sched; cur = !sc ? null : key === 'dTop' ? sc.lapTop : key === 'dSt' ? sc.lapSt : null; };
  miniPop(wh === 'top' ? 'Zakład prętów nad stropem' : wh === 'bot' ? 'Zakład prętów nad podstawą słupa' : 'Zakład prętów podłużnych', () => (upd0(), `<div class="fields"><div class="row"><label>Długość zakładu l₀</label><div class="combo"><input id="lpL" value="${S.det.l0Man === 'auto' ? '' : esc(showNum(S.det.l0Man))}" placeholder="auto ${fmt(A.l0req, 0)}" autocomplete="off"><button tabindex="-1" data-list='["", 500, 600, 700, 800, 900, 1000, 1200, 1500]' aria-label="lista">▾</button></div><span class="unit">mm</span></div>
      <div class="row wide"><label>Udział prętów łączonych w jednym przekroju</label>${selHTML('lpA', [['100', 'wszystkie pręty (α₆ = 1,5)'], ['50', '50% prętów (α₆ = 1,4)']], S.det.lap)}</div>
      ${key ? `<div class="row"><label>${key === 'dTop' ? 'Wypust nad stropem' : 'Wypust prętów startowych'} – przedłużenie (+) / skrócenie (−)</label><input class="txt" id="lpD" value="${S.det[key] ? S.det[key] : ''}" placeholder="0" inputmode="decimal" autocomplete="off"><span class="unit">mm</span></div>` : ''}</div>
    ${key ? `<div class="hint keep">W tym miejscu: zakład <b>${fmt(cur, 0)} mm</b> = l₀ ${S.det[key] ? (S.det[key] > 0 ? '+ ' : '− ') + Math.abs(S.det[key]) + ' mm' : ''}${cur < A.l0req - 0.5 ? ' – <span style="color:var(--fail)">krótszy od wymaganego</span>' : ''}. Pełne wymiary pręta: kliknij pręt na rysunku lub w wyciągach.</div>` : ''}
    <div class="hint keep">Wymagane (8.7.3): l₀ = α₆·l<sub>b,rqd</sub> ≥ l<sub>0,min</sub> = max(0,3·α₆·l<sub>b,rqd</sub>; 15⌀; 200 mm) → <b>${fmt(A.l0req, 0)} mm</b> (${A.tension ? 'pręty rozciągane' : 'pręty ściskane'}, l<sub>b,rqd</sub> = ${fmt(A.lbrqd, 0)} mm). Puste pole – długość wymagana. Długość zakładu zmienia długości prętów startowych i strefę zagęszczenia strzemion.</div>`),
    m => { const inp = $('#lpL', m); const ap = fin => { const raw = inp.value.trim(); if (raw === '') { if (S.det.l0Man !== 'auto') { S.det.l0Man = 'auto'; changed(false); } inp.classList.remove('bad'); return; } const v = parseNum(raw), bad = v === null || v < 100 || v > 5000; inp.classList.toggle('bad', bad); if (bad) return; if (fin && v !== S.det.l0Man) { S.det.l0Man = v; changed(false); } };
      inp.addEventListener('change', () => ap(true)); inp.addEventListener('keydown', e => { if (e.key === 'Enter') ap(true); });
      inp.nextElementSibling.addEventListener('mousedown', e => { e.preventDefault(); openList(inp.nextElementSibling); });
      inp.dataset.k = 'det.l0Man'; inp.dataset.min = '100'; inp.dataset.max = '5000';
      $('#lpA', m).onchange = e => { S.det.lap = e.target.value; changed(false); };
      const dI = $('#lpD', m); if (dI) { const apD = () => { const t = dI.value.trim().replace(/−/g, '-'), v = t === '' ? 0 : parseNum(t), bad = v === null || Math.abs(v) > 5000; dI.classList.toggle('bad', bad); if (!bad && Math.round(v) !== (S.det[key] || 0)) { S.det[key] = Math.round(v); changed(false); } }; dI.addEventListener('change', apD); dI.addEventListener('keydown', e => { if (e.key === 'Enter') apD(); }); } }, { noPrev: true });
}
// okno „Wymiary pręta” (jak w BelkaŻB): średnica prętów podłużnych, odcinek prosty (długość osiowa), koniec dolny i górny
// (zakład / odgięcie / stopka), przedłużenie (+) / skrócenie (−) wypustu, długość rozwinięta ≤ L_max; focusEnd: 'B' – koniec dolny, 'T' – górny
function replaceDia(d0, d1) {
  const rb = S.reb; if (d0 === d1) return;
  if (rb.dc === d0) rb.dc = d1; if (rb.dm === d0) rb.dm = d1; if (rb.dci === d0) rb.dci = d1;
  if (rb.fc) Object.values(rb.fc).forEach(f => { if (!f) return; if (f.d === d0) f.d = d1; if (f.d2 === d0) f.d2 = d1; if (f.L2 && f.L2.d === d0) f.L2.d = d1; });
  if (rb.edge) Object.values(rb.edge).forEach(e => { if (e && e.d === d0) e.d = d1; });
}
function barPopup(pos, focusEnd) {
  const sc = R && R.sched; if (!sc) return;
  const r0 = sc.rows.find(r => String(r.pos) === String(pos)); if (!r0 || !['main', 'start', 'startUp'].includes(r0.kind)) return;
  const A = R.anch, det = S.det, m = $('#modal'), isSt = r0.kind === 'start', isUp = r0.kind === 'startUp', cont = det.top === 'cont';
  const Lmax = det.Lmax > 0 ? det.Lmax * 1000 : Infinity, c = R.cov.cnom, dt = R.lay.dt;
  const nm = r0.name.replace(/ \(odgięte\)$/, ''), twin = sc.rows.filter(r => ['main', 'start', 'startUp'].includes(r.kind) && r.d === r0.d);
  // stan roboczy okna (zastosowany dopiero przyciskiem Zastosuj)
  const W = { d: r0.d, top: cont ? (det.crank === 'off' ? 'straight' : 'crank') : 'anch', base: det.base, dTop: det.dTop || 0, dSt: det.dSt || 0,
    leg: det.legTop, foot: det.footF === 'auto' ? 'auto' : (+det.footF > 0 ? 'bend' : 'none'), footV: det.footF !== 'auto' && +det.footF > 0 ? det.footF : (r0.footAuto || r0.leg || 200), inF: det.inF };
  const lapNow = (k, dv) => Math.max(0, A.l0 + dv), c10 = v => Math.ceil(v / 10 - 1e-9) * 10, kOn = () => !isSt && !isUp && W.top === 'crank' && R.crank && R.crank.ek > 0;
  const legAuto = r0.legAuto || Math.max(12 * r0.d, 150);
  const devLen = () => {
    if (isSt) { const inF = W.inF !== 'auto' && W.inF > 0 ? Math.min(W.inF, det.hF - det.cF - 20) : r0.inFAuto, foot = W.foot === 'auto' ? r0.footAuto : W.foot === 'bend' ? W.footV : 0;
      return c10(inF + lapNow('st', W.dSt) + (det.kicker || 0) + foot); }
    if (isUp) return c10(A.lbd + det.hTop + lapNow('top', W.dTop));
    if (W.top === 'anch') return c10(R.g.L + det.hTop - c - dt - r0.d + (W.leg !== 'auto' && W.leg >= 0 ? W.leg : legAuto));
    if (kOn()) return c10(R.crank.z0 + Math.hypot(R.crank.lk, R.crank.ek) + lapNow('top', W.dTop));
    return c10(R.g.L + det.hTop + lapNow('top', W.dTop));
  };
  const straightAuto = () => isSt ? (r0.inF + A.l0 + (det.kicker || 0)) : isUp ? A.lbd + det.hTop + A.l0 : (W.top === 'anch' ? R.g.L + det.hTop - c - dt - r0.d : (kOn() ? c10(R.crank.z0 + Math.hypot(R.crank.lk, R.crank.ek) + A.l0) : R.g.L + det.hTop + A.l0));
  const lapInfo = (wh, dv) => { const v = lapNow(wh, dv), bad = v < A.l0req - 0.5;
    return `${wh === 'st' ? 'wypust nad fundamentem (zakład z prętami słupa)' : 'wypust nad stropem (zakład z prętami słupa wyżej)'}: automatycznie ${fmt(A.l0, 0)} mm (wymagane l₀ = ${fmt(A.l0req, 0)} mm) → po zmianie ≈ <b>${fmt(v, 0)}</b> mm${bad ? ' <span style="color:var(--fail)">✖ krótszy od wymaganego – zaznaczone w Podsumowaniu</span>' : ''}.`; };
  const dxHTML = (wh, key) => `<div class="zg"><span>przedłużenie (+) / skrócenie (−) o</span><input class="txt" data-bdx="${key}" value="${W[key] ? W[key] : ''}" placeholder="0" inputmode="decimal" spellcheck="false" autocomplete="off"><span>mm</span></div><p class="hint keep" data-bdxi="${key}">${lapInfo(wh, W[key])}</p>`;
  const endBot = () => {
    if (focusEnd && focusEnd !== 'B') return '';
    if (isSt) return `<div class="zl ${focusEnd === 'B' ? 'focus' : ''}"><h5>Koniec dolny – w fundamencie</h5>
      <div class="zg"><select data-bm="foot"><option value="auto" ${W.foot === 'auto' ? 'selected' : ''}>automatycznie – stopka max(15⌀; 200 mm) = ${fmt(r0.footAuto, 0)} mm</option><option value="bend" ${W.foot === 'bend' ? 'selected' : ''}>stopka (odgięcie poziome)</option><option value="none" ${W.foot === 'none' ? 'selected' : ''}>pręt prosty – bez stopki</option></select>
      ${W.foot === 'bend' ? `<input class="txt" data-bl="foot" value="${esc(showNum(W.footV))}" spellcheck="false" autocomplete="off"><span>mm</span>` : `<span class="hint keep" style="margin:0">obecnie: ${r0.leg > 0 ? `stopka ${fmt(r0.leg, 0)} mm` : 'prosty'}</span>`}</div>
      <div class="zg"><span>zagłębienie w fundamencie</span><input class="txt" id="bInF" value="${W.inF !== 'auto' ? esc(showNum(W.inF)) : ''}" placeholder="auto ${fmt(r0.inFAuto, 0)}" inputmode="decimal" spellcheck="false" autocomplete="off"><span>mm</span><span class="hint keep" style="margin:0">≤ h<sub>F</sub> − c<sub>F</sub> − 20 = ${fmt(det.hF - det.cF - 20, 0)} mm</span></div>
      <p class="hint keep">Wymagane zakotwienie l<sub>bd</sub> = ${fmt(A.lbd, 0)} mm ${r0.inF >= A.lbd ? '≤' : '<span style="color:var(--fail)">&gt;</span>'} zagłębienie ${fmt(r0.inF, 0)} mm (8.4.4)${r0.inF < A.lbd ? ' – zwiększ wysokość fundamentu lub zmniejsz średnicę' : ''}. Stopka opiera pręty na siatce dolnej fundamentu (montaż); przy prętach ściskanych odgięcie nie skraca zakotwienia (8.4.1(2)).</p></div>`;
    if (isUp) return `<div class="zl ${focusEnd === 'B' ? 'focus' : ''}"><h5>Koniec dolny – w słupie niższym</h5><p class="hint keep">Pręty startowe słupa wyżej zakotwione w słupie dolnym na długości l<sub>bd</sub> = ${fmt(A.lbd, 0)} mm poniżej stropu (zmiana przekroju słupa wyżej &gt; 75 mm na stronę – zamiast odgięcia).</p></div>`;
    const st = sc.rows.find(r => r.kind === 'start' && r.d === r0.d) || sc.rows.find(r => r.kind === 'start');
    return `<div class="zl ${focusEnd === 'B' ? 'focus' : ''}"><h5>Koniec dolny – podstawa słupa</h5>
      <div class="zg"><select data-bm="base"><option value="found" ${W.base === 'found' ? 'selected' : ''}>fundament – zakład z prętami startowymi</option><option value="col" ${W.base === 'col' ? 'selected' : ''}>słup kondygnacji niższej – zakład z jego prętami nad stropem</option></select></div>
      <p class="hint keep">obecnie: prosty, od podstawy słupa (z = 0)${W.base === 'found' && st ? `; zakład z prętami startowymi poz. ${st.pos} na długości ${fmt(st.lapSt != null ? st.lapSt : A.l0, 0)} mm` : `; zakład z prętami słupa niższego l₀ = ${fmt(A.l0, 0)} mm`}.${W.base === 'found' && st ? ` <a href="#" data-bgo="${st.pos}">Wymiary prętów startowych…</a>` : ''}</p></div>`;
  };
  const endTop = () => {
    if (focusEnd && focusEnd !== 'T') return '';
    if (isSt) return `<div class="zl ${focusEnd === 'T' ? 'focus' : ''}"><h5>Koniec górny – nad fundamentem</h5>${dxHTML('st', 'dSt')}</div>`;
    if (isUp) return `<div class="zl ${focusEnd === 'T' ? 'focus' : ''}"><h5>Koniec górny – w słupie wyżej</h5>${dxHTML('top', 'dTop')}</div>`;
    const ck = R.crank;
    return `<div class="zl ${focusEnd === 'T' ? 'focus' : ''}"><h5>Koniec górny – strop / belka nad słupem (h = ${det.hTop} mm)</h5>
      <div class="zg"><select data-bm="top"><option value="crank" ${W.top === 'crank' ? 'selected' : ''}>zakład z prętami słupa wyżej – odgięte w węźle 1:6 (butelkowanie)</option><option value="straight" ${W.top === 'straight' ? 'selected' : ''}>zakład z prętami słupa wyżej – pręty proste</option><option value="anch" ${W.top === 'anch' ? 'selected' : ''}>ostatnia kondygnacja – zakotwienie w stropie, odgięcie do wnętrza</option></select></div>
      ${W.top === 'anch' ? `<div class="zg"><span>ramię odgięcia w stropie</span><input class="txt" data-bl="leg" value="${W.leg !== 'auto' ? esc(showNum(W.leg)) : ''}" placeholder="auto ${fmt(legAuto, 0)}" inputmode="decimal" spellcheck="false" autocomplete="off"><span>mm</span></div>
        <p class="hint keep">Pręt kończy się pod zbrojeniem stropu (otulina ${fmt(c, 0)} mm + strzemię ⌀${dt}); ramię automatycznie max(12⌀; 150 mm; l<sub>bd</sub> − (h − c)) = ${fmt(legAuto, 0)} mm; φ<sub>m</sub> = ${fmt(E.mandrelMin(r0.d), 0)} mm (tab. 8.1N).</p>`
        : `<p class="hint keep">obecnie: ${r0.shape === 'K' && ck ? `odgięcie 1:6 – odsunięcie e<sub>k</sub> = ${fmt(ck.ek, 0)} mm na długości ${fmt(ck.lk, 0)} mm, dalej prosty` : 'prosty'}${W.top === 'crank' && ck && ck.off ? ' (zmiana zastosowana po kliknięciu Zastosuj)' : ''}.</p>${dxHTML('top', 'dTop')}`}</div>`;
  };
  const infoHTML = () => { const dl = devLen(), over = dl > Lmax + 1;
    return over ? `✖ Długość rozwinięta ${fmt(dl, 0)} mm > L<sub>max</sub> = ${fmt(Lmax, 0)} mm – pręt trzeba podzielić zakładem albo skrócić (zaznaczone w Podsumowaniu).` : `✔ Długość rozwinięta (prosty + odgięcia) ≈ ${fmt(dl, 0)} mm ≤ L<sub>max</sub> = ${isFinite(Lmax) ? fmt(Lmax, 0) + ' mm' : 'bez ograniczeń'}`; };
  const draw = () => {
    const over = devLen() > Lmax + 1, sa = straightAuto();
    m.innerHTML = `<div class="dlg barpop"><h3>${focusEnd ? `Zakończenie pręta – ${esc(nm)}, koniec ${focusEnd === 'B' ? 'dolny' : 'górny'}` : `Wymiary pręta – ${esc(nm)}`}</h3>
      <p class="hint">Pozycje: ${twin.map(r => `${r.pos} (${r.n}⌀${r.d})`).join(', ')}. Wymiary osiowe [mm]; odgięcia – wymiar zewnętrzny od osi pręta. Pręty startowe mają średnicę prętów słupa.</p>
      ${focusEnd ? '' : `<div class="zl"><h5>Średnica</h5><div class="zg"><span>pręty podłużne: ${r0.n} ×</span><select id="bDia">${E.BAR_DIAS.filter(d => d >= 12).map(d => `<option value="${d}" ${d === W.d ? 'selected' : ''}>⌀${d}</option>`).join('')}</select></div>
        <p class="hint">Zmiana średnicy zmienia wszystkie pręty ⌀${r0.d} w przekroju (narożne i pośrednie) oraz pręty startowe; minimum ⌀<sub>min</sub> = 12 mm (9.5.2(1)). Nośność i otulina są przeliczane od nowa.</p></div>
        <div class="zl"><h5>Odcinek prosty</h5><div class="zg"><span>${kOn() ? 'długość osiowa (z odgięciem 1:6)' : 'długość osiowa'}</span><input class="txt" id="bLen" value="${(isSt ? W.dSt : W.dTop) && (isSt || W.top !== 'anch') ? String(Math.round(sa + (isSt ? W.dSt : W.dTop))) : ''}" placeholder="auto ${fmt(sa, 0)}" ${!isSt && W.top === 'anch' ? 'disabled' : ''} spellcheck="false" autocomplete="off"><span>mm</span><span class="hint keep" style="margin:0">${!isSt && W.top === 'anch' ? 'wynika z wysokości słupa i stropu' : 'puste – automatycznie; zmienia wypust (zakład) u góry'}</span></div></div>`}
      ${endBot()}${endTop()}
      <div class="${over ? 'iss' : 'okm'}" id="bInfo">${infoHTML()}</div>
      <p class="hint">Gięcie na trzpieniu φ<sub>m</sub> = ${fmt(E.mandrelMin(r0.d), 0)} mm (tab. 8.1N). Zakład krótszy od wymaganego l₀ oraz pręt dłuższy od L<sub>max</sub> = ${det.Lmax} m są sprawdzane w Podsumowaniu.</p>
      <div class="dbtn"><button class="btn" id="bRst">Przywróć automatyczne</button><span class="sp"></span><button class="btn" id="bCancel">Anuluj</button><button class="btn pri" id="bOk">Zastosuj</button></div></div>`;
    m.style.display = 'flex'; popRedraw = null;
    const upd = () => { const bi = $('#bInfo', m), ov = devLen() > Lmax + 1; bi.className = ov ? 'iss' : 'okm'; bi.innerHTML = infoHTML(); };
    $$('[data-bm]', m).forEach(el => el.onchange = () => { const k = el.dataset.bm; if (k === 'foot') W.foot = el.value; else if (k === 'top') W.top = el.value; else W.base = el.value; draw(); });
    $$('[data-bl]', m).forEach(el => el.addEventListener('input', () => { const raw = el.value.trim(), v = parseNum(raw), k = el.dataset.bl;
      if (k === 'leg' && raw === '') { W.leg = 'auto'; el.classList.remove('bad'); upd(); return; }
      const bad = v === null || v < (k === 'foot' ? 50 : 0) || v > 3000; el.classList.toggle('bad', bad); if (bad) return; if (k === 'foot') W.footV = Math.round(v); else W.leg = Math.round(v); upd(); }));
    $$('[data-bdx]', m).forEach(el => el.addEventListener('input', () => { const t = el.value.trim().replace(/−/g, '-'), v = t === '' ? 0 : parseNum(t), k = el.dataset.bdx, bad = v === null || Math.abs(v) > 5000; el.classList.toggle('bad', bad); if (bad) return;
      W[k] = Math.round(v); const out = $(`[data-bdxi="${k}"]`, m); if (out) out.innerHTML = lapInfo(k === 'dSt' ? 'st' : 'top', W[k]);
      const li = $('#bLen', m); if (li && !li.disabled) li.value = W[k] ? String(Math.round(straightAuto() + W[k])) : ''; upd(); }));
    const li = $('#bLen', m); if (li) li.addEventListener('input', () => { const raw = li.value.trim(), v = parseNum(raw), bad = raw !== '' && (v === null || v < 300 || v > 30000); li.classList.toggle('bad', bad); if (bad) return;
      const k = isSt ? 'dSt' : 'dTop'; W[k] = raw === '' ? 0 : Math.round(v - straightAuto()); const dx = $(`[data-bdx="${k}"]`, m); if (dx) { dx.value = W[k] ? W[k] : ''; dx.classList.remove('bad'); } const out = $(`[data-bdxi="${k}"]`, m); if (out) out.innerHTML = lapInfo(isSt ? 'st' : 'top', W[k]); upd(); });
    const inF = $('#bInF', m); if (inF) inF.addEventListener('input', () => { const raw = inF.value.trim(), v = parseNum(raw), bad = raw !== '' && (v === null || v < 100 || v > 4000); inF.classList.toggle('bad', bad); if (bad) return; W.inF = raw === '' ? 'auto' : Math.round(v); upd(); });
    const dS = $('#bDia', m); if (dS) dS.onchange = () => { W.d = +dS.value; };
    const go = $('[data-bgo]', m); if (go) go.onclick = ev => { ev.preventDefault(); barPopup(go.dataset.bgo); };
    $$('input', m).forEach(el => el.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); $('#bOk', m).click(); } }));
    $('#bCancel', m).onclick = closeModal;
    $('#bRst', m).onclick = () => { if (isSt) { det.dSt = 0; det.footF = 'auto'; det.inF = 'auto'; } else { det.dTop = 0; det.legTop = 'auto'; if (cont) det.crank = 'auto'; } closeModal(); changed(true); };
    $('#bOk', m).onclick = () => {
      if ($$('input.bad', m).length) { const b = $('input.bad', m); b.focus(); return; }
      if (isSt) { det.dSt = W.dSt; det.footF = W.foot === 'auto' ? 'auto' : W.foot === 'none' ? 0 : W.footV; det.inF = W.inF; }
      else if (isUp) det.dTop = W.dTop;
      else { det.base = W.base; if (W.top === 'anch') { det.top = 'anch'; det.legTop = W.leg; } else { det.top = 'cont'; det.crank = W.top === 'straight' ? 'off' : 'auto'; det.dTop = W.dTop; } }
      if (W.d !== r0.d) replaceDia(r0.d, W.d);
      closeModal(); changed(true);
    };
  };
  draw();
}
U.barPopup = barPopup;
// widok przestrzenny zbrojenia słupa (canvas): beton (półprzezroczysty), pręty podłużne, pręty startowe, strzemiona i szpilki
function draw3D(cv) {
  const g = R.g, lay = R.lay, T = R.ties, A = R.anch, det = S.det, cov = R.cov, ctx = cv.getContext('2d'), W = cv.width, H = cv.height, dpr = window.devicePixelRatio || 1;
  cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
  const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  const COL = dark ? { main: '#c9d4e6', start: '#7fa3e0', tie: '#e08a8a', pin: '#e6a35a' } : { main: '#1d2a3f', start: '#1d5bb8', tie: '#a04848', pin: '#b5651d' };
  const L = g.L, hTop = det.hTop, found = det.base === 'found', cont = det.top === 'cont';
  const bw = g.round ? g.D : g.b, bh = g.round ? g.D : g.h;
  const lT = R.sched && R.sched.lapTop != null ? R.sched.lapTop : A.l0, lS = R.sched && R.sched.lapSt != null ? R.sched.lapSt : A.l0;
  const zTop = L + hTop + (cont ? lT : 0), zBot = found ? -det.hF : -Math.min(400, A.l0 * 0.4);
  // współrzędne: [x (wzdłuż b), z (wysokość), y (wzdłuż h)]
  const lines = [], polys = [];
  const box = (x0, x1, z0, z1, y0, y1, kind) => { const c = [[x0, z0, y0], [x1, z0, y0], [x1, z1, y0], [x0, z1, y0], [x0, z0, y1], [x1, z0, y1], [x1, z1, y1], [x0, z1, y1]]; [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]].forEach(f => polys.push({ f: f.map(i => c[i]), kind })); };
  const cyl = (cx, cy, r, z0, z1, kind, nS) => { nS = nS || 24; for (let i = 0; i < nS; i++) { const a = i / nS * 2 * Math.PI, b = (i + 1) / nS * 2 * Math.PI; polys.push({ f: [[cx + r * Math.cos(a), z0, cy + r * Math.sin(a)], [cx + r * Math.cos(b), z0, cy + r * Math.sin(b)], [cx + r * Math.cos(b), z1, cy + r * Math.sin(b)], [cx + r * Math.cos(a), z1, cy + r * Math.sin(a)]], kind }); } };
  const colBody = (z0, z1, kind) => { if (g.round) { cyl(g.D / 2, g.D / 2, g.D / 2, z0, z1, kind); if (g.ring) cyl(g.D / 2, g.D / 2, g.Di / 2, z0, z1, kind); } else if (g.isPoly) g.rects.forEach(r => box(r.x0, r.x1, z0, z1, r.y0, r.y1, kind)); else box(0, g.b, z0, z1, 0, g.h, kind); };
  // słup – odcinki zmiennego przekroju (prostokąt / koło, wyśrodkowane)
  const PP3 = (S.geom.parts || []).filter(p => !g.isPoly && p.z1 > p.z0), part3 = z => PP3.find(p => p.z0 * 1000 <= z + 1e-6 && p.z1 * 1000 >= z - 1e-6);
  { const cuts = [...new Set([0, L].concat(PP3.flatMap(p => [Math.max(0, Math.min(L, p.z0 * 1000)), Math.max(0, Math.min(L, p.z1 * 1000))])))].sort((a2, b2) => a2 - b2);
    for (let i = 0; i < cuts.length - 1; i++) { const z0 = cuts[i], z1 = cuts[i + 1]; if (z1 - z0 < 1) continue; const p = part3((z0 + z1) / 2);
      if (!p) colBody(z0, z1, 'col'); else if (g.round) cyl(g.D / 2, g.D / 2, p.D / 2, z0, z1, 'col'); else box((g.b - p.b) / 2, (g.b + p.b) / 2, z0, z1, (g.h - p.h) / 2, (g.h + p.h) / 2, 'col'); } }
  const eF = ((det.bF !== 'auto' && det.bF ? det.bF : Math.max(bw, bh) + 800) - Math.max(bw, bh)) / 2, eT = Math.min(900, ((det.bTop !== 'auto' && det.bTop ? det.bTop : Math.max(bw, bh) + 1200) - Math.max(bw, bh)) / 2);
  if (found) box(-eF, bw + eF, -det.hF, 0, -eF, bh + eF, 'sup'); else colBody(zBot, 0, 'sup');
  box(-eT, bw + eT, L, L + hTop, -eT, bh + eT, 'slab');
  if (cont) colBody(L + hTop, zTop, 'sup');
  const cx0 = g.round ? g.D / 2 : g.isPoly ? g.xc : g.b / 2, cy0 = g.round ? g.D / 2 : g.isPoly ? g.yc : g.h / 2;
  const main = R.sched.rows.find(r => r.kind === 'main') || { leg: 0 }, start = R.sched.rows.find(r => r.kind === 'start');
  const zEnd = cont ? zTop : L + hTop - cov.cnom - lay.dt - lay.dmax;
  // łamana 3D z zaokrąglonymi narożami (promień osi gięcia r, łuk co ≤ 15°) – pręty z odgięciem / stopką
  const bend3 = (P, r, col, w) => { const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], ln = v => Math.hypot(v[0], v[1], v[2]) || 1, nz = v => { const l = ln(v); return [v[0] / l, v[1] / l, v[2] / l]; };
    const out = [P[0]];
    for (let i = 1; i < P.length - 1; i++) { const V = P[i], d1 = nz(sub(V, P[i - 1])), d2 = nz(sub(P[i + 1], V)), cs = Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2])), phi = Math.acos(cs);
      if (phi < 1e-3) { out.push(V); continue; }
      const t = Math.min(r * Math.tan(phi / 2), 0.45 * Math.min(ln(sub(V, P[i - 1])), ln(sub(P[i + 1], V)))), rr = t / Math.tan(phi / 2), T1 = V.map((q, k) => q - d1[k] * t), bis = nz(d2.map((q, k) => q - d1[k])), T2 = V.map((q, k) => q + d2[k] * t);
      const C2 = V.map((q, k) => q + bis[k] * rr / Math.cos(phi / 2)), a = sub(T1, C2), b2 = sub(T2, C2), th = phi, n = Math.max(2, Math.ceil(th / (Math.PI / 12)));
      for (let k = 0; k <= n; k++) { const s2 = k / n, f1 = Math.sin((1 - s2) * th) / Math.sin(th), f2 = Math.sin(s2 * th) / Math.sin(th); out.push([C2[0] + f1 * a[0] + f2 * b2[0], C2[1] + f1 * a[1] + f2 * b2[1], C2[2] + f1 * a[2] + f2 * b2[2]]); } }
    out.push(P[P.length - 1]);
    for (let i = 0; i < out.length - 1; i++) lines.push([out[i], out[i + 1], col, w]); };
  lay.bars.forEach(b => {
    const w = Math.max(1.2, b.d / 9), vx = cx0 - b.x, vy = cy0 - b.y, Ln = Math.hypot(vx, vy) || 1, ux = vx / Ln, uy = vy / Ln;
    const CK = R.crank;
    if (cont && CK && CK.ek > 0) {
      // odgięcie w węźle (butelkowanie): przesunięcie do wnętrza o e_k prostopadle do boku (narożne – w obu kierunkach)
      let ox = 0, oy = 0;
      if (g.round) { ox = ux * CK.ek; oy = uy * CK.ek; } else { const xs = lay.bars.map(q => q.x), ys = lay.bars.map(q => q.y); if (Math.abs(b.x - Math.min(...xs)) < 1) ox = CK.ek; else if (Math.abs(b.x - Math.max(...xs)) < 1) ox = -CK.ek; if (Math.abs(b.y - Math.min(...ys)) < 1) oy = CK.ek; else if (Math.abs(b.y - Math.max(...ys)) < 1) oy = -CK.ek; }
      lines.push([[b.x, 0, b.y], [b.x, CK.z0, b.y], COL.main, w]); lines.push([[b.x, CK.z0, b.y], [b.x + ox, CK.z1, b.y + oy], COL.main, w]); lines.push([[b.x + ox, CK.z1, b.y + oy], [b.x + ox, zEnd, b.y + oy], COL.main, w]);
    } else if (!cont && main.leg) bend3([[b.x, 0, b.y], [b.x, zEnd, b.y], [b.x + ux * main.leg, zEnd, b.y + uy * main.leg]], E.mandrelMin(b.d) / 2 + b.d / 2, COL.main, w);
    else lines.push([[b.x, 0, b.y], [b.x, zEnd, b.y], COL.main, w]);
    const sx = b.x + ux * b.d * 1.05, sy = b.y + uy * b.d * 1.05;
    if (found && start) { const zb = -(det.hF - det.cF - 20); bend3([[sx, lS, sy], [sx, zb, sy], [sx - ux * start.leg, zb, sy - uy * start.leg]], E.mandrelMin(start.d) / 2 + start.d / 2, COL.start, w); }
    else lines.push([[sx, zBot, sy], [sx, A.l0, sy], COL.start, w]);
  });
  // strzemiona i szpilki – rzeczywisty kształt (jak w BelkaŻB 2.18): naroża zaokrąglone promieniem osi gięcia (φ_m/2 + ⌀/2, tab. 8.1N),
  // oba końce strzemienia owinięte wokół pręta narożnego (lewy górny) o kąt haka z prostym zakończeniem; drugi przebieg w narożu z hakami
  // przesunięty o ⌀ w pionie (zakład haków); szpilki – haki owinięte wokół prętów skrajnych, ramię styczne do prętów
  const c = cov.cnom, dt = lay.dt, tw = Math.max(1, dt / 7), hA = S.stir.hookA === 90 ? 90 : 135, rad = Math.PI / 180;
  const rcT = E.mandrelMin(dt) / 2 + dt / 2, eH = R.sched && R.sched.rows.find(r => r.hook) ? R.sched.rows.find(r => r.hook).hook : Math.max(10 * dt, 75);
  // łuk okręgu (u w prawo, v w dół) od kąta ta do tb [°], co ≤ 22,5°
  const arcS = (cc, Rr, ta, tb, st) => { const n = Math.max(2, Math.ceil(Math.abs(tb - ta) / (st || 22.5))), o = []; for (let k = 0; k <= n; k++) { const t = (ta + (tb - ta) * k / n) * rad; o.push([cc[0] + Rr * Math.cos(t), cc[1] + Rr * Math.sin(t)]); } return o; };
  // przesunięcie w pionie proporcjonalne do rozwiniętej długości (końce zachodzące na siebie – obok siebie, o ⌀)
  const along = (P, off) => { let Lp = 0; const sl = [0]; for (let i = 1; i < P.length; i++) { Lp += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); sl.push(Lp); } return P.map((q, i) => [q[0], q[1], off && Lp ? off * sl[i] / Lp : 0]); };
  const closedP = (u0, u1, v0, v1) => { const A2 = hA, cTL = [u0 + rcT, v0 + rcT], tg = t => [Math.sin(t * rad), -Math.cos(t * rad)];
    const a1 = arcS(cTL, rcT, 180 + A2, 180), a5 = arcS(cTL, rcT, 270, 270 - A2), t1 = tg(180 + A2), t5 = tg(270 - A2), zz = a5[a5.length - 1];
    return along([[a1[0][0] - eH * t1[0], a1[0][1] - eH * t1[1]], ...a1, ...arcS([u0 + rcT, v1 - rcT], rcT, 180, 90), ...arcS([u1 - rcT, v1 - rcT], rcT, 90, 0), ...arcS([u1 - rcT, v0 + rcT], rcT, 0, -90), ...a5, [zz[0] + eH * t5[0], zz[1] + eH * t5[1]]], dt); };
  // strzemię okrągłe: obwód z zakładem końców (ok. 40°), haki do wnętrza
  const hoopP = Rr => { const t0 = 250, t1 = 250 + 400, P = arcS([cx0, cy0], Rr, t0, t1, 6), ins = (p, s) => { const vx = cx0 - p[0], vy = cy0 - p[1], l = Math.hypot(vx, vy) || 1; return [p[0] + (vx / l * 0.7 + s[0] * 0.7) * eH, p[1] + (vy / l * 0.7 + s[1] * 0.7) * eH]; };
    const s0 = [Math.sin(t0 * rad), -Math.cos(t0 * rad)], s1 = [-Math.sin(t1 * rad), Math.cos(t1 * rad)];
    return along([ins(P[0], s0), ...P, ins(P[P.length - 1], s1)], dt); };
  // szpilka między prętami A i B (środki, promienie osi łuków RA, RB, haki ha / hb, prosty odcinek e) – jak D.pinPath
  const pinP = (cA, cB, RA, RB, ha, hb, e) => { const ux0 = cB[0] - cA[0], uy0 = cB[1] - cA[1], ul = Math.hypot(ux0, uy0) || 1, u = [ux0 / ul, uy0 / ul], fn = Math.atan2(u[0], -u[1]) / rad;
    ha = ha || hA; hb = hb || ha; e = e || eH;
    const aA = fn + ha, aB = fn - hb, pA = [cA[0] + RA * Math.cos(aA * rad), cA[1] + RA * Math.sin(aA * rad)], pB = [cB[0] + RB * Math.cos(aB * rad), cB[1] + RB * Math.sin(aB * rad)];
    const eA = [pA[0] - Math.sin(aA * rad) * e, pA[1] + Math.cos(aA * rad) * e], eB = [pB[0] + Math.sin(aB * rad) * e, pB[1] - Math.cos(aB * rad) * e];
    return along([eA, ...arcS(cA, RA, aA, fn), ...arcS(cB, RB, fn, aB), eB], 0); };
  // strzemię zamknięte o zadanym promieniu naroży, hakach i średnicy (strzemiona wewnętrzne)
  const closedQ = (u0, u1, v0, v1, rc, ha, hb, e, d) => { const cTL = [u0 + rc, v0 + rc], tg = t => [Math.sin(t * rad), -Math.cos(t * rad)];
    const a1 = arcS(cTL, rc, 180 + ha, 180), a5 = arcS(cTL, rc, 270, 270 - hb), t1 = tg(180 + ha), t5 = tg(270 - hb), zz = a5[a5.length - 1];
    return along([[a1[0][0] - e * t1[0], a1[0][1] - e * t1[1]], ...a1, ...arcS([u0 + rc, v1 - rc], rc, 180, 90), ...arcS([u1 - rc, v1 - rc], rc, 90, 0), ...arcS([u1 - rc, v0 + rc], rc, 0, -90), ...a5, [zz[0] + e * t5[0], zz[1] + e * t5[1]]], d); };
  // romb: łuki wokół prętów środkowych boków (kolejność: górny, prawy, dolny, lewy), haki przy pręcie górnym skierowane do wnętrza
  const diamondQ = (C4, rr, ha, hb, e, d) => { const Tt = Dw.wrapPath(C4, rr).T, P0 = C4[0], deg = a => a / rad, pt = t => [P0[0] + rr * Math.cos(t * rad), P0[1] + rr * Math.sin(t * rad)];
    const a0 = deg(Tt[0].an), a3 = deg(Tt[3].an), t0 = a0 - ha, t1 = a3 + hb, s1 = pt(t0), s2 = pt(t1);
    const out = [[s1[0] + e * Math.sin(t0 * rad), s1[1] - e * Math.cos(t0 * rad)], ...arcS(P0, rr, t0, a0)];
    for (let k = 1; k <= 3; k++) { const ai = deg(Tt[k - 1].an); let b = deg(Tt[k].an); while (b < ai) b += 360; out.push(...arcS(C4[k], rr, ai, b)); }
    out.push(...arcS(P0, rr, a3, t1), [s2[0] - e * Math.sin(t1 * rad), s2[1] + e * Math.cos(t1 * rad)]);
    return along(out, d); };
  const cfT = lay.cf || { top: c, bot: c, lft: c, rgt: c }, shapes = [], inners = [];
  const spiral = g.round && S.stir.rk === 'spiral';
  if (g.round) { if (!spiral) { shapes.push(hoopP(lay.Rt)); if (lay.Rti) shapes.push(hoopP(lay.Rti)); } }
  else if (g.isPoly) g.ties.forEach(t => shapes.push(closedP(t.x0 + c + dt / 2, t.x1 - c - dt / 2, t.y0 + c + dt / 2, t.y1 - c - dt / 2)));
  else shapes.push(closedP(cfT.lft + dt / 2, g.b - cfT.rgt - dt / 2, cfT.top + dt / 2, g.h - cfT.bot - dt / 2));
  const extOf = (d, man) => (man !== 'auto' && +man > 0 ? +man : Math.max(10 * d, 75)), pins = [];
  if (!g.round && !g.isPoly) {
    const KB = {}; lay.bars.forEach(b => { KB[b.key] = b; });
    (lay.inner || []).forEach(q => { const off = (dt + q.dp) / 2 * 0.75, x0 = q.dir === 'h' ? q.x0 : q.x0 + off, x1 = q.dir === 'h' ? q.x1 : q.x1 - off, y0 = q.dir === 'h' ? q.y0 + off : q.y0, y1 = q.dir === 'h' ? q.y1 - off : q.y1;
      inners.push({ P: closedQ(x0, x1, y0, y1, Math.min(q.r, (x1 - x0) / 2, (y1 - y0) / 2), q.hA, q.hB, extOf(q.dp, S.stir.ext), q.dp), w: Math.max(1, q.dp / 7) }); });
    (lay.diamond || []).forEach(q => { const C4 = q.keys.map(k2 => KB[k2]); if (C4.some(b => !b)) return; inners.push({ P: diamondQ(C4.map(b => [b.x, b.y]), q.r, q.hA, q.hB, extOf(q.dp, S.stir.ext), q.dp), w: Math.max(1, q.dp / 7) }); });
  }
  lay.pins.forEach(p => {
    const dp = p.dp || dt, rinP = E.mandrelMin(dp) / 2, eP = extOf(dp, S.stir.pinExt), w = Math.max(1, dp / 7);
    if (p.A && p.B) { pins.push({ P: pinP([p.A.x, p.A.y], [p.B.x, p.B.y], p.A.R, p.B.R, p.hA, p.hB, eP), w }); return; }
    const hz = g.isPoly ? p.dir !== 'v' : p.dir !== 'h';     // szpilka wzdłuż b (pozioma na rysunku przekroju)
    const near = g.isPoly ? (p.dir === 'v' ? lay.bars.filter(q => Math.abs(q.x - (p.x - (p.d + dp) / 2)) < 1.5 && q.y >= p.y0 - 80 && q.y <= p.y1 + 80) : lay.bars.filter(q => Math.abs(q.y - (p.y - (p.d + dp) / 2)) < 1.5 && q.x >= p.x0 - 80 && q.x <= p.x1 + 80))
      : (p.dir === 'h' ? lay.bars.filter(q => Math.abs(q.x - p.x) < 1.5) : lay.bars.filter(q => Math.abs(q.y - p.y) < 1.5));
    if (near.length >= 2) { const A2 = hz ? near.reduce((m, q) => (q.x < m.x ? q : m)) : near.reduce((m, q) => (q.y < m.y ? q : m)), B2 = hz ? near.reduce((m, q) => (q.x > m.x ? q : m)) : near.reduce((m, q) => (q.y > m.y ? q : m));
      pins.push({ P: pinP([A2.x, A2.y], [B2.x, B2.y], Math.max(rinP, A2.d / 2) + dp / 2, Math.max(rinP, B2.d / 2) + dp / 2, p.hA, p.hB, eP), w }); }
    else if (g.isPoly) pins.push({ P: p.dir === 'v' ? [[p.x, p.y0, 0], [p.x, p.y1, 0]] : [[p.x0, p.y, 0], [p.x1, p.y, 0]], w });
    else pins.push({ P: p.dir === 'h' ? [[p.x, c + dt, 0], [p.x, g.h - c - dt, 0]] : [[c + dt, p.y, 0], [g.b - c - dt, p.y, 0]], w });
  });
  const strip3 = (P, z, col, w) => { for (let i = 0; i < P.length - 1; i++) lines.push([[P[i][0], z + P[i][2], P[i][1]], [P[i + 1][0], z + P[i + 1][2], P[i + 1][1]], col, w]); };
  T.pos.forEach(z => { shapes.forEach(P => strip3(P, z, COL.tie, tw)); inners.forEach((q, i) => strip3(q.P, z + 1.6 * dt * (i % 2 ? 2 : 1), COL.tie, q.w)); pins.forEach(q => strip3(q.P, z + 1.6 * dt, COL.pin, q.w)); });
  // spirala (słup okrągły): zwoje o skoku jak rozstaw strzemion w strefach, na końcach zwoje zamykające (płaskie) i haki do wnętrza
  if (spiral && T.pos.length > 1) {
    [lay.Rt].concat(lay.Rti ? [lay.Rti] : []).forEach(Rr => {
      const P = [], ang0 = 270; let a = ang0;
      const at = (an, z) => [cx0 + Rr * Math.cos(an * rad), z, cy0 + Rr * Math.sin(an * rad)];
      const z0 = T.pos[0], zN = T.pos[T.pos.length - 1];
      { const q = at(a, z0), hx = cx0 - q[0], hy = cy0 - q[2], hl = Math.hypot(hx, hy) || 1; P.push([q[0] + hx / hl * eH * 0.7, z0, q[2] + hy / hl * eH * 0.7]); }
      for (let k = 0; k <= 24; k++) P.push(at(a + 15 * k, z0)); a += 360;
      for (let i = 0; i < T.pos.length - 1; i++) { const za = T.pos[i], zb = T.pos[i + 1]; for (let k = 1; k <= 24; k++) P.push(at(a + 15 * k, za + (zb - za) * k / 24)); a += 360; }
      for (let k = 1; k <= 24; k++) P.push(at(a + 15 * k, zN)); a += 360;
      { const q = at(a, zN), hx = cx0 - q[0], hy = cy0 - q[2], hl = Math.hypot(hx, hy) || 1; P.push([q[0] + hx / hl * eH * 0.7, zN, q[2] + hy / hl * eH * 0.7]); }
      for (let i = 0; i < P.length - 1; i++) lines.push([P[i], P[i + 1], COL.tie, tw]);
    });
  }
  const xc = bw / 2, yc = (zTop + zBot) / 2, zc = bh / 2;
  const base = Math.min((H - 70) / (zTop - zBot), (W - 60) / Math.max(bw + 520, 1));
  const render = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const cy = Math.cos(V3.yaw), sy = Math.sin(V3.yaw), cp = Math.cos(V3.pitch), sp = Math.sin(V3.pitch), sc0 = base * V3.k;
    const pr = ([x, z, y]) => { const X0 = x - xc, Y0 = z - yc, Z0 = y - zc; const X1 = X0 * cy + Z0 * sy, Z1 = -X0 * sy + Z0 * cy; const Y2 = Y0 * cp - Z1 * sp, Z2 = Y0 * sp + Z1 * cp; return [W / 2 + V3.px + X1 * sc0, H / 2 + V3.py - Y2 * sc0, Z2]; };
    const items = [];
    polys.forEach(({ f, kind }) => { const pp = f.map(pr); items.push({ z: pp.reduce((a, q) => a + q[2], 0) / pp.length, poly: pp, kind }); });
    lines.forEach(([a, b, col, w]) => { const P1 = pr(a), P2 = pr(b); items.push({ z: (P1[2] + P2[2]) / 2 + 1, line: [P1, P2], c: col, w: w * Math.max(0.6, Math.min(2.4, V3.k)) }); });
    items.sort((u, v) => u.z - v.z);
    items.forEach(it => {
      if (it.poly) { ctx.beginPath(); it.poly.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
        ctx.fillStyle = it.kind === 'col' ? (dark ? 'rgba(160,170,190,0.07)' : 'rgba(120,130,150,0.08)') : (dark ? 'rgba(150,160,175,0.10)' : 'rgba(110,120,135,0.10)'); ctx.fill();
        ctx.strokeStyle = it.kind === 'col' ? (dark ? 'rgba(200,210,225,0.35)' : 'rgba(60,70,90,0.35)') : (dark ? 'rgba(200,210,225,0.18)' : 'rgba(60,70,90,0.18)'); ctx.lineWidth = 0.7; ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(it.line[0][0], it.line[0][1]); ctx.lineTo(it.line[1][0], it.line[1][1]); ctx.strokeStyle = it.c; ctx.lineWidth = it.w; ctx.lineCap = 'round'; ctx.stroke(); }
    });
    ctx.fillStyle = dark ? '#c9d4e6' : '#3d4656'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'start';
    ctx.fillText(`${lay.n}⌀${lay.dmax} (granatowe), pręty startowe (niebieskie), ${spiral ? `spirala ⌀${lay.dt}, skok ${T.s} mm` : `strzemiona ⌀${lay.dt} (${T.sets} szt.)`}${lay.pins.length ? ', szpilki (pomarańczowe)' : ''}${(lay.inner || []).length ? ', strzemiona wewnętrzne' : ''}${(lay.diamond || []).length ? ', romb' : ''}`, 10, H - 26);
    ctx.fillText(`obrót ${Math.round(V3.yaw * 180 / Math.PI)}°, pochylenie ${Math.round(V3.pitch * 180 / Math.PI)}°, powiększenie ${Math.round(V3.k * 100)}% · tryb: ${V3.mode === 'pan' ? 'przesuw' : 'obrót'}`, 10, H - 10);
  };
  render();
  const zoomAt = (f, mx, my) => { const k1 = Math.max(0.3, Math.min(30, V3.k * f)), q = k1 / V3.k; V3.px = (mx - W / 2) - (mx - W / 2 - V3.px) * q; V3.py = (my - H / 2) - (my - H / 2 - V3.py) * q; V3.k = k1; };
  const loc = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const pts = new Map(); let drag = null, pinch = null;
  cv.oncontextmenu = e => e.preventDefault();
  cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, loc(e));
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: Object.assign({}, V3) }; drag = null; return; }
    const pan = V3.mode === 'pan' || e.shiftKey || e.button === 1 || e.button === 2;
    drag = { x: e.clientX, y: e.clientY, v: Object.assign({}, V3), pan }; cv.style.cursor = pan ? 'move' : 'grabbing';
  };
  cv.onpointermove = e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, loc(e));
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mm = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; Object.assign(V3, { k: pinch.v.k, px: pinch.v.px + mm[0] - pinch.m[0], py: pinch.v.py + mm[1] - pinch.m[1] }); zoomAt(d / pinch.d, mm[0], mm[1]); render(); return; }
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.pan) { V3.px = drag.v.px + dx; V3.py = drag.v.py + dy; }
    else { V3.yaw = drag.v.yaw + dx * 0.008; V3.pitch = Math.max(-1.45, Math.min(1.45, drag.v.pitch + dy * 0.008)); }
    render();
  };
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) drag = null; cv.style.cursor = ''; };
  cv.onpointerup = up; cv.onpointercancel = up;
  cv.onwheel = e => { if (!e.ctrlKey) return; e.preventDefault(); const [mx, my] = loc(e); zoomAt(Math.exp(-e.deltaY * 0.002), mx, my); render(); };
  cv.ondblclick = () => { Object.assign(V3, { yaw: -0.6, pitch: 0.32, k: 1, px: 0, py: 0 }); render(); };
  const bar = cv.parentElement && cv.parentElement.querySelector('.v3tools');
  if (bar) {
    bar.querySelectorAll('[data-v3m]').forEach(b => b.onclick = () => { V3.mode = b.dataset.v3m; bar.querySelectorAll('[data-v3m]').forEach(q => q.classList.toggle('on', q === b)); render(); });
    bar.querySelectorAll('[data-v3z]').forEach(b => b.onclick = () => { zoomAt(+b.dataset.v3z > 0 ? 1.25 : 0.8, W / 2, H / 2); render(); });
    const rb = bar.querySelector('[data-v3r]'); if (rb) rb.onclick = () => cv.ondblclick();
  }
}

/* -------------------------------------------------------- Podsumowanie */
const CHECK_DP = { kNm: 1, kN: 1, mm: 1, MPa: 2, 'mm²': 0, '': 3, m: 2, min: 0, 'szt.': 0 };
function ckVal(c, v) { if (c.fmt === 'text') return ''; return fmt(v, CHECK_DP[c.unit] ?? 2); }
function ckCond(c) {
  if (c.fmt === 'text') return c.EdTxt ? `${esc(c.RdTxt)} ≥ ${esc(c.EdTxt)}` : '';
  const u = c.unit ? ' ' + c.unit : '';
  return c.rel === '≥' ? `${ckVal(c, c.Rd)} ≥ ${ckVal(c, c.Ed)}${u}` : `${ckVal(c, c.Ed)} ≤ ${ckVal(c, c.Rd)}${u}`;
}
const STL = { ok: 'OK', fail: 'NIE', warn: 'UWAGA', info: 'INFO' };
U.ckCond = ckCond; U.STL = STL;
function utilBar(c) {
  if ((c.status === 'info' && !/^(lam|biaxF)/.test(c.id)) || (!isFinite(c.ratio) && c.status !== 'fail')) return '';
  const r = isFinite(c.ratio) ? c.ratio : 9.99, w = Math.min(100, r * 100);
  const cls = c.status === 'fail' ? 'fail' : (c.status === 'warn' || r > 0.9) ? 'warn' : '';
  return `<span class="ub ${cls}"><i style="width:${w}%"></i></span><span class="pct">${isFinite(c.ratio) ? fmt(r * 100, 0) + '%' : '∞'}</span>`;
}
const ckKey = c => c.key || (c.id + '|' + c.name);
function renderSummary(el) {
  if (!R || R.errors.length) { el.innerHTML = errBox(); return; }
  const c = R.checks, g = R.g;
  const worst = pred => { const a = c.filter(pred).filter(x => x.status !== 'info'); return a.length ? a.reduce((p, q) => (q.ratio > p.ratio ? q : p)) : null; };
  const card = (t, v, s, ck) => `<div class="card ${ck ? (ck.status === 'fail' ? 'fail' : ck.status === 'warn' ? 'warn' : 'ok') : ''}"><div class="t">${t}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
  let cards = '';
  if (R.res.length) {
    const wN = worst(x => /^(My|Mz|biax|Nmax)$/.test(x.id));
    const o = R.res.reduce((a, q) => (q.u > a.u ? q : a));
    cards += card('Nośność N + M', wN ? `${fmt(wN.ratio * 100, 0)}%` : '—', `η – największe wykorzystanie · N<sub>Ed,max</sub> = ${fmt(R.NEdMax / 1e3, 0)} kN`, wN);
    cards += card('Smukłość', `${fmt(R.buck.y.lam, 0)} / ${fmt(R.buck.z.lam, 0)}`, `λ<sub>y</sub> / λ<sub>z</sub> · l₀ = ${fmt(R.buck.y.l0 / 1000, 2)} / ${fmt(R.buck.z.l0 / 1000, 2)} m · ${['y', 'z'].some(d => R.res.some(q => q[d].slender)) ? 'efekty II rzędu' : 'bez II rzędu'}`, null);
    cards += card('Momenty obliczeniowe', `${fmt(o.y.MEd / 1e6, 1)} / ${fmt(o.z.MEd / 1e6, 1)}`, `M<sub>Ed,y</sub> / M<sub>Ed,z</sub> [kNm] (z II rzędem)`, null);
    const wV = worst(x => /^V/.test(x.id)); if (wV) cards += card('Ścinanie', `${fmt(Math.max(R.sh.y.VEd, R.sh.z.VEd) / 1e3, 1)} kN`, `V<sub>Ed,max</sub> · ${R.sh.y.needs || R.sh.z.needs ? 'strzemiona obliczeniowe' : 'V<sub>Ed</sub> ≤ V<sub>Rd,c</sub>'}`, wV);
  }
  if (R.lay.n) cards += card('Zbrojenie', `${R.lay.n}⌀${R.lay.dmax}`, `A<sub>s</sub> = ${fmt(R.lay.As, 0)} mm², ρ = ${fmt(R.lay.As / g.Ac * 100, 2)}% · strz. ⌀${R.lay.dt}/${R.ties.s}`, worst(x => /^(asmin|asmax|sp|tied|phimin)$/.test(x.id)));
  cards += card('Otulina', `${R.cov.cnom} mm`, `c<sub>nom</sub> do strzemion · S${R.cov.sc} · ${R.cov.exp}`, c.find(x => x.id === 'cnom'));
  if (R.fire) cards += card('Pożar ' + R.fire.R, R.fire.ok ? 'spełnione' : 'niespełnione', `a = ${fmt(R.fire.a, 0)} mm · μ<sub>fi</sub> = ${fmt(R.fire.mu, 2)} · R(5.7) = ${fmt(R.fire.Rcalc, 0)} min`, { status: R.fire.ok ? 'ok' : 'fail' });
  let html = `<div class="cards">${cards}</div>`;
  const msgs = [...(R.warns || []).map(e => `<div class="msg wrn">${esc(e)}</div>`), ...(R.infos || []).map(e => `<div class="msg wrn">${esc(e)}</div>`)];
  if (msgs.length) html += `<div class="msgs">${msgs.join('')}</div>`;
  const nF = c.filter(x => x.status === 'fail');
  if (nF.length) html += `<div class="failnav">Niespełnione warunki: ${nF.map(x => `<button class="goto" data-goto2="${c.indexOf(x)}" title="Przejdź do miejsca, którego dotyczy warunek">${sym(x.name)}</button>`).join('')}</div>`;
  const ticks = S.meta.ticks || {};
  html += `<div class="tickbar"><span id="tickCnt">Odhaczono: <b>${c.filter(x => ticks[ckKey(x)]).length}</b> z ${c.length}</span><button class="btn sm" id="tickOk">Odhacz spełnione</button><button class="btn sm" id="tickClr">Wyczyść znaczniki</button><span class="hint keep">Znaczniki zmieniają się same: warunek spełniony – zaznaczony, niespełniony – odznaczony. Kliknij numer punktu normy – objaśnienie; warunek lub pasek – jak obliczono; „pokaż →” – miejsce do zmiany.</span></div>`;
  html += `<div class="tscroll"><table class="ctab"><thead><tr><th class="tk" title="Sprawdzone">✓</th><th>Sprawdzenie</th><th>PN-EN 1992-1-1</th><th style="text-align:right">Warunek</th><th>Wykorzystanie</th><th>Status</th><th class="nt">Uwagi</th></tr></thead><tbody>`;
  let grp = '';
  c.forEach((x, i) => {
    if (x.grp !== grp) { grp = x.grp; html += `<tr class="g"><td colspan="7">${esc(grp)}</td></tr>`; }
    const on = !!ticks[ckKey(x)];
    html += `<tr class="${on ? 'done' : ''}" data-ci="${i}"><td class="tk"><input type="checkbox" data-tick="${i}" ${on ? 'checked' : ''}></td><td>${sym(x.name)}</td><td class="ref"><button class="nref" data-ref="${i}">${esc(x.ref)}</button></td><td class="val xclick">${ckCond(x)}</td><td class="bar xclick" style="white-space:nowrap">${utilBar(x)}</td><td class="stc"><span class="st ${x.status}">${STL[x.status]}</span>${x.status === 'fail' || x.status === 'warn' ? `<button class="goto" data-goto="${i}" title="Przejdź do miejsca, którego dotyczy warunek – z podświetleniem, co zmienić">pokaż →</button>` : ''}</td><td class="nt">${x.note ? exDetails(sym(x.note)) : ''}</td></tr>`;
  });
  html += `</tbody></table></div>`;
  el.innerHTML = html;
  const setTick = (x, v) => { S.meta.ticks = S.meta.ticks || {}; if (v) S.meta.ticks[ckKey(x)] = true; else delete S.meta.ticks[ckKey(x)]; dirty = true; updateTitle(); autosave(); };
  $$('[data-tick]', el).forEach(cb => cb.addEventListener('change', () => { setTick(c[+cb.dataset.tick], cb.checked); cb.closest('tr').classList.toggle('done', cb.checked); $('#tickCnt', el).innerHTML = `Odhaczono: <b>${c.filter(x => (S.meta.ticks || {})[ckKey(x)]).length}</b> z ${c.length}`; }));
  $('#tickOk', el).onclick = () => { c.forEach(x => { if (x.status === 'ok' || x.status === 'info') setTick(x, true); }); renderSummary(el); };
  $('#tickClr', el).onclick = () => { S.meta.ticks = {}; dirty = true; autosave(); renderSummary(el); };
  $$('[data-ref]', el).forEach(b => b.addEventListener('click', () => normPopup(c[+b.dataset.ref])));
  $$('tr[data-ci] td.xclick', el).forEach(td => td.addEventListener('click', () => explainPopup(c[+td.closest('tr').dataset.ci])));
  $$('[data-goto], [data-goto2]', el).forEach(b => b.addEventListener('click', () => gotoCheck(c[+(b.dataset.goto || b.dataset.goto2)])));
}
// objaśnienie punktu normy (klik w numer punktu w Podsumowaniu) – z wynikiem sprawdzenia w tym projekcie
const normBody = keys => keys.filter(k => window.SZN && window.SZN.N[k]).map(k => { const e = window.SZN.N[k]; return `<div class="nsec"><div class="nlab">${esc(window.SZN.label(k))}</div><h4>${e.t}</h4><p>${e.s}</p>${e.f ? `<div class="nf">${e.f}</div>` : ''}${e.h ? `<div class="nh"><b>Podpowiedź:</b> ${e.h}</div>` : ''}</div>`; }).join('');
function normPopup(x) {
  if (typeof x === 'string') x = { ref: x };
  const keys = window.SZN ? window.SZN.find(x.ref) : [];
  const cond = x.name ? ckCond(x) : '';
  const cur = x.name ? `<div class="ncur"><b>W tym projekcie:</b> ${sym(x.name)}${cond ? ` – ${cond}` : ''}${x.status !== 'info' && isFinite(x.ratio) ? `, wykorzystanie ${fmt(x.ratio * 100, 0)}%` : ''} · <span class="st ${x.status}">${STL[x.status]}</span>${x.note ? `<br><small>${sym(x.note)}</small>` : ''}</div>` : '';
  const m = $('#modal'); m.innerHTML = `<div class="dlg norm"><h3>[${esc(x.ref)}]</h3>${cur}${normBody(keys) || `<p>Brak objaśnienia dla „${esc(x.ref)}”.</p>`}<p class="ndisc">Streszczenia własne – nie zastępują tekstu normy (PN-EN 1992-1-1 z Załącznikiem Krajowym, PN-EN 1992-1-2, PN-EN 1990).</p><div class="dbtn"><button class="btn pri" id="nClose">Zamknij</button></div></div>`;
  m.style.display = 'flex'; $('#nClose', m).onclick = closeModal; $('#nClose', m).focus();
}
// raport obliczeń (DOM) – źródło objaśnień „jak obliczono”
let repCache = null;
function repDom() { if (!repCache || repCache.R !== R) { const d = document.createElement('div'); try { d.innerHTML = window.SZR.build(R, S); } catch (e) { d.innerHTML = ''; } repCache = { R, el: d }; } return repCache.el; }
// wyróżnienie (na zielono) wzoru, w którym obliczono klikniętą wielkość, i samej wartości
const XNUM = /\d+⌀\d+|⌀\d+|(?<![\d.,])\d+(?:,\d+)?(?![\d.]|,\d)/g;
const XNUMT = /\d+⌀\d+|⌀\d+|(?<![\d.,])\d{1,3}(?:[   ]\d{3})+(?:,\d+)?(?![\d.]|,\d)|(?<![\d.,])\d+(?:,\d+)?(?![\d.]|,\d)/g;
const xnorm = t => String(t || '').replace(/(\d)[   ](?=\d{3}(?!\d))/g, '$1').replace(/[   ]/g, ' ').replace(/−/g, '-');
function xnums(t) {
  const q = xnorm(t).replace(/x = [\d,]+ m/g, ' ').replace(/(wzór|pkt|tab\.?|poz\.?|kombinacja)\s*\d+/gi, ' ');
  return [...new Set((q.match(XNUM) || []).filter(v => /⌀|,/.test(v) || v.length >= 2))].slice(0, 8);
}
const xparse = t => { const q = t.replace(/[\s   ]/g, ''); if (q.includes('⌀')) return { bar: q }; const [i, f] = q.split(','); return { v: parseFloat(i + '.' + (f || '0')), dp: f ? f.length : 0 }; };
function xsame(a, b) {
  if (a.bar || b.bar) { if (!a.bar || !b.bar) return false; const [s1, l1] = a.bar.length <= b.bar.length ? [a.bar, b.bar] : [b.bar, a.bar]; return s1 === l1 || (s1[0] === '⌀' && l1.endsWith(s1)); }
  const dp = Math.min(a.dp, b.dp); if (Math.abs(a.dp - b.dp) > 2) return false;
  if (dp === 0 && Math.max(a.v, b.v) < 10 && a.dp !== b.dp) return false;
  return Math.abs(a.v - b.v) <= 0.5 * Math.pow(10, -dp) + 1e-9;
}
function xtoks(label) {
  return [...new Set((String(label || '').match(/\p{L}[\p{L}\p{N},₀-₉′]*/gu) || []).map(t => t.replace(/,+$/, '')).filter(t => t.length >= 2 && (/[A-ZĄĆĘŁŃÓŚŹŻΑ-Ωα-ωσεξθρφλ]/u.test(t) || /^[a-z]{1,2},[a-z]+$/.test(t)) && !/^(Jak|Wynik|Siła|Moment|Przekrój|TAK|NIE|OK|UWAGA|Zbrojenie|Kombinacja)$/.test(t)))].slice(0, 4);
}
function xprep(label, primTxt, secTxt) {
  const P = xnums(primTxt).map(xparse), S2 = xnums(secTxt).map(xparse).filter(q => !P.some(p => xsame(p, q) && p.dp === q.dp));
  return { P, S2, T: xtoks(label), ph: String(label || '').split(' – ')[0].replace(/\s*\(.*$/, '').trim().toLowerCase() };
}
const xnumsIn = el => (xnorm(el.textContent).match(XNUMT) || []).map(xparse);
function xscore(n, q) {
  const ns = xnorm(n.textContent).replace(/[\s_]/g, ''), nn = xnumsIn(n); let sc = 0, val = 0, def = 0;
  q.P.forEach(v => { if (nn.some(r => xsame(v, r))) { const w = v.bar || v.v >= 10 || v.dp >= 1 ? 5 : 2; sc += w; val += w; } });
  q.S2.forEach(v => { if (nn.some(r => xsame(v, r))) sc += 2; });
  q.T.forEach(t => { const tn = t.replace(/[\s_]/g, ''), te = tn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); if (new RegExp('(^|[^\\p{L}])' + te + '(=|≤|≥|<|>|:)', 'u').test(ns)) { sc += 3; def++; } else if (ns.includes(tn)) sc += 1; });
  if (q.ph.length >= 6 && xnorm(n.textContent).toLowerCase().includes(q.ph)) sc += 1;
  return { sc, val, def };
}
const xcands = root => [...root.querySelectorAll('.eq, tr, p.ln, div.ln, li')].filter(n => !n.querySelector('th') && !n.closest('.fig') && !n.querySelector('.eq, tr'));
function markVals(el, tgt) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), tn = [];
  while (walk.nextNode()) tn.push(walk.currentNode);
  tn.forEach(t => {
    const src = t.nodeValue; let last = 0, m, hit = false; const frag = document.createDocumentFragment(); XNUMT.lastIndex = 0;
    while ((m = XNUMT.exec(src))) {
      if (!tgt.some(v => xsame(v, xparse(m[0])))) continue;
      hit = true; frag.appendChild(document.createTextNode(src.slice(last, m.index)));
      const mk = document.createElement('mark'); mk.className = 'xval'; mk.textContent = m[0]; frag.appendChild(mk); last = m.index + m[0].length;
    }
    if (!hit) return; frag.appendChild(document.createTextNode(src.slice(last))); t.parentNode.replaceChild(frag, t);
  });
}
function hiliteFrag(root, label, primTxt, secTxt) {
  if (!root) return null;
  const q = xprep(label, primTxt, secTxt), { P, S2 } = q, cands = xcands(root);
  let best = null, bs = 0;
  cands.forEach(n => { const { sc } = xscore(n, q); if (sc > bs) { bs = sc; best = n; } });
  if (!best || bs < 3) return null;
  const sel = [best];
  if (P.length <= 2) P.forEach(v => { if (sel.length >= 3 || v.bar || (v.v < 10 && v.dp < 2)) return;
    const f = cands.find(n => !sel.includes(n) && (xnorm(n.textContent).match(/=\s*-?[\d ]+(?:,\d+)?/g) || []).some(z => { const r = xparse(z.replace(/^=\s*-?/, '')); return r.dp >= v.dp && xsame(v, r); }));
    if (f) sel.push(f); });
  sel.forEach(el => { el.classList.add('xhit'); const nn = xnumsIn(el), pm = P.filter(v => nn.some(r => xsame(v, r))); markVals(el, pm.length ? pm : S2); });
  const first = cands.find(n => sel.includes(n));
  setTimeout(() => first.scrollIntoView({ block: 'center' }), 30);
  return best;
}
// rozdział raportu dla wielkości (wiersz tabeli, wykres): wg nazwy wielkości i płaszczyzny
const XRX = [
  [/zestawienie stali|masa|\bkg\b|razem/i, /Zbrojenie słupa i zestawienie/i],
  [/zakotw|zakład|l_?bd|lb,rqd|f_?bd|α₆|startow/i, /Zakłady i zakotwienia/i],
  [/c_?nom|otulin|c_?min|Δc|klasa konstrukcji/i, /Otulina/i],
  [/w_?k|rys|s_?r,max|σ_?s|σ_?c|naprężen|SGU/i, /użytkowalności/i],
  [/strzem|s_?cl|szpilk|⌀_?t|ramion/i, /Strzemiona/i],
  [/V_?Ed|V_?Rd|ścin|cot|θ|α_?cw|VEd/i, /Ścinanie/i],
  [/M_?2|e_?2|e2|1\/r|K_?r|K_?φ|II rzęd|N_?B|nominaln|M_?0e|M_?0Ed|φ_?ef|λ_?lim/i, /Efekty II rzędu/i],
  [/λ|smukł|l_?0|l₀|i_?min|imperfek|e_?i|θ_?i|wybocz|pełzan/i, /Długość wyboczeniowa/i],
  [/ukośn|5\.39|kontur/i, /Zginanie ukośne/i],
  [/N_?Rd|N_?Ed|M_?Ed|M_?Rd|MEd|nośn|interakc|zgin|ściskan/i, /Nośność przekroju|Nośność na ściskanie/i],
  [/A_?s,?min|A_?s,?max|odstęp|⌀_?min|ρ|prześwit|buław/i, /Wymagania konstrukcyjne/i],
  [/kombin|ψ|6\.10|G_?k|Q_?k|obciąż|N_?k/i, /Dane wejściowe|Kombinacje SGN/i],
  [/f_?ck|f_?cd|E_?cm|f_?yd|E_?cd|beton|stal/i, /Parametry materiałowe/i],
  [/pożar|ognio|μ_?fi|a_?min|R\s?\d{2,3}/i, /Odporność ogniowa/i],
];
function explainRow(label, loc, rowText, ctx) {
  const t = label + ' ' + rowText, fx = q => (XRX.find(([a]) => a.test(q)) || [])[1];
  const rx = fx(label) || (ctx && fx(ctx)) || fx(t);
  const d = repDom(), nodes = [...d.querySelectorAll('h2, h3, h4, .eq, p, table, .fig, div.ln')];
  if (!rx) return { html: '', sec: '' };
  const lc = (loc || '').toLowerCase(), h2s = nodes.map((n, i) => [n, i]).filter(([n]) => n.tagName === 'H2' && rx.test(n.textContent));
  if (!h2s.length) return { html: '', sec: '' };
  const pick0 = (lc && h2s.find(([n]) => n.textContent.toLowerCase().includes(lc))) || h2s[0], i0 = pick0[1];
  let i1 = nodes.findIndex((n, i) => i > i0 && n.tagName === 'H2'); if (i1 < 0) i1 = nodes.length;
  let a = i0 + 1, b = i1, sub = false;
  if (lc) { const k = nodes.findIndex((n, i) => i > i0 && i < i1 && /^H[34]$/.test(n.tagName) && n.textContent.toLowerCase().includes(lc)); if (k > 0) { a = k; sub = true; b = nodes.findIndex((n, i) => i > k && /^H[23]$/.test(n.tagName)); if (b < 0 || b > i1) b = i1; } }
  const pick = nodes.slice(a, Math.min(b, a + 90)).filter(n => !n.closest('.fig') && !n.classList.contains('fig')).filter(n => !(n.parentElement && n.parentElement.closest('table, .eq, div.ln, p')));
  return { html: pick.map(n => n.outerHTML).join(''), sec: nodes[i0].textContent + (sub ? ' → ' + nodes[a].textContent : '') };
}
function xlocate(label, primTxt, secTxt) {
  const q = xprep(label, primTxt, secTxt); if (!q.P.length && !q.T.length) return null;
  const d = repDom(), cs = xcands(d).map(n => ({ n, r: xscore(n, q) }));
  const pick0 = cs.filter(c => c.r.val >= 5).sort((a, b) => b.r.sc - a.r.sc)[0] || cs.filter(c => c.r.def && c.r.sc >= 3).sort((a, b) => b.r.sc - a.r.sc)[0];
  const best = pick0 && pick0.n; if (!best) return null;
  const nodes = [...d.querySelectorAll('h2, h3, h4, .eq, p, table, .fig, div.ln')], k = nodes.findIndex(n => n === best || n.contains(best)); if (k < 0) return null;
  let i0 = k; while (i0 > 0 && nodes[i0].tagName !== 'H2') i0--;
  let a = k; while (a > i0 && !/^H[34]$/.test(nodes[a].tagName)) a--;
  let b = nodes.findIndex((n, i) => i > a && (n.tagName === 'H2' || (a > i0 && /^H[34]$/.test(n.tagName)))); if (b < 0) b = nodes.length;
  if (a === i0) a = i0 + 1;
  if (b - a > 80) { a = Math.max(a, k - 30); b = Math.min(b, k + 30); }
  const pick = nodes.slice(a, b).filter(n => !n.closest('.fig') && !n.classList.contains('fig')).filter(n => !(n.parentElement && n.parentElement.closest('table, .eq, div.ln, p')));
  return { html: pick.map(n => n.outerHTML).join(''), sec: nodes[i0].textContent + (a > i0 + 1 || /^H[34]$/.test(nodes[a].tagName) ? ' → ' + nodes[a].textContent : '') };
}
// „jak obliczono” dowolnego wyniku (wiersz tabeli, znacznik wykresu): rozdział raportu, wiersz wzoru i wartość wyróżnione na zielono
function explainRowPopup(label, loc, rowText, ctx, valTxt, fullRow, title) {
  const r = explainRow(label, loc, rowText, ctx), m = $('#modal');
  m.innerHTML = `<div class="dlg norm expl"><h3>Jak obliczono: ${title ? sym(title) : esc(String(label).slice(0, 90))}${loc ? ` <small>(${esc(loc)})</small>` : ''}</h3>
    <div class="ncur"><b>Wynik:</b> ${esc(rowText.replace(/\s+/g, ' ').trim().slice(0, 240))}</div>
    ${r.html ? `<h4 class="lsec">Wzory, podstawienia i wyniki – raport: ${esc(r.sec)}</h4><div class="rexp">${r.html}</div>` : `<p class="hint keep">Dla tej wielkości raport nie zawiera osobnego wyprowadzenia – to dana wejściowa albo wynik pomocniczy; pełny tok obliczeń – zakładka Raport obliczeń.</p>`}
    <p class="ndisc">Wzór, w którym obliczono klikniętą wielkość, i jej wartość – wyróżnione na zielono. Odnośniki do punktów normy w tekście można kliknąć.</p><div class="dbtn"><button class="btn pri" id="nClose">Zamknij</button></div></div>`;
  m.style.display = 'flex'; $('#nClose', m).onclick = closeModal;
  const pv = valTxt !== undefined && valTxt !== '' ? valTxt : rowText, sv = rowText + ' ' + (fullRow || '');
  if (!hiliteFrag($('.rexp', m), label, pv, sv)) {
    const g = xlocate(label, pv, sv);
    if (g) {
      const box = $('.rexp', m), hint = $('p.hint', m);
      if (box) { box.innerHTML = g.html; $('h4.lsec', m).textContent = 'Wzory, podstawienia i wyniki – raport: ' + g.sec; }
      else if (hint) hint.outerHTML = `<h4 class="lsec">Wzory, podstawienia i wyniki – raport: ${esc(g.sec)}</h4><div class="rexp">${g.html}</div>`;
      hiliteFrag($('.rexp', m), label, pv, sv);
    }
  }
}
U.explainRowPopup = explainRowPopup;
// klik w wiersz tabeli wyników (.xres) – jak obliczono
document.addEventListener('click', e => {
  if (!R || !R.checks) return;
  const tr = e.target.closest && e.target.closest('.xres tr'); if (!tr || tr.classList.contains('xclick') || tr.classList.contains('clk') || tr.dataset.face || tr.dataset.selc || tr.dataset.openload) return;
  if (e.target.closest('input, select, button, a, .nref, .nlink, textarea, svg')) return;
  if (tr.querySelector('input, select, textarea') || !tr.querySelector('td')) return;
  if (tr.closest('#p-sum') || tr.closest('.dlg.expl')) return;
  const cells = [...tr.cells].map(c => c.textContent.trim()), row = cells.join(' ').replace(/\s+/g, ' ').trim();
  const tb = tr.closest('table'), head = tb && tb.querySelector('tr th') ? [...tb.querySelectorAll('thead tr:first-child th, tr:first-child th')].map(th => th.textContent.trim()) : [];
  const ci = Math.max(0, [...tr.cells].indexOf(e.target.closest('td')));
  const label = ci > 0 && head[ci] ? `${head[ci]} – ${cells[0]}` : (cells[0] || row);
  const box = tr.closest('.box, .dlg'), lm = /płaszczy[zź]n\w* ([hb])\b/i.exec(row + ' ' + (box ? box.textContent.slice(0, 160) : '')), loc = lm ? `płaszczyzna ${lm[1]}` : '';
  const wrap = tb && (tb.closest('.tscroll') || tb), prev = wrap && wrap.previousElementSibling, ctx = prev && /^H\d$|h2|h4/i.test(prev.tagName + ' ' + prev.className) && prev.textContent.length < 160 ? prev.textContent : (box && box.querySelector('h4') ? box.querySelector('h4').textContent : '');
  explainRowPopup(label, loc, head.length && ci > 0 ? `${head[ci]}: ${cells[ci]} (${cells[0]})` : row, ctx, ci > 0 && xnums(cells[ci]).length ? cells[ci] : cells.slice(1).join(' ') || row, cells.join(' '));
});
// „jak obliczono” – sprawdzenie z Podsumowania: fragment raportu dla tego warunku, wzór i wartość wyróżnione, punkt normy
function explainPopup(c) {
  if (!c) return;
  const d = repDom(), key = c.sec || 'cov', frag = d.querySelector(`section[data-sec="${key}"]`);
  const keys = window.SZN ? window.SZN.find(c.ref) : [], nb = normBody(keys), cond = ckCond(c);
  const m = $('#modal');
  m.innerHTML = `<div class="dlg norm expl"><h3>Jak obliczono: ${sym(c.name)}</h3>
    <div class="ncur"><b>Wynik:</b> ${cond || '—'}${c.status !== 'info' && isFinite(c.ratio) ? ` · wykorzystanie <b>${fmt(c.ratio * 100, 0)}%</b>` : ''} · <span class="st ${c.status}">${STL[c.status]}</span>${c.note ? `<br><small>${sym(c.note)}</small>` : ''}</div>
    ${frag ? `<h4 class="lsec">Wzory, podstawienia i wyniki (z raportu obliczeń)</h4><div class="rexp">${frag.innerHTML}</div>` : ''}
    <h4 class="lsec">Punkt normy [${esc(c.ref)}]</h4>${nb || `<p>Brak objaśnienia dla odnośnika „${esc(c.ref)}”.</p>`}
    <p class="ndisc">Wzór, w którym obliczono wynik, i jego wartość – wyróżnione na zielono. Objaśnienia opracowane na potrzeby programu – nie zastępują treści normy.</p><div class="dbtn">${c.status === 'fail' || c.status === 'warn' ? '<button class="btn" id="exGo">Pokaż, co zmienić →</button>' : ''}<button class="btn" id="exRep">Pokaż w raporcie</button><button class="btn pri" id="nClose">Zamknij</button></div></div>`;
  m.style.display = 'flex'; $('#nClose', m).onclick = closeModal; $('#nClose', m).focus();
  const go = $('#exGo', m); if (go) go.onclick = () => gotoCheck(c);
  $('#exRep', m).onclick = () => { closeModal(); U.selectTab('report'); setTimeout(() => { const s2 = $(`#p-report section[data-sec="${key}"]`); if (s2) { s2.scrollIntoView({ block: 'start' }); flash(s2); } }, 80); };
  const tmp = document.createElement('div'); tmp.innerHTML = cond || ''; const lb = c.name.replace(/\s*\(.*$/, ''), pv = xnums(tmp.textContent).length ? tmp.textContent : c.name, sv = c.name + ' ' + (c.note || '');
  if (!hiliteFrag($('.rexp', m), lb, pv, sv)) { const g = xlocate(lb, pv, sv), box = $('.rexp', m);
    if (g && box) { box.innerHTML = g.html; const h4 = box.previousElementSibling; if (h4 && h4.matches('h4.lsec')) h4.textContent = 'Wzory, podstawienia i wyniki – raport: ' + g.sec; hiliteFrag(box, lb, pv, sv); } }
}
// okno objaśnienia odnośnika klikniętego w tekście – osobna warstwa nad oknami dialogowymi
function normRefPopup(ref, keys) {
  let m = $('#nmodal');
  if (!m) { m = document.createElement('div'); m.id = 'nmodal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.appendChild(m); }
  m.innerHTML = `<div class="dlg norm"><h3>[${esc(ref)}]</h3>${normBody(keys) || `<p>Brak objaśnienia dla odnośnika „${esc(ref)}”.</p>`}<p class="ndisc">Streszczenie i podpowiedź opracowane na potrzeby programu – nie zastępują treści normy.</p><div class="dbtn"><button class="btn pri" id="nmClose">Zamknij</button></div></div>`;
  m.style.display = 'flex';
  const close = () => { m.style.display = 'none'; window.removeEventListener('keydown', kd, true); };
  const kd = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  window.addEventListener('keydown', kd, true);
  m.onmousedown = e => { if (e.target === m) close(); };
  $('#nmClose', m).onclick = close; $('#nmClose', m).focus();
}
// numery punktów, tablic, rysunków i wzorów normy w tekście → przyciski z objaśnieniem
const NREF_RX = /(PN-EN\s*1990|PN-EN\s*1992-1-2|EN\s*1992-1-2)?([,\s]*)(?:([Tt]abl?\.|[Rr]ys\.|[Ww]zór|[Ww]zory|[Ww]zoru|[Ww]zorach|[Ww]z\.|[Zz]ał\.)\s*)?(\()?(?<![\p{L}\d.,])(\d{1,2}\.\d{1,2}(?:\.\d{1,2}){0,3}[a-zA-Z]{0,3}|[A-E]\.\d{1,2}[A-Z]?|[A-J](?![\p{L}\d]))(\(\d{1,2}\))?(\))?(?!\d|,\d)/gu;
const NL_SKIP = 'svg,button,select,option,textarea,input,script,style,.nlink,.dlg.norm .nsec,#top,.tabs,.nf,[contenteditable],.ctab td.val,.kv td:nth-child(2),.sched';
function linkRefs(root) {
  const B = window.SZN; if (!root || !B || !B.resolve) return 0;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => /\d\.\d|ał\.\s*[A-J]/.test(n.nodeValue) && n.parentElement && !n.parentElement.closest(NL_SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const list = []; let n; while ((n = tw.nextNode())) list.push(n);
  let cnt = 0;
  list.forEach(tn => {
    const t = tn.nodeValue; let last = 0, made = false; const frag = document.createDocumentFragment();
    NREF_RX.lastIndex = 0; let m, prevEnd = 0;
    while ((m = NREF_RX.exec(t))) {
      const [all, g1, g2, pre, po, tok, tail, pc] = m;
      const pe = prevEnd; prevEnd = m.index + all.length;
      if (!all.length) { NREF_RX.lastIndex++; continue; }
      if (!tok) continue;
      const preL = (pre || '').toLowerCase();
      let kind = /^tab/.test(preL) ? 'tab' : /^rys/.test(preL) ? 'rys' : /^wz/.test(preL) ? 'eq' : /^zał/.test(preL) ? 'zal' : '';
      if (/^[A-J]$/.test(tok) && kind !== 'zal') continue;
      if (!kind && /^\d+\.\d+$/.test(tok) && /[\d]\s*$/.test(t.slice(0, m.index))) continue;
      if (!kind && !po && /^\s*(m|mm|kN|kNm|MPa|%|‰|°)/.test(t.slice(m.index + all.length))) continue;    // liczby z jednostką, nie punkty normy
      if (!kind) { const parts = tok.replace(/[a-zA-Z]+$/, '').split('.').length; kind = parts === 2 && !tail && (po && pc || /[a-zA-Z]$/.test(tok)) ? 'eq' : 'cl'; }
      if (kind === 'cl' && tok.split('.').length === 2 && !po && !/pkt|punkt|rozdz|PN-EN|EN\s/.test(t.slice(Math.max(0, m.index - 14), m.index)) && !/–\s*$|-\s*$/.test(t.slice(Math.max(0, m.index - 3), m.index))) continue;
      const ctx = (g1 || '') + ' ' + t.slice(Math.max(pe, m.index - 40), m.index);
      const keys = B.resolve(kind, tok, ctx);
      if (!keys.length) continue;
      const both = !!(po && pc);
      let s0 = m.index + (g1 || '').length + (g2 || '').length, s1 = m.index + all.length;
      if (po && !both) { if (!pre) s0 += 1; }
      if (pc && !both) s1 -= 1;
      if (s0 > last) frag.appendChild(document.createTextNode(t.slice(last, s0)));
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'nlink'; b.dataset.nk = keys.join(','); b.dataset.nref = t.slice(s0, s1).replace(/^\(|\)$/g, '').trim();
      b.title = keys.map(k => B.label(k)).join('; ') + ' – kliknij, aby zobaczyć objaśnienie';
      b.textContent = t.slice(s0, s1);
      frag.appendChild(b); last = s1; made = true; cnt++;
    }
    if (!made) return;
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    tn.parentNode.replaceChild(frag, tn);
  });
  return cnt;
}
U.linkRefs = linkRefs;
// objaśnienia tekstowe (.hint) – długie zwinięte pod klikalnym „Objaśnienie”; krótkie i komunikaty (.keep) – widoczne
const HX_OPEN = new Set();
function hxOne(el) {
  if (el.id || el.classList.contains('keep') || el.closest('.rexp, #p-report, svg, .dlg.fpop, .rbprev, #modal .dlg.sm') || el.dataset.hint !== undefined) return;
  const kids = [...el.childNodes].filter(n => !(n.nodeType === 3 && !n.textContent.trim()));
  if (!kids.length || (kids.length === 1 && kids[0].nodeName === 'DETAILS' && kids[0].classList.contains('hx'))) return;
  if ((el.textContent || '').length < 140) return;
  const key = el.dataset.xt || (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50);
  const d = document.createElement('details'), sm = document.createElement('summary'), body = document.createElement('div');
  d.className = 'exh hx'; sm.textContent = el.dataset.xt || 'Objaśnienie';
  kids.forEach(n2 => body.appendChild(n2));
  el.textContent = ''; d.appendChild(sm); d.appendChild(body); el.appendChild(d);
  if (HX_OPEN.has(key)) d.open = true;
  d.addEventListener('toggle', () => { if (d.open) HX_OPEN.add(key); else HX_OPEN.delete(key); });
}
function hxWrap(root) {
  if (!root || root.nodeType !== 1) return;
  if (root.matches('p.hint')) hxOne(root);
  root.querySelectorAll('p.hint').forEach(hxOne);
}
let nlT = 0;
function nlRun() { ['.pane.on', '#modal'].forEach(sel => { const el = $(sel); if (el) linkRefs(el); }); nlObs.takeRecords(); }
const nlObs = new MutationObserver(recs => {
  recs.forEach(r => { if (!r.addedNodes.length || r.target.nodeType !== 1) return; r.addedNodes.forEach(hxWrap); });
  if (!recs.some(r => r.addedNodes.length && r.target.nodeType === 1 && !(r.target.closest && r.target.closest('svg')))) return;
  clearTimeout(nlT); nlT = setTimeout(nlRun, 120);
});
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('.nlink'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  normRefPopup(b.dataset.nref, (b.dataset.nk || '').split(',').filter(Boolean));
}, true);

/* -------------------------------------------------------------- Raport */
const repMode = () => S.meta.repMode || 'full';
const repRaw = () => repMode() === 'static' ? window.SZR.buildStatic(R, S) : window.SZR.build(R, S);
// raport bez odwołań do normy (domyślnie, jak w BelkaŻB) – dodatkowo odwołania typowe dla słupów
const noRefs = h => window.SZR.noRefs(h).split(/(<[^>]+>)/).map(t => t[0] === '<' ? t : t.replace(/\s*\((?:rozdz|zał)\.[^)]*\)/g, '').replace(/\s+(?:wg|według)\s+\d+\.\d+(?:\.\d+)*(?:\(\d+\))?/g, '').replace(/warunek 5\.38[ab]/g, 'warunek').replace(/\b([Tt]ablic[aąy]) 5\.2a/g, '$1')).join('');
const repBuild = () => { const h = repRaw(); return S.meta.repRefs ? h : noRefs(h); };
const repFull = () => { const h = window.SZR.build(R, S); return S.meta.repRefs ? h : noRefs(h); };
const repStatic = () => { const h = window.SZR.buildStatic(R, S); return S.meta.repRefs ? h : noRefs(h); };
function renderReport(el) {
  if (!R || R.errors.length) { el.innerHTML = errBox(); return; }
  const mode = repMode();
  const tools = `<div class="rtools"><div class="seg">${[['full', 'Raport pełny', 'Pełny tok obliczeń: dane, materiały, otulina, obciążenia, siły wewnętrzne, smukłość, nośność, ścinanie, SGU, konstrukcja i zbrojenie'], ['static', 'Statyka', 'Dane, obciążenia, kombinacje i siły wewnętrzne (bez wymiarowania)'], ['own', 'Raport własny', 'Raport do edycji w programie – tekst, rysunki i tabele z raportu pełnego']].map(([k, l, t]) => `<button class="${mode === k ? 'on' : ''}" data-rm="${k}" title="${t}">${l}</button>`).join('')}</div><label class="chk sm" style="margin:0 6px" title="Numery punktów, tablic, rysunków i wzorów normy w raporcie (domyślnie bez – zostają numery wzorów kombinacji PN-EN 1990)"><input type="checkbox" id="rpRefs" ${S.meta.repRefs ? 'checked' : ''}><span>odnośniki do normy</span></label><span style="flex:1"></span><button class="btn" id="rpHtml">Zapisz raport HTML…</button><button class="btn" id="rpOdt">Zapisz .odt (edytowalny)…</button><button class="btn pri" id="rpPrint">Drukuj / zapisz PDF</button></div>`;
  if (mode === 'own') { el.innerHTML = tools + ownToolsHTML() + `<div id="ownrep" contenteditable="true" spellcheck="true">${S.meta.own || repFull()}</div>`; bindOwn(el); }
  else el.innerHTML = tools + `<div id="report">${repBuild()}</div>`;
  $$('[data-rm]', el).forEach(b => b.onclick = () => { S.meta.repMode = b.dataset.rm; dirty = true; autosave(); renderReport(el); });
  const rr = $('#rpRefs', el); if (rr) rr.onchange = () => { S.meta.repRefs = rr.checked; dirty = true; autosave(); repCache = null; renderReport(el); };
  $('#rpHtml', el).onclick = () => exportHTML();
  $('#rpOdt', el).onclick = () => exportODT();
  $('#rpPrint', el).onclick = () => doPrint();
  if (ART) { $('#rpPrint', el).hidden = true; $('#rpOdt', el).hidden = true; if (!Cap.dl) $('#rpHtml', el).hidden = true; }
  $$('#report .nref', el).forEach(b => b.addEventListener('click', () => normPopup(b.dataset.nref || b.textContent)));
}
function ownToolsHTML() { return `<div class="owntools rtools">${[['bold', '<b>B</b>'], ['italic', '<i>I</i>'], ['underline', '<u>U</u>'], ['h2', 'H2'], ['h3', 'H3'], ['p', '¶'], ['ul', '• lista'], ['undo', '↶'], ['redo', '↷']].map(([k, l]) => `<button class="btn sm" data-oc="${k}">${l}</button>`).join('')}<span style="flex:1"></span><button class="btn sm" id="ownIns">Wstaw raport pełny</button><button class="btn sm" id="ownSt">Wstaw dane i kombinacje</button><button class="btn sm" id="ownDate">Wstaw datę</button><button class="btn sm" id="ownRst">Przywróć raport obliczeń</button><button class="btn sm dng" id="ownClr">Wyczyść</button></div><p class="hint">Raport własny: kliknij w tekst i pisz; zmiany zapisują się w projekcie i nie zmieniają się przy kolejnych obliczeniach.</p>`; }
function bindOwn(el) {
  const o = $('#ownrep', el);
  const save = () => { S.meta.own = o.innerHTML; dirty = true; updateTitle(); autosave(); };
  o.addEventListener('input', save);
  $$('[data-oc]', el).forEach(b => b.addEventListener('mousedown', e => { e.preventDefault(); const k = b.dataset.oc; if (k === 'h2' || k === 'h3' || k === 'p') document.execCommand('formatBlock', false, k); else if (k === 'ul') document.execCommand('insertUnorderedList'); else document.execCommand(k); save(); }));
  $('#ownIns', el).onclick = () => { o.focus(); document.execCommand('insertHTML', false, repFull()); save(); };
  $('#ownSt', el).onclick = () => { o.focus(); document.execCommand('insertHTML', false, repStatic()); save(); };
  $('#ownDate', el).onclick = () => { o.focus(); document.execCommand('insertText', false, new Date().toLocaleDateString('pl-PL')); save(); };
  $('#ownRst', el).onclick = async () => { if (await ask('Zastąpić raport własny bieżącym raportem obliczeń?', 'Przywróć')) { delete S.meta.own; dirty = true; autosave(); renderReport(el); } };
  $('#ownClr', el).onclick = async () => { if (await ask('Wyczyścić raport własny?', 'Wyczyść', true)) { S.meta.own = '<p></p>'; dirty = true; autosave(); renderReport(el); } };
}

/* ---------------------------------------------------- motyw kolorów SVG */
const SVCOL = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
function themeSvgIn(root) {
  root.querySelectorAll('svg [fill], svg [stroke]').forEach(el => {
    ['fill', 'stroke'].forEach(a => { const v = el.getAttribute(a); if (!v || !SVCOL.test(v)) return; let h = v.slice(1).toLowerCase(); if (h.length === 3) h = h.replace(/./g, c => c + c); el.style.setProperty(a, `var(--sv-${h}, #${h})`); });
  });
}
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.tagName.toLowerCase() === 'svg') themeSvgIn(n.parentNode || n); else if (n.querySelector('svg')) themeSvgIn(n); }))).observe(document.documentElement, { childList: true, subtree: true });

/* ------------------------------------------------------------- host / pliki */
const ART = !!window.__ARTIFACT;
const Cap = { dl: null, db: null, col: null, uid: null, list: [], ready: false, slow: false, err: null };
let cloudId = null, cloudName = '';
const pending = {}; let reqId = 0;
window.__hostReply = (id, res) => { const p = pending[id]; if (p) { delete pending[id]; p(res); } };
function hostCall(op, args) { return new Promise(res => { const id = ++reqId; pending[id] = res; try { window.hostRequest(JSON.stringify(Object.assign({ id, op }, args))); } catch (e) { delete pending[id]; res({ ok: false, err: String(e) }); } }); }
const inHost = () => typeof window.hostRequest === 'function';
function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', ms || 2600); }
U.toast = toast;
function baseName(p) { return (p || '').split(/[\\/]/).pop(); }
const safeName = ext => (S.meta.name || 'slup').replace(/[\\/:*?"<>|]+/g, '_').trim() + ext;
function updateTitle() {
  if (ART) { $('#fileName').textContent = (dirty ? '● ' : '') + (cloudId ? '☁ ' + (cloudName || 'projekt') : (filePath ? baseName(filePath) : 'nowy projekt')); return; }
  const fn = filePath ? baseName(filePath) : 'bez nazwy';
  $('#fileName').textContent = (dirty ? '● ' : '') + fn;
  const t = `SłupŻB – ${S.meta.name || 'słup'} [${fn}${dirty ? ' *' : ''}]`;
  document.title = t;
  if (typeof window.hostTitle === 'function') { try { window.hostTitle(t); } catch (e) { /* */ } }
}
// kilka słupów w projekcie – albo jeden słup wielokondygnacyjny (STACK: COLS[0] – kondygnacja najniższa)
let COLS = null, curC = 0, STACK = false;
const colsSync = () => { if (!COLS) COLS = [S]; COLS[curC] = S; };
const colsOut = () => { colsSync(); return COLS.length > 1 || STACK ? { cols: COLS.map(b => b), cur: curC, stack: STACK } : {}; };
function colsIn(o, st) { STACK = !!(o && o.stack); if (o && Array.isArray(o.cols) && (o.cols.length > 1 || STACK)) { COLS = o.cols.slice(0, 20).map(b => E.normalize(b)); curC = Math.max(0, Math.min(COLS.length - 1, +o.cur || 0)); return COLS[curC]; } COLS = null; curC = 0; return st; }
// obciążenia przekazywane z kondygnacji wyżej: siły N każdego obciążenia (osobne przypadki do kombinacji – łączone wg nazwy i rodzaju) i ciężar słupów
function aboveFor(i) {
  if (!STACK || !COLS) return [];
  const out = [];
  for (let j = i + 1; j < COLS.length; j++) {
    const Sj = COLS[j];
    if (Sj.loads.mode === 'direct') { const r = Sj.loads.direct.filter(q => !q.off); if (r.length) out.push({ kind: 'perm', name: `Siły z kondygnacji ${j + 1} (obliczeniowe/1,35)`, N: Math.max(...r.map(q => q.N || 0)) / 1.35, from: 'K' + (j + 1) }); }
    else Sj.loads.items.forEach(it => { if (it.off || !it.N) return; out.push({ kind: it.kind, cat: it.cat, alt: it.alt, name: it.name, N: it.N, pm: it.pm, p0: it.p0, p1: it.p1, p2: it.p2, from: 'K' + (j + 1) }); });
    if (Sj.loads.sw) { try { const gj = E.geomCalc(E.normalize(JSON.parse(JSON.stringify(Sj))), { errors: [] }); if (gj && gj.selfW) out.push({ kind: 'perm', name: 'Ciężar słupów kondygnacji wyżej', N: gj.selfW * gj.L / 1e3, from: 'K' + (j + 1) }); } catch (e) { /* */ } }
  }
  // sumowanie obciążeń o tej samej nazwie i rodzaju (jeden przypadek obciążenia)
  const m = []; out.forEach(q => { const t = m.find(p => p.kind === q.kind && (q.kind !== 'imp' || p.cat === q.cat) && String(p.name).toLowerCase() === String(q.name).toLowerCase()); if (t) { t.N += q.N; t.from += ', ' + q.from; } else m.push(Object.assign({}, q)); });
  return m;
}
function stackPrep() {
  if (!STACK || !COLS) { if (S.above && S.above.length) S.above = []; return; }
  colsSync();
  COLS.forEach((c, i) => { if (i < COLS.length - 1) c.det.top = 'cont'; if (i > 0) c.det.base = 'col'; });
  S.above = aboveFor(curC);
  const nx = COLS[curC + 1]; S.upSec = nx ? { shape: nx.geom.shape === 'circ' ? 'circ' : nx.geom.shape === 'rect' ? 'rect' : 'other', b: nx.geom.b, h: nx.geom.h, D: nx.geom.D, name: nx.meta.name || `Kondygnacja ${curC + 2}` } : null;
}
function toggleStack(on) {
  colsSync(); STACK = !!on;
  if (STACK) COLS.forEach((c, i) => { if (/^Słup S-\d+$/.test(c.meta.name || '')) c.meta.name = `Kondygnacja ${i + 1}`; });
  else COLS.forEach(c => { c.above = []; });
  dirty = true; rendered = {}; renderInputs(); recalc(); updateTitle(); autosave();
  toast(STACK ? 'Słup wielokondygnacyjny: zakładki to kondygnacje (1 – najniższa). Każda kondygnacja dostaje w głowicy obciążenia i ciężar słupów kondygnacji wyżej; „+” dodaje kondygnację na górze.' : 'Wyłączono słup wielokondygnacyjny – zakładki to niezależne słupy.', 6000);
}
function addStorey() {
  colsSync(); if (COLS.length >= 20) { toast('Maksymalnie 20 kondygnacji.'); return; }
  const top = COLS[COLS.length - 1], n = E.normalize(JSON.parse(JSON.stringify(top)));
  n.meta.name = `Kondygnacja ${COLS.length + 1}`; n.meta.ticks = {}; n.meta.ticksInit = false; delete n.meta.own; n.above = [];
  top.det.top = 'cont'; n.det.base = 'col';
  COLS.push(n); dirty = true; switchCol(COLS.length - 1);
}
// wyniki wszystkich kondygnacji (w tle, kolejno) – zestawienie i widok całego słupa
let stackRes = { key: '', res: [] };
function stackKey() { colsSync(); return JSON.stringify(COLS.map(c => [c.geom, c.reb, c.loads, c.buck, c.mat, c.det, c.stir, c.env, c.sec2, c.fire])); }
function stackRun() {
  if (!STACK || !COLS) return; const key = stackKey(); if (stackRes.key === key) return;
  stackRes = { key, res: [] }; let j = 0;
  const step = () => { if (stackRes.key !== key || j >= COLS.length) { paintStack(); return; }
    const Sj = JSON.parse(JSON.stringify(COLS[j])); Sj.above = aboveFor(j); let Rj = null; try { Rj = E.calc(Sj, { fast: true }); } catch (e) { Rj = null; }
    stackRes.res[j] = Rj && !(Rj.errors && Rj.errors.length) ? { ok: Rj.ok, u: Rj.maxUtil, fails: Rj.checks.filter(c => c.status === 'fail').length, N: Rj.NEdMax, Nabove: (Sj.above || []).reduce((a, q) => a + q.N, 0), reb: Rj.lay.n ? `${Rj.lay.n}⌀${Rj.lay.dmax}` : '—', sec: shapeOf(COLS[j]), L: COLS[j].geom.L, dep: Rj.g.dir.y.depth } : { err: true, sec: shapeOf(COLS[j]), L: COLS[j].geom.L, dep: 300 };
    j++; paintStack(); setTimeout(step, 0); };
  setTimeout(step, 30);
}
const shapeOf = st => { const G = st.geom; return G.shape === 'circ' ? `⌀${G.D}` : G.shape === 'ring' ? `⌀${G.pipe.D}×${G.pipe.t}` : G.shape === 'T' ? `T ${G.tee.bf}×${G.tee.h}` : G.shape === 'L' ? `L ${G.ang.b}×${G.ang.h}` : `${G.b}×${G.h}`; };
function stackSVG() {
  const n = COLS.length, W = 300, H = Math.max(260, Math.min(520, 120 * n)), mt = 14, mb = 18, Ls = COLS.map(c => c.geom.L), hS = COLS.map(c => c.det.hTop / 1000), tot = Ls.reduce((a, v, i) => a + v + hS[i], 0);
  const k = (H - mt - mb) / tot, deps = COLS.map((c, j) => (stackRes.res[j] && stackRes.res[j].dep) || (c.geom.shape === 'rect' ? c.geom.h : c.geom.D || 400)), kx = 70 / Math.max(...deps), cx = 70;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="stacksvg">`, z = 0;
  COLS.forEach((c, j) => {
    const r = stackRes.res[j], y0 = H - mb - z * k, y1 = H - mb - (z + Ls[j]) * k, w = Math.max(10, deps[j] * kx), col = !r ? '#9aa3b0' : r.err || r.fails ? '#c0262d' : '#1d7f3c';
    s += `<g data-stk="${j}" style="cursor:pointer"><title>Kondygnacja ${j + 1}: ${esc(shapeOf(c))} mm, L = ${fmt(Ls[j], 2)} m – kliknij, aby przejść</title><rect x="${cx - w / 2}" y="${y1}" width="${w}" height="${y0 - y1}" fill="${j === curC ? '#dbe7fb' : '#eceef1'}" stroke="${j === curC ? '#1d5bb8' : '#39414f'}" stroke-width="${j === curC ? 2 : 1}"/>`;
    s += `<rect x="${cx + 60}" y="${(y0 + y1) / 2 - 16}" width="${W - cx - 64}" height="32" fill="transparent"/><text x="${cx + 62}" y="${(y0 + y1) / 2 - 3}" font-size="11" font-weight="700" fill="#1b2230">K${j + 1} · ${esc(shapeOf(c))} · ${r && !r.err ? esc(r.reb) : '…'}</text>`;
    s += `<text x="${cx + 62}" y="${(y0 + y1) / 2 + 11}" font-size="10" fill="${col}">${!r ? 'obliczanie…' : r.err ? 'błąd danych' : `η = ${fmt(r.u * 100, 0)}%${r.fails ? ` · ✖ ${r.fails}` : ' · ✔'} · N = ${fmt(r.N / 1e3, 0)} kN`}</text></g>`;
    z += Ls[j];
    const ys = H - mb - (z + hS[j]) * k; s += `<rect x="${cx - 55}" y="${ys}" width="110" height="${Math.max(2, hS[j] * k)}" fill="#d9dde3" stroke="#5d6778" stroke-width="0.6"/>`;
    z += hS[j];
  });
  s += `<line x1="${cx - 60}" y1="${H - mb}" x2="${cx + 60}" y2="${H - mb}" stroke="#39414f" stroke-width="1.6"/>`;
  return s + '</svg>';
}
function stackBoxHTML() {
  if (!STACK || !COLS) return '';
  stackRun();
  return `<div class="box" id="stackBox"><div class="schhead"><h4>Słup wielokondygnacyjny – ${COLS.length} ${COLS.length === 1 ? 'kondygnacja' : COLS.length < 5 ? 'kondygnacje' : 'kondygnacji'}</h4><span class="hint keep" style="margin:0">kliknij kondygnację; „+” w zakładkach – kondygnacja wyżej</span></div><div id="stackIn">${stackInner()}</div></div>`;
}
function stackInner() {
  const rows = COLS.map((c, j) => { const r = stackRes.res[j]; return `<tr data-stk="${j}" class="${j === curC ? 'selr' : ''}" style="cursor:pointer"><td><b>K${j + 1}</b> ${esc(c.meta.name || '')}</td><td class="n">${fmt(c.geom.L, 2)}</td><td>${esc(shapeOf(c))}</td><td>${r && !r.err ? esc(r.reb) : '…'}</td><td class="n">${r && !r.err ? fmt(r.Nabove, 0) : ''}</td><td class="n">${r && !r.err ? fmt(r.N / 1e3, 0) : ''}</td><td class="n" style="color:var(--${r && !r.err && !r.fails ? 'ok' : 'fail'})">${r ? (r.err ? 'błąd' : `${fmt(r.u * 100, 0)}%${r.fails ? ' ✖' : ' ✔'}`) : '…'}</td></tr>`; }).reverse().join('');
  return `<div class="flex" style="gap:10px;align-items:flex-start"><div>${stackSVG()}</div><div class="tscroll" style="flex:1;min-width:260px"><table class="ldsum"><thead><tr><th>Kondygnacja</th><th>L [m]</th><th>Przekrój</th><th>Zbrojenie</th><th>N z góry [kN]</th><th>N<sub>Ed,max</sub> [kN]</th><th>η</th></tr></thead><tbody>${rows}</tbody></table><p class="hint keep">N z góry – suma wartości charakterystycznych obciążeń kondygnacji wyżej (z ciężarem słupów), przekazywana w głowicy jako osobne przypadki obciążeń (łączone wg nazwy i rodzaju); momenty i siły poziome każdej kondygnacji – z jej analizy ramy. Dół kondygnacji wyżej – zakład nad stropem, góra kondygnacji niższej – pręty przedłużone na zakład.</p></div></div>`;
}
function paintStack() { const el = $('#stackIn'); if (el) { el.innerHTML = stackInner(); themeSvgIn(el); } }
document.addEventListener('click', e => { const g = e.target.closest && e.target.closest('[data-stk]'); if (g && g.closest('#stackBox')) { const j = +g.dataset.stk; if (j !== curC) switchCol(j); } });
function switchCol(i) { colsSync(); if (i === curC || !COLS[i]) return; curC = i; S = COLS[i]; selCombo = null; $('#projName').value = S.meta.name || ''; rendered = {}; renderInputs(); recalc(); updateTitle(); autosave(); }
function addCol() { colsSync(); if (COLS.length >= 20) { toast('Maksymalnie 20 słupów w projekcie.'); return; } const n = E.defaultState(); ['mat', 'env', 'coef', 'sls', 'fire', 'sec2', 'det'].forEach(k => { n[k] = JSON.parse(JSON.stringify(S[k])); }); n.meta.name = `Słup S-${COLS.length + 1}`; COLS.push(E.normalize(n)); dirty = true; switchCol(COLS.length - 1); }
function delCol(i) { colsSync(); if (COLS.length < 2) return; COLS.splice(i, 1); if (i < curC) curC--; curC = Math.min(curC, COLS.length - 1); S = COLS[curC]; dirty = true; $('#projName').value = S.meta.name || ''; rendered = {}; renderInputs(); recalc(); updateTitle(); autosave(); }
function colTabsHTML() { colsSync(); return `<div class="beamtabs">${COLS.map((b, i) => `<button class="btab ${i === curC ? 'on' : ''}" data-ctab="${i}" title="${esc(b.meta.name || (STACK ? 'Kondygnacja ' : 'Słup ') + (i + 1))}">${STACK ? 'K' : ''}${i + 1}<span>${esc((b.meta.name || '').slice(0, 14))}</span>${i === curC && COLS.length > 1 ? `<i data-cdel="${i}" title="Usuń ${STACK ? 'tę kondygnację' : 'ten słup'}">×</i>` : ''}</button>`).join('')}${COLS.length < 20 ? `<button class="btab add" data-cadd="1" title="${STACK ? 'Dodaj kondygnację na górze (kopia najwyższej – przekrój, zbrojenie, obciążenia stropu)' : 'Dodaj kolejny słup – osobne dane i obliczenia'}">+</button>` : ''}<label class="chk sm stkchk" title="Zakładki jako kondygnacje jednego słupa: obciążenia i ciężar kondygnacji wyżej przekazywane w dół; różne przekroje, zbrojenie i wysokości kondygnacji"><input type="checkbox" data-stack="1" ${STACK ? 'checked' : ''}><span>słup wielokondygnacyjny</span></label></div>`; }
document.addEventListener('click', async e => {
  const d = e.target.closest && e.target.closest('[data-cdel]'); if (d) { e.stopPropagation(); const i = +d.dataset.cdel; if (await ask(`Usunąć ${STACK ? 'kondygnację' : 'słup'} „${esc(COLS[i].meta.name || i + 1)}” z projektu?`, 'Usuń', true)) delCol(i); return; }
  const t = e.target.closest && e.target.closest('[data-ctab]'); if (t) { switchCol(+t.dataset.ctab); return; }
  if (e.target.closest && e.target.closest('[data-cadd]')) { if (STACK) addStorey(); else addCol(); }
});
document.addEventListener('change', e => { const c = e.target.closest && e.target.closest('[data-stack]'); if (c) toggleStack(c.checked); });
let asT = null;
function autosave() {
  clearTimeout(asT);
  asT = setTimeout(() => {
    const data = JSON.stringify(Object.assign({ state: S, filePath, cloudId, cloudName }, colsOut()));
    if (typeof window.hostStore === 'function') { try { window.hostStore(data); } catch (e) { /* */ } }
    else { try { localStorage.setItem('slupzb-autosave', data); } catch (e) { /* */ } }
  }, 600);
}
function projectJSON() { return JSON.stringify(Object.assign({ app: 'SlupZB', version: 1, saved: new Date().toISOString(), state: S }, colsOut()), null, 2); }
async function offerFile(name, data, okMsg) {
  if (!Cap.dl) { toast('Pobieranie plików nie jest dostępne w tym widoku.'); return false; }
  try { await Cap.dl.save({ filename: name, data }); toast(okMsg); return true; }
  catch (e) { const c = e && e.code; if (c === 'declined') return false; toast(c === 'rate_limited' ? 'Poczekaj chwilę – poprzednie pobieranie jeszcze trwa.' : 'Nie udało się pobrać pliku' + (c ? ` (${c})` : '') + '.'); return false; }
}
async function saveFile(as) {
  if (inHost()) {
    const r = await hostCall('save', { path: as ? '' : filePath, name: safeName('.slup'), content: projectJSON(), filter: 'project' });
    if (r && r.ok) { filePath = r.path; dirty = false; updateTitle(); autosave(); toast('Zapisano: ' + baseName(filePath)); } else if (r && r.err) toast('Błąd zapisu: ' + r.err);
  } else if (ART) {
    if (Cap.col && !as) { await cloudSave(false); return; }
    if (await offerFile(safeName('.json'), projectJSON(), 'Plik projektu pobrany.')) { dirty = false; updateTitle(); }
    else if (!Cap.dl && !Cap.col) toast('Zapis niedostępny w tym widoku – zmiany są pamiętane tylko w tej przeglądarce.', 4000);
  } else { download(safeName('.slup'), projectJSON(), 'application/json'); dirty = false; updateTitle(); }
}
function download(name, content, mime) { const a = document.createElement('a'); a.href = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type: mime + ';charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); }
function applyState(st, path, quiet) { S = E.normalize(st); if (COLS) COLS[curC] = S; filePath = path || ''; dirty = false; selCombo = null; $('#projName').value = S.meta.name || ''; renderInputs(); recalc(); updateTitle(); autosave(); if (!quiet) toast('Wczytano: ' + (baseName(path) || S.meta.name || 'projekt')); }
function loadProject(text, path) { let o; try { o = JSON.parse(text); } catch (e) { toast('To nie jest plik projektu SłupŻB (.slup / .json).'); return; } if (o.app && o.app !== 'SlupZB') { toast('To jest plik innego programu (' + o.app + ').'); return; } cloudId = null; cloudName = ''; applyState(colsIn(o, o.state || o), path); }
async function openFile() {
  if (dirty && !(await ask('Niezapisane zmiany zostaną utracone. Otworzyć inny projekt?', 'Otwórz'))) return;
  if (inHost()) { const r = await hostCall('open', { filter: 'project' }); if (r && r.ok) loadProject(r.content, r.path); else if (r && r.err) toast('Błąd odczytu: ' + r.err); }
  else { const inp = $('#fileIn'); inp.value = ''; inp.onchange = () => { const f = inp.files[0]; if (!f) return; f.text().then(t => loadProject(t, f.name)); }; inp.click(); }
}
async function newProject() {
  if (dirty && !(await ask('Niezapisane zmiany zostaną utracone. Utworzyć nowy projekt?', 'Nowy projekt'))) return;
  cloudId = null; cloudName = ''; S = E.defaultState(); COLS = null; curC = 0; STACK = false; filePath = ''; dirty = false; selCombo = null;
  $('#projName').value = S.meta.name; renderInputs(); recalc(); updateTitle(); autosave();
}
function reportDoc(body, title) {
  const css = $('#appcss').textContent;
  return `<!doctype html><html lang="pl" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title || 'Raport – ' + S.meta.name)}</title><style>${css}\nhtml,body{height:auto}body{overflow:auto;padding:20px 16px;background:#fff}.rtools{margin-bottom:14px}@media print{body{padding:0}.rtools{display:none}}</style></head><body>` +
    `<div class="rtools"><button class="btn pri" onclick="window.print()">Drukuj / zapisz PDF</button></div><div id="report">${body !== undefined ? body : repBuild()}</div></body></html>`;
}
const repBody = () => repMode() === 'own' ? (S.meta.own || repFull()) : repBuild();
async function exportHTML() {
  if (!R || R.errors.length) { toast('Usuń błędy danych przed eksportem raportu.'); return; }
  const name = safeName(repMode() === 'static' ? ' – dane i kombinacje.html' : ' – raport.html'), doc = reportDoc(repBody());
  if (inHost()) { const r = await hostCall('save', { path: '', name, content: doc, filter: 'html' }); if (r && r.ok) toast('Zapisano raport: ' + baseName(r.path)); else if (r && r.err) toast('Błąd: ' + r.err); }
  else if (ART) await offerFile(name, doc, 'Raport pobrany – otwórz go i wydrukuj (Ctrl+P).');
  else download(name, doc, 'text/html');
}
async function exportODT() {
  if (!R || R.errors.length) { toast('Usuń błędy danych przed eksportem raportu.'); return; }
  const name = safeName(' – raport.odt');
  toast('Tworzenie pliku .odt…', 1500);
  let u; try { u = await window.SZR.odt(repBody(), (S.meta.name || 'Słup') + ' – raport obliczeń'); } catch (e) { console.error(e); toast('Błąd tworzenia .odt: ' + e.message); return; }
  if (inHost()) { let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); const r = await hostCall('save', { path: '', name, content: btoa(b), b64: true, filter: 'odt' }); if (r && r.ok) toast('Zapisano raport: ' + baseName(r.path)); else if (r && r.err) toast('Błąd: ' + r.err); return; }
  const blob = new Blob([u], { type: 'application/vnd.oasis.opendocument.text' });
  if (ART) { await offerFile(name, blob, 'Raport .odt pobrany.'); return; }
  download(name, blob);
}
async function exportDXF() {
  if (!R || R.errors.length || !R.lay.n) { toast('Najpierw zadaj zbrojenie (zakładka Przekrój i zbrojenie).'); return; }
  let txt; try { txt = window.SZX.build(R, S); } catch (e) { console.error(e); toast('Błąd tworzenia DXF: ' + e.message); return; }
  const name = safeName(' – zbrojenie.dxf');
  if (inHost()) { const r = await hostCall('save', { path: '', name, content: txt, filter: 'dxf' }); if (r && r.ok) toast('Zapisano rysunek: ' + baseName(r.path)); else if (r && r.err) toast('Błąd: ' + r.err); }
  else if (ART) await offerFile(name, txt, 'Rysunek DXF pobrany.');
  else download(name, txt, 'application/dxf');
}
function doPrint() {
  if (ART) { U.selectTab('report'); if (Cap.dl) exportHTML(); return; }
  U.selectTab('report');
  setTimeout(() => window.print(), 120);
}

/* --------------------------------------------- moje projekty (konto, db) */
async function initCapabilities() {
  if (!ART || !window.claude || typeof window.claude.use !== 'function') return;
  window.claude.use('downloads').then(dl => { Cap.dl = dl || null; $('#bExport').hidden = !Cap.dl; rendered.report = false; }, () => { /* */ });
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const uid = await user.id(); if (!uid) return;
    Cap.db = db; Cap.uid = uid; Cap.col = db.collection('data/users/' + uid);
    $('#bCloud').hidden = false;
    const tmo = setTimeout(() => { if (!Cap.ready) { Cap.slow = true; renderCloud(); } }, 10000);
    Cap.col.orderBy('saved', 'desc').onSnapshot(snap => {
      Cap.list = snap.docs.filter(d => d.exists).map(d => Object.assign({ id: d.id }, d.data()));
      if (!snap.metadata.fromCache) { Cap.ready = true; Cap.slow = false; clearTimeout(tmo); }
      renderCloud();
    }, e => { Cap.err = e && e.code; Cap.ready = true; clearTimeout(tmo); renderCloud(); });
  } catch (e) { /* bez zapisu na koncie */ }
}
const fmtDate = iso => { try { const d = new Date(iso); return d.toLocaleDateString('pl-PL') + ' ' + d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
let cloudOpen = false;
function openCloud() { cloudOpen = true; renderCloud(); $('#modal').style.display = 'flex'; }
function renderCloud() {
  if (!cloudOpen) return;
  const m = $('#modal'); let list;
  if (Cap.err) list = `<p class="pempty">Nie udało się odczytać zapisanych projektów (${esc(Cap.err)}). Zapis do pliku nadal działa.</p>`;
  else if (!Cap.ready && !Cap.list.length) list = `<p class="pempty">${Cap.slow ? 'Nie można teraz połączyć się z zapisanymi projektami.' : 'Wczytywanie zapisanych projektów…'}</p>`;
  else if (!Cap.list.length) list = `<p class="pempty">Nie masz jeszcze zapisanych projektów. Kliknij „Zapisz bieżący”.</p>`;
  else list = `<ul class="plist">${Cap.list.map(p => `<li class="${p.id === cloudId ? 'cur' : ''}"><div class="pn"><b>${esc(p.name || 'bez nazwy')}</b><small>zapisano ${esc(fmtDate(p.saved))}${p.summary ? ' · ' + esc(p.summary) : ''}</small></div><button class="btn" data-po="${esc(p.id)}">Otwórz</button><button class="btn dng" data-pd="${esc(p.id)}">Usuń</button></li>`).join('')}</ul>`;
  m.innerHTML = `<div class="dlg"><h3>Moje projekty</h3><p>Projekty zapisane na Twoim koncie claude.ai – widoczne tylko dla Ciebie.</p><div class="dbtn" style="justify-content:flex-start;margin-top:8px"><button class="btn pri" id="pcSave">${cloudId ? 'Zapisz zmiany' : 'Zapisz bieżący'}</button>${cloudId ? '<button class="btn" id="pcNew">Zapisz jako nowy</button>' : ''}${Cap.dl ? '<button class="btn" id="pcFile">Pobierz plik .json</button>' : ''}</div>${list}<div class="dbtn"><button class="btn" id="pcClose">Zamknij</button></div></div>`;
  m.style.display = 'flex';
  $('#pcClose', m).onclick = () => { cloudOpen = false; m.style.display = 'none'; };
  $('#pcSave', m).onclick = () => cloudSave(false);
  if ($('#pcNew', m)) $('#pcNew', m).onclick = () => cloudSave(true);
  if ($('#pcFile', m)) $('#pcFile', m).onclick = () => offerFile(safeName('.json'), projectJSON(), 'Plik projektu pobrany.');
  $$('[data-po]', m).forEach(b => b.onclick = () => cloudLoad(b.dataset.po));
  $$('[data-pd]', m).forEach(b => b.onclick = () => cloudDelete(b.dataset.pd));
}
const summaryLine = () => `${shapeTxt(S)} mm, l = ${String(S.geom.L).replace('.', ',')} m, ${S.mat.concrete}` + (R && R.checks ? (R.ok ? ' · OK' : ' · niespełnione warunki') : '');
let cloudBusy = false;
async function cloudSave(asNew) {
  if (!Cap.col || cloudBusy) return; cloudBusy = true;
  const ref = (!asNew && cloudId) ? Cap.col.doc(cloudId) : Cap.col.doc();
  const body = JSON.parse(JSON.stringify(Object.assign({ app: 'SlupZB', version: 1, name: S.meta.name || 'bez nazwy', saved: new Date().toISOString(), summary: summaryLine(), state: S }, colsOut())));
  try {
    try { await ref.set(body); } catch (e) { if (e && e.code === 'unavailable') { await new Promise(r => setTimeout(r, 600)); await ref.set(body); } else throw e; }
    cloudId = ref.id; cloudName = body.name; dirty = false; updateTitle(); autosave(); toast('Zapisano na koncie: ' + body.name); renderCloud();
  } catch (e) { const c = e && e.code; toast(c === 'quota_exceeded' ? 'Brak miejsca – usuń niepotrzebne projekty.' : 'Nie udało się zapisać' + (c ? ` (${c})` : '') + '.', 4000); }
  finally { cloudBusy = false; }
}
async function cloudLoad(id) {
  const p = Cap.list.find(x => x.id === id); if (!p) return;
  if (dirty && id !== cloudId && !(await ask('Niezapisane zmiany zostaną utracone. Otworzyć projekt „' + esc(p.name || '') + '”?', 'Otwórz'))) { renderCloud(); return; }
  cloudOpen = false; $('#modal').style.display = 'none'; cloudId = p.id; cloudName = p.name || '';
  applyState(colsIn(p, p.state || {}), '', true); toast('Otwarto: ' + (p.name || 'projekt'));
}
async function cloudDelete(id) {
  const p = Cap.list.find(x => x.id === id); if (!p) return;
  if (await ask(`Usunąć projekt „${esc(p.name || 'bez nazwy')}” z konta? Tej operacji nie można cofnąć.`, 'Usuń', true)) {
    try { await Cap.col.doc(id).delete(); if (id === cloudId) { cloudId = null; cloudName = ''; updateTitle(); autosave(); } toast('Usunięto projekt.'); }
    catch (e) { toast('Nie udało się usunąć projektu' + (e && e.code ? ` (${e.code})` : '') + '.'); }
  }
  openCloud();
}

function about() {
  const m = $('#modal');
  m.innerHTML = `<div class="dlg"><h3>SłupŻB 1.9 – słupy żelbetowe wg Eurokodu 2</h3>
  <p>Wymiarowanie i sprawdzanie słupów żelbetowych wg PN-EN 1992-1-1 (parametry krajowe wg Załącznika Krajowego PL: γ<sub>c</sub> = 1,4, γ<sub>s</sub> = 1,15, α<sub>cc</sub> = 1,0, ⌀<sub>min</sub> = 12 mm), kombinacje wg PN-EN 1990, odporność ogniowa wg PN-EN 1992-1-2 (metoda A).</p>
  <ul>
  <li><b>Przekroje</b> – prostokątne b × h, okrągłe ⌀D, pierścieniowe ⌀D × t (jedna lub dwie warstwy prętów), teowe (T) i kątowe (L); pręty narożne i pośrednie o różnych średnicach, strzemiona dla każdego prostokąta składowego, szpilki z warunku 9.5.3(6); dla T i L nośność w płaszczyźnie z osią obojętną obróconą (drugi moment = 0) i osie główne bezwładności.</li>
  <li><b>Statyka</b> – słup jako pręt o schemacie podparcia w każdej płaszczyźnie (przegub–przegub, wspornik, utwierdzenie–przegub, utwierdzenie–utwierdzenie, utwierdzenie przesuwne); siły N z mimośrodem, momenty końcowe z analizy ramy, siły poziome w głowicy i obciążenie poziome na wysokości; ciężar własny.</li>
  <li><b>Kombinacje</b> – automatycznie (6.10 lub 6.10a/b, każde obciążenie zmienne obecne lub nie, kolejno wiodące, wiatr ±, γ<sub>G,sup</sub>/γ<sub>G,inf</sub>), charakterystyczne i quasi-stałe; albo siły obliczeniowe wprost.</li>
  <li><b>Smukłość i II rząd</b> – długość wyboczeniowa (rys. 5.7, wzory 5.15/5.16), imperfekcje 5.2, λ<sub>lim</sub> (5.13N) z A, B, C, pełzanie efektywne φ<sub>ef</sub> (5.19); metody nominalnej krzywizny (5.8.8), nominalnej sztywności (5.8.7) i ogólna (5.8.6, nieliniowa M–κ, słup modelowy); mimośród minimalny e₀.</li>
  <li><b>Nośność</b> – zgodność odkształceń (parabola-prostokąt lub prostokąt), krzywe interakcji N–M w obu płaszczyznach, zginanie ukośne wg 5.8.9 (5.38a,b i 5.39) oraz kontur M<sub>y</sub>–M<sub>z</sub> metodą włókien; ścinanie 6.2 z wpływem siły ściskającej.</li>
  <li><b>SGU</b> – naprężenia 7.2 i szerokość rys 7.3.4; <b>konstrukcja</b> – rozdz. 9.5 (A<sub>s,min</sub>, A<sub>s,max</sub>, ⌀<sub>min</sub>, strzemiona, rozstaw, strefy zagęszczenia, szpilki), 8.2, zakłady 8.7 i zakotwienia 8.4; <b>pożar</b> – tab. 5.2a i wzór (5.7).</li>
  <li><b>Obciążenia</b> – kafelki rodzajów (siła pionowa z mimośrodem, siła pozioma, rozłożone, trapezowe, trójkątne, moment skupiony, siły z analizy ramy, temperatura), okno z podglądem na żywo, grupy obciążeń (zmienne – jedno oddziaływanie, stałe – osobne źródło γ<sub>G,sup</sub>/γ<sub>G,inf</sub>); obwiednie M, V, N (max/min) i reakcje podporowe.</li>
  <li><b>Strzemiona i szpilki</b> – rodzaj strzemion (obwodowe + szpilki, strzemiona wewnętrzne zamknięte, romb), spirala w słupach okrągłych; układ automatyczny wg 9.5.3(6) albo zadany ręcznie: kliknij pręt – szpilka, dwa pręty – strzemię wewnętrzne, romb; średnica i haki (135°, 90°, 135° + 90°) każdego elementu, długości prostych odcinków haków; ramiona i A<sub>sw</sub> do ścinania z rzeczywistego układu.</li>
  <li><b>Dobór i optymalizacja</b> – zbrojenia (najmniejsza masa stali), przekroju i wszystkiego; zakładka Optymalizacja – wariantowanie wymiarów, klasy betonu i średnic (koszt, masa stali, η, ranking).</li>
  <li><b>Rysunki</b> – widok słupa z osią i kotami wysokościowymi, przekroje z osiami, 2D / 3D (strzemiona i szpilki o rzeczywistym kształcie), wyciągi prętów jak w programach zbrojarskich, zestawienie stali, eksport DXF; raport z pełnym tokiem obliczeń (HTML, .odt, PDF).</li></ul>
  <p>Nowy projekt jest pusty (bez obciążeń i zbrojenia): dodaj obciążenia w zestawieniu po prawej stronie zakładki Dane albo wczytaj przykład; w zakładce Przekrój i zbrojenie program pokaże zbrojenie wymagane.</p>
  <p>Praca z rysunkami: kliknij bok przekroju, naroże, wnętrze (strzemiona), pas otuliny lub wymiar; na wykresach – kursor pokazuje wartości, klik stawia znacznik, prawy przycisk usuwa znaczniki; na schemacie w Danych – opis zbrojenia wymaganego (wybór średnicy), strzałki obciążeń, strefy strzemion; w zakładce Zbrojenie słupa – 2D / 3D, przekrój pod kursorem, strefy strzemion i zakład. Ctrl + kółko – powiększenie rysunku. Przyciski nad zakładkami i „pokaż →” w Podsumowaniu prowadzą do miejsca błędu.</p>
  <p>Skróty: F2 – raport, Ctrl+S – zapisz, Ctrl+O – otwórz, Ctrl+P – drukuj raport.</p>
  <p style="font-size:12px;color:var(--ink3)">Program jest narzędziem pomocniczym. Wyniki wymagają weryfikacji przez osobę z odpowiednimi uprawnieniami budowlanymi.</p>
  <div class="dbtn"><button class="btn pri" id="abClose">Zamknij</button></div></div>`;
  m.style.display = 'flex'; $('#abClose', m).onclick = closeModal;
}

/* -------------------------------------------------------------- start */
function init() {
  let saved = window.__AUTOSAVE || null;
  if (!saved) { try { saved = JSON.parse(localStorage.getItem('slupzb-autosave') || 'null'); } catch (e) { saved = null; } }
  if (saved && saved.state) { try { S = E.normalize(colsIn(saved, saved.state)); filePath = saved.filePath || ''; cloudId = saved.cloudId || null; cloudName = saved.cloudName || ''; } catch (e) { S = E.defaultState(); } }
  if (ART) { $('#bPrint').hidden = true; $('#bSaveAs').hidden = true; $('#bExport').hidden = true; }
  $('#projName').value = S.meta.name || '';
  $('#projName').addEventListener('input', e => { S.meta.name = e.target.value; dirty = true; updateTitle(); autosave(); rendered.report = false; const bt = $(`.btab[data-ctab="${curC}"] span`); if (bt) bt.textContent = S.meta.name.slice(0, 14); });
  $$('.tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.tab));
    renderActive();
  }));
  $$('[data-act]').forEach(b => b.addEventListener('click', () => ({ new: newProject, open: openFile, save: () => saveFile(false), saveas: () => saveFile(true), cloud: openCloud, print: doPrint, exporthtml: exportHTML, about })[b.dataset.act]()));
  document.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (!ART && (e.key === 'F5' || (e.ctrlKey && k === 'r'))) { e.preventDefault(); return; }
    if ($('#modal').style.display === 'flex' && e.key !== 'Escape') return;
    if (e.ctrlKey && k === 's') { e.preventDefault(); saveFile(e.shiftKey); }
    else if (e.ctrlKey && k === 'o') { e.preventDefault(); openFile(); }
    else if (e.ctrlKey && k === 'n' && !ART) { e.preventDefault(); newProject(); }
    else if (e.ctrlKey && k === 'p') { e.preventDefault(); doPrint(); }
    else if (e.key === 'F2') { e.preventDefault(); U.selectTab('report'); }
    else if (e.key === 'Escape') { closeList(); cloudOpen = false; closeModal(); }
  });
  $('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal' && !$('[data-a]', e.currentTarget)) { cloudOpen = false; closeModal(); } });
  let rz = null, lastW = window.innerWidth;
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - lastW) < 40) return; lastW = window.innerWidth; clearTimeout(rz); rz = setTimeout(() => { rendered = {}; renderActive(); }, 150); });
  // przeciągany podział Danych
  const sp = $('#dsplit'); if (sp) { let drag = false; sp.addEventListener('mousedown', e => { drag = true; e.preventDefault(); }); window.addEventListener('mouseup', () => { if (drag) { drag = false; rendered.data = false; renderActive(); } }); window.addEventListener('mousemove', e => { if (!drag) return; const w = $('.datawrap'), r = w.getBoundingClientRect(), f = Math.max(0.3, Math.min(0.75, (e.clientX - r.left) / r.width)); w.style.setProperty('--dsl', (f * 100).toFixed(1) + '%'); }); sp.addEventListener('dblclick', () => { $('.datawrap').style.removeProperty('--dsl'); rendered.data = false; renderActive(); }); }
  nlObs.observe(document.body, { childList: true, subtree: true });
  renderInputs(); recalc(); updateTitle(); initCapabilities();
}
U.setState = s => { S = E.normalize(s); selCombo = null; renderInputs(); recalc(); };
U.getState = () => S;
U.selectTab = t => $(`.tabs button[data-tab="${t}"]`).click();
U.recalc = () => recalc();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
