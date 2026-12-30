// Gráfica de peso: puntos = báscula, línea = tendencia, discontinua = plan.
import { addDays, diffDays, plannedWeight, trend } from './logic.js';

const W = 350, H = 220, L = 34, R = 10, T = 12, B = 26;

export function weightChart(s, range, now, fmt) {
  const all = trend(s);
  let from = s.start, to = s.goalDate > now ? s.goalDate : now;
  if (range !== 'all') { from = addDays(now, -(range === 'm' ? 30 : 90)); to = now; if (from < s.start) { from = s.start; to = addDays(from, range === 'm' ? 30 : 90); } }
  const pts = all.filter((p) => p.date >= from && p.date <= to);
  const plan = [from, ...(s.goalDate > from && s.goalDate < to ? [s.goalDate] : []), to].map((d) => [d, plannedWeight(s, d)]);
  const vals = [...pts.flatMap((p) => [p.weight, p.trend]), ...plan.map((p) => p[1])];
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const step = [0.5, 1, 2, 5, 10, 20].find((x) => (hi - lo) / x <= 5) || 50;
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  if (hi === lo) hi += step;
  const span = Math.max(1, diffDays(from, to));
  const x = (d) => L + (diffDays(from, d) / span) * (W - L - R);
  const y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const ticks = []; for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(v);
  const dates = [0, 1, 2, 3].map((i) => addDays(from, Math.round((span * i) / 3)));
  const line = (a) => a.map(([d, v], i) => `${i ? 'L' : 'M'}${x(d).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const last = pts.at(-1);
  return {
    pts, x, y,
    svg: `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución del peso. Los valores están en el historial de abajo.">
      ${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmt.num(v, step < 1 ? 1 : 0)}</text>`).join('')}
      ${dates.map((d, i) => `<text x="${x(d)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}">${range === 'all' ? fmt.monthYear(d) : fmt.short(d)}</text>`).join('')}
      <path d="${line(plan)}" class="plan"/>
      ${pts.map((p) => `<circle cx="${x(p.date)}" cy="${y(p.weight)}" r="${pts.length > 60 ? 1.6 : 2.6}" class="raw"/>`).join('')}
      <path d="${line(pts.map((p) => [p.date, p.trend]))}" class="trend"/>
      ${last ? `<circle cx="${x(last.date)}" cy="${y(last.trend)}" r="5" class="last"/>` : ''}
      <g class="cross" hidden><line y1="${T}" y2="${H - B}"/><circle r="5" class="last"/></g>
    </svg>`,
  };
}

export function bindChart(box, c, fmt) {
  const svg = box.querySelector('svg'), tip = box.querySelector('.tip'), cross = svg.querySelector('.cross');
  if (!c.pts.length) return;
  const move = (e) => {
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const p = c.pts.reduce((a, b) => (Math.abs(c.x(b.date) - px) < Math.abs(c.x(a.date) - px) ? b : a));
    const cx = c.x(p.date);
    cross.removeAttribute('hidden');
    cross.querySelector('line').setAttribute('x1', cx); cross.querySelector('line').setAttribute('x2', cx);
    cross.querySelector('circle').setAttribute('cx', cx); cross.querySelector('circle').setAttribute('cy', c.y(p.trend));
    tip.hidden = false;
    tip.innerHTML = `<b>${fmt.num(p.trend, 1)} kg</b> tendencia<br><b>${fmt.num(p.weight, 1)} kg</b> báscula<br><span>${fmt.short(p.date)}</span>`;
    tip.style.left = `${Math.min(r.width - tip.offsetWidth, Math.max(0, (cx / W) * r.width - tip.offsetWidth / 2))}px`;
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('hidden', ''); };
  svg.addEventListener('pointerdown', move);
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('pointercancel', hide);
}
