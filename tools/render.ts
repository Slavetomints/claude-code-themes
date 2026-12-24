// Renders the README's preview images the way a terminal draws them: each cell's block
// character in its two colors, at 8 by 16 pixels a cell. Run through tools/preview.sh.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { cardCells, makeCard, paintCard, stepCard } from './.build/card.ts'
import { CLEAR, PRESETS } from './.build/shared/conditions.ts'
import type { Conditions, Phase } from './.build/shared/conditions.ts'
import { rng } from './.build/shared/pixels.ts'
import { makeScene, paint, sceneCells, step } from './.build/scene.ts'
import type { Season } from './.build/shared/season.ts'

const OUT = join(import.meta.dirname, '..', 'assets', 'cabin-window')
const TMP = join(import.meta.dirname, '.build', 'frames')
const CW = 8
const CH = 16

// Which part of a cell each block character's foreground covers.
const covers = (cp: number, x: number, y: number) => {
  const isLeft = x < CW / 2
  const isTop = y < CH / 2
  switch (cp) {
    case 0x2580:
      return isTop
    case 0x2582:
      return y >= (CH * 3) / 4
    case 0x2586:
      return y >= CH / 4
    case 0x258c:
      return isLeft
    case 0x2598:
      return isLeft && isTop
    case 0x259d:
      return !isLeft && isTop
    case 0x2596:
      return isLeft && !isTop
    case 0x2597:
      return !isLeft && !isTop
    case 0x259a:
      return isLeft === isTop
    case 0x259e:
      return isLeft !== isTop
  }
  return false
}

/** Writes a Raster's cells as a PPM image and returns its path. */
const frame = (name: string, columns: number, rows: number, cells: string) => {
  const words = new Uint32Array(Uint8Array.from(atob(cells), ch => ch.charCodeAt(0)).buffer)
  const W = columns * CW
  const H = rows * CH
  const body = Buffer.alloc(W * H * 3)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const i = (r * columns + c) * 3
      for (let y = 0; y < CH; y++) {
        for (let x = 0; x < CW; x++) {
          const color = covers(words[i]!, x, y) ? words[i + 1]! : words[i + 2]!
          const o = ((r * CH + y) * W + c * CW + x) * 3
          body[o] = (color >> 16) & 0xff
          body[o + 1] = (color >> 8) & 0xff
          body[o + 2] = color & 0xff
        }
      }
    }
  }
  const path = join(TMP, `${name}.ppm`)
  writeFileSync(path, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), body]))
  return path
}

// Frames are numbered, and every scene steps and paints from a seeded source, so a rerun
// draws the same pixels.
let n = 0
const when = (phase: Phase, preset = 'clear'): Conditions => ({ ...CLEAR, ...PRESETS[preset], phase })

const windowFrame = (season: Season, cond: Conditions, columns = 120, ticks = 90) => {
  const scene = makeScene(columns, 10, 1, season, cond)
  const rand = rng(5)
  for (let i = 0; i < ticks; i++) step(scene, rand)
  return frame(`window-${season}-${cond.phase}-${n++}`, columns, 10, sceneCells(scene, paint(scene, rand)))
}

const cardFrame = (season: Season, cond: Conditions, title: string, columns = 120) => {
  const rows = 17
  const card = makeCard(columns, rows, title, 3, season, cond)
  const rand = rng(5)
  for (let i = 0; i < 70; i++) stepCard(card, rand)
  return frame(`card-${season}-${cond.phase}-${n++}`, columns, rows, cardCells(card, paintCard(card, rand)))
}

/** Stacks frames with a thin dark gap, scaled to half size, into assets/<name>.png. */
const stack = (name: string, frames: string[], scale = '50%') => {
  execFileSync('magick', [...frames, '-background', '#0d1117', '-splice', '0x8', '-append', '-sample', scale, '-depth', '8', join(OUT, `${name}.png`)])
}

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
mkdirSync(OUT, { recursive: true })

stack('hero', [cardFrame('winter', when('night', 'snow'), 'CABIN', 140), windowFrame('winter', when('night', 'snow'), 140)], '60%')
stack('seasons-window', [
  windowFrame('winter', when('night')),
  windowFrame('spring', when('day', 'partly')),
  windowFrame('summer', when('day', 'partly')),
  windowFrame('autumn', when('dusk')),
])
stack('seasons-card', [
  cardFrame('winter', when('day'), 'CABIN'),
  cardFrame('spring', when('day', 'partly'), 'CABIN'),
  cardFrame('summer', when('night'), 'CABIN'),
  cardFrame('autumn', when('dusk'), 'CABIN'),
])
stack('times-of-day', (['dawn', 'day', 'dusk', 'night'] as const).map(phase => windowFrame('summer', when(phase))))
stack('weather', ['rain', 'thunderstorm', 'heavy-snow', 'blizzard', 'sleet', 'fog', 'smoke', 'tornado'].map((preset, i) =>
  windowFrame((['spring', 'summer', 'winter', 'winter', 'autumn', 'autumn', 'summer', 'summer'] as const)[i]!, when('day', preset)),
))

rmSync(join(import.meta.dirname, '.build'), { recursive: true, force: true })
console.log(`wrote ${OUT}/{hero,seasons-window,seasons-card,times-of-day,weather}.png`)
