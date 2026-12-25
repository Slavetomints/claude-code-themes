// What the welcome card says under the art: time, weather, where you are, effort,
// what the session has cost and how much of each rate-limit window is used.
// Each refresh reads one thing and writes it into `Info`; the card draws from that.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import { skyFromNws, skyFromWmo } from './conditions'
import type { NwsWeather, Sky } from './conditions'

/** The repository on the card: its name, branch, uncommitted changes, and commits ahead of and behind its upstream. */
export type Repo = { name: string; branch: string; isDirty: boolean; ahead: number; behind: number }
/** One usage limit on the card: its label (5h, 7d), how much is used, and when it resets. */
export type Limit = { label: string; percent: number; resets: string }
/** A weather reading for the card and the sky: the temperature in both units, its words, the place and its coordinates, when, and who reported it. */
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

/** Everything the welcome card's info box shows. */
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

/** An info box with nothing read yet. */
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

/** A time on a 12-hour clock ("9:05pm"), at an offset in minutes east of UTC. */
export const clockText = (ms: number, offset: number) => {
  const d = local(ms, offset)
  const h = d.getUTCHours()
  const m = String(d.getUTCMinutes()).padStart(2, '0')
  return `${h % 12 || 12}:${m}${h < 12 ? 'am' : 'pm'}`
}

/** A date as the card shows it ("Thu Dec 24"), at an offset in minutes east of UTC. */
export const dateText = (ms: number, offset: number) => {
  const d = local(ms, offset)
  return `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`
}

/** When a window resets: a time if it's within a day, otherwise a weekday. */
export const resetText = (iso: string | undefined, now: number, offset: number) => {
  if (!iso) return ''
  const at = Date.parse(iso)
  if (Number.isNaN(at)) return ''
  return at - now < 24 * 3600_000 ? clockText(at, offset) : DAYS[local(at, offset).getUTCDay()]!
}

