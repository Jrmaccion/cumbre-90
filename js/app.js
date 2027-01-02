import * as L from './logic.js';
import { scene, placeClimber } from './scene.js';
import { weightChart, bindChart } from './chart.js';
import { dragon, beast, boss, chest, cauldron } from './art.js';
import { REGIONS, RELICS, SHOP, BEASTS } from './world.js';
import { METRICS, parseHealth, applyHealth, healthSummary } from './health.js';
import { SLOTS, slotOf, buildReport, encode, lastSunday, reportDue } from './report.js';
import { cleanMenu, modeFor, dayPlan, dayLabel, blockOf, dishTotals, firstOff, menuTargets, shopping, amount, recipes } from './menu.js';
import { ideasFor, say, STARTERS, PLANS, QUESTS } from './coach.js';
import * as fx from './fx.js';
import { openCourt } from './game.js';
import { RIVALS, daily } from './duel.js';
import { MAGIC, tagsOf } from './magic.js';
import { putPhoto, getPhoto, dropPhoto, clearPhotos, photoStats, toJpeg } from './photos.js';
import { estimate, readMenu, getAI, setAI, MODELS, AIError } from './ai.js';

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
  monthLong: df({ month: 'long', year: 'numeric' }),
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
  shield: '<path d="M12 3 5 6v6c0 5 3 7.5 7 9 4-1.5 7-4 7-9V6Z"/>', crown: '<path d="m4 8 4 4 4-7 4 7 4-4-2 11H6Z"/>',
  heart: '<path d="M12 20C5 15 3 12 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 12 19 15 12 20Z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h4M9.5 14h5"/>', camera: '<path d="M4 8h4l2-3h4l2 3h4v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
  pen: '<path d="m5 19 1-4L16 5l3 3L9 18Z"/>', chest: '<path d="M4 11V9a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2M4 11h16v8H4ZM12 10v4"/>', sword: '<path d="M20 4 9 15M20 4h-4L7 13l4 4 9-9ZM5 14l5 5M7 17l-3 3"/>',
  dragon: '<path d="M5 20c0-7 2-9 5-10L8 4l5 4c5 0 7 3 7 6l-5 1c0 3 1 4 1 5ZM14 11h0"/>',
  wave: '<path d="M3 9c3-4 6 4 9 0s6 4 9 0M3 16c3-4 6 4 9 0s6 4 9 0"/>',
};
const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.star}</svg>`;

// ---------- estado ----------
let S = null, tab = 'hoy', day = L.today(), lastToday = day, range = 'all', timer = null, sheetDate = null;
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return; }
  if (!raw) return;
  try { const s = L.upgrade(JSON.parse(raw)); if (L.isValidState(s)) { S = s; return; } } catch { /* se guarda aparte */ }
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
let xpSeen = null; // para celebrar solo lo que acaba de sumar
function commit(msg) {
  save(); render();
  const now = L.today(), m = L.summary(S, now), fresh = [], won = xpSeen == null ? 0 : m.xp - xpSeen;
  xpSeen = m.xp;
  if (won > 0) setTimeout(() => celebrate(won), 80);
  const mark = (id, o) => { if (!S.seen.includes(id)) { S.seen.push(id); fresh.push(o); } };
  m.camps.filter((c) => c.date).forEach((c) => mark(`c${c.n}`, { big: true, camp: c }));
  m.badges.filter((b) => b.got).forEach((b) => mark(`b-${b.id}`, { text: `Insignia nueva: ${b.name}` }));
  const w = L.weekIndex(S, now), bs = L.beastState(S, w);
  if (bs?.dead) mark(`w${w}`, { beast: bs });
  if (m.stage.index) mark(`d${m.stage.index}`, { grown: m.stage });
  if (m.level.level > 1) mark(`l${m.level.level}`, { text: `Nivel ${m.level.level}: ${m.level.rank}` });
  L.weekGoals(S, w).filter((g) => g.got).forEach((g) => mark(`r${w}-${g.id}`, { text: `Reto superado: ${g.name}. +${L.COINS.reto} monedas`, joy: true }));
  if (L.magicWeek(S, w).size === 4) mark(`i${w}`, { text: 'Los cuatro ingredientes: cofre extra' });
  if (fresh.length) save();
  if (fresh.length) setTimeout(fx.confetti, 260);
  const camp = fresh.filter((f) => f.big).at(-1);
  if (camp) return party(camp.camp);
  const grown = fresh.find((f) => f.grown), slain = fresh.find((f) => f.beast);
  if (grown) return grownSheet(grown.grown);
  if (slain) return slainSheet(slain.beast);
  const t = fresh.at(-1)?.text || msg;
  if (t) toast(t);
}

// El dragón escupe fuego a la bestia con cada punto ganado.
function celebrate(won) {
  fx.float(`+${won} XP`);
  if (sheet.open) { const p = $('.pet', sheet), f = $('.foe-art', sheet); if (p && f) fx.fire(p, f); else if (p) fx.embers(p, 40); return; }
  const from = $('.pet', app), to = $('.foe-art', app); if (!from) return;
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  if (to && (seen(from) || seen(to))) fx.fire(from, to); else fx.embers(from);
}

// ---------- pantallas ----------
const TABS = [['hoy', 'Hoy', 'today'], ['progreso', 'Progreso', 'chart'], ['ruta', 'Ruta', 'route'], ['dragon', 'Dragón', 'dragon'], ['ajustes', 'Ajustes', 'gear']];

function render() {
  if (!S) return renderOnboarding();
  const now = L.today(), week = L.weekIndex(S, now);
  if (week >= 0 && !S.weekly[week]) { S.weekly[week] = L.pickBeast(S, week); save(); }
  if (!S.game.since) { S.game.since = now; save(); }
  const key = document.activeElement?.dataset?.k;
  const m = L.summary(S, now); xpSeen ??= m.xp;
  app.innerHTML = { hoy: viewToday, progreso: viewProgress, ruta: viewRoute, dragon: viewDragon, ajustes: viewSettings }[tab](m, now);
  tabs.hidden = false;
  tabs.innerHTML = TABS.map(([id, n, i]) => `<button data-act="tab" data-id="${id}" ${tab === id ? 'aria-current="page"' : ''}>${icon(i)}${n}</button>`).join('');
  if (tab === 'hoy') placeClimber(app, m.progress, m.camps);
  if (tab === 'progreso') { const c = weightChart(S, range, now, fmt); $('.plot', app).innerHTML = c.svg; bindChart($('.chartbox', app), c, fmt); }
  hydrate(app);
  if (key) app.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  app.querySelectorAll('.tiles').forEach((t) => { const b = t.querySelector('[aria-pressed=true]'); if (b) t.scrollLeft = b.offsetLeft - t.offsetLeft - (t.clientWidth - b.offsetWidth) / 2; });
}

function sky() { const h = new Date().getHours(); return h < 6 || h >= 21 ? 'night' : h < 10 ? 'dawn' : ''; }

const dragonName = () => esc(S.dragon || 'Tu dragón');
const art = (m, mood) => dragon({ stage: m.stage.index, color: S.equip.color, hat: S.equip.hat, mood, cracked: m.activeDays });
const mood = (st) => (st.xp === 0 ? 'sleep' : st.active ? 'happy' : 'ok');

// Lo que dice el dragón: siempre describe o anima, nunca reprocha.
function speech(m, st, bs) {
  const sp = S.sportDays[day]?.res, name = S.sport?.name.toLowerCase(), duel = L.duel(S, day);
  if (m.stage.index && duel && !S.sportDays[day]?.hurt) return say(sp ? `duel${sp}` : 'duel', day);
  if (m.stage.index && day === L.today() && new Date().getHours() >= 17 && L.nextMatch(S, L.addDays(day, 1))?.date === L.addDays(day, 1)) return say('eve', day);
  if (m.stage.index && sp) return { g: `¡Victoria! Lo he contado por toda la montaña.`, p: 'Perder también cansa las alas. Mañana, revancha.', j: `Buen rato de ${name}. Ahora toca recuperar.` }[sp];
  if (m.stage.index && !st.active && L.sportOn(S, day)) return `Hoy hay ${name}. ¿Llevamos fruta?`;
  if (m.stage.index === 0) return m.activeDays ? `El huevo se mueve. ${m.stage.left === 1 ? 'Falta 1 día activo' : `Faltan ${m.stage.left} días activos`} para que nazca.` : 'El huevo está templado. Tres días activos lo harán eclosionar.';
  if (S.sportDays[day]?.hurt) return 'Hoy, modo tortuga. Los dragones listos también descansan.';
  return say(st.perfect ? 'perfect' : st.active ? (bs && !bs.dead && bs.hp <= 60 ? 'low' : 'active') : st.xp ? 'some' : m.streak.cur === 0 && m.activeDays ? 'back' : 'sleep', day);
}

function viewToday(m, now) {
  const n = L.diffDays(S.start, now) + 1, total = L.diffDays(S.start, S.goalDate);
  const st = L.dayStats(S, day), log = S.days[day]?.h || {}, isToday = day === now;
  const habits = L.activeHabits(S), w = S.weights[day];
  const bs = L.beastState(S, L.weekIndex(S, now)), daysLeft = 6 - (L.diffDays(S.start, now) % 7);
  const backup = L.diffDays(S.lastBackup || S.start, now) >= 14;
  const chests = L.pendingChests(S, now), pending = habits.filter((h) => !((log[h.id]?.[0] || 0) >= (log[h.id]?.[1] || L.goalFor(S, day, h)))).length + (w == null ? 1 : 0);
  const plan = menuRows(), meals = (S.meals[day] || []).filter((x) => !plan.some((p) => p.meal === x || p.own.includes(x))), tot = L.mealTotals(S, day), nut = L.nutrition(S, now);
  return `<header class="hero ${sky()}">${scene()}
    <div class="hero-top"><p class="hero-day">${n <= total ? `Día ${n} de ${total}` : `Día ${n}`}</p>
      <p class="hero-w num">${fmt.num(m.current, 1)}<small>kg</small></p>
      <p>${m.next ? `${kg(Math.max(0, m.current - S.goalWeight))} hasta el faro` : 'El faro vuelve a brillar'}</p></div></header>
  <div class="status">
    <div><b class="num">${icon('flame')}${m.streak.cur}</b><span>racha</span></div>
    <div><b class="num">${icon('coin')}${fmt.num(m.coins)}</b><span>monedas</span></div>
    <div><span>Nivel ${m.level.level}, ${m.level.rank}</span>
      <div class="bar" role="img" aria-label="${m.level.into} de ${m.level.size} XP" style="margin:5px 0 3px"><i style="width:${(m.level.into / m.level.size) * 100}%"></i></div>
      <span class="num">${fmt.num(m.level.into)} / ${fmt.num(m.level.size)} XP</span></div>
  </div>
  <main>
    <section>
      <div class="row"><h1 class="day">${isToday ? 'Hoy' : esc(fmt.week(day))}</h1>
        <div class="daynav"><button data-act="day" data-n="-1" data-k="prev" aria-label="Día anterior" ${day <= S.start ? 'disabled' : ''}>${icon('left')}</button>
        <button data-act="day" data-n="1" data-k="next" aria-label="Día siguiente" ${isToday ? 'disabled' : ''}>${icon('right')}</button></div></div>
      <div class="nest"><button class="pet" data-act="tab" data-id="dragon" aria-label="Ver tu dragón">${art(m, mood(st))}</button>
        <div><h2>${dragonName()}</h2><p>${esc(speech(m, st, bs))}</p></div></div>
      ${chests.length ? `<button class="btn wide gold" data-act="chest">${icon('chest')}${chests.length > 1 ? `Abrir ${chests.length} cofres` : 'Abrir el cofre del día'}</button>` : ''}
      ${pending ? `<button class="btn wide" data-act="ritual">${icon('flame')}Contar mi día</button>` : ''}
      ${S.healthOn ? `<button class="btn quiet wide" data-act="health" data-k="health">${icon('heart')}Traer de Salud</button>` : ''}
    </section>
    <section><div class="row"><h2>Comidas</h2><span class="muted num">${tot.n ? `${fmt.num(tot.kcal)}${nut ? ` de unas ${fmt.num(nut.kcal)}` : ''} kcal` : ''}</span></div>
      ${viewSport()}${isToday ? viewNext(now) : ''}
      ${viewMenu(plan, isToday)}
      <div class="two"><label class="btn quiet filebtn">${icon('camera')}Foto<input type="file" accept="image/*" data-ch="photo" data-k="photo"></label><button class="btn quiet" data-act="meal">${icon('pen')}Sin foto</button></div>
      ${meals.length ? `<div class="list">${meals.map((x) => `<button class="item" data-act="mealinfo" data-id="${x.id}">${thumb(x)}<span class="grow"><b>${esc(x.name)}</b><span class="muted small num">${slotOf(x, day) >= 0 ? `${SLOTS[slotOf(x, day)]}: ` : ''}${x.protein ? `${x.protein} g de proteína` : 'proteína sin estimar'}${x.veg ? `, ${x.veg} de fruta o verdura` : ''}</span></span><span class="mealend"><b class="num">${fmt.num(x.kcal)} kcal</b>${flameRow(x)}</span></button>`).join('')}</div>` : plan.length ? '' : '<p class="muted small">Haz una foto o apúntala a ojo. Las misiones de proteína y de fruta y verdura se rellenan solas.</p>'}
    </section>
    ${viewMagic()}
    ${isToday ? viewCourt(now) : ''}
    ${bs ? `<section><div class="card foe"><div class="foe-art">${beast(bs.look, bs.dead)}</div><div class="foe-txt"><h2>${esc(bs.name)}</h2>
      <p class="small">${bs.dead ? `Derrotado. La próxima bestia llega ${daysLeft ? `en ${daysLeft + 1} días` : 'mañana'}.` : `${esc(bs.hint)}: daño doble.`}</p>
      <div class="bar hp" role="img" aria-label="Vida: ${bs.hp} de ${bs.max}"><i style="width:${(bs.hp / bs.max) * 100}%"></i></div>
      <div class="row small muted"><span class="num">${bs.hp} / ${bs.max} de vida</span><span>${bs.dead ? '' : daysLeft ? `${daysLeft + 1} días` : 'Último día'}</span></div></div></div>
      <p class="muted small">Cada punto de experiencia de esta semana le quita uno de vida.</p></section>` : ''}
    <section><h2>Retos de la semana</h2><div class="list">${L.weekGoals(S, L.weekIndex(S, now)).map((g) => `<div class="item slim ${g.got ? 'done' : ''}">${icon({ cenas: 'moon', finde: 'tent', verde: 'leaf' }[g.id])}<span class="grow"><b>${g.name}</b><span class="muted small">${g.text}</span></span><span class="pips" role="img" aria-label="${g.have} de ${g.need}">${Array.from({ length: g.need }, (_, i) => `<i class="${i < g.have ? 'on' : ''}"></i>`).join('')}</span></div>`).join('')}</div><p class="muted small">Cada uno da ${L.COINS.reto} monedas.</p></section>
    <section><div class="row"><h2>Misiones</h2><span class="muted num">${st.xp} XP</span></div>
      <div class="list">
        <button class="item ${w != null ? 'done' : ''}" data-act="weigh" data-date="${day}" data-k="weigh">${icon('scale')}<span class="grow"><b>${w != null ? `Peso: ${kg(w)}` : 'Pesarme'}</b></span><span class="tick">${icon('check')}</span></button>
        ${habits.map((h) => habitRow({ ...h, target: L.goalFor(S, day, h) }, log[h.id])).join('')}
      </div>
      <p class="muted small">${st.perfect ? `Día perfecto: +${L.XP.perfect} XP.` : st.active ? 'Este día ya cuenta para tu racha.' : `Con ${L.ACTIVE_MIN} acciones, el día cuenta para tu racha y ganas un cofre.`}</p>
    </section>
    <section><button class="btn quiet wide" data-act="sos">${icon('wave')}Tengo un antojo</button><button class="btn quiet wide" data-act="dice">${DIE}Me aburro</button></section>
    ${reportDue(S, now) ? '<section><div class="note"><b>Informe semanal listo</b><p>La semana pasada ya se puede enviar a tu nutricionista.</p><button class="link" data-act="report">Preparar informe</button></div></section>' : ''}
    ${backup ? `<section><div class="note"><b>Guarda una copia</b><p>Tus datos solo están en este móvil. Hace dos semanas o más que no los copias.</p><button class="link" data-act="export">Guardar copia</button></div></section>` : ''}
  </main>`;
}

function viewDragon(m) {
  const have = L.relicsOwned(S), st = L.dayStats(S, L.today());
  const item = (it) => {
    const own = !it.cost || S.owned.includes(it.id), on = S.equip[it.kind] === it.id;
    return `<button class="shopitem ${on ? 'on' : ''}" data-act="buy" data-id="${it.id}" data-k="b-${it.id}" aria-pressed="${on}" ${!own && m.coins < it.cost ? 'disabled' : ''}>
      ${it.kind === 'color' ? `<span class="swatch" style="background:linear-gradient(135deg,${it.c[0]} 50%,${it.c[1]} 50%)"></span>` : `<span class="mini-d">${dragon({ stage: Math.max(2, m.stage.index), color: S.equip.color, hat: it.id })}</span>`}
      <b>${it.name}</b><span class="muted small num">${on ? 'Puesto' : own ? 'Tuyo' : `${it.cost} monedas`}</span></button>`;
  };
  return `<header class="head lair"><button class="bigpet" data-act="tickle" aria-label="Hacer cosquillas al dragón">${art(m, mood(st))}</button><p class="joke" id="joke" role="status">Tócame, a ver qué pasa.</p><h1>${dragonName()}</h1>
    <p>${m.stage.name}. ${m.stage.next ? `${m.stage.left === 1 ? 'Falta 1 día activo' : `Faltan ${m.stage.left} días activos`} para ${m.stage.index ? `ser ${m.stage.next.name.toLowerCase()}` : 'que nazca'}` : 'Ha alcanzado toda su grandeza'}</p>
    <button class="btn quiet" data-act="rename">Cambiar nombre</button></header><main>
    <section><div class="row"><h2>Tienda</h2><b class="num coins">${icon('coin')}${fmt.num(m.coins)}</b></div>
      <div class="shop">${SHOP.map(item).join('')}</div></section>
    ${viewRecipes()}
    <section><div class="row"><h2>Reliquias</h2><span class="muted">${have.size} de ${RELICS.length}</span></div>
      <p class="muted small">Aparecen en los cofres que ganas cada día activo.</p>
      <div class="badges">${RELICS.map((x) => have.has(x.id) ? `<div class="badge got"><div class="hex">${icon(x.icon)}</div><h3>${x.name}</h3><p class="muted small">${x.text}</p></div>` : `<div class="badge"><div class="hex">${icon('lock')}</div><h3 class="muted">Sin descubrir</h3></div>`).join('')}</div></section></main>`;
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
    ${viewForecast(now)}
    ${viewLeague()}
    <section><h2>Diario de fotos</h2>${(() => { const a = photoMeals(S.start, now).flatMap(([d, x]) => x.toReversed().map((m) => [d, m])).slice(0, 6); return a.length ? `<div class="snaps">${a.map(([d, m]) => `<button class="snap" data-act="seephoto" data-date="${d}" data-id="${m.id}"><img data-ph="${m.id}" alt=""><span>${esc(m.name)}</span></button>`).join('')}</div><button class="btn quiet" data-act="photos">Ver todo el diario</button>` : '<p class="muted small">Haz una foto al apuntar una comida y la verás aquí. Funciona sin IA.</p>'; })()}</section>
    ${viewHealth(now)}
    ${nut ? `<section><h2>Combustible diario</h2><div class="stats"><div><b class="num">${fmt.num(nut.kcal)} kcal</b><span>orientación al día</span></div><div><b class="num">${nut.protein[0]} a ${nut.protein[1]} g</b><span>de proteína</span></div></div>
      <p class="muted small">${nut.menu ? `Es la media estimada de tu menú con ${L.modeOf(S, now)} comidas al día, sin contar el aceite${nut.extra ? `, más ${fmt.num(nut.extra)} kcal porque hoy hay ${esc(S.sport.name.toLowerCase())}` : ''}. Por fórmula, mantendrías` : 'Estimación por fórmula: mantendrías'} tu peso con unas ${fmt.num(nut.maintain)} kcal. Si tienes una enfermedad o tomas medicación, consulta antes con tu médico.</p></section>` : ''}
    <section><h2>Para tu nutricionista</h2><p class="muted small">Un enlace con todo lo que has comido en una semana y tus hábitos, listo para enviar.</p><button class="btn quiet" data-act="report">Preparar informe</button></section>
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
  return `<header class="head"><h1>Ruta</h1><p>${m.next ? `Siguiente parada: ${REGIONS[m.next.n - 1][0]}, a ${kg(Math.max(0, m.current - m.next.weight))}` : 'Has encendido el faro'}</p></header><main>
    <section><p>Cada lugar guarda un capítulo. Tócalo para leerlo o ponerle un premio.</p><div class="list camps">
      ${m.camps.map((c) => `<button class="camp ${c.date ? 'got' : c === m.next ? 'next' : ''}" data-act="reward" data-n="${c.n}"><span class="dot">${c.date ? icon('check') : c.n}</span><span class="grow"><b>${REGIONS[c.n - 1][0]}</b><br><span class="muted small">${c.date ? `Alcanzado el ${fmt.short(c.date)}. ` : ''}${S.rewards[c.n] ? esc(S.rewards[c.n]) : 'Añadir premio'}</span></span><b class="num">${kg(c.weight)}</b></button>`).join('')}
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
    <section><h2>Menú de tu nutricionista</h2><p class="muted small">${S.menu ? `Cargado: ${esc(S.menu.name)}. Cuando te dé otro, cárgalo encima: lo que ya has apuntado se conserva.` : 'Cárgalo y cada día verás qué toca, con la lista de la compra hecha.'}</p>
      <label class="btn quiet filebtn">${S.menu ? 'Cambiar de menú' : 'Cargar menú'}<input type="file" accept=".json,.pdf,application/json,application/pdf,image/*" data-ch="menu" data-k="menu"></label>${S.menu ? '<button class="btn danger" data-act="menudel">Quitar el menú</button>' : ''}
      <p class="muted small">Admite un archivo de menú de Cumbre. Con la IA activada, también un PDF o una foto, que se envía a Anthropic para leerlo.</p></section>
    <section><h2>Calcular calorías con IA</h2><p class="muted small">${getAI() ? 'Activado. Solo se envía a Claude (Anthropic) lo que tú elijas calcular: el texto o la foto.' : 'Necesita una clave propia de la API de Claude. Sin ella puedes apuntar comidas a mano.'}</p>
      <button class="btn quiet" data-act="ai">${getAI() ? 'Cambiar o quitar la clave' : 'Activar'}</button></section>
    <section><h2>Datos de Salud del iPhone</h2><p class="muted small">Un atajo lee tus pasos, sueño, peso y más, y Cumbre los importa con un toque.</p>
      ${S.healthOn ? '' : '<button class="btn quiet" data-act="healthguide">Preparar el atajo</button>'}<button class="btn quiet" data-act="health">Traer de Salud</button>${S.healthOn ? '<button class="link" data-act="healthguide">Ver cómo se hace el atajo</button>' : ''}</section>
    <section><h2>Recordatorio diario</h2><p class="muted small">Añade un aviso a tu calendario a la hora en que te venga mejor contar el día.</p><div class="two"><input type="time" id="remind" value="21:15" aria-label="Hora del recordatorio"><button class="btn quiet" data-act="remind">Añadir aviso</button></div><button class="btn quiet" data-act="alerts">Avisos de merienda, cena y fin de semana</button></section>
    <section><h2>Planes para momentos difíciles</h2><p class="muted small">Decide ahora qué harás después. Los verás al pulsar «Tengo un antojo».</p>
      ${S.plans.length ? `<div class="list">${S.plans.map((p, i) => `<div class="item"><span class="grow"><b>Si ${esc(p.if)}</b><span class="muted">entonces ${esc(p.then)}</span></span><button class="close" data-act="delplan" data-n="${i}" aria-label="Borrar plan">${icon('x')}</button></div>`).join('')}</div>` : ''}
      <button class="btn quiet" data-act="plans">Ver planes sugeridos</button><button class="btn quiet" data-act="newplan">Escribir el mío</button></section>
    <section><h2>Tu deporte</h2><p class="muted small">${S.sport ? `${esc(S.sport.name)}, ${S.sport.week.length} ${S.sport.week.length === 1 ? 'día fijo' : 'días fijos'} por semana.` : 'Dile a Cumbre qué días juegas o entrenas y te propondrá qué comer antes y después.'}</p><button class="btn quiet" data-act="sport">${S.sport ? 'Cambiar' : 'Añadir mi deporte'}</button>${S.sport ? '<button class="btn quiet" data-act="league">Calendario de liga</button>' : ''}</section>
    <section><h2>Sobre ti</h2><p class="muted small">Altura, edad, sexo y actividad, para calcular tu gasto.</p><button class="btn quiet" data-act="profile">Revisar</button></section>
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
  const hero = `<header class="hero" style="height:calc(300px + env(safe-area-inset-top))">${scene()}<div class="hero-top"><h1 class="hero-w" style="font-size:44px">Cumbre</h1><p>Un año, una montaña<br>y un huevo de dragón.</p></div></header>`;
  if (step === 0) app.innerHTML = `${hero}<main style="padding-top:24px"><section><h2>Primero, instálala</h2><p>Lo que apuntes en Safari no pasa a la app instalada, así que conviene hacerlo antes de empezar.</p>
    <ol style="padding-left:22px;margin:0;display:grid;gap:8px"><li>Abre esta página en Safari y toca <b>Compartir</b>.</li><li>Elige <b>Añadir a pantalla de inicio</b>.</li><li>Abre Cumbre desde su icono.</li></ol></section>
    <button class="btn quiet" data-act="skip">Seguir en el navegador</button></main>`;
  else app.innerHTML = `${hero}<main style="padding-top:24px"><form class="form" id="start" novalidate>
    <h2>Prepara tu aventura</h2><p>El faro de la cima se apagó. Subirás a encenderlo, y no irás a solas.</p>
    <div class="two"><label class="f">Peso actual (kg)<input name="startWeight" inputmode="decimal" autocomplete="off" value="${v('startWeight')}"></label><label class="f">Objetivo (kg)<input name="goalWeight" inputmode="decimal" autocomplete="off" value="${v('goalWeight')}"></label></div>
    <div class="two"><label class="f">Altura (cm)<input name="height" inputmode="numeric" autocomplete="off" value="${v('height')}"></label><label class="f">Edad<input name="age" inputmode="numeric" autocomplete="off" value="${v('age')}"></label></div>
    <label class="f">Fecha de cumbre<input type="date" name="goalDate" value="${v('goalDate')}"></label>
    <label class="f">Sexo, para estimar calorías<select name="sex"><option value="">Prefiero no decirlo</option><option value="m">Hombre</option><option value="f">Mujer</option></select></label>
    <label class="f">Actividad habitual<select name="activity">${activities(1.375)}</select></label>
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
  hydrate(sheet);
}
const close = () => sheet.close();
sheet.addEventListener('close', () => { clearInterval(timer); busy++; shot = null; ownSlot = null; typed = ''; aiNext = null; lateId = null; if (ritual) { ritual = null; commit(); } });
sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });

function weighSheet(date, pick) {
  sheetDate = date;
  const w = S.weights[date];
  open(date === L.today() ? 'Peso de hoy' : 'Peso', `<form class="form" id="weigh" novalidate>
    ${pick ? `<label class="f">Día<input type="date" name="date" value="${date}" min="${S.start}" max="${L.today()}"></label>` : `<p class="muted">${esc(fmt.week(date))}</p>`}
    ${weightInput(date)}
    <label class="f">Cintura en cm (opcional)<input name="waist" inputmode="decimal" autocomplete="off" value="${S.waist[date] != null ? fmt.num(S.waist[date], 1) : ''}"></label>
    <p class="err" role="alert"></p><button class="btn wide">Guardar</button>
    ${w != null && date !== S.start ? '<button type="button" class="btn danger" data-act="delweight">Borrar este registro</button>' : ''}
    <p class="muted small">Pésate al levantarte, después de ir al baño. Subir o bajar 1 o 2 kg de un día a otro suele ser agua: fíjate en la tendencia.</p></form>`);
}
function numberSheet(id) {
  const h = S.habits.find((x) => x.id === id), v = S.days[day]?.h[id]?.[0];
  open(esc(h.name), `<form class="form" id="number" data-id="${esc(id)}" novalidate>${stepsInput(h, v)}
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
  const top = c.n === L.CAMPS, r = S.rewards[c.n], [name, text] = REGIONS[c.n - 1];
  open(name, `<div class="form party"><div class="hexbig">${top ? icon('flame') : c.n}</div><p class="lore">${text}</p><p>Tu tendencia ha llegado a <b>${kg(c.weight)}</b>. Son ${kg(S.startWeight - c.weight)} menos que al empezar.</p>
    ${r ? `<p>Te toca tu premio: <b>${esc(r)}</b></p>` : ''}<p class="muted">+${L.XP.camp} XP y ${L.COINS.camp} monedas</p><button class="btn wide" data-act="close">Seguir subiendo</button></div>`);
}
function grownSheet(stage) {
  const m = L.summary(S, L.today()), born = stage.index === 1;
  open(born ? '¡Ha nacido!' : `${dragonName()} ha crecido`, `<form class="form party" id="name"><div class="bigpet">${art(m, 'happy')}</div><p>${born ? 'La cáscara se abre y unos ojos enormes te miran. ¿Cómo se llama?' : `Ahora es ${stage.name.toLowerCase()}. Lo has criado con ${m.activeDays} días activos.`}</p>
    ${born ? '<input name="n" maxlength="20" autocomplete="off" aria-label="Nombre del dragón" placeholder="Brasa">' : ''}<button class="btn wide">${born ? 'Ponerle nombre' : 'Seguir'}</button></form>`);
}
function slainSheet(b) {
  open(`${b.name}, derrotado`, `<div class="form party"><div class="foe-art big">${beast(b.look, true)}</div><p>Ha caído a base de días normales bien hechos.</p><p class="muted">+${L.XP.beast} XP y ${L.COINS.beast} monedas</p><button class="btn wide" data-act="close">Recoger el botín</button></div>`);
}
function chestSheet() {
  const d = L.pendingChests(S, L.today())[0]; if (!d) return close();
  open(d[0] === 'w' ? 'Cofre de ingredientes' : 'Un cofre', `<div class="form party"><button class="chestbtn" data-act="openchest" data-date="${d}" aria-label="Abrir el cofre">${chest(false)}</button><p>${d[0] === 'w' ? 'Fruta, verdura, legumbre y pescado en la misma semana.' : d === L.today() ? 'Te lo has ganado hoy.' : `Ganado el ${esc(fmt.week(d))}.`} Tócalo para abrirlo.</p></div>`);
}

