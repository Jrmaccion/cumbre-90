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
// Jugador automático: err es su error de ritmo en segundos.
function duel(rival, power, seed, err = 0.04, bot = true) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, g = D.newDuel({ rival, power, rnd }), seen = new Set(); let n = 0, last = null, when = 0;
  while (g.state !== 'over' && n++ < 60 * 500) {
    const s = g.shot, ev = []; if (bot && s && s !== last) { last = s; when = (s.a ?? s.b) + (rnd() * 2 - 1) * err; } if (bot && s && s.t >= when) { when = 99; ev.push(...D.swing(g, g.foe.x > 0 ? -1 : 1)); }
    ev.push(...D.step(g, 1 / 60)); for (const e of ev) { seen.add(e.k); if (e.kind) seen.add(e.kind); } const b = g.ball; if (!b.out) assert.ok(Math.abs(b.x) <= 1 && b.z >= 0 && b.z <= 1 && b.y >= 0 && b.y < 2, `${rival} ${power}: ${b.x},${b.y},${b.z}`); assert.ok(Math.abs(g.push) <= D.GOAL && Math.abs(g.me.x) < 1.3 && Math.abs(g.foe.x) < 1.6);
  }
  assert.equal(g.state, 'over', `${rival} ${power} no acaba`); return { g, seen };
}
test('todos los rivales y golpes: la bola no se escapa y el duelo acaba', () => {
  const all = new Set(); for (const r of D.RIVALS) for (const p of D.POWERS) for (const seed of [3, 77]) { const { g, seen } = duel(r.id, p.id, seed); seen.forEach((x) => all.add(x)); assert.ok(seen.has('point')); assert.ok(g.win ? D.stars(g) >= 1 : D.stars(g) === 0); }
  for (const k of ['power', 'lob', 'out', 'wall', 'floor', 'hit']) assert.ok(all.has(k), k);
});
test('sin jugar se pierde, y hay estrella por cada mérito', () => { const { g } = duel('golem', 'fire', 5, 0, false); assert.equal(g.win, false); assert.equal(D.stars({ win: true, feats: D.FEATS, low: 0 }), 3); assert.equal(D.stars({ win: true, feats: 0, low: -2 }), 1); });
test('siempre hay tiempo para reaccionar y para el cristal', () => {
  for (const r of D.RIVALS) for (const seed of [9, 21]) { let q = seed; const g = D.newDuel({ rival: r.id, rnd: () => (q = (q * 16807) % 2147483647) / 2147483647 }); let last = null, n = 0; while (g.state !== 'over' && n++ < 20000) { D.step(g, 1 / 60); const s = g.shot; if (s && s !== last) { last = s; assert.ok((s.a ?? s.b) > 0.45, `${r.id}: ${s.a ?? s.b}`); assert.equal(s.b == null, s.red); assert.equal(s.a == null, s.lob); if (s.b != null) assert.ok(s.end - s.b > 0.1); if (s.a != null && s.b != null) assert.ok(s.b - s.a > 0.3); } if (s && s.t >= (s.a ?? s.b)) D.swing(g, Math.sin(n), 0, ['drive', 'drop', 'lob'][n % 3]); } }
});
test('el ritmo decide el golpe, y con la pala cargada el especial sale solo', () => {
  const at = (when, wall, charge = 0) => { const g = D.newDuel({ rnd: () => 0.5 }); while (!g.shot) D.step(g, 1 / 240); g.charge = charge; const s = g.shot, to = (wall ? s.b : s.a) + when; while (g.shot === s && s.t < to) D.step(g, 1 / 240); return [D.swing(g, 1)[0], g]; };
  assert.equal(at(0)[0].q, 2); assert.equal(at(-0.1)[0].q, 1); assert.equal(at(-0.17)[0].q, 0); assert.equal(at(-0.3)[0].k, 'early'); assert.equal(at(-0.6)[0], undefined);
  assert.equal(at(0)[1].charge, 0); for (const wall of [false, true]) { const [e, g] = at(0, wall, D.CHARGE); assert.equal(e.k, 'power'); assert.equal(g.charge, 0); } // cargada, el especial sale solo
});
test('un gesto con prisa sale flojo una vez; dos seguidas, no', () => {
  const g = D.newDuel({ rnd: () => 0.5 }), wait = () => { while (!g.shot) D.step(g, 1 / 240); while (g.shot.t < g.shot.a - 0.3) D.step(g, 1 / 240); }; wait(); assert.equal(D.swing(g, 0)[0].k, 'early'); let e; while (!e) e = D.step(g, 1 / 240).find((x) => x.k === 'hit'); assert.equal(e.q, 0);
  g.foe.reach = 9; wait(); assert.equal(D.swing(g, 0)[0].k, 'whiff');
});
test('el gesto corrige la bola solo justo después del golpe', () => {
  const g = D.newDuel({ rnd: () => 0.5 }); while (!g.shot || g.shot.t < g.shot.a) D.step(g, 1 / 240); D.swing(g, 0); const v = g.ball.vx; D.step(g, 0.05); D.bend(g, 1); assert.ok(g.ball.vx > v + 0.5); const w = g.ball.vx; D.step(g, 0.2); D.bend(g, -1); assert.ok(Math.abs(g.ball.vx - w) < 0.2);
});
test('si se escapa una bola normal, el cristal da otra oportunidad', () => {
  const g = D.newDuel({ rnd: () => 0.5 }); while (!g.shot) D.step(g, 1 / 240); assert.equal(D.next(g).wall, false); while (g.shot.t < g.shot.b) D.step(g, 1 / 240); assert.equal(D.next(g).wall, true); assert.ok(Math.abs(g.ball.x - g.shot.bat.x) < 0.02 && Math.abs(g.ball.z - g.shot.bat.z) < 0.02); assert.equal(D.swing(g, 0)[0].k, 'hit');
});
test('nada se mueve a saltos', () => {
  for (const r of D.RIVALS.filter((x) => x.trick !== 'blink')) { const g = D.newDuel({ rival: r.id }); let mx = 0, fx = 0, n = 0; while (g.state !== 'over' && n++ < 4000) { D.step(g, 1 / 60); assert.ok(Math.abs(g.me.x - mx) < 0.09 && Math.abs(g.foe.x - fx) < 0.06, `${r.id} ${g.me.x - mx} ${g.foe.x - fx}`); mx = g.me.x; fx = g.foe.x; const s = g.shot; if (s && s.t >= (s.a ?? s.b)) D.swing(g, Math.sin(n)); } }
});
test('cada golpe va a su sitio, y el efecto gira sin cambiar de destino', () => {
  const hit = (kind, way) => { const g = D.newDuel({ rnd: () => 0.5 }); while (!g.shot || g.shot.t < g.shot.a) D.step(g, 1 / 240); g.foe.v = 0; g.foe.reach = 0; assert.equal(D.swing(g, 0.6, 0, kind)[0].kind2, kind); if (way) { D.step(g, 0.05); assert.ok(D.curl(g, way)); assert.ok(!D.curl(g, way)); } let e; while (!e) e = D.step(g, 1 / 240).find((x) => x.k === 'floor'); return { ...e, vx: g.ball.vx }; };
  const drive = hit('drive'), drop = hit('drop'), lob = hit('lob'), a = hit('drive', 1), b = hit('drive', -1); assert.ok(drop.z < 0.62 && lob.z > 0.87 && drive.z > 0.68 && drive.z < 0.76); assert.ok(Math.abs(a.x - drive.x) < 0.08 && Math.abs(b.x - drive.x) < 0.08); assert.ok(a.vx > drive.vx + 0.8 && b.vx < drive.vx - 0.8);
});
test('repetir golpe avisa a la bestia y cambiar la sorprende', () => {
  const think = (a, b) => { const g = D.newDuel({ rival: 'wolf', rnd: () => 0.5 }); for (const k of [a, b]) { g.foe.reach = 9; g.foe.wait = 0; while (!g.shot || g.shot.t < g.shot.a) D.step(g, 1 / 240); D.swing(g, 0, 0, k); } return g.foe.wait; };
  assert.ok(think('drive', 'drive') < think('drop', 'drive') * 0.5); assert.ok(think('drive', 'lob') > think('lob', 'drive')); for (const r of D.RIVALS) assert.ok(D.SHOTS.some((x) => x.id === r.weak) && r.tip);
});
test('premia mandarla donde la bestia no está, con el gesto ya terminado', () => {
  const hit = (fx, dir, kind = 'drive', off = 0, after) => { const g = D.newDuel({ rnd: () => 0.5 }); while (!g.shot || g.shot.t < g.shot.a + off) D.step(g, 1 / 240); g.foe.x = fx; g.foe.vx = 0; const ev = [...D.swing(g, dir, 0, kind)]; after?.(g); for (let i = 0; i < 80; i++) ev.push(...D.step(g, 1 / 240)); return [ev.find((e) => e.k === 'gap'), g.charge, g]; };
  assert.equal(hit(0.5, -1)[1], 1); assert.equal(hit(-0.8, -1)[1], 0); assert.equal(hit(0, 0, 'drop')[1], 1); assert.equal(hit(0, 0, 'lob')[1], 0); // lejos sí; encima, no
  assert.equal(hit(0.5, -1, 'drive', 0.16)[0], undefined); // floja, no
  assert.equal(hit(-0.8, -1, 'drive', 0, (g) => { D.step(g, 0.05); D.bend(g, 1); })[1], 1); // cuenta adónde acaba el dedo
  const e = hit(0.5, -1)[0], [, , g] = hit(0.5, -1); g.foe.v = 0; let f; while (!f) f = D.step(g, 1 / 240).find((x) => x.k === 'floor'); assert.ok(Math.abs(f.x - e.x) < 0.03 && Math.abs(f.z - e.z) < 0.03); // el premio sale donde bota
  for (let i = 1; i < D.RIVALS.length; i++) assert.ok(D.RIVALS[i].cover > D.RIVALS[i - 1].cover);
});
test('los espacios mandan: ganador al hueco vale doble y en sus manos vuelve antes', () => {
  const rally = (fx, stuck) => { const g = D.newDuel({ rnd: () => 0.5 }); while (!g.shot || g.shot.t < g.shot.a) D.step(g, 1 / 240); g.foe.x = fx; g.foe.vx = 0; if (stuck) g.foe.v = 0; D.swing(g, -0.9); let e; while (!e) e = D.step(g, 1 / 240).find((x) => x.k === 'back' || x.k === 'point'); return [e, g.ball.T]; };
  const [win] = rally(0.6, true); assert.equal(win.n, 2); assert.equal(win.how, 'open'); const [a, ta] = rally(-0.8), [b, tb] = rally(0.05); assert.equal(a.k, 'back'); assert.equal(b.k, 'back'); assert.ok(ta < tb);
});
test('la bola pasa siempre por encima de la red', () => {
  const kinds = ['drive', 'drop', 'lob']; let n = 0; for (const r of D.RIVALS) { let q = 31; const g = D.newDuel({ rival: r.id, rnd: () => (q = (q * 16807) % 2147483647) / 2147483647 }); let i = 0; while (g.state !== 'over' && i++ < 40000) { const z = g.ball.z, side = g.ball.side, live = g.state === 'live'; D.step(g, 1 / 240); if (live && g.state === 'live' && g.ball.side === side && (z - 0.5) * (g.ball.z - 0.5) < 0) { n++; assert.ok(g.ball.y > 0.12, `${r.id} ${g.stroke} ${g.ball.y}`); } if (g.shot && g.shot.t >= (g.shot.a ?? g.shot.b)) D.swing(g, Math.sin(i), 0, kinds[i % 3]); } } assert.ok(n > 100);
});
test('la bola pierde energía: frena en el aire, bota cada vez menos y se para tras el punto', () => {
  const g = D.newDuel({ rnd: () => 0.5 }); while (g.state === 'wait') D.step(g, 1 / 240); const v = g.ball.vz; for (let i = 0; i < 60; i++) D.step(g, 1 / 240); assert.ok(g.ball.vz < v * 0.93 && g.ball.vz > v * 0.8);
  while (g.state === 'live') D.step(g, 1 / 240); g.wait = 6; const hits = []; while (g.wait > 0.76) hits.push(...D.step(g, 1 / 240).filter((e) => e.k === 'bounce' && e.y === 0).map((e) => e.v)); assert.ok(hits.length >= 3 && g.ball.roll); for (let i = 1; i < hits.length; i++) assert.ok(hits[i] < hits[i - 1]);
});
test('el bote en tu campo es natural: nada empuja la bola y siempre queda la segunda oportunidad', () => {
  let n = 0; for (const r of D.RIVALS) { let q = 57; const g = D.newDuel({ rival: r.id, rnd: () => (q = (q * 16807) % 2147483647) / 2147483647 }); let i = 0, last = null; while (g.state !== 'over' && i++ < 50000) { const b = g.ball, was = { vz: b.vz, vx: b.vx, n: b.n, side: b.side }; D.step(g, 1 / 240); const s = g.shot;
    if (was.side < 0 && b.side < 0 && was.n === 0 && b.n === 1 && !b.lazy && !b.splash) { n++; assert.ok(Math.abs(b.vz) <= Math.abs(was.vz) && Math.abs(b.vx) <= Math.abs(was.vx) + 1e-9, `${r.id} ${was.vz} ${b.vz}`); }
    if (s && s !== last) { last = s; assert.ok(b.kind === 'red' || s.end - s.b > 0.1); } if (s && s.t >= (s.a ?? s.b)) D.swing(g, Math.sin(i), 0, ['drive', 'drop', 'lob'][i % 3]); } } assert.ok(n > 100);
});
// Juega una partida entera con un pulso y una puntería dados.
function match(opt, aim, seed, err = 0.1) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, g = D.newDuel({ ...opt, rnd }), all = []; let n = 0, last = null, when = 0;
  while (g.state !== 'over' && n++ < 60 * 600) { const s = g.shot, ev = []; if (s && s !== last) { last = s; when = (s.a ?? s.b) + (rnd() + rnd() + rnd() - 1.5) * 2 * err; } if (s && s.t >= when) { when = 99; ev.push(...D.swing(g, aim(g))); } ev.push(...D.step(g, 1 / 60)); for (const e of ev) all.push({ ...e, easy: g.easy, rally: g.rally }); } assert.equal(g.state, 'over'); return { g, all };
}
const away = (g) => (g.foe.x > 0 ? -1 : 1);
test('apuntar importa: buscar el hueco gana y tirar siempre al centro, no', () => {
  const wins = (aim) => { let n = 0; for (const rival of ['troll', 'owl', 'doubt']) for (let i = 1; i <= 12; i++) n += match({ rival }, aim, i * 7919).g.win; return n / 36; }; const good = wins(away), dull = wins(() => 0); assert.ok(good > 0.8, `hueco ${good}`); assert.ok(dull < 0.45, `centro ${dull}`);
  let g = 0; for (let i = 1; i <= 12; i++) g += match({ rival: 'golem' }, () => 0, i * 7919).g.win; assert.ok(g >= 10, `el primero perdona: ${g}`);
});
test('la roja siempre tiene un porqué: se la has puesto fácil', () => { let n = 0; for (const r of D.RIVALS) for (const aim of [away, () => 0]) for (const e of match({ rival: r.id }, aim, 41).all) if (e.k === 'back' && e.kind === 'red') { n++; assert.ok(e.easy); } assert.ok(n > 10); });
test('a punto de perder se enfada, y si vas muy por detrás el dragón se crece una sola vez', () => {
  const at = (push, who) => { const g = D.newDuel({ rnd: () => 0.5 }); while (!g.shot) D.step(g, 1 / 240); g.push = push; if (who > 0) { while (g.shot.t < g.shot.a) D.step(g, 1 / 240); g.foe.reach = 0; g.foe.x = 0.9; D.swing(g, -1); } const ev = []; while (g.state === 'live') ev.push(...D.step(g, 1 / 240)); return [ev.map((e) => e.k), g]; };
  const [a, g] = at(3, 1); assert.ok(a.includes('rage') && g.rage && g.foe.v > D.RIVALS[0].v); for (let i = 0; i < 500; i++) D.step(g, 1 / 240); assert.ok(g.foe.cover > D.RIVALS[0].cover + 0.05); const [b, h] = at(-2, -1); assert.ok(b.includes('grit')); assert.equal(h.charge, D.CHARGE); h.push = -2; while (h.state === 'wait') D.step(h, 1 / 240); const ev = []; while (h.state === 'live') ev.push(...D.step(h, 1 / 240)); assert.ok(!ev.some((e) => e.k === 'grit'));
});
test('el consejo tras perder habla de lo que ha pasado', () => {
  const say = (log) => D.advice({ foe: D.RIVALS[0], log: { hits: 10, gap: 5, in: 1, early: 0, late: 0, red: 0, weak: 5, ...log } }); assert.match(say({ early: 6 }), /pronto 6/); assert.match(say({ late: 6 }), /pasaron 6/); assert.match(say({ in: 8, gap: 1 }), /8 de tus 10/); assert.match(say({ weak: 0 }), /dejadas/); assert.ok(D.advice(D.newDuel()));
  for (const r of D.RIVALS) assert.ok(!/undefined/.test(D.advice(D.newDuel({ rival: r.id }))));
});
test('reto de hoy: sale de la fecha, solo con bestias vencidas, y siempre se puede acabar', () => {
  assert.equal(D.daily(A, []), null); assert.deepEqual(D.daily(A, IDS), D.daily(A, IDS)); const seen = new Set(); let prev = '';
  for (let i = 0, d = A; i < 40; i++, d = L.addDays(d, 1)) { const x = D.daily(d, IDS.slice(0, 1 + i % 8)); assert.ok(IDS.slice(0, 1 + i % 8).includes(x.rival)); assert.notEqual(x.twist.id, prev); assert.notEqual(x.trick, D.RIVALS.find((r) => r.id === x.rival).trick); prev = x.twist.id; seen.add(prev); for (const seed of [3, 5]) match({ rival: x.rival, twist: x.twist.id, trick: x.trick }, away, seed + i); } assert.equal(seen.size, D.TWISTS.length);
  const w = (twist) => { const g = D.newDuel({ twist, rnd: () => 0.5 }); while (!g.shot || g.shot.t < g.shot.a) D.step(g, 1 / 240); g.foe.reach = 0; g.foe.v = 0; D.swing(g, 0); let e; while (!e) e = D.step(g, 1 / 240).find((q) => q.k === 'floor'); return e.x; }; assert.ok(w('wind') > w('') + 0.1);
  assert.equal(D.newDuel({ twist: 'short' }).goal, 3);
  const s = mk(); assert.equal(L.endDaily(s, A, false), 0); assert.equal(L.endDaily(s, A, true), 1); assert.equal(L.endDaily(s, A, true), 1); assert.equal(L.endDaily(s, D2, true), 2); const o = JSON.parse(JSON.stringify(s)); assert.ok(L.isValidState(o)); delete o.game.daily; assert.ok(L.isValidState(L.upgrade(o))); o.game.daily.n = 'x'; assert.ok(!L.isValidState(o));
});
test('un toque adelanta el saque, pero no nada más acabar el punto', () => { const g = D.newDuel({ rnd: () => 0.5 }); assert.equal(D.hurry(g), false); while (g.wait > 0.95) D.step(g, 1 / 240); assert.ok(D.hurry(g)); assert.ok(g.wait <= 0.2); assert.equal(D.hurry(g), false); while (g.state === 'wait') D.step(g, 1 / 240); assert.equal(D.hurry(g), false); });
