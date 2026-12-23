import { Window } from 'happy-dom'
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'

// Run against the built app with local weather fixtures.
const window = new Window({ url: 'http://localhost:5173' })
const current = {
  dt: Math.floor(Date.now() / 1000), main: { temp: 12, feels_like: 11, humidity: 60, pressure: 1014 },
  weather: [{ id: 800, description: 'Ясно' }], wind: { speed: 3, gust: 5 },
  clouds: { all: 10 }, visibility: 10000, sys: { sunrise: 1, sunset: 4102444800 }
}
const hourly = Array.from({ length: 48 }, (_, i) => ({
  dt: current.dt + (i + 1) * 3600, temp: 12 + i % 5, weather: current.weather,
  wind_speed: 3, wind_gust: 5, clouds: 10, pop: .1
}))
const daily = Array.from({ length: 8 }, (_, i) => ({
  dt: current.dt + i * 86400, temp: { min: 8, max: 16 }, weather: current.weather,
  wind_speed: 3, wind_gust: 5, clouds: 10, pop: .1
}))
window.fetch = async input => {
  const path = new URL(String(input)).pathname
  const body = path.includes('onecall') ? { hourly, daily, timezone_offset: 0, current }
    : path.endsWith('/weather') ? current : path.includes('/geo/') ? [] : {}
  return { ok: true, json: async () => body }
}
window.document.body.innerHTML = '<div id="app"></div>'
const bundle = readdirSync('dist/assets').find(name => /^index-.*\.js$/.test(name))
assert.ok(bundle, 'Build the app before running the UI smoke test')
try {
  window.eval(readFileSync(`dist/assets/${bundle}`, 'utf8'))
  await window.happyDOM.whenAsyncComplete()
  assert.ok(window.document.querySelector('.hero img.sky-scene'))
  assert.ok(window.document.querySelectorAll('.hour-item').length > 0)
  const slider = window.document.querySelector('.hourly-swiper').swiper
  assert.ok(slider, 'Hourly slider initialized')
  const initialCount = window.document.querySelectorAll('.hour-item').length
  if (initialCount === 12 && slider.slides.length === 12) {
    slider.activeIndex = 8
    slider.emit('slideChange')
    assert.ok(window.document.querySelectorAll('.hour-item').length > initialCount, 'More hours load on demand')
  }
  window.document.querySelector('[data-mode="rain"]').click()
  assert.equal(window.document.querySelector('.air-tab.selected')?.dataset.mode, 'rain')
  window.document.querySelector('[data-action="save"]').click()
  assert.ok(window.document.querySelector('.save-button.saved'))
  console.log('UI smoke test passed.')
} finally {
  await window.happyDOM.abort()
}
