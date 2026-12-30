// Reglas del juego y cálculos. Sin DOM: todo son funciones puras sobre `state`,
// así que corregir o borrar un registro recalcula XP, rachas y logros solo.

export const XP = { weigh: 10, habit: 10, perfect: 20, craving: 15, challenge: 100, camp: 150 };
export const MAX_CRAVINGS_XP = 3;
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

export const CHALLENGES = [
  { id: 'steps5', habit: 'steps', need: 5, name: 'Piernas de montaña', text: 'Cumple tus pasos 5 días' },
  { id: 'weigh5', habit: 'weigh', need: 5, name: 'Altímetro calibrado', text: 'Pésate 5 días' },
  { id: 'move3', habit: 'move', need: 3, name: 'Tres ascensos', text: 'Entrena o muévete 30 min, 3 días' },
  { id: 'veg4', habit: 'veg', need: 4, name: 'Mochila verde', text: 'Completa fruta y verdura 4 días' },
  { id: 'kitchen5', habit: 'kitchen', need: 5, name: 'Cocina cerrada', text: 'No piques tras la cena 5 días' },
  { id: 'perfect2', habit: 'perfect', need: 2, name: 'Cielo despejado', text: 'Consigue 2 días perfectos' },
  { id: 'sleep5', habit: 'sleep', need: 5, name: 'Buen vivac', text: 'Duerme 7 horas 5 noches' },
  { id: 'protein5', habit: 'protein', need: 5, name: 'Combustible', text: 'Proteína en cada comida 5 días' },
];

export const RANKS = [
  [1, 'Paseante'], [3, 'Excursionista'], [5, 'Senderista'], [8, 'Montañero'],
  [11, 'Escalador'], [14, 'Alpinista'], [17, 'Guía de alta montaña'], [20, 'Leyenda de la cumbre'],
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
// habits: catálogo del usuario. days[fecha] = { h: {id: [valor, objetivo]}, n: retos activos, c: antojos }
export function newState({ start, startWeight, goalWeight, goalDate, profile = {}, habits = HABITS }) {
  return {
    v: 1, start, startWeight, goalWeight, goalDate, profile,
    habits: structuredClone(habits),
    weights: { [start]: startWeight },
    waist: {}, days: {}, weekly: {}, rewards: {}, plans: [], seen: [], lastBackup: null,
  };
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
    && Object.entries(s.weights).every(([d, w]) => date(d) && num(w))
    && Object.entries(s.waist).every(([d, w]) => date(d) && num(w))
    && Object.entries(s.days).every(([d, x]) => date(d) && obj(x) && obj(x.h) && num(x.n)
      && Object.values(x.h).every((e) => Array.isArray(e) && num(e[0]) && num(e[1]))));
}

export const activeHabits = (s) => s.habits.filter((h) => h.on);

export function setHabit(s, date, id, value) {
  const habit = s.habits.find((h) => h.id === id);
  const day = (s.days[date] ??= { h: {}, n: 0, c: 0 });
  if (value > 0) day.h[id] = [value, habit.target]; else delete day.h[id];
  day.n = activeHabits(s).length;
}

export function addCraving(s, date) {
  const day = (s.days[date] ??= { h: {}, n: activeHabits(s).length, c: 0 });
  day.c = (day.c || 0) + 1;
}

const isDone = (e) => !!e && e[0] >= e[1];

export function dayStats(s, date) {
  const day = s.days[date];
  const done = day ? Object.values(day.h).filter(isDone).length : 0;
  const weighed = s.weights[date] != null;
  const perfect = !!day && day.n > 0 && done >= day.n;
  const cravings = day?.c || 0;
  const xp = done * XP.habit + (weighed ? XP.weigh : 0) + (perfect ? XP.perfect : 0)
    + Math.min(cravings, MAX_CRAVINGS_XP) * XP.craving;
  return { done, weighed, perfect, cravings, xp, active: done + (weighed ? 1 : 0) >= ACTIVE_MIN };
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
export function nutrition(s, now) {
  const { sex, age, height, activity } = s.profile;
  if (!height || !age) return null;
  const w = trend(s).at(-1).trend;
  const adj = sex === 'm' ? 5 : sex === 'f' ? -161 : -78;
  const tdee = (10 * w + 6.25 * height - 5 * age + adj) * (activity || 1.375);
  const weeksLeft = Math.max(4, diffDays(now, s.goalDate) / 7);
  const need = Math.max(0, w - s.goalWeight) / weeksLeft * 7700 / 7;
  const floor = sex === 'm' ? 1500 : sex === 'f' ? 1200 : 1400;
  const r = (x, n) => Math.round(x / n) * n;
  return {
    maintain: r(tdee, 50),
    kcal: r(Math.max(floor, tdee - Math.min(750, need)), 50),
    protein: [r(s.goalWeight * 1.2, 5), r(s.goalWeight * 1.6, 5)],
  };
}

// ---------- reto semanal ----------
export const weekIndex = (s, date) => Math.floor(diffDays(s.start, date) / 7);

export function pickChallenge(s, week) {
  const on = new Set(activeHabits(s).map((h) => h.id));
  const pool = CHALLENGES.filter((c) => c.habit === 'weigh' || c.habit === 'perfect' || on.has(c.habit));
  return pool[week % pool.length].id;
}

export function challengeProgress(s, week) {
  const c = CHALLENGES.find((x) => x.id === s.weekly[week]);
  if (!c) return null;
  let have = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(s.start, week * 7 + i);
    if (c.habit === 'weigh') have += s.weights[d] != null;
    else if (c.habit === 'perfect') have += dayStats(s, d).perfect;
    else have += isDone(s.days[d]?.h[c.habit]);
  }
  return { ...c, have, done: have >= c.need };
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
  let xp = 0, perfect = 0, cravings = 0, steps = 0;
  const dates = new Set([...Object.keys(s.days), ...Object.keys(s.weights)]);
  for (const d of dates) {
    const x = dayStats(s, d);
    xp += x.xp; perfect += x.perfect; cravings += x.cravings;
    steps += s.days[d]?.h.steps?.[0] || 0;
  }
  const challenges = Object.keys(s.weekly).filter((w) => challengeProgress(s, +w)?.done).length;
  const reached = cs.filter((c) => c.date).length;
  xp += challenges * XP.challenge + reached * XP.camp;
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
    B('chal5', 'Aventurero', 'Completa 5 retos semanales', challenges, 5),
    B('steps100', 'Travesía', '100.000 pasos en total', steps, 1e5),
    B('steps1m', 'Un millón', '1.000.000 de pasos en total', steps, 1e6),
    B('pct5', 'Menos 5 %', 'Pierde el 5 % de tu peso inicial', Math.floor(lostPct * 10 + 1e-6) / 10, 5),
    B('half', 'Media montaña', 'Llega al campo 5', reached, 5),
    B('summit', 'Cumbre', 'Alcanza tu peso objetivo', reached, CAMPS),
    B('level10', 'Veterano', 'Llega al nivel 10', lv.level, 10),
  ];
  return { pts, camps: cs, current, progress, reached, next: cs.find((c) => !c.date) || null, streak: st, xp, level: lv, badges, perfect, cravings, steps, challenges };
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
