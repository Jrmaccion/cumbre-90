// Reglas del juego y cálculos. Sin DOM: todo son funciones puras sobre `state`,
// así que corregir o borrar un registro recalcula XP, rachas y logros solo.

import { BEASTS, BOSSES, RELICS, STAGES, SHOP } from './world.js';
import { cleanMenu, dishTotals, firstOff, menuHabits, menuTargets, modeFor, omitted } from './menu.js';

import { tagsOf } from './magic.js';
export { BOSSES };
export const XP = { weigh: 10, habit: 10, meal: 10, perfect: 20, craving: 15, menu: 20, quest: 15, magic: 5, fish: 10, beast: 100, boss: 50, camp: 150 };
export const COINS = { beast: 60, camp: 100, reto: 30, boss: 50 };
export const MAX_QUESTS_XP = 2; // aventuras con puntos al día
export const MAX_OUT = 3;       // comidas fuera por semana que no rompen el caldero
export const MAX_CRAVINGS_XP = 3;
export const MAX_MEALS_XP = 4;
export const ACTIVE_MIN = 3;   // acciones para que un día cuente en la racha
export const MAX_SHIELDS = 2;
export const CAMPS = 10;

export const HABITS = [
  { id: 'steps', name: 'Pasos', icon: 'boot', type: 'number', target: 7000, unit: 'al día', on: true },
  { id: 'protein', name: 'Proteína en cada comida', icon: 'egg', type: 'count', target: 3, unit: 'comidas', on: true },
  { id: 'veg', name: 'Fruta y verdura', icon: 'leaf', type: 'count', target: 5, unit: 'raciones', on: true },
  { id: 'move', name: 'Entreno o 30 min activos', icon: 'bolt', type: 'check', target: 1, unit: '', on: true },
  { id: 'sleep', name: 'Dormir 7 horas', icon: 'moon', type: 'check', target: 1, unit: '', on: true },
  { id: 'kitchen', name: 'Sin picar tras la cena', icon: 'lock', type: 'check', target: 1, unit: '', on: true },
  { id: 'water', name: 'Agua', icon: 'drop', type: 'count', target: 6, unit: 'vasos', on: false },
  { id: 'nodrink', name: 'Sin alcohol ni refrescos', icon: 'glass', type: 'check', target: 1, unit: '', on: false },
];

export const RANKS = [
  [1, 'Aprendiz'], [3, 'Caminante'], [5, 'Explorador del valle'], [8, 'Rastreador'],
  [11, 'Domador de cumbres'], [14, 'Jinete de dragón'], [17, 'Guardián del faro'], [20, 'Leyenda viva'],
];

// ---------- fechas (cadenas AAAA-MM-DD en hora local) ----------
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
const utc = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const addDays = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
export function addYear(s) {
  const [y, m, d] = s.split('-');
  return m === '02' && d === '29' ? `${+y + 1}-02-28` : `${+y + 1}-${m}-${d}`;
}

export function parseNum(v) {
  const s = String(v).trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}

// ---------- estado ----------
const newReport = () => ({ name: '', note: '', weight: true, habits: true, last: null }); // informe al nutricionista
// habits: catálogo del usuario. days[fecha] = { h: {id: [valor, objetivo]}, n: retos activos, c: antojos }
export function newState({ start, startWeight, goalWeight, goalDate, profile = {}, habits = HABITS }) {
  return {
    v: 1, start, startWeight, goalWeight, goalDate, profile,
    habits: structuredClone(habits),
    weights: { [start]: startWeight },
    waist: {}, days: {}, meals: {}, health: {}, healthOn: false, report: newReport(), menu: null, menuDays: {}, picks: {}, pantry: [], sport: null, sportDays: {}, league: [], game: { best: 0, since: null, used: {}, stars: {}, daily: { n: 0, last: null } }, magicChests: {}, quests: {}, likes: {}, weekly: {}, chests: {}, owned: [], equip: { color: 'ember', hat: null }, dragon: '',
    rewards: {}, plans: [], seen: [], lastBackup: null,
  };
}

// Añade lo que falte a datos guardados con una versión anterior.
export function upgrade(s) {
  if (!s || typeof s !== 'object') return s;
  s.health ??= {}; s.healthOn ??= false; s.report ??= newReport();
  s.menu = s.menu ? cleanMenu(s.menu) : null; s.menuDays ??= {}; s.picks ??= {}; s.pantry ??= []; s.sport ??= null; s.sportDays ??= {}; s.league ??= []; s.game ??= { best: 0, since: null, used: {} }; s.game.stars ??= {}; s.game.daily ??= { n: 0, last: null }; s.magicChests ??= {}; s.quests ??= {}; s.likes ??= {};
  s.meals ??= {}; s.chests ??= {}; s.owned ??= []; s.equip ??= { color: 'ember', hat: null }; s.dragon ??= '';
  for (const w of Object.keys(s.weekly || {})) if (typeof s.weekly[w] !== 'object') delete s.weekly[w];
  return s;
}

