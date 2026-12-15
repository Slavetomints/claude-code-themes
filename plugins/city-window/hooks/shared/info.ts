// What the welcome card says under the art: time, weather, where you are, effort,
// what the session has cost and how much of each rate-limit window is used.
// Each refresh reads one thing and writes it into `Info`; the card draws from that.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import type { EngineInterface } from 'claude-code'

import { skyFromNws, skyFromWmo } from './conditions'
import type { NwsWeather, Sky } from './conditions'

export type Repo = { name: string; branch: string; isDirty: boolean; ahead: number; behind: number }
export type Limit = { label: string; percent: number; resets: string }
export type Weather = {
  tempF: number
  tempC: number
  text: string
  place: string
  at: number
  /** What the sky is doing, for the window. */
  sky: Sky
  lat: number
  lon: number
  /** Who reported it: the National Weather Service, or Open-Meteo outside the US. */
  source: 'nws' | 'open-meteo'
}

export type Info = {
  version: string
  model: string
  effort: string
  cwd: string
  repo: Repo | undefined
  /** Minutes east of UTC, read once from the host's `date`. */
  utcOffset: number
  costUsd: number | undefined
  isCostApprox: boolean
  limits: Limit[]
  weather: Weather | undefined
  weatherNote: string
}

export const emptyInfo = (): Info => ({
  version: '',
  model: '',
  effort: '',
  cwd: '',
  repo: undefined,
  // A first guess until the host's `date` is read: the runtime's own zone, if it has one.
  utcOffset: -new Date().getTimezoneOffset(),
  costUsd: undefined,
  isCostApprox: false,
  limits: [],
  weather: undefined,
  weatherNote: '',
})

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** The wall clock at the host's offset, read off a shifted UTC date. */
const local = (ms: number, offset: number) => new Date(ms + offset * 60_000)

/**
 * A time zone's offset from UTC in minutes at a moment, daylight saving included, from the
 * runtime's own zone data. Undefined if the runtime has none.
 */
export const zoneOffset = (timeZone: string, ms: number): number | undefined => {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).formatToParts(new Date(ms))
    const name = parts.find(p => p.type === 'timeZoneName')?.value ?? ''
    if (name === 'GMT' || name === 'UTC') return 0
    const m = /([+-])(\d{1,2}):?(\d{2})?/.exec(name)
    if (m) return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0))
  } catch {
    // No zone data: the caller falls back.
  }
  return undefined
}

export const clockText = (ms: number, offset: number) => {
  const d = local(ms, offset)
  const h = d.getUTCHours()
  const m = String(d.getUTCMinutes()).padStart(2, '0')
  return `${h % 12 || 12}:${m}${h < 12 ? 'am' : 'pm'}`
}

export const dateText = (ms: number, offset: number) => {
  const d = local(ms, offset)
  return `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`
}

/** When a window resets: a time if it's within a day, otherwise a weekday. */
const resetText = (iso: string | undefined, now: number, offset: number) => {
  if (!iso) return ''
  const at = Date.parse(iso)
  if (Number.isNaN(at)) return ''
  return at - now < 24 * 3600_000 ? clockText(at, offset) : DAYS[local(at, offset).getUTCDay()]!
}

const limitLabel = (kind: string) => {
  const k = kind.toLowerCase()
  if (k.includes('five') || k.includes('5h') || k.includes('session')) return '5h'
  if (k.includes('seven') || k.includes('7d') || k.includes('week')) return '7d'
  return k.replace(/_/g, ' ')
}

// Open-Meteo's weather codes, said plainly.
const WMO: Record<number, string> = {
  0: 'clear',
  1: 'mostly clear',
  2: 'partly cloudy',
  3: 'overcast',
  45: 'fog',
  48: 'freezing fog',
  51: 'light drizzle',
  53: 'drizzle',
  55: 'heavy drizzle',
  56: 'freezing drizzle',
  57: 'freezing drizzle',
  61: 'light rain',
  63: 'rain',
  65: 'heavy rain',
  66: 'freezing rain',
  67: 'freezing rain',
  71: 'light snow',
  73: 'snow',
  75: 'heavy snow',
  77: 'snow grains',
  80: 'rain showers',
  81: 'rain showers',
  82: 'heavy showers',
  85: 'snow showers',
  86: 'heavy snow showers',
  95: 'thunderstorms',
  96: 'thunderstorms, hail',
  99: 'thunderstorms, hail',
}

