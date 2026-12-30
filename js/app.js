import * as L from './logic.js';
import { scene, placeClimber } from './scene.js';
import { weightChart, bindChart } from './chart.js';

const KEY = 'cumbre.v1';
const $ = (q, r = document) => r.querySelector(q);
const app = $('#app'), tabs = $('#tabs'), sheet = $('#sheet'), toastEl = $('#toast');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------- formato ----------
const asDate = (s) => new Date(`${s}T12:00:00`);
const df = (o) => { const f = new Intl.DateTimeFormat('es-ES', o); return (s) => f.format(asDate(s)); };
const fmt = {
  num: (n, d = 0) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }).format(n),
  short: df({ day: 'numeric', month: 'short' }),
  monthYear: df({ month: 'short', year: '2-digit' }),
  long: df({ day: 'numeric', month: 'long', year: 'numeric' }),
  week: df({ weekday: 'long', day: 'numeric', month: 'short' }),
};
const kg = (n) => `${fmt.num(n, 1)} kg`;
const signed = (n) => `${n > 0.04 ? '+' : n < -0.04 ? '−' : ''}${fmt.num(Math.abs(n), 1)}`;

const P = {
  boot: '<path d="M7 3h6v8l6 3a2 2 0 0 1 1 2v3H5V5a2 2 0 0 1 2-2ZM5 16h15M13 7h-3M13 10h-3"/>',
  egg: '<path d="M12 3c4 0 7 6 7 10a7 7 0 0 1-14 0c0-4 3-10 7-10Z"/><circle cx="12" cy="14" r="2.5"/>',
  leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-13 13M5 20c1-5 4-8 8-10"/>',
  bolt: '<path d="M13 3 5 14h6l-1 7 9-12h-6Z"/>',
  moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z"/>',
  glass: '<path d="M7 4h10l-1.5 16h-7ZM4 20 20 4"/>',
  star: '<path d="m12 4 2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8Z"/>',
  flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3 0-6 2-9Z"/>',
  tent: '<path d="M12 5 3 19h18ZM12 5v0M12 12l-4 7M12 12l4 7"/>',
  scale: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 10a5 5 0 0 1 8 0ZM12 10l1-2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
  today: '<path d="m3 19 6-10 4 6 2-3 6 7ZM16 6h0"/>', chart: '<path d="M4 5v15h16M7 9l4 5 3-2 5 4"/>',
  route: '<path d="M6 21V4l11 4-11 4"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  wave: '<path d="M3 9c3-4 6 4 9 0s6 4 9 0M3 16c3-4 6 4 9 0s6 4 9 0"/>',
};
const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.star}</svg>`;

// ---------- estado ----------
let S = null, tab = 'hoy', day = L.today(), lastToday = day, range = 'all', timer = null, sheetDate = null;
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return; }
  if (!raw) return;
  try { const s = JSON.parse(raw); if (L.isValidState(s)) { S = s; return; } } catch { /* se guarda aparte */ }
  localStorage.setItem(`${KEY}.dañado`, raw); // nunca se sobrescribe un dato que no sabemos leer
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch { toast('No se ha podido guardar. Haz una copia desde Ajustes.'); return false; }
}

let toastT;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2800);
}

// Guarda, repinta y celebra lo que sea nuevo.
function commit(msg) {
  save(); render();
  const now = L.today(), m = L.summary(S, now), fresh = [];
  const mark = (id, o) => { if (!S.seen.includes(id)) { S.seen.push(id); fresh.push(o); } };
  m.camps.filter((c) => c.date).forEach((c) => mark(`c${c.n}`, { big: true, camp: c }));
  m.badges.filter((b) => b.got).forEach((b) => mark(`b-${b.id}`, { text: `Insignia nueva: ${b.name}` }));
  const w = L.weekIndex(S, now), ch = L.challengeProgress(S, w);
  if (ch?.done) mark(`w${w}`, { text: `Reto semanal superado: +${L.XP.challenge} XP` });
  if (m.level.level > 1) mark(`l${m.level.level}`, { text: `Nivel ${m.level.level}: ${m.level.rank}` });
  if (fresh.length) save();
  const camp = fresh.filter((f) => f.big).at(-1);
  if (camp) return party(camp.camp);
  const t = fresh.at(-1)?.text || msg;
  if (t) toast(t);
}

// ---------- pantallas ----------
const TABS = [['hoy', 'Hoy', 'today'], ['progreso', 'Progreso', 'chart'], ['ruta', 'Ruta', 'route'], ['ajustes', 'Ajustes', 'gear']];

function render() {
  if (!S) return renderOnboarding();
  const now = L.today(), week = L.weekIndex(S, now);
  if (week >= 0 && !S.weekly[week]) { S.weekly[week] = L.pickChallenge(S, week); save(); }
  const key = document.activeElement?.dataset?.k;
  const m = L.summary(S, now);
  app.innerHTML = { hoy: viewToday, progreso: viewProgress, ruta: viewRoute, ajustes: viewSettings }[tab](m, now);
  tabs.hidden = false;
  tabs.innerHTML = TABS.map(([id, n, i]) => `<button data-act="tab" data-id="${id}" ${tab === id ? 'aria-current="page"' : ''}>${icon(i)}${n}</button>`).join('');
  if (tab === 'hoy') placeClimber(app, m.progress, m.camps);
  if (tab === 'progreso') { const c = weightChart(S, range, now, fmt); $('.plot', app).innerHTML = c.svg; bindChart($('.chartbox', app), c, fmt); }
  if (key) app.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}

function sky() { const h = new Date().getHours(); return h < 6 || h >= 21 ? 'night' : h < 10 ? 'dawn' : ''; }

function viewToday(m, now) {
  const n = L.diffDays(S.start, now) + 1, total = L.diffDays(S.start, S.goalDate);
  const st = L.dayStats(S, day), log = S.days[day]?.h || {}, isToday = day === now;
  const habits = L.activeHabits(S), w = S.weights[day];
  const ch = L.challengeProgress(S, L.weekIndex(S, now));
  const daysLeft = 6 - (L.diffDays(S.start, now) % 7);
  const backup = L.diffDays(S.lastBackup || S.start, now) >= 14;
  return `<header class="hero ${sky()}">${scene()}
    <div class="hero-top"><p class="hero-day">${n <= total ? `Día ${n} de ${total}` : `Día ${n}`}</p>
      <h1 class="hero-w num">${fmt.num(m.current, 1)}<small>kg</small></h1>
      <p>${m.next ? `${kg(Math.max(0, m.current - S.goalWeight))} hasta la cumbre` : 'Cumbre conquistada'}</p></div></header>
  <div class="status">
    <div><b class="num">${icon('flame')}${m.streak.cur}</b><span>racha</span></div>
    <div><b class="num">${icon('tent')}${m.streak.shields}</b><span>refugios</span></div>
    <div><div class="row"><span>Nivel ${m.level.level}, ${m.level.rank}</span></div>
      <div class="bar" role="img" aria-label="${m.level.into} de ${m.level.size} XP" style="margin:5px 0 3px"><i style="width:${(m.level.into / m.level.size) * 100}%"></i></div>
      <span class="num">${fmt.num(m.level.into)} / ${fmt.num(m.level.size)} XP</span></div>
  </div>
  <main>
    <section>
      <div class="row"><div><h2>${isToday ? 'Misiones de hoy' : 'Misiones'}</h2><p class="muted small">${isToday ? `${st.xp} XP ganados hoy` : `${esc(fmt.week(day))}, ${st.xp} XP`}</p></div>
        <div class="daynav"><button data-act="day" data-n="-1" data-k="prev" aria-label="Día anterior" ${day <= S.start ? 'disabled' : ''}>${icon('left')}</button>
        <button data-act="day" data-n="1" data-k="next" aria-label="Día siguiente" ${isToday ? 'disabled' : ''}>${icon('right')}</button></div></div>
      ${w == null ? `<button class="btn wide" data-act="weigh" data-date="${day}">${icon('scale')}Registrar peso</button>` : ''}
      <div class="list">
        ${w != null ? `<button class="item done" data-act="weigh" data-date="${day}">${icon('scale')}<span class="grow"><b>Peso: ${kg(w)}</b><span class="muted small">Toca para corregirlo</span></span><span class="tick">${icon('check')}</span></button>` : ''}
        ${habits.map((h) => habitRow(h, log[h.id])).join('')}
      </div>
      <p class="muted small">${st.perfect ? `Día perfecto: +${L.XP.perfect} XP.` : st.active ? 'Este día ya cuenta para tu racha.' : `Con ${L.ACTIVE_MIN} acciones, el día cuenta para tu racha.`}</p>
    </section>
    ${ch ? `<section><div class="card" style="display:grid;gap:10px"><div class="row"><h2>${esc(ch.name)}</h2><span class="muted small">${ch.done ? 'Superado' : daysLeft ? `Quedan ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'}` : 'Último día'}</span></div>
      <p>${esc(ch.text)} esta semana y gana ${L.XP.challenge} XP.</p>
      <div class="row"><div class="bar ok" style="flex:1"><i style="width:${Math.min(100, (ch.have / ch.need) * 100)}%"></i></div><b class="num">${Math.min(ch.have, ch.need)} / ${ch.need}</b></div></div></section>` : ''}
    <section><button class="btn quiet wide" data-act="sos">${icon('wave')}Tengo un antojo</button></section>
    ${backup ? `<section><div class="note"><b>Guarda una copia</b><p>Tus datos solo están en este móvil. Hace dos semanas o más que no los copias.</p><button class="link" data-act="export">Guardar copia</button></div></section>` : ''}
  </main>`;
}

