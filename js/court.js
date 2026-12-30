// Reglas de «La pista del dragón»: pádel contra un muro. Sin DOM ni reloj propio, para poder probarlo.
// La pista mide 360 de ancho; el alto se adapta a la pantalla.
export const W = 360, TIME = 150, BALLS = 3, R = 8;
const COLS = 6, BRICK = { w: 54, h: 20, gap: 4, top: 118 };
export const FIRE_AT = 6; // golpes seguidos para encender la bola

function wall(round) { // cada ronda, una fila más y ladrillos dobles arriba
  const rows = Math.min(5, 2 + round), out = [], x0 = (W - COLS * BRICK.w - (COLS - 1) * BRICK.gap) / 2;
  for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) {
    if (round % 3 === 2 && (r + c) % 4 === 3) continue; // huecos en damero
    const hp = r < round - 1 ? 2 : 1; out.push({ x: x0 + c * (BRICK.w + BRICK.gap), y: BRICK.top + r * (BRICK.h + BRICK.gap), w: BRICK.w, h: BRICK.h, hp, max: hp });
  }
  return out;
}
export function newGame(h = 560) {
  const g = { h, t: TIME, score: 0, balls: BALLS, rally: 0, best: 0, round: 1, over: false, live: false, pad: { x: W / 2, y: h - 92, w: 92 }, foe: { x: W / 2, y: 66, r: 36, dir: 1, hurt: 0 }, bricks: wall(1), ball: null };
  rest(g); return g;
}
function rest(g) { g.live = false; g.rally = 0; g.ball = { x: g.pad.x, y: g.pad.y - R - 8, vx: 0, vy: 0, fire: false }; }
export const multiplier = (g) => Math.min(5, 1 + Math.floor(g.rally / 4));
export const speed = (g) => Math.min(540, 330 + 6 * g.rally + 26 * (g.round - 1));
function aim(g, a) { const v = speed(g); g.ball.vx = Math.sin(a) * v; g.ball.vy = -Math.cos(a) * v; }

export function move(g, x) { g.pad.x = Math.max(g.pad.w / 2, Math.min(W - g.pad.w / 2, x)); if (!g.live && !g.over) g.ball.x = g.pad.x; }
export function serve(g) { if (g.live || g.over) return false; g.live = true; aim(g, g.pad.x > W / 2 ? -0.35 : 0.35); return true; }

// Avanza dt segundos y devuelve lo que ha pasado: { k: 'pad' | 'brick' | 'foe' | 'miss' | 'round' | 'over', x, y, pts }
export function step(g, dt) {
  const ev = [], b = g.ball, f = g.foe; if (g.over) return ev;
  f.hurt = Math.max(0, f.hurt - dt); f.x += f.dir * (34 + 10 * g.round) * dt; if (f.x < 60 || f.x > W - 60) { f.x = Math.max(60, Math.min(W - 60, f.x)); f.dir *= -1; }
  if (!g.live) return ev; // el reloj solo corre con la bola en juego
  g.t = Math.max(0, g.t - dt);
  const n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 4));
  for (let i = 0; i < n && g.live; i++) tick(g, dt / n, ev);
  if (g.t <= 0 && !g.over) { g.over = true; g.live = false; ev.push({ k: 'over' }); }
  return ev;
}
function tick(g, dt, ev) {
  const b = g.ball, p = g.pad, f = g.foe, add = (k, x, y, base) => { const pts = base * multiplier(g); g.score += pts; ev.push({ k, x, y, pts }); };
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); } else if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
  if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); }
  if (b.vy > 0 && b.y + R >= p.y && b.y < p.y + 12 && Math.abs(b.x - p.x) <= p.w / 2 + R) {
    g.rally++; g.best = Math.max(g.best, g.rally); b.y = p.y - R; b.fire = g.rally % FIRE_AT === 0;
    aim(g, Math.max(-1, Math.min(1, (b.x - p.x) / (p.w / 2))) * 1.02); ev.push({ k: 'pad', x: b.x, y: p.y, fire: b.fire }); return;
  }
  if (b.y > g.h + R) { g.balls--; ev.push({ k: 'miss', x: b.x, y: g.h }); if (g.balls <= 0) { g.over = true; g.live = false; ev.push({ k: 'over' }); } else rest(g); return; }
  const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy);
  if (d < f.r + R && !f.hurt) {
    const v = speed(g), nx = d ? dx / d : 0, ny = d ? dy / d : 1, dot = b.vx * nx + b.vy * ny; f.hurt = 0.5;
    if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; }
    steady(b, v); add('foe', b.x, b.y, 50);
  }
  for (const k of g.bricks) {
    const cx = Math.max(k.x, Math.min(k.x + k.w, b.x)), cy = Math.max(k.y, Math.min(k.y + k.h, b.y)), ex = b.x - cx, ey = b.y - cy;
    if (ex * ex + ey * ey > R * R) continue;
    if (b.fire) k.hp = 0; else { k.hp--; if (Math.abs(ex) > Math.abs(ey)) b.vx = Math.sign(ex || 1) * Math.abs(b.vx); else b.vy = Math.sign(ey || -b.vy) * Math.abs(b.vy); }
    steady(b, speed(g)); add('brick', k.x + k.w / 2, k.y + k.h / 2, 10);
    if (k.hp <= 0) g.bricks = g.bricks.filter((x) => x !== k);
    if (!g.bricks.length) { add('round', W / 2, 160, 100); g.round++; g.bricks = wall(g.round); p.w = Math.max(62, 92 - 8 * (g.round - 1)); if (b.y > 90) { b.y = Math.max(b.y, 260); b.vy = Math.abs(b.vy); } }
    break;
  }
}
// Rapidez constante y nunca casi horizontal, para que la bola no se quede dando vueltas.
function steady(b, v) {
  const s = Math.hypot(b.vx, b.vy) || 1; let y = b.vy / s, x = b.vx / s;
  if (Math.abs(y) < 0.4) { y = (y < 0 ? -1 : 1) * 0.4; x = (x < 0 ? -1 : 1) * Math.sqrt(1 - 0.16); }
  b.vx = x * v; b.vy = y * v;
}
