// Renders the train theme's preview images into assets/train-window/: the window in each
// kind of country, season and weather, and the welcome card. Run through tools/preview.sh.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { carriageCells, makeCarriage, paintCarriage, stepCarriage } from './.build/carriage.ts'
import { makeViaduct, paintViaduct, stepViaduct, viaductCells } from './.build/viaduct.ts'
import { STRETCH, stretchAt } from './.build/route.ts'
import type { Stretch } from './.build/route.ts'
import { CLEAR, PRESETS } from './.build/shared/conditions.ts'
import type { Phase } from './.build/shared/conditions.ts'
import { rng } from './.build/shared/pixels.ts'
import type { Season } from './.build/shared/season.ts'

const OUT = join(import.meta.dirname, '..', 'assets', 'train-window')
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
/** The first stretch of a kind past a point, so a preview can stop the train there. */
const find = (kind: Stretch) => {
  let k = 20
  while (stretchAt(k) !== kind) k++
  return k * STRETCH + STRETCH / 2 - 50
}
const view = (kind: Stretch, season: Season, phase: Phase, weather = 'clear') => {
  const rand = rng(9)
  const c = makeCarriage(100, 10, season, { ...CLEAR, ...PRESETS[weather], phase }, { start: find(kind) })
  for (let i = 0; i < 40; i++) stepCarriage(c, rand)
  return frame(100, 10, carriageCells(c, paintCarriage(c)))
}
const card = (season: Season, phase: Phase, weather = 'clear', columns = 120) => {
  const rand = rng(9)
  const v = makeViaduct(columns, 17, 'ALL ABOARD', season, { ...CLEAR, ...PRESETS[weather], phase })
  for (let i = 0; i < 60; i++) stepViaduct(v, rand)
  v.trainX = v.w * 0.78
  return frame(columns, 17, viaductCells(v, paintViaduct(v)))
}
const stack = (name: string, frames: string[]) =>
  execFileSync('magick', [...frames, '-background', '#0d1117', '-splice', '0x8', '-append', '-sample', '50%', '-depth', '8', join(OUT, `${name}.png`)])

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
mkdirSync(OUT, { recursive: true })
stack('country', [
  view('fields', 'summer', 'day'),
  view('forest', 'autumn', 'day', 'partly'),
  view('village', 'winter', 'night', 'snow'),
  view('river', 'spring', 'day'),
  view('station', 'autumn', 'dusk', 'rain'),
  view('tunnel', 'summer', 'day'),
])
stack('weather', [view('fields', 'spring', 'day', 'heavy-rain'), view('forest', 'winter', 'day', 'blizzard'), view('fields', 'autumn', 'dawn', 'fog'), view('village', 'summer', 'night', 'thunderstorm')])
stack('cards', [card('autumn', 'dusk'), card('winter', 'night', 'snow'), card('summer', 'day', 'partly')])
rmSync(TMP, { recursive: true, force: true })
console.log(`wrote ${OUT}/{country,weather,cards}.png`)
