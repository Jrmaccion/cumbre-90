// «La pista del dragón»: dibujo, dedo y pantallas. Las reglas están en duel.js.
import * as D from './duel.js';
import { MAGIC } from './magic.js';
import * as A from './sound.js';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, FONT = '"Grenze Gotisch", Georgia, serif', ROUND = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const picture = (svg) => { const i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" '))}`; return i; };
const FLAME = '<path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 2-6 1-10Z"/>';
const icon = (id) => `<svg class="gem" viewBox="0 0 24 24" aria-hidden="true">${id === 'fire' ? FLAME : MAGIC.find((x) => x.id === id).art}</svg>`;
const star = (on) => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 7 7 .6-5.4 4.7 1.7 7.2L12 17.5l-6.3 4 1.7-7.2L2 9.6 9 9Z"/></svg>`;
const starRow = (n) => `<span class="stars" role="img" aria-label="${n} de 3 estrellas">${[1, 2, 3].map((i) => star(n >= i)).join('')}</span>`;
const W = 360, R = 8, SOUND = (off) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z"/>${off ? '<path d="m17 9 5 6m0-6-5 6"/>' : '<path d="M17 9q2 3 0 6M20 6q4 6 0 12"/>'}</svg>`;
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
const LOST = ['El dragón dice que la red estaba alta.', 'El dragón echa la culpa al viento. No había viento.', 'El dragón pide la revancha en su nombre.'];
const COLORS = { fire: ['#FF5A1F', '#FFD76B', '#D9531E'], f: ['#FF7A70', '#FFD0A8', '#E0574F'], v: ['#7ED37F', '#3E9A5B', '#D8F2B0'], l: ['#B6D35A', '#E4E8A0', '#A9713B'], p: ['#6BC6F2', '#C9EEFF', '#3B82B0'], n: ['#FFD76B', '#F2A03D', '#E8F06A'], lob: ['#FFFFFF', '#9FE3FF', '#CFF3F5'], red: ['#FF3B4E', '#FFB0B8', '#B01230'] };

// o: { dragon: svg, rivals: [{ id, name, art, dead, stars, open }], at, powers: [ids], hints, left(), onServe(), onEnd({ id, win, stars }) → { rivals, opened }, onClose() }
export function openCourt(o) {
  const el = document.createElement('dialog'); el.className = 'court'; el.setAttribute('aria-label', 'La pista del dragón');
  el.innerHTML = `<div class="hud"><div class="tug" id="c-tug" role="img"><i></i></div><b class="num" id="c-time"></b><button class="close" id="c-mute"></button><button class="close" id="c-close" aria-label="Salir de la pista"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="field"><canvas aria-label="Pista de juego: desliza el dedo para pegar, o usa las flechas"></canvas><div class="over" id="c-over"></div></div>`;
  document.body.append(el); el.showModal();
  const $ = (s) => el.querySelector(s), cv = $('canvas'), c = cv.getContext('2d'), over = $('#c-over'), pics = new Map(), dragon = picture(o.dragon);
  let rivals = o.rivals, at = o.at, power = o.powers.at(-1), look = power, g, k = 1, raf = 0, last = 0, parts = [], pops = [], trail = [], cracks = [], shake = 0, slow = 0, hold = 0, state = 'start', gesture = null, served = false, hud = '', talk = null, knock = 0, hints = o.hints, squash = 0, flash = null, swipe = [], wind = 0, lean = 0, aimAt = null, school = false, halt = false, ended = 0;
  const badges = {}, badge = (id) => (badges[id] ??= picture(`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${id === 'fire' ? FLAME : MAGIC.find((x) => x.id === id).art}</svg>`));
  const pic = (id, dead) => { const key = id + (dead ? 'x' : ''); if (!pics.has(key)) { const r = rivals.find((x) => x.id === id), i = picture(dead ? r.dead : r.art); i.onload = () => { if (state !== 'play') draw(); }; pics.set(key, i); } return pics.get(key); };

  function fit(h) {
    const box = $('.field').getBoundingClientRect(); h ??= Math.max(430, Math.min(720, W * box.height / box.width)); k = Math.min(box.width / W, box.height / h);
    const d = Math.min(2, devicePixelRatio || 1); cv.width = W * k * d; cv.height = h * k * d; cv.style.width = `${W * k}px`; cv.style.height = `${h * k}px`; c.setTransform(k * d, 0, 0, k * d, 0, 0); return h;
  }
  function panel(html) { over.innerHTML = html; over.hidden = !html; }
  function begin() {
    school = false; halt = false; ended = 0; aimAt = null; const r = rivals[at], info = D.RIVALS.find((x) => x.id === r.id); g = D.newDuel({ h: fit(), rival: r.id, power }); served = false; parts = []; pops = []; trail = []; cracks = []; talk = null; knock = 0; state = 'start'; pic(r.id, true);
    const p = D.POWERS.find((x) => x.id === look), has = o.powers.includes(look);
    panel(`<div class="versus"><button class="round" data-c="prev" aria-label="Rival anterior" ${at ? '' : 'disabled'}>‹</button><div><h2>${r.name}</h2>${r.open ? starRow(r.stars) : '<span class="small">Gana al anterior para retarle</span>'}</div><button class="round" data-c="next" aria-label="Rival siguiente" ${at < rivals.length - 1 ? '' : 'disabled'}>›</button></div>
      <p>${info.say}</p><div class="powers" role="group" aria-label="Golpe especial">${D.POWERS.map((x) => `<button data-c="power" data-n="${x.id}" class="${o.powers.includes(x.id) ? '' : 'locked'}" aria-pressed="${look === x.id}" aria-label="${x.name}${o.powers.includes(x.id) ? '' : ', sin preparar'}">${icon(x.id)}</button>`).join('')}</div>
      <p class="small"><b>${p.name}.</b> ${has ? p.say : `Lo prepara ${p.from.toLowerCase()} de hoy o de ayer.`}</p>
      <button class="btn ${hints ? '' : 'quiet'} wide" data-c="school">${hints ? 'Aprender los golpes (30 s)' : 'Practicar los golpes'}</button><button class="btn ${hints ? 'quiet' : ''} wide" data-c="serve" ${r.open ? '' : 'disabled'}>Sacar con ${D.POWERS.find((x) => x.id === power).name}</button>`); draw();
  }
  function launch() {
    A.wake(); if (!served) { served = true; o.onServe(); }
    g.power = power; panel(''); say(pick(['¿Listo para perder?', 'A ver esa pala', 'Saca, saca'])); run();
  }
  // Práctica: el tiempo se para en el momento justo hasta que haces el gesto. No gasta partida.
  function learn() { A.wake(); g = D.newDuel({ h: g.h, rival: rivals[at].id, power, school: true }); school = true; g.wait = 1; run(); }
  const LESSON = () => { const s = g.shot, n = 4 - g.script.length; if (g.state !== 'live' || !s || g.ball.side > 0) return null; const w = D.POWERS.find((x) => x.id === power).name;
    if (s.lob) return halt ? ['¡Ahora! Desliza', 'El globo tras el cristal sale por tres'] : ['Globo: bola blanca y alta', 'Déjala botar y tocar tu cristal'];
    if (g.charge >= D.CHARGE) return halt ? ['¡Ahora! Desliza', `Sale tu especial: ${w}`] : ['Especial listo', 'No pegues aún: que toque tu cristal']; return halt ? ['¡Ahora! Desliza hacia arriba', n < 2 ? 'O en diagonal, para mandarla a un lado' : 'Dos golpes cargan el especial'] : [`Golpe ${n} de 2`, 'Espera a que el aro se cierre']; };
  function run() { A.wake(); panel(''); state = 'play'; last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
  function pause() { if (state !== 'play') return; state = 'pause'; panel('<h2>En pausa</h2><button class="btn wide" data-c="resume">Seguir</button><button class="btn quiet wide" data-c="close">Salir</button>'); }
  function finish() {
    state = 'end'; const n = D.stars(g), me = rivals[at], r = o.onEnd({ id: me.id, win: g.win, stars: n }), left = o.left(); rivals = r.rivals; if (g.win) hints = false;
    const goals = [['Ganar el duelo', g.win], [`3 golpes especiales o por tres (${Math.min(3, g.glass)} de 3)`, g.glass >= 3], ['No ir nunca por debajo', g.low >= 0]], next = r.opened;
    panel(`<h2>${g.win ? '¡Contra el cristal!' : 'Se lleva el duelo'}</h2><p class="bigstars">${starRow(n)}</p><p>${g.win ? `${me.name} se despega como puede.` : pick(LOST)}</p>${g.win ? `<ul class="goals">${goals.map(([t, ok]) => `<li class="${ok ? 'on' : ''}">${star(ok)}${t}</li>`).join('')}</ul>` : ''}${next ? `<p><b>Siguiente rival: ${rivals[at + 1].name}</b></p>` : ''}
      ${left ? `<button class="btn wide" data-c="${next ? 'forward' : 'again'}">${next ? 'Al siguiente' : g.win ? 'Otra partida' : 'Revancha'}${left > 50 ? '' : ` (${left === 1 ? 'queda 1' : `quedan ${left}`})`}</button>` : '<p class="small">La pista se abre otra vez cuando apuntes la próxima comida.</p>'}<button class="btn ${left ? 'quiet' : ''} wide" data-c="close">Volver</button>`);
  }
  function loop(t) {
    raf = 0; if (!el.isConnected) return;
    const real = Math.min(0.034, Math.max(0, (t - last) / 1000)); last = t; hold = Math.max(0, hold - real); slow = Math.max(0, slow - real); let dt = hold ? 0 : slow ? real * (1 - 0.65 * Math.min(1, slow * 6)) : real;
    halt = false; if (school && state === 'play') { const q = D.next(g); if (q && g.ball.side < 0) { const d = q.at - g.shot.t; if (d <= dt) { halt = true; dt = Math.max(0, d - 0.001); if (d < 0.004) dt = 0; } else if (d < 0.3) dt *= 0.45; } if (ended && (ended -= real) <= 0) return graduate(); }
    wind += ((gesture ? 1 : 0) - wind) * Math.min(1, real * 16); swipe.forEach((p) => { p.life -= real; }); swipe = swipe.filter((p) => p.life > 0); if (aimAt && (aimAt.life -= real) <= 0) aimAt = null;
    if (state === 'play') { if (dt) D.step(g, dt).forEach(react); if (g.state === 'over' && !school && !knock) knock = 0.001; }
    if (knock) { knock += real; if (knock > (calm() ? 0.4 : 1.5) && state === 'play') finish(); }
    for (const p of parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter((p) => p.life > 0);
    for (const p of pops) { p.life -= real; p.y -= 26 * real; } pops = pops.filter((p) => p.life > 0); shake = Math.max(0, shake - real * 24); squash = Math.max(0, squash - real * 5); if (flash && (flash.life -= real) <= 0) flash = null; if (talk) { talk.life -= real; if (talk.life <= 0) talk = null; }
    draw(); if (raf) return; if (state === 'play' || parts.length || pops.length) raf = requestAnimationFrame(loop);
  }
  function graduate() {
    state = 'learned'; ended = 0; hints = false; const r = rivals[at];
    panel(`<h2>Ya tienes los tres golpes</h2><ul class="goals"><li class="on">${star(1)}<span><b>Normal:</b> cuando se cierra el aro.</span></li><li class="on">${star(1)}<span><b>Especial:</b> 2 golpes, y el siguiente tras el cristal.</span></li><li class="on">${star(1)}<span><b>Por tres:</b> bola blanca, tras el cristal.</span></li></ul><p class="small">Roja: al revés, antes del cristal.</p><button class="btn wide" data-c="again">${r.open ? `A por ${r.name}` : 'Volver'}</button>`);
  }
  const burst = (x, y, n, col, grav = 420) => { if (!calm()) for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 190; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: grav, s: 2 + Math.random() * 4, c: col[i % col.length], life: 0.3 + Math.random() * 0.5 }); } };
  const pop = (t, x, y, big, life = big ? 1.1 : 0.8) => pops.push({ t, x: Math.max(70, Math.min(W - 70, x)), y, big, life });
  const say = (t) => { talk = { t, life: 1.7 }; };
  const crack = (x, y) => { cracks.push({ x, y, r: Array.from({ length: 7 }, (_, i) => [i * 0.9 + Math.random() * 0.6, 14 + Math.random() * 26]) }); if (cracks.length > 4) cracks.shift(); };
  // De la pista a la pantalla: la cámara está detrás de tu cristal, algo elevada.
  const base = () => g.h - 104, sky = () => (104 - 0.476 * base()) / 0.524, scale = (z) => 1 / (1 + 1.1 * Math.max(-0.6, z));
  const P = (x, y, z) => { const q = scale(z); return { x: W / 2 + x * 166 * q, y: sky() + (base() - sky()) * q - y * 250 * q, s: q }; };
  const GRADE = ['Justa', 'Buena', '¡Perfecta!'];
  function react(e) {
    const pw = D.POWERS.find((x) => x.id === g.power), q = e.z == null ? { x: W / 2, y: g.h / 2 } : P(e.x, e.y, e.z);
    if (e.k === 'hit') { A.play('hit', e.q); burst(q.x, q.y, 5 + e.q * 7, COLORS.n); pop(e.q === 2 && g.streak > 2 ? `¡Perfecta x${g.streak}!` : GRADE[e.q], q.x, q.y - 34); if (e.ready) { A.play('ready'); pop('¡Especial listo!', W / 2, g.h * 0.42, 1); } trail = []; }
    if (e.k === 'power') { A.play('power'); burst(q.x, q.y, 34, COLORS[g.power], g.power === 'l' ? -60 : 420); pop(`¡${pw.name}!`, W / 2, g.h * 0.42, 1); if (!calm()) { shake = 8; hold = 0.03; slow = 0.25; } trail = []; }
    if (e.k === 'out') { A.play('power'); burst(q.x, q.y, 40, COLORS.n); if (!calm()) { shake = 9; hold = 0.03; slow = 0.55; } if (school) ended = 1.5; trail = []; }
    if (e.k === 'early') pop('Con prisa', P(g.me.x, 0.3, D.PZ).x, P(g.me.x, 0.3, D.PZ).y);
    if (e.k === 'whiff') { A.play('whiff'); pop(e.early ? 'Pronto' : 'Tarde', q.x, q.y - 40); }
    if (e.k === 'back') { A.play('foe'); squash = 1; burst(q.x, q.y, e.burnt ? 22 : 5, e.burnt ? COLORS.fire : COLORS[e.kind]); if (e.burnt) say('¡Quema, quema!'); trail = []; }
    if (e.k === 'floor') { A.play('floor'); if (e.splash) burst(q.x, q.y, 16, ['#E58BA8', '#F7C6D5']); }
    if (e.k === 'wall') { A.play('wall'); burst(q.x, q.y, 9, ['#CFF3F5', '#8FD3D8']); if (e.mine) flash = { x: q.x, y: q.y, life: 0.3 }; }
    if (e.k === 'trick') { const t = TALK[g.foe.id].trick; if (t) say(t); }
    if (e.k === 'point') {
      const mine = e.who > 0; trail = []; A.play(mine ? 'point' : 'lost'); burst(q.x, q.y, mine ? 40 : 12, mine ? COLORS[e.n > 1 ? g.power : 'n'] : COLORS.red); if (e.how === 'glass') crack(q.x, q.y); if (!calm() && e.how !== 'out') { shake = mine ? 9 : 5; }
      pop(e.how === 'out' ? '¡Por tres!' : mine ? (e.n > 1 ? '¡Al cristal!' : '¡Punto!') : e.how === 'glass' ? 'Rompió el cristal' : 'Dos botes', W / 2, g.h * 0.42, 1); say(pick(TALK[g.foe.id][mine ? 'down' : 'up']));
    }
    if (e.k === 'gold') pop('Punto de oro', W / 2, g.h * 0.34, 1, 1.6);
    if (e.k === 'over') { const w = e.win ? P(g.foe.x, 0.12, 1) : P(g.me.x, 0.1, 0); A.play(e.win ? 'win' : 'lost'); crack(w.x, w.y); burst(w.x, w.y, 60, e.win ? COLORS[g.power] : COLORS.red); if (!calm()) { shake = 16; slow = 0.6; } }
  }
  const circle = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function text(t, x, y, font, col = '#FFD76B') { c.font = font; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#0C2427'; c.lineWidth = 5; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  function quad(z0, z1, col, y = 0) { const a = P(-1, y, z0), b = P(1, y, z0), d = P(1, y, z1), e = P(-1, y, z1); c.fillStyle = col; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.fill(); }
  function line(x0, y0, z0, x1, y1, z1) { const a = P(x0, y0, z0), b = P(x1, y1, z1); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  function pane(z, y, col, a) { const p = P(-1, 0, z), q = P(1, y, z); c.globalAlpha = a; c.fillStyle = col; c.fillRect(p.x, q.y, q.x - p.x, p.y - q.y); c.globalAlpha = Math.min(1, a * 3); c.strokeStyle = '#CFF3F5'; c.lineWidth = 2; c.strokeRect(p.x, q.y, q.x - p.x, p.y - q.y); c.globalAlpha = 1; }
  function shadow(x, z, r) { const q = P(x, 0, z); c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(q.x, q.y, r * q.s, r * q.s * 0.42, 0, 0, 7); c.fill(); }
  // Pala de verdad, con mango: (x, y) es el centro de la cara.
  function bat(x, y, size, angle, col) { c.save(); c.translate(x, y); c.rotate(angle); c.scale(size, size); c.fillStyle = '#33200A'; rr(-3, 14, 6, 17, 3); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 14, 17, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.stroke(); c.fillStyle = 'rgba(0,0,0,.4)'; for (const [a, b] of [[0, 0], [-6, 0], [6, 0], [0, -7], [0, 7], [-4, -5], [4, 5], [4, -5], [-4, 5]]) { c.beginPath(); c.arc(a, b, 1.3, 0, 7); c.fill(); } c.restore(); }
  function drawFoe() {
    const f = g.foe, b = g.ball, lost = g.state === 'over' && g.win, im = pic(f.id, lost || f.stun > 0 && b.kind !== 'power'), z = lost ? Math.min(1, knock * 3) : 0, at = P(f.x, 0, f.z + (0.98 - f.z) * z), u = 104 * at.s; if (!im.complete || !im.naturalWidth) return;
    shadow(f.x, f.z, 42); c.save(); c.translate(at.x, at.y - u * 0.48 - z * 14); if (lost && !calm()) c.rotate(Math.sin(knock * 14) * 0.25 * Math.max(0, 1.4 - knock)); const q = squash * 0.14 + (g.nap && !calm() ? Math.sin(g.clock * 5) * 0.04 : 0); c.globalAlpha = f.trick === 'blink' && f.puff && g.clock - f.puff < 0.3 ? 0.4 : 1; c.scale(1 + q + z * 0.2, 1 - q - z * 0.2); c.drawImage(im, -u / 2 * 1.3, -u / 2 * 1.3, u * 1.3, u * 1.3); c.restore();
    if (!lost) bat(at.x + (b.x < f.x ? -1 : 1) * u * 0.62, at.y - u * 0.4, 0.72, (b.x < f.x ? -1 : 1) * (0.4 - f.hit * 5), f.stun ? '#7A8A8C' : '#D9BE8C');
    if (f.stun && g.power === 'v') { c.strokeStyle = '#3E9A5B'; c.lineWidth = 4; c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(at.x + i * 14 - 6, at.y + 4); c.quadraticCurveTo(at.x + i * 14 + 10, at.y - 12, at.x + i * 14 - 2, at.y - 28); } c.stroke(); }
  }
  function drawMe() {
    const m = g.me, at = P(m.x, 0, D.PZ), t = m.swing / 0.28, full = g.charge >= D.CHARGE, side = m.swing ? (m.side || 1) : (m.face ? -m.face : 1) * -1, hop = calm() ? 0 : Math.abs(Math.sin(g.clock * 11)) * (g.state === 'live' ? 3 : 0); shadow(m.x, D.PZ, 38); lean += (Math.max(-1, Math.min(1, (m.x - (m.px ?? m.x)) * 60)) - lean) * 0.2; m.px = m.x;
    if (dragon.complete) { c.save(); c.translate(at.x, at.y - 34 - hop); c.scale(m.back ? -1 : 1, 1); if (!calm()) c.rotate((m.back ? -1 : 1) * (m.swing ? Math.sin(t * 3.1) * 0.22 * side : lean * 0.3 + wind * 0.14 * side)); c.scale(1 + wind * 0.05, 1 - wind * 0.07); c.drawImage(dragon, -44, -44, 88, 88); c.restore(); }
    bat(at.x + side * (40 + (m.swing ? 8 : 0)), at.y - 34 - hop - (m.swing ? Math.sin((1 - t) * 3.1) * 26 : 0), 1, side * (m.swing ? 1.5 - (1 - t) * 2.6 : 0.5 + wind * 0.9), full ? COLORS[g.power][0] : '#E9A93A');
  }
  function drawBall(b, main) {
    const q = P(b.x, b.y, b.z), r = R * 1.25 * q.s, col = COLORS[b.kind === 'power' ? g.power : b.kind]; if (!b.out) shadow(b.x, b.z, R * 1.3);
    if (main && b.kind === 'red') { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + g.clock * 5, n = i % 2 ? r + 1 : r + 6; c.lineTo(q.x + Math.cos(a) * n, q.y + Math.sin(a) * n); } c.fill(); }
    circle(q.x, q.y, r, col[0]); circle(q.x - r * 0.25, q.y - r * 0.25, r * 0.45, col[1]); return q;
  }
  function draw() {
    const H = g.h, b = g.ball, f = g.foe, on = state !== 'start', live = g.state === 'live', full = g.charge >= D.CHARGE, cue = D.next(g), pulse = calm() ? 0.6 : 0.5 + Math.sin(g.clock * 9) * 0.3;
    c.save(); if (shake) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    c.fillStyle = '#0C2A2E'; c.fillRect(-20, -20, W + 40, H + 40); quad(-0.12, 1, '#174C52'); quad(0, 1, '#1E5F66'); const nz = 0.5 + g.push * 0.03; quad(0, nz, 'rgba(255,255,255,.05)');
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; line(-1, 0, 0.3, 1, 0, 0.3); line(-1, 0, 0.8, 1, 0, 0.8); line(0, 0, 0.3, 0, 0, 0.8); line(-1, 0, 0, -1, 0, 1); line(1, 0, 0, 1, 0, 1);
    if (g.puddle) { const q = P(g.puddle.x, 0, g.puddle.z); c.fillStyle = '#E58BA8'; c.beginPath(); c.ellipse(q.x, q.y, g.puddle.r * 166 * q.s, 24 * q.s, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(q.x - 12, q.y - 5, 12, 3, 0, 0, 7); c.fill(); }
    pane(1, 0.3, '#8FD3D8', 0.2); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; for (const q of cracks) { c.beginPath(); for (const [a, r] of q.r) { c.moveTo(q.x, q.y); c.lineTo(q.x + Math.cos(a) * r * 0.5 + 3, q.y + Math.sin(a) * r * 0.5); c.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } c.stroke(); }
    if (on) drawFoe();
    const net = () => { const a = P(-1, 0, nz), q = P(1, 0.11, nz); c.fillStyle = 'rgba(12,42,46,.45)'; c.fillRect(a.x, q.y, q.x - a.x, a.y - q.y); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1; c.beginPath(); for (let x = a.x + 8; x < q.x; x += 9) { c.moveTo(x, q.y); c.lineTo(x, a.y); } c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; line(-1, 0.11, nz, 1, 0.11, nz); };
    const far = b.z > nz; if (state === 'play' && !hold) { trail.push([b.x, b.y, b.z]); if (trail.length > (b.kind === 'power' ? 18 : 9)) trail.shift(); }
    const balls = () => { const col = COLORS[b.kind === 'power' ? g.power : b.kind]; trail.forEach(([x, y, z], i) => { const a = i / trail.length, q = P(x, y, z); c.globalAlpha = a * 0.45; circle(q.x, q.y, R * q.s * (0.4 + a * (b.kind === 'power' ? 1.5 : 0.7)), col[i % 2]); }); c.globalAlpha = 1; g.extra.forEach((x) => drawBall(x)); if (g.state !== 'over') drawBall(b, 1); };
    if (far) balls(); net();
    for (const q of g.cookies) { const p = P(q.x, q.y, q.z), r = 9 * p.s; shadow(q.x, q.z, 10); circle(p.x, p.y, r, '#C98B45'); circle(p.x - r * 0.3, p.y - r * 0.3, r * 0.22, '#5B3415'); circle(p.x + r * 0.35, p.y + r * 0.2, r * 0.22, '#5B3415'); }
    if (f.trick === 'fog' && on) { const y0 = P(0, 0.2, 0.66).y, y1 = P(0, 0, 0.3).y, m = c.createLinearGradient(0, y0, 0, y1); m.addColorStop(0, 'rgba(190,210,225,0)'); m.addColorStop(0.35, 'rgba(190,210,225,.97)'); m.addColorStop(0.7, 'rgba(190,210,225,.97)'); m.addColorStop(1, 'rgba(190,210,225,0)'); if (!far && b.z > 0.3) balls(); c.fillStyle = m; c.fillRect(-20, y0, W + 40, y1 - y0); }
    if (g.dark) { const a = Math.min(1, g.dark * 2, (4.5 - g.dark) * 3), q = P(g.me.x, 0.1, D.PZ), m = c.createRadialGradient(q.x, q.y, 50, q.x, q.y, 210); m.addColorStop(0, 'rgba(4,14,18,0)'); m.addColorStop(1, `rgba(4,14,18,${0.92 * a})`); c.fillStyle = m; c.fillRect(-20, -20, W + 40, H + 40); const e = P(f.x, 0.15, f.z); for (const s of [-8, 8]) circle(e.x + s, e.y - 4, 4, '#FFE08A'); }
    const front = !far && !(f.trick === 'fog' && b.z > 0.3); if (on) { if (front && b.z > D.PZ) balls(); drawMe(); if (front && b.z <= D.PZ) balls(); }
    // tu cristal, delante de la cámara
    pane(0, 0.09, full ? COLORS[g.power][0] : '#8FD3D8', full ? pulse * 0.6 : 0.16); if (flash) { c.globalAlpha = flash.life * 2; circle(flash.x, flash.y, 60 * (1.2 - flash.life * 2), '#CFF3F5'); c.globalAlpha = 1; }
    // el aro se cierra sobre la bola en el momento justo
    if (cue && live && b.side < 0) { const d = cue.at - g.shot.t, q = P(b.x, b.y, b.z), hot = Math.abs(d) * (cue.wall ? 1.25 : 1) <= D.GOOD, r = R * 1.25 * q.s + 5 + Math.max(0, d) * 105; if (d < 0.75 && d > -D.LATE && (f.trick !== 'cookies' || d < 0.5)) { c.lineWidth = hot ? 5 : 3; c.strokeStyle = hot ? '#fff' : cue.wall ? (full ? COLORS[g.power][0] : '#8FD3D8') : b.kind === 'red' ? COLORS.red[0] : '#E8F06A'; c.globalAlpha = hot ? 1 : 0.35 + (0.75 - d) * 0.7; c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.stroke(); c.globalAlpha = 1; } }
    if (state === 'play' && live && b.side < 0 && cue) { // un aviso corto donde pasa la jugada
      const s = g.shot, tip = school ? LESSON() : null, d = cue.at - s.t, y = P(0, 0, 0.42).y;
      if (tip) { c.fillStyle = 'rgba(12,36,39,.88)'; rr(24, y - 26, W - 48, 58, 16); c.fill(); text(tip[0], W / 2, y, `800 19px ${ROUND}`, halt ? '#FFD76B' : '#fff'); c.font = `600 14px ${ROUND}`; c.fillStyle = '#fff'; c.fillText(tip[1], W / 2, y + 21); }
      else if (cue.wall && (full || s.lob)) { const go = d < 0.1, name = s.lob ? '¡Por tres!' : `¡${D.POWERS.find((x) => x.id === g.power).name}!`; if (d > -D.LATE) text(go ? name : 'Espera al cristal…', W / 2, P(0, 0, 0).y + 30, `800 ${go ? 22 : 17}px ${ROUND}`, go ? '#FFD76B' : '#fff'); }
      else if (s.red) text('¡Roja! Pégale ya', W / 2, P(0, 0, 0).y + 30, `800 17px ${ROUND}`, '#FFB0B8');
      if (halt) { const u = calm() ? 0.5 : (performance.now() / 900) % 1, x = W / 2, y0 = H - 24; c.globalAlpha = 1 - u * 0.7; circle(x + u * 14, y0 - u * 62, 15, 'rgba(255,255,255,.9)'); c.globalAlpha = 0.5; c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y0); c.lineTo(x + u * 14, y0 - u * 62); c.stroke(); c.lineCap = 'butt'; c.globalAlpha = 1; }
    }
    if (on && state === 'play') { // el especial: cuánto falta y cuál es
      const x = W - 40, y = H - 44, n = g.charge / D.CHARGE, col = COLORS[g.power][0], im = badge(g.power); circle(x, y, 25, full ? col : '#0C2427'); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(x, y, 25, 0, 7); c.stroke(); if (n) { c.strokeStyle = full ? '#fff' : col; c.beginPath(); c.arc(x, y, 25, -1.57, -1.57 + 6.283 * n); c.stroke(); } if (im.complete && im.naturalWidth) { c.globalAlpha = full ? 1 : 0.55; const u = full && !calm() ? 30 + pulse * 6 : 30; c.drawImage(im, x - u / 2, y - u / 2, u, u); c.globalAlpha = 1; }
    }
    if (aimAt && b.side > 0) { const q = P(aimAt.x, 0, f.z - 0.05); c.globalAlpha = Math.min(1, aimAt.life * 2) * 0.7; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y, 16 * (1.4 - aimAt.life), 7 * (1.4 - aimAt.life), 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (swipe.length > 1) { c.lineCap = 'round'; c.strokeStyle = full ? COLORS[g.power][1] : '#fff'; for (let i = 1; i < swipe.length; i++) { const p = swipe[i - 1], q = swipe[i]; if (q.first) continue; c.globalAlpha = q.life * 2.4; c.lineWidth = 3 + 11 * i / swipe.length; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); } c.lineCap = 'butt'; c.globalAlpha = 1; }
    for (const q of parts) { c.globalAlpha = Math.min(1, q.life * 3); c.fillStyle = q.c; c.fillRect(q.x, q.y, q.s, q.s); } c.globalAlpha = 1;
    if (on && state === 'play') { const y = H - 34; c.globalAlpha = halt ? 0 : 0.35; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; for (const a of [-0.95, 0, 0.95]) { const x = W / 2 + Math.sin(a) * 50, w = y - Math.cos(a) * 26, u = Math.sin(a), v = Math.cos(a); c.beginPath(); c.moveTo(W / 2 + u * 18, y - v * 9 + 6); c.lineTo(x, w + 6); c.moveTo(x - u * 9 - v * 6, w + 6 + v * 9 - u * 6); c.lineTo(x, w + 6); c.lineTo(x - u * 9 + v * 6, w + 6 + v * 9 + u * 6); c.stroke(); } c.lineCap = 'butt'; c.globalAlpha = 1; }
    for (const q of pops) { c.globalAlpha = Math.min(1, q.life * 3); text(q.t, q.x, q.y, q.big ? `600 32px ${FONT}` : `800 18px ${ROUND}`); } c.globalAlpha = 1;
    if (talk && on) { const q = P(f.x, 0, f.z); c.font = `700 14px ${ROUND}`; const w = c.measureText(talk.t).width + 22, x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, q.x)), y = q.y + 14; c.globalAlpha = Math.min(1, talk.life * 4); c.fillStyle = '#FFF6DC'; rr(x - w / 2, y, w, 27, 11); c.fill(); c.beginPath(); c.moveTo(q.x - 6, y + 1); c.lineTo(q.x, y - 8); c.lineTo(q.x + 6, y + 1); c.fill(); c.fillStyle = '#1E1712'; c.textAlign = 'center'; c.fillText(talk.t, x, y + 18); c.globalAlpha = 1; }
    c.restore();
    const s = Math.ceil(g.t), key = `${g.push}|${s}|${g.gold}`; if (key === hud) return; hud = key;
    $('#c-time').textContent = g.gold ? 'Oro' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('#c-tug').style.setProperty('--p', (g.push + D.GOAL) / (2 * D.GOAL)); $('#c-tug').setAttribute('aria-label', g.push > 0 ? `Ganas por ${g.push} de ${D.GOAL}` : g.push < 0 ? `Pierdes por ${-g.push} de ${D.GOAL}` : 'Igualados');
  }

  // Un gesto en cualquier parte: cuándo pegas y hacia dónde. Tras el golpe, el dedo aún corrige la bola.
  const toDir = (dx, dy) => Math.max(-1, Math.min(1, 1.15 * dx / Math.max(1, Math.hypot(dx, dy))));
  const swing = (dir, from) => {
    if (state !== 'play' || g.state !== 'live' || (school && !halt)) return false;
    const x = P(g.ball.x, 0, g.ball.z).x; g.me.side = x < P(g.me.x, 0, D.PZ).x ? -1 : 1; const ev = D.swing(g, dir, from && !school ? Math.min(0.06, Math.max(0, performance.now() - from) / 1000) : 0); ev.forEach(react);
    if (ev.some((e) => e.k === 'hit' || e.k === 'power')) aimAt = { x: dir * (g.ball.spread || 0.9), life: 0.7 }; return ev.length > 0;
  };
  const field = $('.field'), spot = (e, first) => { const r = cv.getBoundingClientRect(); swipe.push({ x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, life: 0.3, first }); };
  field.addEventListener('pointerdown', (e) => { if (e.target.closest('.over')) return; gesture = { x: e.clientX, y: e.clientY, at: performance.now(), done: false }; spot(e, true); field.setPointerCapture(e.pointerId); });
  field.addEventListener('pointermove', (e) => {
    if (!gesture) return; spot(e); const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y, dir = toDir(dx, dy);
    if (gesture.done) { D.bend(g, dir); if (aimAt) aimAt.x = dir * (g.ball.spread || 0.9); return; }
    if (Math.hypot(dx, dy) >= 14) { if (swing(dir, gesture.at)) gesture.done = true; else { gesture.x = e.clientX; gesture.y = e.clientY; gesture.at = performance.now(); } } // si aún no toca, el dedo puede seguir y pegar después
  });
  field.addEventListener('pointerup', (e) => { if (gesture && !gesture.done && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < 14) swing(0, gesture.at); gesture = null; }); // un toque manda la bola al centro
  field.addEventListener('pointercancel', () => { gesture = null; });
  el.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.95, ArrowUp: 0, ArrowRight: 0.95 }[e.key]; if (d == null) return; e.preventDefault(); if (!e.repeat) swing(d); });
  el.addEventListener('touchmove', (e) => { if (!e.target.closest('.over')) e.preventDefault(); }, { passive: false });
  const hide = () => { if (document.hidden) pause(); }, resized = () => { if (state === 'start') g.h = fit(); else { pause(); fit(g.h); } draw(); };
  document.addEventListener('visibilitychange', hide); addEventListener('resize', resized);
  el.addEventListener('cancel', (e) => { e.preventDefault(); if (state === 'play') pause(); else el.close(); });
  el.addEventListener('close', () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', hide); removeEventListener('resize', resized); el.remove(); o.onClose(); });
  el.addEventListener('click', (e) => { // no pasa a la app: aquí mandan estos botones
    const b = e.target.closest('button'); if (!b) return; const go = (n) => { at = n; begin(); (over.querySelector(`[data-c=${b.dataset.c}]:not(:disabled)`) || over.querySelector('.round:not(:disabled)'))?.focus(); };
    if (b.id === 'c-mute') { mute(A.toggleMute()); b.blur(); return; }
    if (b.id === 'c-close') return state === 'play' ? pause() : el.close();
    ({ serve: launch, resume: run, again: begin, school: learn, forward: () => { at++; begin(); }, prev: () => go(at - 1), next: () => go(at + 1), power: () => { look = b.dataset.n; if (o.powers.includes(look)) power = look; begin(); over.querySelector(`[data-n=${look}]`).focus(); }, close: () => el.close() })[b.dataset.c]?.();
  });
  const mute = (off) => { const b = $('#c-mute'); b.innerHTML = SOUND(off); b.setAttribute('aria-label', off ? 'Activar sonido' : 'Quitar sonido'); }; mute(A.muted());
  begin();
}