export function isValidState(s) {
  const obj = (o) => o && typeof o === 'object' && !Array.isArray(o);
  const date = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(utc(d));
  const num = (n) => typeof n === 'number' && Number.isFinite(n);
  return !!(obj(s) && s.v === 1 && date(s.start) && date(s.goalDate) && s.goalDate > s.start
    && num(s.startWeight) && num(s.goalWeight) && s.startWeight > s.goalWeight
    && obj(s.profile) && obj(s.weights) && obj(s.waist) && obj(s.days) && obj(s.weekly) && obj(s.rewards)
    && Array.isArray(s.plans) && s.plans.every((p) => obj(p) && typeof p.if === 'string' && typeof p.then === 'string')
    && Array.isArray(s.seen) && Array.isArray(s.habits) && s.habits.length
    && s.habits.every((h) => obj(h) && /^[\w-]+$/.test(h.id) && typeof h.name === 'string' && num(h.target) && h.target > 0 && ['number', 'count', 'check'].includes(h.type))
    && obj(s.report) && typeof s.report.name === 'string' && typeof s.report.note === 'string' && (s.report.last === null || date(s.report.last))
    && (s.menu === null || obj(s.menu)) && Array.isArray(s.pantry) && obj(s.picks) && Object.entries(s.picks).every(([d, x]) => date(d) && obj(x) && Object.values(x).every((v) => typeof v === 'string')) && obj(s.menuDays) && Object.entries(s.menuDays).every(([d, n]) => date(d) && num(n))
    && (s.sport === null || (obj(s.sport) && typeof s.sport.name === 'string' && num(s.sport.kcal) && Array.isArray(s.sport.week) && s.sport.week.every(num) && date(s.sport.since)))
    && obj(s.sportDays) && Object.entries(s.sportDays).every(([d, x]) => date(d) && obj(x))
    && Array.isArray(s.league) && s.league.every((g) => obj(g) && /^[\w-]+$/.test(g.id) && date(g.date) && typeof g.rival === 'string' && /^(\d\d:\d\d)?$/.test(g.time) && Number.isInteger(g.boss) && !!BOSSES[g.boss])
    && new Set(s.league.map((g) => g.date)).size === s.league.length
    && obj(s.magicChests) && Object.entries(s.magicChests).every(([w, c]) => /^\d+$/.test(w) && obj(c) && num(c.coins))
    && obj(s.game) && obj(s.game.stars) && Object.values(s.game.stars).every((n) => [1, 2, 3].includes(n)) && num(s.game.best) && (s.game.since === null || date(s.game.since)) && obj(s.game.daily) && num(s.game.daily.n) && (s.game.daily.last === null || date(s.game.daily.last)) && obj(s.game.used) && Object.entries(s.game.used).every(([d, n]) => date(d) && num(n))
    && obj(s.likes) && Object.values(s.likes).every(num) && obj(s.quests) && Object.entries(s.quests).every(([d, a]) => date(d) && Array.isArray(a) && a.every((x) => typeof x === 'string'))
    && obj(s.health) && Object.entries(s.health).every(([d, x]) => date(d) && obj(x) && Object.values(x).every(num))
    && obj(s.meals) && Object.entries(s.meals).every(([d, a]) => date(d) && Array.isArray(a) && a.every((m) => obj(m)
      && typeof m.name === 'string' && /^[\w-]+$/.test(m.id) && num(m.kcal) && num(m.protein) && num(m.veg) && (m.ing == null || (Array.isArray(m.ing) && m.ing.every((x) => ['f', 'v', 'l', 'p'].includes(x)))) && (m.mn == null || /^[a-z0-9-]+$/.test(m.mn)) && (m.mo == null || (Array.isArray(m.mo) && m.mo.every((x) => typeof x === 'string')))))
    && obj(s.chests) && Object.entries(s.chests).every(([d, c]) => date(d) && obj(c) && num(c.coins))
    && Object.values(s.weekly).every((w) => obj(w) && num(w.hp) && BEASTS.some((b) => b.id === w.id))
    && Array.isArray(s.owned) && obj(s.equip) && typeof s.dragon === 'string'
    && Object.entries(s.weights).every(([d, w]) => date(d) && num(w))
    && Object.entries(s.waist).every(([d, w]) => date(d) && num(w))
    && Object.entries(s.days).every(([d, x]) => date(d) && obj(x) && obj(x.h) && num(x.n)
      && Object.values(x.h).every((e) => Array.isArray(e) && num(e[0]) && num(e[1]))));
}

export const activeHabits = (s) => s.habits.filter((h) => h.on);

// ---------- momento del día ----------
export const SLOTS = ['Desayuno', 'Media mañana', 'Comida', 'Merienda', 'Cena', 'Picoteo'];
const guess = (h) => (h < 5 ? 5 : h < 11 ? 0 : h < 13 ? 1 : h < 16.5 ? 2 : h < 20 ? 3 : 4);
// Momento de la comida: el elegido o, si se apuntó ese mismo día, el que sugiere la hora de registro (va en el id).
export function slotOf(m, date) {
  if (SLOTS[m.slot]) return m.slot;
  const t = new Date(parseInt(m.id.slice(1, -3), 36));
  return !Number.isNaN(+t) && iso(t) === date ? guess(t.getHours() + t.getMinutes() / 60) : -1;
}

