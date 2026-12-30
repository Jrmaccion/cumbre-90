// Informe semanal para el nutricionista. Los datos viajan comprimidos detrás de la # del enlace,
// que el navegador no envía a ningún servidor. Sin DOM, para poder probarlo.
import { addDays, diffDays, iso, modeOf, nutrition, sportExtra, trend } from './logic.js';

export const SLOTS = ['Desayuno', 'Media mañana', 'Comida', 'Merienda', 'Cena', 'Picoteo'];
const guess = (h) => (h < 5 ? 5 : h < 11 ? 0 : h < 13 ? 1 : h < 16.5 ? 2 : h < 20 ? 3 : 4);
// Momento de la comida: el elegido o, si se apuntó ese mismo día, el que sugiere la hora de registro (va en el id).
export function slotOf(m, date) {
  if (SLOTS[m.slot]) return m.slot;
  const t = new Date(parseInt(m.id.slice(1, -3), 36));
  return !Number.isNaN(+t) && iso(t) === date ? guess(t.getHours() + t.getMinutes() / 60) : -1;
}

const r1 = (n) => Math.round(n * 10) / 10;
export const lastSunday = (now) => addDays(now, -(new Date(`${now}T12:00:00Z`).getUTCDay() || 7));

export function buildReport(s, end, now, { name = '', note = '', weight = true, habits = true } = {}) {
  const from = addDays(end, -6), nut = nutrition(s, end), veg = s.habits.find((h) => h.id === 'veg');
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(from, i), h = s.days[d]?.h || {}, x = s.health[d] || {}, meals = s.meals[d] || [];
    const day = { m: meals.map((m) => [slotOf(m, d), m.name.slice(0, 100), m.kcal, m.protein, m.veg, ...(m.mn ? [m.mo?.length ? 2 : 1] : [])]) };
    if (s.menu && meals.length && modeOf(s, d)) day.x = modeOf(s, d);
    const v = Math.max(h.veg?.[0] || 0, meals.reduce((a, m) => a + m.veg, 0)); if (v) day.v = v;
    if (habits) {
      if (h.steps) day.s = h.steps[0];
      if (x.sleep != null) day.z = r1(x.sleep);
      if (x.exercise != null) day.e = x.exercise; else if (h.move) day.t = 1;
      if (s.sportDays[d]?.res) day.j = 1;
      if (h.water) day.a = h.water[0];
      if (h.kitchen) day.k = 1;
      if (s.days[d]?.c) day.c = s.days[d].c;
    }
    if (weight && s.weights[d] != null) day.w = s.weights[d];
    return day;
  });
  const out = { v: 1, f: from, g: now, d: days };
  if (name.trim()) out.n = name.trim().slice(0, 40);
  if (note.trim()) out.q = note.trim().slice(0, 500);
  if (habits && s.sport && days.some((d) => d.j)) out.s = s.sport.name;
  if (nut) { out.o = [nut.kcal - (nut.extra || 0) + Math.round(days.reduce((t, _, i) => t + sportExtra(s, addDays(from, i)), 0) / 7), ...nut.protein]; if (nut.menu) out.b = 1; }
  const gone = {}; for (let i = 0; i < 7; i++) for (const m of s.meals[addDays(from, i)] || []) for (const x of m.mo || []) gone[x] = (gone[x] || 0) + 1;
  const z = Object.entries(gone).sort((a, b) => b[1] - a[1]).slice(0, 4); if (z.length) out.z = z;
  if (veg?.on) out.y = veg.target;
  if (weight) {
    const pts = trend(s), at = (d) => pts.filter((p) => p.date <= d).at(-1)?.trend, b = at(end), a = at(addDays(from, -1)) ?? pts.find((p) => p.date <= end)?.trend;
    if (b != null) out.w = [r1(a), r1(b), r1(s.startWeight), r1(s.goalWeight)];
  }
  const before = Array.from({ length: 7 }, (_, i) => s.meals[addDays(from, i - 7)]).filter((m) => m?.length);
  const sum = (k) => Math.round(before.flat().reduce((t, m) => t + m[k], 0) / before.length);
  if (before.length) out.p = [before.length, sum('kcal'), sum('protein')];
  return out;
}

