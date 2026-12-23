// A layered, resolution-independent landscape for the current weather.
export function weatherScene(kind, night = false) {
  const clearSky = kind === 'clear' || kind === 'cloud'
  const stars = Array.from({ length: 46 }, (_, i) =>
    `<circle cx="${470 + i * 137 % 720}" cy="${14 + i * 43 % 224}" r="${i % 7 === 0 ? 1.8 : .85}" opacity="${.35 + (i % 5) * .12}"/>`
  ).join('')
  return `<svg class="sky-scene" viewBox="0 0 1200 400" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="land-sky" x1="0" y1="0" x2=".8" y2="1">
        <stop stop-color="var(--sky-top)"/><stop offset=".52" stop-color="var(--sky-mid)"/><stop offset="1" stop-color="var(--sky-low)"/>
      </linearGradient>
      <radialGradient id="light-halo">
        <stop stop-color="#fffbea" stop-opacity=".95"/><stop offset=".22" stop-color="#fff0c0" stop-opacity=".7"/>
        <stop offset=".53" stop-color="#ffe8ae" stop-opacity=".22"/><stop offset="1" stop-color="#fff1c8" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="light-disc" cx=".28" cy=".22" r=".85">
        <stop stop-color="#fffef2"/><stop offset=".65" stop-color="#fff0bd"/><stop offset="1" stop-color="#ffd28a"/>
      </radialGradient>
      <radialGradient id="moon-halo">
        <stop stop-color="#d7eaff" stop-opacity=".65"/><stop offset=".4" stop-color="#9acaff" stop-opacity=".22"/><stop offset="1" stop-color="#91bcff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="ridge-far" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#b6d9ed" stop-opacity=".85"/><stop offset="1" stop-color="#6c9dc4" stop-opacity=".5"/>
      </linearGradient>
      <linearGradient id="ridge-mid" x1="0" y1="0" x2=".2" y2="1">
        <stop stop-color="var(--ridge-light)"/><stop offset="1" stop-color="var(--ridge-mid)"/>
      </linearGradient>
      <linearGradient id="ridge-front" x1="0" y1="0" x2=".15" y2="1">
        <stop stop-color="var(--ridge-mid)"/><stop offset="1" stop-color="var(--ridge-dark)"/>
      </linearGradient>
      <linearGradient id="valley-mist" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#d6ecff" stop-opacity=".3"/><stop offset="1" stop-color="#b1d5f2" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="cloud-fill" x1="0" y1="0" x2=".15" y2="1">
        <stop stop-color="#f4faff" stop-opacity=".88"/><stop offset="1" stop-color="#a5c6e4" stop-opacity=".15"/>
      </linearGradient>
      <filter id="cloud-warp" x="-15%" y="-30%" width="130%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency=".016" numOctaves="3" seed="8" result="noise"/>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="11" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="soft-haze"><feGaussianBlur stdDeviation="6"/></filter>
      <mask id="crescent"><rect width="1200" height="400" fill="white"/><circle cx="930" cy="69" r="42" fill="black"/></mask>
      <clipPath id="mountain-clip"><path d="M350 400 512 340 596 305 667 315 741 265 789 278 858 207 902 237 957 168 1005 224 1052 197 1116 252 1167 216 1200 240V400Z"/></clipPath>
    </defs>
    <path d="M0 0h1200v400H0z" fill="url(#land-sky)"/>
    ${night ? `<g fill="#e5f4ff">${stars}</g>
      <circle cx="906" cy="104" r="135" fill="url(#moon-halo)"/>
      <circle cx="906" cy="104" r="39" fill="#e7f4ff" mask="url(#crescent)"/>`
      : clearSky ? `<circle cx="906" cy="98" r="205" fill="url(#light-halo)"/>
      <circle cx="906" cy="98" r="44" fill="url(#light-disc)"/>
      <circle cx="906" cy="98" r="48" fill="none" stroke="#fff8d7" stroke-opacity=".45"/>
      <path d="M870 91a38 38 0 0 1 44-30" fill="none" stroke="#fffef1" stroke-width="2" stroke-opacity=".7" stroke-linecap="round"/>` : ''}
    <g fill="none" stroke="#e7f4ff" stroke-linecap="round" opacity=".23" filter="url(#soft-haze)">
      <path d="M440 127q135-25 269-16t185-14" stroke-width="8"/>
      <path d="M760 43q118 11 245-6t190-5" stroke-width="6"/>
      <path d="M460 215q128-19 243-14t179-20" stroke-width="9"/>
    </g>
    <g fill="url(#cloud-fill)" opacity=".7" filter="url(#cloud-warp)">
      <path d="M514 194q13-14 34-10 8-19 30-18 18-23 45-13 24-18 48 0 29-4 43 18 30-2 51 14z"/>
      <path d="M1010 153q13-14 32-12 12-22 35-16 20-22 45-10 25-9 44 10 23-3 34 13v15z"/>
    </g>
    <path d="M0 322 104 297 184 304 284 268 349 287 437 252 518 280 611 237 685 256 767 209 838 237 916 196 991 220 1068 182 1142 217 1200 200V400H0Z" fill="url(#ridge-far)"/>
    <path d="M0 310q250-17 450-3t390-20 360-18v49H0z" fill="url(#valley-mist)"/>
    <path d="M350 400 512 340 596 305 667 315 741 265 789 278 858 207 902 237 957 168 1005 224 1052 197 1116 252 1167 216 1200 240V400Z" fill="url(#ridge-mid)"/>
    <g clip-path="url(#mountain-clip)">
      <path d="m957 168-52 112 41-36 22 35 37-55-48-56Z" fill="#d9ecf6" opacity=".34"/>
      <path d="m957 168 17 89 53 80-22-113Z" fill="#284f80" opacity=".3"/>
      <path d="m858 207-52 89 48-34 20 27 28-52Z" fill="#e0eff8" opacity=".25"/>
      <path d="m1052 197-24 66 38-29 50 18Z" fill="#e0eff8" opacity=".24"/>
      <g fill="none" stroke="#d9edff" stroke-opacity=".2" stroke-width="1.3">
        <path d="m957 175-23 65-40 45-49 28m114-131-6 64 25 47 34 27m-57-127-25 70-51 48"/>
        <path d="m858 214-29 54-52 46m275-111-19 58-41 52m177-91-45 53-40 24"/>
      </g>
    </g>
    <path d="M0 400 0 363 99 348 183 356 276 329 344 343 415 319 481 339 548 306 611 330 679 296 736 316 805 287 861 304 922 266 976 297 1032 269 1096 291 1151 251 1200 272V400Z" fill="url(#ridge-front)"/>
    <path d="m0 394 113-24 77 10 99-26 82 17 103-28 86 26 97-31 73 22 102-36 87 22 102-39 91 24 88-39v108H0Z" fill="var(--ridge-dark)" opacity=".67"/>
    <path d="M0 365q210 18 420-12t390-20 390-13v45H0z" fill="url(#valley-mist)" opacity=".35"/>
    ${['rain','storm'].includes(kind) ? `<g stroke="#d9efff" stroke-width="2" stroke-linecap="round" opacity=".5">
      ${Array.from({length: 26}, (_, i) => `<path d="m${650 + i * 83 % 540} ${100 + i * 37 % 230} -8 18"/>`).join('')}</g>` : ''}
    ${kind === 'snow' ? `<g fill="white" opacity=".8">${Array.from({length: 35}, (_, i) => `<circle cx="${550 + i * 79 % 640}" cy="${18 + i * 47 % 340}" r="${1.5 + i % 3}"/>`).join('')}</g>` : ''}
  </svg>`
}