// ---------- menú pautado ----------
export const modeOf = (s, date) => s.menuDays[date] ?? (s.menu && date >= s.menu.since ? s.menu.mode : null);
// Con menú, proteína y verdura no piden más de lo que el propio menú da ese día.
export function goalFor(s, date, h) {
  const n = s.menu && ['protein', 'veg'].includes(h.id) ? modeOf(s, date) : null;
  return n ? Math.max(1, Math.min(h.target, menuHabits(s.menu, n, PROTEIN_MIN)[h.id])) : h.target;
}
const retarget = (s, date) => { for (const id of ['protein', 'veg']) { const e = s.days[date]?.h[id], h = s.habits.find((x) => x.id === id); if (e && h) e[1] = goalFor(s, date, h); } };
export function setMenu(s, raw, date) {
  s.menu = raw && cleanMenu({ ...raw, since: date }); for (const o of [s.menuDays, s.picks]) for (const d of Object.keys(o)) if (d >= date) delete o[d]; s.pantry = []; retarget(s, date);
}
// Cambiarlo hoy lo deja como costumbre; en un día futuro solo afecta a ese día.
export function setMode(s, date, n, only = false) { s.menuDays[date] = n; if (!only) s.menu.mode = n; retarget(s, date); }
export function pick(s, date, slot, id) { (s.picks[date] ??= {})[slot] = id; }
export const OIL = 90; // kcal de una cucharada
export function eatDish(s, date, slot, id, { off, oil = false, detail = '' } = {}) {
  const n = modeFor(s.menu, modeOf(s, date)).n, dish = modeFor(s.menu, n).meals.find((x) => x.slot === slot)?.dishes.find((d) => d.id === id);
  if (!dish) return null;
  const out = off ?? firstOff(dish), t = dishTotals(dish, out), gone = omitted(dish, out);
  s.menuDays[date] ??= n;
  const m = addMeal(s, date, { ...t, ing: tagsOf(`${dish.items.filter((_, i) => !out.includes(i)).map((x) => x.n).join(', ')}, ${detail}`), kcal: t.kcal + (oil ? OIL : 0), name: detail.trim() ? `${dish.name}: ${detail.trim()}`.slice(0, 100) : dish.name });
  m.slot = slot; m.mn = id; if (gone.length) m.mo = gone;
  return m;
}
// Comer fuera también es vivir: las primeras de cada semana natural cuentan como comodín.
const monday = (d) => addDays(d, -((new Date(utc(d)).getUTCDay() + 6) % 7));
export function outsUsed(s, date) { let n = 0; for (let d = monday(date); d <= date; d = addDays(d, 1)) n += (s.meals[d] || []).filter((m) => m.out).length; return n; }
export function eatOut(s, date, slot, meal) {
  s.menuDays[date] ??= modeFor(s.menu, modeOf(s, date)).n;
  const m = addMeal(s, date, meal); m.slot = slot; m.out = 1; return m;
}
// Caldero completo: todas las comidas previstas, sean 2, 3 o 4, salieron del menú o de un comodín.
export function menuDone(s, date) {
  const n = s.menuDays[date], all = s.meals[date] || []; if (!n) return false;
  let left = all.some((m) => m.out) ? MAX_OUT - (outsUsed(s, date) - all.filter((m) => m.out).length) : 0;
  return new Set(all.filter((m) => m.mn || (m.out && left-- > 0)).map((m) => m.slot)).size >= n;
}
// Pasa el tentempié de media mañana a la tarde, o al revés, desde `date`.
export function moveSnack(s, from, date) {
  const to = from === 1 ? 3 : 1;
  for (const m of s.menu.modes) if (!m.meals.some((x) => x.slot === to)) { for (const x of m.meals) if (x.slot === from) x.slot = to; m.meals.sort((a, b) => a.slot - b.slot); }
  for (const [d, p] of Object.entries(s.picks)) if (d >= date && p[from]) { p[to] = p[from]; delete p[from]; }
}
export function addQuest(s, date, id) { (s.quests[date] ??= []).push(id); }

// ---------- retos de la semana (misma semana que la bestia) ----------
export function weekGoals(s, w) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(s.start, w * 7 + i)), count = (f) => days.filter(f).length;
  const weekend = (d) => [0, 6].includes(new Date(utc(d)).getUTCDay());
  return [
    { id: 'cenas', name: 'Señor de la cena', text: 'Apunta la cena 5 días', have: count((d) => (s.meals[d] || []).some((m) => slotOf(m, d) === 4 && !m.sp)), need: 5 },
    { id: 'finde', name: 'Finde en pie', text: 'Sábado y domingo activos', have: count((d) => weekend(d) && dayStats(s, d).active), need: 2 },
    { id: 'verde', name: 'Ni una hervida', text: '3 raciones de fruta o verdura, 4 días', have: count((d) => (s.days[d]?.h.veg?.[0] || 0) >= 3), need: 4 },
  ].map((g) => ({ ...g, have: Math.min(g.have, g.need), got: g.have >= g.need }));
}

export function setHabit(s, date, id, value) {
  const habit = s.habits.find((h) => h.id === id);
  const day = (s.days[date] ??= { h: {}, n: 0, c: 0 });
  if (value > 0) day.h[id] = [value, goalFor(s, date, habit)]; else delete day.h[id];
  day.n = activeHabits(s).length;
}

export function addCraving(s, date) {
  const day = (s.days[date] ??= { h: {}, n: activeHabits(s).length, c: 0 });
  day.c = (day.c || 0) + 1;
}

