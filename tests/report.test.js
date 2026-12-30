import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { buildReport, encode, decode, analyse, findings, slotOf, lastSunday, reportDue } from '../js/report.js';

const START = '2027-01-01', NOW = '2027-01-20', END = '2027-01-17'; // domingo
const mk = () => {
  const s = L.newState({ start: START, startWeight: 110, goalWeight: 90, goalDate: L.addYear(START), profile: { height: 180, age: 40 } });
  for (let i = 0; i < 7; i++) {
    const d = L.addDays('2027-01-11', i);
    for (const [slot, name, kcal, protein, veg] of [[0, 'Café y tostada', 250, 8, 0], [2, 'Lentejas', 650, 30, 1], [4, 'Pizza', i > 4 ? 1500 : 900, 25, 0]]) L.addMeal(s, d, { name, kcal, protein, veg }).slot = slot;
    L.setHabit(s, d, 'steps', 6000 + i * 100); s.health[d] = { sleep: 6.2 };
  }
  s.weights['2027-01-12'] = 108.4;
  return s;
};

test('el enlace devuelve el mismo informe y es corto', async () => {
  const s = mk(), r = buildReport(s, END, NOW, { name: 'Prueba <b>', note: 'Ñandú y "comillas"\nsegunda línea' });
  const link = await encode(r); assert.match(link, /^[zj][\w-]+$/); assert.ok(link.length < 2500, `${link.length}`);
  const back = await decode(`#${link}`);
  assert.equal(back.n, 'Prueba <b>'); assert.equal(back.q, r.q); assert.deepEqual(back.d, r.d); assert.deepEqual(back.w, r.w); assert.deepEqual(back.o, r.o);
});

test('enlaces cortados o manipulados se rechazan o se limpian', async () => {
  const good = await encode(buildReport(mk(), END, NOW));
  for (const x of ['', '#', 'zzzz', good.slice(0, good.length / 2), `z${'A'.repeat(70000)}`]) await assert.rejects(decode(x), undefined, x.slice(0, 20));
  const bomb = await encode({ v: 1, f: END, g: NOW, d: [], n: 'a'.repeat(5e6) }); await assert.rejects(decode(bomb));
  const r = await decode(await encode({ v: 1, f: '2027-01-11', g: NOW, n: { x: 1 }, o: ['<img>', 1, 2], d: Array(7).fill({ m: [['<b>', 5, '<i>', -4, 1]], s: '<s>', w: 1e9 }) }));
  assert.equal(r.n, ''); assert.equal(r.o, undefined); assert.deepEqual(r.d[0], { m: [[-1, 'Comida', 0, 0, 1]] });
});

test('peso y hábitos solo viajan si se incluyen', () => {
  const s = mk(), r = buildReport(s, END, NOW, { weight: false, habits: false });
  assert.equal(r.w, undefined); assert.ok(r.d.every((d) => d.w == null && d.s == null && d.z == null)); assert.equal(r.d[0].m.length, 3);
});

test('medias, reparto y observaciones', () => {
  const r = buildReport(mk(), END, NOW), a = analyse(r), f = findings(r, a).map((x) => x.title);
  assert.equal(Math.round(a.kcal), Math.round((5 * 1800 + 2 * 2400) / 7)); assert.equal(a.protein, 63);
  assert.ok(Math.abs(a.slots.reduce((t, x) => t + x.share, 0) - 1) < 1e-9);
  for (const t of ['Proteína por debajo de la orientación', 'Poca fruta y verdura', 'Fin de semana distinto', 'Cenas con mucho peso', 'Desayunos con poca proteína', 'Sueño corto']) assert.ok(f.includes(t), t);
  assert.equal(a.repeated[0].n, 7);
});

test('el día en curso no baja la media y las semanas vacías no fallan', () => {
  const s = mk(); L.addMeal(s, '2027-01-18', { name: 'Yogur', kcal: 100 });
  const r = buildReport(s, '2027-01-18', '2027-01-18'), a = analyse(r); assert.equal(a.excluded, true); assert.equal(a.base.length, 6);
  const e = buildReport(s, '2027-01-08', NOW); assert.equal(analyse(e).kcal, null); assert.deepEqual(findings(e), []);
});

test('momento de la comida: hora de registro, elección y corrección', () => {
  const s = mk(), at = (h) => { const t = new Date(2027, 0, 19, h, 30); return `m${t.getTime().toString(36)}abc`; };
  assert.deepEqual([8, 12, 14, 18, 21, 1].map((h) => slotOf({ id: at(h) }, '2027-01-19')), [0, 1, 2, 3, 4, 5]);
  assert.equal(slotOf({ id: at(9) }, '2027-01-18'), -1); assert.equal(slotOf({ id: at(9), slot: 4 }, '2027-01-19'), 4);
  const m = s.meals['2027-01-12'][2]; L.updateMeal(s, '2027-01-12', m.id, { name: 'Pizza', kcal: 700 }); assert.equal(s.meals['2027-01-12'][2].slot, 4);
});

test('aviso semanal solo tras el primer envío y con comidas; datos antiguos siguen valiendo', () => {
  const s = mk(); assert.equal(lastSunday('2027-01-17'), '2027-01-10'); assert.equal(lastSunday('2027-01-18'), '2027-01-17');
  assert.equal(reportDue(s, NOW), false); s.report.last = '2027-01-10'; assert.equal(reportDue(s, NOW), true); s.report.last = '2027-01-17'; assert.equal(reportDue(s, NOW), false);
  const old = JSON.parse(JSON.stringify(s)); delete old.report; assert.ok(L.isValidState(L.upgrade(old)));
});
