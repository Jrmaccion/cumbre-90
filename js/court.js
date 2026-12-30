// La pista: una terraza de pádel al pie de la montaña. Se pinta una vez en un lienzo aparte y se reutiliza en cada fotograma.
// Cada bestia juega en su rincón: cielo, montañas y césped cambian con ella.
export const THEMES = {
  golem: { sky: ['#1B2C52', '#E58A5B'], peak: ['#41446F', '#2B2F55'], turf: ['#1F7F86', '#1A747B'], out: '#123F4A', lamp: '#FFC66B' },
  fog: { sky: ['#4C6A86', '#C3D3DC'], peak: ['#7F99AD', '#5F7B92'], turf: ['#2E7F92', '#297587'], out: '#1C4A5C', lamp: '#EAF6FF' },
  goblin: { sky: ['#17363F', '#8FB46A'], peak: ['#2F5C4B', '#1F4239'], turf: ['#237C66', '#1E715C'], out: '#123F35', lamp: '#FFD76B' },
  troll: { sky: ['#3A2140', '#E8795A'], peak: ['#6B3F5A', '#472A47'], turf: ['#2A7480', '#256975'], out: '#2C2A45', lamp: '#FFB46B' },
  slime: { sky: ['#2A2357', '#E58BA8'], peak: ['#5C4487', '#3D2F66'], turf: ['#2B6F93', '#266587'], out: '#22284F', lamp: '#FFC6D8' },
  owl: { sky: ['#0C1233', '#3E4C86'], peak: ['#2A3463', '#1A2248'], turf: ['#24598A', '#1F4F7D'], out: '#121C40', lamp: '#FFE08A' },
  wolf: { sky: ['#0F2236', '#7FA9C2'], peak: ['#4A6A84', '#2F4A62'], turf: ['#256E8C', '#206380'], out: '#132F45', lamp: '#DDF1FF' },
  doubt: { sky: ['#0A2A30', '#3E9A92'], peak: ['#1E5358', '#123C42'], turf: ['#1D7476', '#19686B'], out: '#0D3338', lamp: '#9FF0E0' },
};
const LINE = 'rgba(255,255,255,.82)', PAD = 20;