function habitRow(h, e) {
  const v = e?.[0] || 0, target = e?.[1] || h.target, done = v >= target, id = esc(h.id), name = esc(h.name);
  if (h.type === 'check') return `<button class="item ${done ? 'done' : ''}" data-act="check" data-id="${id}" data-k="h-${id}" aria-pressed="${done}">${icon(h.icon)}<span class="grow"><b>${name}</b></span><span class="tick">${icon('check')}</span></button>`;
  if (h.type === 'number') return `<button class="item ${done ? 'done' : ''}" data-act="number" data-id="${id}" data-k="h-${id}">${icon(h.icon)}<span class="grow"><b>${name}</b><span class="muted small num">${fmt.num(v)} de ${fmt.num(target)}</span><span class="bar ok" style="display:block;margin-top:5px"><i style="width:${Math.min(100, (v / target) * 100)}%"></i></span></span><span class="tick">${icon('check')}</span></button>`;
  return `<div class="item ${done ? 'done' : ''}">${icon(h.icon)}<span class="grow"><b>${name}</b><span class="muted small">${target} ${esc(h.unit)}</span></span>
    <span class="step"><button data-act="count" data-id="${id}" data-n="-1" data-k="m-${id}" aria-label="Quitar uno: ${name}" ${v ? '' : 'disabled'}>−</button><output class="num">${v}/${target}</output><button data-act="count" data-id="${id}" data-n="1" data-k="p-${id}" aria-label="Añadir uno: ${name}">+</button></span></div>`;
}

