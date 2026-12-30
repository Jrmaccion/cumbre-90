// Ilustraciones en SVG: dragón, bestias y cofre.
import { SHOP } from './world.js';

const HATS = {
  scarf: '<path d="M62 128q38 20 76 0l3 13q-41 21-82 0Z" fill="#C8354A"/><path d="m120 138 15-4 9 32-15 3Z" fill="#A6273A"/>',
  glasses: '<g fill="#fff" fill-opacity=".25" stroke="#2B2320" stroke-width="3.5"><circle cx="80" cy="84" r="15"/><circle cx="120" cy="84" r="15"/><path d="M95 82q5-4 10 0" fill="none"/></g>',
  wizard: '<path d="M58 48q42-16 84 0l-6 8q-36-12-72 0Z" fill="#37356F"/><path d="M72 46 106-4l8 14 13 36q-28-9-55 0Z" fill="#4B489A"/><path d="m101 20 3 6 6 1-5 4 1 6-5-3-6 3 1-6-4-4 6-1Z" fill="#FFD76B"/>',
  crown: '<path d="m74 48-5-30 17 12 14-20 14 20 17-12-5 30q-26-7-52 0Z" fill="#F2BE45" stroke="#A87310" stroke-width="2"/><circle cx="100" cy="36" r="4" fill="#C8354A"/>',
};

