// Reglas del duelo de pádel. Sin DOM ni reloj propio, para poder probarlo.
// El dragón corre solo; quien juega decide cuándo pegar y hacia dónde. Pista: x de -1 a 1, z de 0 (tu cristal) a 1 (el suyo), y = altura.
// Una sola regla: pegar en el momento justo. Tres golpes cargan la pala y el siguiente es especial. Si se escapa una bola normal, el cristal da otra oportunidad.
// La roja rompe el cristal: no hay segunda oportunidad. El globo se pega tras el cristal y sale «por tres».
export const TIME = 150, GOAL = 4, CHARGE = 3, PZ = 0.17, PERFECT = 0.055, GOOD = 0.14, LATE = 0.19;
const G = 2.2;
export const foeZ = (push) => 0.8 + push * 0.03;

// v: rapidez, think: reflejos, reach: alcance, pow: pegada, red y lob: frecuencia de rojas y globos, trick: su manía
export const RIVALS = [
  { id: 'golem', v: 1.12, think: 0.24, reach: 0.3, pow: 0.96, red: 0.06, lob: 0.13, trick: 'nap', say: 'Se queda dormido a mitad de partido.' },
  { id: 'fog', v: 1.4, think: 0.21, reach: 0.31, pow: 1.05, red: 0.12, lob: 0.11, trick: 'fog', say: 'Tapa el centro de la pista con niebla.' },
  { id: 'goblin', v: 1.65, think: 0.18, reach: 0.31, pow: 1.14, red: 0.18, lob: 0.1, trick: 'cookies', say: 'Lanza galletas para despistarte.' },
  { id: 'troll', v: 1.8, think: 0.16, reach: 0.32, pow: 1.2, red: 0.22, lob: 0.1, trick: 'yawn', say: 'Sus bolas bostezan y luego aceleran.' },
  { id: 'slime', v: 2.0, think: 0.15, reach: 0.32, pow: 1.27, red: 0.24, lob: 0.09, trick: 'puddle', say: 'Deja un charco donde la bola patina.' },
  { id: 'owl', v: 2.2, think: 0.13, reach: 0.33, pow: 1.35, red: 0.28, lob: 0.08, trick: 'dark', say: 'Apaga las luces cuando le conviene.' },
  { id: 'wolf', v: 2.45, think: 0.11, reach: 0.33, pow: 1.46, red: 0.44, lob: 0.07, trick: 'rush', say: 'Corre mucho y abusa de las bolas rojas.' },
  { id: 'doubt', v: 2.05, think: 0.12, reach: 0.33, pow: 1.48, red: 0.34, lob: 0.08, trick: 'blink', say: 'Aparece donde no estaba.' },
];
// Golpes especiales: dependen de lo que hayas comido.
export const POWERS = [
  { id: 'fire', from: 'Cualquier comida', name: 'Llamarada', say: 'Quema: si la bestia la toca, se queda aturdida.' },
  { id: 'f', from: 'Fruta', name: 'Macedonia', say: 'La bola se parte en tres.' },
  { id: 'v', from: 'Verdura', name: 'Enredadera', say: 'Ata los pies a la bestia un momento.' },
  { id: 'l', from: 'Legumbre', name: 'Turbogás', say: 'Propulsión natural. No preguntes.' },
  { id: 'p', from: 'Pescado', name: 'Anguila', say: 'La bola nada en zigzag y nadie sabe adónde va.' },
];

export function newDuel({ h = 600, rival = 'golem', power = 'fire', rnd = Math.random } = {}) {
  const cfg = RIVALS.find((x) => x.id === rival) || RIVALS[0];
  return { h, rnd, power, t: TIME, push: 0, low: 0, glass: 0, charge: 0, best: 0, rally: 0, streak: 0, state: 'wait', wait: 1.6, clock: 0, win: null, gold: false, idle: 0,
    me: { x: 0, swing: 0, dir: 0 }, foe: { ...cfg, x: 0, z: foeZ(0), stun: 0, cool: 5, wait: 0, off: 0 }, ball: { x: 0, y: 0.15, z: PZ, vx: 0, vy: 0, vz: 0, kind: 'n', side: 1 }, shot: null, extra: [], cookies: [], puddle: null, nap: 0, dark: 0, early: null, hasty: false };
}
export const stars = (g) => (g.win ? 1 + (g.glass >= 3) + (g.low >= 0) : 0);
// Momento ideal de golpeo que toca ahora: { at, wall } o null.
export function next(g) {
  const s = g.shot; if (!s || g.state !== 'live') return null;
  return s.a != null && s.t <= s.a + LATE ? { at: s.a, wall: false } : s.b != null ? { at: s.b, wall: true } : null;
}