// ---------- comidas ----------
// Una comida apuntada rellena sola las misiones de proteína y de fruta y verdura.
export const PROTEIN_MIN = 20;
function bump(s, date, id, n) {
  if (!n || !s.habits.find((h) => h.id === id)?.on) return 0;
  setHabit(s, date, id, Math.max(0, (s.days[date]?.h[id]?.[0] || 0) + n));
  return n;
}
export function addMeal(s, date, { name, kcal, protein = 0, veg = 0, ing = tagsOf(name) }, id = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`) {
  const meal = { id, name, kcal: Math.round(kcal), protein: Math.round(protein), veg: Math.round(veg) };
  if (ing.length) meal.ing = [...ing];
  meal.fp = bump(s, date, 'protein', meal.protein >= PROTEIN_MIN ? 1 : 0);
  meal.fv = bump(s, date, 'veg', meal.veg);
  (s.meals[date] ??= []).push(meal);
  return meal;
}
export function removeMeal(s, date, id) {
  const m = (s.meals[date] || []).find((x) => x.id === id);
  if (!m) return;
  bump(s, date, 'protein', -(m.fp || 0)); bump(s, date, 'veg', -(m.fv || 0));
  s.meals[date] = s.meals[date].filter((x) => x.id !== id);
  if (!s.meals[date].length) delete s.meals[date];
}
// Corregir conserva el sitio en la lista y ajusta las misiones que la comida había rellenado.
export function updateMeal(s, date, id, data) {
  const i = (s.meals[date] || []).findIndex((x) => x.id === id);
  if (i < 0) return;
  const { slot, mn, mo, sp, out, ing = [], ph } = s.meals[date][i];
  removeMeal(s, date, id);
  const m = addMeal(s, date, { ing, ...data }, id);
  if (slot != null) m.slot = slot; if (mn) m.mn = mn; if (mo) m.mo = mo; if (sp) m.sp = sp; if (out) m.out = out; if (ph) m.ph = ph;
  m.ed = Date.now();
  s.meals[date].pop(); s.meals[date].splice(i, 0, m);
}
// Marca o quita un ingrediente mágico. Si es fruta o verdura, ajusta también las raciones.
export function toggleIng(s, date, id, code) {
  const m = s.meals[date]?.find((x) => x.id === id); if (!m) return;
  const old = m.ing || [], ing = old.includes(code) ? old.filter((x) => x !== code) : [...old, code], n = (a) => a.filter((x) => x === 'f' || x === 'v').length;
  const veg = n(ing) > n(old) ? Math.max(m.veg, n(ing)) : n(ing) < n(old) && m.veg === n(old) ? n(ing) : m.veg;
  updateMeal(s, date, id, { name: m.name, kcal: m.kcal, protein: m.protein, veg, ing });
}
// Cuenta la variedad del día, no la cantidad. El pescado vale el doble.
export const magicOf = (s, date) => new Set((s.meals[date] || []).flatMap((m) => m.ing || []));
export const magicWeek = (s, w) => new Set(Array.from({ length: 7 }, (_, i) => [...magicOf(s, addDays(s.start, w * 7 + i))]).flat());
const magicXP = (s, date) => [...magicOf(s, date)].reduce((a, k) => a + (k === 'p' ? XP.fish : XP.magic), 0);
// Llamas del plato: una por apuntarlo, otra por la proteína y otra por la fruta o verdura.
// No puntúa las calorías a propósito: comer menos nunca da premio.
export const flames = (m) => ({ protein: m.protein >= PROTEIN_MIN, veg: m.veg >= 1, n: 1 + (m.protein >= PROTEIN_MIN) + (m.veg >= 1) });
export const mealTotals = (s, date) => (s.meals[date] || []).reduce((a, m) => ({ n: a.n + 1, kcal: a.kcal + m.kcal, protein: a.protein + m.protein }), { n: 0, kcal: 0, protein: 0 });
// Tus comidas más repetidas de los últimos 60 días, para apuntarlas con un toque.
export function frequentMeals(s, now, max = 6) {
  const by = new Map();
  for (const d of Object.keys(s.meals).filter((x) => x >= addDays(now, -60)).sort()) for (const m of s.meals[d]) {
    const k = m.name.trim().toLowerCase();
    const p = by.get(k), count = (p?.count || 0) + 1;
    // El mismo día manda la última corrección, aunque haya otra igual apuntada después.
    by.set(k, p && p.last === d && (p.ed || 0) > (m.ed || 0) ? { ...p, count } : { ...m, count, last: d });
  }
  return [...by.values()].sort((a, b) => b.count - a.count || (a.last < b.last ? 1 : -1)).slice(0, max);
}

const isDone = (e) => !!e && e[0] >= e[1];

export function dayStats(s, date) {
  const day = s.days[date];
  const done = day ? Object.values(day.h).filter(isDone).length : 0;
  const weighed = s.weights[date] != null;
  const perfect = !!day && day.n > 0 && done >= day.n;
  const cravings = day?.c || 0;
  const meals = s.meals[date]?.length || 0;
  const menu = menuDone(s, date);
  const xp = (menu ? XP.menu : 0) + Math.min(meals, MAX_MEALS_XP) * XP.meal + done * XP.habit + (weighed ? XP.weigh : 0) + (perfect ? XP.perfect : 0)
    + Math.min(cravings, MAX_CRAVINGS_XP) * XP.craving + Math.min(s.quests[date]?.length || 0, MAX_QUESTS_XP) * XP.quest + magicXP(s, date);
  return { done, weighed, perfect, cravings, meals, menu, xp, active: done + (weighed ? 1 : 0) + (meals ? 1 : 0) >= ACTIVE_MIN };
}

// ---------- racha: cada 7 días activos ganas un refugio que cubre un día en blanco ----------
export function streak(s, now) {
  let cur = 0, best = 0, shields = 0, run = 0, gap = 0, comeback = false;
  const covered = [];
  for (let d = s.start; d <= now; d = addDays(d, 1)) {
    if (dayStats(s, d).active) {
      if (gap >= 3) comeback = true;
      gap = 0; cur++; run++;
      if (run % 7 === 0) shields = Math.min(MAX_SHIELDS, shields + 1);
      best = Math.max(best, cur);
    } else if (d !== now) { // hoy todavía no ha terminado
      gap++;
      if (cur > 0 && shields > 0) { shields--; covered.push(d); }
      else { cur = 0; run = 0; }
    }
  }
  return { cur, best, shields, covered, comeback };
}

// ---------- peso ----------
// Media móvil exponencial: suaviza las oscilaciones diarias por agua y sal.
export function trend(s) {
  const pts = Object.keys(s.weights).sort().map((d) => ({ date: d, weight: s.weights[d] }));
  let t = null, prev = null;
  for (const p of pts) {
    if (t == null) t = p.weight;
    else t += (p.weight - t) * (1 - 0.85 ** diffDays(prev, p.date));
    p.trend = t; prev = p.date;
  }
  return pts;
}

export function camps(s, pts = trend(s)) {
  const total = s.startWeight - s.goalWeight;
  return Array.from({ length: CAMPS }, (_, i) => {
    // toFixed evita que la aritmética flotante deje la cumbre en 90,0000001
    const weight = Number((s.startWeight - (total * (i + 1)) / CAMPS).toFixed(2));
    return { n: i + 1, weight, date: pts.find((p) => p.trend <= weight + 1e-9)?.date ?? null };
  });
}

export const plannedWeight = (s, date) => {
  const f = Math.min(1, Math.max(0, diffDays(s.start, date) / diffDays(s.start, s.goalDate)));
  return s.startWeight - (s.startWeight - s.goalWeight) * f;
};

// Ritmo de las últimas 4 semanas por regresión lineal. null si aún hay pocos datos.
export function pace(s, now) {
  const from = addDays(now, -28);
  const pts = Object.entries(s.weights).filter(([d]) => d >= from && d <= now)
    .map(([d, w]) => [diffDays(from, d), w]).sort((a, b) => a[0] - b[0]);
  if (pts.length < 5 || pts.at(-1)[0] - pts[0][0] < 13) return null;
  const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const slope = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  const cur = trend(s).at(-1).trend;
  const perWeek = slope * 7;
  let eta = null;
  if (perWeek < -0.05 && cur > s.goalWeight) {
    const days = Math.ceil((cur - s.goalWeight) / -slope);
    if (days < 365 * 5) eta = addDays(now, days);
  }
  return { perWeek, eta };
}

// Comprueba el objetivo antes de aceptarlo.
export function checkPlan({ start, startWeight, goalWeight, goalDate, height, age }) {
  if (!(startWeight >= 40 && startWeight <= 350)) return { ok: false, msg: 'Escribe tu peso actual en kg, por ejemplo 104,5.' };
  if (!(height >= 130 && height <= 230)) return { ok: false, msg: 'Escribe tu altura en cm, por ejemplo 178.' };
  if (!(age >= 1 && age <= 110)) return { ok: false, msg: 'Escribe tu edad en años.' };
  if (age < 18) return { ok: false, msg: 'Esta app es solo para adultos. Si eres menor, habla con tu pediatra o médico.' };
  if (!(goalWeight >= 40 && goalWeight < startWeight)) return { ok: false, msg: 'El peso objetivo tiene que ser menor que el actual.' };
  if (goalWeight / (height / 100) ** 2 < 18.5) return { ok: false, msg: 'Ese objetivo queda por debajo de un peso saludable para tu altura. Elige uno más alto.' };
  if (!goalDate || diffDays(start, goalDate) < 28) return { ok: false, msg: 'Elige una fecha al menos 4 semanas después del inicio.' };
  const perWeek = (startWeight - goalWeight) / (diffDays(start, goalDate) / 7);
  const limit = Math.min(1, startWeight * 0.01);
  if (perWeek > limit) {
    const safeDate = addDays(start, Math.ceil(((startWeight - goalWeight) / limit) * 7));
    return { ok: false, perWeek, safeDate, msg: 'Ese ritmo es demasiado rápido para hacerlo de forma segura.' };
  }
  return { ok: true, perWeek };
}

// Orientación de energía (Mifflin-St Jeor) y proteína. Es una estimación, no una pauta médica.
// ---------- deporte habitual ----------
// sport: { name, kcal: comida extra ese día, week: días fijos (lunes = 0), since }
// sportDays[fecha]: { on: juego o no ese día, res: 'g' ganado | 'p' perdido | 'j' jugado, mv: la misión la marcó el partido }
export function setSport(s, sport, date) { s.sport = sport && { ...sport, since: s.sport?.since ?? date }; }
export function sportOn(s, date) {
  const m = matchOn(s, date); if (!m && (!s.sport || date < s.sport.since)) return false;
  const x = s.sportDays[date]; return !!x?.res || (x?.on ?? !!m) || (x?.on == null && s.sport.week.includes((new Date(utc(date)).getUTCDay() + 6) % 7));
}
export function setSportDay(s, date, on) { undoSport(s, date); s.sportDays[date] = { on }; }
// Ganar o perder vale lo mismo: cuenta haber jugado, y rellena la misión de moverse.
export function playSport(s, date, res) {
  const x = (s.sportDays[date] ??= {}), move = s.habits.find((h) => h.id === 'move' && h.on);
  if (move && !s.days[date]?.h.move) { setHabit(s, date, 'move', 1); x.mv = 1; }
  x.on = true; x.res = res;
}
export function undoSport(s, date) {
  const x = s.sportDays[date]; if (!x?.res && !x?.hurt) return;
  if (x.mv) setHabit(s, date, 'move', 0); delete x.res; delete x.mv; if (x.hurt) { delete x.hurt; delete x.on; }
}
// Día con molestias: descansar cumple la misión de moverse, para que parar no cueste nada.
export function restDay(s, date) {
  setSportDay(s, date, false); const x = s.sportDays[date]; x.hurt = 1;
  if (s.habits.some((h) => h.id === 'move' && h.on) && !s.days[date]?.h.move) { setHabit(s, date, 'move', 1); x.mv = 1; }
}
// ---------- liga: cada enfrentamiento es un combate contra una bestia mayor ----------
// league: [{ id, date, time: 'HH:MM' o '', rival, boss }], por fecha. El resultado vive en sportDays.
export const matchOn = (s, date) => (s.sport && s.league.find((g) => g.date === date)) || null;
export const matchResult = (s, g) => s.sportDays[g.date]?.res || null;
export const nextMatch = (s, now) => (s.sport && s.league.find((g) => g.date >= now && !matchResult(s, g))) || null;
// Crea o cambia un enfrentamiento. Devuelve null si ese día ya hay otro.
export function saveMatch(s, { id, date, time = '', rival = '' }) {
  if (s.league.some((g) => g.date === date && g.id !== id)) return null;
  let g = s.league.find((x) => x.id === id);
  if (!g) { // bestias en orden, sin repetir hasta agotarlas
    const used = BOSSES.map((_, i) => s.league.filter((x) => x.boss === i).length);
    g = { id: `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, boss: used.indexOf(Math.min(...used)) }; s.league.push(g);
  }
  if (g.date !== date && s.sportDays[date] && !s.sportDays[date].res) setSportDay(s, date, true);
  Object.assign(g, { date, time, rival }); s.league.sort((a, b) => (a.date < b.date ? -1 : 1)); return g;
}
export function deleteMatch(s, id) { s.league = s.league.filter((g) => g.id !== id); }
// Prepararse golpea antes de empezar: dormir, comer y merendar quitan 20 de vida cada uno. Jugar hace el resto.
export function duel(s, date) {
  const g = matchOn(s, date); if (!g) return null;
  const all = s.meals[date] || [], res = matchResult(s, g), early = !!g.time && g.time < '14:00';
  const prep = [
    ...(s.habits.some((h) => h.id === 'sleep' && h.on) ? [{ id: 'sleep', name: 'Dormir 7 horas', got: !!s.days[date]?.h.sleep?.[0] }] : []),
    { id: 'eat', name: early ? 'Desayunar' : 'Comer bien', got: all.some((m) => !m.sp && slotOf(m, date) >= 0 && slotOf(m, date) <= (early ? 1 : 2)) },
    { id: 'snack', name: 'Comer algo antes', got: all.some((m) => m.sp === 'a') },
  ];
  const hp = res === 'p' ? 1 : res ? 0 : 100 - 20 * prep.filter((x) => x.got).length;
  return { ...g, res, prep, hp, beast: BOSSES[g.boss] };
}
export const trophies = (s) => s.league.map((g) => ({ ...g, res: matchResult(s, g), beast: BOSSES[g.boss] })).filter((g) => g.res);

