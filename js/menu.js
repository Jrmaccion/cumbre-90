// Menú pautado: formas de repartir el día, platos por momento y rotación semanal.
// El menú de cada persona vive en su dispositivo; aquí solo está el formato. Sin DOM.
const str = (x, n) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const num = (x, max) => (Number.isFinite(x) ? Math.min(max, Math.max(0, x)) : 0);
export const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const weekday = (d) => (new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7; // lunes = 0

// modes: [{ n, meals: [{ slot, week: [plato de cada día, de lunes a domingo], dishes: [{ id, name, items }] }] }]
// item: { n: nombre, q: cantidad, u: unidad, t: medida casera, kcal, p: proteína, v: raciones, g: grupo de «uno u otro» }
export function cleanMenu(raw) {
  const modes = (Array.isArray(raw?.modes) ? raw.modes : []).slice(0, 6).map((m) => {
    const seen = new Set();
    const meals = (Array.isArray(m?.meals) ? m.meals : []).map((x) => {
      const dishes = (Array.isArray(x?.dishes) ? x.dishes : []).slice(0, 14).map((d) => {
        const name = str(d?.name, 60);
        const items = (Array.isArray(d?.items) ? d.items : []).slice(0, 14).map((i) => ({ n: str(i?.n, 50), q: num(i?.q, 5000), u: str(i?.u, 12), t: str(i?.t, 50), kcal: Math.round(num(i?.kcal, 2500)), p: Math.round(num(i?.p, 200)), v: Math.round(num(i?.v, 5)), g: str(i?.g, 20) })).filter((i) => i.n);
        return { id: slug(name), name, items };
      }).filter((d) => d.id && d.items.length);
      const week = Array.from({ length: 7 }, (_, i) => { const w = x?.week?.[i]; return Number.isInteger(w) && dishes[w] ? w : i % (dishes.length || 1); });
      return { slot: x?.slot, week, dishes };
    }).filter((x) => Number.isInteger(x.slot) && x.slot >= 0 && x.slot <= 5 && x.dishes.length && !seen.has(x.slot) && seen.add(x.slot)).sort((a, b) => a.slot - b.slot);
    return { n: meals.length, meals };
  }).filter((m, i, all) => m.n && all.findIndex((o) => o.n === m.n) === i).sort((a, b) => a.n - b.n);
  if (!modes.length) return null;
  const n = modes.some((m) => m.n === raw.mode) ? raw.mode : (modes.find((m) => m.n === 3) || modes[0]).n;
  return { name: str(raw.name, 60) || 'Mi menú', since: /^\d{4}-\d{2}-\d{2}$/.test(raw.since) ? raw.since : null, mode: n, days: Array.from({ length: 7 }, (_, i) => str(raw.days?.[i], 4)), modes };
}

export const modeFor = (menu, n) => menu.modes.find((m) => m.n === n) || menu.modes.find((m) => m.n === menu.mode) || menu.modes[0];
export const dayLabel = (menu, date) => menu.days[weekday(date)];
// picks: { momento: id } con lo elegido ese día; si no hay nada elegido, manda la rotación.
export const dayPlan = (menu, n, date, picks = {}) => modeFor(menu, n).meals.map((x) => ({ slot: x.slot, dish: x.dishes.find((d) => d.id === picks[x.slot]) || x.dishes[x.week[weekday(date)]], dishes: x.dishes }));
// Letra del bloque (A, B, C) de un plato, si en el menú siempre cae en el mismo tipo de día.
export function blockOf(menu, n, slot, id) {
  const x = modeFor(menu, n).meals.find((y) => y.slot === slot), i = x.dishes.findIndex((d) => d.id === id);
  const all = new Set(x.week.flatMap((w, k) => (w === i ? [menu.days[k]] : [])));
  return x.dishes.length > 1 && all.size === 1 ? [...all][0] : '';
}

// Lo que va en el plato: sin lo quitado y con una sola opción de cada «uno u otro».
export const firstOff = (dish) => dish.items.flatMap((x, i) => (x.g && dish.items.findIndex((y) => y.g === x.g) !== i ? [i] : []));
export function dishTotals(dish, off = firstOff(dish)) {
  const on = dish.items.filter((_, i) => !off.includes(i)), sum = (k) => on.reduce((t, x) => t + x[k], 0);
  return { kcal: sum('kcal'), protein: sum('p'), veg: sum('v') };
}
// Ingredientes quitados de verdad (elegir la otra opción de un grupo no cuenta).
export const omitted = (dish, off) => dish.items.filter((x, i) => off.includes(i) && !(x.g && dish.items.some((y, j) => y.g === x.g && !off.includes(j))))
  .filter((x, i, a) => !x.g || a.findIndex((y) => y.g === x.g) === i).map((x) => x.n);

const week = (menu, n) => Array.from({ length: 7 }, (_, i) => modeFor(menu, n).meals.map((x) => dishTotals(x.dishes[x.week[i]])));
export function menuTargets(menu, n) {
  const days = week(menu, n).map((d) => ({ kcal: d.reduce((t, x) => t + x.kcal, 0), protein: d.reduce((t, x) => t + x.protein, 0) }));
  const ps = days.map((d) => d.protein), r5 = (x) => Math.round(x / 5) * 5;
  return { kcal: Math.round(days.reduce((t, d) => t + d.kcal, 0) / 7 / 50) * 50, protein: [r5(Math.min(...ps)), r5(Math.max(...ps))] };
}
// Lo que las misiones pueden pedir con este menú: comidas con proteína y raciones del día más corto.
export function menuHabits(menu, n, min) {
  const w = week(menu, n);
  return { protein: Math.min(...w.map((d) => d.filter((x) => x.protein >= min).length)), veg: Math.min(...w.map((d) => d.reduce((t, x) => t + x.veg, 0))) };
}

// Compra: suma lo que piden los próximos días. `skip` quita lo ya comido.
// `plan(fecha)` da { n, picks } de cada día.
export function shopping(menu, plan, dates, skip = () => false) {
  const by = new Map();
  for (const d of dates) for (const { slot, dish } of dayPlan(menu, plan(d).n, d, plan(d).picks)) {
    if (skip(d, slot)) continue;
    const groups = new Set();
    for (const x of dish.items) {
      const alt = x.g ? dish.items.filter((y) => y.g === x.g) : null;
      if (alt && groups.has(x.g)) continue; if (alt) groups.add(x.g);
      const name = alt ? alt.map((y) => y.n).join(' o ') : x.n, unit = alt ? 'ración' : x.u || 'ud', key = `${slug(name)}|${unit}`;
      const e = by.get(key) || { key, name, unit, q: 0, times: 0, note: alt ? alt.map((y) => (y.u === 'ud' && y.t) || [y.q || '', y.u].filter(Boolean).join(' ')).join(' o ') : ['ud', 'vaso'].includes(unit) ? x.t : '' };
      e.q += alt ? 1 : x.q || 1; e.times++; by.set(key, e);
    }
  }
  return [...by.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}
const es = (n) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n);
export const amount = (e) => (e.unit === 'g' && e.q >= 1000 ? `${es(e.q / 1000)} kg` : e.unit === 'ml' && e.q >= 1000 ? `${es(e.q / 1000)} l` : `${es(e.q)} ${e.unit === 'ración' && e.q !== 1 ? 'raciones' : e.unit === 'vaso' && e.q !== 1 ? 'vasos' : e.unit}`);

// Recetario: cada plato distinto del menú y las veces que se ha comido.
export function recipes(menu, meals) {
  const count = {}; for (const a of Object.values(meals)) for (const m of a) if (m.mn) count[m.mn] = (count[m.mn] || 0) + 1;
  const all = new Map(); for (const m of menu.modes) for (const x of m.meals) for (const d of x.dishes) if (!all.has(d.id)) all.set(d.id, { id: d.id, name: d.name, slot: x.slot });
  return [...all.values()].sort((a, b) => a.slot - b.slot).map((d) => { const n = count[d.id] || 0; return { ...d, n, stars: n >= 7 ? 3 : n >= 3 ? 2 : n ? 1 : 0, next: n >= 7 ? null : n >= 3 ? 7 : n ? 3 : 1 }; });
}
