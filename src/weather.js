const env = import.meta.env || {}
const KEY = env.VITE_OPENWEATHER_API_KEY?.trim()
export const demoMode = !KEY
export const popularCities = [
  { name: 'Ташкент', country: 'UZ', lat: 41.3111, lon: 69.2797 },
  { name: 'Москва', country: 'RU', lat: 55.7558, lon: 37.6173 },
  { name: 'Алматы', country: 'KZ', lat: 43.2389, lon: 76.8897 },
  { name: 'Лондон', country: 'GB', lat: 51.5072, lon: -0.1276 },
  { name: 'Париж', country: 'FR', lat: 48.8566, lon: 2.3522 },
  { name: 'Нью-Йорк', country: 'US', lat: 40.7128, lon: -74.006 },
  { name: 'Токио', country: 'JP', lat: 35.6762, lon: 139.6503 },
  { name: 'Стамбул', country: 'TR', lat: 41.0082, lon: 28.9784 }
]
const api = 'https://api.openweathermap.org'
async function request(path, params) {
  const url = new URL(path, api)
  for (const [key, value] of Object.entries({ ...params, appid: KEY })) url.searchParams.set(key, value)
  const response = await fetch(url)
  if (!response.ok) {
    const error = new Error(response.status === 401 ? 'Проверьте ключ OpenWeatherMap и доступ к API.' : 'Не удалось получить данные OpenWeatherMap.')
    error.status = response.status
    throw error
  }
  return response.json()
}
export async function searchCities(query) {
  if (demoMode) {
    const q = query.toLocaleLowerCase()
    return popularCities.filter(c => c.name.toLocaleLowerCase().includes(q) || c.country.toLowerCase() === q)
  }
  const result = await request('/geo/1.0/direct', { q: query, limit: 6 })
  return result.map(c => ({ name: c.local_names?.ru || c.name, country: c.country, state: c.state, lat: c.lat, lon: c.lon }))
}
export async function reverseCity(lat, lon) {
  if (demoMode) return { name: 'Моё местоположение', lat, lon, country: '' }
  const [c] = await request('/geo/1.0/reverse', { lat, lon, limit: 1 })
  return { name: c?.local_names?.ru || c?.name || 'Моё местоположение', country: c?.country || '', lat, lon }
}
function groupForecast(list, offset) {
  const days = new Map()
  for (const item of list) {
    const date = new Date((item.dt + offset) * 1000).toISOString().slice(0, 10)
    const group = days.get(date) || []
    group.push(item); days.set(date, group)
  }
  return [...days.values()].map(items => {
    const midday = items.reduce((a, b) => {
      const distance = i => Math.abs(new Date((i.dt + offset) * 1000).getUTCHours() - 12)
      return distance(a) <= distance(b) ? a : b
    })
    const speeds = items.map(i => i.wind?.speed).filter(Number.isFinite)
    const gusts = items.map(i => i.wind?.gust).filter(Number.isFinite)
    const clouds = items.map(i => i.clouds?.all).filter(Number.isFinite)
    const rain = items.map(i => i.pop).filter(Number.isFinite)
    return { dt: midday.dt, min: Math.min(...items.map(i => i.main.temp_min)),
      max: Math.max(...items.map(i => i.main.temp_max)), weather: midday.weather[0],
      windSpeed: speeds.length ? speeds.reduce((a, b) => a + b, 0) / speeds.length : undefined,
      windGust: gusts.length ? Math.max(...gusts) : undefined,
      clouds: clouds.length ? clouds.reduce((a, b) => a + b, 0) / clouds.length : undefined,
      pop: rain.length ? Math.max(...rain) : undefined }
  })
}
export async function getWeather(city) {
  if (demoMode) return demoWeather(city)
  const coords = { lat: city.lat, lon: city.lon, units: 'metric', lang: 'ru' }
  const current = await request('/data/2.5/weather', coords)
  if (env.VITE_OPENWEATHER_MODE !== 'free') {
    try {
      const data = await request('/data/3.0/onecall', { ...coords, exclude: 'minutely,alerts' })
      return {
        current: { ...current, uvi: data.current?.uvi },
        hourly: data.hourly.map(i => ({ dt: i.dt, temp: i.temp, weather: i.weather[0], pop: i.pop,
          windSpeed: i.wind_speed, windGust: i.wind_gust, clouds: i.clouds })),
        daily: data.daily.map(i => ({ dt: i.dt, min: i.temp.min, max: i.temp.max, weather: i.weather[0],
          windSpeed: i.wind_speed, windGust: i.wind_gust, clouds: i.clouds, pop: i.pop })),
        offset: data.timezone_offset, source: 'onecall'
      }
    } catch (error) {
      if (![401, 403].includes(error.status)) throw error
      // The standard forecast remains available without a One Call subscription.
    }
  }
  const forecast = await request('/data/2.5/forecast', coords)
  const offset = forecast.city.timezone || current.timezone || 0
  return {
    current, offset, source: 'free',
    hourly: forecast.list.map(i => ({ dt: i.dt, temp: i.main.temp, weather: i.weather[0], pop: i.pop,
      windSpeed: i.wind?.speed, windGust: i.wind?.gust, clouds: i.clouds?.all })),
    daily: groupForecast(forecast.list, offset)
  }
}
function demoWeather(city) {
  const now = Math.floor(Date.now() / 1000)
  const offset = city.country === 'UZ' ? 18000 : 0
  const sunny = { id: 800, main: 'Clear', description: 'Ясно' }
  const clouds = { id: 801, main: 'Clouds', description: 'Небольшая облачность' }
  const rain = { id: 500, main: 'Rain', description: 'Небольшой дождь' }
  const seed = Math.abs(Math.round(city.lat * 10)) % 5
  const temp = 24 - seed
  return {
    source: 'demo', offset,
    current: { dt: now, main: { temp, feels_like: temp + 1, humidity: 42, pressure: 1014 },
      weather: [sunny], wind: { speed: 3.2, gust: 5.1 }, clouds: { all: 18 }, visibility: 10000, uvi: 4,
      sys: { sunrise: now - 18000, sunset: now + 18000 } },
    hourly: Array.from({ length: 24 }, (_, i) => ({
      dt: now + i * 3600, temp: temp + Math.round(3 * Math.sin(i / 4)) - Math.floor(i / 10),
      weather: i > 7 && i < 15 ? clouds : sunny, pop: i > 7 && i < 15 ? .25 : .05,
      windSpeed: 3.2 + Math.sin(i / 3) * 1.4, windGust: 5.1 + Math.sin(i / 3) * 1.8,
      clouds: i > 7 && i < 15 ? 65 : 18 + Math.round(8 * Math.sin(i / 4))
    })),
    daily: Array.from({ length: 8 }, (_, i) => ({
      dt: now + i * 86400, min: temp - 8 + i % 3, max: temp + 2 - i % 4,
      weather: [sunny, clouds, clouds, rain, clouds, sunny, sunny, clouds][i],
      windSpeed: 3.2 + i % 3 * .6, windGust: 5.1 + i % 3 * .8, clouds: 18 + i % 4 * 18, pop: i % 4 * .2
    }))
  }
}
export function weatherKind(id) {
  if (id >= 200 && id < 300) return 'storm'
  if (id >= 300 && id < 600) return 'rain'
  if (id >= 600 && id < 700) return 'snow'
  if (id >= 700 && id < 800) return 'fog'
  if (id === 800) return 'clear'
  return 'cloud'
}
export const degree = n => `${Math.round(n)}°`

