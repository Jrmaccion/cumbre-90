// Reglas del duelo de pádel. Sin DOM ni reloj propio, para poder probarlo.
// Los espacios mandan. Al hueco: carga el especial y el punto vale doble. Al círculo de la bestia: puede volver roja, y las rojas solo salen de ahí.
// El dragón corre solo; quien juega decide cuándo pegar y hacia dónde. Pista: x de -1 a 1, z de 0 (tu cristal) a 1 (el suyo), y = altura.
// Una sola regla: pegar en el momento justo. El gesto elige el golpe: tiro, efecto, dejada o globo. Caer fuera de la zona que cubre la bestia («al hueco») carga la pala; con dos, el siguiente es especial. Si se escapa una bola normal, el cristal da otra oportunidad.
// La roja rompe el cristal: no hay segunda oportunidad. El globo se pega tras el cristal y sale «por tres».
export const TIME = 150, GOAL = 6, CHARGE = 2, FEATS = 3, PZ = 0.17, PERFECT = 0.055, GOOD = 0.14, LATE = 0.19;
const G = 2.9;
export const foeZ = (push) => 0.8 + push * 0.02;

// Los cuatro golpes. Valen siempre; lo que cambia es a quién pillan descolocado.
export const SHOTS = [
  { id: 'drive', name: 'Tiro', how: 'Desliza' }, { id: 'curl', name: 'Efecto', how: 'En curva' },
  { id: 'drop', name: 'Dejada', how: 'Abajo' }, { id: 'lob', name: 'Globo', how: 'Toca' },
];
// v: rapidez, think: reflejos, wit: cuánto te lee si repites, reach: alcance, cover: zona que cubre, roam: cuánto se aparta del centro, pow: pegada, bite: cuántas veces castiga con una roja la bola que le das en su círculo, lob: frecuencia de globos, home: dónde espera, weak: su punto débil, trick: su manía
export const RIVALS = [
  { id: 'golem', v: 1.25, think: 0.28, wit: 0.15, reach: 0.17, cover: 0.55, roam: 0.5, pow: 0.96, bite: 0.2, lob: 0.13, home: 0.02, weak: 'drop', trick: 'nap', say: 'Se queda dormido a mitad de partido.', tip: 'Le cuesta arrancar: hazle dejadas.' },
  { id: 'fog', v: 1.5, think: 0.27, wit: 0.35, reach: 0.17, cover: 0.58, roam: 0.5, pow: 1.05, bite: 0.35, lob: 0.11, home: -0.05, weak: 'curl', trick: 'fog', say: 'Tapa el centro de la pista con niebla.', tip: 'Se lía con los efectos.' },
  { id: 'goblin', v: 1.8, think: 0.26, wit: 0.5, reach: 0.16, cover: 0.6, roam: 0.55, pow: 1.14, bite: 0.45, lob: 0.1, home: -0.1, weak: 'lob', trick: 'cookies', say: 'Lanza galletas para despistarte.', tip: 'Es bajito y se adelanta: hazle globos.' },
  { id: 'troll', v: 2.0, think: 0.25, wit: 0.6, reach: 0.175, cover: 0.64, roam: 0.45, pow: 1.2, bite: 0.55, lob: 0.1, home: 0.02, weak: 'drop', trick: 'yawn', say: 'Sus bolas bostezan y luego aceleran.', tip: 'Le da pereza subir a la red: hazle dejadas.' },
  { id: 'slime', v: 2.2, think: 0.24, wit: 0.7, reach: 0.175, cover: 0.67, roam: 0.45, pow: 1.27, bite: 0.65, lob: 0.09, home: 0, weak: 'drive', trick: 'puddle', say: 'Deja un charco donde la bola patina.', tip: 'Frena fatal: tiros de lado a lado.' },
  { id: 'owl', v: 2.45, think: 0.23, wit: 0.8, reach: 0.175, cover: 0.7, roam: 0.42, pow: 1.4, bite: 0.75, lob: 0.08, home: 0.03, weak: 'curl', trick: 'dark', say: 'Apaga las luces cuando le conviene.', tip: 'Pierde de vista los efectos.' },
  { id: 'wolf', v: 2.8, think: 0.21, wit: 0.9, reach: 0.175, cover: 0.74, roam: 0.45, pow: 1.52, bite: 1, lob: 0.07, home: -0.11, weak: 'lob', trick: 'rush', say: 'Corre mucho y abusa de las bolas rojas.', tip: 'Se tira a la red: hazle globos.' },
  { id: 'doubt', v: 2.6, think: 0.21, wit: 1, reach: 0.18, cover: 0.78, roam: 0.4, pow: 1.52, bite: 0.9, lob: 0.08, home: 0.03, weak: 'drop', trick: 'blink', say: 'Aparece donde no estaba.', tip: 'Se esconde al fondo: hazle dejadas.' },
];
// Golpes especiales: dependen de lo que hayas comido.
export const POWERS = [
  { id: 'fire', from: 'Cualquier comida', name: 'Llamarada', say: 'Quema: si la bestia la toca, se queda aturdida.' },
  { id: 'f', from: 'Fruta', name: 'Macedonia', say: 'La bola se parte en tres.' },
  { id: 'v', from: 'Verdura', name: 'Enredadera', say: 'Ata los pies a la bestia un momento.' },
  { id: 'l', from: 'Legumbre', name: 'Turbogás', say: 'Propulsión natural. No preguntes.' },
  { id: 'p', from: 'Pescado', name: 'Anguila', say: 'La bola nada en zigzag y nadie sabe adónde va.' },
];