// ---------- la pista del dragón: una partida por momento de comida apuntado ----------
// No da XP, monedas ni racha. Cuenta el momento, no la cantidad, para que picar más no abra más partidas.
export const MAX_GAMES = 5; // las que se guardan de un día para otro
export function gamesLeft(s, now) {
  let left = 0;
  for (let d = s.game.since ?? now; d <= now; d = addDays(d, 1)) {
    const slots = new Set((s.meals[d] || []).map((m) => slotOf(m, d)).filter((x) => x !== 5));
    left = Math.max(0, Math.min(MAX_GAMES, left) + slots.size - (s.game.used[d] || 0));
  }
  return left;
}
export function startGame(s, now) { s.game.used[now] = (s.game.used[now] || 0) + 1; }
// Escalera de rivales: cada victoria abre el siguiente. Se guardan las mejores estrellas de cada uno.
export function ladder(s, ids) { const st = s.game.stars; return ids.map((id, i) => ({ id, stars: st[id] || 0, open: !i || !!st[id] || !!st[ids[i - 1]] })); }
export function endDuel(s, ids, id, win, stars) {
  const next = ids[ids.indexOf(id) + 1], was = !!s.game.stars[id]; if (win) s.game.stars[id] = Math.max(s.game.stars[id] || 0, stars);
  return { opened: win && !was && !!next && !s.game.stars[next] };
}
// Reto de hoy: se cuenta una vez al día. Sin racha: si no se juega, no se pierde nada.
export function endDaily(s, now, win) { const d = s.game.daily; if (win && d.last !== now) { d.n++; d.last = now; } return d.n; }
// Golpes preparados: lo que se ha comido hoy o ayer. La llamarada siempre está.
export const powersReady = (s, now) => ['fire', ...['f', 'v', 'l', 'p'].filter((k) => magicOf(s, now).has(k) || magicOf(s, addDays(now, -1)).has(k))];

