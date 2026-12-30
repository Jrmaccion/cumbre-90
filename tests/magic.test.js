import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { tagsOf } from '../js/magic.js';

const D = '2027-01-04', mk = () => L.newState({ start: D, startWeight: 115, goalWeight: 95, goalDate: L.addYear(D), profile: { height: 185, age: 40, sex: 'm', activity: 1.55 } });
const xp = (s, d = D) => L.dayStats(s, d).xp;

test('reconoce ingredientes y no se deja engañar', () => {
  for (const [t, r] of [['Lentejas con zanahoria', 'vl'], ['Salmón y plátano', 'fp'], ['Judías verdes', 'v'], ['Judías pintas', 'l'], ['Arroz cocido con pollo', ''], ['Zumo de naranja', ''], ['Yogur de fresa', ''], ['Frutos secos', ''], ['Pasta con tomate frito', ''], ['Fruta', 'f'], ['Legumbre cocida', 'l'], ['Hummus', 'l'], ['Tarta de manzana', ''], ['Pera', 'f'], ['Pimienta', '']]) assert.equal(tagsOf(t).join(''), r, t);
});
test('cuenta la variedad, no la cantidad, y el pescado vale el doble', () => {
  const s = mk(), add = (n) => L.addMeal(s, D, { name: n, kcal: 100 }), b = L.XP.meal, z = xp(s);
  add('Manzana'); assert.equal(xp(s) - z, b + 5); add('Pera'); assert.equal(xp(s) - z, 2 * b + 5); add('Atún'); assert.equal(xp(s) - z, 3 * b + 15);
});
test('corregir un ingrediente ajusta raciones y conserva foto y momento', () => {
  const s = mk(), m = L.addMeal(s, D, { name: 'Plato', kcal: 500 }); m.ph = 1; m.slot = 2; const get = () => s.meals[D][0];
  L.toggleIng(s, D, m.id, 'v'); assert.deepEqual([get().veg, get().ing, get().ph, get().slot], [1, ['v'], 1, 2]); assert.equal(s.days[D].h.veg[0], 1);
  L.toggleIng(s, D, m.id, 'v'); assert.equal(get().veg, 0); assert.equal(s.days[D].h.veg?.[0] || 0, 0);
  L.toggleIng(s, D, m.id, 'l'); L.updateMeal(s, D, m.id, { name: 'Otro', kcal: 400 }); assert.deepEqual(get().ing, ['l']);
});
test('los cuatro en una semana dan un cofre, una sola vez', () => {
  const s = mk(), end = L.addDays(D, 3); ['Kiwi', 'Ensalada', 'Garbanzos'].forEach((n, i) => L.addMeal(s, L.addDays(D, i), { name: n, kcal: 100 })); assert.ok(!L.pendingChests(s, end).includes('w0')); assert.equal(L.openChest(s, 'w0'), null);
  L.addMeal(s, end, { name: 'Merluza', kcal: 100 }); assert.ok(L.pendingChests(s, end).includes('w0')); assert.ok(L.pendingChests(s, L.addDays(D, 9)).includes('w0'));
  const c = L.summary(s, end).coins, loot = L.openChest(s, 'w0'); assert.ok(loot.coins >= 40); assert.equal(L.summary(s, end).coins, c + loot.coins); assert.equal(L.openChest(s, 'w0'), null); assert.ok(!L.pendingChests(s, end).includes('w0'));
  const o = JSON.parse(JSON.stringify(s)); assert.ok(L.isValidState(o)); delete o.magicChests; assert.ok(L.isValidState(L.upgrade(o))); o.meals[D][0].ing = ['<b>']; assert.ok(!L.isValidState(o));
});
test('un plato del menú marca solo lo que te has comido', () => {
  const s = mk(), it = (n) => ({ n, q: 100, u: 'g', kcal: 100, p: 5 }); L.setMenu(s, { modes: [{ meals: [{ slot: 2, dishes: [{ name: 'Plato', items: [it('Alubia'), it('Verdura')] }] }] }] }, D);
  const id = s.menu.modes[0].meals[0].dishes[0].id; assert.deepEqual(L.eatDish(s, D, 2, id, { off: [1], detail: 'con gambas' }).ing, ['l', 'p']);
});
