// Renders the city theme's preview images for every city in cities/index.ts into
// assets/city-window/<city>/: the window through the seasons and the hours, in a spread of
// weathers, and the welcome card. A new city gets its previews with no edits here.
// Run through tools/preview.sh.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { CITIES } from './.build/cities/index.ts'
import type { City } from './.build/shared/city.ts'
import { CLEAR, PRESETS } from './.build/shared/conditions.ts'
import type { Phase } from './.build/shared/conditions.ts'
import { rng } from './.build/shared/pixels.ts'
import type { Season } from './.build/shared/season.ts'
import { makeSkyline, paintSkyline, skylineCells, stepSkyline, strikeSkyline } from './.build/shared/skyline.ts'

/** The day the previews are drawn on (a city's fireworks follow the weekday), so reruns match. */
const FIXED_DAY = Date.parse('2026-07-04T21:00:00')
const ROOT = join(import.meta.dirname, '..', 'assets', 'city-window')
const TMP = join(import.meta.dirname, '.build', 'frames')
const CW = 8
const CH = 16
const covers = (cp: number, x: number, y: number) => {
  const L = x < CW / 2
  const T = y < CH / 2
  switch (cp) {
    case 0x2580: return T
    case 0x2582: return y >= (CH * 3) / 4
    case 0x2586: return y >= CH / 4
    case 0x258c: return L
    case 0x2598: return L && T
    case 0x259d: return !L && T
    case 0x2596: return L && !T
    case 0x2597: return !L && !T
    case 0x259a: return L === T
    case 0x259e: return L !== T
  }
  return false
}
let n = 0
const frame = (columns: number, rows: number, cells: string) => {
  const words = new Uint32Array(Uint8Array.from(atob(cells), ch => ch.charCodeAt(0)).buffer)
  const W = columns * CW
  const H = rows * CH
  const body = Buffer.alloc(W * H * 3)
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const i = (r * columns + c) * 3
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const color = covers(words[i]!, x, y) ? words[i + 1]! : words[i + 2]!
      const o = ((r * CH + y) * W + c * CW + x) * 3
      body[o] = (color >> 16) & 0xff
      body[o + 1] = (color >> 8) & 0xff
      body[o + 2] = color & 0xff
    }
  }
  const path = join(TMP, `f${n++}.ppm`)
  writeFileSync(path, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), body]))
  return path
}
const view = (city: City, season: Season, phase: Phase, weather = 'clear', columns = 100) => {
  const rand = rng(5)
  const s = makeSkyline(city, columns, 10, season, { ...CLEAR, ...PRESETS[weather], phase }, { now: () => FIXED_DAY })
  for (let i = 0; i < 120; i++) stepSkyline(s, rand)
  s.flash = 0
  if (s.cond.lightning !== 'none') strikeSkyline(s, rand)
  // Show the L passing.
  if (s.train) {
    s.train.wait = 0
    s.train.dir = 1
    s.train.x = s.train.x0 + (s.train.x1 - s.train.x0) * 0.2
  }
  return frame(columns, 10, skylineCells(s, paintSkyline(s)))
}
const card = (city: City, season: Season, phase: Phase, weather = 'clear', columns = 120) => {
  const rows = 17
  const rand = rng(5)
  const s = makeSkyline(city, columns, rows, season, { ...CLEAR, ...PRESETS[weather], phase }, { title: city.title, now: () => FIXED_DAY })
  for (let i = 0; i < 120; i++) stepSkyline(s, rand)
  if (s.train) {
    s.train.wait = 0
    s.train.x = s.train.x0 + (s.train.x1 - s.train.x0) * 0.3
  }
  return frame(columns, rows, skylineCells(s, paintSkyline(s)))
}
const stack = (out: string, name: string, frames: string[]) =>
  execFileSync('magick', [...frames, '-background', '#0d1117', '-splice', '0x8', '-append', '-sample', '50%', '-depth', '8', join(out, `${name}.png`)])

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
for (const [key, city] of Object.entries(CITIES)) {
  const out = join(ROOT, key)
  mkdirSync(out, { recursive: true })
  stack(out, 'hero', [card(city, 'winter', 'night', 'snow', 140)])
  stack(out, 'seasons', [view(city, 'winter', 'day'), view(city, 'spring', 'day', 'partly'), view(city, 'summer', 'day'), view(city, 'autumn', 'dusk')])
  stack(out, 'times-of-day', (['dawn', 'day', 'dusk', 'night'] as const).map(p => view(city, 'summer', p)))
  stack(out, 'weather', ['rain', 'thunderstorm', 'heavy-snow', 'fog', 'smoke', 'tornado'].map(w => view(city, 'autumn', 'day', w)))
  stack(out, 'cards', [card(city, 'spring', 'day'), card(city, 'summer', 'night'), card(city, 'autumn', 'dusk', 'rain')])
  console.log(`wrote ${out}/{hero,seasons,times-of-day,weather,cards}.png`)
}
rmSync(TMP, { recursive: true, force: true })