function aim(b, x, z, T) { b.T = T; b.vx = (x - b.x) / T; b.vz = (z - b.z) / T; b.vy = (G * T * T / 2 - b.y) / T; b.n = 0; b.wall = false; b.age = 0; }
// Vuelo con bote en el suelo y rebote en los cristales. Devuelve 'floor', 'wall' o nada.
function fly(b, dt, g) {
  if (b.lazy) dt *= b.age < 0.5 ? 0.6 : 1.35; b.age += dt; let r = null;
  b.x += (b.vx + (b.wave ? Math.cos(b.age * 14) * 1.5 : 0)) * dt; b.z += b.vz * dt; b.vy -= G * dt; b.y += b.vy * dt;
  if (Math.abs(b.x) > 0.97) { b.x = Math.sign(b.x) * 0.97; b.vx *= -0.8; }
  if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) * 0.8; b.vx *= 0.9; b.vz *= 0.9; b.n++; r = 'floor'; const p = g.puddle; if (p && b.side < 0 && b.n === 1 && Math.abs(b.x - p.x) < p.r) { b.vz *= 1.35; b.vy *= 0.85; b.splash = true; } }
  if (b.z < 0 && b.side < 0 || b.z > 1 && b.side > 0) { b.z = b.z < 0.5 ? 0 : 1; b.vz *= -0.55; b.vx *= 0.7; b.wall = true; r = 'wall'; if (b.side < 0) b.vy = Math.max(b.vy, 0.35); }
  return r;
}
const DT = 1 / 240;
// Dónde se encontrará la bestia con la bola, para que su pala vaya a buscarla.
export function meet(g) { const b = { ...g.ball }; for (let t = 0; t < 1.5; t += 1 / 120) { if (b.wall ? b.z <= g.foe.z + 0.05 : b.z >= g.foe.z) return { x: b.x, y: b.y, z: b.z, t }; fly(b, 1 / 120, g); } return null; }
// Nadie arranca ni frena en seco: el dragón se mueve como un muelle y la bestia acelera.
function glide(m, to, dt) { m.vx = (m.vx || 0) + ((to - m.x) * 110 - (m.vx || 0) * 20) * dt; m.x += m.vx * dt; }
function run(f, to, k, dt) { const v = f.v * k, want = Math.max(-v, Math.min(v, (to - f.x) * 12)); f.vx = (f.vx || 0) + (want - (f.vx || 0)) * Math.min(1, dt * 18); f.x += f.vx * dt; }
// Adelanta el vuelo para saber cuándo se podrá pegar y dónde.
function read(g) {
  const b = { ...g.ball }, s = { t: 0, a: null, b: null, x: 0, xb: 0, red: b.kind === 'red', lob: b.kind === 'lob' }; let t = 0, wall = 0; const path = [], keep = (q) => ({ x: q.x, y: q.y, z: q.z });
  while (t < 5) {
    t += DT; const z = b.z, r = fly(b, DT, g);
    if (s.a == null && !b.wall && z > PZ && b.z <= PZ) { s.x = b.x; s.at = keep(b); if (!s.lob) s.a = t; }
    if (r === 'wall') { if (s.red) break; wall = t; } if (r === 'floor' && b.n === 2) break; if (wall) path.push(keep(b));
  }
  if (wall) { const i = Math.floor(path.length * 0.5); s.b = wall + i * DT; s.bat = path[i] || keep(b); s.xb = s.bat.x; } // a mitad de camino entre el cristal y el segundo bote
  if (s.a == null && s.b == null) { s.a = t - 0.15; s.at = keep(b); } s.end = t; return s;
}