// ---------- enlace ----------
const pipe = async (bytes, stream, max = Infinity) => {
  const rd = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > max) { rd.cancel().catch(() => {}); throw new Error('demasiado grande'); } parts.push(value); }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
};
export async function encode(report) {
  let b = new TextEncoder().encode(JSON.stringify(report)), k = 'j';
  try { b = await pipe(b, new CompressionStream('deflate-raw')); k = 'z'; } catch { /* navegador antiguo: sin comprimir */ }
  let s = ''; for (const x of b) s += String.fromCharCode(x);
  return k + btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
export async function decode(text) {
  const t = text.replace(/^#/, ''); if (!/^[zj][\w-]{10,60000}$/.test(t)) throw new Error('enlace incompleto');
  let b = Uint8Array.from(atob(t.slice(1).replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
  if (t[0] === 'z') b = await pipe(b, new DecompressionStream('deflate-raw'), 300000);
  return clean(JSON.parse(new TextDecoder().decode(b)));
}
// Un enlace puede venir de cualquiera: solo se aceptan los campos previstos y con su tipo.
function clean(r) {
  const num = (x, max = 1e5) => (typeof x === 'number' && x >= 0 && x <= max ? x : undefined), str = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');
  const date = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
  const nums = (a, n) => (Array.isArray(a) && a.length === n && a.every((x) => num(x) != null) ? a : undefined);
  if (r?.v !== 1 || !date(r.f) || !date(r.g) || !Array.isArray(r.d) || r.d.length !== 7) throw new Error('formato desconocido');
  return {
    v: 1, f: r.f, g: r.g, n: str(r.n, 40), q: str(r.q, 500), o: nums(r.o, 3), y: num(r.y, 50), w: nums(r.w, 4), p: nums(r.p, 3), b: r.b === 1 ? 1 : undefined, s: str(r.s, 30),
    z: (Array.isArray(r.z) ? r.z : []).slice(0, 4).map((x) => [str(x?.[0], 50), num(x?.[1]) || 0]).filter((x) => x[0] && x[1]),
    d: r.d.map((x) => ({
      m: (Array.isArray(x?.m) ? x.m : []).slice(0, 40).map((m) => [SLOTS[m?.[0]] ? m[0] : -1, str(m?.[1], 100) || 'Comida', num(m?.[2]) || 0, num(m?.[3]) || 0, num(m?.[4]) || 0, ...([1, 2].includes(m?.[5]) ? [m[5]] : [])]),
      ...Object.fromEntries(['v', 's', 'z', 'e', 't', 'a', 'k', 'c', 'w', 'x', 'j'].map((k) => [k, num(x?.[k])]).filter((e) => e[1] != null)),
    })),
  };
}

// ---------- lectura ----------
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
export function analyse(r) {
  const days = r.d.map((x, i) => {
    const date = addDays(r.f, i), sum = (k) => x.m.reduce((t, m) => t + m[k], 0);
    return { ...x, date, kcal: sum(2), protein: sum(3), veg: x.v || 0, n: x.m.length, open: date >= r.g, weekend: [0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay()) };
  });
  // El día en curso no entra en las medias, salvo que sea lo único que hay.
  const logged = days.filter((d) => d.n), closed = logged.filter((d) => !d.open), base = closed.length ? closed : logged;
  const total = base.reduce((t, d) => t + d.kcal, 0);
  const slots = [...SLOTS, 'Sin indicar'].map((name, i) => {
    const id = i < SLOTS.length ? i : -1, per = base.map((d) => d.m.filter((m) => m[0] === id)).filter((m) => m.length), all = per.flat();
    return { id, name, days: per.length, kcal: per.length ? all.reduce((t, m) => t + m[2], 0) / per.length : 0, protein: per.length ? all.reduce((t, m) => t + m[3], 0) / per.length : 0, share: total ? all.reduce((t, m) => t + m[2], 0) / total : 0 };
  }).filter((x) => x.days);
  const of = (k) => avg(days.filter((d) => d[k] != null && !(d.open && (k === 's' || k === 'e'))).map((d) => d[k]));
  const pl = days.filter((d) => d.x && d.n && !d.open), plan = pl.length ? { of: pl.reduce((t, d) => t + d.x, 0), done: pl.reduce((t, d) => t + Math.min(d.x, new Set(d.m.filter((m) => m[5]).map((m) => m[0])).size), 0) } : null;
  const count = new Map(); for (const d of days) for (const m of d.m) { const k = m[1].trim().toLowerCase(), c = count.get(k) || { name: m[1], n: 0 }; c.n++; count.set(k, c); }
  return {
    days, base, slots, plan, excluded: base === closed && logged.length > closed.length,
    kcal: avg(base.map((d) => d.kcal)), protein: avg(base.map((d) => d.protein)), veg: avg(base.map((d) => d.veg)), meals: avg(base.map((d) => d.n)),
    steps: of('s'), sleep: of('z'), exercise: days.some((d) => d.e != null) ? days.reduce((t, d) => t + (d.e || 0), 0) : null,
    kitchen: days.filter((d) => d.k).length, sport: days.filter((d) => d.j).length, trained: days.filter((d) => d.t || d.e >= 30).length, cravings: days.reduce((t, d) => t + (d.c || 0), 0), water: of('a'),
    repeated: [...count.values()].filter((c) => c.n > 2).sort((a, b) => b.n - a.n).slice(0, 4),
  };
}

// Observaciones para la consulta: describen lo registrado, no diagnostican ni recetan.
export function findings(r, a = analyse(r)) {
  const out = [], n = a.base.length, R = Math.round, add = (title, text) => out.push({ title, text }), dias = (k) => `${k} ${k === 1 ? 'día' : 'días'}`;
  if (!n) return out;
  const thin = a.base.filter((d) => d.n < 2).length, missing = a.days.filter((d) => !d.n && !d.open).length;
  if (thin + missing) add('Registro incompleto', `${[missing && `${dias(missing)} sin comidas apuntadas`, thin && `${dias(thin)} con una sola`].filter(Boolean).join(' y ')}. La ingesta real puede ser mayor que la media.`);
  if (r.o) {
    const low = a.base.filter((d) => d.protein < r.o[1]).length;
    if (low > n / 2) add('Proteína por debajo de la orientación', `${low} de ${n} días no llegan a ${r.o[1]} g. Media: ${R(a.protein)} g al día.`);
    const over = a.base.filter((d) => d.kcal > r.o[0] * 1.15).length; if (over) add('Días por encima de la orientación', `${over} de ${n} superan en más de un 15 % las ${r.o[0]} kcal de ${r.b ? 'media del menú' : 'orientación de la app'}.`);
    const under = a.base.filter((d) => d.n >= 3 && d.kcal < r.o[0] * 0.7).length; if (under) add('Días con ingesta muy baja', `${dias(under)} con tres comidas o más y menos del 70 % de la orientación.`);
  }
  if (r.z?.length) add('Lo que más se queda fuera del menú', `${r.z.map(([t, k]) => `${t} (${k})`).join(', ')}.`);
  if (r.y && a.veg < r.y * 0.7) add('Poca fruta y verdura', `Media de ${String(r1(a.veg)).replace('.', ',')} raciones al día, con un objetivo de ${r.y}.`);
  const we = a.base.filter((d) => d.weekend), wd = a.base.filter((d) => !d.weekend);
  if (we.length && wd.length > 1) { const x = avg(we.map((d) => d.kcal)), y = avg(wd.map((d) => d.kcal)); if (y && Math.abs(x / y - 1) >= 0.15) add('Fin de semana distinto', `${R(x)} kcal de media frente a ${R(y)} entre semana.`); }
  const slot = (i) => a.slots.find((x) => x.id === i), placed = 1 - (slot(-1)?.share || 0);
  if (placed >= 0.7 && n >= 3) {
    if (slot(4)?.share >= 0.4) add('Cenas con mucho peso', `La cena reúne el ${R(slot(4).share * 100)} % de las calorías.`);
    const snack = [1, 3, 5].reduce((t, i) => t + (slot(i)?.share || 0), 0); if (snack >= 0.25) add('Entre horas', `Media mañana, merienda y picoteo suman el ${R(snack * 100)} % de las calorías.`);
    const none = n - (slot(0)?.days || 0); if (none >= 2) add('Sin desayuno apuntado', `${none} de ${n} días. Puede ser ayuno u olvido.`);
    else if (slot(0).protein < 15) add('Desayunos con poca proteína', `Media de ${R(slot(0).protein)} g.`);
  }
  if (a.sleep != null && a.sleep < 7) add('Sueño corto', `Media de ${String(r1(a.sleep)).replace('.', ',')} horas por noche.`);
  return out;
}
export const reportDue = (s, now) => !!s.report.last && lastSunday(now) > s.report.last && Object.keys(s.meals).some((d) => diffDays(d, lastSunday(now)) >= 0 && diffDays(d, lastSunday(now)) < 7);
