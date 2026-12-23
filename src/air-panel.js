import { localDate } from './weather.js'

const modes = {
  wind: { title: 'Ветер', subtitle: 'Скорость и порывы · м/с', key: 'windSpeed', icon: 'wind', unit: 'м/с', color: '#59d9df' },
  rain: { title: 'Осадки', subtitle: 'Вероятность осадков · %', key: 'pop', icon: 'cloud-rain', unit: '%', color: '#82b8ff' },
  cloud: { title: 'Облачность', subtitle: 'Покрытие неба облаками · %', key: 'clouds', icon: 'cloud', unit: '%', color: '#b5a7ff' }
}
const valueOf = (point, mode) => {
  const value = point[modes[mode].key]
  return Number.isFinite(value) ? value * (mode === 'rain' ? 100 : 1) : null
}
const format = (value, mode) => value == null ? '—' : mode === 'wind'
  ? value.toLocaleString('ru-RU', { maximumFractionDigits: 1 }) : String(Math.round(value))

function plot(points, mode, ceiling) {
  const width = points.length * 80, height = 100
  const y = value => 90 - Math.max(0, Math.min(ceiling, value)) / ceiling * 78
  const coords = points.map((p, i) => ({ x: i * 80 + 40, y: valueOf(p, mode) == null ? null : y(valueOf(p, mode)) }))
  const segments = []
  for (const p of coords) {
    if (p.y == null) { if (segments.at(-1)?.length) segments.push([]); continue }
    if (!segments.length) segments.push([])
    segments.at(-1).push(p)
  }
  function pathFor(segment) {
    if (!segment.length) return ''
    let path = `M ${segment[0].x} ${segment[0].y}`
    for (let i = 1; i < segment.length; i++) {
      const a = segment[i - 1], b = segment[i], mid = (a.x + b.x) / 2
      path += ` C ${mid} ${a.y}, ${mid} ${b.y}, ${b.x} ${b.y}`
    }
    return path
  }
  const lines = segments.filter(s => s.length).map(s => {
    const path = pathFor(s), first = s[0], last = s.at(-1)
    return `<path d="${path} L ${last.x} ${height} L ${first.x} ${height} Z" fill="url(#air-fill)"/>
      <path d="${path}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>
      ${s.map(p => `<circle cx="${p.x}" cy="${p.y}" r="3" fill="currentColor"/>`).join('')}`
  }).join('')
  const gusts = mode === 'wind' ? points.map((p, i) => ({ x: i * 80 + 40, y: Number.isFinite(p.windGust) ? y(p.windGust) : null })) : []
  const gustLines = []
  let gustSegment = []
  for (const p of gusts) {
    if (p.y == null) { if (gustSegment.length) gustLines.push(pathFor(gustSegment)); gustSegment = [] }
    else gustSegment.push(p)
  }
  if (gustSegment.length) gustLines.push(pathFor(gustSegment))
  return `<svg class="air-plot" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="air-fill" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".32"/><stop offset="1" stop-color="currentColor" stop-opacity=".025"/>
    </linearGradient></defs>
    ${lines}
    ${gustLines.map(p => `<path d="${p}" fill="none" stroke="currentColor" stroke-opacity=".65" stroke-width="2" stroke-dasharray="5 5"/>`).join('')}
  </svg>`
}

export function airPanel(hours, days, offset, mode, icon) {
  if (!Object.hasOwn(modes, mode)) mode = 'wind'
  const config = modes[mode]
  const points = hours.slice(0, 24)
  const values = points.map(p => valueOf(p, mode)).filter(v => v != null)
  const gusts = mode === 'wind' ? points.map(p => p.windGust).filter(Number.isFinite) : []
  const ceiling = mode === 'wind' ? Math.max(5, ...values, ...gusts) * 1.12 : 100
  const hasGusts = gusts.length > 0
  const tabs = Object.entries(modes).map(([key, item]) =>
    `<button class="air-tab ${mode === key ? 'selected' : ''}" data-action="air-mode" data-mode="${key}"
      aria-pressed="${mode === key}" aria-label="${item.title}" title="${item.title}">${icon(item.icon)}<span>${item.title}</span></button>`
  ).join('')
  const ticks = points.map(p => {
    const time = p.isNow ? 'Сейчас' : localDate(p.dt, offset, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    const value = valueOf(p, mode)
    return `<div class="air-tick"><span>${time}</span><strong>${p.estimated && value != null ? '≈' : ''}${format(value, mode)}</strong>
      <small>${config.unit}</small></div>`
  }).join('')
  const dayValues = days.slice(0, 7).map(d => valueOf(d, mode)).filter(v => v != null)
  const dayGusts = mode === 'wind' ? days.map(d => d.windGust).filter(Number.isFinite) : []
  const dayCeiling = mode === 'wind' ? Math.max(5, ...dayValues, ...dayGusts) * 1.1 : 100
  const daily = days.slice(0, 7).map((d, i) => {
    const value = valueOf(d, mode), gust = mode === 'wind' && Number.isFinite(d.windGust) ? d.windGust : null
    const label = i === 0 ? 'Сегодня' : localDate(d.dt, offset, { weekday: 'short' })
    const mainWidth = value == null ? 0 : Math.max(0, Math.min(100, value / dayCeiling * 100))
    const gustWidth = gust == null ? mainWidth : Math.max(mainWidth, Math.min(100, gust / dayCeiling * 100))
    return `<div class="air-day"><span>${label}</span><span class="air-day-track" aria-hidden="true">
      <i style="width:${gustWidth}%"></i><b style="width:${mainWidth}%"></b></span>
      <strong>${format(value, mode)}${gust == null ? '' : ` / ${format(gust, mode)}`} <small>${config.unit}</small></strong></div>`
  }).join('')
  return `<section class="panel air-panel" style="--air-color:${config.color}" aria-label="Воздух и осадки">
    <div class="air-heading"><div class="section-title"><span class="section-icon air-icon">${icon(config.icon)}</span>
      <div><h2>${config.title}</h2><p>${config.subtitle}</p></div></div>
      <div class="air-tabs" aria-label="Показатель погоды">${tabs}</div></div>
    <div class="air-layout">
      <div class="air-hourly">
        ${points.length && values.length ? `<div class="air-scroll" tabindex="0" aria-label="Почасовой график, прокрутка по горизонтали">
          <div class="air-chart" style="--air-count:${points.length}">
            <div class="air-ticks">${ticks}</div><div class="air-plot-grid">${plot(points, mode, ceiling)}</div>
          </div></div>
          <div class="air-legend"><span><i></i> ${mode === 'wind' ? 'Скорость' : config.title}</span>
            ${hasGusts ? '<span><i class="gust-key"></i> Порывы</span>' : ''}
            ${points.some(p => p.estimated) ? '<span class="air-estimate">≈ расчёт</span>' : ''}
            <div class="air-scroll-buttons">
              <button data-action="air-scroll" data-direction="-1" aria-label="Предыдущие часы">${icon('chevron-left')}</button>
              <button data-action="air-scroll" data-direction="1" aria-label="Следующие часы">${icon('chevron-right')}</button>
            </div></div>`
          : '<p class="air-empty">Для этого показателя пока нет данных.</p>'}
      </div>
      <div class="air-daily"><h3>По дням</h3>
        ${mode === 'wind' ? '<p>Скорость / порывы</p>' : ''}
        <div class="air-day-list">${daily}</div>
      </div>
    </div>
  </section>`
}
export const isAirMode = mode => Object.hasOwn(modes, mode)
