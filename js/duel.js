// Reglas del duelo de pádel. Sin DOM ni reloj propio, para poder probarlo.
// La red es una cuerda de la que tiran los dos: cada punto empuja a la bestia hacia su cristal o hacia ti.
// Dos voleas cargan la pala. Cargada, deja pasar la bola y pégale al salir del cristal: golpe especial.
// Bola roja: rompe el cristal, así que hay que volearla.
export const W = 360, R = 8, TIME = 150, GOAL = 4, TOP = 16, CHARGE = 2;
export const lineY = (g) => g.h - 122, glassY = (g) => g.h - 20, foeY = (push) => 128 - push * 20;

// v: rapidez, pow: pegada, w: ancho de su pala, red: frecuencia de bolas rojas, err: puntería, trick: su manía
export const RIVALS = [
  { id: 'golem', v: 165, pow: 0.92, w: 88, red: 0.1, err: 30, trick: 'nap', say: 'Se queda dormido a mitad de partido.' },
  { id: 'fog', v: 190, pow: 1.0, w: 82, red: 0.16, err: 30, trick: 'fog', say: 'Tapa el centro de la pista con niebla.' },
  { id: 'goblin', v: 222, pow: 1.08, w: 74, red: 0.2, err: 28, trick: 'cookies', say: 'Lanza galletas para despistarte.' },
  { id: 'troll', v: 228, pow: 1.12, w: 86, red: 0.22, err: 26, trick: 'yawn', say: 'Sus bolas bostezan y luego aceleran.' },
  { id: 'slime', v: 228, pow: 1.12, w: 82, red: 0.2, err: 25, trick: 'puddle', say: 'Deja un charco donde la bola bota raro.' },
  { id: 'owl', v: 262, pow: 1.26, w: 78, red: 0.26, err: 24, trick: 'dark', say: 'Apaga las luces cuando le conviene.' },
  { id: 'wolf', v: 285, pow: 1.36, w: 76, red: 0.4, err: 22, trick: 'rush', say: 'Corre mucho y abusa de las bolas rojas.' },
  { id: 'doubt', v: 250, pow: 1.36, w: 78, red: 0.3, err: 20, trick: 'blink', say: 'Aparece donde no estaba.' },
];
// Golpes especiales: salen del cristal y dependen de lo que hayas comido.
export const POWERS = [
  { id: 'fire', from: 'Cualquier comida', name: 'Llamarada', say: 'Quema: si la bestia la toca, se queda aturdida.' },
  { id: 'f', from: 'Fruta', name: 'Macedonia', say: 'La bola se parte en tres.' },
  { id: 'v', from: 'Verdura', name: 'Enredadera', say: 'Ata los pies a la bestia un momento.' },
  { id: 'l', from: 'Legumbre', name: 'Turbogás', say: 'Propulsión natural. No preguntes.' },
  { id: 'p', from: 'Pescado', name: 'Anguila', say: 'La bola nada en zigzag y nadie sabe adónde va.' },
];

export function newDuel({ h = 600, rival = 'golem', power = 'fire', rnd = Math.random } = {}) {
  const cfg = RIVALS.find((x) => x.id === rival) || RIVALS[0];
  return { h, rnd, power, t: TIME, push: 0, low: 0, glass: 0, charge: 0, best: 0, rally: 0, state: 'wait', wait: 1.6, clock: 0, win: null, gold: false,
    pad: { x: W / 2, w: 92 }, foe: { ...cfg, x: W / 2, y: foeY(0), aim: W / 2, stun: 0, cool: 5 }, ball: { x: W / 2, y: h - 140, vx: 0, vy: 0, kind: 'n', wall: false, age: 0 }, extra: [], cookies: [], puddle: null, nap: 0, dark: 0 };
}
export function move(g, x) { g.pad.x = Math.max(g.pad.w / 2, Math.min(W - g.pad.w / 2, x)); }
export const pace = (g) => Math.min(480, 330 + 7 * g.rally);
export function stars(g) { return g.win ? 1 + (g.glass >= 3) + (g.low >= 0) : 0; }

const fold = (x) => { const a = R, b = W - R, s = b - a, k = (((x - a) % (2 * s)) + 2 * s) % (2 * s); return a + (k > s ? 2 * s - k : k); };
function shoot(b, a, v, up) { b.vx = Math.sin(a) * v; b.vy = Math.cos(a) * v * (up ? -1 : 1); b.base = v; b.wall = false; b.age = 0; b.y0 = b.y; }

