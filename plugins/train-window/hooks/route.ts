// The route the train runs: an endless strip of country, the same every time for the same
// stretch, so it can scroll forever without storing anything. The middle ground comes in
// stretches (fields, forest, a village, a river and its bridge, a station, a tunnel);
// behind them hills and mountains, colored by the season.

import type { Season } from './shared/season'

/** A kind of country the train passes through. */
export type Stretch = 'fields' | 'forest' | 'village' | 'river' | 'station' | 'tunnel'

/** How long a stretch of route is, in old pixels: longer than the window is wide. */
export const STRETCH = 240

/** How much of a tunnel stretch is under the hill: the middle, with daylight either side. */
export const TUNNEL = 70

const hash = (a: number, b = 0) => (Math.imul(Math.imul(a, 374761393) ^ Math.imul(b, 668265263), 1274126177) >>> 0) / 4294967296

/** Smooth 1-D value noise, 0 to 1. */
export const wave = (x: number, seed: number) => {
  const i = Math.floor(x)
  const f = x - i
  const s = f * f * (3 - 2 * f)
  return hash(i, seed) * (1 - s) + hash(i + 1, seed) * s
}

/** What stretch of country the route passes through at stretch number `n`. */
export const stretchAt = (n: number): Stretch => {
  const r = hash(n, 7)
  // Never two tunnels or two rivers in a row.
  const prev = hash(n - 1, 7)
  if (r < 0.07 && prev >= 0.07) return 'tunnel'
  if (r < 0.16 && !(prev >= 0.07 && prev < 0.16)) return 'river'
  if (r < 0.24) return 'station'
  if (r < 0.42) return 'village'
  if (r < 0.66) return 'forest'
  return 'fields'
}

/** The colors of the country in a season. */
export type Country = {
  grass: number
  grassDark: number
  crops: readonly [number, number]
  leaves: readonly number[]
  pine: number
  hill: number
  hillFar: number
  mountain: number
  snowCap: boolean
  ground: number
  blossom: boolean
  isSnowy: boolean
}

/** The country's colors and what grows in it, for the season and whether it's snowing. */
export const countryIn = (season: Season, isSnowing: boolean): Country => {
  const snowy = season === 'winter' || isSnowing
  const base: Record<Season, Country> = {
    spring: {
      grass: 0x7ac05a,
      grassDark: 0x5aa04a,
      crops: [0x8ad06a, 0x6a4a32],
      leaves: [0x8ad06a, 0x7ac05a, 0xf0b8d0],
      pine: 0x2f6a3a,
      hill: 0x6aa85a,
      hillFar: 0x8ab89a,
      mountain: 0x8a9ab0,
      snowCap: true,
      ground: 0x6a5a42,
      blossom: true,
      isSnowy: false,
    },
    summer: {
      grass: 0x5aa83a,
      grassDark: 0x4a8a32,
      crops: [0xe8c84a, 0xc8a83a],
      leaves: [0x3a8a3a, 0x4a9a3a, 0x2f7a32],
      pine: 0x1f5a2a,
      hill: 0x4a9a42,
      hillFar: 0x7aa88a,
      mountain: 0x7a8aa0,
      snowCap: false,
      ground: 0x7a6a48,
      blossom: false,
      isSnowy: false,
    },
    autumn: {
      grass: 0x8a9a4a,
      grassDark: 0x6a7a3a,
      crops: [0x8a6a42, 0x6a4a32],
      leaves: [0xe8833a, 0xd9534f, 0xe3b34c, 0xb8562e],
      pine: 0x2a4a2a,
      hill: 0x9a8a4a,
      hillFar: 0x9a9a8a,
      mountain: 0x8a8a9a,
      snowCap: true,
      ground: 0x6a4a32,
      blossom: false,
      isSnowy: false,
    },
    winter: {
      grass: 0xe8eef4,
      grassDark: 0xc8d4e0,
      crops: [0xe8eef4, 0xd0dae6],
      leaves: [0x6a5a4a, 0x5a4a3a],
      pine: 0x1e3a2e,
      hill: 0xdce4ec,
      hillFar: 0xc0ccd8,
      mountain: 0xa0aec0,
      snowCap: true,
      ground: 0xd8e0ea,
      blossom: false,
      isSnowy: true,
    },
  }
  const c = base[season]
  if (!snowy || season === 'winter') return c
  // Snow on the country in another season: white over everything but the evergreens.
  return { ...c, grass: 0xe8eef4, grassDark: 0xc8d4e0, crops: [0xe8eef4, 0xd0dae6], hill: 0xdce4ec, ground: 0xd8e0ea, snowCap: true, isSnowy: true }
}

export { hash }
