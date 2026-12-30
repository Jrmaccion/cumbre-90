import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { cleanMenu, dayPlan, dishTotals, firstOff, omitted, shopping, amount, recipes, blockOf, menuTargets, menuHabits } from '../js/menu.js';
import { buildReport, encode, decode, analyse, findings } from '../js/report.js';

// Menú inventado para las pruebas.
const it = (n, q, u, kcal, p, v = 0, g = '') => ({ n, q, u, kcal, p, v, g });
const RAW = { name: 'Prueba', days: ['A', 'B', 'A', 'B', 'A', 'B', 'A'], mode: 3, modes: [
  { meals: [{ slot: 2, week: [0, 1, 0, 1, 0, 1, 0], dishes: [{ name: 'Guiso', items: [it('Judías', 400, 'g', 500, 30), it('Pera', 1, 'ración', 80, 1, 1)] }, { name: 'Tofu', items: [it('Tofu', 300, 'g', 400, 40), it('Pera', 1, 'ración', 80, 1, 1)] }] }, { slot: 4, week: [0, 0, 0, 0, 0, 0, 0], dishes: [{ name: 'Sopa', items: [it('Caldo', 500, 'ml', 300, 25, 1)] }] }] },
  { meals: [{ slot: 0, dishes: [{ name: 'Gachas', items: [it('Avena', 50, 'g', 190, 7), it('Kéfir', 200, 'ml', 120, 7, 0, 'a'), it('Yogur', 1, 'ud', 100, 9, 0, 'a')] }] }, { slot: 2, week: [0, 1, 0, 1, 0, 1, 0], dishes: [{ name: 'Guiso', items: [it('Judías', 200, 'g', 250, 22)] }, { name: 'Tofu', items: [it('Tofu', 150, 'g', 200, 20), it('Pera', 1, 'ración', 80, 1, 1)] }] }, { slot: 4, dishes: [{ name: 'Sopa', items: [it('Caldo', 250, 'ml', 150, 21, 1)] }] }] },
] };
const MON = '2027-01-04', mk = () => { const s = L.newState({ start: MON, startWeight: 110, goalWeight: 90, goalDate: L.addYear(MON), profile: { height: 180, age: 40 } }); L.setMenu(s, RAW, MON); return s; };

