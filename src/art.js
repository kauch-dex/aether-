export function weatherArt(kind) {
  const sun = ['clear', 'cloud'].includes(kind)
  return `<svg class="weather-art" viewBox="0 0 480 320" aria-hidden="true">
    <defs>
      <radialGradient id="aura"><stop stop-color="#fff1ac" stop-opacity=".85"/><stop offset=".46" stop-color="#ffe7a3" stop-opacity=".23"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient>
      <radialGradient id="sun" cx=".32" cy=".23" r=".85"><stop stop-color="#fffbe0"/><stop offset=".38" stop-color="#ffe6a0"/><stop offset=".75" stop-color="#ffbc64"/><stop offset="1" stop-color="#f6974e"/></radialGradient>
      <linearGradient id="cloud" x1=".25" y1="0" x2=".7" y2="1"><stop stop-color="#fff" stop-opacity=".97"/><stop offset=".42" stop-color="#dceeff" stop-opacity=".94"/><stop offset=".8" stop-color="#a1c9ee" stop-opacity=".88"/><stop offset="1" stop-color="#7eafe0" stop-opacity=".75"/></linearGradient>
      <linearGradient id="backcloud" x2="0" y2="1"><stop stop-color="#e8f5ff" stop-opacity=".75"/><stop offset="1" stop-color="#a9d1f5" stop-opacity=".25"/></linearGradient>
      <filter id="shadow" x="-30%" y="-40%" width="170%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="2"/></filter>
    </defs>
    <g opacity=".24" fill="none" stroke="#e9f6ff">
      <ellipse cx="270" cy="159" rx="157" ry="107" transform="rotate(-20 270 159)"/>
      <ellipse cx="270" cy="159" rx="185" ry="126" transform="rotate(-20 270 159)" stroke-opacity=".5"/>
    </g>
    ${sun ? `<circle cx="279" cy="132" r="132" fill="url(#aura)"/>
      <circle cx="279" cy="132" r="70" fill="#ffce82" opacity=".4" filter="url(#shadow)"/>
      <circle cx="279" cy="132" r="64" fill="url(#sun)"/>
      <path d="M231 111 A54 54 0 0 1 291 79" fill="none" stroke="#fffbea" stroke-opacity=".65" stroke-width="2.5" stroke-linecap="round"/>` : ''}
    <g opacity=".65" fill="#edf8ff">
      <path d="M103 97h41a9 9 0 0 0-10-9 15 15 0 0 0-27-2 7 7 0 0 0-4 11Z"/>
      <path d="M369 57h32a6 6 0 0 0-8-6 11 11 0 0 0-20-1 5 5 0 0 0-4 7Z" opacity=".65"/>
    </g>
    <g><path d="M115 229 C88 225 91 198 112 193 C116 172 137 159 158 167 C174 138 218 142 232 173 C254 168 275 185 274 205 C300 207 303 229 281 235 Z" fill="#548abe" opacity=".35" filter="url(#shadow)" transform="translate(4 12)"/>
      <path d="M115 224 C88 220 91 193 112 188 C116 167 137 154 158 162 C174 133 218 137 232 168 C254 163 275 180 274 200 C300 202 303 224 281 230 C242 235 148 232 115 224Z" fill="url(#cloud)" stroke="#eef8ff" stroke-opacity=".35"/>
      <path d="M116 191 Q128 165 157 169 Q182 140 207 153" fill="none" stroke="white" stroke-opacity=".55" stroke-width="2" stroke-linecap="round" filter="url(#soft)"/></g>
    ${['rain','storm'].includes(kind) ? '<g stroke="#b6e5ff" stroke-width="4" stroke-linecap="round" opacity=".85"><path d="m151 247 -6 13 m35 -10 -6 13 m36 -16 -6 13 m36 -15 -6 13"/></g>' : ''}
    ${kind === 'storm' ? '<path d="m224 210 -19 29 h16 l-11 27 36 -40 h-19 l10 -16Z" fill="#ffe083"/>' : ''}
    ${kind === 'snow' ? '<g fill="white"><circle cx="148" cy="253" r="4"/><circle cx="182" cy="265" r="4"/><circle cx="221" cy="249" r="5"/><circle cx="247" cy="270" r="3"/></g>' : ''}
    <g fill="white" opacity=".7"><circle cx="91" cy="139" r="2"/><circle cx="397" cy="131" r="2.5"/><circle cx="354" cy="242" r="1.8"/></g>
  </svg>`
}
export const brandMark = `<svg viewBox="0 0 44 44" aria-hidden="true"><defs><linearGradient id="brandBg" x2="1" y2="1"><stop stop-color="#6bafff"/><stop offset="1" stop-color="#3660d8"/></linearGradient></defs><rect width="44" height="44" rx="14" fill="url(#brandBg)"/><circle cx="19" cy="17" r="7" fill="#ffe3a0"/><path d="M12 30c-5 0-6-7-1-9 1-5 8-7 12-3 5-2 10 2 10 6 5 1 4 6-1 6Z" fill="#e7f5ff"/></svg>`