// Reto de hoy: una bestia ya vencida con una regla cambiada. Sale de la fecha, así que dura todo el día y no hay nada que perder si no se juega.
export const TWISTS = [
  { id: 'wind', name: 'Viento', say: 'El aire empuja la bola. Mira hacia dónde sopla.' },
  { id: 'same', name: 'Sin repetir', say: 'Si repites gesto, te la devuelve roja.' },
  { id: 'short', name: 'A tres', say: 'Gana quien saque tres de ventaja.' },
  { id: 'swap', name: 'Manía prestada', say: 'Hoy hace el truco de otra bestia.' },
  { id: 'red', name: 'Todo rojo', say: 'Casi todas vuelven rojas.' },
];
const LENT = ['fog', 'puddle', 'dark', 'cookies', 'yawn'];
export function daily(date, ids) {
  if (!ids.length) return null; const n = Math.floor(Date.parse(`${date}T00:00:00Z`) / 864e5), rival = ids[(n * 3 + 1) % ids.length], own = RIVALS.find((x) => x.id === rival).trick;
  return { rival, twist: TWISTS[n % TWISTS.length], trick: LENT.filter((x) => x !== own)[Math.floor(n / TWISTS.length) % 4] };
}

export function newDuel({ h = 600, rival = 'golem', power = 'fire', twist = '', trick = '', rnd = Math.random } = {}) {
  const cfg = { ...(RIVALS.find((x) => x.id === rival) || RIVALS[0]) }; if (twist === 'swap' && trick) cfg.trick = trick;
  return { h, rnd, power, twist, goal: twist === 'short' ? 3 : GOAL, wind: twist === 'wind' ? (rnd() < 0.5 ? -0.6 : 0.6) : 0, log: { hits: 0, gap: 0, in: 0, early: 0, late: 0, red: 0, weak: 0 }, rage: false, grit: false, t: TIME, push: 0, low: 0, feats: 0, charge: 0, best: 0, rally: 0, streak: 0, state: 'wait', wait: 1.6, clock: 0, win: null, gold: false, idle: 0,
    me: { x: 0, swing: 0, dir: 0 }, foe: { ...cfg, calm: cfg, x: 0, z: foeZ(0), stun: 0, lean: 0, cool: 5, wait: 0, off: 0 }, ball: { x: 0, y: 0.15, z: PZ, vx: 0, vy: 0, vz: 0, kind: 'n', side: 1 }, shot: null, extra: [], cookies: [], puddle: null, nap: 0, dark: 0, early: null, hasty: false, last: '', same: 0, aim: null, gaps: 0, open: false, easy: false };
}
export const stars = (g) => (g.win ? 1 + (g.feats >= FEATS) + (g.low >= 0) : 0);
// Momento ideal de golpeo que toca ahora: { at, wall } o null.
export function next(g) {
  const s = g.shot; if (!s || g.state !== 'live') return null;
  return s.a != null && s.t <= s.a + LATE ? { at: s.a, wall: false } : s.b != null ? { at: s.b, wall: true } : null;
}