function viewProgress(m, now) {
  const lost = S.startWeight - m.current, pc = L.pace(S, now), rv = L.weekReview(S, now), nut = L.nutrition(S, now);
  const planDiff = m.current - L.plannedWeight(S, now);
  let msg;
  if (!m.next) msg = 'Has llegado a tu objetivo. Seguir pesándote y mantener tus misiones te ayudará a conservarlo.';
  else if (!pc) msg = 'Pésate al menos 5 días a lo largo de dos semanas y aquí verás tu fecha estimada de llegada.';
  else if (pc.perWeek < -Math.max(1, m.current * 0.01)) msg = 'Estás bajando muy rápido. Come un poco más y, si sigue así, coméntalo con tu médico.';
  else if (pc.eta) msg = `A tu ritmo de las últimas 4 semanas (${signed(pc.perWeek)} kg por semana), llegarías a ${kg(S.goalWeight)} el ${fmt.long(pc.eta)}.`;
  else msg = 'Tu peso lleva unas semanas estable. Es normal. Prueba a cambiar una sola cosa: más pasos, raciones algo menores o menos picoteo.';
  const measures = Object.entries(S.waist).sort();
  const hist = m.pts.slice(-14).reverse();
  return `<header class="head"><h1>Progreso</h1><p>${lost >= 0.05 ? `Has perdido ${kg(lost)} desde el inicio` : 'Tu punto de partida: ' + kg(S.startWeight)}</p></header><main>
    <section><div class="seg" role="group" aria-label="Periodo">${[['all', 'Ruta'], ['q', '3 meses'], ['m', 'Mes']].map(([id, t]) => `<button data-act="range" data-id="${id}" data-k="r-${id}" aria-pressed="${range === id}">${t}</button>`).join('')}</div>
      <div class="card" style="display:grid;gap:10px"><div class="chartbox"><div class="plot"></div><div class="tip" hidden></div></div>
      <div class="legend"><span><i></i>Tendencia</span><span><i class="r"></i>Báscula</span><span><i class="p"></i>Plan</span></div></div>
      <p>${msg}</p></section>
    <section class="stats"><div><b class="num">${Math.round(m.progress * 100)} %</b><span>del camino</span></div>
      <div><b class="num">${kg(Math.abs(planDiff))}</b><span>${planDiff > 0.05 ? 'por encima del plan' : planDiff < -0.05 ? 'por debajo del plan' : 'de diferencia con el plan'}</span></div>
      <div><b class="num">${rv.change == null ? 'Sin datos' : signed(rv.change) + ' kg'}</b><span>últimos 7 días</span></div>
      <div><b class="num">${rv.now.active} de 7</b><span>días activos (antes ${rv.before.active})</span></div>
      <div><b class="num">${rv.now.steps == null ? 'Sin datos' : fmt.num(rv.now.steps)}</b><span>pasos de media${rv.before.steps ? ` (antes ${fmt.num(rv.before.steps)})` : ''}</span></div>
      <div><b class="num">${measures.length ? fmt.num(measures.at(-1)[1], 1) + ' cm' : 'Sin datos'}</b><span>cintura${measures.length > 1 ? ` (${signed(measures.at(-1)[1] - measures[0][1])} cm)` : ''}</span></div></section>
    <section><h2>Tu año en días</h2>${yearGrid(now)}<div class="legend"><span><i class="r" style="background:var(--ok);opacity:.55;width:10px;height:10px;border-radius:3px"></i>Activo</span><span><i class="r" style="background:var(--ok);width:10px;height:10px;border-radius:3px"></i>Perfecto</span></div></section>
    ${nut ? `<section><h2>Combustible diario</h2><div class="stats"><div><b class="num">${fmt.num(nut.kcal)} kcal</b><span>orientación al día</span></div><div><b class="num">${nut.protein[0]} a ${nut.protein[1]} g</b><span>de proteína</span></div></div>
      <p class="muted small">Estimación por fórmula: mantendrías tu peso con unas ${fmt.num(nut.maintain)} kcal. Si tienes una enfermedad o tomas medicación, consulta antes con tu médico.</p></section>` : ''}
    <section><h2>Historial</h2><div class="list">${hist.map((p) => `<button class="item" data-act="weigh" data-date="${p.date}"><span class="grow">${esc(fmt.week(p.date))}</span><b class="num">${kg(p.weight)}</b></button>`).join('')}</div>
      <button class="btn quiet" data-act="weigh" data-date="${now}" data-pick="1">Añadir otro día</button></section></main>`;
}