// ---------- contar el día: una pregunta por pantalla ----------
let ritual = null;
function startRitual() {
  const log = S.days[day]?.h || {};
  ritual = { i: 0, steps: [...(S.weights[day] == null ? [{ id: 'weigh', type: 'weigh' }] : []), ...L.activeHabits(S).filter((h) => !((log[h.id]?.[0] || 0) >= h.target))] };
  ritualStep();
}
const ASK = { steps: '¿Cuántos pasos llevas?', protein: '¿En cuántas comidas has tomado proteína?', veg: '¿Cuántas raciones de fruta y verdura?', move: '¿Has entrenado o te has movido 30 minutos?', sleep: '¿Has dormido 7 horas?', kitchen: '¿Has evitado picar tras la cena?', water: '¿Cuántos vasos de agua?', nodrink: '¿Día sin alcohol ni refrescos?' };
function ritualStep() {
  const h = ritual.steps[ritual.i];
  if (!h) { // fin: primero lo grande (criatura, lugar o bestia) y, si no hay nada, el cofre
    ritual = null; close(); commit('Día contado');
    if (!sheet.open && L.pendingChests(S, L.today()).length) chestSheet();
    return;
  }
  const v = S.days[day]?.h[h.id]?.[0] || 0, past = day !== L.today();
  const dots = `<div class="bar" role="img" aria-label="Pregunta ${ritual.i + 1} de ${ritual.steps.length}"><i style="width:${((ritual.i + 1) / ritual.steps.length) * 100}%"></i></div>`;
  const skip = '<button type="button" class="link" data-act="rnext">Saltar</button>';
  if (h.type === 'weigh') return open(past ? '¿Cuánto pesabas?' : '¿Cuánto pesas hoy?', `${dots}<form class="form" id="rweigh" novalidate>${weightInput(day)}<p class="err" role="alert"></p><button class="btn wide">Siguiente</button>${skip}</form>`);
  const title = esc(h.custom ? h.name : ASK[h.id]);
  if (h.type === 'number') return open(title, `${dots}<form class="form" id="rnumber" novalidate>${stepsInput(h, v)}<p class="err" role="alert"></p><button class="btn wide">Siguiente</button>${skip}</form>`);
  if (h.type === 'count') { const max = Math.min(12, Math.max(h.target + 1, 4)); return open(title, `${dots}<div class="pick">${Array.from({ length: max + 1 }, (_, i) => `<button data-act="rset" data-n="${i}" class="num ${i === v && v ? 'on' : ''} ${i >= h.target ? 'goal' : ''}">${i}</button>`).join('')}</div><p class="muted small">Tu objetivo es ${h.target}.</p>${skip}`); }
  open(title, `${dots}<div class="two"><button class="btn quiet tall" data-act="rset" data-n="0">Hoy no</button><button class="btn tall" data-act="rset" data-n="1">Sí</button></div>`);
}

