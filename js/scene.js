// La montaña: el sendero va del campo base a la cumbre y `progress` (0-1) sitúa al escalador.
const TRAIL = 'M38 282 C90 276 128 268 150 254 S96 232 122 218 S214 220 226 200 S160 184 182 168 S262 166 264 146 S222 130 238 116 S280 104 279 84';

export const scene = () => `
<svg class="scene" viewBox="0 0 390 310" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6F69"/><stop offset="1" stop-color="#123C39"/></linearGradient>
    <clipPath id="peak"><path d="M0 310 L58 252 L104 226 L150 178 L186 158 L232 104 L279 78 L312 112 L340 160 L390 206 V310Z"/></clipPath>
  </defs>
  <g fill="#fff" class="stars">${[[30, 150, 1.2], [70, 120, 1], [118, 128, 1.5], [168, 108, 1], [206, 60, 1.3], [236, 26, 1], [328, 22, 1.5], [366, 66, 1.2], [346, 100, 1], [214, 14, .9], [20, 96, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
  <path d="M-20 150C60 90 120 170 200 110S330 60 410 110V150C330 110 290 130 220 160S70 160-20 200Z" fill="#7BE0B5" opacity=".16"/><path d="M-20 120C70 80 130 130 210 80S340 40 410 70V96C330 70 280 96 210 122S60 124-20 156Z" fill="#8FD6E8" opacity=".12"/>
  <circle cx="340" cy="46" r="17" fill="#FBF3DA"/><circle cx="333" cy="42" r="15" fill="#1B4A52" class="shade"/>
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
  <path d="M268 84 270 52h-4v-8h6v4h4v-4h6v4h4v-4h6v8h-4l2 32Z" fill="#1B2B33"/><path d="M276 66h6v8h-6Z" fill="#F2BE45" opacity=".5"/>
  <g id="beacon"><circle cx="279" cy="36" r="24" fill="#FFD76B" opacity=".25" class="pulse2"/><path d="M279 18c3 8 10 11 10 19a10 10 0 0 1-20 0c0-5 3-7 4-11 2 3 3 4 4 4 2-4 0-7 2-12Z" fill="#FF8A4C"/><path d="M279 32c2 3 5 5 5 8a5 5 0 0 1-10 0c0-3 3-5 5-8Z" fill="#FFE08A"/></g>
  <g id="climber"><circle r="12" fill="#FF8A4C" opacity=".35" class="pulse"/><circle r="7.5" fill="#FF8A4C" stroke="#fff" stroke-width="3"/></g>
</svg>`;

export function placeClimber(root, progress, camps) {
  const path = root.querySelector('#done-trail');
  if (!path) return;
  root.querySelector('#beacon').style.display = progress >= 1 ? '' : 'none';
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
