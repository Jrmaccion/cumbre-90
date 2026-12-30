import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

const S = '2027-01-01';
const mk = (o = {}) => L.newState({ start: S, startWeight: 110, goalWeight: 90, goalDate: L.addYear(S), profile: { sex: 'm', age: 40, height: 180, activity: 1.375 }, ...o });
const active = (s, d) => ['move', 'sleep', 'kitchen'].forEach((h) => L.setHabit(s, d, h, 1));
const day = (n) => L.addDays(S, n);

test('fechas: cambio de hora, bisiesto y suma', () => {
  assert.equal(L.addDays('2027-03-27', 2), '2027-03-29');
  assert.equal(L.diffDays('2027-03-27', '2027-03-29'), 2);
  assert.equal(L.addYear('2028-02-29'), '2029-02-28');
});

test('acepta coma decimal y rechaza texto', () => {
  assert.equal(L.parseNum('104,5'), 104.5);
  assert.ok(Number.isNaN(L.parseNum('')));
  assert.ok(Number.isNaN(L.parseNum('1e3')));
});

test('la tendencia amortigua un pico y tiene en cuenta los huecos', () => {
  const s = mk(); s.weights[day(1)] = 113;
  assert.ok(L.trend(s).at(-1).trend < 110.5);
  const g = mk(); g.weights[day(30)] = 105;
  assert.ok(L.trend(g).at(-1).trend < 105.1);
});

test('los campos llegan exactamente al objetivo y no se pierden al rebotar', () => {
  const s = mk({ startWeight: 103.7 });
  assert.equal(L.camps(s).at(-1).weight, 90);
  s.weights[day(60)] = 100; s.weights[day(120)] = 103;
  assert.ok(L.camps(s)[0].date);
});

test('racha: hoy sin registrar no la rompe', () => {
  const s = mk(); for (let i = 0; i < 3; i++) active(s, day(i));
  assert.equal(L.streak(s, day(3)).cur, 3);
  assert.equal(L.streak(s, day(4)).cur, 0);
});

test('un refugio cubre un día en blanco y se gasta', () => {
  const s = mk(); for (let i = 0; i < 7; i++) active(s, day(i));
  active(s, day(8));
  const r = L.streak(s, day(8));
  assert.deepEqual([r.cur, r.shields, r.covered], [8, 0, [day(7)]]);
});

test('regreso tras un parón', () => {
  const s = mk(); active(s, S); active(s, day(5));
  assert.equal(L.streak(s, day(5)).comeback, true);
});

test('XP: deshacer devuelve al punto de partida', () => {
  const s = mk(); const a = L.summary(s, S).xp;
  L.setHabit(s, S, 'move', 1); assert.equal(L.summary(s, S).xp, a + 10);
  L.setHabit(s, S, 'move', 0); assert.equal(L.summary(s, S).xp, a);
});

test('cambiar un objetivo no reescribe días pasados', () => {
  const s = mk(); L.setHabit(s, S, 'steps', 7000);
  s.habits.find((h) => h.id === 'steps').target = 10000;
  assert.equal(L.dayStats(s, S).done, 1);
});

test('día perfecto y límite de antojos', () => {
  const s = mk(); L.activeHabits(s).forEach((h) => L.setHabit(s, day(1), h.id, h.target));
  assert.equal(L.dayStats(s, day(1)).xp, 60 + 20);
  for (let i = 0; i < 5; i++) L.addCraving(s, day(1));
  assert.equal(L.dayStats(s, day(1)).xp, 80 + 45);
});

test('reto semanal', () => {
  const s = mk(); s.weekly[0] = 'move3';
  for (let i = 0; i < 3; i++) L.setHabit(s, day(i), 'move', 1);
  assert.equal(L.challengeProgress(s, 0).done, true);
  assert.equal(L.weekIndex(s, day(7)), 1);
});

test('ritmo: necesita datos y detecta la bajada', () => {
  const s = mk(); assert.equal(L.pace(s, S), null);
  for (let i = 0; i <= 28; i++) s.weights[day(i)] = 110 - i * 0.07;
  const p = L.pace(s, day(28));
  assert.ok(Math.abs(p.perWeek + 0.49) < 0.001);
  assert.ok(p.eta > day(250) && p.eta < day(320));
});

test('plan: frena objetivos peligrosos', () => {
  const b = { start: S, startWeight: 110, goalWeight: 90, goalDate: L.addYear(S), height: 180, age: 40 };
  assert.equal(L.checkPlan(b).ok, true);
  const fast = L.checkPlan({ ...b, goalDate: day(60) });
  assert.equal(fast.ok, false);
  assert.equal(L.checkPlan({ ...b, goalDate: fast.safeDate }).ok, true);
  assert.equal(L.checkPlan({ ...b, goalWeight: 55 }).ok, false);
  assert.equal(L.checkPlan({ ...b, age: 16 }).ok, false);
  assert.equal(L.checkPlan({ ...b, height: NaN }).ok, false);
});

test('calorías nunca por debajo del mínimo', () => {
  const s = mk({ startWeight: 95, profile: { sex: 'm', age: 85, height: 150, activity: 1.2 }, goalWeight: 60 });
  assert.ok(L.nutrition(s, S).kcal >= 1500);
});

test('llegar a la cumbre desbloquea la insignia', () => {
  const s = mk(); s.weights[day(100)] = 89;
  const r = L.summary(s, day(100));
  assert.equal(r.next, null);
  assert.ok(r.badges.find((b) => b.id === 'summit').got);
});

test('copia: ida y vuelta válida, basura rechazada', () => {
  const s = mk(); active(s, S);
  assert.ok(L.isValidState(JSON.parse(JSON.stringify(s))));
  for (const bad of [null, [], {}, { ...s, weights: { [S]: '<b>' } }, { ...s, habits: [] }]) assert.equal(L.isValidState(bad), false);
});
