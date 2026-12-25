import { expect, test } from 'claude-code/testing'

import { makeDiner, paintDiner, stepDiner } from '../hooks/diner'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import type { Conditions } from '../hooks/shared/conditions'
import { rng } from '../hooks/shared/pixels'

// Weathers that used to render nearly alike (issue #100) must read apart, and the tornado
// must twist rather than stand still. The weather only shows through the window, so only
// the window's pixels are compared, with the street empty: a car isn't weather.

const frame = (cond: Conditions, ticks = 40) => {
  const rand = rng(7)
  const d = makeDiner('view', 120, 10, 'summer', cond)
  for (let i = 0; i < ticks; i++) stepDiner(d, rand)
  d.cars = []
  d.walkers = []
  const px = paintDiner(d)
  return Uint32Array.from(d.glassAt, i => px[i]!)
}
const weather = (name: string): Conditions => ({ ...CLEAR, ...PRESETS[name], phase: 'day' })
/** The share of pixels two frames disagree on. */
const apart = (a: Uint32Array, b: Uint32Array) => {
  let n = 0
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++
  return n / a.length
}

const LOOKALIKES = [
  ['overcast', 'rain'],
  ['rain', 'freezing-rain'],
  ['rain', 'sleet'],
  ['snow', 'mix'],
  ['partly', 'distant-storm'],
  ['clear', 'partly'],
] as const

for (const [a, b] of LOOKALIKES) {
  test(`${a} and ${b} look different`, async () => {
    expect(apart(frame(weather(a)), frame(weather(b))) > 0.01).toBe(true)
  })
}

test('a tornado shows, and twists from one moment to the next', async () => {
  const sky: Conditions = { ...CLEAR, cloud: 'overcast', phase: 'day' }
  const funnel: Conditions = { ...sky, isFunnel: true }
  expect(apart(frame(sky), frame(funnel)) > 0.005).toBe(true)
  expect(apart(frame(funnel, 40), frame(funnel, 47)) > 0).toBe(true)
})
