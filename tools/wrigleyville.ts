// Renders the Wrigleyville theme's preview images into assets/wrigleyville-window/ (or a folder
// given as the first argument): the box through the seasons, a night game and a rain delay, the
// marquee on the welcome card, and a spread of weathers. Run through tools/preview.sh.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { makeBox, paintBox, boxCells, stepBox } from './.build/box.ts'
import { makeMarquee, marqueeCells, paintMarquee, stepMarquee } from './.build/marquee.ts'
import { CLEAR, PRESETS } from './.build/shared/conditions.ts'
import type { Phase } from './.build/shared/conditions.ts'
import { rng } from './.build/shared/pixels.ts'
import type { Season } from './.build/shared/season.ts'

const OUT = process.argv[2] ?? join(import.meta.dirname, '..', 'assets', 'wrigleyville-window')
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
// A summer game (July), the off-season (October, January), by the month each season falls in.
const MONTH: Record<Season, string> = { spring: '2026-05-14', summer: '2026-07-14', autumn: '2026-10-14', winter: '2026-01-14' }
const at = (season: Season) => () => Date.parse(`${MONTH[season]}T20:00:00Z`)
const box = (season: Season, phase: Phase, weather = 'clear', columns = 130, steps = 5) => {
  const rand = rng(5)
  const b = makeBox(columns, 12, season, { ...CLEAR, ...PRESETS[weather], phase }, { now: at(season) })
  for (let i = 0; i < steps; i++) stepBox(b, rand)
  return frame(columns, 12, boxCells(b, paintBox(b)))
}
const card = (season: Season, phase: Phase, weather = 'clear', columns = 130) => {
  const rand = rng(5)
  const m = makeMarquee(columns, 20, season, { ...CLEAR, ...PRESETS[weather], phase }, { title: 'WRIGLEYVILLE', now: at(season) })
  for (let i = 0; i < 20; i++) stepMarquee(m, rand)
  return frame(columns, 20, marqueeCells(m, paintMarquee(m)))
}
const stack = (name: string, frames: string[]) =>
  execFileSync('magick', [...frames, '-background', '#0a1024', '-splice', '0x8', '-append', '-sample', process.env.FULL ? '100%' : '50%', '-depth', '8', join(OUT, `${name}.png`)])

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
mkdirSync(OUT, { recursive: true })
stack('hero', [box('summer', 'day')])
stack('seasons', [box('spring', 'day'), box('summer', 'day'), box('autumn', 'dusk'), box('winter', 'day', 'snow')])
stack('story', [box('summer', 'day'), box('summer', 'dusk'), box('summer', 'night')])
stack('cards', [card('summer', 'day'), card('autumn', 'dusk'), card('summer', 'night')])
stack('weather', ['clear', 'rain', 'snow', 'fog', 'thunderstorm', 'overcast'].map(w => box(w === 'snow' ? 'winter' : 'summer', 'day', w)))
rmSync(TMP, { recursive: true, force: true })
console.log(`wrote ${OUT}`)