// Keep the current observation first, then show forecasts in chronological
// order. Fill gaps between API points with explicitly marked estimates.
export function hourlyTimeline(hourly, current, now = current.dt, limit = 48) {
  const points = [...hourly]
    .filter(p => Number.isFinite(p.dt) && Number.isFinite(p.temp) && p.weather?.id && p.dt > now)
    .sort((a, b) => a.dt - b.dt)
  const result = [{ dt: now, temp: current.main.temp, weather: current.weather[0], isNow: true,
    windSpeed: current.wind?.speed, windGust: current.wind?.gust, clouds: current.clouds?.all }]
  let previous = result[0]
  for (const point of points) {
    if (point.dt <= previous.dt) continue
    const missing = Math.max(0, Math.ceil((point.dt - previous.dt) / 3600) - 1)
    for (let i = missing; i >= 1 && result.length < limit; i--) {
      const dt = point.dt - i * 3600
      const fraction = (dt - previous.dt) / (point.dt - previous.dt)
      const extras = Object.fromEntries(['windSpeed', 'windGust', 'clouds', 'pop'].map(key => [
        key, Number.isFinite(previous[key]) && Number.isFinite(point[key])
          ? previous[key] + (point[key] - previous[key]) * fraction : undefined
      ]))
      result.push({
        ...extras,
        dt,
        temp: previous.temp + (point.temp - previous.temp) * fraction,
        weather: fraction < .5 ? previous.weather : point.weather,
        estimated: true
      })
    }
    if (result.length >= limit) break
    result.push({ ...point, estimated: false })
    previous = point
  }
  return result
}

const dateFormatters = new Map()
export function localDate(dt, offset, options) {
  const key = JSON.stringify(options)
  let formatter = dateFormatters.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('ru-RU', { ...options, timeZone: 'UTC' })
    dateFormatters.set(key, formatter)
  }
  return formatter.format((dt + offset) * 1000)
}
