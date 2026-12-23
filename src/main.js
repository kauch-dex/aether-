import './style.css'
import './refinement.css'
import 'swiper/css'
import './design.css'
import './air.css'
import './performance.css'
import Swiper from 'swiper'
import { Capacitor } from '@capacitor/core'
import { Geolocation } from '@capacitor/geolocation'
import {
  createElement, LayoutGrid, Globe, Search, LocateFixed, X, Smartphone, Download,
  MapPin, Star, Thermometer, ArrowUp, ArrowDown, RefreshCw, Clock3,
  ChevronLeft, ChevronRight, CalendarDays, SlidersHorizontal, Wind, Droplets,
  Gauge, Eye, Sun, Sunrise, Sunset, CloudSun, Cloud, CloudRain, CloudLightning, CloudSnow, CloudFog
} from 'lucide'
import { brandMark } from './art.js'
import { weatherScene } from './scene-image.js'
import { airPanel, isAirMode } from './air-panel.js'
import { demoMode, popularCities, searchCities, reverseCity, getWeather, weatherKind, degree, localDate, hourlyTimeline } from './weather.js'

const app = document.querySelector('#app')
const iconNodes = { LayoutGrid, Globe, Search, LocateFixed, X, Smartphone, Download, MapPin,
  Star, Thermometer, ArrowUp, ArrowDown, RefreshCw, Clock3, ChevronLeft,
  ChevronRight, CalendarDays, SlidersHorizontal, Wind, Droplets, Gauge, Eye,
  Sun, Sunrise, Sunset, CloudSun, Cloud, CloudRain, CloudLightning, CloudSnow, CloudFog }
