import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import * as C from '../js/court.js';

const D = '2027-01-04', D2 = '2027-01-05', mk = () => { const s = L.newState({ start: D, startWeight: 115, goalWeight: 95, goalDate: L.addYear(D), profile: { height: 185, age: 40, sex: 'm', activity: 1.55 } }); s.game.since = D; return s; };
const eat = (s, d, slot, kcal = 100) => { L.addMeal(s, d, { name: 'x', kcal }).slot = slot; };

test('una partida por momento apuntado, sin premiar la cantidad', () => {
  const s = mk(); assert.equal(L.gamesLeft(s, D), 0); eat(s, D, 2, 1500); assert.equal(L.gamesLeft(s, D), 1); eat(s, D, 2); eat(s, D, 5); assert.equal(L.gamesLeft(s, D), 1);
  eat(s, D, 4); L.startGame(s, D); assert.equal(L.gamesLeft(s, D), 1); assert.equal(L.gamesLeft(s, D2), 1);
});
test('se guardan hasta 5 y con el cupo lleno se sigue ganando', () => {
  const s = mk(); for (const d of [D, D2]) for (let i = 0; i < 5; i++) eat(s, d, i); const d3 = L.addDays(D2, 1); assert.equal(L.gamesLeft(s, d3), 5);
  for (let i = 0; i < 5; i++) L.startGame(s, d3); assert.equal(L.gamesLeft(s, d3), 0); eat(s, d3, 0); assert.equal(L.gamesLeft(s, d3), 1);
});
test('jugar no toca el progreso, y las copias antiguas valen', () => {
  const s = mk(); eat(s, D, 2); const pick = () => { const m = L.summary(s, D); return [m.xp, m.coins, m.streak.cur, m.activeDays]; }, a = pick(); L.startGame(s, D); assert.deepEqual(L.endGame(s, 900), { best: 900, record: true }); assert.deepEqual(L.endGame(s, 500), { best: 900, record: false }); assert.deepEqual(pick(), a);
  const o = JSON.parse(JSON.stringify(s)); assert.ok(L.isValidState(o)); o.game.used.x = 1; assert.ok(!L.isValidState(o)); delete o.game; assert.ok(L.isValidState(L.upgrade(o)));
});
test('la bola no se escapa, no se atasca y el partido siempre acaba', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, g = C.newGame(560); let steps = 0, off = 0, quiet = 0, worst = 0;
    while (!g.over && steps++ < 60000) {
      if (!g.live) C.serve(g); const e = C.step(g, 1 / 60); if (e.some((x) => x.k === 'pad')) off = (rnd() - 0.5) * 80; C.move(g, g.ball.x + off);
      quiet = e.length ? 0 : quiet + 1; worst = Math.max(worst, quiet);
      assert.ok(g.ball.x >= C.R - 1e-6 && g.ball.x <= C.W - C.R + 1e-6 && g.ball.y >= C.R - 1e-6); assert.ok(Math.hypot(g.ball.vx, g.ball.vy) <= 541);
    }
    assert.ok(g.over && g.score > 500 && g.round >= 2, `${seed}: ${g.score}`); assert.ok(worst < 60 * 8, `atascada ${worst}`);
  }
});
test('sin mover la pala se pierden las tres bolas', () => { const g = C.newGame(560); let n = 0; while (!g.over && n++ < 30000) { C.move(g, 46); if (!g.live) C.serve(g); C.move(g, g.ball.x > 180 ? 46 : 314); C.step(g, 1 / 60); } assert.equal(g.balls, 0); });