function yearGrid(now) {
  const total = Math.max(L.diffDays(S.start, S.goalDate), L.diffDays(S.start, now) + 1), cols = 30, c = 11.6;
  let out = '';
  for (let i = 0; i < total; i++) {
    const d = L.addDays(S.start, i), st = d <= now ? L.dayStats(S, d) : null;
    out += `<rect x="${(i % cols) * c + 1}" y="${Math.floor(i / cols) * c + 1}" width="9.6" height="9.6" rx="2.5" class="${st?.perfect ? 'p' : st?.active ? 'a' : ''} ${d === now ? 'now' : ''}"/>`;
  }
  return `<svg class="year" viewBox="0 0 ${cols * c} ${Math.ceil(total / cols) * c + 1}" role="img" aria-label="${L.streak(S, now).best} días es tu mejor racha">${out}</svg>`;
}

function viewRoute(m) {
  const got = m.badges.filter((b) => b.got).length;
  return `<header class="head"><h1>Ruta</h1><p>${m.next ? `Siguiente: ${m.next.n === L.CAMPS ? 'la cumbre' : `campo ${m.next.n}`}, a ${kg(Math.max(0, m.current - m.next.weight))}` : 'Has llegado a la cumbre'}</p></header><main>
    <section><p>Ponle un premio a cada campo. Mejor si no es comida: unas zapatillas, un masaje, una escapada.</p><div class="list camps">
      ${m.camps.map((c) => `<button class="camp ${c.date ? 'got' : c === m.next ? 'next' : ''}" data-act="reward" data-n="${c.n}"><span class="dot">${c.date ? icon('check') : c.n}</span><span class="grow"><b>${c.n === L.CAMPS ? 'Cumbre' : `Campo ${c.n}`}</b><br><span class="muted small">${c.date ? `Conquistado el ${fmt.short(c.date)}. ` : ''}${S.rewards[c.n] ? esc(S.rewards[c.n]) : 'Añadir premio'}</span></span><b class="num">${kg(c.weight)}</b></button>`).join('')}
    </div></section>
    <section><div class="row"><h2>Insignias</h2><span class="muted">${got} de ${m.badges.length}</span></div><div class="badges">
      ${m.badges.map((b) => `<div class="badge ${b.got ? 'got' : ''}"><div class="hex">${icon(b.got ? 'star' : 'lock')}</div><h3>${b.name}</h3><p class="muted small">${b.text}</p>${b.got ? '<span class="small">Conseguida</span>' : `<div class="bar"><i style="width:${(b.have / b.need) * 100}%"></i></div><span class="muted small num">${fmt.num(b.have, b.have % 1 ? 1 : 0)} / ${fmt.num(b.need)}</span>`}</div>`).join('')}
    </div></section></main>`;
}