export const sportExtra = (s, date) => (s.menu && modeOf(s, date) && sportOn(s, date) ? s.sport.kcal : 0);
export function sportSummary(s) {
  const r = Object.values(s.sportDays).map((x) => x.res).filter(Boolean); return { played: r.length, won: r.filter((x) => x === 'g').length, lost: r.filter((x) => x === 'p').length };
}

// Qué daría de sí cada forma de comer del menú hasta la fecha objetivo, seguida todos los días.
// Suma 2 cucharadas de aceite y recalcula el gasto según baja el peso. Es una fórmula: orienta, no promete.
export function menuForecast(s, now) {
  if (!s.menu || !s.profile.height || !s.profile.age) return null;
  const w0 = trend(s).at(-1).trend; if (w0 <= s.goalWeight) return null;
  return s.menu.modes.map((m) => {
    const kcal = menuTargets(s.menu, m.n).kcal + 2 * OIL + (s.sport ? s.sport.kcal * s.sport.week.length / 7 : 0), perWeek = (kcal - tdee(s, w0)) * 7 / 7700;
    let w = w0, eta = null; const end = s.goalDate > now ? diffDays(now, s.goalDate) : 0;
    for (let i = 1; i <= Math.max(end, 730) && !eta; i++) { w += (kcal - tdee(s, w)) / 7700; if (w <= s.goalWeight) eta = addDays(now, i); }
    return { n: m.n, kcal, perWeek, eta, inTime: !!eta && eta <= s.goalDate, fast: -perWeek > Math.min(1, w0 * 0.01) };
  });
}
function tdee(s, w) {
  const { sex, age, height, activity } = s.profile;
  return (10 * w + 6.25 * height - 5 * age + (sex === 'm' ? 5 : sex === 'f' ? -161 : -78)) * (activity || 1.375);
}
export function nutrition(s, now) {
  const { sex, age, height } = s.profile;
  if (!height || !age) return null;
  const w = trend(s).at(-1).trend;
  const spend = tdee(s, w);
  const weeksLeft = Math.max(4, diffDays(now, s.goalDate) / 7);
  const need = Math.max(0, w - s.goalWeight) / weeksLeft * 7700 / 7;
  const floor = sex === 'm' ? 1500 : sex === 'f' ? 1200 : 1400;
  const r = (x, n) => Math.round(x / n) * n;
  const menu = s.menu && modeOf(s, now) ? menuTargets(s.menu, modeOf(s, now)) : null, extra = sportExtra(s, now);
  return {
    maintain: r(spend, 50),
    kcal: r(Math.max(floor, spend - Math.min(750, need)), 50),
    protein: [r(s.goalWeight * 1.2, 5), r(s.goalWeight * 1.6, 5)],
    ...(menu ? { ...menu, kcal: menu.kcal + extra, extra, menu: true } : {}), // manda el menú del nutricionista, más el extra de los días de deporte
  };
}

