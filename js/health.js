// Importa lo que un atajo del iPhone lee de Salud. Cada línea es «dato|inicio|fin|valor»;
// también vale «dato: valor» para hoy. Sin DOM, para poder probarlo.
import { addDays, setHabit, trend } from './logic.js';

export const METRICS = [
  { key: 'pasos', id: 'steps', type: 'Pasos', group: true, max: 100000 },
  { key: 'sueno', id: 'sleep', type: 'Sueño', group: false, max: 24 },
  { key: 'peso', id: 'weight', type: 'Peso', group: false, min: 40, max: 350 },
  { key: 'ejercicio', id: 'exercise', type: 'Minutos de ejercicio', group: true, max: 1440 },
  { key: 'energia', id: 'kcal', type: 'Energía activa', group: true, max: 10000 },
  { key: 'pulso', id: 'pulse', type: 'Frecuencia cardiaca en reposo', group: true, min: 25, max: 200 },
  { key: 'grasa', id: 'fat', type: 'Porcentaje de grasa corporal', group: false, min: 2, max: 75 },
  { key: 'cintura', id: 'waist', type: 'Circunferencia de la cintura', group: false, min: 40, max: 250 },
  { key: 'agua', id: 'water', type: 'Agua', group: true, max: 20000 },
];
const SUM = new Set(['steps', 'exercise', 'kcal', 'water']);
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const pad = (n) => String(n).padStart(2, '0');

// Hora local de pared, en ms. Se ignora el desfase horario: importa el día que marcaba el reloj.
export function parseWhen(raw) {
  const s = plain(raw);
  let m = s.match(/(\d{4})-(\d{2})-(\d{2})/), ymd;
  if (m) ymd = [m[1], m[2], m[3]];
  else if ((m = s.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/))) ymd = [m[3], pad(m[2]), pad(m[1])];
  else if ((m = s.match(/(\d{1,2})\s*(?:de\s+)?([a-z]{3})[a-z]*\.?\s*(?:de\s+)?(\d{4})/)) && MONTHS.includes(m[2])) ymd = [m[3], pad(MONTHS.indexOf(m[2]) + 1), pad(m[1])];
  else return null;
  const t = s.slice(m.index + m[0].length).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(a|p)?/);
  let h = t ? +t[1] : 0;
  if (t?.[4] === 'p' && h < 12) h += 12; if (t?.[4] === 'a' && h === 12) h = 0;
  const ms = Date.parse(`${ymd.join('-')}T${pad(h)}:${t?.[2] ?? '00'}:${t?.[3] ?? '00'}Z`);
  return Number.isNaN(ms) ? null : ms;
}
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

export function parseValue(id, raw) {
  const s = plain(raw), m = s.match(/\d[\d.,\s\u00a0\u202f]*/);
  if (!m) return NaN;
  let n = m[0].replace(/[\s\u00a0\u202f]/g, '').replace(/[.,]$/, '');
  const whole = SUM.has(id) && id !== 'exercise';
  if (/[.,].*[.,]/.test(n)) { // dos separadores: el último es decimal, salvo 1.234.567
    const last = Math.max(n.lastIndexOf('.'), n.lastIndexOf(','));
    n = /^\d{1,3}([.,])\d{3}(\1\d{3})+$/.test(n) ? n.replace(/[.,]/g, '') : `${n.slice(0, last).replace(/[.,]/g, '')}.${n.slice(last + 1)}`;
  } else if (whole && /^[1-9]\d{0,2}[.,]\d{3}$/.test(n) && !(id === 'kcal' && +n.replace(/[.,]/, '') > 10000)) n = n.replace(/[.,]/, '');
  else n = n.replace(',', '.');
  let v = Number(n);
  const unit = s.slice(m.index + m[0].length);
  if (id === 'weight' && /^lb/.test(unit)) v *= 0.45359237;
  if (id === 'waist' && /^(in|pulg)/.test(unit)) v *= 2.54;
  if (id === 'waist' && v > 0.4 && v < 2.5) v *= 100; // metros
  if (id === 'kcal' && /^kj/.test(unit)) v /= 4.184;
  if (id === 'fat' && v <= 1) v *= 100;
  if (id === 'water' && (/^l/.test(unit) || v <= 20)) v *= 1000;
  if (id === 'sleep' && /^h?\s*$/.test(unit) === false && /min/.test(unit)) { const mm = unit.match(/(\d+)\s*min/); v = mm ? v + mm[1] / 60 : v / 60; }
  return v;
}

const ASLEEP = /dorm|asleep|core|rem|deep|profund|esencial|ligero|principal|basic/;
const NOT_ASLEEP = /cama|bed|despiert|awake|vigilia/;
// Une los tramos dormidos: si reloj y móvil registran la misma noche, no se cuenta dos veces.
function sleepHours(spans) {
  const nights = {};
  let end = -Infinity;
  for (const [a, b] of spans.sort((x, y) => x[0] - y[0])) {
    const from = Math.max(a, end);
    if (b > from) { const d = dayOf(from + 6 * 36e5); nights[d] = (nights[d] || 0) + (b - from) / 36e5; end = b; }
  }
  return nights;
}