// ---- Vuelo de la bola. Un solo modelo para todos los golpes: gravedad, aire que frena, giro y botes que pierden energía. ----
// Aire: v(t) se apaga como e^(-DRAG·t). path da lo recorrido con velocidad v y empuje lateral a; push, la velocidad necesaria para recorrer d.
const DRAG = 0.4, SIDE = 1.9, NET = 0.15, ease = (t) => (1 - Math.exp(-DRAG * t)) / DRAG, path = (v, a, t) => a * t / DRAG + (v - a / DRAG) * ease(t), push = (d, a, t) => (d - a * t / DRAG) / ease(t) + a / DRAG;
// top: giro de la bola. Liftada (+) cae antes y sale disparada al botar; cortada (-) flota y se frena.
function aim(b, x, z, T, top = 0) {
  b.T = T; b.top = top; b.curl = 0; b.n = 0; b.wall = b.roll = false; b.age = 0; b.vx = push(x - b.x, 0, T); b.vz = push(z - b.z, 0, T); b.G = G * (1 + top * 0.25);
  const over = (0.5 - b.z) * DRAG / b.vz; if (over > 0 && over < 1) { const t = -Math.log(1 - over) / DRAG; if (t < T) b.G = Math.max(b.G, 2 * (NET - b.y * (1 - t / T)) / (t * (T - t))); } // siempre pasa por encima de la red
  b.vy = (b.G * T * T / 2 - b.y) / T;
}
// Avanza la bola. Devuelve 'floor', 'wall', 'side' o nada; b.hit es la fuerza del choque.
function fly(b, dt, g) {
  if (b.lazy) dt *= b.age < 0.5 ? 0.6 : 1.35; b.age += dt; let r = null; const air = Math.exp(-DRAG * dt);
  if (b.curl && !b.n) b.vx += b.curl * SIDE * dt; if (g.wind && !b.roll) b.vx += g.wind * dt;
  b.vx *= air; b.vz *= air; b.x += (b.vx + (b.wave ? Math.cos(b.age * 14) * 1.5 : 0)) * dt; b.z += b.vz * dt;
  if (b.roll) { b.vx *= 1 - 1.8 * dt; b.vz *= 1 - 1.8 * dt; } else { b.y += b.vy * dt - b.G * dt * dt / 2; b.vy -= b.G * dt; }
  if (Math.abs(b.x) > 0.97) { b.hit = Math.abs(b.vx); b.x = Math.sign(b.x) * 0.97; b.vx *= -0.72; b.vz *= 0.94; r = 'side'; }
  if (b.y < 0) {
    b.hit = Math.abs(b.vy); b.y = 0; b.n++; r = 'floor'; b.G = G; const cut = Math.min(0, b.top), lift = Math.min(1, Math.max(0, b.top)); b.vy = b.hit * (0.79 + cut * 0.3 + (b.grain || 0) * 0.04); b.vx *= 0.92; b.vz *= 0.92 + lift * 0.05 + cut * 0.55; if (b.n === 1) b.vx += b.curl * 0.8; b.top *= 0.35;
    if (b.vy < 0.16) { b.vy = 0; b.roll = true; } const p = g.puddle; if (p && b.side < 0 && b.n === 1 && Math.abs(b.x - p.x) < p.r) { b.vz *= 1.35; b.vy *= 0.85; b.splash = true; }
  }
  if (b.z < 0 && b.side < 0 || b.z > 1 && b.side > 0) { b.hit = Math.abs(b.vz); b.z = b.z < 0.5 ? 0 : 1; b.vz *= -0.6; b.vx *= 0.78; b.vy *= 0.9; b.wall = true; r = 'wall'; }
  return r;
}
const DT = 1 / 240;
const KZ = 3, gap = (f, b) => Math.hypot(b.x - f.x, (b.z - f.z) * KZ), playable = (g, b) => b.y < 0.5 && b.z > 0.54 && (b.n > 0 || b.z >= g.foe.home + 0.74);
// La bestia mira adónde va la bola y elige el primer punto al que llega. Si no llega a ninguno, corre al que menos lejos le queda.
function plan(g) {
  const f = g.foe, b = { ...g.ball }; if (f.fooled > 0) { b.curl = 0; b.wave = false; } let best = null, bad = 9;
  for (let t = 0; t < 2.6; t += 1 / 120) {
    if (playable(g, b)) { const late = Math.max(0, f.wait) + Math.max(0, gap(f, b) - f.reach * 0.7) / f.v - t; if (late < bad) { bad = late; best = { x: b.x, y: b.y, z: b.z, t, ok: late <= 0 }; if (late <= 0) break; } }
    const q = fly(b, 1 / 120, g); if (q === 'floor' && b.n === 2 || q === 'wall' && b.kind === 'power') break;
  }
  return best;
}
// Nadie arranca ni frena en seco: el dragón se mueve como un muelle y la bestia acelera.
function glide(m, to, dt) { m.vx = (m.vx || 0) + ((to - m.x) * 110 - (m.vx || 0) * 20) * dt; m.x += m.vx * dt; }
function run(f, x, z, k, dt) { const dx = x - f.x, dz = (z - f.z) * KZ, d = Math.hypot(dx, dz), v = Math.min(f.v * k, d * 12), n = Math.min(1, dt * 16); f.vx = (f.vx || 0) + (d ? dx / d * v - (f.vx || 0) : -(f.vx || 0)) * n; f.vz = (f.vz || 0) + (d ? dz / d * v - (f.vz || 0) : -(f.vz || 0)) * n; f.x += f.vx * dt; f.z = Math.max(0.55, f.z + f.vz / KZ * dt); }
// Adelanta el vuelo para saber cuándo se podrá pegar y dónde.
function read(g, DT = 1 / 240) {
  const b = { ...g.ball }, s = { t: 0, a: null, b: null, x: 0, xb: 0, red: b.kind === 'red', lob: b.kind === 'lob' }; let t = 0, wall = 0; const path = [], keep = (q) => ({ x: q.x, y: q.y, z: q.z });
  while (t < 5) {
    t += DT; const z = b.z, r = fly(b, DT, g);
    if (s.a == null && !b.wall && z > PZ && b.z <= PZ) { s.x = b.x; s.at = keep(b); if (!s.lob) s.a = t; }
    if (b.n > 1) break; if (r === 'wall') { if (s.red) break; wall = t; } if (wall) path.push(keep(b));
  }
  if (wall) { const i = Math.floor(path.length * 0.5); s.b = wall + i * DT; s.bat = path[i] || keep(b); s.xb = s.bat.x; } // a mitad de camino entre el cristal y el segundo bote
  if (s.a == null && s.b == null) { s.a = t - 0.15; s.at = keep(b); } s.end = t; return s;
}

