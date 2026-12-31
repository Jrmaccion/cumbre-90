// «La pista del dragón»: dibujo, dedo y pantallas. Las reglas están en duel.js.
import * as D from './duel.js';
import { MAGIC } from './magic.js';
import * as A from './sound.js';
import { paintCourt, lamps, PADDING } from './court.js';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, FONT = '"Grenze Gotisch", Georgia, serif', ROUND = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const picture = (svg) => { const i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" '))}`; return i; };
const FLAME = '<path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 2-6 1-10Z"/>';
const icon = (id) => `<svg class="gem" viewBox="0 0 24 24" aria-hidden="true">${id === 'fire' ? FLAME : MAGIC.find((x) => x.id === id).art}</svg>`;
// Los cuatro gestos, dibujados igual en el panel y en la pista.
const GEST = { drive: '<path d="M6 19 18 6M9.5 6H18v8.5"/>', curl: '<path d="M7 20C5 10 9 6 19 8M14.5 3.5 19 8l-4 5"/>', drop: '<path d="M12 4v15M6 13l6 6 6-6"/>', lob: '<circle cx="12" cy="12" r="2.5" fill="currentColor"/><circle cx="12" cy="12" r="8"/>' };
const TONE = { drive: '#FFD76B', curl: '#FFA36B', drop: '#9BE5A5', lob: '#9FE3FF' };
const CALL = { drive: ['Tiro flojo', 'Tiro', '¡Tiro perfecto!'], curl: ['Efecto', '¡Efecto!', '¡Efecto perfecto!'], drop: ['Dejada floja', 'Dejada', '¡Dejada perfecta!'], lob: ['Globo flojo', 'Globo', '¡Globo perfecto!'] };
const GUIDE = { drive: 'Desliza hacia el hueco', drop: 'Desliza hacia abajo', lob: 'Toca la pantalla', curl: 'Desliza en curva' };
const KNOWN = ['Esa me la sé', '¿Otra igual?', 'La veía venir'];
const star = (on) => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 7 7 .6-5.4 4.7 1.7 7.2L12 17.5l-6.3 4 1.7-7.2L2 9.6 9 9Z"/></svg>`;
const starRow = (n) => `<span class="stars" role="img" aria-label="${n} de 3 estrellas">${[1, 2, 3].map((i) => star(n >= i)).join('')}</span>`;
const W = 360, R = 6.8, ME = 68, FOE = 68, BAT = 0.78, // tamaños: muñecos pequeños, para que se vean los huecos
   SOUND = (off) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z"/>${off ? '<path d="m17 9 5 6m0-6-5 6"/>' : '<path d="M17 9q2 3 0 6M20 6q4 6 0 12"/>'}</svg>`;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// Frases: de la bestia al ganar un punto, al perderlo y al hacer su manía.
const TALK = {
  golem: { up: ['¿He ganado sin levantarme?', 'Qué cómodo'], down: ['Esa era del cojín', 'Me pillas tumbado'], trick: 'Zzz…' },
  fog: { up: ['¿Lo has visto? Yo tampoco', 'Puf'], down: ['Se me olvidó correr', '¿Qué juego era este?'] },
  goblin: { up: ['¡Galleta para mí!', 'Me lo como'], down: ['¡Mi merienda!', 'Tenía migas en los ojos'] },
  troll: { up: ['Uaaah… punto', 'Ni he sudado'], down: ['Estaba bostezando', 'Mañana sí corro'] },
  slime: { up: ['Pegajoso, ¿eh?', 'Dulce victoria'], down: ['Me derrito', 'Resbalo solo'] },
  owl: { up: ['Buenas noches', 'Uh, uh, punto'], down: ['A estas horas no rindo', 'Me has deslumbrado'], trick: '¡Luces fuera!' },
  wolf: { up: ['¡Auuu!', 'Tengo hambre de más'], down: ['Grrr, buena', 'Me he mordido la cola'] },
  doubt: { up: ['¿Seguro que entró?', '¿Y si dudas?'], down: ['Empiezo a creer en ti', '¿Eso ha pasado?'] },
};
const SKIN = { golem: '#7C8A83', fog: '#8FA9C4', goblin: '#7FA650', troll: '#B0805A', slime: '#E58BA8', owl: '#6D6AA8', wolf: '#64727D', doubt: '#4E8F8A' };
const LOST = ['El dragón dice que la red estaba alta.', 'El dragón echa la culpa al viento. No había viento.', 'El dragón pide la revancha en su nombre.'];
const COLORS = { fire: ['#FF5A1F', '#FFD76B', '#D9531E'], f: ['#FF7A70', '#FFD0A8', '#E0574F'], v: ['#7ED37F', '#3E9A5B', '#D8F2B0'], l: ['#B6D35A', '#E4E8A0', '#A9713B'], p: ['#6BC6F2', '#C9EEFF', '#3B82B0'], n: ['#FFD76B', '#F2A03D', '#E8F06A'], lob: ['#FFFFFF', '#9FE3FF', '#CFF3F5'], red: ['#FF3B4E', '#FFB0B8', '#B01230'] };

// o: { dragon: svg, rivals: [{ id, name, art, dead, stars, open }], at, powers: [ids], hints, left(), daily() → { rival, twist, trick, n, done } o null, onServe(), onEnd({ id, win, stars, daily }) → { rivals, opened }, onClose() }
export function openCourt(o) {
  const el = document.createElement('dialog'); el.className = 'court'; el.setAttribute('aria-label', 'La pista del dragón');
  el.innerHTML = `<div class="hud"><div class="tug" id="c-tug" role="img"><i></i></div><b class="num" id="c-time"></b><button class="close" id="c-mute"></button><button class="close" id="c-close" aria-label="Salir de la pista"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="field"><canvas tabindex="-1" aria-label="Pista de juego: desliza el dedo para pegar, o usa las flechas y el espacio"></canvas><div class="over" id="c-over"></div></div>`;
  document.body.append(el); el.showModal();
  const $ = (s) => el.querySelector(s), cv = $('canvas'), c = cv.getContext('2d'), over = $('#c-over'), pics = new Map(), dragon = picture(o.dragon), skin = [...o.dragon.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)].map((x) => x[1]).reduce((m, x, i, all) => (all.filter((y) => y === x).length > all.filter((y) => y === m).length ? x : m), '#E4632B'); // color dominante del dragón
  let rivals = o.rivals, at = o.at, day = rivals.every((r) => r.stars) ? o.daily() : null, count = 0, back = o.at, power = o.powers.at(-1), look = power, g, k = 1, raf = 0, last = 0, parts = [], pops = [], trail = [], cracks = [], shake = 0, slow = 0, hold = 0, state = 'start', gesture = null, served = false, hud = '', talk = null, knock = 0, hints = o.hints, swipe = [], wind = 0, aimAt = null, rings = [], soft = 0, assist = 0, prize = null, zone = null, orbs = [], prints = [], ground = null, cam = { x: 0, vx: 0 };
  let me = null, him = null, jelly = null; // cuerpos con peso: ver pose()
  const badges = {}, badge = (id) => (badges[id] ??= picture(`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${id === 'fire' ? FLAME : MAGIC.find((x) => x.id === id).art}</svg>`));
  const marks = {}, mark = (id, col) => (marks[id + col] ??= picture(`<svg viewBox="0 0 24 24" fill="none" color="${col}" stroke="${col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${GEST[id]}</svg>`));
  const lesson = () => (assist ? ['curl', 'lob', 'drop', 'drive'][Math.ceil(assist / 2) - 1] : null); // las primeras bolas enseñan un gesto cada dos golpes
  const pic = (id, dead) => { const key = id + (dead ? 'x' : ''); if (!pics.has(key)) { const r = rivals.find((x) => x.id === id), i = picture(dead ? r.dead : r.art); i.onload = () => { if (state !== 'play') draw(); }; pics.set(key, i); } return pics.get(key); };

  function fit(h) {
    const box = $('.field').getBoundingClientRect(); h ??= Math.max(430, Math.min(720, W * box.height / box.width)); k = Math.min(box.width / W, box.height / h);
    const d = Math.min(2, devicePixelRatio || 1); cv.width = W * k * d; cv.height = h * k * d; cv.style.width = `${W * k}px`; cv.style.height = `${h * k}px`; c.setTransform(k * d, 0, 0, k * d, 0, 0); ground = null; return h;
  }
  function panel(html) { over.innerHTML = html; over.hidden = !html; }
  function begin() {
    aimAt = null; prize = null; zone = null; orbs = []; prints = []; rings = []; me = him = jelly = null; assist = hints ? 8 : 0; const today = o.daily(); if (day) { day = today; at = rivals.findIndex((x) => x.id === day.rival); } const r = rivals[at], info = D.RIVALS.find((x) => x.id === r.id); g = D.newDuel({ h: fit(), rival: r.id, power, twist: day?.twist.id, trick: day?.trick }); served = false; parts = []; pops = []; trail = []; cracks = []; talk = null; knock = 0; state = 'start'; pic(r.id, true);
    const p = D.POWERS.find((x) => x.id === look), has = o.powers.includes(look);
    panel(`<div class="versus"><button class="round" data-c="prev" aria-label="Rival anterior" ${at ? '' : 'disabled'}>‹</button><div><div class="face" aria-hidden="true">${r.art}</div><h2>${r.name}</h2>${day ? `<b class="twist">${day.twist.name}</b>` : r.open ? starRow(r.stars) : '<span class="small">Gana al anterior para retarle</span>'}</div><button class="round" data-c="next" aria-label="Rival siguiente" ${at < rivals.length - 1 ? '' : 'disabled'}>›</button></div>
      <p>${day ? day.twist.say : `<b>${info.tip}</b>`}</p><div class="powers" role="group" aria-label="Golpe especial">${D.POWERS.map((x) => `<button data-c="power" data-n="${x.id}" class="${o.powers.includes(x.id) ? '' : 'locked'}" aria-pressed="${look === x.id}" aria-label="${x.name}${o.powers.includes(x.id) ? '' : ', sin preparar'}">${icon(x.id)}</button>`).join('')}</div>
      <p class="small"><b>${p.name}.</b> ${has ? p.say : `Lo prepara ${p.from.toLowerCase()} de hoy o de ayer.`}</p>
      <p class="how"><b>Pega cuando el aro se cierre.</b> Al hueco vale doble. A su círculo, puede volver roja.</p><ul class="shots">${D.SHOTS.map((x) => `<li class="${x.id === info.weak ? 'weak' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${GEST[x.id]}</svg><b>${x.name}</b><span>${x.how}</span></li>`).join('')}</ul><button class="btn wide" data-c="serve" ${r.open ? '' : 'disabled'}>Sacar con ${D.POWERS.find((x) => x.id === power).name}</button>${today ? `<button class="btn quiet wide" data-c="daily">${day ? 'Volver a la escalera' : `Reto de hoy: ${today.twist.name}${today.done ? ', superado' : ''}`}</button>` : ''}`); draw();
  }
  function launch() {
    A.wake(); if (!served) { served = true; o.onServe(); }
    g.power = power; panel(''); say(pick(['¿Listo para perder?', 'A ver esa pala', 'Saca, saca'])); run();
  }
  // Al volver de la pausa con la bola en juego, tres pasos antes de arrancar.
  function resume() { const live = g.state === 'live'; run(); if (live) { state = 'count'; count = 1.8; } }
  function run() { A.wake(); panel(''); cv.focus({ preventScroll: true }); state = 'play'; last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
  function pause() { if (state !== 'play' && state !== 'count') return; state = 'pause'; panel('<h2>En pausa</h2><button class="btn wide" data-c="resume">Seguir</button><button class="btn quiet wide" data-c="close">Salir</button>'); }
  function finish() {
    state = 'end'; const n = D.stars(g), me = rivals[at], r = o.onEnd({ id: me.id, win: g.win, stars: n, daily: !!day }), won = day && o.daily().n, left = o.left(); rivals = r.rivals; if (g.win && !day) hints = false;
    const goals = [['Ganar el duelo', g.win], [`${D.FEATS} al hueco o por tres (${Math.min(D.FEATS, g.feats)} de ${D.FEATS})`, g.feats >= D.FEATS], ['No ir nunca por debajo', g.low >= 0]], next = r.opened;
    panel(`<h2>${g.win ? '¡Contra el cristal!' : 'Se lleva el duelo'}</h2><p class="bigstars">${starRow(n)}</p><p>${g.win ? (day ? `Reto superado. Llevas ${won}.` : `${me.name} se despega como puede.`) : pick(LOST)}</p>${g.win ? '' : `<p class="how">${D.advice(g)}</p>`}${g.win && !day ? `<ul class="goals">${goals.map(([t, ok]) => `<li class="${ok ? 'on' : ''}">${star(ok)}${t}</li>`).join('')}</ul>` : ''}${next ? `<p><b>Siguiente rival: ${rivals[at + 1].name}</b></p>` : ''}
      ${left ? `<button class="btn wide" data-c="${next ? 'forward' : 'again'}">${next ? 'Al siguiente' : g.win ? 'Otra partida' : 'Revancha'}${left > 50 ? '' : ` (${left === 1 ? 'queda 1' : `quedan ${left}`})`}</button>` : '<p class="small">La pista se abre otra vez cuando apuntes la próxima comida.</p>'}<button class="btn ${left ? 'quiet' : ''} wide" data-c="close">Volver</button>`);
  }
  function loop(t) {
    raf = 0; if (!el.isConnected) return;
    const real = Math.min(0.034, Math.max(0, (t - last) / 1000)); last = t; if (state === 'count') { const n = Math.ceil(count / 0.6); count -= real; if (count <= 0) state = 'play'; else if (Math.ceil(count / 0.6) !== n || count > 1.8 - real) A.play('tick'); draw(); raf = requestAnimationFrame(loop); return; } hold = Math.max(0, hold - real); slow = Math.max(0, slow - real); let dt = hold ? 0 : slow ? real * (1 - 0.65 * Math.min(1, slow * 6)) : real;
    if (soft) { soft = Math.max(0, soft - real); dt *= 1 - 0.75 * soft / 0.1; } // la bola se queda un instante en la pala
    if (assist && state === 'play' && g.ball.side < 0) { const q = D.next(g), d = q ? q.at - g.shot.t : 9; if (d < 0.24 && d > -0.12) dt *= 0.32; } // primeros golpes, a cámara lenta
    wind += ((gesture ? 1 : 0) - wind) * Math.min(1, real * 16); swipe.forEach((p) => { p.life -= real; }); swipe = swipe.filter((p) => p.life > 0); if (aimAt && (aimAt.life -= real) <= 0) aimAt = null;
    if (state === 'play') { if (dt) D.step(g, dt).forEach(react); if (g.state === 'over' && !knock) knock = 0.001; }
    if (knock) { knock += real; if (knock > (calm() ? 0.4 : 1.5) && state === 'play') finish(); }
    for (const p of parts) { p.life -= dt; p.vy += p.g * dt; p.vx *= 1 - 2.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter((p) => p.life > 0);
    for (const p of pops) { p.life -= real; p.y -= 26 * real; } pops = pops.filter((p) => p.life > 0); shake *= Math.exp(-real * 7); if (shake < 0.2) shake = 0; if (talk) { talk.life -= real; if (talk.life <= 0) talk = null; }
    orbs.forEach((p) => { p.t += real / 0.55; }); orbs = orbs.filter((p) => p.t < 1); if (zone) zone.life -= dt; prints.forEach((p) => { p.life -= dt; }); prints = prints.filter((p) => p.life > 0);
    for (const p of rings) p.life -= real; rings = rings.filter((p) => p.life > 0); if (dt) pose(Math.min(dt, 0.03));
    draw(); if (raf) return; if (state === 'play' || parts.length || pops.length) raf = requestAnimationFrame(loop);
  }
  const burst = (x, y, n, col, grav = 420) => { if (!calm()) for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 190; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: grav, s: 1.5 + Math.random() * 3, c: col[i % col.length], life: 0.3 + Math.random() * 0.5 }); } };
  // La bola toca el suelo: se aplasta contra él, levanta arena hacia donde va y deja una huella que se borra.
  function land(e, q) {
    const v = Math.min(2.2, e.v || 0), dx = (e.vx || 0) * HW * q.s, dy = -(e.vz || 0) * 260 * q.s; prints.push({ x: e.x, z: e.z, r: 3.5 + v * 2.4, a: Math.atan2(dy * 0.5, dx), life: 2.6 }); if (prints.length > 8) prints.shift();
    if (calm()) return; if (jelly) { jelly.f = Math.min(0.5, 0.1 + v * 0.22); jelly.vf = 0; jelly.st = 0; }
    for (let i = 0; i < Math.round(2 + v * 5); i++) { const s = Math.random() - 0.5; parts.push({ x: q.x + s * 6, y: q.y, vx: dx * (0.15 + Math.random() * 0.4) + s * 70, vy: dy * 0.12 - (15 + Math.random() * 38) * (0.5 + v * 0.5), g: 210, s: (0.8 + Math.random() * 1.5) * q.s, c: i % 3 ? '#EFE3C2' : '#C9E3DF', life: 0.22 + Math.random() * 0.3 }); }
  }
  const pop = (t, x, y, big, life = big ? 1.1 : 0.8, col) => pops.push({ t, col, x: Math.max(70, Math.min(W - 70, x)), y, big, life });
  const say = (t) => { talk = { t, life: 1.7 }; };
  const crack = (x, y) => { cracks.push({ x, y, r: Array.from({ length: 7 }, (_, i) => [i * 0.9 + Math.random() * 0.6, 14 + Math.random() * 26]) }); if (cracks.length > 4) cracks.shift(); };
  // De la pista a la pantalla: la cámara está detrás de tu cristal, algo elevada.
  const base = () => g.h - 104, sky = () => (104 - 0.645 * base()) / 0.355, scale = (z) => 1 / (1 + 0.55 * Math.max(-0.6, z)), HW = 190; // HW: media pista; a la altura del dragón llena la pantalla
  const P = (x, y, z) => { const q = scale(z); return { x: W / 2 + x * HW * q, y: sky() + (base() - sky()) * q - y * 250 * q, s: q }; };
  const ring = (x, y, col, r = 26, flat = 1, life = 0.35) => rings.push({ x, y, col, r, flat, life, all: life });
  // Al hueco: se celebra cuando la bola bota allí, y la chispa viaja hasta la pala cargada.
  function reward() {
    if (!prize) return; const e = prize, q = P(e.x, 0, e.z); prize = null; if (zone) zone.won = true; A.play('gap', Math.min(e.n, 6)); ring(q.x, q.y, '#FFD76B', 58, 0.4, 0.6); ring(q.x, q.y, '#fff', 34, 0.4, 0.45); burst(q.x, q.y, 16, COLORS[g.power]); pop(`¡Al hueco!${e.n > 1 ? ` x${e.n}` : ''}`, q.x, q.y - 16, 0, 1, '#FFD76B');
    if (!calm()) for (let i = 0; i < 6; i++) orbs.push({ x: q.x, y: q.y, t: -i * 0.07, w: (Math.random() - 0.5) * 120 }); if (e.ready) { A.play('ready'); pop('¡Pala cargada!', W / 2, g.h * 0.42, 1); }
  }
  // El hueco se ilumina: todo su campo menos lo que la bestia cubre, más vivo cuanto más cerca está el momento de pegar.
  function spaces(near) {
    const f = g.foe, z0 = 0.515 + g.push * 0.008, r = f.cover, a = [P(-1, 0, z0), P(1, 0, z0), P(1, 0, 1), P(-1, 0, 1)], o = P(f.x, 0, f.z); c.save(); c.beginPath(); a.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); for (let i = 0; i <= 40; i++) { const u = i * Math.PI / 20, p = P(f.x + Math.cos(u) * r, 0, Math.max(-0.5, f.z + Math.sin(u) * r / 3)); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } c.closePath();
    c.clip('evenodd'); c.beginPath(); a.forEach((p) => c.lineTo(p.x, p.y)); c.closePath(); c.clip(); const m = c.createRadialGradient(o.x, o.y, r * HW * o.s * 0.8, o.x, o.y, 230); m.addColorStop(0, 'rgba(255,215,107,.1)'); m.addColorStop(1, 'rgba(255,215,107,.62)'); c.globalAlpha = 0.45 + near * 0.55; c.fillStyle = m; c.fillRect(0, 0, W, g.h); c.restore(); c.globalAlpha = 1;
  }
  // Zona que cubre la bestia, pintada en el suelo.
  function cover(x, z, col, a) {
    const r = g.foe.cover; c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i * Math.PI / 20, p = P(Math.max(-1, Math.min(1, x + Math.cos(u) * r)), 0, Math.max(0.515 + g.push * 0.008, Math.min(1, z + Math.sin(u) * r / 3))); c.lineTo(p.x, p.y); }
    c.closePath(); c.globalAlpha = a * 0.3; c.fillStyle = col; c.fill(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([7, 5]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  function react(e) {
    const pw = D.POWERS.find((x) => x.id === g.power), q = e.z == null ? { x: W / 2, y: g.h / 2 } : P(e.x, e.y, e.z);
    if (e.k === 'serve') strike(me, q, 0); if (e.k === 'hit' || e.k === 'power' || e.k === 'out') { strike(me, q, g.me.dir, e.k === 'hit' ? e.kind2 : 'power'); ring(q.x, q.y, e.k === 'hit' ? COLORS.n[0] : COLORS[g.power][0], e.k === 'hit' ? 20 + e.q * 8 : 60); if (!calm()) soft = 0.1; assist = Math.max(0, assist - 1); }
    if (e.k === 'hit' || e.k === 'power') { reward(); zone = { x: g.foe.x, z: g.foe.z, life: 9, won: false }; } // el círculo se queda donde estaba al pegar
    if (e.k === 'rage') { A.play('rage'); him && (him.vfat = 5); pop(g.push >= g.goal - 1 ? '¡Punto y es tuyo!' : '¡Al hueco y es tuyo!', W / 2, g.h * 0.34, 1, 1.5, '#FFB0B8'); say(pick(['¡Ahora voy en serio!', '¡Se acabó la broma!'])); if (!calm()) shake = 7; }
    if (e.k === 'grit') { A.play('ready'); pop('¡El dragón se crece!', W / 2, g.h * 0.34, 1, 1.5); const p = P(g.me.x, 0.1, D.PZ); ring(p.x, p.y, COLORS[g.power][0], 70, 1, 0.7); burst(p.x, p.y, 24, COLORS[g.power], -60); }
    if (e.k === 'gap') prize = e; if (e.k === 'floor' && !e.mine || e.k === 'back' || e.k === 'point') { reward(); if (zone && zone.life > 0.5) zone.life = 0.5; }
    if (e.k === 'hit') { A.play('hit', e.q); burst(q.x, q.y, 5 + e.q * 7, COLORS.n); pop(CALL[e.kind2][e.q] + (g.streak > 2 ? ` x${g.streak}` : ''), q.x, q.y - 40, 0, 0.9, TONE[e.kind2]); Object.assign(pops.at(-1), { shot: e.q }); if (e.read && g.same > 1 - (g.foe.wit > 0.5) && !talk) say(pick(KNOWN)); if (e.ready) { A.play('ready'); pop('¡Pala cargada!', W / 2, g.h * 0.42, 1); } }
    if (e.k === 'power') { A.play('power'); burst(q.x, q.y, 34, COLORS[g.power], g.power === 'l' ? -60 : 420); pop(`¡${pw.name}!`, W / 2, g.h * 0.42, 1); if (!calm()) { shake = 8; slow = 0.25; } }
    if (e.k === 'out') { A.play('power'); burst(q.x, q.y, 40, COLORS.n); if (!calm()) { shake = 9; slow = 0.55; } }
    if (e.k === 'early') pop('Con prisa', P(g.me.x, 0.3, D.PZ).x, P(g.me.x, 0.3, D.PZ).y);
    if (e.k === 'whiff') { A.play('whiff'); pop(e.early ? 'Pronto' : 'Tarde', q.x, q.y - 40); }
    if (e.k === 'back') { A.play('foe'); strike(him, q, 0); ring(q.x, q.y, COLORS[e.kind][0], 16); burst(q.x, q.y, e.burnt ? 22 : 4, e.burnt ? COLORS.fire : COLORS[e.kind]); if (e.burnt) say('¡Quema, quema!'); }
    if (e.k === 'bounce' || e.k === 'side') { A.play('floor', e.v); if (e.y < 0.02) land(e, q); else squish(e.v * 6); }
    if (e.k === 'floor') { A.play('floor', e.v); land(e, q); if (e.splash) burst(q.x, q.y, 16, ['#E58BA8', '#F7C6D5']); }
    if (e.k === 'wall') { A.play('wall'); squish(4 + e.v * 7); ring(q.x, q.y, '#CFF3F5', 46 * q.s, 1, 0.5); burst(q.x, q.y, 6, ['#CFF3F5', '#8FD3D8']); }
    if (e.k === 'trick') { const t = TALK[g.foe.id].trick; if (t) say(t); }
    if (e.k === 'point') {
      const mine = e.who > 0; trail = []; A.play(mine ? 'point' : 'lost'); burst(q.x, q.y, mine ? 40 : 12, mine ? COLORS[e.n > 1 ? g.power : 'n'] : COLORS.red); if (e.how === 'glass') crack(q.x, q.y); if (!calm() && e.how !== 'out') { shake = mine ? 9 : 5; }
      pop(e.how === 'out' ? '¡Por tres!' : e.how === 'open' ? '¡Ganador al hueco!' : mine ? (e.n > 1 ? '¡Al cristal!' : '¡Punto!') : e.how === 'glass' ? 'Rompió el cristal' : 'Dos botes', W / 2, g.h * 0.42, 1); say(pick(TALK[g.foe.id][mine ? 'down' : 'up']));
    }
    if (e.k === 'gold') pop('Punto de oro', W / 2, g.h * 0.34, 1, 1.6);
    if (e.k === 'over') { const w = e.win ? P(g.foe.x, 0.12, 1) : P(g.me.x, 0.1, 0); A.play(e.win ? 'win' : 'lost'); crack(w.x, w.y); burst(w.x, w.y, 60, e.win ? COLORS[g.power] : COLORS.red); if (!calm()) { shake = 16; slow = 0.6; } }
  }
  const circle = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function text(t, x, y, font, col = '#FFD76B') { c.font = font; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#0C2427'; c.lineWidth = 5; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  function pane(z, y, col, a) { const p = P(-1, 0, z), q = P(1, y, z); c.globalAlpha = a; c.fillStyle = col; c.fillRect(p.x, q.y, q.x - p.x, p.y - q.y); c.globalAlpha = Math.min(1, a * 3); c.strokeStyle = '#CFF3F5'; c.lineWidth = 2; c.strokeRect(p.x, q.y, q.x - p.x, p.y - q.y); c.globalAlpha = 1; }
  function shadow(x, z, r, a = 0.32) { const q = P(x, 0, z); c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); c.ellipse(q.x, q.y, r * q.s, r * q.s * 0.42, 0, 0, 7); c.fill(); }
  // Pala de verdad, con mango: (x, y) es el centro de la cara.
  function bat(x, y, size, angle, col) { c.save(); c.translate(x, y); c.rotate(angle); c.scale(size, size); c.fillStyle = '#33200A'; rr(-3, 14, 6, 17, 3); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 14, 17, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.stroke(); c.fillStyle = 'rgba(0,0,0,.4)'; for (const [a, b] of [[0, 0], [-6, 0], [6, 0], [0, -7], [0, 7], [-4, -5], [4, 5], [4, -5], [-4, 5]]) { c.beginPath(); c.arc(a, b, 1.3, 0, 7); c.fill(); } c.restore(); }
  // ---- cuerpos con peso: todo lo que se mueve va con muelles, nada salta de un sitio a otro ----
  const pull = (o, key, to, k, d, dt) => { const v = `v${key}`; o[v] = (o[v] || 0) + ((to - o[key]) * k - (o[v] || 0) * d) * dt; o[key] += o[v] * dt; };
  const body = (x, y) => ({ x, y, side: 1, rot: 0, fat: 0, ox: 0, oy: 0, step: 0 });
  const squish = (v) => { if (jelly && !calm()) jelly.vs = v; };
  // Cada golpe tiene su recorrido: sale de la bola, barre y acaba en otro sitio. Ángulos alrededor del hombro, con 0 hacia el lado de la pala y negativo hacia la red.
  const PATHS = { drive: { to: -2.75, r: 1.05, time: 0.34, hop: 3 }, curl: { to: -3.7, r: 1.2, time: 0.42, hop: 6 }, drop: { to: 0.7, r: 0.72, time: 0.4, hop: 0 }, lob: { to: -1.75, r: 1.35, time: 0.44, hop: 9, dip: 0.75 }, power: { to: -4.6, r: 1.3, time: 0.52, hop: 17 } };
  function strike(m, q, dir, kind = 'drive', slowly = 1) {
    if (!m) return; const mine = m === me, side = Math.sign(m.x - m.cx) || 1, up = mine ? 1 : -1, x = q.x - m.cx, y = q.y - m.cy; m.x = q.x; m.y = q.y; squish(kind === 'drop' ? 6 : 12);
    const p = PATHS[kind], max = mine ? 46 : 40, r0 = Math.min(max * 1.6, Math.hypot(x, y)), open = dir * side > 0.3 && kind === 'drive' ? 0.8 : 0; m.sw = { ...p, kind, side, up, t: 0, a: Math.atan2(y * up, x * side), r0, r1: max * p.r, to: p.to + open, time: p.time * slowly }; m.trace = [];
    if (!calm()) { const f = mine ? 1 : 0.7; m.vfat = (kind === 'drop' ? 1.6 : -3) * f; m.voy = -up * (kind === 'drop' ? -40 : 90) * f; m.vox = -side * (kind === 'drop' ? 20 : 70) * f; m.vrot = -side * (kind === 'drop' ? 1 : kind === 'power' ? 5 : 3) * f; }
  }
  function swingPose(m, dt) {
    if (m.trace) { m.trace.forEach((p) => { p.life -= dt; }); m.trace = m.trace.filter((p) => p.life > 0); } const s = m.sw; if (!s) { m.leap = (m.leap || 0) * Math.max(0, 1 - dt * 14); return; }
    s.t = Math.min(1, s.t + dt / s.time); const e = 1 - (1 - s.t) ** 3, a = s.a + (s.to - s.a) * e + (s.dip || 0) * Math.sin(Math.min(1, e * 1.6) * Math.PI) * (e < 0.62 ? 1 : 0), r = s.r0 + (s.r1 - s.r0) * e; m.x = m.cx + Math.cos(a) * r * s.side; m.y = m.cy + Math.sin(a) * r * s.up; m.vx = m.vy = 0;
    m.leap = calm() ? 0 : Math.sin(s.t * Math.PI) * s.hop * (m === me ? 1 : 0.6); if (e < 0.97) m.trace.push({ x: m.x, y: m.y, cx: m.cx, cy: m.cy, life: 0.16 }); if (s.t >= 1) m.sw = null;
  }
  // Estela de la pala: una banda que se abre con el barrido.
  function swoosh(m, col) {
    const t = m?.trace; if (!t || t.length < 2 || calm()) return; for (let i = 1; i < t.length; i++) { const p = t[i - 1], q = t[i], at = (o, k) => { const d = Math.hypot(o.x - o.cx, o.y - o.cy) || 1; return [o.x + (o.x - o.cx) / d * k, o.y + (o.y - o.cy) / d * k]; }, u = i / t.length; c.globalAlpha = Math.min(1, q.life * 7) * 0.6 * u; c.fillStyle = col; c.beginPath(); c.moveTo(...at(p, 12 * u)); c.lineTo(...at(q, 13 * u)); c.lineTo(...at(q, -13 * u)); c.lineTo(...at(p, -12 * u)); c.fill(); } c.globalAlpha = 1;
  }
  function pose(dt) {
    const b = g.ball, m = g.me, f = g.foe, live = g.state === 'live', A0 = P(m.x, 0, D.PZ), F0 = P(f.x, 0, f.z), B = P(b.x, b.y, b.z), cue = b.side < 0 ? D.next(g) : null, still = calm();
    me ??= body(A0.x + 32, A0.y - 26); him ??= body(F0.x + 24, F0.y - 30); jelly ??= { s: 0, f: 0, st: 0, a: 0, x: B.x, y: B.y };
    // hacia dónde va cada pala
    let tx = A0.x + (me.side || 1) * 33, ty = A0.y - 25, near = 0;
    if (!live) { me.side = 1; if (g.state === 'wait' && g.wait < 0.2) { tx = B.x + 14; ty = B.y + 10; } }
    else if (cue) { const at = cue.wall ? g.shot.bat : g.shot.at, C = P(at.x, at.y, at.z), d = cue.at - g.shot.t; me.side = C.x < A0.x ? -1 : 1; near = Math.max(0, Math.min(1, 1 - d / 0.5)); const load = Math.max(0, Math.min(1, (d - 0.05) / 0.2)), now = d < 0.05 ? B : C; if (d < 0.6) { tx = now.x + me.side * 30 * load; ty = now.y + 16 * load; } }
    reach(me, A0.x, A0.y - 26, tx, ty, 74, live && near > 0.5 ? 420 : 170, live && near > 0.5 ? 34 : 19, dt);
    const hit = live && b.side > 0 && !f.stun && !g.nap ? f.plan : null, close = hit && hit.t < 0.35 && Math.abs(hit.x - f.x) < 0.5, u = FOE * F0.s; if (hit && Math.abs(hit.x - f.x) > 0.06) him.side = hit.x < f.x ? -1 : 1;
    const Q = close ? P(hit.x, hit.y, hit.z) : null, bk = close ? Math.min(1, hit.t / 0.14) : 0; him.away = close ? -him.side * u * 0.25 : 0;
    reach(him, F0.x + him.ox, F0.y - u * 0.45, close ? Q.x + him.side * 8 * bk : F0.x + (him.side || 1) * u * 0.7, close ? Q.y - 12 * bk : F0.y - u * 0.42, u * 1.05, close ? 460 : 140, close ? 36 : 17, dt);
    swingPose(me, dt); swingPose(him, dt);
    for (const [q, v, run] of [[me, m.vx || 0, 1], [him, (f.vx || 0) + Math.sign(f.vx || 1) * Math.abs(f.vz || 0), 0.6]]) {
      q.step += Math.abs(v) * dt * 13 * run; const speed = Math.min(1, Math.abs(v)); q.hop = still ? 0 : Math.abs(Math.sin(q.step)) * 5 * speed * run + (q.leap || 0); q.wag = still ? 0 : Math.sin(q.step) * 0.07 * speed;
      pull(q, 'rot', still ? 0 : Math.max(-0.3, Math.min(0.3, v * 0.13)) + (q.x - q.cx) / 70 * (q === me ? 0.12 : 0.06), 150, 13, dt); pull(q, 'fat', still ? 0 : (q === me ? near * 0.09 : 0) + Math.sin(g.clock * (q === him && g.nap ? 3 : 4.5)) * 0.018, 260, 13, dt); pull(q, 'ox', still ? 0 : q.away || 0, 150, 16, dt); pull(q, 'oy', 0, 170, 15, dt);
    }
    pull(cam, 'x', still ? 0 : -(B.x - W / 2) * 0.07, 22, 9, dt);
    // la bola se estira con la velocidad y tiembla como gelatina al chocar; gira según el efecto que lleva
    if (Math.hypot(B.x - jelly.x, B.y - jelly.y) > 70) { jelly.x = B.x; jelly.y = B.y; trail = []; } // bola nueva en la mano
    const dx = B.x - jelly.x, dy = B.y - jelly.y, sp = Math.hypot(dx, dy) / dt; if (sp > 30) jelly.a = Math.atan2(dy, dx); jelly.x = B.x; jelly.y = B.y; jelly.turn = (jelly.turn || 0) + dt * (b.curl ? b.curl * 26 : live || b.dead ? (b.side < 0 ? -1 : 1) * (b.roll ? sp / 8 : 5 + (b.top || 0) * 16) : 0);
    jelly.st += (Math.min(0.32, sp / 2400) - jelly.st) * Math.min(1, dt * 22); pull(jelly, 's', 0, 620, 20, dt); pull(jelly, 'f', 0, 760, 24, dt); jelly.s = Math.max(-0.4, Math.min(0.42, jelly.s));
  }
  function reach(q, cx, cy, tx, ty, max, k, d, dt) { q.cx = cx; q.cy = cy; const dx = tx - cx, dy = ty - cy, n = Math.max(1, Math.hypot(dx, dy) / max); pull(q, 'x', cx + dx / n, k, d, dt); pull(q, 'y', cy + dy / n, k, d, dt); const ex = q.x - cx, ey = q.y - cy, w = Math.hypot(ex, ey) / (max * 1.15); if (w > 1) { q.x = cx + ex / w; q.y = cy + ey / w; } }
  // Brazo blando y pala con el mango mirando al hombro.
  function arm(q, sx, sy, size, skin, col) {
    const dx = q.x - sx, dy = q.y - sy, a = Math.atan2(dx, -dy), hx = q.x - Math.sin(a) * 27 * size, hy = q.y + Math.cos(a) * 27 * size; c.strokeStyle = skin; c.lineWidth = 9 * size; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + hx) / 2, (sy + hy) / 2 + 9 * size, hx, hy); c.stroke(); c.lineCap = 'butt'; bat(q.x, q.y, size, a, col);
  }
  function drawFoe() {
    const f = g.foe, b = g.ball, lost = g.state === 'over' && g.win, im = pic(f.id, lost || f.stun > 0 && b.kind !== 'power'), z = lost ? Math.min(1, knock * 3) : 0, at = P(f.x, 0, f.z + (0.98 - f.z) * z), u = FOE * at.s, q = him; if (!im.complete || !im.naturalWidth || !q) return;
    shadow(f.x, f.z, 28 - q.hop); const top = at.y - q.hop - z * 14; c.save(); c.translate(at.x + q.ox, top + q.oy * 0.6); c.rotate(q.rot + q.wag + (lost && !calm() ? Math.sin(knock * 14) * 0.25 * Math.max(0, 1.4 - knock) : 0)); c.globalAlpha = f.trick === 'blink' && f.puff && g.clock - f.puff < 0.3 ? 0.4 : 1; c.scale(1 + q.fat + z * 0.2, 1 - q.fat - z * 0.2); c.drawImage(im, -u * 0.65, -u * 1.13, u * 1.3, u * 1.3); c.restore();
    if (!lost) { swoosh(q, (COLORS[b.kind] || COLORS.n)[0]); arm(q, at.x + q.ox + Math.sign(q.x - at.x) * u * 0.26, top - u * 0.38, BAT * 0.8, SKIN[f.id], f.stun ? '#7A8A8C' : '#D9BE8C'); }
    if (!lost && !talk && g.state === 'live' && b.side > 0 && !f.stun && (f.fooled > 0.05 || f.weak === g.stroke && f.wait > 0.05)) text('?!', at.x, top - u * 1.12, `800 22px ${ROUND}`, '#FFD76B');
    if (f.stun && g.power === 'v') { c.strokeStyle = '#3E9A5B'; c.lineWidth = 4; c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(at.x + i * 14 - 6, at.y + 4); c.quadraticCurveTo(at.x + i * 14 + 10, at.y - 12, at.x + i * 14 - 2, at.y - 28); } c.stroke(); }
  }
  function drawMe() {
    const m = g.me, q = me, at = P(m.x, 0, D.PZ), w = wind * 0.06; if (!q) return; shadow(m.x, D.PZ, 29 - q.hop); const top = at.y - q.hop;
    if (dragon.complete) { c.save(); c.translate(at.x + q.ox, top + 8 + q.oy * 0.5); c.rotate(q.rot + q.wag); c.scale(1 + q.fat + w, 1 - q.fat - w); c.drawImage(dragon, -ME / 2, -ME, ME, ME); c.restore(); }
    swoosh(q, g.ball.kind === 'power' ? COLORS[g.power][0] : TONE[g.stroke] || '#fff'); arm(q, at.x + q.ox + Math.sign(q.x - at.x) * 13, top - 21 + q.oy * 0.5, BAT, skin, g.charge >= D.CHARGE ? COLORS[g.power][0] : '#E9A93A');
  }
  function drawBall(b, main) {
    const q = P(b.x, b.y, b.z), r = R * 1.3 * q.s, col = COLORS[b.kind === 'power' ? g.power : b.kind], j = main && jelly && !calm() ? jelly : { s: 0, f: 0, st: 0, a: 0 }; if (!b.out) shadow(b.x, b.z, R * (1.15 + b.y * 1.6), Math.max(0.12, 0.46 - b.y * 0.6)); // cerca del suelo, pequeña y nítida
    c.save(); c.translate(q.x, q.y + r * j.f * 0.9); c.scale(1 + j.f * 0.75, 1 - j.f); c.rotate(j.a); c.scale(1 + j.st - j.s, 1 - j.st * 0.45 + j.s * 0.8);
    if (main && b.kind === 'red') { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + g.clock * 5, n = i % 2 ? r + 1 : r + 6; c.lineTo(Math.cos(a) * n, Math.sin(a) * n); } c.fill(); }
    circle(0, 0, r, col[0]); c.rotate((main && jelly?.turn) || g.clock * 9); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = r * 0.2; c.beginPath(); c.arc(r * 0.95, 0, r * 0.8, 2.2, 4.08); c.moveTo(-r * 0.95 + r * 0.8 * Math.cos(0.94), r * 0.8 * Math.sin(0.94)); c.arc(-r * 0.95, 0, r * 0.8, 0.94, -0.94, true); c.stroke(); c.restore();
    c.globalAlpha = 0.5; circle(q.x - r * 0.3, q.y - r * 0.35, r * 0.28, '#fff'); c.globalAlpha = 1; return q;
  }
  // Estela continua que se afina hacia atrás.
  function ribbon(col, wide) {
    if (trail.length < 3) return; const p = trail.map(([x, y, z]) => P(x, y, z)), n = p.length, L = [], Q = []; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], h = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = R * wide * p[i].s * (i / (n - 1)) ** 0.8; L.push([p[i].x - (b.y - a.y) / h * w, p[i].y + (b.x - a.x) / h * w]); Q.push([p[i].x + (b.y - a.y) / h * w, p[i].y - (b.x - a.x) / h * w]); }
    const m = c.createLinearGradient(p[0].x, p[0].y, p[n - 1].x, p[n - 1].y + 0.01); m.addColorStop(0, `${col}00`); m.addColorStop(1, `${col}AA`); c.fillStyle = m; c.beginPath(); L.concat(Q.reverse()).forEach(([x, y]) => c.lineTo(x, y)); c.fill();
  }
  // Bandeja de gestos: se enciende el que acabas de hacer y avisa cuando la bestia ya se lo sabe.
  function tray(H) {
    const now = lesson(), y = H - 38, fresh = g.ball.side > 0 && g.state === 'live' && g.stroke;
    D.SHOTS.forEach((s, i) => {
      const x = 35 + i * 67, lit = fresh === s.id || !fresh && now === s.id, known = !lit && g.same > 0 && g.last === s.id && !assist, im = mark(s.id, lit ? '#33200A' : '#fff'), z = lit && !calm() ? 34 + Math.sin(g.clock * 9) * 2 : 32;
      c.globalAlpha = lit ? 1 : 0.5; c.fillStyle = lit ? TONE[s.id] : '#0C2427'; rr(x - 21, y - 21, 42, 36, 13); c.fill(); c.globalAlpha = lit ? 1 : known ? 0.4 : 0.9; if (im.complete && im.naturalWidth) c.drawImage(im, x - z / 2 + 4, y - z / 2 + 1, z - 8, z - 8);
      c.globalAlpha = 1; c.font = `700 12px ${ROUND}`; c.textAlign = 'center'; c.fillStyle = known ? '#FFB0B8' : lit ? TONE[s.id] : 'rgba(255,255,255,.85)'; c.fillText(known ? 'Se lo sabe' : s.name, x, y + 30); if (s.id === g.foe.weak) { c.fillStyle = '#FFD76B'; c.font = '700 15px sans-serif'; c.fillText('★', x + 20, y - 13); }
    });
  }
  // Un dedo que dibuja el gesto junto a la bola que toca aprender.
  function finger(id, t) {
    const x = W / 2, y = P(0, 0, 0).y - 40, u = Math.min(1, t * 1.6), L = { drive: (v) => [(g.foe.x > 0 ? -1 : 1) * (-34 + 78 * v), 30 - 62 * v], drop: (v) => [0, -34 + 68 * v], curl: (v) => [(1 - v) ** 2 * -30 + 2 * v * (1 - v) * -46 + v * v * 50, (1 - v) ** 2 * 36 + 2 * v * (1 - v) * -46 + v * v * -24] }[id];
    c.globalAlpha = 0.85 * Math.min(1, (1 - t) * 5); if (!L) { circle(x, y, 13 - Math.sin(t * 6.28) * 3, TONE[id]); c.strokeStyle = TONE[id]; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 15 + 22 * t, 0, 7); c.stroke(); c.globalAlpha = 1; return; }
    c.strokeStyle = TONE[id]; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 16; i++) { const [a, b] = L(u * i / 16); c.lineTo(x + a, y + b); } c.stroke(); c.lineCap = 'butt'; const [a, b] = L(u); circle(x + a, y + b, 12, '#fff'); c.globalAlpha = 1;
  }
  // El viento se ve: hebras que cruzan la pista hacia donde empuja.
  function wisps(H) {
    const s = Math.sign(g.wind), t = calm() ? 0 : g.clock; c.lineCap = 'round'; c.strokeStyle = '#fff'; for (let i = 0; i < 9; i++) { const u = (t * (0.32 + i % 3 * 0.07) + i * 0.37) % 1, x = (s > 0 ? u : 1 - u) * (W + 120) - 60, y = H * (0.2 + (i * 0.137) % 0.58), l = 34 + i % 4 * 12; c.globalAlpha = 0.34 * Math.sin(u * Math.PI); c.lineWidth = 2; c.beginPath(); c.moveTo(x - s * l, y); c.bezierCurveTo(x - s * l * 0.6, y - 7, x - s * l * 0.3, y + 6, x, y - 1); c.stroke(); } c.lineCap = 'butt'; c.globalAlpha = 1;
  }
  function draw() {
    const H = g.h, b = g.ball, f = g.foe, on = state !== 'start', live = g.state === 'live', full = g.charge >= D.CHARGE, cue = D.next(g), pulse = calm() ? 0.6 : 0.5 + Math.sin(g.clock * 9) * 0.3;
    c.save(); const now = performance.now(); c.fillStyle = '#0C2A2E'; c.fillRect(-20, -20, W + 40, H + 40); c.save(); c.translate(cam.x + Math.sin(now * 0.052) * shake * 0.5, Math.cos(now * 0.061) * shake * 0.5); const nz = 0.5 + g.push * 0.008;
    ground ??= paintCourt(P, W, H, f.id, cv.width / W); c.drawImage(ground, -PADDING, -PADDING, W + PADDING * 2, H + PADDING * 2); lamps(c, P, f.id, now / 1000, calm());
    for (const p of prints) { const q = P(p.x, 0, p.z); c.save(); c.translate(q.x, q.y); c.scale(1, 0.5); c.rotate(p.a); c.globalAlpha = Math.min(1, p.life) * 0.3; c.fillStyle = '#F4E9CC'; c.beginPath(); c.ellipse(0, 0, p.r * 1.5 * q.s, p.r * q.s, 0, 0, 7); c.fill(); c.restore(); }
    if (g.puddle) { const q = P(g.puddle.x, 0, g.puddle.z); c.fillStyle = '#E58BA8'; c.beginPath(); c.ellipse(q.x, q.y, g.puddle.r * HW * q.s, 24 * q.s, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(q.x - 12, q.y - 5, 12, 3, 0, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; for (const q of cracks) { c.beginPath(); for (const [a, r] of q.r) { c.moveTo(q.x, q.y); c.lineTo(q.x + Math.cos(a) * r * 0.5 + 3, q.y + Math.sin(a) * r * 0.5); c.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } c.stroke(); }
    if (on && live) { if (b.side < 0) spaces(cue ? Math.max(0, 1 - Math.max(0, cue.at - g.shot.t) / 0.7) : 0); if (b.side < 0) cover(f.x, f.z, '#FF8A7A', 0.6); else if (zone?.life > 0) cover(zone.x, zone.z, zone.won ? '#FFD76B' : '#FF8A7A', Math.min(1, zone.life * 2) * 0.75); }
    if (on && g.rage) { const q = P(f.x, 0.1, f.z), r = FOE * q.s * (0.95 + (calm() ? 0 : Math.sin(g.clock * 11) * 0.06)), m = c.createRadialGradient(q.x, q.y, 6, q.x, q.y, r); m.addColorStop(0, 'rgba(255,59,78,.55)'); m.addColorStop(1, 'rgba(255,59,78,0)'); c.fillStyle = m; c.fillRect(q.x - r, q.y - r, r * 2, r * 2); }
    if (on) drawFoe();
    if (g.wind) wisps(H);
    const net = () => {
      const a = P(-1, 0, nz), q = P(1, 0.105, nz), w = q.x - a.x, sag = (u) => 4 * u * (1 - u) * 3, top = (u) => q.y + sag(u); c.fillStyle = 'rgba(0,18,24,.28)'; c.beginPath(); c.ellipse(W / 2, a.y + 3, w / 2, 5, 0, 0, 7); c.fill();
      c.save(); c.beginPath(); c.moveTo(a.x, a.y); for (let i = 0; i <= 12; i++) c.lineTo(a.x + w * i / 12, top(i / 12)); c.lineTo(q.x, a.y); c.closePath(); c.fillStyle = 'rgba(6,26,32,.5)'; c.fill(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.9; c.beginPath(); for (let x = a.x - 30; x < q.x + 30; x += 8) { c.moveTo(x, a.y); c.lineTo(x + 26, q.y); c.moveTo(x, a.y); c.lineTo(x - 26, q.y); } c.stroke(); c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(a.x + w * i / 12, top(i / 12)); c.stroke(); c.fillStyle = '#fff'; c.fillRect(W / 2 - 1.6, top(0.5), 3.2, a.y - top(0.5)); for (const x of [a.x, q.x]) { c.fillStyle = '#0E2E35'; rr(x - 3, q.y - 5, 6, a.y - q.y + 7, 3); c.fill(); }
    };
    const far = b.z > nz; if (state === 'play' && !hold) { trail.push([b.x, b.y, b.z]); if (trail.length > (b.kind === 'power' ? 24 : 14)) trail.shift(); }
    const balls = () => { const col = COLORS[b.kind === 'power' ? g.power : b.kind]; ribbon(b.kind === 'n' && b.side > 0 && g.stroke && state !== 'start' ? TONE[g.stroke] : col[0], b.kind === 'power' ? 1.7 : 0.95); g.extra.forEach((x) => drawBall(x)); if (g.state !== 'over') drawBall(b, 1); };
    if (far) balls(); net();
    for (const q of g.cookies) { const p = P(q.x, q.y, q.z), r = 9 * p.s; shadow(q.x, q.z, 10); circle(p.x, p.y, r, '#C98B45'); circle(p.x - r * 0.3, p.y - r * 0.3, r * 0.22, '#5B3415'); circle(p.x + r * 0.35, p.y + r * 0.2, r * 0.22, '#5B3415'); }
    if (f.trick === 'fog' && on) { const y0 = P(0, 0.2, 0.66).y, y1 = P(0, 0, 0.3).y, m = c.createLinearGradient(0, y0, 0, y1); m.addColorStop(0, 'rgba(190,210,225,0)'); m.addColorStop(0.35, 'rgba(190,210,225,.97)'); m.addColorStop(0.7, 'rgba(190,210,225,.97)'); m.addColorStop(1, 'rgba(190,210,225,0)'); if (!far && b.z > 0.3) balls(); c.fillStyle = m; c.fillRect(-20, y0, W + 40, y1 - y0); }
    if (g.dark) { const a = Math.min(1, g.dark * 2, (4.5 - g.dark) * 3), q = P(g.me.x, 0.1, D.PZ), m = c.createRadialGradient(q.x, q.y, 50, q.x, q.y, 210); m.addColorStop(0, 'rgba(4,14,18,0)'); m.addColorStop(1, `rgba(4,14,18,${0.92 * a})`); c.fillStyle = m; c.fillRect(-20, -20, W + 40, H + 40); const e = P(f.x, 0.15, f.z); for (const s of [-8, 8]) circle(e.x + s, e.y - 4, 4, '#FFE08A'); }
    const front = !far && !(f.trick === 'fog' && b.z > 0.3); const top = b.z <= D.PZ || b.side < 0 && b.z < 0.45; if (on) { if (front && !top) balls(); drawMe(); if (front && top) balls(); } // cerca de ti, la bola va por delante: que el brazo no tape el bote
    // tu cristal, delante de la cámara
    pane(0, 0.07, full ? COLORS[g.power][0] : '#BFECEF', full ? pulse * 0.4 : 0.14); 
    // el aro se cierra sobre la bola en el momento justo
    if (cue && live && b.side < 0) {
      const d = cue.at - g.shot.t, q = P(b.x, b.y, b.z), base0 = R * 1.3 * q.s + 6, n = Math.max(0, d), r = base0 + n * (70 + 60 * n), hot = Math.max(0, 1 - Math.abs(d) / 0.16), show = Math.max(0, Math.min(1, (0.75 - d) * 4, (d + D.LATE) * 9)), tone = full ? COLORS[g.power][0] : b.kind === 'n' ? '#E8F06A' : COLORS[b.kind][0];
      if (show && (f.trick !== 'cookies' || d < 0.5)) { c.globalAlpha = show * hot * 0.3; circle(q.x, q.y, r, '#fff'); c.globalAlpha = show * (0.45 + hot * 0.55); c.lineWidth = 3 + hot * 3; c.strokeStyle = hot > 0.4 ? '#fff' : tone; c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.stroke(); c.globalAlpha = 1; }
      const s = g.shot, y = P(0, 0, 0).y + 32, name = s.lob ? 'Por tres' : full ? D.POWERS.find((x) => x.id === g.power).name : '', t = lesson() && Math.abs(d) < 0.13 ? '¡Ahora!' : lesson() && !name ? GUIDE[lesson()] : name ? `Ahora sale: ${name}` : s.red ? '¡Roja! Rápida' : cue.wall ? '¡Aún llegas!' : hints && !g.feats ? 'Fuera de su círculo' : ''; if (t) text(t, W / 2, y, `800 18px ${ROUND}`, name || assist ? '#FFD76B' : s.red ? '#FFB0B8' : '#fff');
    }
    if (state === 'play' && g.state === 'wait' && g.wait > 0.2 && g.wait < 1 && g.log.hits && Math.abs(g.push) < g.goal && g.t > 135) text('Toca para sacar ya', W / 2, P(0, 0, 0).y + 32, `800 18px ${ROUND}`, '#fff');
    if (lesson() && on && live && b.side < 0 && !g.shot?.lob) finger(lesson(), calm() ? 0.7 : performance.now() / 1100 % 1);
    for (const q of rings) { const u = 1 - q.life / q.all, e = 1 - (1 - u) ** 3; c.globalAlpha = (1 - u) * 0.7; c.strokeStyle = q.col; c.lineWidth = 5 * (1 - u) + 0.5; c.beginPath(); c.ellipse(q.x, q.y, 4 + q.r * e, (4 + q.r * e) * q.flat, 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
    if (on && (state === 'play' || state === 'count')) { // el especial: cuánto falta y cuál es
      const x = W - 40, y = H - 44, n = Math.max(0, g.charge - (prize ? 1 : 0)) / D.CHARGE, col = COLORS[g.power][0], im = badge(g.power); circle(x, y, 25, full ? col : '#0C2427'); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(x, y, 25, 0, 7); c.stroke(); if (n) { c.strokeStyle = full ? '#fff' : col; c.beginPath(); c.arc(x, y, 25, -1.57, -1.57 + 6.283 * n); c.stroke(); } if (im.complete && im.naturalWidth) { c.globalAlpha = full ? 1 : 0.55; const u = full && !calm() ? 30 + pulse * 6 : 30; c.drawImage(im, x - u / 2, y - u / 2, u, u); c.globalAlpha = 1; }
    }
    if (aimAt && b.side > 0) { const q = P(aimAt.x, 0, aimAt.z); c.globalAlpha = Math.min(1, aimAt.life * 2) * 0.7; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y, 16 * (1.4 - aimAt.life), 7 * (1.4 - aimAt.life), 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (swipe.length > 1) { c.lineCap = 'round'; c.strokeStyle = full ? COLORS[g.power][1] : '#fff'; for (let i = 1; i < swipe.length; i++) { const p = swipe[i - 1], q = swipe[i]; if (q.first) continue; c.globalAlpha = q.life * 2.4; c.lineWidth = 3 + 11 * i / swipe.length; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); } c.lineCap = 'butt'; c.globalAlpha = 1; }
    for (const q of parts) { c.globalAlpha = Math.min(1, q.life * 3); circle(q.x, q.y, q.s * Math.min(1, 0.3 + q.life * 2), q.c); } c.globalAlpha = 1; c.restore();
    if (on && (state === 'play' || state === 'count')) tray(H);
    if (state === 'count') { const n = Math.ceil(count / 0.6), u = 1 - (count / 0.6) % 1; c.globalAlpha = Math.min(1, (1 - u) * 3); text(String(n), W / 2, H * 0.5, `600 ${calm() ? 90 : Math.round(110 - 30 * u)}px ${FONT}`); c.globalAlpha = 1; }
    for (const p of orbs) if (p.t > 0) { const u = p.t * p.t * (3 - 2 * p.t), x = W - 40, y = H - 44; circle(p.x + (x - p.x) * u + p.w * Math.sin(u * 3.14), p.y + (y - p.y) * u, 5.5 - 2 * u, COLORS[g.power][0]); }
    for (const q of pops) { const font = q.big ? `600 32px ${FONT}` : `800 ${q.shot != null ? 21 : 18}px ${ROUND}`; c.font = font; const m = c.measureText(q.t).width / 2 + 8; c.globalAlpha = Math.min(1, q.life * 3); text(q.t, Math.max(m, Math.min(W - m, q.x)), q.y, font, q.col); } c.globalAlpha = 1;
    if (talk && on) { const q = P(f.x, 0, f.z); c.font = `700 14px ${ROUND}`; const w = c.measureText(talk.t).width + 22, x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, q.x)), y = q.y - FOE * q.s * 1.12 - 40; c.globalAlpha = Math.min(1, talk.life * 4); c.fillStyle = '#FFF6DC'; rr(x - w / 2, y, w, 27, 11); c.fill(); c.beginPath(); c.moveTo(q.x - 6, y + 26); c.lineTo(q.x, y + 35); c.lineTo(q.x + 6, y + 26); c.fill(); c.fillStyle = '#1E1712'; c.textAlign = 'center'; c.fillText(talk.t, x, y + 18); c.globalAlpha = 1; }
    c.restore();
    const s = Math.ceil(g.t), key = `${g.push}|${s}|${g.gold}`; if (key === hud) return; hud = key;
    $('#c-time').textContent = g.gold ? 'Oro' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('#c-tug').style.setProperty('--p', (g.push + g.goal) / (2 * g.goal)); $('#c-tug').setAttribute('aria-label', g.push > 0 ? `Ganas por ${g.push} de ${g.goal}` : g.push < 0 ? `Pierdes por ${-g.push} de ${g.goal}` : 'Igualados');
  }

  // Un gesto en cualquier parte: cuándo pegas y hacia dónde. Tras el golpe, el dedo aún corrige la bola.
  const toDir = (dx, dy) => Math.max(-1, Math.min(1, 1.15 * dx / Math.max(1, Math.hypot(dx, dy))));
  const swing = (dir, from, kind = 'drive', force = 0.5) => {
    if (state !== 'play' || g.state !== 'live') return false;
    const x = P(g.ball.x, 0, g.ball.z).x; g.me.side = x < P(g.me.x, 0, D.PZ).x ? -1 : 1; const ev = D.swing(g, dir, from ? Math.min(kind === 'lob' ? 0.12 : 0.06, Math.max(0, performance.now() - from) / 1000) : 0, kind, force); ev.forEach(react);
    if (ev.some((e) => e.k === 'hit' || e.k === 'power')) aimAt = { x: dir * (g.ball.spread || 0.9), z: { drop: 0.6, lob: 0.9 }[kind] || 0.72, life: 0.7 }; return ev.length > 0;
  };
  const spin = (way) => { if (!D.curl(g, way)) return; const p = pops.findLast((x) => x.shot != null); if (p) { p.t = CALL.curl[p.shot]; p.col = TONE.curl; p.life = 0.9; } if (me?.sw && me.sw.kind === 'drive') Object.assign(me.sw, { to: PATHS.curl.to, r1: 55, time: 0.46, hop: 7 }); squish(8); };
  const field = $('.field'), spot = (e, first) => { const r = cv.getBoundingClientRect(); swipe.push({ x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, life: 0.3, first }); };
  field.addEventListener('pointerdown', (e) => { if (e.target.closest('.over')) return; gesture = { x: e.clientX, y: e.clientY, at: performance.now(), done: false }; spot(e, true); field.setPointerCapture(e.pointerId); });
  field.addEventListener('pointermove', (e) => {
    if (!gesture) return; spot(e); const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y, dir = toDir(dx, dy);
    if (gesture.done) {
      if (!g.ball.spread) return; if (!g.ball.curl) { D.bend(g, dir); if (aimAt) aimAt.x = dir * g.ball.spread; }
      const p = gesture.tip, sx = e.clientX - p.x, sy = e.clientY - p.y; if (Math.hypot(sx, sy) < 16) return; // ¿el dedo está girando?
      const turn = Math.atan2(gesture.ux * sy - gesture.uy * sx, gesture.ux * sx + gesture.uy * sy); gesture.tip = { x: e.clientX, y: e.clientY };
      if (Math.abs(turn) > 0.65) spin(Math.sign(turn)); return;
    }
    if (Math.hypot(dx, dy) >= 14) { const n = Math.hypot(dx, dy), v = n / Math.max(8, performance.now() - gesture.at); if (swing(dir, gesture.at, dy > n * 0.5 ? 'drop' : 'drive', Math.max(0, Math.min(1, (v - 0.2) / 1.1)))) Object.assign(gesture, { done: true, ux: dx / n, uy: dy / n, tip: { x: e.clientX, y: e.clientY } }); else { gesture.x = e.clientX; gesture.y = e.clientY; gesture.at = performance.now(); } } // si aún no toca, el dedo puede seguir y pegar después
  });
  field.addEventListener('pointerup', (e) => { if (state === 'play' && gesture && !gesture.done && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < 14 && g.state === 'wait') { D.hurry(g); gesture = null; return; } if (gesture && !gesture.done && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < 14) { const r = cv.getBoundingClientRect(); swing(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.6)), gesture.at, 'lob'); } gesture = null; }); // un toque es un globo, hacia el lado en que tocas
  field.addEventListener('pointercancel', () => { gesture = null; });
  el.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.95, ArrowUp: 0, ArrowRight: 0.95, ArrowDown: 0, ' ': 0 }[e.key]; if (d == null || state !== 'play') return; e.preventDefault(); if (e.repeat) return; if (e.key === ' ' && g.state === 'wait') { D.hurry(g); return; } if (swing(d, 0, e.key === 'ArrowDown' ? 'drop' : e.key === ' ' ? 'lob' : 'drive') && e.shiftKey && d) spin(-Math.sign(d)); });
  el.addEventListener('touchmove', (e) => { if (!e.target.closest('.over')) e.preventDefault(); }, { passive: false });
  const hide = () => { if (document.hidden) pause(); }, resized = () => { if (state === 'start') g.h = fit(); else { pause(); fit(g.h); } draw(); };
  document.addEventListener('visibilitychange', hide); addEventListener('resize', resized);
  el.addEventListener('cancel', (e) => { e.preventDefault(); if (state === 'play' || state === 'count') pause(); else el.close(); });
  el.addEventListener('close', () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', hide); removeEventListener('resize', resized); el.remove(); o.onClose(); });
  el.addEventListener('click', (e) => { // no pasa a la app: aquí mandan estos botones
    const b = e.target.closest('button'); if (!b) return; const go = (n) => { at = n; day = null; begin(); (over.querySelector(`[data-c=${b.dataset.c}]:not(:disabled)`) || over.querySelector('.round:not(:disabled)'))?.focus(); };
    if (b.id === 'c-mute') { mute(A.toggleMute()); b.blur(); return; }
    if (b.id === 'c-close') return state === 'play' || state === 'count' ? pause() : el.close();
    ({ serve: launch, resume, again: begin, forward: () => { at++; begin(); }, prev: () => go(at - 1), next: () => go(at + 1), daily: () => { if (day) { day = null; at = back; } else { back = at; day = o.daily(); } begin(); over.querySelector('[data-c=daily]')?.focus(); }, power: () => { look = b.dataset.n; if (o.powers.includes(look)) power = look; begin(); over.querySelector(`[data-n=${look}]`).focus(); }, close: () => el.close() })[b.dataset.c]?.();
  });
  const mute = (off) => { const b = $('#c-mute'); b.innerHTML = SOUND(off); b.setAttribute('aria-label', off ? 'Activar sonido' : 'Quitar sonido'); }; mute(A.muted());
  begin();
}