// ---------- comidas ----------
let est = null, busy = 0;
const estMeal = () => ({ name: (est.input.id && est.input.name.slice(0, 100)) || est.name, ing: tagsOf([est.name, ...est.items.map((i) => i.name)].join(', ')), kcal: Math.round(est.kcal * est.k), protein: Math.round(est.protein * est.k), veg: Math.round(est.veg * est.k) });
const SIZES = [['Ligera', 350, 'Yogur con fruta, un sándwich'], ['Normal', 600, 'Un plato y algo más'], ['Abundante', 900, 'Dos platos, o comida fuera']];
// Calcular es siempre opcional, y la foto solo se envía con su propio botón.
const calcBox = (hasPhoto, foot) => `<div class="calc">${hasPhoto ? `<h3>Calcular con IA</h3><div class="two"><button type="button" class="btn quiet" data-act="calc">${icon('pen')}Con el texto</button><button type="button" class="btn quiet" data-act="calc" data-n="1">${icon('camera')}Con la foto</button></div>` : `<button type="button" class="btn quiet wide" data-act="calc">${icon('star')}Calcular con IA</button>`}<p class="err" role="alert"></p><p class="muted small">${hasPhoto ? 'Con el texto, la foto no se envía. ' : ''}${foot}</p></div>`;
const whatField = () => `<label class="f">Qué era<input name="n" maxlength="200" autocomplete="off" placeholder="Dos huevos fritos, tostada y un kiwi" value="${esc(typed)}"></label>`;
// Una comida ya apuntada también se puede calcular después.
function laterSheet() {
  const m = S.meals[day].find((x) => x.id === lateId);
  open('Calcular con IA', `${m.ph ? `<img class="shot" data-ph="${m.id}" alt="Foto de ${esc(m.name)}">` : ''}<p>Ahora tiene ${fmt.num(m.kcal)} kcal y ${m.protein} g de proteína. Añade cantidades si las sabes: afina más.</p>
    <form class="form" id="later" novalidate>${whatField()}${calcBox(m.ph, 'Verás el resultado antes de guardarlo.')}</form>`);
  sheet.scrollTop = 0;
}
function mealSheet() {
  const fr = L.frequentMeals(S, L.today()), url = shot && (shot.url ??= URL.createObjectURL(shot.blob)), pend = shot && S.menu ? menuRows().filter((p) => !p.meal && !p.own.length) : [];
  open(ownSlot == null ? 'Apuntar comida' : `${SLOTS[ownSlot]}: otra cosa`, `${url ? `<img class="shot" src="${url}" alt="Tu comida">` : ''}${pend.length ? `<section><h3>¿Es del caldero?</h3><div class="chips">${pend.map((p) => `<button data-act="eat" data-slot="${p.slot}">${SLOTS[p.slot]}: ${esc(p.dish.name)}</button>`).join('')}</div></section>` : ''}${fr.length ? `<section><h3>Repetir</h3><div class="chips">${fr.map((m) => `<button data-act="again" data-id="${m.id}">${esc(m.name)}</button>`).join('')}</div></section>` : ''}
    <form class="form" id="manual" novalidate>${whatField()}${calcBox(shot, 'Es opcional. Para apuntarla a ojo, elige el tamaño.')}
      <fieldset class="sizes"><legend class="sr">Tamaño</legend>${SIZES.map(([t, k, ex], i) => `<label><input type="radio" name="size" value="${k}" ${i === 1 ? 'checked' : ''}><span><b>${t}</b><span class="small muted">${ex}. Unas ${k} kcal</span></span></label>`).join('')}</fieldset>
      <fieldset class="magics"><legend>¿Qué llevaba?</legend>${MAGIC.map((x) => `<label style="--c:${x.color}"><input type="checkbox" name="g" value="${x.id}"><span>${gem(x)}${x.name}</span></label>`).join('')}</fieldset>
      <label class="row checkrow"><span>Llevaba carne, pescado, huevo, legumbre o lácteo</span><input type="checkbox" class="switch" role="switch" name="p"></label>
      <label class="f">Raciones de fruta y verdura<select name="v">${[0, 1, 2, 3].map((i) => `<option>${i}</option>`).join('')}</select></label>
      <button class="btn wide">Apuntar</button></form>`);
}
async function analyse(input) {
  if (!getAI()) return aiSheet(input);
  const me = ++busy, d = day, url = input.file ? URL.createObjectURL(input.file) : null;
  const m = L.summary(S, L.today());
  open('Mirando el plato', `<div class="form party">${url ? `<img class="shot" src="${url}" alt="Tu comida">` : ''}<div class="pet">${art(m, 'ok')}</div><p role="status">${dragonName()} está olfateando los ingredientes…</p></div>`);
  try {
    const e = await estimate(input);
    if (me !== busy) return;
    est = { ...e, k: 1, date: d, input }; estSheet(url);
  } catch (e) {
    if (me !== busy) return;
    open('No ha salido', `<p>${esc(e instanceof AIError ? e.message : 'Algo ha fallado al analizarla.')}</p><button class="btn wide" data-act="mealshot">${lateId ? 'Volver' : 'Apuntar a ojo'}</button>`);
  }
}
function estSheet(url) {
  const x = (n) => fmt.num(Math.round(n * est.k));
  open(esc(est.name), `${url ? `<img class="shot" src="${url}" alt="Tu comida">` : ''}
    <div class="stats"><div><b class="num">${x(est.kcal)} kcal</b><span>entre ${x(est.min)} y ${x(est.max)}</span></div><div><b class="num">${x(est.protein)} g</b><span>de proteína</span></div></div>
    <div class="seg" role="group" aria-label="Cuánto has comido">${[[0.5, 'La mitad'], [1, 'Todo'], [1.5, 'Vez y media'], [2, 'Doble']].map(([k, t]) => `<button data-act="portion" data-n="${k}" aria-pressed="${est.k === k}">${t}</button>`).join('')}</div>
    <button class="btn wide" data-act="saveest">${est.input.id ? 'Guardar' : 'Apuntar'}</button><button class="btn quiet" data-act="fixest">Corregir a mano</button>
    ${est.items.length ? `<div class="list">${est.items.map((i) => `<div class="item slim"><span class="grow">${esc(i.name)} <span class="muted small num">${x(i.g)} g</span></span><span class="num">${x(i.kcal)}</span></div>`).join('')}</div>` : ''}
    <form class="form" id="refine"><label class="f">¿Falta algo?<input name="t" maxlength="300" required autocomplete="off" placeholder="Llevaba una cucharada de aceite"></label><button class="btn quiet">Recalcular</button></form>
    <p class="muted small">Es una estimación y puede fallar bastante, sobre todo con salsas y platos grandes. Sirve para ver la tendencia, no para clavar la cifra.</p>`);
}
// Con input, al guardar la clave sigue con la comida que se estaba calculando.
function aiSheet(input = null) {
  const c = getAI(); aiNext = input;
  open('Calcular con IA', `${input ? '<p>Hay que activarla una vez. Es opcional: puedes seguir apuntando a ojo.</p>' : ''}
    <ol class="steps"><li>Entra en <a href="https://platform.claude.com/" target="_blank" rel="noopener">platform.claude.com</a> y crea una cuenta. Es distinta de la suscripción de Claude y se paga por uso.</li><li>Añade un poco de saldo y pon un límite de gasto mensual.</li><li>Crea una clave de API y pégala aquí.</li></ol>
    <form class="form" id="ai" novalidate><label class="f">Clave de API<input name="k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${c ? 'Guardada' : 'sk-ant-…'}"></label>
    <label class="f">Modelo<select name="m">${MODELS.map((x) => `<option value="${x.id}" ${c?.model === x.id ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>
    <p class="err" role="alert"></p><button class="btn wide">Guardar</button>${c ? '<button type="button" class="btn danger" data-act="delai">Quitar la clave</button>' : `<button type="button" class="link" data-act="${input ? 'mealshot' : 'meal'}">${lateId ? 'Ahora no' : 'Ahora no, apuntar a ojo'}</button>`}
    <p class="muted small">La clave se queda en este móvil y no entra en las copias. Las fotos y descripciones se envían a Anthropic; tu peso y el resto de tus datos, no.</p></form>`);
}
function saveMeal(m, date = day) {
  const meal = L.addMeal(S, date, m); if (ownSlot != null) meal.slot = ownSlot; keepShot(meal); close(); commit(`${meal.name}: ${fmt.num(meal.kcal)} kcal`);
  if (!sheet.open) fedSheet(meal, date);
}
// ---------- diario de fotos e ingredientes mágicos ----------
let lateId = null; // comida ya apuntada que se está calculando
let typed = '', aiNext = null; // lo escrito antes de pedir el cálculo y lo que espera a que haya clave
let ownSlot = null; // comida del caldero en la que va lo que se está apuntando con «Otra cosa»
let shot = null; // foto recién hecha, a la espera de saber de qué comida es
const pics = new Map(); // id de comida → dirección temporal de la imagen
const thumb = (m) => (m.ph ? `<img class="thumb" data-ph="${m.id}" alt="">` : '');
const gem = (x) => `<svg class="gem" viewBox="0 0 24 24" aria-hidden="true">${x.art}</svg>`;
const ingPick = (m, date) => `<div class="magics" role="group" aria-label="Ingredientes mágicos">${MAGIC.map((x) => `<button type="button" style="--c:${x.color}" data-act="ing2" data-date="${date}" data-id="${m.id}" data-n="${x.id}" aria-pressed="${!!m.ing?.includes(x.id)}">${gem(x)}${x.name}</button>`).join('')}</div>`;
const photoBtn = (m, date) => (m.ph ? '' : `<label class="btn quiet filebtn">${icon('camera')}Añadir foto<input type="file" accept="image/*" data-ch="addphoto" data-date="${date}" data-id="${m.id}"></label>`);
function hydrate(root) {
  root.querySelectorAll('img[data-ph]').forEach(async (el) => {
    const id = el.dataset.ph; let url = pics.get(id);
    if (!url) { const b = await getPhoto(id).catch(() => null); if (!b) return void (el.closest('.snap, [data-act=seephoto]') || el).setAttribute('hidden', ''); url = pics.get(id) || URL.createObjectURL(b); pics.set(id, url); }
    el.src = url;
  });
}
function forget(id) { if (pics.has(id)) URL.revokeObjectURL(pics.get(id)); pics.delete(id); dropPhoto(id).catch(() => {}); }
function store(meal, blob) {
  meal.ph = 1; pics.set(meal.id, URL.createObjectURL(blob)); navigator.storage?.persist?.().catch(() => {});
  putPhoto(meal.id, blob).catch(() => { const m = Object.values(S.meals).flat().find((x) => x.id === meal.id); if (m) delete m.ph; pics.delete(meal.id); save(); render(); toast('La comida está apuntada, pero no cabe la foto.'); });
}
function keepShot(meal) { if (shot) store(meal, shot.blob); shot = null; }
async function takePhoto(file) {
  let blob; try { blob = await toJpeg(file); } catch { return toast('No he podido leer esa foto. Prueba con otra.'); }
  shot = { blob, file }; typed = ''; mealSheet();
}
async function addPhoto(file, date, id) {
  try { const b = await toJpeg(file), m = S.meals[date]?.find((x) => x.id === id); if (!m) return; store(m, b); close(); commit('Foto guardada'); } catch { toast('No he podido leer esa foto. Prueba con otra.'); }
}
// Marcar un ingrediente rellena solo la proteína y las raciones del formulario.
function syncMagic(f) {
  const on = [...f.querySelectorAll('[name=g]:checked')].map((x) => x.value); if (on.includes('l') || on.includes('p')) f.p.checked = true;
  const n = on.filter((x) => x === 'f' || x === 'v').length; if (+f.v.value < n || +f.v.value === +(f.v.dataset.auto || 0)) { f.v.value = n; f.v.dataset.auto = n; }
}
function viewMagic() {
  const w = L.weekIndex(S, day); if (w < 0) return ''; const today = L.magicOf(S, day), week = L.magicWeek(S, w), open = !!S.magicChests[w];
  return `<section><h2>Ingredientes mágicos</h2><div class="card pot"><ul class="gems">${MAGIC.map((x) => { const st = today.has(x.id) ? 'now' : week.has(x.id) ? 'wk' : ''; return `<li class="${st}" style="--c:${x.color}"><span>${gem(x)}</span><b>${x.name}</b><span class="small muted">${st === 'now' ? (day === L.today() ? 'Hoy' : 'Ese día') : st === 'wk' ? 'Esta semana' : `+${x.id === 'p' ? L.XP.fish : L.XP.magic} XP`}</span></li>`; }).join('')}</ul>
    <p class="muted small">${week.size === 4 ? (open ? 'Colección de la semana completa. Cada día suman XP otra vez.' : 'Colección completa: tienes un cofre extra.') : `${week.size} de 4 esta semana. Con los cuatro, un cofre extra.`}</p></div></section>`;
}
const photoMeals = (from, to) => Object.keys(S.meals).filter((d) => d >= from && d <= to).sort().reverse().map((d) => [d, S.meals[d].filter((m) => m.ph)]).filter(([, a]) => a.length);
let photoDays = 7;
function photosSheet() {
  const now = L.today(), from = L.addDays(now, 1 - photoDays), days = photoMeals(from, now), older = photoMeals(S.start, L.addDays(from, -1)).length;
  open('Diario de fotos', `${days.length ? days.map(([d, a]) => `<section><h3>${d === now ? 'Hoy' : esc(fmt.week(d))}</h3><div class="snaps">${a.map((m) => `<button class="snap" data-act="seephoto" data-date="${d}" data-id="${m.id}"><img data-ph="${m.id}" alt=""><span>${esc(m.name)}</span></button>`).join('')}</div></section>`).join('') : `<p>${older ? 'No hay fotos en estos días.' : 'Aún no hay fotos. Toca Foto en Hoy la próxima vez que comas.'}</p>`}
    ${older ? '<button class="btn quiet wide" data-act="morephotos">Ver anteriores</button>' : ''}<p class="muted small" id="phsize">Las fotos están solo en este dispositivo. No entran en la copia ni en el informe.</p>${days.length || older ? '<button class="btn danger" data-act="wipephotos">Borrar todas las fotos</button>' : ''}`);
  photoStats().then((x) => { if (x.n && $('#phsize')) $('#phsize').textContent += ` Ocupan ${x.bytes < 1e5 ? 'menos de 0,1' : fmt.num(x.bytes / 1048576, 1)} MB.`; }).catch(() => {});
}
function seePhoto(date, id) {
  const m = S.meals[date]?.find((x) => x.id === id); if (!m) return;
  open(esc(m.name), `<img class="full" data-ph="${id}" alt="Foto de ${esc(m.name)}"><p class="muted">${esc(fmt.week(date))}${slotOf(m, date) >= 0 ? `, ${SLOTS[slotOf(m, date)].toLowerCase()}` : ''}. ${fmt.num(m.kcal)} kcal</p><button class="btn quiet" data-act="sharephoto" data-id="${id}">Enviar esta foto</button><button class="btn quiet" data-act="photos">Ver el diario</button><button class="btn danger" data-act="delphoto" data-date="${date}" data-id="${id}">Borrar solo la foto</button>`);
}
const flameRow = (m) => { const f = L.flames(m); return `<span class="flames" role="img" aria-label="${f.n} de 3 llamas">${[1, 2, 3].map((i) => `<i class="${i <= f.n ? 'on' : ''}">${icon('flame')}</i>`).join('')}</span>`; };
// El dragón comenta el plato: qué aporta y, como mucho, una idea para el siguiente. Nunca lo juzga.
function mealWords(m, date) {
  const f = L.flames(m), pick = (a) => a[L.mealTotals(S, date).n % a.length];
  if (f.n === 3) return pick(['Proteína y algo verde. Con esto vuelo hasta mañana.', '¡Festín completo! No sobra ni una miga.']);
  if (f.protein) return pick(['Mucha fuerza en este bocado. Una fruta de postre lo remataría.', 'Esto me deja lleno un buen rato. A la próxima, algo verde al lado.']);
  if (f.veg) return pick(['¡Qué fresco! Con huevo, legumbre o pescado te durará más.', 'Me gusta el color. Un poco de proteína y no tendrás hambre luego.']);
  return pick(['Apuntado. En la siguiente, prueba a sumar proteína o fruta.', 'Hay comidas para disfrutar, y esta cuenta igual. Gracias por contármela.']);
}
const slotPick = (m, date) => `<div class="chips slots" role="group" aria-label="Momento del día">${SLOTS.map((t, i) => `<button type="button" data-act="slot" data-date="${date}" data-id="${m.id}" data-n="${i}" aria-pressed="${slotOf(m, date) === i}">${t}</button>`).join('')}</div>`;
function fedSheet(m, date) {
  const x = L.summary(S, L.today()), egg = x.stage.index === 0;
  open(esc(m.name), `<div class="form party"><div class="pet">${art(x, 'eat')}</div>${flameRow(m)}<p>${egg ? 'El huevo se calienta un poco más. ' : ''}${mealWords(m, date)}</p>${ingPick(m, date)}${slotPick(m, date)}${photoBtn(m, date)}${L.gamesLeft(S, L.today()) ? '<button class="btn wide" data-act="play">Echar una partida</button>' : ''}<button class="btn quiet wide" data-act="close">Seguir</button></div>`);
}
// El mismo formulario corrige una comida guardada o una estimación antes de guardarla.
function editMeal(m, id = '') {
  const f = (label, name, v, max) => `<label class="f">${label}<input name="${name}" inputmode="numeric" autocomplete="off" maxlength="${max}" value="${v}"></label>`;
  open('Corregir comida', `<form class="form" id="editmeal" data-id="${id}" novalidate><label class="f">Nombre<input name="n" maxlength="100" autocomplete="off" value="${esc(m.name)}"></label>
    <div class="two">${f('Calorías', 'k', m.kcal, 4)}${f('Proteína (g)', 'p', m.protein, 3)}</div>${f('Raciones de fruta y verdura', 'v', m.veg, 2)}
    <p class="err" role="alert"></p><button class="btn wide">Guardar</button><p class="muted small">Cuando la repitas, usaré estas cifras.</p></form>`);
}
const weightInput = (date) => {
  const pts = L.trend(S), near = pts.filter((p) => p.date <= date).at(-1) || pts[0];
  return `<div class="bigin"><button type="button" data-act="nudge" data-n="-0.1" aria-label="Bajar 0,1">−</button><input name="w" inputmode="decimal" autocomplete="off" aria-label="Peso en kg" value="${fmt.num(S.weights[date] ?? near.weight, 1)}"><button type="button" data-act="nudge" data-n="0.1" aria-label="Subir 0,1">+</button></div>`;
};
const stepsInput = (h, v) => `<input class="num" style="min-height:72px;font-size:34px;text-align:center" name="v" inputmode="numeric" autocomplete="off" aria-label="${esc(h.name)}" value="${v || ''}" placeholder="0">
    <div class="chips">${[1000, 2500, 5000].map((n) => `<button type="button" data-act="add" data-n="${n}">+${fmt.num(n)}</button>`).join('')}</div>`;
// Un peso muy alejado de la tendencia suele ser un error al teclear.
function weightOK(w, d) {
  const near = L.trend(S).filter((p) => p.date <= d).at(-1);
  return !near || Math.abs(w - near.trend) <= 8 + L.diffDays(near.date, d) * 0.3 || confirm(`${kg(w)} es muy distinto de tu tendencia. ¿Es correcto?`);
}

async function shareFile(file) {
  if (isIOS && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}
async function remind() {
  const t = $('#remind').value; if (!/^\d\d:\d\d$/.test(t)) return toast('Elige una hora.');
  const at = `${L.today().replaceAll('-', '')}T${t.replace(':', '')}00`;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cumbre//ES', 'BEGIN:VEVENT', `UID:cumbre-${Date.now()}@cumbre`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${at}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'SUMMARY:Cuéntale tu día al dragón', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Cuéntale tu día al dragón', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  try { await shareFile(new File([ics], 'cumbre-recordatorio.ics', { type: 'text/calendar' })); } catch (e) { if (e.name !== 'AbortError') toast('No se ha podido crear el aviso.'); }
}

// ---------- Salud del iPhone ----------
const hm = (h) => { const t = Math.round(h * 60); return `${Math.floor(t / 60)} h ${t % 60} min`; };
function viewHealth(now) {
  const h = healthSummary(S, now), box = (v, t) => `<div><b class="num">${v}</b><span>${t}</span></div>`;
  const rows = [
    h.sleep != null && box(hm(h.sleep), 'sueño medio, últimos 7 días'),
    h.exercise != null && box(`${fmt.num(h.exercise)} min`, 'de ejercicio en 7 días (meta: 150)'),
    h.kcal != null && box(`${fmt.num(h.kcal)} kcal`, 'activas al día, según tu reloj o móvil'),
    h.pulse && box(`${fmt.num(h.pulse.now)} lpm`, `pulso en reposo${h.pulse.change != null ? ` (${h.pulse.change > 0 ? '+' : ''}${fmt.num(h.pulse.change)} desde el inicio)` : ''}`),
    h.fat && box(`${fmt.num(h.fat.now, 1)} %`, `grasa corporal${h.fat.change != null ? ` (${signed(h.fat.change)} desde el inicio)` : ''}`),
  ].filter(Boolean);
  return rows.length ? `<section><h2>Desde Salud</h2><div class="stats">${rows.join('')}</div></section>` : '';
}
let healthText = '';
async function healthStart() {
  let t = '';
  try { t = await navigator.clipboard.readText(); } catch { /* sin permiso: se pega a mano */ }
  if (t && parseHealth(t, L.today()).read) return healthPreview(t);
  healthPaste(t ? 'Lo que hay copiado no viene del atajo. Ejecútalo y vuelve a intentarlo.' : '');
}
function healthPaste(msg) {
  open('Traer de Salud', `<p>Ejecuta el atajo y pega aquí lo que copia.</p><form class="form" id="healthpaste"><label class="f">Datos del atajo<textarea name="t" rows="5" autocomplete="off" spellcheck="false"></textarea></label><p class="err" role="alert">${msg}</p><button class="btn wide">Leer datos</button><button type="button" class="link" data-act="healthguide">Aún no tengo el atajo</button></form>`);
}
const CH = { steps: (v) => `${fmt.num(v)} pasos`, move: () => 'Entreno o 30 min activos', sleep: () => '7 horas de sueño', water: (v) => `${v} vasos de agua`, weight: (v) => `Peso: ${kg(v)}`, waist: (v) => `Cintura: ${fmt.num(v, 1)} cm` };
function healthPreview(t) {
  healthText = t;
  const p = parseHealth(t, L.today()), all = applyHealth(structuredClone(S), p, L.today());
  const by = new Map(); all.filter((c) => CH[c.kind]).forEach((c) => by.set(c.date, [...(by.get(c.date) || []), CH[c.kind](c.value)]));
  const extra = all.length - [...by.values()].flat().length;
  if (!all.length) return open('Todo al día', '<p>He leído los datos y no hay nada nuevo que añadir.</p><button class="btn wide" data-act="close">Vale</button>');
  open('Esto es lo nuevo', `${by.size ? `<div class="list">${[...by].reverse().map(([d, x]) => `<div class="item"><span class="grow"><b>${d === L.today() ? 'Hoy' : esc(fmt.week(d))}</b><span class="muted small">${x.join('. ')}</span></span></div>`).join('')}</div>` : ''}
    ${extra ? `<p class="small muted">${extra === 1 ? 'Un dato más' : `${extra} datos más`} para la pestaña Progreso.</p>` : ''}
    ${p.loose ? '<p class="note">Hay varios registros por día en los pasos, el ejercicio, la energía o el agua. Pon «Agrupar por: Día» en el atajo: si no, el total puede salir mal.</p>' : ''}
    ${p.bad ? `<p class="small muted">${p.bad === 1 ? 'No he entendido una línea' : `No he entendido ${p.bad} líneas`} y no se importará.</p>` : ''}
    <button class="btn wide" data-act="healthsave">Añadir</button><p class="muted small">Lo que hayas apuntado tú no se pisa. Compara los pasos con la app Salud la primera vez.</p>`);
}
function healthGuide() {
  const copy = (t) => `<button class="chip" data-act="copy" data-t="${esc(t)}">${esc(t)}</button>`;
  open('Preparar el atajo', `<p>Se hace una vez. Empieza solo con los pasos, comprueba que funciona y añade el resto después. Los nombres pueden variar un poco según tu versión de iOS.</p>
    <h3>1. Un bloque para los pasos</h3><p>En la app Atajos, crea uno nuevo llamado «Salud para Cumbre» y añade:</p>
    <ol class="steps"><li><b>Buscar muestras de salud.</b> Tipo: Pasos. Fecha de inicio: en los últimos 7 días. Agrupar por: Día. Rellenar los que faltan: no.</li>
      <li><b>Repetir con cada uno</b>, usando esas muestras. Las dos acciones siguientes van dentro.</li>
      <li><b>Texto</b>, con cuatro partes separadas por barras: ${copy('pasos|')} Fecha de inicio <b>|</b> Fecha de finalización <b>|</b> Valor. Las tres últimas son la variable «Ítem repetido»: tócala para elegir qué dato muestra, y pon las fechas en formato ISO 8601 con hora.</li>
      <li><b>Añadir a variable</b>, con el nombre ${copy('Datos')}.</li></ol>
    <h3>2. El final</h3><p>Fuera de la repetición, y siempre lo último:</p><ol class="steps"><li><b>Combinar texto:</b> la variable Datos, con líneas nuevas.</li><li><b>Copiar al portapapeles.</b></li></ol>
    <p>Ejecútalo, da permiso para leer Salud y toca «Traer de Salud» aquí.</p>
    <h3>3. Más datos</h3><p>Repite el bloque antes del final, cambiando el tipo y la primera palabra. En los que no se agrupan, deja «Agrupar por» en ninguno.</p>
    <div class="list">${METRICS.slice(1).map((m) => `<div class="item"><span class="grow"><b>${m.type}</b><span class="muted small">${m.group ? 'Agrupar por día' : 'Sin agrupar'}</span></span>${copy(`${m.key}|`)}</div>`).join('')}</div>
    <p class="muted small">El ejercicio y el pulso suelen necesitar un Apple Watch. Si un dato no existe en tu Salud, no lo añadas.</p>
    <h3>4. Para no olvidarlo</h3><p>En Atajos, la pestaña Automatización puede ejecutarlo cada noche a una hora. El iPhone tiene que estar desbloqueado: bloqueado, no deja leer Salud.</p>
    <button class="btn wide" data-act="health">Probar ahora</button>`);
}

// ---------- menú pautado ----------
// Cada momento del día: qué toca y, si ya has comido, qué has apuntado. Si no es del menú, manda lo que has comido (own) y el plato pautado queda debajo.
function menuRows() {
  const n = S.menu && day >= S.menu.since ? L.modeOf(S, day) : null; if (!n) return [];
  const all = S.meals[day] || [];
  return dayPlan(S.menu, n, day, S.picks[day]).map((p) => { const meal = all.find((m) => (m.mn || m.out) && m.slot === p.slot); return { ...p, meal, own: meal ? [] : all.filter((m) => !m.mn && !m.out && !m.sp && slotOf(m, day) === p.slot) }; });
}
function viewMenu(plan, isToday) {
  if (!plan.length) return '';
  const n = modeFor(S.menu, L.modeOf(S, day)).n, full = L.menuDone(S, day), label = dayLabel(S.menu, day);
  return `<div class="card pot"><div class="row"><h3>${isToday ? 'Caldero de hoy' : 'Caldero'}${label ? `, día ${esc(label)}` : ''}</h3></div><div class="two"><button class="btn quiet" data-act="weekplan" data-k="weekplan">Planear</button><button class="btn quiet" data-act="shop" data-k="shop">La compra</button></div>
    ${S.menu.modes.length > 1 ? `<div class="seg" role="group" aria-label="Comidas del día">${S.menu.modes.map((m) => `<button data-act="menumode" data-n="${m.n}" data-k="mm-${m.n}" aria-pressed="${m.n === n}">${m.n} ${m.n === 1 ? 'comida' : 'comidas'}</button>`).join('')}</div>` : ''}
    <div class="dishes">${plan.map((p) => { const t = dishTotals(p.dish), k = `data-slot="${p.slot}"`; return p.meal
    ? `<div class="dish done"><button class="grow" data-act="mealinfo" data-id="${p.meal.id}"><span class="muted small">${SLOTS[p.slot]}${p.meal.out ? ', comodín' : ''}</span><b>${esc(p.meal.name)}</b><span class="muted small num">${fmt.num(p.meal.kcal)} kcal, ${p.meal.protein} g de proteína</span></button>${thumb(p.meal)}<span class="tick">${icon('check')}</span></div>`
    : p.own.length ? `${p.own.map((m, i) => `<div class="dish done ${i ? 'more' : ''}"><button class="grow" data-act="mealinfo" data-id="${m.id}">${i ? '' : `<span class="muted small">${SLOTS[p.slot]}</span>`}<b>${esc(m.name)}</b><span class="muted small num">${fmt.num(m.kcal)} kcal${m.protein ? `, ${m.protein} g de proteína` : ''}</span></button>${thumb(m)}<span class="tick">${icon('check')}</span></div>`).join('')}<button class="was small muted" data-act="dish" ${k} data-k="d-${p.slot}">En tu menú: ${esc(p.dish.name)}</button>`
    : `<div class="dish"><button class="grow" data-act="dish" ${k} data-k="d-${p.slot}"><span class="muted small">${SLOTS[p.slot]}</span><b>${esc(p.dish.name)}</b><span class="muted small num">Unas ${fmt.num(t.kcal)} kcal, ${t.protein} g de proteína</span></button><button class="tickbtn" data-act="eat" ${k} data-k="e-${p.slot}" aria-label="Apuntar ${esc(p.dish.name)}"><span class="tick">${icon('check')}</span></button></div>${tiles(p, n)}${p.slot === 4 && isToday ? '<button class="link hungry" data-act="hungry">Llego con mucha hambre</button>' : ''}`; }).join('')}</div>
    <p class="muted small">${full ? `Caldero completo: +${L.XP.menu} XP.` : 'Elige un cuadradito en cada comida. Toca el nombre para ver las cantidades y el círculo para apuntarlo. Si comes algo distinto en casa, «Otra cosa».'}</p></div>`;
}
const tiles = (p, n) => `${p.dishes.length < 2 ? '' : `<div class="tiles" role="group" aria-label="Elegir plato: ${SLOTS[p.slot]}">${[...p.dishes].sort((a, b) => (S.likes[b.id] || 0) - (S.likes[a.id] || 0)).map((d, i) => { const b = blockOf(S.menu, n, p.slot, d.id); return `<button data-act="pick" data-slot="${p.slot}" data-id="${d.id}" data-k="t-${p.slot}-${i}" aria-pressed="${d.id === p.dish.id}">${b || S.likes[d.id] > 0 ? `<i>${esc(b)}${S.likes[d.id] > 0 ? icon('heart') : ''}</i>` : ''}<span>${esc(d.name)}</span></button>`; }).join('')}</div>`}<div class="wilds"><button data-act="out" data-slot="${p.slot}" data-k="o-${p.slot}" class="wild">${icon('tent')}<span>Como fuera</span></button><button data-act="other" data-slot="${p.slot}" data-k="x-${p.slot}" class="wild">${icon('pen')}<span>Otra cosa</span></button></div>`;
// Los próximos días: cuántas comidas y qué plato en cada una. La compra usa esto.
function weekSheet() {
  const now = L.today(), top = $('.sheet')?.scrollTop;
  open('Planear la semana', `<p class="muted small">Viene con la rotación de tu menú. Cambia lo que quieras y la compra se ajusta sola.</p>
    ${Array.from({ length: 7 }, (_, i) => L.addDays(now, i)).map((d) => { const n = modeFor(S.menu, L.modeOf(S, d)).n; return `<section class="planday"><div class="row"><h3>${d === now ? 'Hoy' : esc(fmt.week(d))}</h3>${S.menu.modes.length > 1 ? `<select data-ch="planmode" data-id="${d}" data-k="pm-${d}" aria-label="Comidas">${S.menu.modes.map((m) => `<option value="${m.n}" ${m.n === n ? 'selected' : ''}>${m.n} ${m.n === 1 ? 'comida' : 'comidas'}</option>`).join('')}</select>` : ''}</div>
      ${dayPlan(S.menu, n, d, S.picks[d]).filter((p) => p.dishes.length > 1).map((p) => `<label class="f">${SLOTS[p.slot]}<select data-ch="planpick" data-id="${d}" data-slot="${p.slot}">${p.dishes.map((x) => { const b = blockOf(S.menu, n, p.slot, x.id); return `<option value="${x.id}" ${x.id === p.dish.id ? 'selected' : ''}>${b ? `${esc(b)}. ` : ''}${esc(x.name)}</option>`; }).join('')}</select></label>`).join('')}</section>`; }).join('')}
    <button class="btn wide" data-act="shop">Ver la compra</button>`);
  if (top) $('.sheet').scrollTop = top;
}
function viewForecast(now) {
  const f = L.menuForecast(S, now); if (!f) return '';
  return `<section><h2>¿Llego con este menú?</h2><div class="list">${f.map((x) => `<div class="item"><span class="grow"><b>${x.n} ${x.n === 1 ? 'comida' : 'comidas'} al día</b><span class="muted small">${x.perWeek > -0.05 ? 'No bajarías de peso' : x.fast ? 'Bajada demasiado rápida para mantenerla: coméntalo con tu nutricionista' : x.inTime ? `${kg(S.goalWeight)} hacia ${fmt.monthLong(x.eta)}, dentro de tu plazo` : x.eta ? `${kg(S.goalWeight)} hacia ${fmt.monthLong(x.eta)}, después de tu fecha` : `No llegaría a ${kg(S.goalWeight)} en dos años`}</span></span><b class="num">${signed(x.perWeek)} kg/sem.</b></div>`).join('')}</div>
    <p class="muted small">Cálculo por fórmula con tu peso actual, siguiendo el menú todos los días con 2 cucharadas de aceite${S.sport?.kcal && S.sport.week.length ? ` y ${fmt.num(S.sport.kcal)} kcal más los días de ${esc(S.sport.name.toLowerCase())}` : ''}. Al principio se nota más y luego se frena. Lo normal es ir algo más despacio: tu tendencia real manda.</p></section>`;
}
let pot = null;
const potDish = () => dayPlan(S.menu, L.modeOf(S, day), day, S.picks[day]).find((p) => p.slot === pot.slot).dishes.find((d) => d.id === pot.id);
function dishSheet() {
  const d = potDish(), all = dayPlan(S.menu, L.modeOf(S, day), day, S.picks[day]).find((p) => p.slot === pot.slot).dishes, t = dishTotals(d, pot.off), old = $('#dish')?.t.value ?? '';
  const qty = (i) => [i.q ? amount({ q: i.q, unit: i.u || 'ud' }) : '', i.t].filter(Boolean).join(', '), top = $('.sheet')?.scrollTop;
  open(esc(d.name), `<div class="potart">${cauldron([...d.items.map((_, i) => !pot.off.includes(i)), ...(pot.oil ? [true] : [])])}</div>
    <p class="num potsum" role="status"><b>${fmt.num(t.kcal + (pot.oil ? L.OIL : 0))} kcal</b>, ${t.protein} g de proteína</p>
    <div class="ings" role="group" aria-label="Ingredientes">${d.items.map((x, i) => `<button type="button" data-act="ing" data-n="${i}" aria-pressed="${!pot.off.includes(i)}"><b>${esc(x.n)}</b><span class="num">${esc(qty(x))}</span></button>`).join('')}<button type="button" data-act="oil" aria-pressed="${pot.oil}"><b>Aceite</b><span>1 cucharada</span></button></div>
    <p class="muted small">Quita lo que no te hayas comido.${d.items.some((x) => x.g) ? ' Donde hay dos opciones, elige una.' : ''}</p>
    <div class="two">${[[1, 'Me encanta'], [-1, 'No es lo mío']].map(([v, t]) => `<button type="button" class="btn quiet like" data-act="like" data-n="${v}" aria-pressed="${S.likes[d.id] === v}">${t}</button>`).join('')}</div>
    <form class="form" id="dish">${ideasFor(d.items).length ? `<div><h3>Ideas para que apetezca</h3><div class="chips ideas">${ideasFor(d.items).map((x) => `<button type="button" data-act="idea">${esc(x)}</button>`).join('')}</div></div>` : ''}<label class="f">¿Cuál o cómo? (opcional)<input name="t" maxlength="60" autocomplete="off" placeholder="Salmón al horno con brócoli" value="${esc(old)}"></label><button class="btn wide">Me lo he comido</button></form>
    ${snackMove(pot.slot)}
    ${all.length > 1 ? `<section><h3>Prefiero otro plato</h3><div class="chips">${all.filter((x) => x.id !== d.id).map((x) => `<button type="button" data-act="swap" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div></section>` : ''}`);
  if (top) $('.sheet').scrollTop = top;
}
function eat(slot, id, opt) {
  const had = L.menuDone(S, day), m = L.eatDish(S, day, slot, id, opt); if (!m) return;
  keepShot(m); close(); commit(!had && L.menuDone(S, day) ? `Caldero completo: +${L.XP.menu} XP` : `${m.name}: ${fmt.num(m.kcal)} kcal`);
  if (!sheet.open) fedSheet(m, day);
}
// ---------- apoyo en los momentos difíciles ----------
const DIE = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9ZM12 3v5M4 7.5l3.5 2M20 7.5l-3.5 2M7.5 9.5h9L12 16.5ZM12 16.5V21"/></svg>';
const snackMove = (slot) => (slot === 1 || slot === 3) && S.menu && !modeFor(S.menu, L.modeOf(S, day)).meals.some((x) => x.slot === (slot === 1 ? 3 : 1))
  ? `<button type="button" class="btn quiet" data-act="movesnack" data-n="${slot}">${slot === 1 ? 'Pasar a la merienda' : 'Pasar a media mañana'}</button><p class="muted small">${slot === 1 ? 'La misma comida, más tarde. Ayuda si llegas a la cena con mucha hambre.' : 'Vuelve a su sitio original en el menú.'}</p>` : '';
function hungrySheet() {
  const late = S.menu && modeFor(S.menu, L.modeOf(S, day)).meals.some((x) => x.slot === 1);
  open('Hambre de dragón', `<p>Come algo ya, bebe agua y cocina con calma. Con el estómago templado se decide mejor.</p>
    <div class="list">${STARTERS.map((x, i) => `<button class="item slim" data-act="starter" data-n="${i}"><span class="grow"><b>${x[0]}</b></span><span class="muted num">${x[1]} kcal</span></button>`).join('')}</div>
    <p class="muted small">Se apunta como entrante y la cena te sigue esperando entera. Si te pasa casi cada noche, seguramente falta comida antes: refuerza la merienda.</p>${late ? snackMove(1) : ''}`);
}
let outSlot = 4;
function outSheet() {
  const left = Math.max(0, L.MAX_OUT - L.outsUsed(S, day));
  open('Como fuera', `<p>${left ? `Te ${left === 1 ? 'queda 1 comodín' : `quedan ${left} comodines`} esta semana: el caldero sigue contando como completo.` : 'Ya has usado los comodines de esta semana. Apúntalo igual: sigue sumando.'}</p>
    <form class="form" id="out"><label class="f">Qué vas a comer<input name="n" maxlength="50" autocomplete="off" placeholder="Hamburguesa con patatas"></label>
    <fieldset class="sizes"><legend class="sr">Tamaño</legend>${[['Ligera', 500, 'Ensalada completa, un plato'], ['Normal', 800, 'Plato principal y bebida'], ['A lo grande', 1300, 'Entrantes, postre o copas']].map(([t, k, x], i) => `<label><input type="radio" name="size" value="${k}" ${i === 1 ? 'checked' : ''}><span><b>${t}</b><span class="small muted">${x}. Unas ${fmt.num(k)} kcal</span></span></label>`).join('')}</fieldset>
    <label class="row checkrow"><span>Llevaba carne, pescado, huevo o legumbre</span><input type="checkbox" class="switch" role="switch" name="p" checked></label>
    <label class="row checkrow"><span>Llevaba verdura o fruta</span><input type="checkbox" class="switch" role="switch" name="v"></label><button class="btn wide">Apuntar</button></form>
    <p class="muted small">Truco: decide el plato antes de llegar, pide algo con proteína y comparte el postre. En la siguiente comida, vuelve al menú sin compensar.</p>`);
}
let quest = null;
function rollDice() {
  const done = S.quests[day] || [], pool = QUESTS.map((_, i) => i).filter((i) => i !== quest && !done.includes(QUESTS[i][0]));
  if (!pool.length) return open('Dado agotado', '<p>Has hecho todas las aventuras de hoy. El dragón pide un autógrafo.</p><button class="btn wide" data-act="close">Vale</button>');
  quest = pool[Math.floor(Math.random() * pool.length)]; const [, name, text] = QUESTS[quest], xp = done.length < L.MAX_QUESTS_XP;
  open('El dado del dragón', `<div class="form party"><div class="die"><svg viewBox="0 0 120 130" aria-hidden="true"><path d="m60 4 52 30v62l-52 30L8 96V34Z" fill="#C2461A"/><path d="M60 26 96 88H24Z" fill="#E8703A"/><path d="m60 4 0 22L8 34M60 26l52 8M8 34l16 54L8 96M112 34 96 88l16 8M24 88l36 38 36-38" fill="none" stroke="#7A2A0E" stroke-width="3" stroke-linejoin="round"/><text x="60" y="78" text-anchor="middle" font-size="28" font-weight="800" fill="#fff">${quest + 1}</text></svg></div>
    <div class="reveal"><h3>${name}</h3><p>${text}</p></div><button class="btn wide" data-act="questdone">Hecho${xp ? `: +${L.XP.quest} XP` : ''}</button><button class="btn quiet wide" data-act="dice">Otra tirada</button>
    <p class="muted small">Si al acabar sigues con hambre, es hambre: come.</p></div>`);
}
function cookSheet() {
  const now = L.today(), wd = (d) => (new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7, next = Array.from({ length: 7 }, (_, i) => L.addDays(now, i + 1));
  let dates = []; for (const d of next) { if (wd(d) < 5) dates.push(d); else if (dates.length) break; }
  const list = shopping(S.menu, (d) => ({ n: L.modeOf(S, d), picks: S.picks[d] }), dates, (d, slot) => slot !== 2).filter((e) => !/^fruta$/i.test(e.name));
  open('Cocinar por adelantado', `<p>Lo que llevan tus comidas del ${esc(fmt.week(dates[0]))} al ${esc(fmt.week(dates.at(-1)))}. Una sesión y entre semana solo calientas.</p>
    <div class="list">${dates.map((d) => { const p = dayPlan(S.menu, L.modeOf(S, d), d, S.picks[d]).find((x) => x.slot === 2); return p ? `<div class="item slim"><span class="grow"><b>${esc(p.dish.name)}</b><span class="muted small">${esc(fmt.week(d))}</span></span></div>` : ''; }).join('')}</div>
    <h3>Cantidades en total</h3><div class="list">${list.map((e) => `<div class="item slim"><span class="grow">${esc(e.name)}</span><b class="num">${esc(amount(e))}</b></div>`).join('')}</div>
    <ol class="steps"><li>Horno: verdura y pollo a la vez, en dos bandejas.</li><li>Mientras, cuece arroz, pasta o patata.</li><li>Reparte en recipientes y enfría pronto, en menos de una hora o dos.</li><li>Nevera para los próximos 2 o 3 días. El resto, al congelador; el arroz, mejor congelado si no es para mañana.</li></ol>
    <button class="btn quiet" data-act="weekplan">Cambiar platos</button>`);
}
const ALERTS = [['snack', 'Merienda', 'L a V', 'MO,TU,WE,TH,FR', '17:00', 'Merienda: tu yo de la cena te lo agradecerá'], ['dinner', 'Cena', 'cada día', 'MO,TU,WE,TH,FR,SA,SU', '20:00', 'El caldero de la cena está listo'],
  ['boring', 'Dado', 'sábado', 'SA', '17:30', '¿Hambre o aburrimiento? Tira el dado del dragón'], ['cook', 'Cocinar', 'domingo', 'SU', '18:00', 'Cocina por adelantado: 1 hora y semana resuelta']];
function alertsSheet() {
  open('Avisos a tus horas', `<p>Se añaden a tu calendario. Deja solo los que te ayuden.</p><form class="form" id="alerts">${ALERTS.map(([id, t, w, , h]) => `<div class="row alertrow"><label class="row"><input type="checkbox" class="switch" role="switch" name="${id}" checked><span><b>${t}</b><br><span class="muted small">${w}</span></span></label><input type="time" name="t-${id}" value="${h}" aria-label="Hora: ${t}"></div>`).join('')}<p class="err" role="alert"></p><button class="btn wide">Añadir al calendario</button><p class="muted small">Para cambiarlos después, bórralos en la app Calendario y créalos de nuevo.</p></form>`);
}
function plansSheet() {
  open('Planes que funcionan', `<p>Elige uno o dos. Decidirlo antes evita decidir con hambre.</p><div class="list">${PLANS.map(([a, b], i) => { const has = S.plans.some((p) => p.if === a); return `<button class="item ${has ? 'done' : ''}" data-act="addplan" data-n="${i}" aria-pressed="${has}"><span class="grow"><b>Si ${a}</b><span class="muted">${b}</span></span><span class="tick">${icon('check')}</span></button>`; }).join('')}</div>`);
}

let shopDays = 7;
function shopList() {
  const now = L.today(), dates = Array.from({ length: shopDays }, (_, i) => L.addDays(now, i));
  return shopping(S.menu, (d) => ({ n: L.modeOf(S, d), picks: S.picks[d] }), dates, (d, slot) => d === now && (S.meals[d] || []).some((m) => !m.sp && slotOf(m, d) === slot));
}
function shopSheet() {
  const list = shopList(), top = $('.sheet')?.scrollTop;
  open('La compra', `<div class="seg" role="group" aria-label="Días">${[3, 7].map((n) => `<button data-act="shopdays" data-n="${n}" aria-pressed="${shopDays === n}">${n} días</button>`).join('')}</div>
    <p class="muted small">Desde hoy y para una persona, según lo que has planeado.</p><button class="btn quiet" data-act="weekplan">Cambiar platos o comidas</button>
    <div class="list">${list.map((e) => { const on = S.pantry.includes(e.key); return `<button class="item slim ${on ? 'done' : ''}" data-act="buyitem" data-id="${esc(e.key)}" aria-pressed="${on}"><span class="grow"><b>${esc(e.name)}</b>${e.note ? `<span class="muted small">${esc(e.note)}${e.unit === 'ración' ? ' cada una' : ''}</span>` : ''}</span><span class="num">${esc(amount(e))}</span><span class="tick">${icon('check')}</span></button>`; }).join('')}</div>
    <button class="btn wide" data-act="shopshare">Enviar lista</button><button class="btn quiet" data-act="cook">Cocinar por adelantado</button>${S.pantry.length ? '<button class="btn quiet" data-act="shopclear">Desmarcar todo</button>' : ''}`);
  if (top) $('.sheet').scrollTop = top;
}
function viewRecipes() {
  if (!S.menu) return '';
  const rs = recipes(S.menu, S.meals);
  return `<section><div class="row"><h2>Recetario</h2><span class="muted">${rs.filter((r) => r.n).length} de ${rs.length}</span></div><p class="muted small">Cada plato de tu menú gana estrellas al cocinarlo 1, 3 y 7 veces.</p>
    <div class="badges">${rs.map((r) => `<div class="badge ${r.n ? 'got' : ''}"><span class="muted small">${SLOTS[r.slot]}</span><h3>${esc(r.name)}</h3><span class="stars" role="img" aria-label="${r.stars} de 3 estrellas">${[1, 2, 3].map((i) => `<i class="${i <= r.stars ? 'on' : ''}">${icon('star')}</i>`).join('')}</span><span class="muted small num">${r.n ? `${r.n} ${r.n === 1 ? 'vez' : 'veces'}` : 'Por estrenar'}</span></div>`).join('')}</div></section>`;
}
let newMenu = null;
async function loadMenu(file) {
  const isJSON = /\.json$/i.test(file.name) || file.type === 'application/json';
  if (!isJSON && !getAI()) return open('Falta la IA', '<p>Para leer un PDF o una foto hace falta activar la IA. Un archivo de menú de Cumbre se carga sin ella.</p><button class="btn wide" data-act="ai">Activar la IA</button>');
  const me = ++busy;
  try {
    if (!isJSON) open('Leyendo el menú', `<div class="form party"><div class="pet">${art(L.summary(S, L.today()), 'ok')}</div><p role="status">${dragonName()} está copiando las recetas. Puede tardar un par de minutos.</p></div>`);
    const raw = isJSON ? JSON.parse(await file.text()) : await readMenu(file);
    if (me !== busy) return;
    newMenu = cleanMenu(raw); if (!newMenu) throw 0;
  } catch (e) { if (me === busy) open('No se ha cargado', `<p>${esc(e instanceof AIError ? e.message : 'Ese archivo no contiene un menú que pueda leer.')}</p><button class="btn wide" data-act="close">Vale</button>`); return; }
  open('Revisa el menú', `<p>Compáralo con el original antes de guardarlo. Las calorías son estimadas y no cuentan el aceite.</p>
    ${newMenu.modes.map((m) => `<details class="menuopt" ${m.n === newMenu.mode ? 'open' : ''}><summary><b>${m.n} ${m.n === 1 ? 'comida' : 'comidas'}</b><span class="muted num">unas ${fmt.num(menuTargets(newMenu, m.n).kcal)} kcal al día</span></summary>
      ${m.meals.map((x) => `<h3>${SLOTS[x.slot]}</h3><ul>${x.dishes.map((d) => `<li><b>${esc(d.name)}</b><span class="muted small">${d.items.map((i) => `${esc(i.n)} ${esc(i.q ? amount({ q: i.q, unit: i.u || 'ud' }) : '')}`).join(', ')}</span></li>`).join('')}</ul>`).join('')}</details>`).join('')}
    <button class="btn wide" data-act="menusave">Guardar menú</button>`);
}

// ---------- deporte ----------
const WD = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], WDL = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
// Antes: fácil de digerir. Después: repone energía, además de la proteína del menú.
const FUEL = {
  a: [['Plátano y yogur', 150, 6, 1], ['Tostada con miel', 150, 4, 0], ['Dos mandarinas y una tostada', 160, 4, 1]],
  d: [['Ración extra de arroz o pasta', 150, 4, 0], ['Patata extra', 150, 4, 0], ['Vaso de leche y fruta', 190, 9, 1]],
};
const activities = (v) => [[1.2, 'Casi siempre sentado'], [1.375, 'Algo de movimiento'], [1.55, 'Deporte 3 a 6 días por semana']].map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('');
function viewSport() {
  if (!S.sport || (day < S.sport.since && !L.matchOn(S, day))) return '';
  const duel = L.duel(S, day);
  const name = esc(S.sport.name.toLowerCase()), res = S.sportDays[day]?.res, all = S.meals[day] || [], extra = L.sportExtra(S, day);
  if (S.sportDays[day]?.hurt) return `<div class="card pot"><h3>Día de recuperar</h3><p>Descansar cumple hoy la misión de moverte. Si el dolor es fuerte, hay hinchazón o dura más de unos días, que lo vea un profesional.</p>${duel ? `<p>${esc(duel.beast.name)} te espera. Si el partido se aplaza, cambia la fecha.</p><button class="btn quiet" data-act="match" data-id="${duel.id}">Cambiar la fecha</button>` : ''}<button class="link" data-act="sportundo">Deshacer</button></div>`;
  if (!L.sportOn(S, day)) return `<button class="btn quiet wide" data-act="sporton" data-k="sport">${icon('bolt')}Hoy hay ${name}</button>`;
  const row = (k, t) => { const m = all.find((x) => x.sp === k); return `<div class="fuel"><h4>${t}</h4>${m ? `<button class="fed" data-act="mealinfo" data-id="${m.id}">${icon('check')}${esc(m.name)}</button>` : `<div class="chips">${FUEL[k].map((x, i) => `<button data-act="fuel" data-id="${k}" data-n="${i}">${x[0]}</button>`).join('')}</div>`}</div>`; };
  const kc = extra ? `<span class="muted num">+${fmt.num(extra)} kcal</span>` : '';
  return `<div class="card pot ${duel ? 'arena' : ''}">${duel ? duelHead(duel, kc) : `<div class="row"><h3>${day === L.today() ? 'Hoy hay' : 'Hubo'} ${name}</h3>${kc}</div>`}
    ${row('a', duel?.time ? `Antes, entre las ${clock(duel.time, -120)} y las ${clock(duel.time, -60)}` : '1 o 2 horas antes')}${row('d', 'Después')}
    ${res ? `<div class="row"><span>${{ g: 'Partido ganado', p: 'Partido perdido', j: 'Jugado' }[res]}</span><button class="link" data-act="sportundo">Deshacer</button></div>` : `<div class="three">${[['g', 'Ganado'], ['p', 'Perdido'], ['j', 'Jugado']].map(([k, t]) => `<button class="btn quiet" data-act="played" data-id="${k}" data-k="pl-${k}">${t}</button>`).join('')}</div><div class="two">${duel ? `<button class="link" data-act="match" data-id="${duel.id}">Se aplaza</button>` : '<button class="link" data-act="sportoff">Hoy no juego</button>'}<button class="link" data-act="hurt">Tengo molestias</button></div>`}</div>`;
}
// ---------- la pista del dragón ----------
const RIVAL_IDS = RIVALS.map((r) => r.id);
const rivalCards = () => L.ladder(S, RIVAL_IDS).map((r) => { const b = BEASTS.find((x) => x.id === r.id); return { ...r, name: b.name, art: beast(b.look), dead: beast(b.look, true) }; });
const dailyDuel = (now) => { const d = daily(now, RIVAL_IDS.filter((id) => S.game.stars[id])); return d && { ...d, n: S.game.daily.n, done: S.game.daily.last === now }; };
function viewCourt(now) {
  const n = L.gamesLeft(S, now), r = rivalCards(), foe = r.find((x) => x.open && !x.stars), total = r.reduce((a, x) => a + x.stars, 0), day = !foe && dailyDuel(now), tale = foe ? `Te espera: ${esc(foe.name)}` : `${total} de ${r.length * 3} estrellas. ${day.done ? 'Reto de hoy superado' : `Reto de hoy: ${day.twist.name.toLowerCase()}`}`;
  return `<section><div class="card courtcard"><div class="grow"><h2>La pista del dragón</h2><p class="small">${n ? `${n === 1 ? '1 partida lista' : `${n} partidas listas`}. ${tale}` : `Apunta una comida y se abre una partida. ${tale}`}</p></div>${n ? '<button class="btn" data-act="play" data-k="play">Jugar</button>' : icon('lock')}</div></section>`;
}
function playCourt() {
  const now = L.today(), rivals = rivalCards(), at = rivals.findIndex((x) => x.open && !x.stars);
  if (!L.gamesLeft(S, now)) return;
  close();
  openCourt({ dragon: art(L.summary(S, now), 'happy'), rivals, at: at < 0 ? 0 : at, powers: L.powersReady(S, now), hints: !S.game.stars[RIVAL_IDS[0]], left: () => L.gamesLeft(S, L.today()), daily: () => dailyDuel(now),
    onServe: () => { L.startGame(S, L.today()); save(); }, onEnd: (e) => { if (e.daily) { L.endDaily(S, now, e.win); save(); return { rivals: rivalCards(), opened: false }; } const r = L.endDuel(S, RIVAL_IDS, e.id, e.win, e.stars); save(); return { ...r, rivals: rivalCards() }; }, onClose: () => render() });
}

// ---------- combates de liga ----------
const clock = (t, add) => { const [h, m] = t.split(':').map(Number), x = (h * 60 + m + add + 1440) % 1440; return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };
const RES = { g: 'Ganado', p: 'Perdido', j: 'Jugado' };
const rivalText = (g) => [g.time && clock(g.time, 0), g.rival && `contra ${esc(g.rival)}`].filter(Boolean).join(', ');
function duelHead(d, kc) {
  const end = d.res && { g: 'Ha caído', p: 'Escapó con 1 de vida', j: 'Combate librado' }[d.res];
  return `<div class="row"><span class="small">Combate de liga</span>${kc}</div>
    <div class="foe"><div class="foe-art">${boss(d.beast.look, d.res)}</div><div class="foe-txt"><h3>${esc(d.beast.name)}</h3><p class="small">${rivalText(d) || esc(d.beast.line)}</p>
      <div class="bar hp" role="img" aria-label="Vida: ${d.hp} de 100"><i style="width:${d.hp}%"></i></div><span class="small muted num">${end || `${d.hp} / 100 de vida`}</span></div></div>
    ${d.res ? '' : `<div class="fuel"><h4>Golpes de preparación: 20 cada uno</h4><ul class="prep">${d.prep.map((x) => `<li class="${x.got ? 'on' : ''}">${x.id === 'sleep' ? `<button data-act="bosssleep" data-k="bosssleep" aria-pressed="${x.got}">${icon('check')}${x.name}</button>` : `<span>${icon('check')}${x.name}${x.got ? '<span class="sr">: hecho</span>' : ''}</span>`}</li>`).join('')}</ul></div>`}`;
}
function viewNext(now) {
  const g = L.nextMatch(S, L.addDays(now, 1)); if (!g || L.matchOn(S, now)) return '';
  const n = L.diffDays(now, g.date); if (n > 7) return '';
  return `<button class="card foe nextduel" data-act="match" data-id="${g.id}" data-k="next-duel"><span class="foe-art">${boss(L.BOSSES[g.boss].look)}</span><span class="foe-txt"><b>${n === 1 ? 'Combate mañana' : `Combate en ${n} días`}</b><span>${esc(L.BOSSES[g.boss].name)}</span><span class="small muted">${esc(fmt.week(g.date))}${rivalText(g) ? `, ${rivalText(g)}` : ''}</span></span></button>`;
}
function leagueSheet() {
  if (!S.sport) return sportSheet();
  const now = L.today(), left = S.league.filter((g) => !L.matchResult(S, g)), done = S.league.filter((g) => L.matchResult(S, g)).reverse();
  const row = (g) => `<button class="item slim" data-act="match" data-id="${g.id}"><span class="mini">${boss(L.BOSSES[g.boss].look, L.matchResult(S, g))}</span><span class="grow"><b>${esc(fmt.week(g.date))}</b><span class="muted small">${rivalText(g) || esc(L.BOSSES[g.boss].name)}</span></span><span class="muted small">${L.matchResult(S, g) ? RES[L.matchResult(S, g)] : g.date < now ? 'Sin resultado' : ''}</span></button>`;
  open('Calendario de liga', `<p>Cada partido invoca a una bestia mayor. Ganes o pierdas, jugarlo da ${L.XP.boss} XP, ${L.COINS.boss} monedas y un trofeo.</p>
    ${left.length ? `<div class="list">${left.map(row).join('')}</div>` : ''}
    <button class="btn wide" data-act="match">Añadir partido</button>
    ${done.length ? `<h3>Jugados</h3><div class="list">${done.map(row).join('')}</div>` : ''}`);
}
let matchId = null;
function matchSheet(id, date) {
  const g = S.league.find((x) => x.id === id), res = g && L.matchResult(S, g); matchId = g?.id || null;
  open(g ? 'Partido de liga' : 'Partido nuevo', `<form class="form" id="match" novalidate>${g ? `<div class="party"><div class="foe-art big">${boss(L.BOSSES[g.boss].look, res)}</div><h3>${esc(L.BOSSES[g.boss].name)}</h3><p class="muted">${esc(L.BOSSES[g.boss].line)}</p></div>` : ''}
    ${res ? `<p>${esc(fmt.week(g.date))}: ${RES[res].toLowerCase()}. Para cambiar el resultado, ve a ese día en Hoy.</p>` : ''}
    <div class="two" ${res ? 'hidden' : ''}><label class="f">Día<input type="date" name="d" value="${g?.date || date || L.today()}" min="${S.start}"></label><label class="f">Hora (opcional)<input type="time" name="t" value="${g?.time || ''}"></label></div>
    <label class="f">Rival (opcional)<input name="r" maxlength="40" autocomplete="off" value="${esc(g?.rival || '')}" placeholder="Los Imparables"></label>
    <p class="err" role="alert"></p><button class="btn wide">Guardar</button>${g ? '<button type="button" class="btn danger" data-act="matchdel">Quitar partido</button>' : ''}<button type="button" class="btn quiet" data-act="league">Ver el calendario</button></form>`);
}
// El desenlace: el dragón ataca y la bestia cae o se retira. Con menos movimiento, se ve directamente el final.
function duelSheet(d) {
  const m = L.summary(S, L.today()), still = matchMedia('(prefers-reduced-motion: reduce)').matches, how = d.res;
  open(how === 'g' ? 'Bestia derrotada' : how === 'p' ? 'La bestia se retira' : 'Combate librado', `<div class="form party"><div class="vs"><div class="pet">${art(m, 'happy')}</div><div class="foe-art">${boss(d.beast.look, still ? how : undefined)}</div></div>
    <h3>${esc(d.beast.name)}</h3><p>${{ g: 'Cae con estrépito y te deja la pista libre.', p: 'Se marcha cojeando, con 1 de vida. Has peleado hasta el final.', j: 'El polvo se posa. Seguís los dos en pie.' }[how]}</p>
    <p class="muted">Trofeo: ${esc(d.beast.trophy)}. +${L.XP.boss} XP y ${L.COINS.boss} monedas</p><p class="small muted">Ahora toca recuperar: bebe agua y come de verdad.</p><button class="btn wide" data-act="close">Recoger el trofeo</button></div>`);
  if (still) return;
  const el = $('.vs .foe-art', sheet);
  setTimeout(() => { if (el.isConnected) { el.innerHTML = boss(d.beast.look, how); fx.confetti(); } }, 1250);
}
function trophyRow() {
  const all = L.trophies(S).reverse(); if (!all.length) return '';
  return `<div class="trophies">${all.map((g) => `<button data-act="match" data-id="${g.id}"><span>${boss(g.beast.look, g.res)}</span><b>${esc(g.beast.trophy)}</b><span class="small muted">${esc(fmt.short(g.date))}, ${RES[g.res].toLowerCase()}</span></button>`).join('')}</div>`;
}
function viewLeague() {
  const x = L.sportSummary(S); if (!S.sport) return '';
  const league = `${trophyRow()}<button class="btn quiet" data-act="league">Calendario de liga</button>`;
  if (!x.played) return S.league.length ? `<section><h2>Tu ${esc(S.sport.name.toLowerCase())}</h2>${league}</section>` : '';
  return `<section><h2>Tu ${esc(S.sport.name.toLowerCase())}</h2><div class="stats"><div><b class="num">${x.played}</b><span>${x.played === 1 ? 'día jugado' : 'días jugados'}</span></div>${x.won + x.lost ? `<div><b class="num">${x.won} de ${x.won + x.lost}</b><span>partidos ganados</span></div>` : ''}</div>${league}</section>`;
}
function sportSheet() {
  const x = S.sport || { name: 'Pádel', kcal: 300, week: [] };
  open('Tu deporte', `<form class="form" id="sport" novalidate><label class="f">Deporte<input name="n" maxlength="30" autocomplete="off" value="${esc(x.name)}"></label>
    <fieldset class="days"><legend>Días en que sueles jugar</legend>${WD.map((t, i) => `<label><input type="checkbox" name="d" value="${i}" aria-label="${WDL[i]}" ${x.week.includes(i) ? 'checked' : ''}><span aria-hidden="true">${t}</span></label>`).join('')}</fieldset>
    <label class="f">Comida extra esos días (kcal)<input name="k" inputmode="numeric" autocomplete="off" maxlength="4" value="${x.kcal}"></label>
    <p class="muted small">Unas 300 kcal van bien para hora y media de juego. Se suman a la orientación de tu menú. Sin menú no se suman, porque el deporte ya entra en tu nivel de actividad.</p>
    <p class="err" role="alert"></p><button class="btn wide">Guardar</button>${S.sport ? '<button type="button" class="btn danger" data-act="sportdel">Quitar</button>' : ''}</form>`);
}
function profileSheet() {
  const p = S.profile;
  open('Sobre ti', `<form class="form" id="profile" novalidate><div class="two"><label class="f">Altura (cm)<input name="height" inputmode="numeric" autocomplete="off" value="${p.height ?? ''}"></label><label class="f">Edad<input name="age" inputmode="numeric" autocomplete="off" value="${p.age ?? ''}"></label></div>
    <label class="f">Sexo, para estimar calorías<select name="sex">${[['', 'Prefiero no decirlo'], ['m', 'Hombre'], ['f', 'Mujer']].map(([k, t]) => `<option value="${k}" ${p.sex === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="f">Actividad habitual<select name="activity">${activities(p.activity || 1.375)}</select></label><p class="err" role="alert"></p><button class="btn wide">Guardar</button></form>`);
}

// ---------- informe para el nutricionista ----------
let rep = null;
const repEnd = () => (rep.week === 'last' ? lastSunday(L.today()) : L.today());
function reportSheet() {
  const now = L.today(), last = lastSunday(now), has = (end) => Array.from({ length: 7 }, (_, i) => S.meals[L.addDays(end, -i)]).some((x) => x?.length);
  rep = { week: reportDue(S, now) || !has(now) ? 'last' : 'now', url: '' }; if (!has(last)) rep.week = 'now';
  const sw = (n, t) => `<label class="row checkrow"><span>${t}</span><input type="checkbox" class="switch" role="switch" name="${n}" ${S.report[n] ? 'checked' : ''}></label>`;
  open('Informe semanal', `<form class="form" id="report"><div class="seg" role="group" aria-label="Semana">${[['now', 'Últimos 7 días'], ['last', 'Lunes a domingo']].map(([id, t]) => `<button type="button" data-act="repweek" data-id="${id}">${t}</button>`).join('')}</div><p class="small muted" id="repinfo" role="status"></p>
    <label class="f">Tu nombre (opcional)<input name="name" maxlength="40" autocomplete="off" value="${esc(S.report.name)}"></label>
    <label class="f">Nota para tu nutricionista (opcional)<textarea class="plain" name="note" rows="3" maxlength="500" placeholder="El jueves tuve una cena de trabajo">${esc(S.report.note)}</textarea></label>
    ${sw('weight', 'Incluir mi peso')}${sw('habits', 'Incluir pasos, sueño y hábitos')}
    <button type="button" class="btn wide" data-act="repshare">Enviar enlace</button><div class="two"><button type="button" class="btn quiet" data-act="repcopy">Copiar</button><a class="btn quiet" id="repview" href="informe.html">Ver antes</a></div>
    <p class="muted small">Quien tenga el enlace puede ver el informe, y no se puede anular una vez enviado. No caduca ni se actualiza: cada semana es uno nuevo.</p></form>`);
  repBuild();
}
// El enlace se prepara con cada cambio: iOS solo deja compartir justo al tocar el botón.
async function repBuild() {
  const f = $('#report'); if (!f) return;
  const me = rep, turn = (rep.turn = (rep.turn || 0) + 1), end = repEnd();
  Object.assign(S.report, { name: f.name.value, note: f.note.value, weight: f.weight.checked, habits: f.habits.checked }); save();
  f.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === rep.week));
  const r = buildReport(S, end, L.today(), S.report), n = r.d.filter((d) => d.m.length).length;
  $('#repinfo').textContent = `Del ${fmt.short(r.f)} al ${fmt.short(end)}. ${n ? `${n} de 7 días con comidas apuntadas.` : 'Aún no hay comidas apuntadas.'}`;
  const url = `${new URL('informe.html', location.href.split('#')[0])}#${await encode(r)}`;
  if (me !== rep || turn !== rep.turn) return;
  rep.url = url; const a = $('#repview'); if (a) a.href = url;
}
const repSent = () => { const e = repEnd(), done = e < L.today() ? e : lastSunday(L.today()); if (!S.report.last || done > S.report.last) S.report.last = done; S.report.note = ''; close(); commit('Informe listo para tu nutricionista'); };

async function exportData() {
  const name = `cumbre-${L.today()}.json`, prev = S.lastBackup;
  S.lastBackup = L.today();
  const file = new File([JSON.stringify(S)], name, { type: 'application/json' });
  try {
    await shareFile(file);
    commit('Copia guardada');
  } catch (e) { S.lastBackup = prev; if (e.name !== 'AbortError') toast('No se ha podido crear la copia.'); }
}
function importData() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = async () => {
    try {
      const s = L.upgrade(JSON.parse(await i.files[0].text()));
      if (!L.isValidState(s)) throw 0;
      if (S && !confirm('La copia sustituirá los datos actuales. ¿Continuar?')) return;
      S = s; xpSeen = null; day = L.today(); tab = 'hoy'; commit('Copia restaurada');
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
  add: (b) => { const i = b.closest('form').v; i.value = (parseInt(i.value.replace(/\D/g, ''), 10) || 0) + +b.dataset.n; },
  weigh: (b) => weighSheet(b.dataset.date, !!b.dataset.pick),
  nudge: (b) => { const i = b.closest('form').w, v = L.parseNum(i.value); if (v) i.value = fmt.num(v + +b.dataset.n, 1); },
  delweight: () => { delete S.weights[sheetDate]; delete S.waist[sheetDate]; close(); commit('Registro borrado'); },
  ritual: startRitual,
  rnext: () => { ritual.i++; ritualStep(); },
  rset: (b) => { L.setHabit(S, day, ritual.steps[ritual.i].id, +b.dataset.n); save(); ritual.i++; ritualStep(); },
  chest: chestSheet,
  openchest: (b) => {
    const loot = L.openChest(S, b.dataset.date); if (!loot) return close();
    save(); render();
    const x = RELICS.find((k) => k.id === loot.relic), more = L.pendingChests(S, L.today()).length;
    open(x ? 'Una reliquia' : 'Monedas', `<div class="form party"><div class="chestbtn">${chest(true)}</div>${x ? `<div class="badge got"><div class="hex">${icon(x.icon)}</div><h3>${x.name}</h3><p class="lore">${x.text}</p></div>` : ''}<p><b>+${loot.coins} monedas</b></p><button class="btn wide" data-act="${more ? 'chest' : 'close'}">${more ? 'Abrir el siguiente' : 'Guardar'}</button></div>`);
  },
  buy: (b) => { const it = SHOP.find((x) => x.id === b.dataset.id), fresh = it.cost && !S.owned.includes(it.id); if (L.buy(S, it.id, L.summary(S, L.today()).coins)) commit(fresh ? `${it.name}: comprado` : ''); },
  rename: () => open('Nombre del dragón', `<form class="form" id="name"><label class="f">Nombre<input name="n" maxlength="20" autocomplete="off" value="${esc(S.dragon)}"></label><button class="btn wide">Guardar</button></form>`),
  meal: () => { shot = null; ownSlot = null; typed = ''; mealSheet(); }, other: (b) => { shot = null; typed = ''; ownSlot = +b.dataset.slot; mealSheet(); }, mealshot: () => (lateId ? laterSheet() : mealSheet()),
  later: (b) => { lateId = b.dataset.id; typed = S.meals[day].find((x) => x.id === lateId).name; laterSheet(); },
  ing2: (b) => { const { date, id, n } = b.dataset; L.toggleIng(S, date, id, n); commit(); $(`#sheet .magics`)?.replaceWith(document.createRange().createContextualFragment(ingPick(S.meals[date].find((x) => x.id === id), date))); },
  photos: () => { photoDays = 7; photosSheet(); }, morephotos: () => { photoDays += 14; const t = $('.sheet').parentElement.scrollTop; photosSheet(); sheet.scrollTop = t; }, seephoto: (b) => seePhoto(b.dataset.date, b.dataset.id),
  sharephoto: async (b) => { try { const f = await getPhoto(b.dataset.id); if (!f) return toast('Esa foto ya no está en este dispositivo.'); await shareFile(new File([f], 'comida.jpg', { type: 'image/jpeg' })); } catch (e) { if (e.name !== 'AbortError') toast('No se ha podido enviar.'); } },
  delphoto: (b) => { const m = S.meals[b.dataset.date]?.find((x) => x.id === b.dataset.id); forget(b.dataset.id); if (m) delete m.ph; close(); commit('Foto borrada. La comida sigue apuntada'); },
  wipephotos: () => { if (!confirm('Se borrarán todas las fotos de comida de este dispositivo. Las comidas seguirán apuntadas.')) return; clearPhotos().catch(() => {}); pics.clear(); Object.values(S.meals).flat().forEach((m) => delete m.ph); close(); commit('Fotos borradas'); },
  ai: () => aiSheet(), remind,
  calc: async (b) => {
    const f = b.form, photo = b.dataset.n === '1', id = lateId; typed = f.n.value.trim();
    if (!typed && !photo) { $('.err', f).textContent = 'Escribe primero qué has comido.'; f.n.focus(); return; }
    const file = !photo ? null : id ? await getPhoto(id).catch(() => null) : shot.file;
    if (photo && !file) { $('.err', f).textContent = 'No encuentro la foto. Prueba con el texto.'; return; }
    if (sheet.open) analyse({ file, text: typed, name: typed, id });
  },
  delai: () => { setAI(null); close(); render(); toast('Clave borrada'); },
  again: (b) => { const m = L.frequentMeals(S, L.today()).find((x) => x.id === b.dataset.id); if (m) saveMeal({ name: m.name, kcal: m.kcal, protein: m.protein, veg: m.veg, ing: m.ing }); },
  portion: (b) => { est.k = +b.dataset.n; estSheet($('.shot', sheet)?.src); },
  saveest: () => {
    const { id } = est.input, m = estMeal(); if (!id) return saveMeal(m, est.date);
    if (S.meals[est.date].find((x) => x.id === id)?.ing?.length) delete m.ing; // los ingredientes ya marcados se respetan
    L.updateMeal(S, est.date, id, m); close(); commit(`${m.name}: ${fmt.num(m.kcal)} kcal`);
  },
  fixest: () => editMeal(estMeal(), est.input.id || ''),
  editmeal: (b) => editMeal(S.meals[day].find((x) => x.id === b.dataset.id), b.dataset.id),
  mealinfo: (b) => { const m = S.meals[day].find((x) => x.id === b.dataset.id); open(esc(m.name), `<div class="stats"><div><b class="num">${fmt.num(m.kcal)} kcal</b><span>estimadas</span></div><div><b class="num">${m.protein} g</b><span>de proteína</span></div></div>${m.ph ? `<button data-act="seephoto" data-date="${day}" data-id="${m.id}" aria-label="Ver la foto"><img class="shot" data-ph="${m.id}" alt="Foto de ${esc(m.name)}"></button>` : ''}${flameRow(m)}${ingPick(m, day)}${slotPick(m, day)}${photoBtn(m, day)}<button class="btn quiet" data-act="later" data-id="${m.id}">${icon('star')}Calcular con IA</button><button class="btn quiet" data-act="editmeal" data-id="${m.id}">Corregir</button><button class="btn quiet" data-act="dupmeal" data-id="${m.id}">Apuntar otra igual</button><button class="btn danger" data-act="delmeal" data-id="${m.id}">Borrar</button>`); },
  dupmeal: (b) => { const m = S.meals[day].find((x) => x.id === b.dataset.id); saveMeal({ name: m.name, kcal: m.kcal, protein: m.protein, veg: m.veg, ing: m.ing }); },
  delmeal: (b) => { forget(b.dataset.id); L.removeMeal(S, day, b.dataset.id); close(); commit('Comida borrada'); },
  sos: sosSheet,
  craved: () => { const d = L.today(); L.addCraving(S, d); const x = S.days[d].c <= L.MAX_CRAVINGS_XP; close(); commit(x ? `Antojo superado: +${L.XP.craving} XP` : 'Antojo superado'); },
  range: (b) => { range = b.dataset.id; render(); },
  slot: (b) => { const m = S.meals[b.dataset.date]?.find((x) => x.id === b.dataset.id); if (!m) return; m.slot = +b.dataset.n; save(); render(); b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); },
  report: reportSheet, repweek: (b) => { rep.week = b.dataset.id; repBuild(); },
  repshare: async () => {
    if (!rep.url) return; if (!navigator.share) return act.repcopy();
    try { await navigator.share({ title: 'Mi informe semanal', url: rep.url }); repSent(); } catch (e) { if (e.name !== 'AbortError') act.repcopy(); }
  },
  repcopy: async () => { if (!rep.url) return; try { await navigator.clipboard.writeText(rep.url); repSent(); toast('Enlace copiado'); } catch { $('#repinfo').textContent = 'No se ha podido copiar. Toca «Ver antes» y comparte la página desde Safari.'; } },
  menumode: (b) => { L.setMode(S, day, +b.dataset.n); commit(); },
  dish: (b) => { const p = menuRows().find((x) => x.slot === +b.dataset.slot); pot = { slot: p.slot, id: p.dish.id, off: firstOff(p.dish), oil: false }; dishSheet(); },
  eat: (b) => { const p = menuRows().find((x) => x.slot === +b.dataset.slot); eat(p.slot, p.dish.id); },
  ing: (b) => {
    const i = +b.dataset.n, it = potDish().items, was = pot.off.includes(i);
    pot.off = was ? pot.off.filter((x) => x !== i) : [...pot.off, i];
    if (was && it[i].g) it.forEach((x, j) => { if (j !== i && x.g === it[i].g && !pot.off.includes(j)) pot.off.push(j); });
    dishSheet(); $(`[data-act=ing][data-n="${i}"]`).focus({ preventScroll: true });
  },
  oil: () => { pot.oil = !pot.oil; dishSheet(); $('[data-act=oil]').focus({ preventScroll: true }); },
  swap: (b) => { pot.id = b.dataset.id; pot.off = firstOff(potDish()); $('.sheet').scrollTop = 0; dishSheet(); },
  sport: sportSheet, profile: profileSheet, sportdel: () => { L.setSport(S, null); close(); commit('Deporte quitado'); },
  sporton: () => { L.setSportDay(S, day, true); commit(); }, sportoff: () => { L.setSportDay(S, day, false); commit(); },
  play: playCourt, league: leagueSheet, match: (b) => matchSheet(b.dataset.id),
  matchdel: () => { if (!confirm('¿Quitar este partido del calendario?')) return; L.deleteMatch(S, matchId); close(); commit('Partido quitado'); },
  bosssleep: () => { L.setHabit(S, day, 'sleep', S.days[day]?.h.sleep?.[0] ? 0 : 1); commit(); },
  played: (b) => {
    L.playSport(S, day, b.dataset.id); const d = L.duel(S, day);
    if (d) { commit(); if (sheet.open) sheet.addEventListener('close', () => setTimeout(() => duelSheet(d), 60), { once: true }); else duelSheet(d); return; }
    commit({ g: '¡Partido ganado!', p: 'Partido jugado', j: 'Partido jugado' }[b.dataset.id]);
  }, sportundo: () => { L.undoSport(S, day); commit(); },
  fuel: (b) => { const [name, kcal, protein, veg] = FUEL[b.dataset.id][+b.dataset.n]; L.addMeal(S, day, { name, kcal, protein, veg }).sp = b.dataset.id; commit(`${name}: ${fmt.num(kcal)} kcal`); },
  dice: rollDice, hungry: hungrySheet, cook: cookSheet, alerts: alertsSheet, plans: plansSheet,
  questdone: () => { L.addQuest(S, day, QUESTS[quest][0]); quest = null; close(); commit('Aventura completada'); setTimeout(fx.confetti, 200); },
  starter: (b) => { const [name, kcal, protein, veg] = STARTERS[+b.dataset.n]; L.addMeal(S, day, { name, kcal, protein, veg }).sp = 'h'; close(); commit(`${name}: apuntado`); },
  out: (b) => { outSlot = +b.dataset.slot; outSheet(); },
  movesnack: (b) => { const n = +b.dataset.n; L.moveSnack(S, n, L.today()); close(); commit(n === 1 ? 'Ahora es tu merienda' : 'De vuelta a media mañana'); },
  like: (b) => { const v = +b.dataset.n; if (S.likes[pot.id] === v) delete S.likes[pot.id]; else S.likes[pot.id] = v; save(); render(); dishSheet(); },
  idea: (b) => { const f = $('#dish'); f.t.value = b.textContent; },
  addplan: (b) => { const [a, t] = PLANS[+b.dataset.n], i = S.plans.findIndex((p) => p.if === a); if (i < 0) S.plans.push({ if: a, then: t }); else S.plans.splice(i, 1); save(); render(); plansSheet(); },
  hurt: () => { L.restDay(S, day); commit('Hoy toca cuidarse'); },
  tickle: (b) => { fx.trick(b); const egg = L.summary(S, L.today()).stage.index === 0; $('#joke').textContent = say(egg ? 'egg' : 'tickle', String(Math.random())); },
  weekplan: weekSheet, pick: (b) => { L.pick(S, day, +b.dataset.slot, b.dataset.id); commit(); },
  shop: shopSheet, shopdays: (b) => { shopDays = +b.dataset.n; shopSheet(); }, shopclear: () => { S.pantry = []; save(); shopSheet(); },
  buyitem: (b) => { const k = b.dataset.id; S.pantry = S.pantry.includes(k) ? S.pantry.filter((x) => x !== k) : [...S.pantry, k]; save(); shopSheet(); },
  shopshare: async () => {
    const t = `La compra, ${shopDays} días\n${shopList().filter((e) => !S.pantry.includes(e.key)).map((e) => `- ${e.name}: ${amount(e)}${e.note ? ` (${e.note})` : ''}`).join('\n')}`;
    try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Lista copiada'); } } catch (e) { if (e.name !== 'AbortError') toast('No se ha podido enviar.'); }
  },
  menusave: () => { L.setMenu(S, newMenu, L.today()); newMenu = null; day = L.today(); tab = 'hoy'; close(); commit('Menú guardado'); scrollTo(0, 0); },
  menudel: () => { if (!confirm('¿Quitar el menú? Las comidas apuntadas se conservan.')) return; L.setMenu(S, null, L.today()); commit('Menú quitado'); },
  health: healthStart, healthguide: healthGuide,
  healthsave: () => { applyHealth(S, parseHealth(healthText, L.today()), L.today()); S.healthOn = true; healthText = ''; close(); commit('Datos de Salud añadidos'); },
  copy: async (b) => { try { await navigator.clipboard.writeText(b.dataset.t); b.textContent = 'Copiado'; } catch { b.textContent = 'Escríbelo a mano'; } setTimeout(() => { b.textContent = b.dataset.t; }, 1400); },
  close, export: exportData, import: importData,
  skip: () => { step = 1; render(); scrollTo(0, 0); },
  safedate: (b) => { const f = b.closest('form'); f.goalDate.value = b.dataset.date; verdict(f, f.id === 'goal' ? goalBase() : undefined); },
  reward: (b) => { const n = b.dataset.n; const got = L.camps(S)[n - 1].date; open(REGIONS[n - 1][0], `<p class="${got ? 'lore' : 'muted'}">${got ? REGIONS[n - 1][1] : 'Este capítulo se abre cuando llegues.'}</p><form class="form" id="reward" data-n="${n}"><label class="f">Tu premio al llegar<input name="r" placeholder="Unas zapatillas, un masaje, una escapada" maxlength="80" autocomplete="off" value="${esc(S.rewards[n] || '')}"></label><button class="btn wide">Guardar</button></form>`); },
  newhabit: () => open('Misión propia', '<form class="form" id="habit"><label class="f">Nombre<input name="n" maxlength="40" required autocomplete="off" placeholder="Subir por las escaleras"></label><button class="btn wide">Crear misión</button></form>'),
  delhabit: (b) => { if (!confirm('¿Eliminar esta misión? Los puntos ya ganados se mantienen.')) return; S.habits = S.habits.filter((h) => h.id !== b.dataset.id); syncToday(); commit('Misión eliminada'); },
  newplan: () => open('Plan nuevo', '<form class="form" id="plan"><label class="f">Si…<input name="i" maxlength="80" required autocomplete="off" placeholder="llego a casa con mucha hambre"></label><label class="f">entonces…<input name="t" maxlength="80" required autocomplete="off" placeholder="me tomo un yogur antes de cocinar"></label><button class="btn wide">Guardar plan</button></form>'),
  delplan: (b) => { S.plans.splice(+b.dataset.n, 1); commit('Plan borrado'); },
  goal: () => { open('Cambiar objetivo', `<form class="form" id="goal" novalidate><label class="f">Peso objetivo (kg)<input name="goalWeight" inputmode="decimal" autocomplete="off" value="${String(S.goalWeight).replace('.', ',')}"></label><label class="f">Fecha de cumbre<input type="date" name="goalDate" value="${S.goalDate}"></label><div id="verdict" role="status"></div><button class="btn wide">Guardar objetivo</button></form>`); },
  reset: () => { if (confirm('Se borrarán todos tus datos de este dispositivo. ¿Seguro?')) { localStorage.removeItem(KEY); clearPhotos().catch(() => {}); pics.clear(); setAI(null); S = null; xpSeen = null; draft = null; tab = 'hoy'; render(); scrollTo(0, 0); } },
};
// El ritmo se juzga con el peso y la fecha de hoy, no con los del inicio.
const goalBase = () => ({ start: L.today(), startWeight: L.trend(S).at(-1).trend, height: S.profile.height, age: S.profile.age });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) act[b.dataset.act](b);
});
document.addEventListener('input', (e) => { if (e.target.name === 'n' && e.target.form?.id === 'manual') { const t = tagsOf(e.target.value); e.target.form.querySelectorAll('[name=g]').forEach((x) => { if (!x.dataset.own) x.checked = t.includes(x.value); }); syncMagic(e.target.form); } if (e.target.closest('#report')) repBuild(); });
document.addEventListener('change', (e) => {
  const { ch, id } = e.target.dataset;
  if (!ch) return;
  if (ch === 'menu') { const file = e.target.files[0]; e.target.value = ''; if (file) loadMenu(file); return; }
  if (ch === 'photo') { const file = e.target.files[0]; e.target.value = ''; if (file) takePhoto(file); return; }
  if (ch === 'addphoto') { const file = e.target.files[0]; if (file) addPhoto(file, e.target.dataset.date, e.target.dataset.id); return; }
  if (e.target.name === 'g' && e.target.form?.id === 'manual') { e.target.dataset.own = 1; syncMagic(e.target.form); }
  if (ch === 'planmode') { L.setMode(S, id, +e.target.value, id !== L.today()); commit(); return weekSheet(); }
  if (ch === 'planpick') { L.pick(S, id, +e.target.dataset.slot, e.target.value); return commit(); }
  const h = S.habits.find((x) => x.id === id);
  if (ch === 'toggle') {
    if (!e.target.checked && L.activeHabits(S).length <= L.ACTIVE_MIN) { e.target.checked = true; return toast(`Deja al menos ${L.ACTIVE_MIN} misiones activas.`); }
    h.on = e.target.checked; syncToday(); commit();
  } else {
    const v = parseInt(e.target.value.replace(/\D/g, ''), 10);
    if (v >= 1 && v <= 100000) { h.target = v; const t = S.days[L.today()]?.h[id]; if (t) t[1] = L.goalFor(S, L.today(), h); commit('Objetivo actualizado'); }
    else { e.target.value = h.target; toast('Escribe un número mayor que cero.'); }
  }
});
const submit = {
  start: (f) => {
    const { g, r } = verdict(f); if (!r.ok) return;
    S = L.newState({ ...g, profile: { sex: f.sex.value, age: g.age, height: g.height, activity: +f.activity.value } });
    day = L.today(); navigator.storage?.persist?.().catch(() => {}); commit('Tu aventura empieza'); scrollTo(0, 0);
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
    if (!weightOK(w, d)) return;
    if (d === S.start && w <= S.goalWeight) return void (err.textContent = 'El peso inicial tiene que ser mayor que el objetivo.');
    S.weights[d] = w; if (d === S.start) S.startWeight = w;
    if (c != null) S.waist[d] = c; else if (!f.date) delete S.waist[d];
    close(); commit(`Peso guardado: ${kg(w)}`);
  },
  rweigh: (f) => {
    const w = L.parseNum(f.w.value);
    if (!(w >= 40 && w <= 350)) return void ($('.err', f).textContent = 'Escribe un peso entre 40 y 350 kg.');
    if (!weightOK(w, day)) return;
    S.weights[day] = w; save(); act.rnext();
  },
  rnumber: (f) => {
    const v = parseInt(f.v.value.replace(/\D/g, ''), 10) || 0;
    if (v > 100000) return void ($('.err', f).textContent = 'Escribe un número entre 0 y 100.000.');
    L.setHabit(S, day, ritual.steps[ritual.i].id, v); save(); act.rnext();
  },
  name: (f) => { if (f.n) S.dragon = f.n.value.trim() || S.dragon || 'Brasa'; close(); commit(f.n ? `Hola, ${S.dragon}` : ''); },
  refine: (f) => { const t = f.t.value.trim(); if (t) analyse({ ...est.input, text: [est.input.text, t].filter(Boolean).join('. ') }); },
  dish: (f) => eat(pot.slot, pot.id, { off: pot.off, oil: pot.oil, detail: f.t.value }),
  out: (f) => { const k = +f.size.value; const had = L.menuDone(S, day), m = L.eatOut(S, day, outSlot, { name: f.n.value.trim() || 'Comida fuera', kcal: k, protein: f.p.checked ? 30 : 8, veg: f.v.checked ? 1 : 0 }); close(); commit(!had && L.menuDone(S, day) ? `Caldero completo: +${L.XP.menu} XP` : `${m.name}: apuntado`); },
  alerts: async (f) => {
    const on = ALERTS.filter(([id]) => f[id].checked), pad = (s) => s.replaceAll('-', ''), BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    if (!on.length || on.some(([id]) => !/^\d\d:\d\d$/.test(f[`t-${id}`].value))) return void ($('.err', f).textContent = 'Deja al menos un aviso con su hora.');
    const ev = on.flatMap(([id, , , by, , text]) => {
      let d = L.today(); while (!by.split(',').includes(BY[new Date(`${d}T12:00:00Z`).getUTCDay()])) d = L.addDays(d, 1);
      return ['BEGIN:VEVENT', `UID:cumbre-${id}-${Date.now()}@cumbre`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${pad(d)}T${f[`t-${id}`].value.replace(':', '')}00`, 'DURATION:PT5M', `RRULE:FREQ=WEEKLY;BYDAY=${by}`, `SUMMARY:${text}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
    });
    try { await shareFile(new File([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cumbre//ES', ...ev, 'END:VCALENDAR', ''].join('\r\n')], 'cumbre-avisos.ics', { type: 'text/calendar' })); close(); } catch (e) { if (e.name !== 'AbortError') $('.err', f).textContent = 'No se han podido crear los avisos.'; }
  },
  match: (f) => {
    const date = f.d.value, time = f.t.value, fresh = !matchId;
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || date < S.start || L.diffDays(L.today(), date) > 730) return void ($('.err', f).textContent = 'Elige un día desde que empezaste y hasta dentro de dos años.');
    const g = L.saveMatch(S, { id: matchId, date, time: /^\d\d:\d\d$/.test(time) ? time : '', rival: f.r.value.trim() });
    if (!g) return void ($('.err', f).textContent = 'Ese día ya hay un partido.');
    close(); commit(fresh ? `${L.BOSSES[g.boss].name} ha aceptado el duelo` : 'Partido guardado'); if (!sheet.open) leagueSheet();
  },
  sport: (f) => {
    const name = f.n.value.trim(), kcal = parseInt(f.k.value || '0', 10), week = [...f.querySelectorAll('[name=d]:checked')].map((x) => +x.value);
    if (!name) return void ($('.err', f).textContent = 'Escribe qué deporte haces.');
    if (!(kcal >= 0 && kcal <= 1000)) return void ($('.err', f).textContent = 'Escribe entre 0 y 1000 kcal.');
    L.setSport(S, { name, kcal, week }, L.today()); close(); commit('Deporte guardado');
  },
  profile: (f) => {
    const height = L.parseNum(f.height.value), age = L.parseNum(f.age.value), err = $('.err', f);
    if (!(height >= 120 && height <= 230)) return void (err.textContent = 'Escribe una altura entre 120 y 230 cm.');
    if (!(age >= 18 && age <= 100)) return void (err.textContent = 'Escribe una edad entre 18 y 100 años.');
    S.profile = { ...S.profile, height, age, sex: f.sex.value, activity: +f.activity.value }; close(); commit('Datos actualizados');
  },
  healthpaste: (f) => { const t = f.t.value; if (parseHealth(t, L.today()).read) healthPreview(t); else $('.err', f).textContent = 'No encuentro datos de Salud en ese texto.'; },
  editmeal: (f) => {
    const n = (v) => (v.trim() ? L.parseNum(v) : 0), kcal = n(f.k.value), protein = n(f.p.value), veg = n(f.v.value);
    if (!(kcal <= 5000 && protein <= 300 && veg <= 10)) return void ($('.err', f).textContent = 'Revisa las cifras: hasta 5000 kcal, 300 g de proteína y 10 raciones.');
    const m = { name: f.n.value.trim() || 'Comida', kcal, protein, veg };
    if (!f.dataset.id) return saveMeal(m, est.date);
    L.updateMeal(S, day, f.dataset.id, m); close(); commit('Comida corregida');
  },
  manual: (f) => { const k = +f.size.value; saveMeal({ name: f.n.value.trim().slice(0, 100) || 'Comida', kcal: k, protein: f.p.checked ? Math.max(L.PROTEIN_MIN, Math.round(k * 0.05)) : 0, veg: +f.v.value, ing: [...f.querySelectorAll('[name=g]:checked')].map((x) => x.value) }); },
  ai: (f) => {
    const old = getAI(), key = f.k.value.trim() || old?.key;
    if (!/^sk-ant-\S{20,}$/.test(key || '')) return void ($('.err', f).textContent = 'Esa clave no parece válida. Empieza por sk-ant-.');
    setAI({ key, model: f.m.value }); if (aiNext) { render(); return void analyse(aiNext); }
    close(); render(); toast('Listo. Ya puedes calcular con IA.');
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