// ---------- bestia semanal ----------
export const weekIndex = (s, date) => Math.floor(diffDays(s.start, date) / 7);
const weekDays = (s, week) => Array.from({ length: 7 }, (_, i) => addDays(s.start, week * 7 + i));

// La vida se ajusta a tu semana anterior: exigente, pero siempre alcanzable a tu ritmo.
export function pickBeast(s, week) {
  const on = new Set([...activeHabits(s).map((h) => h.id), 'weigh', 'meals']);
  const pool = BEASTS.filter((b) => on.has(b.weak));
  const last = week > 0 ? weekDays(s, week - 1).reduce((a, d) => a + dayStats(s, d).xp, 0) : 0;
  const hp = week > 0 ? Math.min(650, Math.max(200, Math.round((last * 0.9) / 10) * 10)) : 250;
  return { id: pool[week % pool.length].id, hp };
}

// Cada punto de experiencia del día es un punto de daño, y el punto débil golpea doble.
export function dayDamage(s, date, weak) {
  const st = dayStats(s, date);
  const extra = weak === 'weigh' ? (st.weighed ? XP.weigh : 0)
    : weak === 'meals' ? Math.min(st.meals, MAX_MEALS_XP) * XP.meal
      : isDone(s.days[date]?.h[weak]) ? XP.habit : 0;
  return st.xp + extra;
}
export function beastState(s, week) {
  const w = s.weekly[week], b = w && BEASTS.find((x) => x.id === w.id);
  if (!b) return null;
  const dmg = weekDays(s, week).reduce((a, d) => a + dayDamage(s, d, b.weak), 0);
  return { ...b, max: w.hp, hp: Math.max(0, w.hp - dmg), dead: dmg >= w.hp };
}