function viewSettings() {
  return `<header class="head"><h1>Ajustes</h1><p>De ${kg(S.startWeight)} a ${kg(S.goalWeight)}, hasta el ${fmt.long(S.goalDate)}</p></header><main>
    <section><h2>Misiones</h2><p class="muted small">Entre 4 y 6 suele ser manejable. Si un objetivo te cuesta, bájalo: vale más cumplirlo casi siempre.</p><div class="list">
      ${S.habits.map((h) => `<div class="item">${icon(h.icon)}<span class="grow"><b>${esc(h.name)}</b>${h.custom ? `<button class="link small" data-act="delhabit" data-id="${esc(h.id)}">Eliminar</button>` : `<span class="muted small">${esc(h.unit)}</span>`}</span>
        ${h.type === 'check' ? '' : `<input class="mini num" inputmode="numeric" data-ch="target" data-id="${esc(h.id)}" value="${h.target}" aria-label="Objetivo de ${esc(h.name)}">`}
        <input type="checkbox" class="switch" role="switch" data-ch="toggle" data-id="${esc(h.id)}" data-k="t-${esc(h.id)}" aria-label="Activar ${esc(h.name)}" ${h.on ? 'checked' : ''}></div>`).join('')}
      </div><button class="btn quiet" data-act="newhabit">Crear misión propia</button></section>
    <section><h2>Planes para momentos difíciles</h2><p class="muted small">Decide ahora qué harás después. Los verás al pulsar «Tengo un antojo».</p>
      ${S.plans.length ? `<div class="list">${S.plans.map((p, i) => `<div class="item"><span class="grow"><b>Si ${esc(p.if)}</b><span class="muted">entonces ${esc(p.then)}</span></span><button class="close" data-act="delplan" data-n="${i}" aria-label="Borrar plan">${icon('x')}</button></div>`).join('')}</div>` : ''}
      <button class="btn quiet" data-act="newplan">Añadir un plan</button></section>
    <section><h2>Objetivo</h2><button class="btn quiet" data-act="goal">Cambiar peso o fecha</button></section>
    <section><h2>Tus datos</h2><p class="muted small">Se guardan solo en este dispositivo. ${S.lastBackup ? `Última copia: ${fmt.long(S.lastBackup)}.` : 'Aún no has hecho ninguna copia.'}</p>
      <button class="btn quiet" data-act="export">Guardar copia</button><button class="btn quiet" data-act="import">Restaurar copia</button>
      <button class="btn danger" data-act="reset">Borrar todo y empezar de nuevo</button></section>
    <p class="muted small">Cumbre da orientación general y no sustituye el consejo médico. Si la comida o la báscula te generan angustia, para y pide ayuda profesional.</p></main>`;
}

// ---------- inicio ----------
let draft = null, step = 0;
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function renderOnboarding() {
  tabs.hidden = true;
  if (!draft) { draft = { start: L.today(), goalWeight: 90, goalDate: L.addYear(L.today()), sex: '', activity: 1.375 }; step = isIOS && !standalone() ? 0 : 1; }
  const v = (k) => esc(typeof draft[k] === 'number' ? String(draft[k]).replace('.', ',') : draft[k] ?? '');
  const hero = `<header class="hero" style="height:calc(300px + env(safe-area-inset-top))">${scene()}<div class="hero-top"><h1 class="hero-w" style="font-size:44px">Cumbre</h1><p>Un año. Una montaña.<br>Tu objetivo.</p></div></header>`;
  if (step === 0) app.innerHTML = `${hero}<main style="padding-top:24px"><section><h2>Primero, instálala</h2><p>Lo que apuntes en Safari no pasa a la app instalada, así que conviene hacerlo antes de empezar.</p>
    <ol style="padding-left:22px;margin:0;display:grid;gap:8px"><li>Abre esta página en Safari y toca <b>Compartir</b>.</li><li>Elige <b>Añadir a pantalla de inicio</b>.</li><li>Abre Cumbre desde su icono.</li></ol></section>
    <button class="btn quiet" data-act="skip">Seguir en el navegador</button></main>`;
  else app.innerHTML = `${hero}<main style="padding-top:24px"><form class="form" id="start" novalidate>
    <h2>Prepara tu expedición</h2>
    <div class="two"><label class="f">Peso actual (kg)<input name="startWeight" inputmode="decimal" autocomplete="off" value="${v('startWeight')}"></label><label class="f">Objetivo (kg)<input name="goalWeight" inputmode="decimal" autocomplete="off" value="${v('goalWeight')}"></label></div>
    <div class="two"><label class="f">Altura (cm)<input name="height" inputmode="numeric" autocomplete="off" value="${v('height')}"></label><label class="f">Edad<input name="age" inputmode="numeric" autocomplete="off" value="${v('age')}"></label></div>
    <label class="f">Fecha de cumbre<input type="date" name="goalDate" value="${v('goalDate')}"></label>
    <label class="f">Sexo, para estimar calorías<select name="sex"><option value="">Prefiero no decirlo</option><option value="m">Hombre</option><option value="f">Mujer</option></select></label>
    <label class="f">Actividad habitual<select name="activity"><option value="1.2">Casi siempre sentado</option><option value="1.375" selected>Algo de movimiento</option><option value="1.55">Entreno 3 a 5 días por semana</option></select></label>
    <div id="verdict" role="status"></div>
    <button class="btn wide">Empezar la subida</button>
    <button type="button" class="link" data-act="import">Tengo una copia guardada</button>
    <p class="muted small">Tus datos se quedan en este dispositivo. No uses la app si estás embarazada o has tenido un trastorno alimentario sin consultarlo antes con un profesional.</p></form></main>`;
  const f = $('#start');
  if (f) f.addEventListener('input', () => { if (f.startWeight.value && f.height.value && f.age.value.length > 1) verdict(f); });
}

