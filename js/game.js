// «La pista del dragón»: dibujo, dedo y pantallas. Las reglas están en court.js.
import * as C from './court.js';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, FONT = '"Grenze Gotisch", Georgia, serif', ROUND = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const picture = (svg) => { const i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" '))}`; return i; };
const num = (n) => new Intl.NumberFormat('es-ES', { useGrouping: 'always' }).format(n);

// o: { dragon, foe, foeDead: svg, foeName, best, left(): partidas listas, onServe(), onEnd(puntos) → { best, record } , onClose() }
export function openCourt(o) {
  const el = document.createElement('dialog'); el.className = 'court'; el.setAttribute('aria-label', 'La pista del dragón');
  el.innerHTML = `<div class="hud"><div><b class="num" id="c-score">0</b><span id="c-mult"></span></div><div class="balls" id="c-balls" role="img"></div><b class="num" id="c-time"></b><button class="close" id="c-close" aria-label="Salir de la pista"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="field"><canvas aria-label="Pista de juego: mueve la pala con el dedo o con las flechas"></canvas><div class="over" id="c-over"></div></div>`;
  document.body.append(el); el.showModal();
  const $ = (s) => el.querySelector(s), cv = $('canvas'), c = cv.getContext('2d'), over = $('#c-over'), img = { dragon: picture(o.dragon), foe: picture(o.foe), hurt: picture(o.foeDead) };
  let g, k = 1, raf = 0, last = 0, parts = [], pops = [], trail = [], shake = 0, state = 'start', keys = 0, served = false, hud = '';

  function size() {
    const box = $('.field').getBoundingClientRect(), h = Math.max(430, Math.min(700, C.W * box.height / box.width)); k = Math.min(box.width / C.W, box.height / h);
    const d = Math.min(2, devicePixelRatio || 1); cv.width = C.W * k * d; cv.height = h * k * d; cv.style.width = `${C.W * k}px`; cv.style.height = `${h * k}px`; c.setTransform(k * d, 0, 0, k * d, 0, 0); return h;
  }
  function panel(html) { over.innerHTML = html; over.hidden = !html; }
  function begin() {
    g = C.newGame(size()); served = false; parts = []; pops = []; trail = []; state = 'start';
    panel(`<h2>La pista del dragón</h2><p>Desliza el dedo para mover la pala. Rompe el muro y dale a ${o.foeName}.</p><p>${C.FIRE_AT} golpes seguidos encienden la bola.</p><button class="btn wide" data-c="serve">Sacar</button><p class="small">Mejor mientras se hace la comida o de postre: al comer, el plato merece tu atención.</p>`); draw();
  }
  function launch() {
    if (!served) { served = true; o.onServe(); }
    panel(''); state = 'play'; C.serve(g); last = performance.now(); if (!raf) raf = requestAnimationFrame(loop);
  }
  function pause() { if (state !== 'play') return; state = 'pause'; panel('<h2>En pausa</h2><button class="btn wide" data-c="resume">Seguir</button><button class="btn quiet wide" data-c="close">Salir</button>'); }
  function resume() { panel(''); state = 'play'; last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
  function finish() {
    state = 'end'; const r = o.onEnd(g.score), n = o.left();
    panel(`<h2>${r.record ? 'Récord nuevo' : 'Fin del partido'}</h2><p class="big num">${num(g.score)}</p><p>${r.record ? 'El dragón ya lo está contando.' : `Tu récord: ${num(r.best)}`}</p><p class="small">Mejor peloteo: ${g.best} ${g.best === 1 ? 'golpe' : 'golpes'}. Ronda ${g.round}.</p>
      ${n ? `<button class="btn wide" data-c="again">Otra partida${n > 50 ? '' : ` (${n === 1 ? 'queda 1' : `quedan ${n}`})`}</button>` : '<p>La pista se abre otra vez cuando apuntes la próxima comida.</p>'}<button class="btn ${n ? 'quiet' : ''} wide" data-c="close">Volver a Cumbre</button>`);
  }
  function loop(t) {
    raf = 0; if (!el.isConnected) return;
    const dt = Math.min(0.034, Math.max(0, (t - last) / 1000)); last = t;
    if (state === 'play') { if (keys) C.move(g, g.pad.x + keys * 430 * dt); C.step(g, dt).forEach(react); }
    for (const p of parts) { p.life -= dt; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter((p) => p.life > 0);
    for (const p of pops) { p.life -= dt; p.y -= 34 * dt; } pops = pops.filter((p) => p.life > 0); shake = Math.max(0, shake - dt * 22);
    draw(); if (state === 'play' || parts.length || pops.length) raf = requestAnimationFrame(loop);
  }
  const burst = (x, y, n, col) => { if (!calm()) for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 170; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, s: 2 + Math.random() * 4, c: col[i % col.length], life: 0.3 + Math.random() * 0.45 }); } };
  const HOT = ['#FFD76B', '#F2A03D', '#D9531E'], STONE = ['#E6D3AE', '#B99C6B', '#8A6A43'];
  function react(e) {
    if (e.k === 'pad') { burst(e.x, e.y, e.fire ? 22 : 5, HOT); if (e.fire) pops.push({ x: C.W / 2, y: g.h * 0.55, t: '¡Bola de fuego!', life: 1, big: 1 }); }
    if (e.k === 'brick') { burst(e.x, e.y, 9, STONE); pops.push({ x: e.x, y: e.y, t: `+${e.pts}`, life: 0.6 }); }
    if (e.k === 'foe') { burst(e.x, e.y, 18, HOT); pops.push({ x: e.x, y: e.y + 14, t: `+${e.pts}`, life: 0.8 }); if (!calm()) shake = 5; }
    if (e.k === 'round') pops.push({ x: C.W / 2, y: g.h * 0.5, t: `¡Muro roto! Ronda ${g.round}`, life: 1.3, big: 1 });
    if (e.k === 'miss') { trail = []; if (!calm()) shake = 7; if (!g.over) { state = 'serve'; panel(`<p>${g.balls === 1 ? 'Última bola' : `Te quedan ${g.balls} bolas`}</p><button class="btn wide" data-c="serve">Sacar</button>`); } }
    if (e.k === 'over') finish();
  }
  function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function draw() {
    const H = g.h, p = g.pad, b = g.ball, f = g.foe; c.save(); if (shake) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    c.fillStyle = '#12363B'; c.fillRect(-10, -10, C.W + 20, H + 20);
    c.fillStyle = '#1E5F66'; c.fillRect(6, 6, C.W - 12, H - 12); // pista
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.strokeRect(6, 6, C.W - 12, H - 12); c.beginPath(); c.moveTo(6, H * 0.52); c.lineTo(C.W - 6, H * 0.52); c.moveTo(C.W / 2, H * 0.52); c.lineTo(C.W / 2, H - 6); c.stroke();
    if (img.foe.complete) c.drawImage(f.hurt ? img.hurt : img.foe, f.x - 44, f.y - 46, 88, 88);
    for (const q of g.bricks) {
      c.fillStyle = q.max > 1 ? (q.hp > 1 ? '#8C5A2E' : '#B98A56') : '#D9BE8C'; rr(q.x, q.y, q.w, q.h, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(q.x + 4, q.y + 3, q.w - 8, 3);
      if (q.hp < q.max) { c.strokeStyle = '#4A2E16'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(q.x + 20, q.y); c.lineTo(q.x + 27, q.y + 9); c.lineTo(q.x + 22, q.y + 13); c.lineTo(q.x + 30, q.y + q.h); c.stroke(); }
    }
    if (img.dragon.complete) c.drawImage(img.dragon, p.x - 42, p.y + 6, 84, 84);
    c.fillStyle = '#E9A93A'; rr(p.x - p.w / 2, p.y, p.w, 14, 7); c.fill(); c.fillStyle = '#7A4A10'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc(p.x + i * 11, p.y + 7, 2.2, 0, 7); c.fill(); }
    if (g.live) { trail.push([b.x, b.y]); if (trail.length > (b.fire ? 16 : 9)) trail.shift(); if (!b.fire && trail.length > 9) trail.shift(); }
    trail.forEach(([x, y], i) => { const a = i / trail.length; c.globalAlpha = a * 0.5; c.fillStyle = b.fire ? '#FF6A2B' : '#F2C35B'; c.beginPath(); c.arc(x, y, C.R * (0.3 + a * (b.fire ? 1.1 : 0.6)), 0, 7); c.fill(); }); c.globalAlpha = 1;
    c.fillStyle = b.fire ? '#FF5A1F' : '#E8F06A'; c.beginPath(); c.arc(b.x, b.y, C.R, 0, 7); c.fill(); c.fillStyle = b.fire ? '#FFE08A' : '#fff'; c.beginPath(); c.arc(b.x - 2, b.y - 2, C.R * 0.45, 0, 7); c.fill();
    for (const q of parts) { c.globalAlpha = Math.min(1, q.life * 3); c.fillStyle = q.c; c.fillRect(q.x, q.y, q.s, q.s); }
    c.textAlign = 'center'; c.lineJoin = 'round'; for (const q of pops) { c.globalAlpha = Math.min(1, q.life * 3); c.font = q.big ? `600 30px ${FONT}` : `800 17px ${ROUND}`; c.strokeStyle = '#0C2427'; c.lineWidth = 5; c.strokeText(q.t, q.x, q.y); c.fillStyle = '#FFD76B'; c.fillText(q.t, q.x, q.y); }
    c.restore(); c.globalAlpha = 1;
    const s = Math.ceil(g.t), x = `${g.score}|${C.multiplier(g)}|${g.balls}|${s}`; if (x === hud) return; hud = x;
    $('#c-score').textContent = num(g.score); $('#c-mult').textContent = C.multiplier(g) > 1 ? `x${C.multiplier(g)}` : ''; $('#c-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('#c-balls').innerHTML = Array.from({ length: C.BALLS }, (_, i) => `<i class="${i < g.balls ? 'on' : ''}"></i>`).join(''); $('#c-balls').setAttribute('aria-label', `Bolas: ${g.balls}`);
  }

  // El dedo puede estar en cualquier parte: la pala sigue el desplazamiento, sin taparla.
  let px = null; const field = $('.field');
  field.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; px = e.clientX; field.setPointerCapture(e.pointerId); });
  field.addEventListener('pointermove', (e) => { if (px == null) return; C.move(g, g.pad.x + (e.clientX - px) / k * 1.35); px = e.clientX; if (state !== 'play') draw(); });
  for (const n of ['pointerup', 'pointercancel']) field.addEventListener(n, () => { px = null; });
  el.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') keys = -1; else if (e.key === 'ArrowRight') keys = 1; else return; e.preventDefault(); });
  el.addEventListener('keyup', (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) keys = 0; });
  el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  const hide = () => { if (document.hidden) pause(); }, resized = () => { if (state === 'start') g = C.newGame(size()); else { pause(); const h = g.h, box = field.getBoundingClientRect(); k = Math.min(box.width / C.W, box.height / h); const d = Math.min(2, devicePixelRatio || 1); cv.width = C.W * k * d; cv.height = h * k * d; cv.style.width = `${C.W * k}px`; cv.style.height = `${h * k}px`; c.setTransform(k * d, 0, 0, k * d, 0, 0); } draw(); };
  document.addEventListener('visibilitychange', hide); addEventListener('resize', resized);
  el.addEventListener('cancel', (e) => { e.preventDefault(); if (state === 'play') pause(); else el.close(); });
  el.addEventListener('close', () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', hide); removeEventListener('resize', resized); if (served && state !== 'end') o.onEnd(g.score); el.remove(); o.onClose(); });
  el.addEventListener('click', (e) => { // no pasa a la app: aquí mandan estos botones
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'c-close') return state === 'play' ? pause() : el.close();
    ({ serve: launch, resume, again: begin, close: () => el.close() })[b.dataset.c]?.();
  });
  for (const i of Object.values(img)) i.onload = () => { if (state !== 'play') draw(); };
  begin();
}