export function step(g, dt) {
  const ev = []; if (g.state === 'over') return ev;
  const f = g.foe, b = g.ball, me = g.me; g.clock += dt; f.z += (foeZ(g.push) - f.z) * Math.min(1, dt * 7); me.swing = Math.max(0, me.swing - dt); g.idle = Math.max(0, g.idle - dt); f.hit = Math.max(0, (f.hit || 0) - dt);
  if (g.state === 'wait') {
    g.wait -= dt; glide(me, 0, Math.min(dt, 0.02)); run(f, 0, 0.6, dt);
    if (b.out && g.wait > 0.55) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } else { b.out = false; b.x = me.x + 0.36; b.y = 0.15; b.z = PZ; }
    if (g.wait <= 0) { g.state = 'live'; g.rally = 0; b.kind = 'n'; launch(g, (g.rnd() - 0.5) * 0.7, 1.05); ev.push({ k: 'serve', x: b.x, y: b.y, z: b.z }); }
    return ev;
  }
  g.t = Math.max(0, g.t - dt); tricks(g, dt, ev);
  for (let left = dt; left > 1e-9 && g.state === 'live'; left -= DT) tick(g, Math.min(DT, left), ev);
  return ev;
}
function launch(g, x, T) { const b = g.ball; b.side = 1; b.lazy = b.wave = b.splash = false; aim(b, x, g.foe.z - 0.1, T); b.spread = 0; g.shot = null; g.foe.wait = g.foe.think; g.foe.off = (g.rnd() + g.rnd() - 1) * (0.1 + Math.min(0.12, g.rally * 0.012) + (b.kind === 'power' && g.power === 'p' ? 0.35 : 0)); }
const pace = (g) => Math.max(0.78, 1 - g.rally * 0.014);

// Un gesto. dir va de -1 (esquina izquierda) a 1 (derecha). Devuelve sucesos, como step.
// lag: segundos que ha tardado el propio gesto, para no contarlos como retraso.
export function swing(g, dir, lag = 0) {
  const ev = [], s = g.shot, b = g.ball, me = g.me; if (!s || g.state !== 'live' || g.idle) return ev;
  const da = s.a == null ? 9 : s.t - lag - s.a, db = s.b == null ? 9 : s.t - lag - s.b, wall = Math.abs(db) < Math.abs(da), d = wall ? db : da, off = Math.abs(d) * (wall ? 1.25 : 1); // el cristal pide más tino
  if (d < -0.42) return ev; // aún está lejos
  if (d < 0 && off > LATE && !g.hasty) { g.hasty = true; g.idle = 0.3; me.swing = 0.28; me.dir = dir; g.early = { dir, wall, at: wall ? s.b - LATE * 0.6 : s.a - LATE * 0.75 }; ev.push({ k: 'early' }); return ev; } // te adelantas: sale, pero floja. Dos seguidas, no
  me.swing = 0.28; me.dir = dir;
  if (off > LATE) { g.idle = 0.24; g.streak = 0; ev.push({ k: 'whiff', x: me.x, y: 0.2, z: PZ, early: d < 0 }); return ev; }
  g.hasty = false; return strike(g, dir, off <= PERFECT ? 2 : off <= GOOD ? 1 : 0, wall);
}
function strike(g, dir, q, wall) {
  const ev = [], s = g.shot, b = g.ball; g.early = null; g.me.swing = Math.max(g.me.swing, 0.2); g.me.dir = dir; g.rally++; g.best = Math.max(g.best, g.rally); g.streak = q === 2 ? g.streak + 1 : 0;
  const at = { x: b.x, y: b.y, z: b.z }, full = g.charge >= CHARGE;
  if (s.lob && q) { g.glass++; b.out = true; b.kind = 'power'; b.vx = (dir < 0 ? -1 : 1) * 1.5; b.vy = 1.5; b.vz = 0.9; ev.push({ k: 'out', ...at, q }); point(g, 1, 2, ev, at, 'out'); return ev; }
  const special = g.charge >= CHARGE; if (special) { g.charge = 0; g.glass++; } else g.charge = Math.min(CHARGE, g.charge + 1);
  b.kind = special ? 'power' : 'n'; let T = [1.2, 0.95, 0.78][q] * pace(g) * (special ? 0.9 : wall ? 1.06 : 1); b.spread = [0.55, 0.85, 0.92][q]; const x = Math.max(-0.92, Math.min(0.92, dir * b.spread));
  if (special) T *= { fire: 0.7, f: 0.8, v: 0.95, l: 0.68, p: 0.85 }[g.power];
  const { spread } = b; g.weak = !q && !special; launch(g, x, T); b.spread = spread; if (special && g.power === 'p') b.wave = true; if (special && g.power === 'v') g.foe.stun = 0.24;
  if (special && g.power === 'f') g.extra = [-0.75, 0.75].map((o) => { const e = { ...b }; aim(e, Math.max(-0.92, Math.min(0.92, x + o > 0.95 ? x - 0.4 : x + o < -0.95 ? x + 0.4 : x + o)), g.foe.z - 0.1, T * 1.05); return e; });
  ev.push({ k: special ? 'power' : 'hit', ...at, q, wall, ready: !special && !full && g.charge === CHARGE }); return ev;
}

