// «La pista del dragón»: dibujo, dedo y pantallas. Las reglas están en duel.js.
import * as D from './duel.js';
import { MAGIC } from './magic.js';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, FONT = '"Grenze Gotisch", Georgia, serif', ROUND = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const picture = (svg) => { const i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" '))}`; return i; };
const FLAME = '<path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 2-6 1-10Z"/>';
const icon = (id) => `<svg class="gem" viewBox="0 0 24 24" aria-hidden="true">${id === 'fire' ? FLAME : MAGIC.find((x) => x.id === id).art}</svg>`;
const star = (on) => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 7 7 .6-5.4 4.7 1.7 7.2L12 17.5l-6.3 4 1.7-7.2L2 9.6 9 9Z"/></svg>`;
const starRow = (n) => `<span class="stars" role="img" aria-label="${n} de 3 estrellas">${[1, 2, 3].map((i) => star(n >= i)).join('')}</span>`;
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
const COLORS = { fire: ['#FF5A1F', '#FFD76B', '#D9531E'], f: ['#FF7A70', '#FFD0A8', '#E0574F'], v: ['#7ED37F', '#3E9A5B', '#D8F2B0'], l: ['#B6D35A', '#E4E8A0', '#A9713B'], p: ['#6BC6F2', '#C9EEFF', '#3B82B0'], n: ['#FFD76B', '#F2A03D', '#E8F06A'], red: ['#FF3B4E', '#FFB0B8', '#B01230'] };

// o: { dragon: svg, rivals: [{ id, name, art, dead, stars, open }], at, powers: [ids], hints, left(), onServe(), onEnd({ id, win, stars }) → { rivals, opened }, onClose() }
export function openCourt(o) {
  const el = document.createElement('dialog'); el.className = 'court'; el.setAttribute('aria-label', 'La pista del dragón');
  el.innerHTML = `<div class="hud"><div class="tug" id="c-tug" role="img"><i></i></div><b class="num" id="c-time"></b><button class="close" id="c-close" aria-label="Salir de la pista"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="field"><canvas aria-label="Pista de juego: mueve la pala con el dedo o con las flechas"></canvas><div class="over" id="c-over"></div></div>`;
  document.body.append(el); el.showModal();
  const $ = (s) => el.querySelector(s), cv = $('canvas'), c = cv.getContext('2d'), over = $('#c-over'), pics = new Map(), dragon = picture(o.dragon);
  let rivals = o.rivals, at = o.at, power = o.powers.at(-1), look = power, g, k = 1, raf = 0, last = 0, parts = [], pops = [], trail = [], cracks = [], shake = 0, slow = 0, hold = 0, state = 'start', keys = 0, served = false, hud = '', talk = null, knock = 0, hints = o.hints, squash = 0;
  const pic = (id, dead) => { const key = id + (dead ? 'x' : ''); if (!pics.has(key)) { const r = rivals.find((x) => x.id === id), i = picture(dead ? r.dead : r.art); i.onload = () => { if (state !== 'play') draw(); }; pics.set(key, i); } return pics.get(key); };

  function fit(h) {
    const box = $('.field').getBoundingClientRect(); h ??= Math.max(430, Math.min(700, D.W * box.height / box.width)); k = Math.min(box.width / D.W, box.height / h);
    const d = Math.min(2, devicePixelRatio || 1); cv.width = D.W * k * d; cv.height = h * k * d; cv.style.width = `${D.W * k}px`; cv.style.height = `${h * k}px`; c.setTransform(k * d, 0, 0, k * d, 0, 0); return h;
  }
  function panel(html) { over.innerHTML = html; over.hidden = !html; }
  function begin() {
    const r = rivals[at], info = D.RIVALS.find((x) => x.id === r.id); g = D.newDuel({ h: fit(), rival: r.id, power }); served = false; parts = []; pops = []; trail = []; cracks = []; talk = null; knock = 0; state = 'start'; pic(r.id, true);
    const p = D.POWERS.find((x) => x.id === look), has = o.powers.includes(look);
    panel(`<div class="versus"><button class="round" data-c="prev" aria-label="Rival anterior" ${at ? '' : 'disabled'}>‹</button><div><h2>${r.name}</h2>${r.open ? starRow(r.stars) : '<span class="small">Gana al anterior para retarle</span>'}</div><button class="round" data-c="next" aria-label="Rival siguiente" ${at < rivals.length - 1 ? '' : 'disabled'}>›</button></div>
      <p>${info.say}</p><div class="powers" role="group" aria-label="Golpe especial">${D.POWERS.map((x) => `<button data-c="power" data-n="${x.id}" class="${o.powers.includes(x.id) ? '' : 'locked'}" aria-pressed="${look === x.id}" aria-label="${x.name}${o.powers.includes(x.id) ? '' : ', sin preparar'}">${icon(x.id)}</button>`).join('')}</div>
      <p class="small"><b>${p.name}.</b> ${has ? p.say : `Lo prepara ${p.from.toLowerCase()} de hoy o de ayer.`}</p>
      ${hints ? '<p class="small how">Dos voleas cargan la pala. Entonces deja pasar la bola y pégale al salir del cristal.</p>' : ''}<button class="btn wide" data-c="serve" ${r.open ? '' : 'disabled'}>Sacar con ${D.POWERS.find((x) => x.id === power).name}</button>`); draw();
  }
  function launch() {
    if (!served) { served = true; o.onServe(); }
    g.power = power; panel(''); say(pick(['¿Listo para perder?', 'A ver esa pala', 'Saca, saca'])); run();
  }
  function run() { panel(''); state = 'play'; last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
  function pause() { if (state !== 'play') return; state = 'pause'; panel('<h2>En pausa</h2><button class="btn wide" data-c="resume">Seguir</button><button class="btn quiet wide" data-c="close">Salir</button>'); }
  function finish() {
    state = 'end'; const n = D.stars(g), me = rivals[at], r = o.onEnd({ id: me.id, win: g.win, stars: n }), left = o.left(); rivals = r.rivals; if (g.win) hints = false;
    const goals = [['Ganar el duelo', g.win], [`3 golpes especiales (${Math.min(3, g.glass)} de 3)`, g.glass >= 3], ['No ir nunca por debajo', g.low >= 0]], next = r.opened;
    panel(`<h2>${g.win ? '¡Contra el cristal!' : 'Se lleva el duelo'}</h2><p class="bigstars">${starRow(n)}</p><p>${g.win ? `${me.name} se despega como puede.` : pick(LOST)}</p>${g.win ? `<ul class="goals">${goals.map(([t, ok]) => `<li class="${ok ? 'on' : ''}">${star(ok)}${t}</li>`).join('')}</ul>` : ''}${next ? `<p><b>Siguiente rival: ${rivals[at + 1].name}</b></p>` : ''}
      ${left ? `<button class="btn wide" data-c="${next ? 'forward' : 'again'}">${next ? 'Al siguiente' : g.win ? 'Otra partida' : 'Revancha'}${left > 50 ? '' : ` (${left === 1 ? 'queda 1' : `quedan ${left}`})`}</button>` : '<p class="small">La pista se abre otra vez cuando apuntes la próxima comida.</p>'}<button class="btn ${left ? 'quiet' : ''} wide" data-c="close">Volver</button>`);
  }
  function loop(t) {
    raf = 0; if (!el.isConnected) return;
    const real = Math.min(0.034, Math.max(0, (t - last) / 1000)); last = t; hold = Math.max(0, hold - real); slow = Math.max(0, slow - real); const dt = hold ? 0 : slow ? real * 0.3 : real;
    if (state === 'play') { if (keys) D.move(g, g.pad.x + keys * 430 * real); if (dt) D.step(g, dt).forEach(react); if (g.state === 'over' && !knock) knock = 0.001; }
    if (knock) { knock += real; if (knock > (calm() ? 0.4 : 1.5) && state === 'play') finish(); }
    for (const p of parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter((p) => p.life > 0);
    for (const p of pops) { p.life -= real; p.y -= 26 * real; } pops = pops.filter((p) => p.life > 0); shake = Math.max(0, shake - real * 24); squash = Math.max(0, squash - real * 5); if (talk) { talk.life -= real; if (talk.life <= 0) talk = null; }
    draw(); if (state === 'play' || parts.length || pops.length) raf = requestAnimationFrame(loop);
  }
  const burst = (x, y, n, col, grav = 420) => { if (!calm()) for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 190; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: grav, s: 2 + Math.random() * 4, c: col[i % col.length], life: 0.3 + Math.random() * 0.5 }); } };
  const pop = (t, x, y, big, life = big ? 1.1 : 0.8) => pops.push({ t, x: Math.max(70, Math.min(D.W - 70, x)), y, big, life });
  const say = (t) => { talk = { t, life: 1.7 }; };
  const crack = (x, y) => { cracks.push({ x, y, r: Array.from({ length: 7 }, (_, i) => [i * 0.9 + Math.random() * 0.6, 14 + Math.random() * 26]) }); if (cracks.length > 4) cracks.shift(); };
  function react(e) {
    const pw = D.POWERS.find((x) => x.id === g.power);
    if (e.k === 'hit') { burst(e.x, e.y, 6, COLORS.n); if (e.ready) { burst(g.pad.x, D.lineY(g), 14, COLORS[g.power]); pop('¡Cargada!', D.W / 2, g.h * 0.6, 1); } else if (e.wall && hints) pop('Aún sin carga', e.x, e.y - 20); else if (hints && g.charge === 1) pop('1 de 2', e.x, e.y - 20); }
    if (e.k === 'power') { burst(e.x, e.y, 34, COLORS[g.power], g.power === 'l' ? -60 : 420); pop(`¡${pw.name}!`, D.W / 2, g.h * 0.55, 1); if (!calm()) { shake = 8; hold = 0.07; slow = 0.22; } trail = []; }
    if (e.k === 'back') { squash = 1; burst(e.x, e.y, e.burnt ? 22 : 5, e.burnt ? COLORS.fire : COLORS[e.kind]); if (e.burnt) say('¡Quema, quema!'); else if (e.kind === 'red' && hints) pop('¡Roja! Voléala', D.W / 2, g.h * 0.5, 1); trail = []; }
    if (e.k === 'wall') { burst(e.x, e.y, 8, ['#CFF3F5', '#8FD3D8']); }
    if (e.k === 'splash') burst(e.x, e.y, 14, ['#E58BA8', '#F7C6D5']);
    if (e.k === 'trick') { const t = TALK[g.foe.id].trick; if (t) say(t); }
    if (e.k === 'point') {
      const mine = e.who > 0; trail = []; burst(e.x, e.y, mine ? 40 : 14, mine ? COLORS[e.n > 1 ? g.power : 'n'] : COLORS.red); if (e.how === 'glass') crack(e.x, e.y); if (!calm()) { shake = mine ? 10 : 6; hold = 0.09; }
      pop(mine ? (e.n > 1 ? '¡Al cristal! Empujón doble' : '¡Punto!') : e.how === 'glass' ? 'Roja al cristal' : 'Se te escapa', D.W / 2, g.h * 0.52, 1); say(pick(TALK[g.foe.id][mine ? 'down' : 'up']));
    }
    if (e.k === 'gold') pop('Punto de oro', D.W / 2, g.h * 0.44, 1, 1.6);
    if (e.k === 'over') { const x = e.win ? g.foe.x : g.pad.x; crack(x, e.win ? 30 : D.glassY(g) - 10); burst(x, e.win ? 40 : D.glassY(g), 60, e.win ? COLORS[g.power] : COLORS.red); if (!calm()) { shake = 16; slow = 0.6; } }
  }
  const circle = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function text(t, x, y, font, col = '#FFD76B') { c.font = font; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#0C2427'; c.lineWidth = 5; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  function draw() {
    const H = g.h, p = g.pad, b = g.ball, f = g.foe, Y = D.lineY(g), GY = D.glassY(g), full = g.charge >= D.CHARGE, live = g.state === 'live', col = COLORS[b.kind === 'power' ? g.power : b.kind], pulse = calm() ? 0.6 : 0.5 + Math.sin(g.clock * 9) * 0.3;
    c.save(); if (shake) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    c.fillStyle = '#0C2A2E'; c.fillRect(-20, -20, D.W + 40, H + 40); c.fillStyle = '#1E5F66'; c.fillRect(0, D.TOP, D.W, GY - D.TOP);
    const net = H * 0.47 - g.push * 14; c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(0, net, D.W, GY - net); // cada punto gana pista
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.beginPath(); for (const y of [D.TOP + 70, GY - 74]) { c.moveTo(0, y); c.lineTo(D.W, y); } c.moveTo(D.W / 2, D.TOP + 70); c.lineTo(D.W / 2, GY - 74); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, net); c.lineTo(D.W, net); c.stroke(); c.lineWidth = 1; c.beginPath(); for (let x = 6; x < D.W; x += 12) { c.moveTo(x, net); c.lineTo(x, net + 9); } c.stroke();
    if (g.puddle) { c.fillStyle = '#E58BA8'; c.beginPath(); c.ellipse(g.puddle.x, g.puddle.y, g.puddle.r + 4, g.puddle.r / 2 + 2, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(g.puddle.x - 9, g.puddle.y - 4, 10, 3, 0, 0, 7); c.fill(); }
    // cristales
    c.fillStyle = '#8FD3D8'; c.globalAlpha = 0.5; c.fillRect(0, D.TOP - 8, D.W, 8); c.globalAlpha = 1; c.fillStyle = full ? COLORS[g.power][0] : '#8FD3D8'; c.globalAlpha = full ? pulse + 0.2 : 0.5; c.fillRect(0, GY, D.W, 8); if (full) { c.globalAlpha = pulse * 0.35; c.fillRect(0, GY - 34, D.W, 34); } c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; for (const q of cracks) { c.beginPath(); for (const [a, r] of q.r) { c.moveTo(q.x, q.y); c.lineTo(q.x + Math.cos(a) * r * 0.5 + 3, q.y + Math.sin(a) * r * 0.5); c.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } c.stroke(); }

    // la bestia
    const lost = g.state === 'over' && g.win, im = pic(f.id, lost || f.stun > 0 && b.kind !== 'power'), z = lost ? Math.min(1, knock * 3) : 0;
    if (state !== 'start' && im.complete && im.naturalWidth) { c.save(); c.translate(f.x, f.y - 38 - z * (f.y - 66)); if (lost && !calm()) c.rotate(Math.sin(knock * 14) * 0.25 * Math.max(0, 1.4 - knock)); const q = squash * 0.12; c.globalAlpha = f.trick === 'blink' && f.puff && g.clock - f.puff < 0.3 ? 0.4 : 1; c.scale(1 + q + z * 0.25, 1 - q - z * 0.2); c.drawImage(im, -42, -42, 84, 84); c.restore(); }
    if (state !== 'start' && !lost) { c.fillStyle = f.stun ? '#7A8A8C' : '#D9BE8C'; rr(f.x - f.w / 2, f.y - 8, f.w, 11, 6); c.fill(); if (f.stun && g.power === 'v') { c.strokeStyle = '#3E9A5B'; c.lineWidth = 4; c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(f.x + i * 16 - 6, f.y + 9); c.quadraticCurveTo(f.x + i * 16 + 10, f.y - 6, f.x + i * 16 - 2, f.y - 24); } c.stroke(); } }
    // el dragón y su pala
    if (dragon.complete) c.drawImage(dragon, p.x - 38, Y + 8, 76, 76);
    c.fillStyle = full ? COLORS[g.power][0] : '#E9A93A'; rr(p.x - p.w / 2, Y, p.w, 14, 7); c.fill(); c.fillStyle = full ? '#fff' : '#7A4A10'; for (let i = -3; i <= 3; i++) circle(p.x + i * 11, Y + 7, 2.2, c.fillStyle);
    for (let i = 0; i < D.CHARGE; i++) circle(p.x + (i ? 1 : -1) * (p.w / 2 - 6), Y + 24, 4.5, i < g.charge ? COLORS[g.power][0] : 'rgba(0,0,0,.45)');

    for (const q of g.cookies) { circle(q.x, q.y, 8, '#C98B45'); circle(q.x - 2, q.y - 2, 1.8, '#5B3415'); circle(q.x + 3, q.y + 2, 1.8, '#5B3415'); }
    const dim = g.dark ? 0.3 : 1; if (state === 'play' && !hold) { trail.push([b.x, b.y]); if (trail.length > (b.kind === 'power' ? 18 : 9)) trail.shift(); }
    trail.forEach(([x, y], i) => { const a = i / trail.length; c.globalAlpha = a * 0.5 * dim; circle(x, y, D.R * (0.3 + a * (b.kind === 'power' ? 1.3 : 0.6)), col[i % 2]); }); c.globalAlpha = 1;
    const ball = (q) => { circle(q.x, q.y, D.R, col[0]); circle(q.x - 2, q.y - 2, D.R * 0.45, col[1]); };
    if (g.state !== 'over') { g.extra.forEach(ball); if (b.kind === 'red') { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? D.R + 1 : D.R + 6, a = i * Math.PI / 8 + g.clock * 5; c.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); } c.fill(); } ball(b); }
    if (f.trick === 'fog' && state !== 'start') { const m = c.createLinearGradient(0, H * 0.34, 0, H * 0.6); m.addColorStop(0, 'rgba(190,210,225,0)'); m.addColorStop(0.35, 'rgba(190,210,225,.97)'); m.addColorStop(0.65, 'rgba(190,210,225,.97)'); m.addColorStop(1, 'rgba(190,210,225,0)'); c.fillStyle = m; c.fillRect(0, H * 0.34, D.W, H * 0.26); }
    if (g.dark) { const a = Math.min(1, g.dark * 2, (4.5 - g.dark) * 3); const m = c.createRadialGradient(p.x, Y, 60, p.x, Y, 230); m.addColorStop(0, 'rgba(4,14,18,0)'); m.addColorStop(1, `rgba(4,14,18,${0.93 * a})`); c.fillStyle = m; c.fillRect(-20, -20, D.W + 40, H + 40); for (const s of [-13, 13]) circle(f.x + s, f.y - 42, 6, '#FFE08A'); if (live) { c.globalAlpha = 0.35; circle(b.x, b.y, D.R, col[0]); c.globalAlpha = 1; } }
    for (const q of parts) { c.globalAlpha = Math.min(1, q.life * 3); c.fillStyle = q.c; c.fillRect(q.x, q.y, q.s, q.s); } c.globalAlpha = 1;
    if (state === 'play' && full && hints && live && b.vy > 0 && !b.wall && b.kind === 'n') text('Déjala pasar al cristal', D.W / 2, Y - 30, `800 17px ${ROUND}`, '#fff');
    for (const q of pops) { c.globalAlpha = Math.min(1, q.life * 3); text(q.t, q.x, q.y, q.big ? `600 30px ${FONT}` : `800 17px ${ROUND}`); } c.globalAlpha = 1;
    if (talk && state !== 'start') { c.font = `700 14px ${ROUND}`; const w = c.measureText(talk.t).width + 22, x = Math.max(w / 2 + 6, Math.min(D.W - w / 2 - 6, f.x)), y = f.y + 18; c.globalAlpha = Math.min(1, talk.life * 4); c.fillStyle = '#FFF6DC'; rr(x - w / 2, y, w, 27, 11); c.fill(); c.beginPath(); c.moveTo(f.x - 6, y + 1); c.lineTo(f.x, y - 8); c.lineTo(f.x + 6, y + 1); c.fill(); c.fillStyle = '#1E1712'; c.textAlign = 'center'; c.fillText(talk.t, x, y + 18); c.globalAlpha = 1; }
    c.restore();
    const s = Math.ceil(g.t), key = `${g.push}|${s}|${g.gold}`; if (key === hud) return; hud = key;
    $('#c-time').textContent = g.gold ? 'Oro' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('#c-tug').style.setProperty('--p', (g.push + D.GOAL) / (2 * D.GOAL)); $('#c-tug').setAttribute('aria-label', g.push > 0 ? `Ganas por ${g.push} de ${D.GOAL}` : g.push < 0 ? `Pierdes por ${-g.push} de ${D.GOAL}` : 'Igualados');
  }

  // El dedo puede estar en cualquier parte: la pala sigue el desplazamiento, sin taparla.
  let px = null; const field = $('.field');
  field.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; px = e.clientX; field.setPointerCapture(e.pointerId); });
  field.addEventListener('pointermove', (e) => { if (px == null) return; if (state === 'play') D.move(g, g.pad.x + (e.clientX - px) / k * 1.35); px = e.clientX; });
  for (const n of ['pointerup', 'pointercancel']) field.addEventListener(n, () => { px = null; });
  el.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') keys = -1; else if (e.key === 'ArrowRight') keys = 1; else return; e.preventDefault(); });
  el.addEventListener('keyup', (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) keys = 0; });
  el.addEventListener('touchmove', (e) => { if (!e.target.closest('.over')) e.preventDefault(); }, { passive: false });
  const hide = () => { if (document.hidden) pause(); }, resized = () => { if (state === 'start') g.h = fit(); else { pause(); fit(g.h); } draw(); };
  document.addEventListener('visibilitychange', hide); addEventListener('resize', resized);
  el.addEventListener('cancel', (e) => { e.preventDefault(); if (state === 'play') pause(); else el.close(); });
  el.addEventListener('close', () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', hide); removeEventListener('resize', resized); el.remove(); o.onClose(); });
  el.addEventListener('click', (e) => { // no pasa a la app: aquí mandan estos botones
    const b = e.target.closest('button'); if (!b) return; const go = (n) => { at = n; begin(); (over.querySelector(`[data-c=${b.dataset.c}]:not(:disabled)`) || over.querySelector('.round:not(:disabled)'))?.focus(); };
    if (b.id === 'c-close') return state === 'play' ? pause() : el.close();
    ({ serve: launch, resume: run, again: begin, forward: () => { at++; begin(); }, prev: () => go(at - 1), next: () => go(at + 1), power: () => { look = b.dataset.n; if (o.powers.includes(look)) power = look; begin(); over.querySelector(`[data-n=${look}]`).focus(); }, close: () => el.close() })[b.dataset.c]?.();
  });
  begin();
}
