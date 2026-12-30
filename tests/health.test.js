import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { parseHealth, parseValue, parseWhen, applyHealth, healthSummary } from '../js/health.js';

const S = '2027-01-01', NOW = '2027-01-05';
const mk = () => L.newState({ start: S, startWeight: 110, goalWeight: 90, goalDate: L.addYear(S), profile: { height: 180, age: 40 } });
const line = (k, d, v, a = '00:00', b = '23:59', d2 = d) => `${k}|${d}T${a}:00+01:00|${d2}T${b}:00+01:00|${v}`;

test('números en formato español, inglés y con unidades', () => {
  assert.equal(parseValue('steps', '8.234 pasos'), 8234); assert.equal(parseValue('steps', '8,234 count'), 8234);
  assert.equal(parseValue('steps', '8234.5'), 8234.5); assert.equal(parseValue('steps', '12\u00a0345'), 12345);
  assert.equal(parseValue('weight', '104,5 kg'), 104.5); assert.equal(parseValue('weight', '104.325'), 104.325);
  assert.ok(Math.abs(parseValue('weight', '230 lb') - 104.33) < 0.01);
  assert.equal(parseValue('kcal', '421.337'), 421.337); assert.equal(parseValue('kcal', '1.234,5 kcal'), 1234.5);
  assert.equal(parseValue('fat', '0.284'), 28.4); assert.equal(parseValue('water', '1,5 L'), 1500); assert.equal(parseValue('water', '750 ml'), 750);
  assert.ok(Number.isNaN(parseValue('steps', 'nada')));
});

test('fechas ISO, cortas y en español', () => {
  const t = Date.parse('2027-01-05T07:15:00Z');
  for (const s of ['2027-01-05T07:15:00+01:00', '5/1/2027, 7:15', '5 ene 2027, 7:15', '5 de enero de 2027 a las 7:15']) assert.equal(parseWhen(s), t, s);
  assert.equal(parseWhen('ayer'), null);
});

test('sueño: une reloj y móvil, descarta cama y despierto, y asigna la noche al día de despertar', () => {
  const p = parseHealth([
    line('sueno', '2027-01-03', 'En la cama', '22:30', '08:00', '2027-01-04'),
    line('sueno', '2027-01-03', 'Principal', '23:00', '02:00', '2027-01-04'),
    line('sueno', '2027-01-04', 'Despierto', '02:00', '02:30'),
    line('sueno', '2027-01-04', 'Profundo', '02:30', '05:00'),
    line('Sueño', '2027-01-04', 'REM', '05:00', '06:45'),
    line('sueno', '2027-01-03', 'Dormido', '23:30', '01:30', '2027-01-04'),
  ].join('\n'), NOW);
  assert.equal(p.bad, 0); assert.deepEqual(Object.keys(p.days), ['2027-01-04']);
  assert.ok(Math.abs(p.days['2027-01-04'].sleep - 7.25) < 1e-9);
});

test('importar rellena misiones sin rebajar ni pisar lo apuntado', () => {
  const s = mk(); L.setHabit(s, '2027-01-04', 'steps', 9000); s.weights['2027-01-04'] = 109.2;
  const text = [line('pasos', '2027-01-04', 5000), line('pasos', NOW, '8.234'), line('peso', '2027-01-04', '108,1', '08:00'),
    line('peso', NOW, '108,8 kg', '08:00'), line('peso', NOW, '110,2 kg', '21:00'), line('ejercicio', NOW, '42 min'), line('energia', NOW, 510), line('pulso', NOW, 61), line('pasos', '2026-12-20', 7777), 'hola'].join('\n');
  const p = parseHealth(text, NOW), ch = applyHealth(s, p, NOW);
  assert.equal(p.bad, 1);
  assert.equal(s.days['2027-01-04'].h.steps[0], 9000); assert.equal(s.weights['2027-01-04'], 109.2);
  assert.equal(s.days[NOW].h.steps[0], 8234); assert.equal(s.weights[NOW], 108.8); assert.equal(s.days[NOW].h.move[0], 1);
  assert.equal(s.days['2026-12-20'], undefined); assert.ok(ch.length >= 5);
  assert.equal(applyHealth(s, p, NOW).length, 0, 'importar dos veces no cambia nada');
  assert.ok(L.isValidState(JSON.parse(JSON.stringify(s)))); assert.equal(healthSummary(s, NOW).exercise, 42);
});

test('avisa si faltó agrupar por día y admite la forma corta', () => {
  assert.equal(parseHealth([line('pasos', NOW, 300, '09:00'), line('pasos', NOW, 500, '10:00')].join('\n'), NOW).loose, true);
  const p = parseHealth('pasos: 6500\npeso: 108,4', NOW); assert.deepEqual(p.days[NOW], { steps: 6500, weight: 108.4 }); assert.equal(p.loose, false);
});

test('descarta valores imposibles y pesos de otra persona', () => {
  const s = mk(); const p = parseHealth([line('peso', NOW, '62 kg'), line('pasos', NOW, 999999)].join('\n'), NOW);
  assert.equal(p.bad, 1); applyHealth(s, p, NOW); assert.equal(s.weights[NOW], undefined);
});
