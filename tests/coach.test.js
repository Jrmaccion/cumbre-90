import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { ideasFor, QUESTS, PLANS, say } from '../js/coach.js';
import { buildReport, encode, decode, analyse } from '../js/report.js';

const MON = '2027-01-04', it = (n, kcal, p) => ({ n, q: 100, u: 'g', kcal, p });
const meal = (slot, n) => ({ slot, dishes: [{ name: n, items: [it(n, 500, 30)] }] });
const mk = () => { const s = L.newState({ start: MON, startWeight: 115, goalWeight: 95, goalDate: L.addYear(MON), profile: { height: 185, age: 40, sex: 'm', activity: 1.55 } });
  L.setMenu(s, { modes: [{ meals: [meal(1, 'Yogur'), meal(2, 'Tofu'), meal(4, 'Sopa')] }] }, MON); return s; };
const eat = (s, d, slot) => { const m = L.addMeal(s, d, { name: 'x', kcal: 100 }); m.slot = slot; m.mn = 1; return m; };

test('comer fuera es comodín tres veces por semana natural', () => {
  const s = mk();
  for (let i = 0; i < 4; i++) { const d = L.addDays(MON, i); eat(s, d, 1); eat(s, d, 2); L.eatOut(s, d, 4, { name: 'Fuera', kcal: 800 }); assert.equal(L.menuDone(s, d), i < 3, d); }
  assert.equal(L.outsUsed(s, L.addDays(MON, 6)), 4); assert.equal(L.outsUsed(s, L.addDays(MON, 7)), 0);
});

test('mover el tentempié conserva los platos elegidos desde hoy', () => {
  const s = mk(), next = L.addDays(MON, 1); s.picks[MON] = { 1: 'a' }; s.picks[next] = { 1: 'b' };
  L.moveSnack(s, 1, next); assert.deepEqual(s.menu.modes[0].meals.map((x) => x.slot), [2, 3, 4]); assert.deepEqual(s.picks, { [MON]: { 1: 'a' }, [next]: { 3: 'b' } });
  L.moveSnack(s, 3, next); assert.deepEqual(s.menu.modes[0].meals.map((x) => x.slot), [1, 2, 4]);
});

test('retos: cinco cenas dan monedas una vez y los entrantes no cuentan', () => {
  const s = mk(), end = L.addDays(MON, 6), g = () => L.weekGoals(s, 0).find((x) => x.id === 'cenas');
  const h = L.addMeal(s, end, { name: 'Caldo', kcal: 30 }); h.sp = 'h'; h.slot = 4; assert.equal(g().have, 0);
  for (let i = 0; i < 4; i++) eat(s, L.addDays(MON, i), 4); const before = L.summary(s, end).coins; assert.equal(g().got, false);
  eat(s, L.addDays(MON, 4), 4); assert.equal(g().got, true); assert.equal(L.summary(s, end).coins, before + L.COINS.reto);
});

test('aventuras con tope de puntos y descanso por molestias sin castigo', () => {
  const s = mk(), xp = () => L.dayStats(s, MON).xp, a = xp(); for (const q of ['paseo', 'cajon', 'lee']) L.addQuest(s, MON, q);
  assert.equal(xp(), a + 2 * L.XP.quest);
  L.setSport(s, { name: 'Remo', kcal: 300, week: [0] }, MON); const b = xp(); L.restDay(s, MON); assert.equal(L.sportOn(s, MON), false); assert.ok(xp() > b);
  L.undoSport(s, MON); assert.equal(xp(), b); assert.equal(L.sportOn(s, MON), true);
});

test('las comidas fuera viajan en el informe y la copia antigua vale', async () => {
  const s = mk(); L.eatOut(s, MON, 4, { name: 'Fuera', kcal: 800 }); s.likes.x = 1; L.addQuest(s, MON, 'lee');
  const id = s.meals[MON][0].id; L.updateMeal(s, MON, id, { name: 'Pizza', kcal: 900 }); assert.equal(s.meals[MON][0].out, 1);
  assert.equal(analyse(await decode(await encode(buildReport(s, '2027-01-10', '2027-01-12')))).out, 1);
  const o = JSON.parse(JSON.stringify(s)); assert.ok(L.isValidState(o)); delete o.likes; delete o.quests; assert.ok(L.isValidState(L.upgrade(o)));
});

test('ideas sin nada hervido, y textos sin repetir', () => {
  const x = ideasFor([it('Verdura', 1, 1), it('Pollo', 1, 1)]); assert.equal(x.length, 6); assert.ok(x.every((t) => !/hervid/i.test(t))); assert.deepEqual(ideasFor([it('Agua', 0, 0)]), []);
  assert.equal(new Set(QUESTS.map((q) => q[0])).size, QUESTS.length); assert.equal(new Set(PLANS.map((p) => p[0])).size, PLANS.length); assert.equal(say('sleep', MON), say('sleep', MON));
});
