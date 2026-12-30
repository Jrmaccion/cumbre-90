import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { buildReport } from '../js/report.js';

const MON = '2027-01-04', TUE = '2027-01-05', WED = '2027-01-06';
const mk = () => { const s = L.newState({ start: MON, startWeight: 115, goalWeight: 95, goalDate: L.addYear(MON), profile: { height: 185, age: 40, sex: 'm', activity: 1.55 } }); L.setSport(s, { name: 'Remo', kcal: 300, week: [0] }, MON); return s; };

test('un partido convierte el día en día de deporte y no se duplica', () => {
  const s = mk(); L.setSportDay(s, TUE, false); assert.equal(L.sportOn(s, TUE), false);
  const g = L.saveMatch(s, { date: TUE, time: '19:30', rival: 'Los Otros' }); assert.equal(L.sportOn(s, TUE), true); assert.equal(L.sportOn(s, MON), true); assert.equal(L.sportOn(s, WED), false);
  assert.equal(L.saveMatch(s, { date: TUE }), null); assert.equal(s.league.length, 1);
  L.saveMatch(s, { id: g.id, date: WED }); assert.equal(L.matchOn(s, TUE), null); assert.equal(L.matchOn(s, WED).boss, g.boss); assert.equal(L.nextMatch(s, MON).date, WED); assert.equal(L.nextMatch(s, '2027-01-07'), null);
});

test('las bestias no se repiten hasta agotarlas y quedan por fecha', () => {
  const s = mk(); for (let i = 9; i > 0; i--) L.saveMatch(s, { date: L.addDays(MON, i) });
  assert.equal(new Set(s.league.map((g) => g.boss)).size, L.BOSSES.length); assert.deepEqual(s.league.map((g) => g.date), s.league.map((g) => g.date).toSorted());
});

test('prepararse quita vida; el horario decide qué comida cuenta', () => {
  const s = mk(); L.saveMatch(s, { date: TUE, time: '19:30' }); assert.equal(L.duel(s, MON), null); assert.equal(L.duel(s, TUE).hp, 100);
  L.setHabit(s, TUE, 'sleep', 1); const a = L.addMeal(s, TUE, { name: 'x', kcal: 500 }); a.slot = 4; assert.equal(L.duel(s, TUE).hp, 80);
  a.slot = 2; assert.equal(L.duel(s, TUE).hp, 60); L.addMeal(s, TUE, { name: 'y', kcal: 100 }).sp = 'a'; assert.equal(L.duel(s, TUE).hp, 40);
  L.matchOn(s, TUE).time = '10:00'; assert.equal(L.duel(s, TUE).hp, 60); L.playSport(s, TUE, 'p'); assert.equal(L.duel(s, TUE).hp, 1); L.playSport(s, TUE, 'g'); assert.equal(L.duel(s, TUE).hp, 0);
});

test('ganar o perder da lo mismo, deshacer lo devuelve y las molestias no dan trofeo', () => {
  const r = ['g', 'p', 'j'].map((x) => { const s = mk(); L.saveMatch(s, { date: TUE }); const a = L.summary(s, WED); L.playSport(s, TUE, x); const b = L.summary(s, WED); L.undoSport(s, TUE); const c = L.summary(s, WED); assert.deepEqual([c.xp, c.coins], [a.xp, a.coins]); return `${b.xp - a.xp},${b.coins - a.coins}`; });
  assert.equal(new Set(r).size, 1); assert.equal(r[0], `${L.XP.boss + L.XP.habit},${L.COINS.boss}`);
  const s = mk(); L.saveMatch(s, { date: TUE }); L.restDay(s, TUE); assert.equal(L.trophies(s).length, 0); assert.equal(L.sportOn(s, TUE), false);
});

test('el rival no sale en el informe, y copias antiguas o rotas', () => {
  const s = mk(); L.saveMatch(s, { date: TUE, rival: 'Zutano' }); L.playSport(s, TUE, 'g'); assert.ok(!JSON.stringify(buildReport(s, '2027-01-10', '2027-01-12')).includes('Zutano'));
  const c = () => JSON.parse(JSON.stringify(s)); assert.ok(L.isValidState(c())); const o = c(); delete o.league; assert.ok(L.isValidState(L.upgrade(o)));
  for (const bad of [{ boss: 99 }, { time: '<b>' }, { date: 'x' }, { id: '"' }]) { const x = c(); Object.assign(x.league[0], bad); assert.ok(!L.isValidState(x)); }
  L.setSport(s, null); assert.equal(L.sportOn(s, '2027-02-01'), false); assert.equal(L.duel(s, TUE), null);
});