// La bestia elige un golpe que bote bien por sí solo en tu campo: se calcula el vuelo entero y se queda el primero que da tiempo a pegar,
// con la bola a buena altura, y que llega a tu cristal con margen para la segunda oportunidad. Después nadie empuja la bola.
function serveUp(g, x, T, kind) {
  const b = g.ball, from = { ...b }, lob = kind === 'lob', red = kind === 'red', depth = lob ? [0.18, 0.15, 0.12, 0.21] : [0.38, 0.34, 0.42, 0.3, 0.26, 0.22], tops = lob ? [0, 0.6, 1.3] : red ? [0.9, 0.5] : [0.25, 0.8, 1.5, 2.3, 3.2], shift = g.rnd() * 0.04 - 0.02; let best = null, low = 9;
  search: for (const k of [1, 1.12, 0.9, 1.25]) for (const top of tops) for (const z of depth) {
    Object.assign(b, from); aim(b, x, z + shift, T * k, top); const s = read(g, 1 / 120), y = s.at?.y ?? 0.2, a = s.a ?? s.b;
    const miss = Math.max(0, 0.48 - a) * 9 + (lob ? 0 : Math.max(0, 0.09 - y, y - 0.36) * 6) + (red ? 0 : s.b == null ? 5 : Math.max(0, 0.17 - (s.end - s.b)) * 9 + (lob ? 0 : Math.max(0, 0.32 - (s.b - s.a)) * 9)); if (miss < low) { low = miss; best = [z + shift, T * k, top]; } if (!miss) break search;
  }
  Object.assign(b, from); aim(b, x, ...best);
}
export function step(g, dt) {
  const ev = []; if (g.state === 'over') return ev;
  const f = g.foe, b = g.ball, me = g.me; g.clock += dt; const home = foeZ(g.push) + f.home; me.swing = Math.max(0, me.swing - dt); g.idle = Math.max(0, g.idle - dt); f.hit = Math.max(0, (f.hit || 0) - dt);
  if (g.state === 'wait') {
    g.wait -= dt; glide(me, 0, Math.min(dt, 0.02)); run(f, 0, home, 0.8, dt);
    if (b.out && g.wait > 0.75) { b.x += b.vx * dt; b.vy -= 1.4 * dt; b.y += b.vy * dt; b.z += b.vz * dt; } // se va por encima del cristal
    else if (b.dead && g.wait > 0.75) { for (let left = dt; left > 1e-9; left -= DT) { const r = fly(b, Math.min(DT, left), g); if (r && b.hit > 0.2) ev.push({ k: 'bounce', x: b.x, y: b.y, z: b.z, v: b.hit, vx: b.vx, vz: b.vz }); } }
    else { b.out = b.dead = false; b.x = me.x + 0.28; b.z = PZ; const u = (Math.max(0, g.wait - 0.15) / 0.3) % 1, low = g.wait > 0.15 && g.wait < 0.75; b.y = low ? 0.15 * (1 - (1 - Math.abs(2 * u - 1)) ** 2) : 0.15; if (low && g.half !== (u < 0.5)) { if (u < 0.5) ev.push({ k: 'bounce', x: b.x, y: 0, z: b.z, v: 0.5 }); g.half = u < 0.5; } } // la bota dos veces, como todo el mundo
    if (g.wait <= 0) { g.state = 'live'; g.rally = 0; g.easy = false; b.kind = 'n'; launch(g, (g.rnd() - 0.5) * 0.7, 1.05, 0.72); ev.push({ k: 'serve', x: b.x, y: b.y, z: b.z }); }
    return ev;
  }
  g.t = Math.max(0, g.t - dt); f.cover += (f.calm.cover + (g.rage ? 0.08 : 0) - f.cover) * Math.min(1, dt * 3); tricks(g, dt, ev);
  for (let left = dt; left > 1e-9 && g.state === 'live'; left -= DT) tick(g, Math.min(DT, left), ev);
  return ev;
}
function launch(g, x, T, z, top) { const b = g.ball, f = g.foe; b.side = 1; b.lazy = b.wave = b.splash = b.dead = false; aim(b, x, z, T, top); b.spread = 0; g.shot = null; f.wait = f.think; f.fooled = 0; f.plan = null; f.off = (g.rnd() + g.rnd() - 1) * (0.05 + Math.min(0.08, g.rally * 0.006)); }
const pace = (g) => Math.max(0.78, 1 - g.rally * 0.014);

