// La montaña: el sendero va del campo base a la cumbre y `progress` (0-1) sitúa al escalador.
const TRAIL = 'M38 282 C90 276 128 268 150 254 S96 232 122 218 S214 220 226 200 S160 184 182 168 S262 166 264 146 S222 130 238 116 S280 104 279 84';

export const scene = () => `
<svg class="scene" viewBox="0 0 390 310" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6F69"/><stop offset="1" stop-color="#123C39"/></linearGradient>
    <clipPath id="peak"><path d="M0 310 L58 252 L104 226 L150 178 L186 158 L232 104 L279 78 L312 112 L340 160 L390 206 V310Z"/></clipPath>
  </defs>
  <path d="M-10 232 L40 186 L78 206 L132 150 L176 186 L214 160 L262 192 L330 138 L400 190 V310 H-10Z" fill="#4C8D8B" opacity=".55"/>
  <g clip-path="url(#peak)">
    <rect width="390" height="310" fill="url(#rock)"/>
    <path d="M279 78 L312 112 L340 160 L390 206 V310 H330 L300 210 L306 160Z" fill="#0D302F" opacity=".45"/>
    <g fill="none" stroke="#BFE0D6" stroke-opacity=".2">
      <path d="M208 160 Q250 118 279 112 T348 160"/><path d="M160 200 Q230 142 279 138 T372 200"/>
      <path d="M118 232 Q220 172 284 168 T396 226"/><path d="M60 262 Q200 206 288 200 T400 252"/>
      <path d="M10 290 Q190 240 290 234 T400 280"/><path d="M-10 318 Q190 276 290 268 T400 306"/>
    </g>
    <path d="M200 70 H350 V128 L326 134 L312 118 L298 132 L284 114 L266 128 L254 112 L240 122 L220 124Z" fill="#F6F1E4"/>
  </g>
  <path d="${TRAIL}" fill="none" stroke="#F6F1E4" stroke-opacity=".6" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>
  <path id="done-trail" d="${TRAIL}" fill="none" stroke="#FF8A4C" stroke-width="4" stroke-linecap="round"/>
  <g id="camp-dots"></g>
  <path d="M279 79 V52" stroke="#F6F1E4" stroke-width="2.5" stroke-linecap="round"/><path d="M280 52 L304 59 L280 67Z" fill="#FF8A4C"/>
  <g id="climber"><circle r="12" fill="#FF8A4C" opacity=".35" class="pulse"/><circle r="7.5" fill="#FF8A4C" stroke="#fff" stroke-width="3"/></g>
</svg>`;

export function placeClimber(root, progress, camps) {
  const path = root.querySelector('#done-trail');
  if (!path) return;
  const len = path.getTotalLength();
  const at = (f) => path.getPointAtLength(len * f);
  path.style.strokeDasharray = `${len * progress} ${len}`;
  path.style.display = progress > 0.002 ? '' : 'none';
  const p = at(progress);
  root.querySelector('#climber').setAttribute('transform', `translate(${p.x} ${p.y})`);
  root.querySelector('#camp-dots').innerHTML = camps.slice(0, -1).map((c) => {
    const q = at(c.n / camps.length);
    return `<circle cx="${q.x}" cy="${q.y}" r="4" fill="${c.date ? '#FF8A4C' : '#174843'}" stroke="#F6F1E4" stroke-width="1.8"/>`;
  }).join('');
}