// ---------- cofres: uno por día activo ----------
function rand(seed) { // determinista, para que recargar no cambie el botín
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const pendingChests = (s, now) => Array.from({ length: 7 }, (_, i) => addDays(now, i - 6))
  .filter((d) => d >= s.start && !s.chests[d] && dayStats(s, d).active)
  .concat([-1, 0].map((i) => weekIndex(s, now) + i).filter((w) => w >= 0 && !s.magicChests[w] && magicWeek(s, w).size === 4).map((w) => `w${w}`)); // semana con los cuatro ingredientes
export const relicsOwned = (s) => new Set([...Object.values(s.chests), ...Object.values(s.magicChests)].map((c) => c.relic).filter(Boolean));
export function openChest(s, date) {
  const w = /^w\d+$/.test(date) ? +date.slice(1) : null;
  if (w != null ? s.magicChests[w] || magicWeek(s, w).size < 4 : s.chests[date] || !dayStats(s, date).active) return null;
  const n = Object.keys(s.chests).length + Object.keys(s.magicChests).length, have = relicsOwned(s);
  const left = RELICS.filter((r) => !have.has(r.id));
  const loot = { coins: (w != null ? 40 : 10) + Math.floor(rand(`${date}c${n}`) * 21) };
  if (left.length && (n === 0 || rand(`${date}r${n}`) < 0.25)) loot.relic = left[Math.floor(rand(`${date}w${n}`) * left.length)].id;
  if (w != null) s.magicChests[w] = loot; else s.chests[date] = loot;
  return loot;
}

// ---------- dragón: crece con tus días activos y nunca enferma ni muere ----------
export function dragonStage(days) {
  const i = STAGES.findLastIndex((x) => days >= x.days), next = STAGES[i + 1] || null;
  return { index: i, name: STAGES[i].name, next, left: next ? next.days - days : 0 };
}
export function buy(s, id, coins) {
  const it = SHOP.find((x) => x.id === id);
  if (!it) return false;
  if (it.cost && !s.owned.includes(id)) {
    if (coins < it.cost) return false;
    s.owned.push(id);
  }
  s.equip[it.kind] = it.kind === 'hat' && s.equip.hat === id ? null : id;
  return true;
}

// ---------- niveles ----------
export const xpForLevel = (l) => 55 * l * (l - 1);
export function levelOf(xp) {
  let l = 1;
  while (xpForLevel(l + 1) <= xp) l++;
  return { level: l, rank: RANKS.filter(([n]) => n <= l).at(-1)[1], into: xp - xpForLevel(l), size: xpForLevel(l + 1) - xpForLevel(l) };
}

// ---------- resumen completo ----------
export function summary(s, now) {
  const pts = trend(s);
  const cs = camps(s, pts);
  const current = pts.at(-1).trend;
  const st = streak(s, now);
  let xp = 0, perfect = 0, cravings = 0, steps = 0, activeDays = 0, meals = 0;
  const dates = new Set([...Object.keys(s.days), ...Object.keys(s.weights), ...Object.keys(s.meals), ...Object.keys(s.quests)]);
  for (const d of dates) {
    const x = dayStats(s, d);
    xp += x.xp; perfect += x.perfect; cravings += x.cravings; activeDays += x.active; meals += x.meals;
    steps += s.days[d]?.h.steps?.[0] || 0;
  }
  const beasts = Object.keys(s.weekly).filter((w) => beastState(s, +w)?.dead).length;
  const reached = cs.filter((c) => c.date).length;
  const bosses = trophies(s).length;
  xp += beasts * XP.beast + reached * XP.camp + bosses * XP.boss;
  let retos = 0; for (let w = 0; w <= weekIndex(s, now); w++) retos += weekGoals(s, w).filter((g) => g.got).length;
  const coins = retos * COINS.reto + bosses * COINS.boss + [...Object.values(s.chests), ...Object.values(s.magicChests)].reduce((a, c) => a + c.coins, 0) + beasts * COINS.beast + reached * COINS.camp
    - s.owned.reduce((a, id) => a + (SHOP.find((x) => x.id === id)?.cost || 0), 0);
  const stage = dragonStage(activeDays);
  const lv = levelOf(xp);
  const low = Math.min(...pts.map((p) => p.trend));
  const lostPct = (1 - low / s.startWeight) * 100;
  const progress = Math.min(1, Math.max(0, (s.startWeight - current) / (s.startWeight - s.goalWeight)));
  const B = (id, name, text, have, need) => ({ id, name, text, have: Math.min(have, need), need, got: have >= need });
  const badges = [
    B('first', 'Primer paso', 'Completa tu primer día activo', st.best, 1),
    B('streak7', 'Una semana en ruta', 'Racha de 7 días', st.best, 7),
    B('streak30', 'Mes de hierro', 'Racha de 30 días', st.best, 30),
    B('streak100', 'Cien amaneceres', 'Racha de 100 días', st.best, 100),
    B('comeback', 'El regreso', 'Vuelve tras 3 días o más de parón', +st.comeback, 1),
    B('perfect10', 'Diez de diez', '10 días perfectos', perfect, 10),
    B('crave10', 'Mente fría', 'Supera 10 antojos', cravings, 10),
    B('beast5', 'Cazabestias', 'Derrota a 5 bestias', beasts, 5),
    B('boss1', 'Primer duelo', 'Juega un partido de liga', bosses, 1),
    B('boss10', 'Leyenda de la liga', 'Juega 10 partidos de liga', bosses, 10),
    B('hatch', 'Ha nacido', 'Haz eclosionar tu huevo', activeDays, 3),
    B('meals50', 'Cronista del banquete', 'Apunta 50 comidas', meals, 50),
    B('steps100', 'Travesía', '100.000 pasos en total', steps, 1e5),
    B('steps1m', 'Un millón', '1.000.000 de pasos en total', steps, 1e6),
    B('pct5', 'Menos 5 %', 'Pierde el 5 % de tu peso inicial', Math.floor(lostPct * 10 + 1e-6) / 10, 5),
    B('half', 'Media montaña', 'Llega al Mirador del Gigante', reached, 5),
    B('summit', 'Cumbre', 'Alcanza tu peso objetivo', reached, CAMPS),
    B('level10', 'Veterano', 'Llega al nivel 10', lv.level, 10),
  ];
  return { pts, camps: cs, current, progress, reached, next: cs.find((c) => !c.date) || null, streak: st, xp, level: lv, badges, perfect, cravings, steps, beasts, coins: Math.max(0, coins), activeDays, meals, stage };
}

// Comparación de los últimos 7 días con los 7 anteriores.
export function weekReview(s, now) {
  const pts = trend(s);
  const at = (d) => pts.filter((p) => p.date <= d).at(-1)?.trend ?? null;
  const span = (end) => {
    let active = 0, steps = 0, n = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDays(end, -i);
      active += dayStats(s, d).active;
      const v = s.days[d]?.h.steps?.[0];
      if (v) { steps += v; n++; }
    }
    return { active, steps: n ? Math.round(steps / n) : null };
  };
  const cur = at(now), prev = at(addDays(now, -7));
  return { change: cur != null && prev != null ? cur - prev : null, now: span(now), before: span(addDays(now, -7)) };
}
