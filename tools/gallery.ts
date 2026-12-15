// Draws the window in every weather, at every light level, in every season, and lays the
// frames out as contact sheets in assets/cabin-window/gallery/: one with everything, one per season
// (weather down, light across) and one per weather (season down, light across).
// Run through tools/preview.sh --gallery.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { cardCells, makeCard, paintCard, stepCard, strikeCard } from './.build/card.ts'
import { CLEAR, PRESETS } from './.build/shared/conditions.ts'
import type { Phase } from './.build/shared/conditions.ts'
import { makeScene, paint, sceneCells, step, strike } from './.build/scene.ts'
import { rng } from './.build/shared/pixels.ts'
import type { Season } from './.build/shared/season.ts'

const OUT = join(import.meta.dirname, '..', 'assets', 'cabin-window', 'gallery')
const TMP = join(import.meta.dirname, '.build', 'gallery')
// Each kind of view, and the terminal size it's drawn at.
const SIZES = { window: { columns: 60, rows: 10 }, card: { columns: 100, rows: 16 } } as const
type Kind = keyof typeof SIZES
const CW = 8
const CH = 16

const SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn']
const PHASES: readonly Phase[] = ['dawn', 'day', 'dusk', 'night']
const WEATHERS = Object.keys(PRESETS)

const BG = '#0d1117'
const INK = '#e6edf3'
const DIM = '#8b949e'
const FONT = 'DejaVu-Sans-Mono'
const title = (s: string) => s.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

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

/** One frame of the window, drawn as the terminal would, saved as a PPM; returns its path. */
const render = (kind: Kind, season: Season, phase: Phase, weather: string) => {
  const { columns: COLUMNS, rows: ROWS } = SIZES[kind]
  const cond = { ...CLEAR, ...PRESETS[weather], phase }
  // Seeded, so the gallery comes out the same every time. Storms are shown mid-strike, so
  // their bolt is in the picture.
  const rand = rng(7)
  let cells: string
  if (kind === 'window') {
    const scene = makeScene(COLUMNS, ROWS, 1, season, cond)
    for (let i = 0; i < 90; i++) step(scene, rand)
    scene.flash = 0
    if (scene.lightning !== 'none') strike(scene, rand)
    cells = sceneCells(scene, paint(scene, rand))
  } else {
    const card = makeCard(COLUMNS, ROWS, 'CABIN', 3, season, cond)
    for (let i = 0; i < 70; i++) stepCard(card, rand)
    card.flash = 0
    if (card.lightning !== 'none') strikeCard(card, rand)
    cells = cardCells(card, paintCard(card, rand))
  }
  const words = new Uint32Array(Uint8Array.from(atob(cells), ch => ch.charCodeAt(0)).buffer)
  const W = COLUMNS * CW
  const H = ROWS * CH
  const body = Buffer.alloc(W * H * 3)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLUMNS; c++) {
      const i = (r * COLUMNS + c) * 3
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
  const path = join(TMP, `${kind}-${season}-${phase}-${weather}.ppm`)
  writeFileSync(path, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), body]))
  return path
}

const frames = new Map<string, string>()
const frameOf = (kind: Kind, season: Season, phase: Phase, weather: string) => frames.get(`${kind}/${season}/${phase}/${weather}`)!

/**
 * A labeled grid: `rows` down the left, `cols` across the top, `cell(row, col)` a frame.
 * Frames are scaled to half size, so a 60-column window is 240 pixels wide.
 */
const sheet = (kind: Kind, name: string, heading: string, rows: string[], cols: string[], cell: (row: string, col: string) => string) => {
  const fw = (SIZES[kind].columns * CW) / 2
  const fh = (SIZES[kind].rows * CH) / 2
  const gap = 6
  const left = 150
  const top = 84
  const W = left + cols.length * (fw + gap) + gap
  const H = top + rows.length * (fh + gap) + gap
  const args: string[] = ['-size', `${W}x${H}`, `xc:${BG}`, '-font', FONT]
  args.push('-fill', INK, '-pointsize', '26', '-annotate', `+${gap + 4}+36`, heading)
  args.push('-fill', DIM, '-pointsize', '15')
  cols.forEach((col, c) => args.push('-annotate', `+${left + c * (fw + gap) + 4}+70`, title(col)))
  rows.forEach((row, r) => args.push('-annotate', `+${gap + 4}+${top + r * (fh + gap) + fh / 2 + 5}`, title(row)))
  rows.forEach((row, r) =>
    cols.forEach((col, c) => {
      args.push('(', cell(row, col), '-sample', '50%', ')', '-geometry', `+${left + c * (fw + gap)}+${top + r * (fh + gap)}`, '-composite')
    }),
  )
  args.push('-depth', '8', '-define', 'png:compression-level=9', join(OUT, `${name}.png`))
  execFileSync('magick', args)
}

rmSync(TMP, { recursive: true, force: true })
rmSync(OUT, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })

for (const kind of Object.keys(SIZES) as Kind[]) {
  const label = kind === 'window' ? 'The window' : 'The welcome card'
  mkdirSync(join(OUT, kind, 'by-season'), { recursive: true })
  mkdirSync(join(OUT, kind, 'by-weather'), { recursive: true })
  for (const season of SEASONS) for (const phase of PHASES) for (const weather of WEATHERS) frames.set(`${kind}/${season}/${phase}/${weather}`, render(kind, season, phase, weather))

  // Everything: weather down the side; across, each season's four light levels.
  const allCols = SEASONS.flatMap(s => PHASES.map(p => `${s} ${p}`))
  sheet(kind, `${kind}/all`, `${label}: every weather, every light, every season`, WEATHERS, allCols, (weather, col) => {
    const [season, phase] = col.split(' ') as [Season, Phase]
    return frameOf(kind, season, phase, weather)
  })
  for (const season of SEASONS) {
    sheet(kind, `${kind}/by-season/${season}`, `${label}, ${season}: every weather at every light`, WEATHERS, [...PHASES], (weather, phase) => frameOf(kind, season, phase as Phase, weather))
  }
  for (const weather of WEATHERS) {
    sheet(kind, `${kind}/by-weather/${weather}`, `${label}, ${title(weather).toLowerCase()}: every season at every light`, [...SEASONS], [...PHASES], (season, phase) => frameOf(kind, season as Season, phase as Phase, weather))
  }
  for (const f of frames.values()) rmSync(f, { force: true })
  frames.clear()
}

rmSync(TMP, { recursive: true, force: true })
console.log(`wrote ${OUT}: window/ and card/, each with all.png, ${SEASONS.length} by-season and ${WEATHERS.length} by-weather sheets`)