function readGoal(f, base) {
  return { ...base, startWeight: f.startWeight ? L.parseNum(f.startWeight.value) : base.startWeight, goalWeight: L.parseNum(f.goalWeight.value), goalDate: f.goalDate.value,
    height: f.height ? L.parseNum(f.height.value) : base.height, age: f.age ? L.parseNum(f.age.value) : base.age };
}
function verdict(f, base = { start: L.today() }) {
  const g = readGoal(f, base), r = L.checkPlan(g);
  $('#verdict', f).innerHTML = r.ok ? `<p class="note">Ritmo necesario: <b>${fmt.num(r.perWeek, 2)} kg por semana</b>. Es un ritmo prudente.</p>`
    : `<p class="err">${esc(r.msg)}</p>${r.safeDate ? `<button type="button" class="link" data-act="safedate" data-date="${r.safeDate}">Usar el ${fmt.long(r.safeDate)}</button>` : ''}`;
  return { g, r };
}

// ---------- hojas ----------
function open(title, body) {
  clearInterval(timer);
  sheet.innerHTML = `<div class="sheet"><div class="row"><h2 id="sheet-title">${title}</h2><button class="close" data-act="close" aria-label="Cerrar">${icon('x')}</button></div>${body}</div>`;
  if (!sheet.open) sheet.showModal();
}
const close = () => sheet.close();
sheet.addEventListener('close', () => clearInterval(timer));
sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });

function weighSheet(date, pick) {
  sheetDate = date;
  const pts = L.trend(S), w = S.weights[date], near = pts.filter((p) => p.date <= date).at(-1) || pts[0];
  open(date === L.today() ? 'Peso de hoy' : 'Peso', `<form class="form" id="weigh" novalidate>
    ${pick ? `<label class="f">Día<input type="date" name="date" value="${date}" min="${S.start}" max="${L.today()}"></label>` : `<p class="muted">${esc(fmt.week(date))}</p>`}
    <div class="bigin"><button type="button" data-act="nudge" data-n="-0.1" aria-label="Bajar 0,1">−</button><input name="w" inputmode="decimal" autocomplete="off" aria-label="Peso en kg" value="${fmt.num(w ?? near.weight, 1)}"><button type="button" data-act="nudge" data-n="0.1" aria-label="Subir 0,1">+</button></div>
    <label class="f">Cintura en cm (opcional)<input name="waist" inputmode="decimal" autocomplete="off" value="${S.waist[date] != null ? fmt.num(S.waist[date], 1) : ''}"></label>
    <p class="err" role="alert"></p><button class="btn wide">Guardar</button>
    ${w != null && date !== S.start ? '<button type="button" class="btn danger" data-act="delweight">Borrar este registro</button>' : ''}
    <p class="muted small">Pésate al levantarte, después de ir al baño. Subir o bajar 1 o 2 kg de un día a otro suele ser agua: fíjate en la tendencia.</p></form>`);
}
function numberSheet(id) {
  const h = S.habits.find((x) => x.id === id), v = S.days[day]?.h[id]?.[0];
  open(esc(h.name), `<form class="form" id="number" data-id="${esc(id)}" novalidate><input class="num" style="min-height:72px;font-size:34px;text-align:center" name="v" inputmode="numeric" autocomplete="off" aria-label="${esc(h.name)}" value="${v || ''}" placeholder="0">
    <div class="chips">${[1000, 2500, 5000].map((n) => `<button type="button" data-act="add" data-n="${n}">+${fmt.num(n)}</button>`).join('')}</div>
    <p class="err" role="alert"></p><button class="btn wide">Guardar</button><p class="muted small">Puedes ver el total del día en la app Salud del iPhone.</p></form>`);
}
function sosSheet() {
  open('Espera cinco minutos', `<p>Un antojo sube y baja como una ola. Respira con el círculo, bebe agua o cambia de habitación.</p>
    <div class="breathe num" id="clock">5:00</div>
    ${S.plans.length ? `<div class="note">${S.plans.map((p) => `<p>Si ${esc(p.if)}, <b>${esc(p.then)}</b></p>`).join('')}</div>` : ''}
    <button class="btn wide" data-act="craved">Lo he superado</button><p class="muted small">Si después sigues con hambre de verdad, come algo con proteína o fruta. Comer con hambre no es fallar.</p>`);
  const end = Date.now() + 3e5;
  timer = setInterval(() => {
    const s = Math.max(0, Math.round((end - Date.now()) / 1000));
    $('#clock').textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Bien';
    if (!s) clearInterval(timer);
  }, 500);
}
function party(c) {
  const top = c.n === L.CAMPS, r = S.rewards[c.n];
  open(top ? 'Cumbre conquistada' : `Campo ${c.n} conquistado`, `<div class="form party"><div class="hexbig">${top ? icon('star') : c.n}</div><p>Tu tendencia ha llegado a <b>${kg(c.weight)}</b>. Son ${kg(S.startWeight - c.weight)} menos que al empezar.</p>
    ${r ? `<p>Te toca tu premio: <b>${esc(r)}</b></p>` : ''}<p class="muted">+${L.XP.camp} XP</p><button class="btn wide" data-act="close">Seguir subiendo</button></div>`);
}

