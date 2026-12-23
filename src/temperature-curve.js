export function drawTemperatureCurve(allValues = []) {
  const wrapper = document.querySelector('.hourly-swiper .swiper-wrapper')
  const svg = wrapper?.querySelector('.temperature-curve')
  if (!svg) return
  const slides = [...wrapper.querySelectorAll('.hour-item')]
  if (slides.length < 2) { svg.innerHTML = ''; return }
  const values = slides.map(slide => Number(slide.dataset.temp))
  const scale = allValues.length ? allValues : values
  const low = Math.min(...scale), span = Math.max(4, Math.max(...scale) - low)
  const points = slides.map((slide, i) => ({
    x: slide.offsetLeft + slide.offsetWidth / 2,
    y: 26 - (values[i] - low) / span * 20
  }))
  const width = slides.at(-1).offsetLeft + slides.at(-1).offsetWidth
  if (!width) return
  let path = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], middle = (a.x + b.x) / 2
    path += ` C ${middle} ${a.y}, ${middle} ${b.y}, ${b.x} ${b.y}`
  }
  svg.setAttribute('viewBox', `0 0 ${width} 32`)
  svg.style.width = `${width}px`
  svg.innerHTML = `<defs>
    <linearGradient id="temperature-line" x1="0" y1="0" x2="1" y2="0">
      <stop stop-color="#72cfff"/><stop offset=".52" stop-color="#b3a7ff"/><stop offset="1" stop-color="#ffd29a"/>
    </linearGradient>
    </defs>
    <path d="${path}" fill="none" stroke="url(#temperature-line)" stroke-width="2.4" stroke-linecap="round"/>
    ${points.map(p => `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#c5caff" stroke="#30496c" stroke-width="1.5"/>`).join('')}`
}
