// Renders the Garden theme's preview images into assets/garden-window/ (or a folder given as
// the first argument): the garden through the four seasons, by day and night, and in a spread
// of weathers with the koi pond rippling. Run through tools/preview.sh.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { makeScene, paintScene, sceneCells, stepScene } from './.build/garden.ts'
import { CLEAR, PRESETS } from './.build/shared/conditions.ts'
import type { Phase } from './.build/shared/conditions.ts'
import { rng } from './.build/shared/pixels.ts'
import type { Season } from './.build/shared/season.ts'

const OUT = process.argv[2] ?? join(import.meta.dirname, '..', 'assets', 'garden-window')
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
const shot = (kind: 'view' | 'card', season: Season, phase: Phase, weather = 'clear', columns = 130, steps = 40) => {
  const rand = rng(5)
  const rows = kind === 'view' ? 10 : 20
  const c = makeScene(kind, columns, rows, season, { ...CLEAR, ...PRESETS[weather], phase }, { title: 'GARDEN' })
  for (let i = 0; i < steps; i++) stepScene(c, rand)
  return frame(columns, rows, sceneCells(c, paintScene(c)))
}
const stack = (name: string, frames: string[]) =>
  execFileSync('magick', [...frames, '-background', '#0a1024', '-splice', '0x8', '-append', '-sample', process.env.FULL ? '100%' : '50%', '-depth', '8', join(OUT, `${name}.png`)])

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
mkdirSync(OUT, { recursive: true })
stack('hero', [shot('card', 'spring', 'day')])
stack('seasons', (['spring', 'summer', 'autumn', 'winter'] as Season[]).map(s => shot('view', s, 'day')))
stack('story', [shot('view', 'spring', 'dawn'), shot('view', 'autumn', 'dusk'), shot('view', 'summer', 'night')])
stack('cards', [shot('card', 'autumn', 'day'), shot('card', 'winter', 'day'), shot('card', 'summer', 'night')])
stack('weather', ['clear', 'rain', 'snow', 'fog', 'thunderstorm', 'overcast'].map(w => shot('view', 'autumn', 'day', w)))
rmSync(TMP, { recursive: true, force: true })
console.log(`wrote ${OUT}`)
