// The Earth seen from orbit, one point at a time: land or sea, what the ground looks like
// at that latitude in this month, the clouds over it, the real sun on it (day, the twilight
// band, night), and city lights on the night side.

import { isLand } from './land'
import { sunAt } from './shared/conditions'
import { mix } from './shared/pixels'

const hash = (a: number, b: number) => {
  const h = Math.imul(a, 374761393) + Math.imul(b, 668265263)
  const x = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

/** Smooth value noise in two dimensions, 0 to 1. */
export const noise = (x: number, y: number) => {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const a = hash(x0, y0)
  const b = hash(x0 + 1, y0)
  const c = hash(x0, y0 + 1)
  const d = hash(x0 + 1, y0 + 1)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}

/**
 * How cloudy a latitude usually is: the thunderstorm belt near the equator, clear skies
 * under the subtropical highs, the storm tracks of the middle latitudes.
 */
const usualCover = (lat: number) => {
  const a = Math.abs(lat)
  return 0.35 + 0.3 * Math.exp(-(((lat - 5) / 9) ** 2)) - 0.22 * Math.exp(-(((a - 25) / 8) ** 2)) + 0.25 * Math.exp(-(((a - 52) / 12) ** 2))
}

/** Cloud over a point, 0 (none) to 1 (thick), at time `ms`. `cover` overrides the usual. */
export const cloudAt = (lat: number, lon: number, ms: number, cover = usualCover(lat)) => {
  const drift = ms / 3_600_000
  // Weather drifts west in the tropics and east in the middle latitudes.
  const flow = Math.abs(lat) < 28 ? -drift * 1.2 : drift * 1.8
  const n = noise((lon + flow) * 0.11, lat * 0.16) * 0.62 + noise((lon + flow) * 0.37 + 40, lat * 0.45) * 0.38
  const edge = 1 - cover
  return Math.max(0, Math.min(1, (n - edge) / 0.12))
}

/** Latitude past which the ground is snowy in a month (0 to 11), in each hemisphere. */
const snowLine = (lat: number, month: number) => {
  const north = [42, 44, 50, 56, 62, 68, 70, 68, 62, 56, 50, 44]
  const south = [62, 62, 60, 56, 52, 48, 46, 48, 52, 56, 60, 62]
  return lat >= 0 ? north[month]! : south[month]!
}

/** The ground's own color by day: forest, savanna, desert, steppe, taiga, tundra, ice. */
const groundAt = (lat: number, lon: number, month: number) => {
  const a = Math.abs(lat)
  if (lat < -60 || (a > 72 && isLand(lat, lon))) return 0xeef2f6
  if (a > snowLine(lat, month)) return mix(0xe4eaf0, 0xc8d4de, noise(lon * 0.3, lat * 0.3) * 0.6)
  const v = noise(lon * 0.08, lat * 0.08)
  if (a < 12) return mix(0x2f6a2a, 0x4a7a32, v)
  if (a < 32) return v > 0.45 ? mix(0xc8a870, 0xd8b884, v) : mix(0x8a8a4a, 0xa89a5a, v)
  if (a < 52) return mix(0x5a7a3a, 0x7a7a4a, v)
  if (a < 66) return mix(0x2e4a2e, 0x3e5a36, v)
  return mix(0x8a8a7a, 0x9a988a, v)
}

const OCEAN = 0x1a4a8a
const OCEAN_DEEP = 0x123a72
const CLOUD = 0xf2f4f8
const CITY = 0xffc870

/** One point of the Earth as seen from orbit: its color, its cloud cover, how lit it is, and whether it's land. */
export type Sample = { color: number; cloud: number; light: number; isLand: boolean }

/**
 * The Earth at (lat, lon) at time `ms`, lit by the real sun. `cover` overrides the usual
 * cloudiness (near you, it's your weather); `isSnowing` whitens the land there.
 */
export const earthAt = (lat: number, lon: number, ms: number, month: number, cover?: number, isSnowing = false, nearness = 1): Sample => {
  const land = isLand(lat, lon)
  let day = land ? groundAt(lat, lon, month) : mix(OCEAN_DEEP, OCEAN, noise(lon * 0.05, lat * 0.05))
  if (land && isSnowing) day = mix(day, 0xeef2f6, 0.8)
  if (!land && Math.abs(lat) > 70) day = mix(day, 0xe0e8f0, Math.min(1, (Math.abs(lat) - 70) / 6))
  const cloud = cloudAt(lat, lon, ms, cover)
  day = mix(day, CLOUD, cloud * 0.92)
  const e = sunAt(lat, lon, ms).elevation
  // 0 at night, 1 in full day, through civil twilight.
  const light = Math.max(0, Math.min(1, (e + 6) / 14))
  let night = land ? 0x05070c : 0x03050a
  night = mix(night, 0x14171e, cloud * 0.8)
  let color = mix(night, day, light * light * (3 - 2 * light))
  // The twilight band glows orange where the sun is just at the horizon.
  if (e > -7 && e < 4) color = mix(color, 0xff8a4a, 0.32 * (1 - Math.abs(e + 1.5) / 5.5))
  // City lights on the night side, under thin cloud: small points, fewer toward the
  // horizon where the ground is far away (`nearness` is 1 below the station, 0 at the limb).
  if (land && light < 0.35 && cloud < 0.6) {
    const a = Math.abs(lat)
    const density = (a > 20 && a < 58 ? 0.05 : a < 20 ? 0.02 : 0.01) * (0.25 + 0.75 * nearness)
    if (hash(Math.floor(lat * 12), Math.floor(lon * 12)) < density) color = mix(color, CITY, (1 - light / 0.35) * (1 - cloud) * 0.95)
  }
  return { color, cloud, light, isLand: land }
}
