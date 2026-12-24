// How long a frame takes: the view above the prompt and the welcome card, each drawn at 512
// columns (a very wide terminal) in a thunderstorm at night (rain, lightning and clouds, the
// heaviest weather to draw), for 60 frames. A frame is drawn every 120 ms, so each drawing's
// median must stay under that; the numbers print with the results.
// The same file is in every theme's tests/.
import { expect, test } from 'claude-code/testing'

import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import type { Conditions } from '../hooks/shared/conditions'
import type { Drawing } from '../hooks/shared/theme'
import { specFor } from '../hooks/spec'

const COLUMNS = 512
const FRAMES = 60
/** Each drawing's median budget in ms, of the 120 ms between frames. */
const BUDGET_MS = 100

// `city` picks Chicago for the city theme; the others ignore it.
const spec = specFor({ city: 'chicago' })
const cond: Conditions = { ...CLEAR, ...PRESETS.thunderstorm, phase: 'night' }

// The test runtime has a console; the plugin's types (no DOM) don't declare one.
const log = (globalThis as { console?: { log: (line: string) => void } }).console?.log ?? (() => {})

const median = (xs: number[]) => {
  const sorted = [...xs].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]!
}

/** Each frame's time in ms: a step, then the cells the engine would send. */
const time = (drawing: Drawing) => {
  for (let i = 0; i < 5; i++) drawing.cells()
  const times: number[] = []
  for (let i = 0; i < FRAMES; i++) {
    const t = performance.now()
    drawing.step()
    drawing.cells()
    times.push(performance.now() - t)
  }
  return median(times)
}

test(`a ${COLUMNS}-column frame in a thunderstorm fits the frame budget`, { timeoutMs: 60000 }, () => {
  const view = time(spec.view(COLUMNS, 12, 'winter', cond))
  const card = time(spec.card.make(COLUMNS, spec.card.rows(COLUMNS), spec.defaultTitle, 'winter', cond))
  log(`${spec.plugin}: view ${view.toFixed(1)} ms, card ${card.toFixed(1)} ms (median of ${FRAMES} frames, budget ${BUDGET_MS} ms)`)
  expect(view).toBeLessThan(BUDGET_MS)
  expect(card).toBeLessThan(BUDGET_MS)
})
