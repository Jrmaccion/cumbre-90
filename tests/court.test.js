import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import * as D from '../js/duel.js';

const A = '2027-01-04', D2 = '2027-01-05', mk = () => { const s = L.newState({ start: A, startWeight: 115, goalWeight: 95, goalDate: L.addYear(A), profile: { height: 185, age: 40, sex: 'm', activity: 1.55 } }); s.game.since = A; return s; };
const eat = (s, d, slot, kcal = 100) => { L.addMeal(s, d, { name: 'x', kcal }).slot = slot; };
const IDS = D.RIVALS.map((r) => r.id);

test('una partida por momento apuntado, sin premiar la cantidad', () => {
  const s = mk(); assert.equal(L.gamesLeft(s, A), 0); eat(s, A, 2, 1500); assert.equal(L.gamesLeft(s, A), 1); eat(s, A, 2); eat(s, A, 5); assert.equal(L.gamesLeft(s, A), 1);
  eat(s, A, 4); L.startGame(s, A); assert.equal(L.gamesLeft(s, A), 1); assert.equal(L.gamesLeft(s, D2), 1);
});
test('se guardan hasta 5 y con el cupo lleno se sigue ganando', () => {
  const s = mk(); for (const d of [A, D2]) for (let i = 0; i < 5; i++) eat(s, d, i); const d3 = L.addDays(D2, 1); assert.equal(L.gamesLeft(s, d3), 5);
  for (let i = 0; i < 5; i++) L.startGame(s, d3); assert.equal(L.gamesLeft(s, d3), 0); eat(s, d3, 0); assert.equal(L.gamesLeft(s, d3), 1);
});
test('jugar no toca el progreso, y las copias antiguas valen', () => {
  const s = mk(); eat(s, A, 2); const pick = () => { const m = L.summary(s, A); return [m.xp, m.coins, m.streak.cur, m.activeDays]; }, a = pick(); L.startGame(s, A); L.endDuel(s, IDS, 'golem', true, 2); assert.deepEqual(pick(), a);
  const o = JSON.parse(JSON.stringify(s)); assert.ok(L.isValidState(o)); o.game.used.x = 1; assert.ok(!L.isValidState(o)); delete o.game; assert.ok(L.isValidState(L.upgrade(o)));
});
test('la escalera se abre ganando y guarda las mejores estrellas', () => {
  const s = mk(), open = () => L.ladder(s, IDS).filter((x) => x.open).length; assert.equal(open(), 1);
  assert.equal(L.endDuel(s, IDS, 'golem', false, 0).opened, false); assert.equal(open(), 1); assert.equal(L.endDuel(s, IDS, 'golem', true, 3).opened, true); assert.equal(open(), 2);
  assert.equal(L.endDuel(s, IDS, 'golem', true, 1).opened, false); assert.equal(s.game.stars.golem, 3); for (const id of IDS) L.endDuel(s, IDS, id, true, 1); assert.equal(open(), IDS.length);
  const o = JSON.parse(JSON.stringify(s)); assert.ok(L.isValidState(o)); delete o.game.stars; assert.ok(L.isValidState(L.upgrade(o))); o.game.stars.golem = 9; assert.ok(!L.isValidState(o));
});
test('lo que comes prepara los golpes, hoy y ayer', () => {
  const s = mk(); assert.deepEqual(L.powersReady(s, A), ['fire']); L.addMeal(s, A, { name: 'Merluza con ensalada', kcal: 400 }); assert.deepEqual(L.powersReady(s, D2), ['fire', 'v', 'p']); assert.deepEqual(L.powersReady(s, L.addDays(D2, 1)), ['fire']);
});
// Jugador automático: volea y, con la pala cargada, espera al cristal.
function duel(rival, power, seed, bot = true) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, g = D.newDuel({ rival, power, rnd }), seen = new Set(); let n = 0;
  while (g.state !== 'over' && n++ < 60 * 400) {
    const b = g.ball, pass = b.vy > 0 && !b.wall && b.kind !== 'red' && g.charge >= D.CHARGE && b.y > D.lineY(g) - 150; if (bot) D.move(g, pass ? b.x + (b.x > 180 ? -1 : 1) * 70 : b.x + Math.sin(n / 50) * 30); else D.move(g, 0);
    for (const e of D.step(g, 1 / 60)) seen.add(e.k); assert.ok(b.x >= D.R - 1e-6 && b.x <= D.W - D.R + 1e-6 && b.y > 0 && b.y < g.h, `${rival} ${power}: ${b.x},${b.y}`); assert.ok(Math.abs(g.push) <= D.GOAL);
  }
  assert.equal(g.state, 'over', `${rival} ${power} no acaba`); return { g, seen };
}
test('todos los rivales y golpes: la bola no se escapa y el duelo acaba', () => {
  for (const r of D.RIVALS) for (const p of D.POWERS) for (const seed of [3, 77]) { const { g, seen } = duel(r.id, p.id, seed); assert.ok(seen.has('power') && seen.has('point')); assert.ok(g.win ? D.stars(g) >= 1 : D.stars(g) === 0); }
});
test('sin jugar se pierde, y hay estrella por cada mérito', () => { const { g } = duel('golem', 'fire', 5, false); assert.equal(g.win, false); assert.equal(D.stars({ win: true, glass: 3, low: 0 }), 3); assert.equal(D.stars({ win: true, glass: 0, low: -2 }), 1); });
test('el especial solo sale del cristal y con carga; la roja no se deja pasar', () => {
  const set = (o) => { const g = D.newDuel({ rnd: () => 0.5 }); g.state = 'live'; Object.assign(g.ball, { x: 180, y: 400, vx: 0, vy: 330, kind: 'n' }, o); return g; }, run = (g, away) => { const out = []; for (let i = 0; i < 200 && !out.some((e) => ['hit', 'power', 'point'].includes(e.k)); i++) { D.move(g, g.ball.wall || !away ? g.ball.x : 60); out.push(...D.step(g, 1 / 120)); } return out.at(-1).k; };
  const a = set(); assert.equal(run(a), 'hit'); assert.equal(a.charge, 1); const b = set(); assert.equal(run(b, true), 'hit'); assert.equal(b.charge, 0); const c = set(); c.charge = 2; assert.equal(run(c, true), 'power'); assert.equal(c.charge, 0); const d = set({ kind: 'red' }); d.charge = 2; assert.equal(run(d, true), 'point'); assert.equal(d.push, -1);
});
