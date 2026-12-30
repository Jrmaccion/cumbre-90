// Efectos visuales: partículas, fuego y puntos flotantes. Todo se apaga si el sistema pide menos movimiento.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FIRE = ['#FFD76B', '#F2A03D', '#E8703A', '#D9531E'], PARTY = ['#E9A93A', '#D9531E', '#5CC79D', '#8FB7D9', '#C96A8A', '#FFD76B'];
let cv = null, ps = [], raf = 0, last = 0;

function layer(el) { // por encima de la hoja abierta
  el.style.cssText += ';position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;border:0;padding:0;background:none;pointer-events:none;overflow:visible;z-index:99';
  el.setAttribute('aria-hidden', 'true'); document.body.append(el);
  if (el.showPopover) { el.popover = 'manual'; el.showPopover(); }
  return el;
}
function stage() {
  if (cv) return;
  cv = layer(document.createElement('canvas')); const k = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * k; cv.height = innerHeight * k; cv.style.width = `${innerWidth}px`; cv.style.height = `${innerHeight}px`; cv.getContext('2d').scale(k, k);
}
function tick(t) {
  const dt = Math.min(0.04, (t - last) / 1000 || 0.016), c = cv.getContext('2d'); last = t;
  c.clearRect(0, 0, innerWidth, innerHeight);
  ps = ps.filter((p) => (p.life -= dt) > 0);
  for (const p of ps) {
    if (p.wait > 0) { p.wait -= dt; p.life += dt; continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    c.globalAlpha = Math.min(1, p.life * 2.5); c.fillStyle = p.c; c.save(); c.translate(p.x, p.y); c.rotate(p.r);
    if (p.dot) { c.beginPath(); c.arc(0, 0, p.s * Math.min(1, p.life * 1.6), 0, 7); c.fill(); } else c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.62);
    c.restore();
  }
  if (ps.length) raf = requestAnimationFrame(tick); else { cv.remove(); cv = null; raf = 0; }
}
function add(list) { if (calm()) return; stage(); ps.push(...list); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
const rnd = (a, b) => a + Math.random() * (b - a), one = (a) => a[Math.floor(Math.random() * a.length)];
const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

export function confetti() {
  add(Array.from({ length: 110 }, (_, i) => { const left = i % 2; return { x: left ? -8 : innerWidth + 8, y: innerHeight * 0.62, vx: (left ? 1 : -1) * rnd(90, 430), vy: -rnd(330, 800), g: 850, r: rnd(0, 6), vr: rnd(-9, 9), s: rnd(7, 13), c: one(PARTY), life: rnd(1.5, 2.6) }; }));
}
export function embers(el, n = 34) {
  const [x, y] = mid(el);
  add(Array.from({ length: n }, () => { const a = rnd(0, 6.28), v = rnd(60, 250); return { dot: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 180, r: 0, vr: 0, s: rnd(3, 8), c: one(FIRE), life: rnd(0.5, 1.1) }; }));
}
// Llamarada del dragón a la bestia.
export function fire(from, to) {
  if (calm()) return;
  const [x, y] = mid(from), [tx, ty] = mid(to), T = 0.5;
  add(Array.from({ length: 46 }, (_, i) => ({ dot: 1, x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: (tx - x + rnd(-26, 26)) / T, vy: (ty - y + rnd(-26, 26)) / T, g: 0, r: 0, vr: 0, s: rnd(4, 11), c: one(FIRE), life: T, wait: i * 0.009 })));
  setTimeout(() => { if (!to.isConnected) return; embers(to, 22); to.classList.add('hit'); setTimeout(() => to.classList.remove('hit'), 700); }, 620);
}
export function float(text) {
  if (calm()) return;
  const d = layer(document.createElement('div')); d.innerHTML = `<b class="xpfloat">${text}</b>`; setTimeout(() => d.remove(), 1500);
}
export function trick(el) {
  if (calm()) return;
  const k = one(['t-jump', 't-spin', 't-wobble']); el.classList.remove('t-jump', 't-spin', 't-wobble'); void el.offsetWidth; el.classList.add(k);
  setTimeout(() => el.isConnected && embers(el, 26), 260);
}
