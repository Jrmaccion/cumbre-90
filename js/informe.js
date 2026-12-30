// Página que abre el nutricionista. Solo lee el enlace: no toca los datos guardados de la app.
import { decode, analyse, findings, SLOTS } from './report.js';
import { addDays } from './logic.js';

const box = document.querySelector('#informe');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const df = (o) => { const f = new Intl.DateTimeFormat('es-ES', o); return (d) => f.format(new Date(`${d}T12:00:00`)); };
const num = (n, d = 0) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }).format(n);
const long = df({ day: 'numeric', month: 'long' }), full = df({ day: 'numeric', month: 'long', year: 'numeric' }), wday = df({ weekday: 'long', day: 'numeric', month: 'long' }), wk = df({ weekday: 'short' });
const signed = (n) => `${n > 0.04 ? '+' : n < -0.04 ? '−' : ''}${num(Math.abs(n), 1)}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const hm = (h) => { const t = Math.round(h * 60); return `${Math.floor(t / 60)} h ${t % 60} min`; };

// Barras de una sola serie, con la cifra encima y la orientación como línea.
function bars(a, key, unit, refs, label, src) {
  const W = 340, H = 170, T = 22, B = 24, max = Math.max(1, ...a.days.map((d) => d[key]), ...refs) * 1.05, y = (v) => T + (1 - v / max) * (H - T - B), w = W / 7;
  return `<svg class="bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}. Las cifras están en el detalle por días.">
    ${refs.length > 1 ? `<rect class="band" x="0" width="${W}" y="${y(refs[1])}" height="${y(refs[0]) - y(refs[1])}"/>` : ''}
    ${refs.length === 1 ? `<line class="ref" x1="0" x2="${W}" y1="${y(refs[0])}" y2="${y(refs[0])}"/>` : ''}
    <line class="base" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>
    ${a.days.map((d, i) => { const x = i * w + w / 2, t = y(d[key]), h = H - B - t; return `${d.n && !d[key] ? `<text x="${x}" y="${H - B - 8}">0</text>` : d.n ? `<path class="${d.open ? 'open' : ''}" d="M${x - 12} ${H - B}v${-Math.max(0, h - 4)}q0-4 4-4h16q4 0 4 4v${Math.max(0, h - 4)}z"/><text class="v" x="${x}" y="${t - 6}">${num(d[key])}</text>` : `<text x="${x}" y="${H - B - 8}">–</text>`}<text x="${x}" y="${H - 6}">${esc(wk(d.date))}</text>`; }).join('')}
    </svg>
    <p class="key">${refs.length === 1 ? `<i class="dash"></i>${src}: ${num(refs[0])} ${unit}` : refs.length ? `<i class="area"></i>${src}: ${num(refs[0])} a ${num(refs[1])} ${unit}` : ''}</p>`;
}

function view(r) {
  const a = analyse(r), f = findings(r, a), end = addDays(r.f, 6), stat = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
  const src = r.b ? 'Menú pautado (estimación)' : 'Orientación de la app';
  const facts = [
    a.out && ['Comidas fuera de casa', a.out],
    a.sport && r.s && [`Días con ${esc(r.s.toLowerCase())}`, `${a.sport} de 7`],
    a.steps != null && ['Pasos al día', num(a.steps)], a.sleep != null && ['Sueño por noche', hm(a.sleep)],
    a.exercise != null ? ['Ejercicio en la semana', `${num(a.exercise)} min`] : a.trained ? ['Días con entreno o 30 min activos', `${a.trained} de 7`] : 0,
    a.water != null && ['Vasos de agua al día', num(a.water, 1)], a.kitchen && ['Días marcados sin picar tras la cena', `${a.kitchen} de 7`], a.cravings && ['Antojos superados', a.cravings],
  ].filter(Boolean);
  const day = (d) => `<section class="day"><div class="dayhead"><h3>${esc(cap(wday(d.date)))}</h3><p>${d.n ? `<b>${num(d.kcal)} kcal</b>, ${d.protein ? `${num(d.protein)} g de proteína` : 'proteína sin estimar'}` : 'Sin comidas apuntadas'}${d.open && d.n ? ' (día sin terminar)' : ''}</p></div>
    ${d.n ? `<table><thead><tr><th>Comida</th><th class="n">kcal</th><th class="n">Prot. (g)</th><th class="n">Fruta/verd.</th></tr></thead><tbody>${d.m.map((m, i) => [m, i]).sort((x, y) => (x[0][0] < 0 ? 9 : x[0][0]) - (y[0][0] < 0 ? 9 : y[0][0]) || x[1] - y[1]).map(([m]) => `<tr><td>${m[0] >= 0 || m[5] ? `<small>${[m[0] >= 0 && SLOTS[m[0]], m[5] && (m[5] === 3 ? 'fuera de casa' : m[5] === 2 ? 'del menú, con cambios' : 'del menú')].filter(Boolean).join(', ')}</small>` : ''}${esc(m[1])}</td><td class="n">${num(m[2])}</td><td class="n">${m[3] ? num(m[3]) : '–'}</td><td class="n">${m[4] ? num(m[4]) : '–'}</td></tr>`).join('')}</tbody></table>` : ''}
    ${(() => { const x = [d.v && `Fruta y verdura: ${num(d.v)}`, d.w != null && `Peso: ${num(d.w, 1)} kg`, d.s != null && `${num(d.s)} pasos`, d.j && r.s && esc(r.s), d.z != null && `Sueño: ${hm(d.z)}`, d.e != null ? `Ejercicio: ${num(d.e)} min` : d.t && 'Entreno o 30 min activos', d.a != null && `Agua: ${num(d.a)} vasos`].filter(Boolean); return x.length ? `<p class="extra">${x.join(' · ')}</p>` : ''; })()}</section>`;
  document.title = `Informe semanal, ${long(r.f)} a ${long(end)}`;
  return `${matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '<a class="back" href="./">Volver a Cumbre</a>' : ''}
    <header><h1>Informe semanal${r.n ? ` de ${esc(r.n)}` : ''}</h1><p>Del ${long(r.f)} al ${full(end)}</p></header>
    ${r.q ? `<section class="quote"><h2>Nota</h2><p>${esc(r.q).replaceAll('\n', '<br>')}</p></section>` : ''}
    ${a.base.length ? `<section><h2>Resumen</h2><div class="stats">
      ${stat(`${num(a.kcal)} kcal`, `al día de media${r.p ? ` (semana anterior: ${num(r.p[1])})` : ''}`)}${stat(`${num(a.protein)} g`, `de proteína al día${r.p ? ` (semana anterior: ${num(r.p[2])})` : ''}`)}
      ${stat(num(a.veg, 1), `raciones de fruta y verdura al día${r.y ? ` (objetivo: ${r.y})` : ''}`)}${stat(`${a.days.filter((d) => d.n).length} de 7`, `días con registro, ${num(a.meals, 1)} comidas al día`)}
      ${a.plan ? stat(`${a.plan.done} de ${a.plan.of}`, 'comidas del menú pautado, en los días con registro') : ''}
      ${r.w ? stat(`${num(r.w[1], 1)} kg`, `tendencia de peso (${signed(r.w[1] - r.w[0])} kg en la semana). Inicio: ${num(r.w[2], 1)}. Objetivo: ${num(r.w[3], 1)}`) : ''}</div>
      <p class="fine">Medias de los días con comidas apuntadas${a.excluded ? ', sin contar el día en curso' : ''}.</p></section>
    ${f.length ? `<section><h2>Para revisar en consulta</h2><ul class="find">${f.map((x) => `<li><b>${x.title}.</b> ${x.text}</li>`).join('')}</ul></section>` : ''}
    <section class="charts"><div><h2>Calorías por día</h2>${bars(a, 'kcal', 'kcal', r.o ? [r.o[0]] : [], 'Calorías por día', src)}</div><div><h2>Proteína por día (g)</h2>${bars(a, 'protein', 'g', r.o ? r.o.slice(1) : [], 'Proteína por día', src)}</div></section>
    <section><h2>Reparto por momento del día</h2><table><thead><tr><th>Momento</th><th class="n">Días</th><th class="n">kcal de media</th><th class="n">Prot. (g)</th><th class="n">% del total</th></tr></thead><tbody>${a.slots.map((s) => `<tr><td>${s.name}</td><td class="n">${s.days}</td><td class="n">${num(s.kcal)}</td><td class="n">${num(s.protein)}</td><td class="n">${num(s.share * 100)}</td></tr>`).join('')}</tbody></table>
      ${a.repeated.length ? `<p>Lo más repetido: ${a.repeated.map((x) => `${esc(x.name)} (${x.n})`).join(', ')}.</p>` : ''}</section>` : `<section><p>${a.days.some((d) => d.n) ? '' : 'No hay comidas apuntadas en esta semana.'}</p></section>`}
    ${facts.length ? `<section><h2>Hábitos</h2><table><tbody>${facts.map(([k, v]) => `<tr><td>${k}</td><td class="n">${v}</td></tr>`).join('')}</tbody></table></section>` : ''}
    <section><h2>Detalle por días</h2>${a.days.map(day).join('')}</section>
    <footer><button type="button" id="print">Imprimir o guardar en PDF</button>
      <p><b>Cómo leer estos datos.</b> Las cifras son estimaciones, hechas a ojo o con una foto, y pueden desviarse bastante. El momento del día puede deducirse de la hora de registro. ${r.b ? 'Las calorías y la proteína del menú las ha estimado la app a partir de sus raciones, sin contar el aceite.' : 'La orientación de calorías y proteína sale de una fórmula general de la app, no de una pauta profesional.'}</p>
      <p><b>Privacidad.</b> El contenido va dentro del propio enlace y no se guarda en ningún servidor. Quien tenga el enlace puede verlo: no lo reenvíes sin permiso.</p></footer>`;
}
async function show() {
  try { box.innerHTML = view(await decode(location.hash)); document.querySelector('#print').onclick = () => print(); }
  catch { box.innerHTML = `<header><h1>No se puede abrir el informe</h1></header><p>${typeof DecompressionStream === 'undefined' ? 'Este navegador es antiguo. Actualízalo o abre el enlace en otro.' : 'El enlace está incompleto, quizá porque se cortó al copiarlo. Pide que te lo envíen de nuevo.'}</p>`; }
}
addEventListener('hashchange', show); show();
