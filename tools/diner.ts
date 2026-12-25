// Renders the Diner theme's preview images into assets/diner-window/ (or a folder
// given as the first argument): the strip by day, at dusk and at night, the welcome cards, the
// weathers out the window and the seasons, each with its pie. Run through tools/preview.sh.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { dinerCells, makeDiner, paintDiner, stepDiner } from './.build/diner.ts'
import { CLEAR, PRESETS } from './.build/shared/conditions.ts'
import type { Phase } from './.build/shared/conditions.ts'
import { rng } from './.build/shared/pixels.ts'
import type { Season } from './.build/shared/season.ts'

const OUT = process.argv[2] ?? join(import.meta.dirname, '..', 'assets', 'diner-window')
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
const shot = (kind: 'view' | 'card', phase: Phase, weather = 'clear', season: Season = 'summer', columns = 130, steps = 50) => {
  const rand = rng(7)
  const rows = kind === 'view' ? 10 : 20
  const c = makeDiner(kind, columns, rows, season, { ...CLEAR, ...PRESETS[weather], phase }, { title: 'DINER' })
  for (let i = 0; i < steps; i++) stepDiner(c, rand)
  return frame(columns, rows, dinerCells(c, paintDiner(c)))
}
const stack = (name: string, frames: string[]) =>
  execFileSync('magick', [...frames, '-background', '#060a1e', '-splice', '0x8', '-append', '-sample', process.env.FULL ? '100%' : '50%', '-depth', '8', join(OUT, `${name}.png`)])

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
mkdirSync(OUT, { recursive: true })
stack('hero', [shot('card', 'night', 'rain')])
stack('story', [shot('view', 'day'), shot('view', 'dusk'), shot('view', 'night')])
stack('cards', [shot('card', 'day'), shot('card', 'night')])
stack('weather', ['clear', 'rain', 'snow', 'thunderstorm', 'fog', 'windy'].map(w => shot('view', 'night', w, w === 'snow' ? 'winter' : 'summer')))
stack('seasons', (['winter', 'spring', 'summer', 'autumn'] as Season[]).map(s => shot('view', 'day', 'clear', s)))
rmSync(TMP, { recursive: true, force: true })
console.log(`wrote ${OUT}`)