export async function readClock($: EngineInterface, info: Info) {
  try {
    const { exitCode, stdout } = await $.process.run(['date', '+%z'], { timeoutMs: 5000 })
    const m = exitCode === 0 ? /^([+-])(\d{2})(\d{2})/.exec(stdout.trim()) : null
    if (m) info.utcOffset = (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]))
  } catch {
    // No `date` on the host: the clock reads UTC.
  }
}

export async function readRepo($: EngineInterface, info: Info) {
  try {
    const repo = await $.session.repo()
    if (!repo) {
      info.repo = undefined
      return
    }
    const { exitCode, stdout } = await $.process.run(['git', 'status', '--porcelain=v1', '--branch'], { cwd: repo.root, timeoutMs: 5000 })
    if (exitCode !== 0) return
    const [head = '', ...changes] = stdout.split('\n')
    // `## main...origin/main [ahead 1, behind 2]`, or `## HEAD (no branch)`.
    const branch = /^## (?:No commits yet on )?([^.\s]+)/.exec(head)?.[1] ?? 'detached'
    const name = repo.name ?? repo.root.split('/').pop() ?? ''
    info.repo = {
      name,
      branch,
      isDirty: changes.some(line => line.trim() !== ''),
      ahead: Number(/ahead (\d+)/.exec(head)?.[1] ?? 0),
      behind: Number(/behind (\d+)/.exec(head)?.[1] ?? 0),
    }
  } catch {
    info.repo = undefined
  }
}

export async function readUsage($: EngineInterface, info: Info) {
  try {
    const usage = await $.session.usage()
    info.costUsd = usage.cost?.usd
    info.isCostApprox = usage.cost?.hasUnknownPrice === true
    const now = Date.now()
    info.limits = usage.rateLimits.map(limit => ({
      label: limitLabel(limit.kind),
      percent: Math.round(limit.percentUsed),
      resets: resetText(limit.resetsAt, now, info.utcOffset),
    }))
  } catch {
    // Keep what was there.
  }
}

const WEATHER_KEY = 'weather'
const WEATHER_TTL = 15 * 60_000
const STATION_KEY = 'nwsStation'

// NWS asks every client to name itself. This names the mod and nothing about whoever runs it.
const NWS_HEADERS = { 'User-Agent': 'claude-code-themes (a Claude Code plugin)', Accept: 'application/geo+json' }

const toF = (c: number) => Math.round((c * 9) / 5 + 32)

/**
 * The latest observation from the National Weather Service station nearest to (lat, lon):
 * /points finds the station list, the first is the closest, and its latest observation says
 * what the sky is doing. The station is kept across sessions. Undefined outside the US.
 */
async function readNws($: EngineInterface, lat: number, lon: number) {
  const at = `${lat.toFixed(4)},${lon.toFixed(4)}`
  let station = (await $.store.get(STATION_KEY)) as { at: string; id: string } | undefined
  if (station?.at !== at) {
    const point = await $.http.fetch(`https://api.weather.gov/points/${at}`, { headers: NWS_HEADERS })
    if (!point.ok) return undefined
    const stationsUrl = JSON.parse(point.text).properties?.observationStations as string | undefined
    if (!stationsUrl) return undefined
    const list = await $.http.fetch(stationsUrl, { headers: NWS_HEADERS })
    if (!list.ok) return undefined
    const id = JSON.parse(list.text).features?.[0]?.properties?.stationIdentifier as string | undefined
    if (!id) return undefined
    station = { at, id }
    await $.store.set(STATION_KEY, station)
  }
  const obs = await $.http.fetch(`https://api.weather.gov/stations/${station.id}/observations/latest`, { headers: NWS_HEADERS })
  if (!obs.ok) return undefined
  const p = JSON.parse(obs.text).properties as {
    textDescription?: string | null
    temperature?: { value: number | null }
    windSpeed?: { value: number | null }
    windGust?: { value: number | null }
    presentWeather?: NwsWeather[]
    cloudLayers?: { amount?: string | null }[]
  }
  const text = (p.textDescription ?? '').trim()
  return {
    text: text.toLowerCase(),
    tempC: p.temperature?.value ?? null,
    sky: skyFromNws(text, p.presentWeather ?? [], p.cloudLayers ?? [], p.windSpeed?.value, p.windGust?.value),
  }
}