// Un gesto. dir va de -1 (esquina izquierda) a 1 (derecha). Devuelve sucesos, como step.
// lag: segundos que ha tardado el propio gesto, para no contarlos como retraso.
// ¿Cae la bola fuera de la zona que cubría la bestia al pegar? Se mira cuando el gesto ya no puede cambiarla.
export const covers = (f, x, z) => gap(f, { x, z }) < f.cover;
function judge(g, ev) {
  const b = g.ball, a = g.aim, left = b.T - b.age, x = Math.max(-0.97, Math.min(0.97, b.x + path(b.vx, (b.curl || 0) * SIDE + g.wind, left))); g.aim = null;
  if (covers(a, x, a.to)) { g.gaps = 0; g.easy = true; g.log.in++; ev.push({ k: 'in', x, y: 0, z: a.to }); return; } const was = g.charge; g.gaps++; g.feats++; g.log.gap++; g.open = true; g.charge = Math.min(CHARGE, g.charge + 1); ev.push({ k: 'gap', x, y: 0, z: a.to, left, n: g.gaps, ready: was < CHARGE && g.charge === CHARGE });
}
export function swing(g, dir, lag = 0, kind = 'drive', force = 0.5) {
  const ev = [], s = g.shot, b = g.ball, me = g.me; if (!s || g.state !== 'live' || g.idle) return ev;
  const da = s.a == null ? 9 : s.t - lag - s.a, db = s.b == null ? 9 : s.t - lag - s.b, wall = Math.abs(db) < Math.abs(da), d = wall ? db : da, off = Math.abs(d) * (wall ? 1.25 : 1); // el cristal pide más tino
  if (d < -0.42) return ev; // aún está lejos
  if (d < 0 && off > LATE && !g.hasty) { g.hasty = true; g.idle = 0.3; g.log.early++; me.swing = 0.28; me.dir = dir; g.early = { dir, wall, kind, force, at: wall ? s.b - LATE * 0.6 : s.a - LATE * 0.75 }; ev.push({ k: 'early' }); return ev; } // te adelantas: sale, pero floja. Dos seguidas, no
  me.swing = 0.28; me.dir = dir;
  if (off > LATE) { g.idle = 0.24; g.streak = 0; if (d < 0) g.log.early++; ev.push({ k: 'whiff', x: me.x, y: 0.2, z: PZ, early: d < 0 }); return ev; }
  g.hasty = false; return strike(g, dir, off <= PERFECT ? 2 : off <= GOOD ? 1 : 0, wall, kind, force);
}
// Si repites golpe, te lee (los listos, antes). Si cambias, tarda en reaccionar; y más si es su punto débil.
function react(g, kind) { const f = g.foe; f.wait = f.think * (g.same ? 1 - f.wit * (g.same > 1 ? 0.95 : 0.6) : 1.35) * (kind === f.weak ? (kind === 'lob' ? 2.7 : 1.6) : 1); }
function strike(g, dir, q, wall, kind, force) {
  const ev = [], s = g.shot, b = g.ball; g.early = null; g.open = g.easy = false; g.me.swing = Math.max(g.me.swing, 0.2); g.me.dir = dir; g.rally++; g.best = Math.max(g.best, g.rally); g.streak = q === 2 ? g.streak + 1 : 0;
  const at = { x: b.x, y: b.y, z: b.z };
  if (s.lob && q) { g.feats++; b.out = true; b.kind = 'power'; b.vx = (dir < 0 ? -1 : 1) * 1.5; b.vy = 1.5; b.vz = 0.9; ev.push({ k: 'out', ...at, q }); point(g, 1, 2, ev, at, 'out'); return ev; }
  const special = g.charge >= CHARGE; if (special) g.charge = 0;
  const f = g.foe; g.prev = { last: g.last, same: g.same }; g.same = kind === g.last ? g.same + 1 : 0; g.last = kind;
  b.kind = special ? 'power' : 'n'; const flat = kind === 'drive' || kind === 'curl', spread = [0.6, 0.88, 0.94][q], x = Math.max(-0.94, Math.min(0.94, dir * spread));
  let T = { drive: [1.12, 0.9, 0.76], curl: [1.16, 0.96, 0.84], drop: [0.95, 0.8, 0.72], lob: [1.3, 1.12, 1.02] }[kind][q] * (flat ? pace(g) * (1.1 - 0.2 * force) : 1) * (special ? 0.9 : wall && flat ? 1.05 : 1);
  if (special && flat) T *= { fire: 0.75, f: 0.85, v: 0.95, l: 0.7, p: 0.88 }[g.power];
  g.weak = !q && !special; launch(g, x, T, { drive: 0.72, curl: 0.72, drop: 0.59 + 0.03 * (2 - q), lob: 0.9 }[kind], { drive: 0.35 + force * 0.4, curl: 0.4, drop: -0.95, lob: 1 }[kind]); if (flat) b.spread = spread; g.stroke = kind;
  g.log.hits++; g.log.weak += kind === f.weak; if (!q || g.twist === 'same' && g.same) g.easy = true; // floja o repetida: también se la regalas
  g.aim = q ? { x: f.x, z: f.z, cover: f.cover, to: b.z + path(b.vz, 0, b.T) } : null; if (!q) g.gaps = 0;
  react(g, kind); if (special && g.power === 'p') { b.wave = true; f.fooled = 0.5; } if (special && g.power === 'v') f.stun = 0.24;
  if (special && g.power === 'f') g.extra = [-0.75, 0.75].map((o) => { const e = { ...b }; aim(e, Math.max(-0.92, Math.min(0.92, x + o > 0.95 ? x - 0.4 : x + o < -0.95 ? x + 0.4 : x + o)), 0.72, T * 1.05); return e; });
  ev.push({ k: special ? 'power' : 'hit', ...at, q, wall, kind2: kind, read: g.same > 0, weak: kind === f.weak }); return ev;
}

