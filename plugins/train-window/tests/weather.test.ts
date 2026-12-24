import { expect, test } from 'claude-code/testing'

import { makeCarriage, paintCarriage, stepCarriage } from '../hooks/carriage'
import { STRETCH, stretchAt } from '../hooks/route'
import type { Season } from '../hooks/shared/season'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import type { Conditions } from '../hooks/shared/conditions'
import { rng } from '../hooks/shared/pixels'

// Weathers that used to render nearly alike (issue #100) must read apart, and the tornado
// must twist rather than stand still.
// Out in the fields, clear of any tunnel.
let k = 20
while (stretchAt(k) !== 'fields') k++
const START = k * STRETCH + STRETCH / 2 - 50

const frame = (cond: Conditions, ticks = 40, season: Season = 'spring') => {
  const rand = rng(7)
  const c = makeCarriage(100, 10, season, cond, { start: START })
  for (let i = 0; i < ticks; i++) stepCarriage(c, rand)
  return paintCarriage(c)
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

// In winter the fields are white either way, so only what falls tells rain from snow (#105).
test('in winter, rain and snow still look different', async () => {
  expect(apart(frame(weather('rain'), 40, 'winter'), frame(weather('snow'), 40, 'winter')) > 0.01).toBe(true)
})