async function exportData() {
  const name = `cumbre-${L.today()}.json`, prev = S.lastBackup;
  S.lastBackup = L.today();
  const file = new File([JSON.stringify(S)], name, { type: 'application/json' });
  try {
    if (isIOS && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
    }
    commit('Copia guardada');
  } catch (e) { S.lastBackup = prev; if (e.name !== 'AbortError') toast('No se ha podido crear la copia.'); }
}
function importData() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = async () => {
    try {
      const s = JSON.parse(await i.files[0].text());
      if (!L.isValidState(s)) throw 0;
      if (S && !confirm('La copia sustituirá los datos actuales. ¿Continuar?')) return;
      S = s; day = L.today(); tab = 'hoy'; commit('Copia restaurada');
    } catch { toast('Ese archivo no es una copia válida de Cumbre.'); }
  };
  i.click();
}
const syncToday = () => { const d = S.days[L.today()]; if (d) d.n = L.activeHabits(S).length; };

// ---------- acciones ----------
const act = {
  tab: (b) => { tab = b.dataset.id; day = L.today(); render(); scrollTo(0, 0); },
  day: (b) => { day = L.addDays(day, +b.dataset.n); render(); },
  check: (b) => { const v = S.days[day]?.h[b.dataset.id]?.[0]; L.setHabit(S, day, b.dataset.id, v ? 0 : 1); commit(); },
  count: (b) => { const v = S.days[day]?.h[b.dataset.id]?.[0] || 0; L.setHabit(S, day, b.dataset.id, Math.max(0, v + +b.dataset.n)); commit(); },
  number: (b) => numberSheet(b.dataset.id),
  add: (b) => { const i = $('#number').v; i.value = (parseInt(i.value.replace(/\D/g, ''), 10) || 0) + +b.dataset.n; },
  weigh: (b) => weighSheet(b.dataset.date, !!b.dataset.pick),
  nudge: (b) => { const i = $('#weigh').w, v = L.parseNum(i.value); if (v) i.value = fmt.num(v + +b.dataset.n, 1); },
  delweight: () => { delete S.weights[sheetDate]; delete S.waist[sheetDate]; close(); commit('Registro borrado'); },
  sos: sosSheet,
  craved: () => { const d = L.today(); L.addCraving(S, d); const x = S.days[d].c <= L.MAX_CRAVINGS_XP; close(); commit(x ? `Antojo superado: +${L.XP.craving} XP` : 'Antojo superado'); },
  range: (b) => { range = b.dataset.id; render(); },
  close, export: exportData, import: importData,
  skip: () => { step = 1; render(); scrollTo(0, 0); },
  safedate: (b) => { const f = b.closest('form'); f.goalDate.value = b.dataset.date; verdict(f, f.id === 'goal' ? goalBase() : undefined); },
  reward: (b) => { const n = b.dataset.n; open(+n === L.CAMPS ? 'Premio de la cumbre' : `Premio del campo ${n}`, `<form class="form" id="reward" data-n="${n}"><label class="f">¿Qué te vas a regalar?<input name="r" maxlength="80" autocomplete="off" value="${esc(S.rewards[n] || '')}"></label><button class="btn wide">Guardar</button></form>`); },
  newhabit: () => open('Misión propia', '<form class="form" id="habit"><label class="f">Nombre<input name="n" maxlength="40" required autocomplete="off" placeholder="Subir por las escaleras"></label><button class="btn wide">Crear misión</button></form>'),
  delhabit: (b) => { if (!confirm('¿Eliminar esta misión? Los puntos ya ganados se mantienen.')) return; S.habits = S.habits.filter((h) => h.id !== b.dataset.id); syncToday(); commit('Misión eliminada'); },
  newplan: () => open('Plan nuevo', '<form class="form" id="plan"><label class="f">Si…<input name="i" maxlength="80" required autocomplete="off" placeholder="llego a casa con mucha hambre"></label><label class="f">entonces…<input name="t" maxlength="80" required autocomplete="off" placeholder="me tomo un yogur antes de cocinar"></label><button class="btn wide">Guardar plan</button></form>'),
  delplan: (b) => { S.plans.splice(+b.dataset.n, 1); commit('Plan borrado'); },
  goal: () => { open('Cambiar objetivo', `<form class="form" id="goal" novalidate><label class="f">Peso objetivo (kg)<input name="goalWeight" inputmode="decimal" autocomplete="off" value="${String(S.goalWeight).replace('.', ',')}"></label><label class="f">Fecha de cumbre<input type="date" name="goalDate" value="${S.goalDate}"></label><div id="verdict" role="status"></div><button class="btn wide">Guardar objetivo</button></form>`); },
  reset: () => { if (confirm('Se borrarán todos tus datos de este dispositivo. ¿Seguro?')) { localStorage.removeItem(KEY); S = null; draft = null; tab = 'hoy'; render(); scrollTo(0, 0); } },
};
// El ritmo se juzga con el peso y la fecha de hoy, no con los del inicio.
const goalBase = () => ({ start: L.today(), startWeight: L.trend(S).at(-1).trend, height: S.profile.height, age: S.profile.age });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) act[b.dataset.act](b);
});
document.addEventListener('change', (e) => {
  const { ch, id } = e.target.dataset;
  if (!ch) return;
  const h = S.habits.find((x) => x.id === id);
  if (ch === 'toggle') {
    if (!e.target.checked && L.activeHabits(S).length <= L.ACTIVE_MIN) { e.target.checked = true; return toast(`Deja al menos ${L.ACTIVE_MIN} misiones activas.`); }
    h.on = e.target.checked; syncToday(); commit();
  } else {
    const v = parseInt(e.target.value.replace(/\D/g, ''), 10);
    if (v >= 1 && v <= 100000) { h.target = v; const t = S.days[L.today()]?.h[id]; if (t) t[1] = v; commit('Objetivo actualizado'); }
    else { e.target.value = h.target; toast('Escribe un número mayor que cero.'); }
  }
});
const submit = {
  start: (f) => {
    const { g, r } = verdict(f); if (!r.ok) return;
    S = L.newState({ ...g, profile: { sex: f.sex.value, age: g.age, height: g.height, activity: +f.activity.value } });
    day = L.today(); navigator.storage?.persist?.().catch(() => {}); commit('Expedición en marcha'); scrollTo(0, 0);
  },
  goal: (f) => {
    const { g, r } = verdict(f, goalBase()); if (!r.ok) return;
    S.goalWeight = g.goalWeight; S.goalDate = g.goalDate; close(); commit('Objetivo actualizado');
  },
  weigh: (f) => {
    const d = f.date ? f.date.value : sheetDate, w = L.parseNum(f.w.value), c = f.waist.value.trim() ? L.parseNum(f.waist.value) : null, err = $('.err', f);
    if (!d || d < S.start || d > L.today()) return void (err.textContent = `Elige un día entre el ${fmt.short(S.start)} y hoy.`);
    if (!(w >= 40 && w <= 350)) return void (err.textContent = 'Escribe un peso entre 40 y 350 kg.');
    if (c != null && !(c >= 40 && c <= 250)) return void (err.textContent = 'Escribe una cintura entre 40 y 250 cm.');
    const near = L.trend(S).filter((p) => p.date <= d).at(-1);
    if (near && Math.abs(w - near.trend) > 8 + L.diffDays(near.date, d) * 0.3 && !confirm(`${kg(w)} es muy distinto de tu tendencia. ¿Es correcto?`)) return;
    if (d === S.start && w <= S.goalWeight) return void (err.textContent = 'El peso inicial tiene que ser mayor que el objetivo.');
    S.weights[d] = w; if (d === S.start) S.startWeight = w;
    if (c != null) S.waist[d] = c; else if (!f.date) delete S.waist[d];
    close(); commit(`Peso guardado: ${kg(w)}`);
  },
  number: (f) => {
    const v = f.v.value.trim() ? parseInt(f.v.value.replace(/\D/g, ''), 10) : 0;
    if (!(v >= 0 && v <= 100000)) return void ($('.err', f).textContent = 'Escribe un número entre 0 y 100.000.');
    L.setHabit(S, day, f.dataset.id, v); close(); commit();
  },
  reward: (f) => { const v = f.r.value.trim(); if (v) S.rewards[f.dataset.n] = v; else delete S.rewards[f.dataset.n]; close(); commit('Premio guardado'); },
  habit: (f) => { const name = f.n.value.trim(); if (!name) return; S.habits.push({ id: `c${Date.now().toString(36)}`, name, icon: 'star', type: 'check', target: 1, unit: '', on: true, custom: true }); syncToday(); close(); commit('Misión creada'); },
  plan: (f) => { const i = f.i.value.trim(), t = f.t.value.trim(); if (!i || !t) return; S.plans.push({ if: i, then: t }); close(); commit('Plan guardado'); },
};
document.addEventListener('submit', (e) => { e.preventDefault(); submit[e.target.id]?.(e.target); });

// Al volver a la app otro día, pasa a la fecha actual.
document.addEventListener('visibilitychange', () => {
  if (document.hidden || L.today() === lastToday) return;
  lastToday = day = L.today(); if (S && !sheet.open) render();
});

load(); render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