/** A rate limit's short label: 5h for the five-hour window, 7d for the weekly one, otherwise its own name. */
export const limitLabel = (kind: string) => {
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

/** Minutes east of UTC from `date +%z`'s output, like `-0600`; undefined when it isn't one. */
export const offsetFromDate = (stdout: string) => {
  const m = /^([+-])(\d{2})(\d{2})/.exec(stdout.trim())
  return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : undefined
}

/** The branch and state from `git status --porcelain=v1 --branch`'s output. */
export const repoFromStatus = (stdout: string, name: string): Repo => {
  const [head = '', ...changes] = stdout.split('\n')
  // `## main...origin/main [ahead 1, behind 2]`, `## release/v1.2`, or `## HEAD (no branch)`.
  // A branch name can hold dots but never `..` or a space, so it ends at `...` or a space.
  const named = /^## (?:No commits yet on )?(.+?)(?:\.\.\.|\s|$)/.exec(head)?.[1]
  const branch = !named || head.startsWith('## HEAD (no branch)') ? 'detached' : named
  return {
    name,
    branch,
    isDirty: changes.some(line => line.trim() !== ''),
    ahead: Number(/ahead (\d+)/.exec(head)?.[1] ?? 0),
    behind: Number(/behind (\d+)/.exec(head)?.[1] ?? 0),
  }
}

/** The session's rate limits, for the info box. */
export const limitsFrom = (rateLimits: readonly { kind: string; percentUsed: number; resetsAt?: string }[], now: number, offset: number): Limit[] =>
  rateLimits.map(limit => ({
    label: limitLabel(limit.kind),
    percent: Math.round(limit.percentUsed),
    resets: resetText(limit.resetsAt, now, offset),
  }))

/** Where the last weather reading is stored between sessions. */
export const WEATHER_KEY = 'weather'
/** How long a stored weather reading is used before a new one is fetched: 15 minutes. */
export const WEATHER_TTL = 15 * 60_000
/** Where the nearest NWS station for the last location is stored between sessions. */
export const STATION_KEY = 'nwsStation'

/** Degrees Celsius to whole degrees Fahrenheit. */
export const toF = (c: number) => Math.round((c * 9) / 5 + 32)

/** `lat,lon` to four places, the form NWS's /points takes. */
export const nwsPoint = (lat: number, lon: number) => `${lat.toFixed(4)},${lon.toFixed(4)}`

/** The forecast office and grid square from NWS's /points reply, which name its station list. */
export const gridFrom = (text: string) => {
  // A point off the grid (at sea, outside the US) can come back with null grid values.
  const p = JSON.parse(text).properties as { gridId?: unknown; gridX?: unknown; gridY?: unknown } | null | undefined
  return typeof p?.gridId === 'string' && p.gridId && typeof p.gridX === 'number' && typeof p.gridY === 'number'
    ? { id: p.gridId, x: p.gridX, y: p.gridY }
    : undefined
}

/** The nearest station's id from NWS's station list: the first is the closest. */
export const stationFrom = (text: string) => JSON.parse(text).features?.[0]?.properties?.stationIdentifier as string | undefined

/** What the sky is doing, from a station's latest NWS observation. */
export const nwsFrom = (text: string) => {
  const p = JSON.parse(text).properties as {
    textDescription?: string | null
    temperature?: { value: number | null }
    windSpeed?: { value: number | null }
    windGust?: { value: number | null }
    presentWeather?: NwsWeather[]
    cloudLayers?: { amount?: string | null }[]
  }
  const words = (p.textDescription ?? '').trim()
  return {
    text: words.toLowerCase(),
    tempC: p.temperature?.value ?? null,
    sky: skyFromNws(words, p.presentWeather ?? [], p.cloudLayers ?? [], p.windSpeed?.value, p.windGust?.value),
  }
}

/** "lat,lon" as numbers, or undefined for a place name. */
export const coordsFrom = (place: string) => {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(place)
  return m ? { lat: Number(m[1]), lon: Number(m[2]) } : undefined
}

/** "Bozeman, Montana": the town to look up, and the part after the comma that picks among same-named ones. */
export const placeParts = (place: string) => {
  const [city = '', qualifier = ''] = place.split(',').map(s => s.trim())
  return { city, qualifier }
}

/** The two-letter US state codes, so `Portland, ME` finds Maine (the geocoder spells states out). */
const US_STATES: Record<string, string> = {
  al: 'alabama', ak: 'alaska', az: 'arizona', ar: 'arkansas', ca: 'california', co: 'colorado', ct: 'connecticut',
  de: 'delaware', dc: 'district of columbia', fl: 'florida', ga: 'georgia', hi: 'hawaii', id: 'idaho', il: 'illinois',
  in: 'indiana', ia: 'iowa', ks: 'kansas', ky: 'kentucky', la: 'louisiana', me: 'maine', md: 'maryland',
  ma: 'massachusetts', mi: 'michigan', mn: 'minnesota', ms: 'mississippi', mo: 'missouri', mt: 'montana',
  ne: 'nebraska', nv: 'nevada', nh: 'new hampshire', nj: 'new jersey', nm: 'new mexico', ny: 'new york',
  nc: 'north carolina', nd: 'north dakota', oh: 'ohio', ok: 'oklahoma', or: 'oregon', pa: 'pennsylvania',
  ri: 'rhode island', sc: 'south carolina', sd: 'south dakota', tn: 'tennessee', tx: 'texas', ut: 'utah',
  vt: 'vermont', va: 'virginia', wa: 'washington', wv: 'west virginia', wi: 'wisconsin', wy: 'wyoming',
}

/**
 * The best match in Open-Meteo's geocoding reply. The part after the comma is tried as a US
 * state code (`ME`), then a country code (`FR`), then the start of a state or country name
 * (`Ill`, `France`); with no match, or nothing after the comma, the geocoder's first result.
 */
export const placeFrom = (text: string, qualifier: string) => {
  const results = (JSON.parse(text).results ?? []) as {
    name: string
    latitude: number
    longitude: number
    admin1?: string
    country?: string
    country_code?: string
  }[]
  const q = qualifier.trim().toLowerCase()
  const state = US_STATES[q]
  const hit =
    (q &&
      ((state && results.find(r => r.country_code?.toLowerCase() === 'us' && r.admin1?.toLowerCase() === state)) ||
        (q.length === 2 && results.find(r => r.country_code?.toLowerCase() === q)) ||
        results.find(r => [r.admin1, r.country].some(v => v?.toLowerCase().startsWith(q))))) ||
    results[0]
  return hit ? { lat: hit.latitude, lon: hit.longitude, name: hit.name } : undefined
}

/** Open-Meteo's current conditions: the temperature, its words and its sky. */
export const openMeteoFrom = (text: string) => {
  const current = JSON.parse(text).current as { temperature_2m: number; weather_code: number; wind_speed_10m?: number; wind_gusts_10m?: number }
  return {
    tempF: Math.round(current.temperature_2m),
    text: WMO[current.weather_code] ?? 'weather',
    sky: skyFromWmo(current.weather_code, current.wind_speed_10m, current.wind_gusts_10m),
  }
}