// El gesto sigue mandando un instante después del golpe: así la bola va adonde acaba el dedo.
export function bend(g, dir) {
  const b = g.ball; if (g.state !== 'live' || b.side < 0 || b.age > 0.16 || !b.spread) return;
  b.vx = (Math.max(-0.92, Math.min(0.92, dir * b.spread)) - b.x) / (b.T - b.age); g.me.dir = dir;
}

function tricks(g, dt, ev) {
  const f = g.foe; f.cool = Math.max(0, f.cool - dt); g.nap = Math.max(0, g.nap - dt); g.dark = Math.max(0, g.dark - dt); f.stun = Math.max(0, f.stun - dt);
  if (f.cool) return; const at = { x: f.x, y: 0.2, z: f.z };
  if (f.trick === 'nap') { g.nap = 1.5; f.cool = 9; ev.push({ k: 'trick', id: 'nap', ...at }); }
  if (f.trick === 'dark') { g.dark = 4.5; f.cool = 11; ev.push({ k: 'trick', id: 'dark', ...at }); }
  if (f.trick === 'puddle' && !g.shot) { g.puddle = { x: g.rnd() < 0.5 ? -0.45 : 0.45, r: 0.36, z: 0.28 }; f.cool = 10; }
}
function tick(g, dt, ev) {
  const b = g.ball, f = g.foe, me = g.me, z0 = b.z, r = fly(b, dt, g), at = { x: b.x, y: b.y, z: b.z };
  for (const c of g.cookies) { c.age += dt; c.x += c.vx * dt; c.z += c.vz * dt; c.vy -= G * dt; c.y += c.vy * dt; if (c.y < 0) { c.y = 0; c.vy = Math.abs(c.vy) * 0.8; } } g.cookies = g.cookies.filter((c) => c.z > 0);
  if (r) ev.push({ k: r, ...at, mine: b.side < 0, splash: b.splash && b.n === 1 });
  if (b.side < 0) { // viene hacia ti
    const s = g.shot; s.t += dt; const wall = s.a == null || s.t > s.a + LATE, to = (wall ? s.xb : s.x), side = to > 0 ? -0.36 : 0.36; me.face = -Math.sign(side); me.back = b.wall;
    glide(me, to + side, dt);
    if (g.early && s.t >= g.early.at) { const { dir, wall: w } = g.early; ev.push(...strike(g, dir, 0, w)); return; }
    if (!f.stun && !g.nap) run(f, 0, 0.6, dt); // se recoloca
    if (s.red && r === 'wall') return point(g, -1, 1, ev, at, 'glass'); if (r === 'floor' && b.n === 2) return point(g, -1, 1, ev, at, 'double'); return;
  }
  glide(me, 0, dt * 0.55);
  if (!f.stun && !g.nap) {
    f.wait -= dt; const T = (f.z - b.z) / b.vz; let to = b.wall || T < 0 ? b.x : b.x + b.vx * T; to = Math.max(-0.95, Math.min(0.95, to)) + f.off;
    if (f.trick === 'blink' && !f.cool && !b.wall && b.z > f.z - 0.15 && Math.abs(to - f.x) > f.reach * 0.8) { f.x = to; f.cool = 4; f.puff = g.clock; }
    run(f, f.wait <= 0 ? to : f.x, 1, dt);
  }
  for (const e of g.extra) { const z = e.z, q = fly(e, dt, g); if (z < f.z && e.z >= f.z && Math.abs(e.x - f.x) < f.reach) { e.gone = true; ev.push({ k: 'pop', x: e.x, y: e.y, z: e.z }); } else if (q === 'wall') return point(g, 1, 2, ev, { x: e.x, y: e.y, z: e.z }, 'glass'); } g.extra = g.extra.filter((e) => !e.gone);
  const near = Math.abs(b.x - f.x) < f.reach && b.y < 0.6;
  if (near && (!b.wall && z0 < f.z && b.z >= f.z || b.wall && b.kind !== 'power' && Math.abs(b.z - f.z) < 0.09 && !f.stun && !g.nap)) return back(g, ev);
  if (r === 'wall' && b.kind === 'power') return point(g, 1, 2, ev, at, 'glass'); if (r === 'floor' && b.n === 2) return point(g, 1, 1, ev, at, 'double');
}
function back(g, ev) {
  const b = g.ball, f = g.foe, burnt = b.kind === 'power' && g.power === 'fire', hard = b.kind === 'power'; g.rally++; g.extra = []; f.hit = 0.25; b.side = -1; b.wave = b.splash = false;
  const roll = g.rnd(), first = g.rally <= 2; b.kind = !hard && !first && roll < f.red ? 'red' : !first && roll > 1 - f.lob ? 'lob' : 'n'; b.lazy = f.trick === 'yawn' && b.kind === 'n' && g.rnd() < 0.55;
  const T = { n: 1.02, red: 0.8, lob: 1.65 }[b.kind] / (b.kind === 'lob' ? 1 : f.pow) * (b.kind === 'lob' ? 1 : pace(g)) * (burnt ? 1.2 : 1) * (g.weak && b.kind !== 'lob' ? 0.9 : 1) * (0.93 + g.rnd() * 0.14);
  aim(b, (g.rnd() * 2 - 1) * 0.72, b.kind === 'lob' ? 0.2 : 0.27 + g.rnd() * 0.06, T); if (burnt) f.stun = 1; g.shot = read(g); g.idle = 0;
  if (f.trick === 'cookies' && g.rnd() < 0.55) g.cookies = [-0.7, 0.7].map((x) => { const c = { x: b.x, y: b.y, z: b.z }; aim(c, x + (g.rnd() - 0.5) * 0.4, 0.3, T * (0.8 + g.rnd() * 0.15)); return c; });
  ev.push({ k: 'back', x: b.x, y: b.y, z: b.z, kind: b.kind, burnt });
}
function point(g, who, n, ev, at, how) {
  g.push = Math.max(-GOAL, Math.min(GOAL, g.push + who * n)); g.low = Math.min(g.low, g.push); g.extra = []; g.cookies = []; g.nap = 0; g.foe.stun = 0; g.shot = null; g.idle = 0; g.early = null; g.state = 'wait'; g.wait = 1.45; if (!g.ball.out) g.ball.kind = 'n'; g.ball.lazy = g.ball.wave = g.ball.splash = false;
  ev.push({ k: 'point', who, n, ...at, how });
  if (Math.abs(g.push) === GOAL || (g.t <= 0 && g.push)) { g.state = 'over'; g.win = g.push > 0; ev.push({ k: 'over', win: g.win }); } else if (g.t <= 0 && !g.gold) { g.gold = true; ev.push({ k: 'gold' }); }
}
