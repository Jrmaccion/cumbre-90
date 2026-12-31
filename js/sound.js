// Sonidos cortos hechos al vuelo, sin archivos. Respetan el interruptor de silencio y no cortan la música.
const KEY = 'cumbre.mudo'; let ac = null, out = null;
export const muted = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export function toggleMute() { try { if (muted()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, '1'); } catch { /* sin almacenamiento */ } return muted(); }
export function wake() { // solo funciona dentro de un toque
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (!out) { out = ac.createGain(); out.gain.value = 0.22; out.connect(ac.destination); } if (ac.state !== 'running') ac.resume().catch(() => {}); } catch { ac = null; }
}
function tone(f0, f1, len, type = 'sine', vol = 1, wait = 0) {
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len);
}
const SOUNDS = {
  hit: (q = 1) => { tone(420 + q * 90, 160, 0.09, 'triangle', 1); if (q === 2) tone(1180, 1180, 0.16, 'sine', 0.35, 0.02); },
  foe: () => tone(300, 120, 0.09, 'triangle', 0.7), floor: (v = 1) => tone(150 + v * 40, 80, 0.06, 'sine', Math.min(0.8, 0.15 + v * 0.4)), wall: () => { tone(900, 640, 0.12, 'sine', 0.4); tone(1370, 1200, 0.1, 'sine', 0.2); },
  tick: () => tone(660, 660, 0.07, 'sine', 0.4), rage: () => { tone(150, 90, 0.35, 'sawtooth', 0.45); tone(98, 98, 0.4, 'triangle', 0.7, 0.1); },
  ready: () => { tone(520, 520, 0.1, 'sine', 0.5); tone(780, 780, 0.16, 'sine', 0.5, 0.08); }, power: () => { tone(130, 700, 0.3, 'sawtooth', 0.5); tone(260, 60, 0.35, 'square', 0.3, 0.05); },
  gap: (n = 1) => { const f = 587 * 2 ** (n / 6); tone(f, f, 0.12, 'triangle', 0.6); tone(f * 1.5, f * 1.5, 0.2, 'sine', 0.5, 0.07); }, // sube de tono con cada hueco seguido
  whiff: () => tone(240, 120, 0.12, 'sine', 0.3), point: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.6, i * 0.07)), lost: () => tone(240, 110, 0.35, 'triangle', 0.5),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.6, i * 0.1)),
};
export function play(id, x) { if (!ac || muted()) return; try { SOUNDS[id](x); } catch { /* el juego sigue sin sonido */ } }