const iconsByName = Object.fromEntries(Object.entries(iconNodes).map(([name, node]) => [
  name.replace(/([a-z])([A-Z])/g, '$1-$2').replace(/([a-z])(\d)/g, '$1-$2').toLowerCase(), node
]))
const iconCache = new Map()
function icon(name, cls = '') {
  const key = `${name}|${cls}`
  if (!iconCache.has(key)) {
    const [tag, attrs, children] = iconsByName[name]
    iconCache.set(key, createElement([tag, {
      ...attrs, 'stroke-width': 1.8, class: `lucide lucide-${name} ${cls}`, 'aria-hidden': 'true'
    }, children]).outerHTML)
  }
  return iconCache.get(key)
}
const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch {} }
const sameCity = (a, b) => a && b && Math.abs(a.lat - b.lat) < .02 && Math.abs(a.lon - b.lon) < .02
function cachedWeather(target) {
  const entries = read('aether-weather-cache', [])
  return entries.find(entry => sameCity(entry.city, target)) ||
    (sameCity(read('aether-last-weather', null)?.city, target) ? read('aether-last-weather', null) : null)
}
function rememberWeather(target, result) {
  const entries = read('aether-weather-cache', []).filter(entry => !sameCity(entry.city, target))
  const entry = { city: target, data: result, savedAt: Date.now() }
  write('aether-weather-cache', [entry, ...entries].slice(0, 12))
  write('aether-last-weather', entry)
}
let city = read('aether-city', popularCities[0])
let saved = read('aether-saved', [])
let data = null, slider = null, installPrompt = null, requestId = 0, interacted = false, stale = false
let airMode = 'wind'
let hourSlides = [], mountedHours = 0, animateHero = false
let notice = '', searchTimer, searchId = 0, installHidden = read('aether-install-hidden', false)
const standalone = () => Capacitor.isNativePlatform() || new URLSearchParams(location.search).has('native') || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
const countryName = code => {
  if (!code) return ''
  try { return new Intl.DisplayNames(['ru'], { type: 'region' }).of(code) } catch { return code }
}
const weatherIcon = id => ({ clear: 'sun', cloud: id === 801 ? 'cloud-sun' : 'cloud', rain: 'cloud-rain', storm: 'cloud-lightning', snow: 'cloud-snow', fog: 'cloud-fog' })[weatherKind(id)]
const weatherSymbol = id => icon(weatherIcon(id), `weather-icon ${weatherKind(id)}`)
const dateLabel = () => localDate(data?.current.dt || Date.now()/1000, data?.offset || 0, { weekday: 'long', day: 'numeric', month: 'long' })
const timeLabel = dt => localDate(dt, data?.offset || 0, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
function shell() {
  app.innerHTML = `<header class="topbar">
    <div class="nav-wrap">
      <a class="brand" href="#" aria-label="Aether, обзор"><span class="brand-mark">${brandMark}</span><span class="brand-name">Aether<small>WEATHER</small></span></a>
      <nav class="main-nav" aria-label="Навигация">
        <button class="nav-item active" data-action="overview" aria-label="Обзор">${icon('layout-grid')}<span>Обзор</span></button>
        <button class="nav-item" data-action="cities" aria-label="Города">${icon('globe')}<span>Города</span></button>
      </nav>
      <div class="nav-actions">
        <button class="search-trigger" data-action="cities" aria-label="Поиск города">${icon('search')}<span>Поиск города</span><kbd>Ctrl K</kbd></button>
        <button class="icon-button location-button" data-action="locate" aria-label="Определить моё местоположение" title="Моё местоположение">${icon('locate-fixed')}</button>
      </div>
    </div>
  </header>
  <main class="page" id="overview"></main>
  <dialog id="city-dialog" class="glass-dialog">
    <div class="dialog-heading"><div><span class="eyebrow">МИР</span><h2>Поиск города</h2></div>
      <button class="icon-button" data-action="close-cities" aria-label="Закрыть">${icon('x')}</button></div>
    <label class="dialog-search">${icon('search')}<input id="city-search" placeholder="Введите название города" autocomplete="off" /></label>
    <div id="city-results" class="city-results"></div>
  </dialog>
  <dialog id="install-dialog" class="glass-dialog">
    <div class="dialog-heading"><h2>Установка Aether</h2><button class="icon-button" data-action="close-install" aria-label="Закрыть">${icon('x')}</button></div>
    <div id="install-help"></div>
  </dialog>
  <div id="toast" role="status" aria-live="polite"></div>`
}
function installCard() {
  if (standalone() || installHidden) return ''
  return `<section class="install-card">
    <button class="dismiss" data-action="dismiss-install" aria-label="Скрыть рекомендацию">${icon('x')}</button>
    <div class="install-icon">${icon('smartphone')}</div>
    <div class="install-title">Погода под рукой</div>
    <p>Установите Aether на экран устройства для быстрого доступа.</p>
    <button class="install-button" data-action="install">${icon('download')} Установить приложение</button>
  </section>`
}
function airMarkup() {
  if (!data) return ''
  const now = stale ? data.current.dt : Math.max(data.current.dt, Math.floor(Date.now() / 1000))
  const hours = hourlyTimeline(data.hourly, data.current, now)
  return airPanel(hours, data.daily, data.offset, airMode, icon)
}
function hourSlide(h, i, hours) {
  const dayKey = dt => new Date((dt + data.offset) * 1000).toISOString().slice(0, 10)
  const newDay = i > 0 && dayKey(h.dt) !== dayKey(hours[i - 1].dt)
  const caption = h.isNow ? timeLabel(h.dt) : newDay ? localDate(h.dt, data.offset, { day: 'numeric', month: 'short' }) : ''
  return `<div class="swiper-slide hour-item ${h.isNow ? 'first' : ''}" data-temp="${h.temp}" ${h.estimated ? 'title="Расчёт между точками прогноза"' : ''}>
    <span class="hour-time">${h.isNow ? 'Сейчас' : timeLabel(h.dt)}</span>
    ${weatherSymbol(h.weather.id)}<strong>${h.estimated ? '≈' : ''}${degree(h.temp)}</strong>
    <span class="hour-condition">${escape(h.weather.description || h.weather.main || '')}</span>
    ${caption ? `<small class="hour-date">${caption}</small>` : ''}
  </div>`
}
function onHourSlideChange(swiper) {
  if (swiper.activeIndex >= mountedHours - 4 && mountedHours < hourSlides.length) {
    const batch = hourSlides.slice(mountedHours, mountedHours + 12)
    mountedHours += batch.length
    swiper.slidesEl.insertAdjacentHTML('beforeend', batch.join(''))
    swiper.recalcSlides()
    swiper.update()
  }
  updateArrows()
}
function render() {
  slider?.destroy(true, true); slider = null
  const main = document.querySelector('main')
  if (!data) {
    main.innerHTML = `<div class="loading-panel"><span class="loading loading-spinner"></span><p>${escape(notice || 'Загружаем погоду…')}</p>
      ${notice ? '<button class="btn btn-sm" data-action="retry">Повторить</button>' : ''}</div>`
    return
  }
  const c = data.current, kind = weatherKind(c.weather[0].id)
  document.body.dataset.weather = kind
  const localHour = Number(localDate(c.dt, data.offset, { hour: '2-digit', hourCycle: 'h23' }))
  const night = c.sys?.sunrise && c.sys?.sunset
    ? c.dt < c.sys.sunrise || c.dt > c.sys.sunset
    : localHour < 6 || localHour >= 20
  document.body.dataset.night = String(night)
  const isSaved = saved.some(s => sameCity(s, city))
  const referenceTime = stale ? c.dt : Math.max(c.dt, Math.floor(Date.now() / 1000))
  const hours = hourlyTimeline(data.hourly, c, referenceTime)
  hourSlides = hours.map((h, i) => hourSlide(h, i, hours))
  mountedHours = Math.min(12, hourSlides.length)
  const hasEstimates = hours.some(h => h.estimated)
  const days = data.daily.slice(0, 7)
  const min = Math.min(...days.map(d => d.min)), max = Math.max(...days.map(d => d.max))
  const range = Math.max(1, max - min)
  const metric = (name, glyph, value, tone, level) => `<div class="metric ${tone}"><span class="metric-icon">${icon(glyph)}</span><div><span class="metric-label">${name}</span><strong>${value}</strong></div><span class="metric-meter" aria-hidden="true"><span style="width:${Math.max(4, Math.min(100, level))}%"></span></span></div>`
  main.innerHTML = `
    <div class="page-heading">
      <div><h1>Погода</h1><p class="date-line">${escape(dateLabel())}</p></div>
      <button class="updated" data-action="refresh" title="Обновить погоду"><span class="status-dot"></span>${demoMode ? 'Демо-данные' : stale ? 'Сохранённые данные' : 'Данные обновлены'} ${icon('refresh-cw')}</button>
    </div>
    <section class="hero ${animateHero ? 'enter' : ''}" aria-label="Текущая погода">
      ${weatherScene(kind, night)}
      <div class="hero-copy">
        <div class="hero-kicker"><span class="live-dot"></span> СЕЙЧАС</div>
        <div class="city-line">${icon('map-pin')}<h2>${escape(city.name)}</h2></div>
        <div class="country-line">${escape(countryName(city.country))}</div>
        <div class="temperature">${degree(c.main.temp)}<span>C</span></div>
        <div class="condition">${escape(c.weather[0].description)}</div>
        <div class="hero-meta"><span>${icon('thermometer')} Ощущается как ${degree(c.main.feels_like)}</span>
          ${days[0] ? `<span class="meta-divider"></span><span>${icon('arrow-up')} ${degree(days[0].max)} ${icon('arrow-down')} ${degree(days[0].min)}</span>` : ''}</div>
      </div>
      <button class="save-button ${isSaved ? 'saved' : ''}" data-action="save" aria-label="${isSaved ? 'Удалить из избранного' : 'Сохранить город'}" title="${isSaved ? 'Удалить из избранного' : 'Сохранить город'}">${icon('star')}</button>
      <div class="hero-aside">
        ${c.sys?.sunrise ? `<span class="sun-event">${icon('sunrise')}<span>Рассвет <strong>${timeLabel(c.sys.sunrise)}</strong></span></span>` : ''}
        ${c.sys?.sunset ? `<span class="sun-event">${icon('sunset')}<span>Закат <strong>${timeLabel(c.sys.sunset)}</strong></span></span>` : ''}
        <span class="local-clock">Местное время · ${timeLabel(c.dt)}</span>
      </div>
    </section>
    <section class="panel hourly-panel">
      <div class="section-heading"><div class="section-title"><span class="section-icon blue">${icon('clock-3')}</span><div><h2>Почасовой прогноз</h2><p>${hasEstimates ? 'Местное время · ≈ расчётные значения' : 'По местному времени'}</p></div></div>
      <div class="slider-controls"><button class="icon-button" data-action="prev" aria-label="Предыдущие часы">${icon('chevron-left')}</button><button class="icon-button" data-action="next" aria-label="Следующие часы">${icon('chevron-right')}</button></div></div>
      <div class="swiper hourly-swiper"><div class="swiper-wrapper">
        ${hourSlides.slice(0, mountedHours).join('')}
      </div></div>
    </section>
    ${airMarkup()}
    <div class="lower-grid">
      <section class="panel week-panel">
        <div class="section-heading"><div class="section-title"><span class="section-icon violet">${icon('calendar-days')}</span><div><h2>Прогноз на неделю</h2><p>${data.source === 'free' ? 'Пятидневный прогноз API' : 'Температура по дням'}</p></div></div></div>
        <div class="week-list">${days.map((d, i) => {
          const left = (d.min - min) / range * 100, width = Math.max(9, (d.max - d.min) / range * 100)
          return `<div class="day-row"><span class="day-name">${i === 0 ? 'Сегодня' : escape(localDate(d.dt, data.offset, { weekday: 'short' }))}</span>
            ${weatherSymbol(d.weather.id)}<span class="day-min">${degree(d.min)}</span><span class="range-track"><span style="left:${left}%;width:${Math.min(width,100-left)}%"></span></span><strong>${degree(d.max)}</strong></div>`
        }).join('')}</div>
      </section>
      <div class="side-stack">
        <section class="panel details-panel"><div class="section-heading"><div class="section-title"><span class="section-icon teal">${icon('sliders-horizontal')}</span><div><h2>Детали погоды</h2><p>Текущие показатели</p></div></div></div>
          <div class="metrics">
            ${metric('Ветер', 'wind', `${Math.round(c.wind.speed * 3.6)} км/ч`, 'blue', c.wind.speed * 3.6 / 60 * 100)}
            ${metric('Влажность', 'droplets', `${c.main.humidity}%`, 'cyan', c.main.humidity)}
            ${metric('Давление', 'gauge', `${c.main.pressure} гПа`, 'violet', c.main.pressure - 950)}
            ${metric('Видимость', 'eye', c.visibility != null ? `${(c.visibility/1000).toLocaleString('ru-RU')} км` : '—', 'amber', (c.visibility || 0) / 150)}
          </div>
        </section>
        ${installCard()}
      </div>
    </div>
    <footer>Aether Weather <span>·</span> ${demoMode ? 'Пример интерфейса' : 'Данные OpenWeatherMap'}</footer>`
  slider = new Swiper('.hourly-swiper', {
    slidesPerView: 'auto', spaceBetween: 10, grabCursor: true, watchOverflow: true,
    on: { slideChange: onHourSlideChange, resize: updateArrows }
  })
  updateArrows()
  animateHero = false
}
function updateArrows() {
  const prev = document.querySelector('[data-action="prev"]'), next = document.querySelector('[data-action="next"]')
  if (prev && next && slider) { prev.disabled = slider.isBeginning; next.disabled = slider.isEnd }
}
function toast(message) {
  const el = document.querySelector('#toast')
  el.textContent = message; el.classList.add('visible')
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('visible'), 4000)
}
async function loadCity(next, persist = true) {
  const id = ++requestId
  notice = ''
  const cached = !demoMode && cachedWeather(next)
  if (!navigator.onLine && cached) {
    city = cached.city; data = cached.data; stale = true
    if (persist) write('aether-city', city)
    render(); return
  }
  if (!data) render()
  try {
    const result = await getWeather(next)
    if (id !== requestId) return
    animateHero = !data || !sameCity(city, next)
    city = next; data = result; stale = false
    if (!demoMode) rememberWeather(next, result)
    if (persist) write('aether-city', city)
    render()
  } catch (e) {
    if (id !== requestId) return
    notice = e.message || 'Нет соединения с интернетом.'
    if (cached) {
      city = cached.city; data = cached.data; stale = true; render()
      toast('Нет связи. Показан последний сохранённый прогноз.')
    } else if (data) toast(notice); else render()
  }
}
function locate() {
  if (Capacitor.isNativePlatform()) {
    const marker = requestId
    Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10000 }).then(async position => {
      if (marker !== requestId) return
      const next = await reverseCity(position.coords.latitude, position.coords.longitude)
      if (marker === requestId) await loadCity(next)
    }).catch(() => { if (interacted) toast('Геолокация недоступна. Выберите город вручную.') })
    return
  }
  if (!navigator.geolocation) { toast('Геолокация недоступна в этом браузере.'); return }
  const marker = requestId
  navigator.geolocation.getCurrentPosition(async position => {
    if (marker !== requestId) return
    try {
      const next = await reverseCity(position.coords.latitude, position.coords.longitude)
      if (marker === requestId) await loadCity(next)
    } catch { toast('Не удалось определить название города.') }
  }, () => { if (interacted) toast('Геолокация недоступна. Выберите город вручную.') },
  { timeout: 10000, maximumAge: 300000 })
}
function showResults(items, label) {
  const results = document.querySelector('#city-results')
  results.innerHTML = `<div class="results-label">${escape(label)}</div>` + (items.length ? items.map((c, i) =>
    `<button class="city-result" data-action="choose" data-index="${i}"><span class="result-pin">${icon('map-pin')}</span>
      <span><strong>${escape(c.name)}</strong><small>${escape([c.state, countryName(c.country)].filter(Boolean).join(', '))}</small></span>${icon('chevron-right')}</button>`).join('') : '<p class="empty">Города не найдены.</p>')
  results._cities = items
}
function defaultResults() {
  const list = [...saved, ...popularCities.filter(c => !saved.some(s => sameCity(s, c)))]
  showResults(list, saved.length ? 'Избранные и популярные' : 'Популярные города')
}
function openCities() {
  const dialog = document.querySelector('#city-dialog'), input = document.querySelector('#city-search')
  input.value = ''; defaultResults(); dialog.showModal(); input.focus()
}
async function install() {
  document.querySelector('#install-help').innerHTML = `
    <p>Выберите приложение для своего устройства.</p>
    <div class="download-options">
      <a href="/downloads/Aether-Windows-Setup.exe" download>Скачать для Windows <small>Установщик .exe</small></a>
      <a href="/downloads/Aether-Android.apk" download>Скачать для Android <small>Приложение .apk</small></a>
    </div>
    <p>На iPhone откройте сайт в Safari и выберите «Поделиться» → «На экран Домой».</p>
    ${installPrompt ? '<button class="install-button" data-action="install-pwa">Установить веб-приложение</button>' : ''}`
  document.querySelector('#install-dialog').showModal()
}
async function installPwa() {
  if (installPrompt) {
    const prompt = installPrompt; installPrompt = null
    await prompt.prompt()
    await prompt.userChoice
    document.querySelector('#install-dialog').close()
  }
}
shell()
app.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]')
  if (!button) return
  const action = button.dataset.action
  if (['cities','choose','locate'].includes(action)) interacted = true
  switch (action) {
    case 'overview': window.scrollTo({ top: 0, behavior: 'smooth' }); break
    case 'cities': openCities(); break
    case 'close-cities': document.querySelector('#city-dialog').close(); break
    case 'choose': {
      const next = document.querySelector('#city-results')._cities[Number(button.dataset.index)]
      document.querySelector('#city-dialog').close(); await loadCity(next); break
    }
    case 'locate': locate(); break
    case 'save':
      if (saved.some(s => sameCity(s, city))) { saved = saved.filter(s => !sameCity(s, city)); toast('Город удалён из избранного') }
      else { saved.push(city); toast('Город сохранён') }
      write('aether-saved', saved)
      button.classList.toggle('saved', saved.some(s => sameCity(s, city)))
      button.setAttribute('aria-label', button.classList.contains('saved') ? 'Удалить из избранного' : 'Сохранить город')
      button.title = button.getAttribute('aria-label')
      break
    case 'prev': slider?.slidePrev(); break
    case 'next': slider?.slideNext(); break
    case 'air-mode':
      if (isAirMode(button.dataset.mode)) {
        airMode = button.dataset.mode
        document.querySelector('.air-panel').outerHTML = airMarkup()
        document.querySelector(`.air-tab[data-mode="${airMode}"]`)?.focus({ preventScroll: true })
      }
      break
    case 'air-scroll':
      document.querySelector('.air-scroll')?.scrollBy({
        left: Number(button.dataset.direction) * 320,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      })
      break
    case 'install': await install(); break
    case 'install-pwa': await installPwa(); break
    case 'close-install': document.querySelector('#install-dialog').close(); break
    case 'dismiss-install': installHidden = true; write('aether-install-hidden', true); button.closest('.install-card')?.remove(); break
    case 'retry': await loadCity(city); break
    case 'refresh': await loadCity(city); break
  }
})
document.querySelector('#city-search').addEventListener('input', event => {
  const query = event.target.value.trim(), id = ++searchId
  clearTimeout(searchTimer)
  if (!query) { defaultResults(); return }
  searchTimer = setTimeout(async () => {
    try {
      const results = await searchCities(query)
      if (id === searchId) showResults(results, demoMode ? 'Демо-каталог' : 'Результаты поиска')
    } catch { if (id === searchId) showResults([], 'Не удалось выполнить поиск') }
  }, 280)
})
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (!document.querySelector('#city-dialog').open && !document.querySelector('#install-dialog').open) openCities()
  }
})
for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('click', e => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  }
})
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e })
window.addEventListener('appinstalled', () => {
  installPrompt = null; installHidden = true
  document.querySelector('.install-card')?.remove()
  toast('Aether установлен')
})
window.addEventListener('online', () => { if (stale) loadCity(city, false) })
window.addEventListener('offline', () => { if (data && !demoMode) { stale = true; render() } })
loadCity(city, false)
if (navigator.onLine) locate()