test('limpia el menú y rechaza lo que no lo es', () => {
  for (const x of [null, {}, [], 'x', { modes: [{ meals: [] }] }, { modes: [{ meals: [{ slot: 9, dishes: [{ name: 'a', items: [it('b', 1, 'g', 1, 1)] }] }] }] }]) assert.equal(cleanMenu(x), null);
  const m = cleanMenu({ modes: [{ meals: [{ slot: 2, week: [7, 'x'], dishes: [{ name: '¡Ñam <b>!', items: [{ n: 'Pan', q: -4, kcal: 1e9, p: 'z', v: 99 }] }] }] }] });
  assert.equal(m.modes[0].meals[0].dishes[0].id, 'nam-b'); assert.deepEqual(m.modes[0].meals[0].week, [0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(m.modes[0].meals[0].dishes[0].items[0], { n: 'Pan', q: 0, u: '', t: '', kcal: 2500, p: 0, v: 5, g: '' }); assert.deepEqual(cleanMenu(cleanMenu(RAW)), cleanMenu(RAW));
});

test('rotación, raciones por número de comidas y «uno u otro»', () => {
  const m = cleanMenu(RAW); assert.deepEqual(m.modes.map((x) => x.n), [2, 3]);
  assert.deepEqual(dayPlan(m, 3, '2027-01-05').map((x) => x.dish.name), ['Gachas', 'Tofu', 'Sopa']); assert.equal(dayPlan(m, 2, MON)[0].dish.items[0].q, 400);
  const g = dayPlan(m, 3, MON)[0].dish; assert.deepEqual(firstOff(g), [2]); assert.equal(dishTotals(g).kcal, 310); assert.equal(dishTotals(g, [1]).kcal, 290);
  assert.deepEqual(omitted(g, [1]), []); assert.deepEqual(omitted(g, [0, 1, 2]), ['Avena', 'Kéfir']);
  assert.equal(menuTargets(m, 2).kcal, 850); assert.deepEqual(menuHabits(m, 2, 20), { protein: 2, veg: 2 });
});

test('la compra suma la rotación y descuenta lo comido', () => {
  const m = cleanMenu(RAW), dates = Array.from({ length: 7 }, (_, i) => L.addDays(MON, i)), by = (l, n) => l.find((x) => x.name === n);
  const l = shopping(m, () => ({ n: 2 }), dates); assert.equal(amount(by(l, 'Judías')), '1,6 kg'); assert.equal(amount(by(l, 'Caldo')), '3,5 l'); assert.equal(amount(by(l, 'Pera')), '7 raciones');
  assert.equal(by(shopping(m, () => ({ n: 2 }), dates, (d, s) => d === MON && s === 2), 'Judías').q, 1200); assert.equal(by(shopping(m, () => ({ n: 3 }), dates), 'Kéfir o Yogur').q, 7);
});

test('comer del menú rellena misiones, premia por igual cualquier reparto y se deshace', () => {
  for (const n of [2, 3]) {
    const s = mk(); L.setMode(s, MON, n); const plan = dayPlan(s.menu, n, MON);
    plan.forEach((p, i) => { assert.equal(L.dayStats(s, MON).menu, false); L.eatDish(s, MON, p.slot, p.dish.id, i ? {} : { detail: 'con <b>' }); });
    assert.equal(L.dayStats(s, MON).menu, true); assert.equal(s.meals[MON].length, n); assert.ok(L.isValidState(L.upgrade(JSON.parse(JSON.stringify(s)))));
    L.removeMeal(s, MON, s.meals[MON][0].id); assert.equal(L.dayStats(s, MON).menu, false);
  }
  const s = mk(); L.setMode(s, MON, 2); for (const p of dayPlan(s.menu, 2, MON)) L.eatDish(s, MON, p.slot, p.dish.id);
  assert.deepEqual(s.days[MON].h.protein, [2, 2], 'con dos comidas la misión de proteína se puede cumplir'); L.setMode(s, MON, 3); assert.equal(s.days[MON].h.protein[1], 2);
  assert.equal(L.eatDish(s, MON, 4, 'no-existe'), null);
});

test('la orientación sale del menú y corregir una comida no la saca de él', () => {
  const s = mk(); assert.equal(L.nutrition(s, MON).kcal, menuTargets(s.menu, 3).kcal);
  const m = L.eatDish(s, MON, 0, 'gachas', { off: [0, 2], oil: true }); assert.equal(m.kcal, 120 + L.OIL); assert.deepEqual(m.mo, ['Avena']);
  L.updateMeal(s, MON, m.id, { name: 'Gachas', kcal: 300 }); assert.equal(s.meals[MON][0].mn, 'gachas'); assert.deepEqual(s.meals[MON][0].mo, ['Avena']);
  L.setMenu(s, null, MON); assert.ok(!L.nutrition(s, MON).menu); assert.equal(s.meals[MON].length, 1); assert.equal(L.modeOf(s, MON), null);
});

test('recetario e informe con seguimiento del menú', async () => {
  const s = mk(); for (let i = 0; i < 3; i++) { const d = L.addDays(MON, i); L.eatDish(s, d, 0, 'gachas', { off: [0, 2] }); L.eatDish(s, d, 4, 'sopa'); }
  L.addMeal(s, MON, { name: 'Pizza', kcal: 900 }).slot = 2;
  const g = recipes(s.menu, s.meals).find((x) => x.id === 'gachas'); assert.deepEqual([g.n, g.stars, g.next], [3, 2, 7]);
  const r = await decode(await encode(buildReport(s, '2027-01-10', '2027-01-12'))), a = analyse(r);
  assert.deepEqual(a.plan, { of: 9, done: 6 }); assert.equal(r.b, 1); assert.deepEqual(r.z, [['Avena', 3]]); assert.equal(r.d[0].m[0][5], 2);
  assert.ok(findings(r, a).some((x) => x.text.includes('Avena (3)')));
});

test('los datos de antes del menú siguen valiendo', () => {
  const s = JSON.parse(JSON.stringify(L.newState({ start: MON, startWeight: 110, goalWeight: 90, goalDate: L.addYear(MON) }))); for (const k of ['menu', 'menuDays', 'pantry']) delete s[k];
  assert.ok(L.isValidState(L.upgrade(s))); assert.equal(L.dayStats(s, MON).menu, false);
});

test('la carne medida en vasos no se compra por litros', () => {
  const m = cleanMenu({ modes: [{ meals: [{ slot: 0, dishes: [{ name: 'Wok', items: [{ ...it('Seitán', 1, 'vaso', 130, 25), t: '200 ml' }] }] }] }] });
  const [e] = shopping(m, () => ({ n: 1 }), [MON, '2027-01-05']); assert.equal(amount(e), '2 vasos'); assert.equal(e.note, '200 ml');
});

test('cada comida se elige por separado, la compra lo sigue y cambiar de menú lo limpia', () => {
  const s = mk(), TUE = '2027-01-05'; L.pick(s, MON, 2, 'tofu');
  assert.deepEqual(dayPlan(s.menu, 3, MON, s.picks[MON]).map((x) => x.dish.id), ['gachas', 'tofu', 'sopa']); assert.equal(dayPlan(s.menu, 3, MON, { 2: 'no-existe' })[1].dish.id, 'guiso');
  L.setMode(s, TUE, 2, true); assert.equal(s.menu.mode, 3); assert.equal(L.modeOf(s, TUE), 2);
  const l = shopping(s.menu, (d) => ({ n: L.modeOf(s, d), picks: s.picks[d] }), [MON, TUE]); assert.equal(l.find((x) => x.name === 'Tofu').q, 450); assert.ok(!l.some((x) => x.name === 'Judías'));
  assert.equal(blockOf(s.menu, 3, 2, 'guiso'), 'A'); assert.equal(blockOf(s.menu, 3, 2, 'tofu'), 'B'); assert.equal(blockOf(s.menu, 3, 0, 'gachas'), '');
  assert.ok(L.isValidState(JSON.parse(JSON.stringify(s)))); L.setMenu(s, RAW, MON); assert.deepEqual([s.picks, s.menuDays], [{}, {}]);
});

test('la previsión depende del menú, avisa si va rápido y calla sin datos', () => {
  const s = mk(), f = L.menuForecast(s, MON); assert.deepEqual(f.map((x) => x.n), [2, 3]); assert.ok(f.every((x) => x.fast && x.eta));
  const big = structuredClone(RAW); big.modes = [big.modes[0]]; big.modes[0].meals.forEach((m) => m.dishes.forEach((d) => d.items.forEach((i) => { i.kcal *= 2.3; }))); L.setMenu(s, big, MON);
  const [x] = L.menuForecast(s, MON); assert.ok(!x.fast && x.perWeek < 0 && x.perWeek > -1); assert.equal(x.inTime, x.eta != null && x.eta <= s.goalDate);
  s.profile = {}; assert.equal(L.menuForecast(s, MON), null);
});
