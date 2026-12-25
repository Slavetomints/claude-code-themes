// How long a frame takes: the view above the prompt and the welcome card, each drawn at 512
// columns (a very wide terminal) in a thunderstorm at night (rain, lightning and clouds, the
// heaviest weather to draw), for 20 frames. The same file is in every theme's tests/.
//
// Milliseconds depend on the machine and on the Claude Code version running the test (2.1.353
// and later run this code about ten times slower than 2.1.329), so the budget is relative: each
// drawing's median frame against a reference measured in the same run, packing a 512-column
// card in which every cell changed. A real frame packs far fewer, since cells that hold still
// are skipped. Both print with the results.
import { expect, test } from 'claude-code/testing'

import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import type { Conditions } from '../hooks/shared/conditions'
import { rng, toCellsFine } from '../hooks/shared/pixels'
import type { Drawing } from '../hooks/shared/theme'
import { specFor } from '../hooks/spec'

const COLUMNS = 512
const FRAMES = 20
/** A drawing's median frame may take this many times the reference. Today's slowest is about 5. */
const BUDGET = 8

// `city` picks Chicago for the city theme; the others ignore it.
const spec = specFor({ city: 'chicago' })
const cond: Conditions = { ...CLEAR, ...PRESETS.thunderstorm, phase: 'night' }

// The test runtime has a console; the plugin's types (no DOM) don't declare one.
const log = (globalThis as { console?: { log: (line: string) => void } }).console?.log ?? (() => {})

const median = (xs: number[]) => {
  const sorted = [...xs].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]!
}

/** The median time in ms of `frame`, after a few warm-up runs. */
const time = (frame: () => void) => {
  for (let i = 0; i < 3; i++) frame()
  const times: number[] = []
  for (let i = 0; i < FRAMES; i++) {
    const t = performance.now()
    frame()
    times.push(performance.now() - t)
  }
  return median(times)
}

/** One frame of a drawing: a step, then the cells the engine would send. */
const frameOf = (drawing: Drawing) => () => {
  drawing.step()
  drawing.cells()
}

const REF_ROWS = 26
const fill = rng(1)
// Two cards of noise, taken in turns, so no cell is ever the same as in the frame before.
const refs = [0, 1].map(() => Uint32Array.from({ length: COLUMNS * 2 * REF_ROWS * 4 }, () => Math.floor(fill() * 0xffffff)))
let turn = 0

test(`a ${COLUMNS}-column frame in a thunderstorm stays within ${BUDGET} times the reference`, { timeoutMs: 120000 }, () => {
  const reference = time(() => toCellsFine(COLUMNS, REF_ROWS, refs[turn++ % 2]!))
  const view = time(frameOf(spec.view(COLUMNS, 12, 'winter', cond)))
  const card = time(frameOf(spec.card.make(COLUMNS, spec.card.rows(COLUMNS), spec.defaultTitle, 'winter', cond)))
  const ratio = (ms: number) => (ms / reference).toFixed(2)
  log(`${spec.plugin}: view ${view.toFixed(1)} ms (${ratio(view)}x), card ${card.toFixed(1)} ms (${ratio(card)}x), reference ${reference.toFixed(1)} ms; median of ${FRAMES}`)
  expect(view / reference).toBeLessThan(BUDGET)
  expect(card / reference).toBeLessThan(BUDGET)
})