// El gesto sigue mandando un instante después del golpe: así la bola va adonde acaba el dedo.
export function bend(g, dir) {
  const b = g.ball; if (g.state !== 'live' || b.side < 0 || b.age > 0.16 || !b.spread) return;
  b.vx = push(Math.max(-0.94, Math.min(0.94, dir * b.spread)) - b.x, (b.curl || 0) * SIDE, b.T - b.age); g.me.dir = dir;
}
// Si el dedo termina en curva, la bola también: va hacia un lado, gira en el aire y salta al botar. A la bestia le cuesta verlo.
export function curl(g, way) {
  const b = g.ball, f = g.foe; if (g.state !== 'live' || b.side < 0 || b.age > 0.24 || !b.spread || b.curl) return false;
  const left = b.T - b.age, to = path(b.vx, 0, left); b.curl = way; b.vx = push(to, way * SIDE, left); g.stroke = g.last = 'curl'; g.same = g.prev.last === 'curl' ? g.prev.same + 1 : 0; f.fooled = (f.weak === 'curl' ? 0.85 : 0.4) * (g.same ? 1 - f.wit * 0.8 : 1); react(g, 'curl'); f.wait -= b.age; return true;
}

function tricks(g, dt, ev) {
  const f = g.foe; f.cool = Math.max(0, f.cool - dt); g.nap = Math.max(0, g.nap - dt); g.dark = Math.max(0, g.dark - dt); f.stun = Math.max(0, f.stun - dt);
  if (f.cool) return; const at = { x: f.x, y: 0.2, z: f.z };
  if (f.trick === 'nap') { g.nap = 1.5; f.cool = 9; ev.push({ k: 'trick', id: 'nap', ...at }); }
  if (f.trick === 'dark') { g.dark = 4.5; f.cool = 11; ev.push({ k: 'trick', id: 'dark', ...at }); }
  if (f.trick === 'puddle' && !g.shot) { g.puddle = { x: g.rnd() < 0.5 ? -0.45 : 0.45, r: 0.36, z: 0.28 }; f.cool = 10; }
}
function tick(g, dt, ev) {
  const b = g.ball, f = g.foe, me = g.me, r = fly(b, dt, g), at = { x: b.x, y: b.y, z: b.z };
  for (const c of g.cookies) { c.age += dt; c.vx *= 1 - DRAG * dt; c.vz *= 1 - DRAG * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.vy -= (c.G || G) * dt; c.y += c.vy * dt; if (c.y < 0) { c.y = 0; c.G = G; c.vy = Math.abs(c.vy) * 0.7; } } g.cookies = g.cookies.filter((c) => c.z > 0);
  if (r) ev.push({ k: r, ...at, v: b.hit, vx: b.vx, vz: b.vz, mine: b.side < 0, splash: b.splash && b.n === 1 });
  if (b.side < 0) { // viene hacia ti
    const s = g.shot; s.t += dt; const wall = s.a == null || s.t > s.a + LATE, to = (wall ? s.xb : s.x), side = to > 0 ? -0.28 : 0.28; me.face = -Math.sign(side); me.back = b.wall;
    glide(me, to + side, dt);
    if (g.early && s.t >= g.early.at) { const { dir, wall: w, kind, force } = g.early; ev.push(...strike(g, dir, 0, w, kind, force)); return; }
    if (!f.stun && !g.nap) run(f, f.lean, foeZ(g.push) + f.home, 0.42, dt); // vuelve a su sitio sin prisa: ahí está el hueco
    if (s.red && r === 'wall') return point(g, -1, 1, ev, at, 'glass'); if (b.n > 1) return point(g, -1, 1, ev, at, 'double'); return;
  }
  glide(me, 0, dt * 0.55);
  if (g.aim && b.age >= 0.25) judge(g, ev);
  f.fooled = Math.max(0, (f.fooled || 0) - dt); const awake = !f.stun && !g.nap;
  if (awake) {
    f.wait -= dt; f.look = (f.look || 0) - dt; if (!f.plan || f.look <= 0 || r) { f.plan = plan(g); f.look = 0.08; } else f.plan.t -= dt;
    const p = f.plan; if (p) {
      if (f.trick === 'blink' && !f.cool && !p.ok && p.t < 0.25) { f.x = p.x; f.z = p.z; f.vx = f.vz = 0; f.cool = 4; f.puff = g.clock; }
      if (f.wait <= 0) run(f, p.x + f.off, p.z, 1, dt); else run(f, f.x, f.z, 1, dt);
    }
  } else run(f, f.x, f.z, 1, dt);
  for (const e of g.extra) { const q = fly(e, dt, g); if (awake && e.z > 0.6 && gap(f, e) < f.reach * 0.8) { e.gone = true; ev.push({ k: 'pop', x: e.x, y: e.y, z: e.z }); } else if (q === 'wall') return point(g, 1, 2, ev, { x: e.x, y: e.y, z: e.z }, 'glass'); } g.extra = g.extra.filter((e) => !e.gone);
  if (awake && playable(g, b) && gap(f, b) < f.reach && (!f.plan || f.plan.t < 0.03 || f.plan.t > 0.5)) return back(g, ev);
  if (r === 'wall' && b.kind === 'power') return point(g, 1, 2, ev, at, 'glass'); if (b.n > 1) return point(g, 1, g.open ? 2 : 1, ev, at, g.open ? 'open' : 'double');
}
function back(g, ev) {
  const b = g.ball, f = g.foe, burnt = b.kind === 'power' && g.power === 'fire', hard = b.kind === 'power'; g.rally++; g.extra = []; f.hit = 0.25; b.side = -1; b.wave = b.splash = false;
  const roll = g.rnd(), first = g.rally <= 2; const bite = g.twist === 'red' ? 0.8 : g.easy ? (g.twist === 'same' && g.same ? 1 : f.bite) : 0; const lob = g.open ? f.lob * 1.8 : g.stroke ? 0.02 : 0; // el globo es de quien llega apurado: sale casi siempre tras una bola al hueco
  b.kind = !hard && !first && roll < bite * (1 - lob) ? 'red' : !first && roll > 1 - lob ? 'lob' : 'n'; b.lazy = f.trick === 'yawn' && b.kind === 'n' && g.rnd() < 0.55;
  const T = { n: 1.02, red: 0.8, lob: 1.65 }[b.kind] / (b.kind === 'lob' ? 1 : f.pow) * (b.kind === 'lob' ? 1 : pace(g)) * (burnt ? 1.2 : 1) * (g.easy && b.kind === 'n' ? 0.9 : 1) * (g.weak && b.kind !== 'lob' ? 0.9 : 1) * (0.93 + g.rnd() * 0.14);
  b.grain = g.rnd() * 2 - 1; serveUp(g, (g.rnd() * 2 - 1) * 0.72, T, b.kind); if (burnt) f.stun = 1; g.shot = read(g); g.idle = 0; f.lean = (g.rnd() * 2 - 1) * f.roam; // no siempre vuelve al centro: el hueco cambia de sitio
 
  if (f.trick === 'cookies' && g.rnd() < 0.55) g.cookies = [-0.7, 0.7].map((x) => { const c = { x: b.x, y: b.y, z: b.z }; aim(c, x + (g.rnd() - 0.5) * 0.4, 0.3, T * (0.8 + g.rnd() * 0.15)); return c; });
  ev.push({ k: 'back', x: b.x, y: b.y, z: b.z, kind: b.kind, burnt });
}
function point(g, who, n, ev, at, how) {
  if (who < 0) { if (g.ball.kind === 'red') g.log.red++; if (g.shot && !g.hasty) g.log.late++; } g.push = Math.max(-g.goal, Math.min(g.goal, g.push + who * n)); g.low = Math.min(g.low, g.push); g.extra = []; g.cookies = []; g.nap = 0; g.foe.stun = 0; g.shot = null; g.idle = 0; g.early = null; g.aim = null; g.state = 'wait'; g.wait = 1.3; if (!g.ball.out) { g.ball.kind = 'n'; g.ball.dead = true; } g.ball.lazy = g.ball.wave = g.ball.splash = false;
  ev.push({ k: 'point', who, n, ...at, how });
  mood(g, ev);
  if (Math.abs(g.push) === g.goal || (g.t <= 0 && g.push)) { g.state = 'over'; g.win = g.push > 0; ev.push({ k: 'over', win: g.win }); } else if (g.t <= 0 && !g.gold) { g.gold = true; ev.push({ k: 'gold' }); }
}
// Cuando está a punto de perder se enfada: corre más y cubre más. Y si vas muy por detrás, el dragón se crece una vez y la pala se carga sola.
function mood(g, ev) {
  const f = g.foe, edge = Math.max(2, g.goal - 2), was = g.rage; if (Math.abs(g.push) >= g.goal) return; g.rage = g.push >= edge; f.v = f.calm.v * (g.rage ? 1.12 : 1); f.think = f.calm.think * (g.rage ? 0.88 : 1); f.bite = Math.min(1, f.calm.bite + (g.rage ? 0.15 : 0));
  if (g.rage && !was) ev.push({ k: 'rage' }); if (g.push <= -edge + 1 && !g.grit) { g.grit = true; g.charge = CHARGE; ev.push({ k: 'grit' }); }
}
// Un toque entre puntos adelanta el saque.
export function hurry(g) { if (g.state !== 'wait' || g.wait > 1 || g.wait <= 0.2) return false; g.wait = 0.2; return true; }
// Lo más útil que se puede decir después de perder: lo que más ha costado, con su número.
export function advice(g) {
  const l = g.log, n = Math.max(1, l.hits), shot = SHOTS.find((x) => x.id === g.foe.weak);
  return [
    [l.early / n * 1.4, l.early > 1, `Pegaste pronto ${l.early} veces. Espera a que el aro toque la bola.`],
    [l.late / n * 1.4, l.late > 1, `Se te pasaron ${l.late} bolas. Desliza un poco antes, cuando el aro llegue a la bola.`],
    [l.in / n, l.in > 2 && l.in > l.gap, `${l.in} de tus ${l.hits} golpes fueron a su círculo. Busca la parte iluminada.`],
    [0.3 - l.weak / n, true, `Prueba más ${{ drive: 'tiros', curl: 'efectos', drop: 'dejadas', lob: 'globos' }[shot.id]}: es su punto débil.`],
  ].filter((x) => x[1]).sort((a, b) => b[0] - a[0])[0][2];
}