/**
 * Current conditions from Open-Meteo (no account, no key). Only the place you
 * name leaves the machine; nothing guesses where you are. Cached across sessions.
 */
/**
 * Reads the weather at `place` (a town, or "lat,lon"). `label` names it on the card when
 * `place` is coordinates, like a city theme's own city.
 */
export async function readWeather($: EngineInterface, info: Info, place: string, isForced = false, label?: string) {
  const wanted = place.trim()
  if (!wanted) {
    info.weather = undefined
    info.weatherNote = 'set a weather location in /config'
    return
  }
  const cached = (await $.store.get(WEATHER_KEY)) as (Weather & { query: string }) | undefined
  if (!isForced && cached?.query === wanted && cached.sky !== undefined && Date.now() - cached.at < WEATHER_TTL) {
    info.weather = cached
    info.weatherNote = ''
    return
  }
  try {
    const coords = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(wanted)
    let lat: number
    let lon: number
    let name: string
    if (coords) {
      lat = Number(coords[1])
      lon = Number(coords[2])
      name = label ?? wanted
    } else {
      // "Bozeman, Montana": the part after the comma picks among same-named towns.
      const [city = '', qualifier = ''] = wanted.split(',').map(s => s.trim())
      const geo = await $.http.fetch(`https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&format=json&name=${encodeURIComponent(city)}`)
      const results = ((geo.ok ? JSON.parse(geo.text) : {}).results ?? []) as {
        name: string
        latitude: number
        longitude: number
        admin1?: string
        country?: string
        country_code?: string
      }[]
      const q = qualifier.toLowerCase()
      const hit = results.find(r => !q || [r.admin1, r.country, r.country_code].some(v => v?.toLowerCase().startsWith(q))) ?? results[0]
      if (!hit) {
        info.weatherNote = `no place called "${wanted}"`
        return
      }
      lat = hit.latitude
      lon = hit.longitude
      name = hit.name
    }
    // The National Weather Service first; Open-Meteo where NWS has no station (outside the
    // US), or for the temperature when the station didn't report one.
    const nws = await readNws($, lat, lon).catch(() => undefined)
    let tempF: number
    let text: string
    let sky: Sky
    let source: Weather['source'] = 'nws'
    if (nws && nws.tempC !== null) {
      tempF = toF(nws.tempC)
      text = nws.text || 'weather'
      sky = nws.sky
    } else {
      const res = await $.http.fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m&temperature_unit=fahrenheit`,
      )
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const current = JSON.parse(res.text).current as { temperature_2m: number; weather_code: number; wind_speed_10m?: number; wind_gusts_10m?: number }
      tempF = Math.round(current.temperature_2m)
      if (nws) {
        text = nws.text || 'weather'
        sky = nws.sky
      } else {
        text = WMO[current.weather_code] ?? 'weather'
        sky = skyFromWmo(current.weather_code, current.wind_speed_10m, current.wind_gusts_10m)
        source = 'open-meteo'
      }
    }
    const weather: Weather = {
      tempF,
      tempC: Math.round(((tempF - 32) * 5) / 9),
      text,
      place: name,
      at: Date.now(),
      sky,
      lat,
      lon,
      source,
    }
    info.weather = weather
    info.weatherNote = ''
    await $.store.set(WEATHER_KEY, { ...weather, query: wanted })
  } catch {
    // Offline or the service is down: keep the last reading, if any.
    if (cached?.query === wanted && cached.sky !== undefined) info.weather = cached
    else info.weatherNote = 'weather unavailable'
  }
}
