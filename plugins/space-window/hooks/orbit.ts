// Where the station is. The real ISS's position comes from wheretheiss.at now and then;
// between fixes (and with no network at all) a simple circular orbit at the ISS's
// inclination and period carries it on, anchored to the last fix, so the ground below
// glides smoothly instead of jumping.

import { skyFromWmo } from './shared/conditions'
import type { Sky } from './shared/conditions'

const RAD = Math.PI / 180
/** The ISS's orbital inclination, in degrees. */
const INCLINATION = 51.64
/** Its orbital period, in seconds. */
const PERIOD = 92.68 * 60
/** The Earth's sidereal rotation, in degrees a second. */
const EARTH_SPIN = 360 / 86164.1
/** The Earth's mean radius, in kilometers. */
export const EARTH_RADIUS = 6371

/** Where to fetch the ISS's position: free, no key, nothing about you is sent. */
export const ISS_URL = 'https://api.wheretheiss.at/v1/satellites/25544'
/** NOAA's planetary K index, for how bright the aurora is. */
export const KP_URL = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json'

/** A known position of the ISS: latitude and longitude at a time. */
export type Fix = { lat: number; lon: number; at: number }

/**
 * The orbit, as an anchor: the argument of latitude `u0` (radians, along the orbit from the
 * ascending node) and the ascending node's longitude `node0` (degrees) at time `t0` (ms).
 */
type Anchor = { u0: number; node0: number; t0: number }

const state: { anchor: Anchor; last?: Fix; altitude: number; kp: number; below?: Sky } = {
  // With no fix yet: an orbit that starts over Chicago's longitude at the start of 2026.
  anchor: { u0: 0, node0: -88, t0: Date.UTC(2026, 0, 1) },
  altitude: 420,
  kp: 2,
}

const norm = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180

/** The sub-point (lat, lon) in degrees at time `ms`. */
export const subPoint = (ms: number) => {
  const { u0, node0, t0 } = state.anchor
  const dt = (ms - t0) / 1000
  const u = u0 + ((2 * Math.PI) / PERIOD) * dt
  const i = INCLINATION * RAD
  const lat = Math.asin(Math.sin(i) * Math.sin(u)) / RAD
  const lon = norm(node0 + Math.atan2(Math.cos(i) * Math.sin(u), Math.cos(u)) / RAD - EARTH_SPIN * dt)
  return { lat, lon }
}

/** Initial bearing in degrees from one point to another along a great circle. */
export const bearing = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const f1 = a.lat * RAD
  const f2 = b.lat * RAD
  const dl = (b.lon - a.lon) * RAD
  const y = Math.sin(dl) * Math.cos(f2)
  const x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)
  return Math.atan2(y, x) / RAD
}

/** The point `km` along a great circle from `from` at `brg` degrees. */
export const travel = (from: { lat: number; lon: number }, brg: number, km: number) => {
  const d = km / EARTH_RADIUS
  const f1 = from.lat * RAD
  const t = brg * RAD
  const f2 = Math.asin(Math.sin(f1) * Math.cos(d) + Math.cos(f1) * Math.sin(d) * Math.cos(t))
  const l2 = from.lon * RAD + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(f1), Math.cos(d) - Math.sin(f1) * Math.sin(f2))
  return { lat: f2 / RAD, lon: norm(l2 / RAD) }
}

/** Great-circle distance in km. */
export const distance = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const f1 = a.lat * RAD
  const f2 = b.lat * RAD
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Where the station is at `ms`, and which way it's heading over the ground. */
export const station = (ms: number = Date.now()) => {
  const here = subPoint(ms)
  const ahead = subPoint(ms + 5000)
  return { ...here, heading: bearing(here, ahead), altitude: state.altitude, kp: state.kp }
}

/**
 * Anchors the orbit to a real fix: which way along the orbit it is (rising or falling in
 * latitude) comes from the previous fix, or from the model when there is none.
 */
export const takeFix = (fix: Fix) => {
  const i = INCLINATION * RAD
  const sinU = Math.max(-1, Math.min(1, Math.sin(fix.lat * RAD) / Math.sin(i)))
  const rising = state.last ? fix.lat >= state.last.lat : subPoint(fix.at + 1000).lat >= subPoint(fix.at).lat
  const u = rising ? Math.asin(sinU) : Math.PI - Math.asin(sinU)
  const node = fix.lon - Math.atan2(Math.cos(i) * Math.sin(u), Math.cos(u)) / RAD
  state.anchor = { u0: u, node0: node, t0: fix.at }
  state.last = fix
}

/** wheretheiss.at's reply. */
export const takeIss = (text: string) => {
  const j = JSON.parse(text) as { latitude?: number; longitude?: number; altitude?: number; timestamp?: number }
  if (typeof j.latitude !== 'number' || typeof j.longitude !== 'number') return
  if (typeof j.altitude === 'number') state.altitude = j.altitude
  takeFix({ lat: j.latitude, lon: j.longitude, at: typeof j.timestamp === 'number' ? j.timestamp * 1000 : Date.now() })
}

/** NOAA's K-index list, newest last: objects with a `Kp` (or, in its older format, rows of [time, Kp]). */
export const takeKp = (text: string) => {
  const rows = JSON.parse(text) as unknown[]
  const last = rows[rows.length - 1] as { Kp?: unknown } | unknown[] | undefined
  const kp = Number(Array.isArray(last) ? last[1] : last?.Kp)
  if (Number.isFinite(kp)) state.kp = kp
}

/**
 * Where to fetch the weather under the station: Open-Meteo's current conditions at the point
 * below it right now. Only the station's position is sent, nothing about you.
 */
export const belowUrl = (ms: number = Date.now()) => {
  const p = subPoint(ms)
  return `https://api.open-meteo.com/v1/forecast?latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}&current=weather_code,wind_speed_10m,wind_gusts_10m`
}

/** Open-Meteo's reply: the weather now under the station, for the Earth below to show. */
export const takeBelow = (text: string) => {
  const current = (JSON.parse(text) as { current?: { weather_code?: unknown; wind_speed_10m?: number; wind_gusts_10m?: number } }).current
  if (typeof current?.weather_code !== 'number') return
  state.below = skyFromWmo(current.weather_code, current.wind_speed_10m, current.wind_gusts_10m)
}

/** Sets the weather under the station directly (the site's playground previews a weather), or clears it. */
export const setBelow = (sky: Sky | undefined) => {
  state.below = sky
}

/** The weather under the station, once it has come in. */
export const weatherBelow = () => state.below
