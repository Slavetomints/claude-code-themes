// Renders the campfire theme's preview images into assets/campfire-window/ (or a folder
// given as the first argument): the view and the welcome card under the real sky at fixed
// moments, through the seasons and weathers. Run through tools/preview.sh.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { campCells, makeCamp, paintCamp, stepCamp } from './.build/camp.ts'
import { CLEAR, PRESETS } from './.build/shared/conditions.ts'
import type { Phase } from './.build/shared/conditions.ts'
import { rng } from './.build/shared/pixels.ts'
import type { Season } from './.build/shared/season.ts'

const OUT = process.argv[2] ?? join(import.meta.dirname, '..', 'assets', 'campfire-window')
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

// Bozeman, Montana, the README's example town.
const WHERE = { lat: 45.68, lon: -111.04 }
// A winter night with Orion up, a spring dusk, a summer night with the Milky Way overhead,
// an autumn night; and a midday for the daylight shots.
const AT: Record<Season, Record<Phase, number>> = {
  winter: { night: Date.parse('2026-12-15T05:30:00Z'), dusk: Date.parse('2026-12-15T00:20:00Z'), dawn: Date.parse('2026-12-15T14:30:00Z'), day: Date.parse('2026-12-15T19:00:00Z') },
  spring: { night: Date.parse('2026-04-20T05:00:00Z'), dusk: Date.parse('2026-04-21T02:50:00Z'), dawn: Date.parse('2026-04-20T12:40:00Z'), day: Date.parse('2026-04-20T19:00:00Z') },
  summer: { night: Date.parse('2026-08-12T05:30:00Z'), dusk: Date.parse('2026-08-12T03:00:00Z'), dawn: Date.parse('2026-08-12T12:30:00Z'), day: Date.parse('2026-08-12T19:00:00Z') },
  autumn: { night: Date.parse('2026-10-20T05:00:00Z'), dusk: Date.parse('2026-10-21T00:45:00Z'), dawn: Date.parse('2026-10-20T13:30:00Z'), day: Date.parse('2026-10-20T19:00:00Z') },
}
const shot = (kind: 'view' | 'card', season: Season, phase: Phase, weather = 'clear', columns = kind === 'view' ? 140 : 140, steps = 30) => {
  const rand = rng(9)
  const rows = kind === 'view' ? 10 : 20
  const ms = AT[season][phase]
  const c = makeCamp(kind, columns, rows, season, { ...CLEAR, ...PRESETS[weather], phase }, { where: WHERE, now: () => ms, title: 'STARLIT CAMP' })
  for (let i = 0; i < steps; i++) stepCamp(c, rand)
  return frame(columns, rows, campCells(c, paintCamp(c)))
}
const stack = (name: string, frames: string[]) =>
  execFileSync('magick', [...frames, '-background', '#0d1117', '-splice', '0x8', '-append', '-sample', process.env.FULL ? '100%' : '50%', '-depth', '8', join(OUT, `${name}.png`)])

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
mkdirSync(OUT, { recursive: true })
const SEASONS: Season[] = ['winter', 'spring', 'summer', 'autumn']
stack('hero', [shot('card', 'winter', 'night')])
stack('cards', SEASONS.map(s => shot('card', s, s === 'spring' ? 'dusk' : s === 'autumn' ? 'day' : 'night')))
stack('seasons', SEASONS.map(s => shot('view', s, 'night')))
stack('times-of-day', (['dawn', 'day', 'dusk', 'night'] as Phase[]).map(p => shot('view', 'summer', p)))
stack('weather', ['partly', 'rain', 'thunderstorm', 'snow', 'fog', 'windy'].map(w => shot('view', 'autumn', 'night', w)))
stack('card-weather', ['rain', 'blizzard', 'smoke'].map(w => shot('card', 'autumn', w === 'smoke' ? 'dusk' : 'night', w)))
rmSync(TMP, { recursive: true, force: true })
console.log(`wrote ${OUT}`)