// mood: sleep | ok | happy | eat
export function dragon({ stage, color = 'ember', hat = null, mood = 'ok', cracked = 0 }) {
  const [a, b, belly] = (SHOP.find((x) => x.id === color) || SHOP[0]).c;
  if (stage === 0) return `<svg viewBox="0 0 200 200" class="dragon ${mood}" role="img" aria-label="Huevo de dragón"><ellipse cx="100" cy="184" rx="58" ry="9" fill="#000" opacity=".18"/><path d="M40 178q12-18 26-10t30 2 34-4 30 12q-20 12-60 12t-60-12Z" fill="#8A6A43"/><g class="bob"><path d="M100 34c34 0 54 54 54 88a54 54 0 0 1-108 0c0-34 20-88 54-88Z" fill="${a}"/><path d="M100 34c34 0 54 54 54 88a54 54 0 0 1-34 50c20-40 14-100-20-138Z" fill="${b}" opacity=".5"/><g fill="${belly}" opacity=".75"><circle cx="80" cy="86" r="9"/><circle cx="116" cy="70" r="6"/><circle cx="70" cy="126" r="7"/><circle cx="104" cy="112" r="11"/><circle cx="124" cy="142" r="7"/></g>${cracked ? `<path d="m60 98 12 9 9-12 12 14 11-13 10 12${cracked > 1 ? ' 11-13 9 10 10-9' : ''}" fill="none" stroke="#3A1B0C" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}</g></svg>`;
  const w = [0, 0.62, 0.86, 1.08, 1.22][stage], h = [0, 0.55, 0.85, 1.1, 1.35][stage], old = stage === 4;
  const horn = old ? '#F2BE45' : belly;
  const wing = `<path d="M0 0C-14-34-44-50-70-48c10 10 10 20 4 30 10-2 18 2 20 14 10-6 20-2 24 10Z" fill="${b}"/><path d="M-4-2C-20-28-42-42-66-46M-6 2C-22-10-40-16-62-18" stroke="${a}" stroke-width="3" fill="none"/>`;
  const eye = (x) => mood === 'sleep' ? `<path d="M${x - 9} 86q9 7 18 0" fill="none" stroke="#2B1509" stroke-width="4" stroke-linecap="round"/>`
    : mood === 'happy' || mood === 'eat' ? `<path d="M${x - 9} 88q9-13 18 0" fill="none" stroke="#2B1509" stroke-width="4.5" stroke-linecap="round"/>`
      : `<g class="blink"><ellipse cx="${x}" cy="84" rx="8.5" ry="10.5" fill="#2B1509"/><circle cx="${x + 3}" cy="80" r="3.2" fill="#fff"/></g>`;
  return `<svg viewBox="0 0 200 200" class="dragon ${mood}" role="img" aria-label="Tu dragón">
    <ellipse cx="100" cy="188" rx="62" ry="8" fill="#000" opacity=".18"/><g class="bob">
    <path d="M128 168c30 10 48-6 42-32 14 26 2 52-34 50Z" fill="${a}"/><path d="m170 140-9-13 17-5 2 16Z" fill="${horn}"/>
    <g transform="translate(66 134) scale(${w})">${wing}</g><g transform="translate(134 134) scale(${-w} ${w})">${wing}</g>
    <ellipse cx="100" cy="150" rx="40" ry="37" fill="${a}"/><ellipse cx="100" cy="156" rx="25" ry="28" fill="${belly}"/>
    <path d="M78 148q22 7 44 0M76 160q24 7 48 0M80 172q20 6 40 0" stroke="${b}" stroke-opacity=".3" stroke-width="2.5" fill="none"/>
    <ellipse cx="74" cy="182" rx="16" ry="8.5" fill="${b}"/><ellipse cx="126" cy="182" rx="16" ry="8.5" fill="${b}"/>
    <path d="M62 142q-10 12 4 18M138 142q10 12-4 18" stroke="${b}" stroke-width="9" stroke-linecap="round" fill="none"/>
    <g transform="translate(70 54) scale(${h})"><path d="M0 0C-6-14-4-26-14-36 6-34 16-20 18-4Z" fill="${horn}"/></g><g transform="translate(130 54) scale(${-h} ${h})"><path d="M0 0C-6-14-4-26-14-36 6-34 16-20 18-4Z" fill="${horn}"/></g>
    <path d="M54 88 32 74l8 22-8 14 22-4ZM146 88l22-14-8 22 8 14-22-4Z" fill="${b}"/>
    <path d="M100 42c32 0 50 20 50 46 0 28-22 44-50 44S50 116 50 88c0-26 18-46 50-46Z" fill="${a}"/>
    ${stage > 1 ? `<path d="m100 38 8 14h-16ZM100 52l6 11H94Z" fill="${b}"/>` : ''}
    <path d="M100 96c20 0 31 7 31 17s-13 17-31 17-31-7-31-17 11-17 31-17Z" fill="${belly}"/><circle cx="90" cy="107" r="2.5" fill="${b}"/><circle cx="110" cy="107" r="2.5" fill="${b}"/>
    ${mood === 'eat' ? '<ellipse class="chomp" cx="100" cy="119" rx="13" ry="8" fill="#7A2230" stroke="#2B1509" stroke-width="2.5"/><g class="bite"><circle cx="100" cy="150" r="8" fill="#E9A93A"/><circle cx="97" cy="147" r="2.5" fill="#fff" opacity=".7"/></g>'
    : `<path d="M86 117q14 ${mood === 'sleep' ? 3 : 9} 28 0" fill="none" stroke="#2B1509" stroke-width="3" stroke-linecap="round"/>${mood === 'sleep' ? '' : '<path d="m91 119 3 6 4-5Z" fill="#fff"/>'}`}
    ${old ? `<path d="M88 129q12 26 24 0-12 6-24 0Z" fill="${horn}"/>` : ''}
    ${eye(80)}${eye(120)}<circle cx="64" cy="102" r="7" fill="#F4576A" opacity=".28"/><circle cx="136" cy="102" r="7" fill="#F4576A" opacity=".28"/>
    ${HATS[hat] || ''}</g>
    ${mood === 'sleep' ? '<g class="zz" fill="currentColor" font-family="ui-rounded, system-ui" font-weight="800"><text x="152" y="52" font-size="20">z</text><text x="166" y="34" font-size="26">z</text></g>' : ''}</svg>`;
}

const SHAPES = {
  blob: 'M60 14c30 0 44 22 44 50 0 26-14 42-44 42S16 90 16 64c0-28 14-50 44-50Z',
  rock: 'M34 22 62 12l28 14 14 34-8 38-34 8-38-6-12-40Z',
  cloud: 'M34 96a22 22 0 0 1-6-43 27 27 0 0 1 48-20 24 24 0 0 1 22 36 16 16 0 0 1-6 27Z',
  slime: 'M60 14c26 0 38 24 40 56 1 14 8 20 6 30-4 10-14 2-20 6-8 6-16-2-26 0s-18 6-26 0c-6-4-16 4-20-6-2-10 5-16 6-30 2-32 14-56 40-56Z',
};
export function beast(l, dead) {
  const xs = l.eyes === 1 ? [60] : l.eyes === 3 ? [38, 60, 82] : [44, 76], r = l.big || l.eyes === 1 ? 13 : 9;
  return `<svg viewBox="0 0 120 120" class="beast ${dead ? 'dead' : ''}" aria-hidden="true">
    ${l.horns ? `<path d="M34 32Q20 22 22 4q18 4 24 20ZM86 32q14-10 12-28-18 4-24 20Z" fill="#EFE3C6"/>` : ''}
    ${l.ears ? `<path d="M30 40 6 18l8 40ZM90 40l24-22-8 40Z" fill="${l.dark}"/>` : ''}
    <path d="${SHAPES[l.shape]}" fill="${l.body}"/><path d="M22 74q38 30 76 0-2 32-38 32T22 74Z" fill="${l.dark}" opacity=".55"/>
    ${xs.map((x) => dead ? `<path d="m${x - 6} 50 12 12m0-12-12 12" stroke="#1E1712" stroke-width="4" stroke-linecap="round"/>` : `<circle cx="${x}" cy="56" r="${r}" fill="#FFF6DC"/><circle cx="${x}" cy="58" r="${r / 2}" fill="#1E1712"/><path d="m${x - r - 2} ${56 - r + (x < 60 ? -3 : 3)} ${2 * r + 4} ${x < 60 ? 6 : x > 60 ? -6 : 0}" stroke="${l.dark}" stroke-width="5" stroke-linecap="round"/>`).join('')}
    <path d="M40 82q20 ${dead ? -9 : 12} 40 0" fill="none" stroke="#1E1712" stroke-width="4" stroke-linecap="round"/>
    ${dead ? '' : Array.from({ length: l.teeth }, (_, i) => { const x = 60 + (i - (l.teeth - 1) / 2) * 9; return `<path d="m${x - 4} 85 4 8 4-8Z" fill="#FFF6DC"/>`; }).join('')}</svg>`;
}

// Bestia mayor: aura, púas y corona. how: undefined | 'g' cae | 'p' se retira herida | 'j' sin marcador
export function boss(l, how) {
  const down = how === 'g', ray = Array.from({ length: 12 }, (_, i) => `<path d="M80 88 ${72 + (i % 2) * 2} ${i % 2 ? 8 : -2}h${16 - (i % 2) * 4}Z" transform="rotate(${i * 30} 80 88)"/>`).join('');
  return `<svg viewBox="0 0 160 170" class="boss ${down ? 'down' : ''}" aria-hidden="true">
    ${how ? '' : `<g class="aura" fill="#E9A93A" opacity=".38">${ray}</g>`}
    <ellipse cx="80" cy="160" rx="56" ry="7" fill="#000" opacity=".18"/>
    ${down ? '' : `<path d="M30 78 4 62l16 28-16 14 24 4ZM130 78l26-16-16 28 16 14-24 4Z" fill="${l.dark}"/>`}
    <svg x="16" y="34" width="128" height="128" viewBox="0 0 120 120" overflow="visible">${beast(l, down)}</svg>
    ${down ? '' : '<path d="m54 40-6-28 16 12 16-20 16 20 16-12-6 28q-26-6-52 0Z" fill="#F2BE45" stroke="#8A5C0C" stroke-width="2.5" stroke-linejoin="round"/><circle cx="80" cy="27" r="4.5" fill="#C8354A"/>'}
    ${how === 'p' ? '<g transform="rotate(-24 112 74)"><rect x="96" y="68" width="32" height="12" rx="6" fill="#F6E3C4" stroke="#B08A5A" stroke-width="1.5"/><path d="M107 71v6M112 71v6M117 71v6" stroke="#B08A5A" stroke-width="2"/></g>' : ''}</svg>`;
}

export const chest = (open) => `<svg viewBox="0 0 160 140" class="chest ${open ? 'open' : ''}" aria-hidden="true">
  ${open ? '<g class="rays" fill="#FFD76B" opacity=".55"><path d="m80 70-46-62 16-6ZM80 70 72 0h16ZM80 70l30-68 16 6Z"/></g>' : ''}
  <g ${open ? 'transform="translate(0 -20) rotate(-9 24 66)"' : ''}><path d="M22 66V52q0-26 26-26h64q26 0 26 26v14Z" fill="#8F5A2D"/><path d="M40 66V29q3-3 8-3h4v40ZM108 66V26h4q5 0 8 3v37Z" fill="#E9A93A"/></g>
  ${open ? '<path d="M26 66h108l-6 10H32Z" fill="#3A2310"/><g fill="#FFD76B"><circle cx="58" cy="66" r="9"/><circle cx="78" cy="61" r="10"/><circle cx="99" cy="66" r="9"/></g>' : ''}
  <path d="M18 68h124v50q0 8-8 8H26q-8 0-8-8Z" fill="#A86C38"/><path d="M40 68h12v58H40ZM108 68h12v58h-12Z" fill="#E9A93A"/><path d="M18 68h124v8H18Z" fill="#6E431F"/>
  <rect x="68" y="62" width="24" height="28" rx="5" fill="#F2C35B"/><circle cx="80" cy="74" r="4" fill="#3A2310"/><path d="M78 75h4l1 9h-6Z" fill="#3A2310"/></svg>`;

// Caldero: una burbuja por ingrediente echado.
const BUB = ['#E9A93A', '#D9531E', '#7FB77E', '#C96A8A', '#8FB7D9', '#F2D08A', '#A886C9', '#5CC79D'];
export const cauldron = (on) => `<svg viewBox="0 0 200 150" class="cauldron" aria-hidden="true">
  <path d="M78 146q-8-14 4-22 0 8 6 9 0-14 12-22-1 14 9 17 4-3 4-9 14 12 6 27Z" fill="#E8703A"/>
  <path d="M34 62h132q8 72-66 72T34 62Z" fill="#2B4A4E"/><path d="M52 126l-10 18h12l10-13ZM148 126l10 18h-12l-10-13Z" fill="#1D3538"/>
  <ellipse cx="100" cy="62" rx="70" ry="15" fill="#3C6468"/><ellipse cx="100" cy="62" rx="60" ry="10" fill="${on.some(Boolean) ? '#5E9C78' : '#1D3538'}"/>
  ${on.map((x, i) => (x ? `<circle class="bub" style="animation-delay:${-i * 0.37}s" cx="${100 + ((i % 2 ? 1 : -1) * (Math.floor((i + 1) / 2) * 25 - (on.length % 2 ? 0 : 12)))}" cy="${50 - (i % 3) * 11}" r="${11 - (i % 3) * 1.5}" fill="${BUB[i % BUB.length]}"/>` : '')).join('')}
  <path d="M44 74q4 34 30 48" fill="none" stroke="#5B8488" stroke-width="5" stroke-linecap="round"/></svg>`;
