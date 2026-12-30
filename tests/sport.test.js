import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { menuTargets } from '../js/menu.js';
import { buildReport, encode, decode, analyse } from '../js/report.js';

const MON = '2027-01-04', TUE = '2027-01-05', it = (n, kcal, p) => ({ n, q: 100, u: 'g', kcal, p });
const MENU = { modes: [{ meals: [{ slot: 2, dishes: [{ name: 'Tofu', items: [it('Tofu', 1000, 60)] }] }, { slot: 4, dishes: [{ name: 'Sopa', items: [it('Sopa', 900, 40)] }] }] }] };
const mk = () => { const s = L.newState({ start: MON, startWeight: 115, goalWeight: 95, goalDate: L.addYear(MON), profile: { height: 185, age: 40, sex: 'm', activity: 1.55 } }); L.setSport(s, { name: 'Remo', kcal: 300, week: [0, 2] }, MON); return s; };

test('días fijos, excepciones y días anteriores', () => {
  const s = mk(); assert.deepEqual([MON, TUE, '2027-01-06', '2027-01-03'].map((d) => L.sportOn(s, d)), [true, false, true, false]);
  L.setSportDay(s, MON, false); L.setSportDay(s, TUE, true); assert.deepEqual([MON, TUE].map((d) => L.sportOn(s, d)), [false, true]);
  L.setSport(s, { name: 'Remo', kcal: 200, week: [] }, '2027-02-01'); assert.equal(s.sport.since, MON); assert.equal(L.sportOn(s, TUE), true);
});

test('el extra solo se suma con menú y en día de deporte', () => {
  const s = mk(), base = L.nutrition(s, TUE).kcal; assert.equal(L.nutrition(s, MON).kcal, base);
  const slow = (x) => L.menuForecast(x, MON)[0].perWeek; L.setMenu(s, MENU, MON); const t = menuTargets(s.menu, 2).kcal;
  assert.equal(L.nutrition(s, MON).kcal, t + 300); assert.equal(L.nutrition(s, TUE).kcal, t);
  const a = slow(s); s.sport = null; assert.ok(Math.abs(a - slow(s) - (600 / 7) * 7 / 7700) < 1e-9);
});

test('ganar y perder puntúan igual, y deshacer respeta lo marcado a mano', () => {
  const xp = ['g', 'p', 'j'].map((r) => { const s = mk(); L.playSport(s, MON, r); return L.dayStats(s, MON).xp; }); assert.equal(new Set(xp).size, 1); assert.ok(xp[0] > 0);
  const s = mk(), before = L.dayStats(s, MON).xp; L.playSport(s, MON, 'g'); L.playSport(s, MON, 'p'); assert.deepEqual(L.sportSummary(s), { played: 1, won: 0, lost: 1 }); L.undoSport(s, MON); assert.equal(L.dayStats(s, MON).xp, before);
  L.setHabit(s, MON, 'move', 1); L.playSport(s, MON, 'g'); L.setSportDay(s, MON, false); assert.equal(s.days[MON].h.move[0], 1); assert.equal(L.sportSummary(s).played, 0);
});

test('viaja en el informe y los datos antiguos valen', async () => {
  const s = mk(); L.setMenu(s, MENU, MON); L.playSport(s, MON, 'g'); L.addMeal(s, MON, { name: 'Tofu', kcal: 900 }).sp = 'a';
  const r = await decode(await encode(buildReport(s, '2027-01-10', '2027-01-12'))); assert.equal(r.s, 'Remo'); assert.equal(analyse(r).sport, 1); assert.equal(r.o[0], 1900 + Math.round(600 / 7));
  assert.equal(buildReport(s, '2027-01-10', '2027-01-12', { habits: false }).s, undefined);
  const id = s.meals[MON][0].id; L.updateMeal(s, MON, id, { name: 'Tofu', kcal: 800 }); assert.equal(s.meals[MON][0].sp, 'a');
  const o = JSON.parse(JSON.stringify(s)); assert.ok(L.isValidState(o)); delete o.sport; delete o.sportDays; assert.ok(L.isValidState(L.upgrade(o)));
});
