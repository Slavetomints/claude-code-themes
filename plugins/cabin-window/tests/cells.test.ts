// Packing pixels into cells takes shortcuts: it skips cells that held still since the last frame
// and fits the rest from sums. This holds it to the plain way of doing it, which tries every
// block character on every cell. One theme tests it for all of them, since they share the engine.
import { expect, test } from 'claude-code/testing'

import { rng, toBase64, toCellsFine } from '../hooks/shared/pixels'

/** Each block character and the sub-pixels its foreground covers (bit row * 2 + column). */
const GLYPHS = [
  [0x2580, 0x0f], [0x2582, 0xc0], [0x2586, 0xfc], [0x258c, 0x55], [0x2598, 0x05],
  [0x259d, 0x0a], [0x2596, 0x50], [0x2597, 0xa0], [0x259a, 0xa5], [0x259e, 0x5a],
] as const

const average = (pixels: number[], shift: number) => pixels.reduce((sum, p) => sum + ((p >> shift) & 0xff), 0) / pixels.length

/** Every cell the plain way: the character and two averages with the least squared error, the first one on a tie. */
const plainly = (columns: number, rows: number, px: Uint32Array) => {
  const words = new Uint32Array(columns * rows * 3)
  for (let cell = 0; cell < columns * rows; cell++) {
    const x = (cell % columns) * 2
    const y = Math.floor(cell / columns) * 4
    const eight = [0, 1, 2, 3, 4, 5, 6, 7].map(k => px[(y + (k >> 1)) * columns * 2 + x + (k & 1)]!)
    let least = Infinity
    for (const [glyph, mask] of GLYPHS) {
      const sides = [eight.filter((_, k) => (mask >> k) & 1), eight.filter((_, k) => !((mask >> k) & 1))]
      let error = 0
      const colors = sides.map(side => {
        let color = 0
        for (const shift of [16, 8, 0]) {
          const mean = average(side, shift)
          for (const p of side) error += (((p >> shift) & 0xff) - mean) ** 2
          color |= Math.round(mean) << shift
        }
        return color & 0xf8f8f8
      })
      if (error >= least - 1e-6) continue
      least = error
      words.set([glyph, colors[0]!, colors[1]!], cell * 3)
    }
  }
  return toBase64(words)
}

const COLUMNS = 14
const ROWS = 4
const rand = rng(228)
const paints: Record<string, () => number> = {
  noise: () => Math.floor(rand() * 0x1000000),
  'a few colors': () => [0x102030, 0xffffff, 0, 0x808080][Math.floor(rand() * 4)]!,
  'nearly the same': () => 0x808080 + Math.floor(rand() * 3) * 0x010101,
  'mostly flat': () => (rand() < 0.05 ? 0xffee00 : 0x203040),
  'black and white': () => (rand() < 0.5 ? 0 : 0xffffff),
}

test('every kind of cell packs the way the plain method does', { timeoutMs: 60000 }, () => {
  for (const paint of Object.values(paints))
    for (let n = 0; n < 8; n++) {
      const px = Uint32Array.from({ length: COLUMNS * 2 * ROWS * 4 }, paint)
      expect(toCellsFine(COLUMNS, ROWS, px)).toBe(plainly(COLUMNS, ROWS, px))
    }
})

test('a buffer painted over in place, and two scenes of one size, never show each other', { timeoutMs: 60000 }, () => {
  const [a, b] = [0, 1].map(() => Uint32Array.from({ length: COLUMNS * 2 * ROWS * 4 }, paints.noise!)) as [Uint32Array, Uint32Array]
  for (let n = 0; n < 12; n++) {
    a[Math.floor(rand() * a.length)] = paints.noise!()
    expect(toCellsFine(COLUMNS, ROWS, a)).toBe(plainly(COLUMNS, ROWS, a))
    if (n % 3 === 0) expect(toCellsFine(COLUMNS, ROWS, b)).toBe(plainly(COLUMNS, ROWS, b))
  }
})

test('more sizes than it remembers still draw right', { timeoutMs: 60000 }, () => {
  for (let round = 0; round < 2; round++)
    for (let columns = 4; columns < 11; columns++) {
      const px = Uint32Array.from({ length: columns * 2 * 2 * 4 }, paints.noise!)
      expect(toCellsFine(columns, 2, px)).toBe(plainly(columns, 2, px))
    }
})