export function parseHealth(text, now) {
  const days = {}, seen = {}, spans = [];
  let bad = 0, read = 0;
  const put = (d, id, v) => { (days[d] ??= {})[id] = v; };
  for (const line of String(text).slice(0, 200000).split(/\r?\n/)) {
    if (!line.trim()) continue;
    const pipe = line.includes('|'), cut = line.indexOf(':');
    const [k, a, b, ...rest] = pipe ? line.split('|') : [line.slice(0, cut), '', '', line.slice(cut + 1)];
    const metric = METRICS.find((x) => x.key === plain(k || ''));
    if (!metric || (!pipe && cut < 0)) { bad++; continue; }
    const { id } = metric, raw = rest.join('|');
    const from = pipe ? parseWhen(a || '') : Date.parse(`${now}T12:00:00Z`), to = pipe ? parseWhen(b || '') : null;
    if (from == null) { bad++; continue; }
    if (id === 'sleep' && pipe) {
      const state = plain(raw);
      if (NOT_ASLEEP.test(state)) { read++; continue; }
      if (!ASLEEP.test(state) || to == null || to <= from || to - from > 864e5) { bad++; continue; }
      spans.push([from, to]); read++; continue;
    }
    const v = parseValue(id, raw), d = dayOf(from);
    if (!(v >= (metric.min ?? 0) && v <= metric.max)) { bad++; continue; }
    read++;
    const s = (seen[`${d}${id}`] ??= []); s.push([from, v]);
    if (SUM.has(id)) put(d, id, s.reduce((t, x) => t + x[1], 0));
    else s.sort((x, y) => x[0] - y[0]), put(d, id, id === 'weight' ? s[0][1] : s.at(-1)[1]); // peso: el primero, en ayunas
  }
  for (const [d, h] of Object.entries(sleepHours(spans))) put(d, 'sleep', h);
  for (const d of Object.keys(days)) if (d > now) delete days[d];
  return { days, read, bad, loose: Object.entries(seen).some(([k, s]) => s.length > 1 && [...SUM].some((id) => k.endsWith(id))) };
}

// Solo suma: nunca rebaja una misión ni pisa un peso que hayas apuntado tú.
export function applyHealth(s, parsed, now) {
  const changes = [], r1 = (n) => Math.round(n * 10) / 10;
  const on = (id) => s.habits.find((h) => h.id === id && h.on);
  for (const d of Object.keys(parsed.days).sort()) {
    if (d < s.start || d > now) continue;
    const x = parsed.days[d], cur = (id) => s.days[d]?.h[id]?.[0] || 0, add = (kind, value) => changes.push({ date: d, kind, value });
    const raise = (id, v) => { if (on(id) && v > cur(id)) { setHabit(s, d, id, v); add(id, v); } };
    if (x.steps) raise('steps', Math.round(x.steps));
    if (x.exercise >= 30) raise('move', 1);
    if (x.sleep >= 7 - 5 / 60) raise('sleep', 1);
    if (x.water) raise('water', Math.floor(x.water / 250));
    if (x.weight && s.weights[d] == null) {
      const near = trend(s).filter((p) => p.date <= d).at(-1);
      if (!near || Math.abs(x.weight - near.trend) <= 15) { s.weights[d] = r1(x.weight); add('weight', s.weights[d]); }
    }
    if (x.waist && s.waist[d] == null) { s.waist[d] = r1(x.waist); add('waist', s.waist[d]); }
    const rec = { ...s.health[d] };
    for (const id of ['sleep', 'exercise', 'kcal', 'pulse', 'fat']) if (x[id] != null) {
      const v = id === 'sleep' ? Math.round(x[id] * 100) / 100 : id === 'fat' ? r1(x[id]) : Math.round(x[id]);
      if (rec[id] !== v) { rec[id] = v; add(`h-${id}`, v); }
    }
    if (Object.keys(rec).length) s.health[d] = rec;
  }
  return changes;
}

export function healthSummary(s, now) {
  const last = (id, n) => Array.from({ length: n }, (_, i) => s.health[addDays(now, -i)]?.[id]).filter((v) => v != null);
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const all = (id) => Object.keys(s.health).sort().map((d) => s.health[d][id]).filter((v) => v != null);
  const trendOf = (id) => { const a = all(id); return a.length ? { now: a.at(-1), change: a.length > 1 ? a.at(-1) - a[0] : null } : null; };
  const ex = last('exercise', 7);
  return { sleep: avg(last('sleep', 7)), exercise: ex.length ? ex.reduce((a, b) => a + b, 0) : null, kcal: avg(last('kcal', 7)), pulse: trendOf('pulse'), fat: trendOf('fat') };
}