export function step(g, dt) {
  const ev = []; if (g.state === 'over') return ev;
  g.clock += dt; const f = g.foe, b = g.ball; f.stun = Math.max(0, f.stun - dt); g.nap = Math.max(0, g.nap - dt); g.dark = Math.max(0, g.dark - dt);
  f.y += (foeY(g.push) - f.y) * Math.min(1, dt * 7);
  if (g.state === 'wait') {
    b.x = g.pad.x; b.y = lineY(g) - R - 8; f.x += Math.max(-f.v * dt, Math.min(f.v * dt, W / 2 - f.x)); g.wait -= dt;
    if (g.wait <= 0) { g.state = 'live'; g.rally = 0; b.kind = 'n'; shoot(b, (g.rnd() - 0.5) * 0.9, pace(g), true); plan(g); ev.push({ k: 'serve', x: b.x, y: b.y }); }
    return ev;
  }
  g.t = Math.max(0, g.t - dt); tricks(g, dt, ev); chase(g, dt);
  const n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 4)); for (let i = 0; i < n && g.state === 'live'; i++) tick(g, dt / n, ev);
  return ev;
}
function plan(g) { const f = g.foe, b = g.ball, e = f.err + g.rally * 2.2 + (b.kind === 'power' ? 26 : 0) + (b.wave ? 34 : 0); f.off = (g.rnd() + g.rnd() - 1) * e * 1.6; }
function chase(g, dt) {
  const f = g.foe, b = g.ball; if (f.stun || g.nap) return;
  const mine = b.vy < 0 || b.wall && b.y < f.y; let to = W / 2 + (g.pad.x - W / 2) * -0.15;
  if (mine) {
    if (f.trick === 'blink' && !f.cool && b.vy < 0 && b.y - f.y < 90 && Math.abs(fold(b.x + b.vx * (f.y - b.y) / b.vy) - f.x) > f.w * 0.7) { f.x = Math.max(f.w / 2, Math.min(W - f.w / 2, fold(b.x + b.vx * (f.y - b.y) / b.vy))); f.cool = 11; f.puff = g.clock; return; }
    const d = b.vy < 0 && b.y > f.y ? b.y - f.y : b.vy < 0 ? b.y - TOP + f.y - TOP : f.y - b.y; to = fold(b.x + b.vx * Math.max(0, d) / Math.max(120, Math.abs(b.vy))) + f.off;
  }
  const s = f.v * (mine ? 1 : 0.5) * dt; f.x = Math.max(f.w / 2, Math.min(W - f.w / 2, f.x + Math.max(-s, Math.min(s, to - f.x))));
}
function tricks(g, dt, ev) {
  const f = g.foe; f.cool = Math.max(0, f.cool - dt); g.cookies.forEach((c) => { c.x = fold(c.x + c.vx * dt); c.y += c.vy * dt; }); g.cookies = g.cookies.filter((c) => c.y < g.h);
  if (f.cool) return;
  if (f.trick === 'nap') { g.nap = 1.5; f.cool = 9; ev.push({ k: 'trick', id: 'nap', x: f.x, y: f.y }); }
  if (f.trick === 'dark') { g.dark = 4.5; f.cool = 11; ev.push({ k: 'trick', id: 'dark', x: f.x, y: f.y }); }
  if (f.trick === 'puddle') { g.puddle = { x: 70 + g.rnd() * (W - 140), y: g.h * 0.55, r: 30 }; f.cool = 10; }
}
function tick(g, dt, ev) {
  const b = g.ball, f = g.foe, Y = lineY(g); b.age += dt;
  const k = b.lazy ? (b.age < 0.55 ? 0.55 : 1.5) : 1, wob = b.wave ? Math.cos(b.age * 15) * 330 : 0;
  b.x += (b.vx + wob) * dt * k; b.y += b.vy * dt * k;
  if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); } else if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
  if (g.puddle && b.vy > 0 && !b.splash && Math.hypot(b.x - g.puddle.x, (b.y - g.puddle.y) * 2) < g.puddle.r) { b.splash = true; b.vx = -b.vx + (g.rnd() - 0.5) * 90; ev.push({ k: 'splash', x: b.x, y: b.y }); }

  for (const e of g.extra) { e.x += e.vx * dt; e.y += e.vy * dt; if (e.x < R || e.x > W - R) { e.vx *= -1; e.x = Math.max(R, Math.min(W - R, e.x)); } if (e.y < f.y + R && e.y > f.y - 12 && Math.abs(e.x - f.x) < f.w / 2 + R) { e.gone = true; ev.push({ k: 'pop', x: e.x, y: e.y }); } else if (e.y < TOP) { e.gone = true; return point(g, 1, 2, ev, e, 'glass'); } }
  g.extra = g.extra.filter((e) => !e.gone);

  if (b.vy > 0 && !b.wall) { // viene hacia ti
    if (b.y + R >= Y && b.y < Y + 14 && Math.abs(b.x - g.pad.x) <= g.pad.w / 2 + R) return hit(g, false, ev);
    if (b.y + R >= glassY(g)) { if (b.kind === 'red') return point(g, -1, 1, ev, b, 'glass'); b.y = glassY(g) - R; b.vy = -Math.abs(b.vy) * 0.62; b.vx *= 0.55; b.wall = true; b.lazy = b.wave = false; ev.push({ k: 'wall', x: b.x, y: b.y }); }
  } else if (b.wall && b.vy < 0 && b.y > g.h / 2) { // ha salido de tu cristal
    if (b.y <= Y + 14 && Math.abs(b.x - g.pad.x) <= g.pad.w / 2 + R) return hit(g, true, ev);
    if (b.y < Y - 26) return point(g, -1, 1, ev, b, 'double');
  } else if (b.vy < 0) { // va hacia la bestia
    if (b.y - R <= f.y + 6 && b.y > f.y - 14 && Math.abs(b.x - f.x) <= f.w / 2 + R) return back(g, ev);
    if (b.y - R <= TOP) { if (b.kind === 'power') return point(g, 1, 2, ev, b, 'glass'); b.y = TOP + R; b.vy = Math.abs(b.vy) * 0.62; b.vx *= 0.55; b.wall = true; ev.push({ k: 'wall', x: b.x, y: b.y }); }
  } else { // ha salido del cristal de la bestia
    if (b.y >= f.y - 10 && b.y < f.y + 26 && Math.abs(b.x - f.x) <= f.w / 2 + R) return back(g, ev);
    if (b.y >= f.y + 26) return point(g, 1, 1, ev, b, 'double');
  }
}
function hit(g, wall, ev) {
  const special = wall && g.charge >= CHARGE, full = g.charge >= CHARGE; if (special) g.charge = 0; else if (!wall) g.charge = Math.min(CHARGE, g.charge + 1);
  const b = g.ball, f = g.foe, a = Math.max(-1, Math.min(1, (b.x - g.pad.x) / (g.pad.w / 2))) * 0.95; g.rally++; g.best = Math.max(g.best, g.rally); b.y = lineY(g) - R; b.splash = b.lazy = b.wave = false; b.kind = special ? 'power' : 'n';
  let v = pace(g);
  if (special) {
    g.glass++; v *= { fire: 1.35, f: 1.15, v: 1.2, l: 1.7, p: 1.15 }[g.power];
    if (g.power === 'f') g.extra = [-0.42, 0.42].map((d) => { const e = { x: b.x, y: b.y }; shoot(e, a + d, v, true); return e; });
    if (g.power === 'v') f.stun = 0.75; if (g.power === 'p') b.wave = true;
  }
  shoot(b, a, v, true); plan(g); ev.push({ k: special ? 'power' : 'hit', x: b.x, y: b.y, wall, ready: !special && !full && g.charge >= CHARGE });
}
function back(g, ev) {
  const b = g.ball, f = g.foe, burnt = b.kind === 'power' && g.power === 'fire', Y = lineY(g); g.rally++; g.extra = []; b.y = f.y + R + 8; b.wave = b.splash = false;
  const away = g.pad.x > W / 2 ? 40 + g.rnd() * 100 : W - 40 - g.rnd() * 100, tx = g.rnd() < 0.55 ? away : 40 + g.rnd() * (W - 80), a = Math.max(-0.85, Math.min(0.85, Math.atan2(tx - b.x, Y - b.y)));
  b.kind = !burnt && g.rally > 2 && g.rnd() < f.red ? 'red' : 'n'; b.lazy = f.trick === 'yawn' && g.rnd() < 0.55;
  shoot(b, a, pace(g) * f.pow * (b.kind === 'red' ? 1.12 : burnt ? 0.8 : 0.96), false); if (burnt) f.stun = 1;
  if (f.trick === 'cookies' && g.rnd() < 0.5) g.cookies = [-1, 1].map((s) => ({ x: b.x, y: b.y, vx: s * (90 + g.rnd() * 120), vy: b.vy * (0.85 + g.rnd() * 0.2) }));
  ev.push({ k: 'back', x: b.x, y: b.y, kind: b.kind, burnt });
}
function point(g, who, n, ev, at, how) {
  g.push = Math.max(-GOAL, Math.min(GOAL, g.push + who * n)); g.low = Math.min(g.low, g.push); g.extra = []; g.cookies = []; g.nap = 0; g.foe.stun = 0; g.state = 'wait'; g.wait = 1.5; g.ball.kind = 'n'; g.ball.wall = g.ball.wave = g.ball.lazy = g.ball.splash = false;
  ev.push({ k: 'point', who, n, x: at.x, y: at.y, how });
  if (Math.abs(g.push) === GOAL || (g.t <= 0 && g.push)) { g.state = 'over'; g.win = g.push > 0; ev.push({ k: 'over', win: g.win }); } else if (g.t <= 0 && !g.gold) { g.gold = true; ev.push({ k: 'gold' }); }
}