export function paintCourt(P, W, H, id, density) {
  const t = THEMES[id] || THEMES.golem, cv = document.createElement('canvas'); cv.width = (W + PAD * 2) * density; cv.height = (H + PAD * 2) * density;
  const c = cv.getContext('2d'); c.setTransform(density, 0, 0, density, PAD * density, PAD * density);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const poly = (pts, fill) => { c.beginPath(); pts.forEach((p) => c.lineTo(p.x, p.y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } };
  const shade = (x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const strip = (x0, z0, x1, z1, half, fill) => { const long = x0 === x1; poly(long ? [P(x0 - half, 0, z0), P(x0 + half, 0, z0), P(x1 + half, 0, z1), P(x1 - half, 0, z1)] : [P(x0, 0, z0 - half), P(x1, 0, z0 - half), P(x1, 0, z0 + half), P(x0, 0, z0 + half)], fill); };
  const far = P(0, 0, 1).y, bottom = P(0, 0, 0).y;
  // cielo, luna y cumbres nevadas
  c.fillStyle = shade(0, -PAD, 0, far, [0, t.sky[0]], [1, t.sky[1]]); c.fillRect(-PAD, -PAD, W + PAD * 2, far + PAD + 2);
  c.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { c.globalAlpha = 0.15 + rnd() * 0.5; c.beginPath(); c.arc(rnd() * W, rnd() * far * 0.55, 0.5 + rnd(), 0, 7); c.fill(); }
  c.globalAlpha = 0.16; c.beginPath(); c.arc(W * 0.79, far * 0.28, 24, 0, 7); c.fill(); c.globalAlpha = 0.92; c.beginPath(); c.arc(W * 0.79, far * 0.28, 12, 0, 7); c.fill(); c.globalAlpha = 1;
  const peak = (x, w, h, col) => { const y = far + 2; poly([{ x: x - w, y }, { x: x - w * 0.35, y: y - h * 0.55 }, { x: x - w * 0.22, y: y - h * 0.5 }, { x, y: y - h }, { x: x + w * 0.3, y: y - h * 0.52 }, { x: x + w * 0.42, y: y - h * 0.58 }, { x: x + w, y }], col); };
  const snow = (x, w, h) => { const y = far + 2 - h; poly([{ x, y }, { x: x + w * 0.15, y: y + h * 0.25 }, { x: x + w * 0.07, y: y + h * 0.2 }, { x: x + w * 0.02, y: y + h * 0.31 }, { x: x - w * 0.05, y: y + h * 0.21 }, { x: x - w * 0.12, y: y + h * 0.28 }], 'rgba(255,255,255,.88)'); };
  for (const [x, w, h] of [[W * 0.08, 110, far * 0.62], [W * 0.66, 130, far * 0.68], [W, 90, far * 0.5]]) { peak(x, w, h, t.peak[0]); snow(x, w, h); }
  for (const [x, w, h] of [[W * 0.34, 120, far * 0.52], [W * 0.92, 100, far * 0.36], [-6, 80, far * 0.32]]) peak(x, w, h, t.peak[1]);
  // terraza alrededor de la pista
  c.fillStyle = shade(0, far, 0, H, [0, t.out], [1, '#0B2329']); c.fillRect(-PAD, far, W + PAD * 2, H - far + PAD);
  // césped: franjas de corte, arena y luz de los focos
  const N = 10; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; poly([P(-1, 0, a), P(1, 0, a), P(1, 0, b), P(-1, 0, b)], t.turf[i % 2]); }
  c.save(); poly([P(-1, 0, 0), P(1, 0, 0), P(1, 0, 1), P(-1, 0, 1)]); c.clip();
  for (let i = 0; i < 420; i++) { const p = P(rnd() * 2 - 1, 0, rnd()); c.fillStyle = i % 2 ? 'rgba(255,240,205,.13)' : 'rgba(0,25,30,.13)'; c.beginPath(); c.ellipse(p.x, p.y, 1.7 * p.s, 0.9 * p.s, 0, 0, 7); c.fill(); }
  for (const z of [0.76, 0.2]) { const p = P(0, 0, z), g = c.createRadialGradient(0, 0, 10, 0, 0, 190); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.translate(p.x, p.y); c.scale(1, 0.72); c.fillStyle = g; c.fillRect(-300, -300, 600, 600); c.restore(); }
  for (const s of [-1, 1]) { const a = P(s, 0, 0.5), b = P(s * 0.62, 0, 0.5); c.fillStyle = shade(a.x, 0, b.x, 0, [0, 'rgba(0,20,28,.18)'], [1, 'rgba(0,20,28,0)']); c.fillRect(0, far, W, bottom - far); }
  c.restore();
  // líneas pintadas, con su perspectiva
  for (const z of [0.3, 0.8]) strip(-1, z, 1, z, 0.0045, LINE); strip(0, 0.3, 0, 0.8, 0.008, LINE);
  // laterales: cristal en los fondos y malla en el centro, como en una pista de verdad
  for (const s of [-1, 1]) {
    const wall = (z0, z1, y, fill) => poly([P(s, 0, z0), P(s, y, z0), P(s, y, z1), P(s, 0, z1)], fill); wall(0.76, 1, 0.34, 'rgba(190,236,240,.17)'); wall(0, 0.24, 0.34, 'rgba(190,236,240,.14)'); wall(0.24, 0.76, 0.24, 'rgba(8,30,36,.28)');
    c.strokeStyle = 'rgba(210,240,242,.2)'; c.lineWidth = 0.8; c.beginPath(); for (let z = 0.26; z < 0.75; z += 0.02) { const a = P(s, 0, z), b = P(s, 0.24, z); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); } for (const y of [0.06, 0.12, 0.18]) { const a = P(s, y, 0.24), b = P(s, y, 0.76); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); } c.stroke();
    c.lineCap = 'round'; for (const z of [0.24, 0.5, 0.76, 1]) { const y = z === 0.5 ? 0.24 : 0.34, a = P(s, 0, z), b = P(s, y, z); c.strokeStyle = '#0E2E35'; c.lineWidth = 4 * a.s; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    const a = P(s, 0, 0), b = P(s, 0, 1); c.strokeStyle = '#0E2E35'; c.lineWidth = 3; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.lineCap = 'butt';
  }
  // cristal del fondo, con juntas y reflejo
  const a = P(-1, 0, 1), b = P(1, 0.34, 1), w = b.x - a.x, h = a.y - b.y; c.fillStyle = shade(a.x, b.y, b.x, a.y, [0, 'rgba(215,244,246,.3)'], [0.45, 'rgba(190,236,240,.12)'], [1, 'rgba(215,244,246,.22)']); c.fillRect(a.x, b.y, w, h);
  c.save(); c.beginPath(); c.rect(a.x, b.y, w, h); c.clip(); c.fillStyle = 'rgba(255,255,255,.13)'; for (const x of [0.12, 0.2, 0.68]) poly([{ x: a.x + w * x, y: a.y }, { x: a.x + w * x + 34, y: b.y }, { x: a.x + w * x + 48, y: b.y }, { x: a.x + w * x + 14, y: a.y }], c.fillStyle); c.restore();
  c.strokeStyle = 'rgba(225,248,249,.55)'; c.lineWidth = 1.2; for (const x of [0.25, 0.5, 0.75]) { c.beginPath(); c.moveTo(a.x + w * x, a.y); c.lineTo(a.x + w * x, b.y); c.stroke(); } c.lineWidth = 2; c.strokeRect(a.x, b.y, w, h);
  return cv;
}
// Farolillos en las esquinas del fondo: lo único de la pista que se mueve.
export function lamps(c, P, id, clock, still) {
  const t = THEMES[id] || THEMES.golem; for (const s of [-1, 1]) { const p = P(s, 0.4, 1), f = still ? 1 : 1 + Math.sin(clock * 7 + s) * 0.05 + Math.sin(clock * 11.3 + s * 2) * 0.04, g = c.createRadialGradient(p.x, p.y, 1, p.x, p.y, 30 * f); g.addColorStop(0, `${t.lamp}CC`); g.addColorStop(0.25, `${t.lamp}44`); g.addColorStop(1, `${t.lamp}00`); c.fillStyle = g; c.fillRect(p.x - 32, p.y - 32, 64, 64); c.fillStyle = '#FFF8E2'; c.beginPath(); c.arc(p.x, p.y, 3.6, 0, 7); c.fill(); }
}
export const PADDING = PAD;
