import { expect, test } from 'claude-code/testing'

import { makeCarriage, paintCarriage, stepCarriage } from '../hooks/carriage'
import { stretchAt } from '../hooks/route'
import { makeViaduct, paintViaduct, stepViaduct } from '../hooks/viaduct'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'

test('the route passes through every kind of country, and never two tunnels running', async () => {
  const seen = new Set<string>()
  for (let n = 0; n < 400; n++) {
    seen.add(stretchAt(n))
    if (stretchAt(n) === 'tunnel') expect(stretchAt(n + 1)).not.toBe('tunnel')
  }
  for (const kind of ['fields', 'forest', 'village', 'river', 'station', 'tunnel']) expect(seen.has(kind)).toBe(true)
})

test('the same stretch of route always looks the same', async () => {
  const a = makeCarriage(80, 10, 'summer', { ...CLEAR, phase: 'day' }, { start: 1234 })
  const b = makeCarriage(80, 10, 'summer', { ...CLEAR, phase: 'day' }, { start: 1234 })
  expect(paintCarriage(a)).toEqual(paintCarriage(b))
})

test('every weather, hour and season paints, in the window and on the card', async () => {
  for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) {
    for (const name of Object.keys(PRESETS)) {
      const c = makeCarriage(80, 10, season, { ...CLEAR, ...PRESETS[name], phase: 'night' })
      stepCarriage(c)
      expect(paintCarriage(c).length).toBe(c.w * c.h)
    }
  }
  for (const phase of ['day', 'night'] as const) {
    const card = makeViaduct(120, 17, 'ALL ABOARD', 'autumn', { ...CLEAR, ...PRESETS['rain'], phase })
    for (let i = 0; i < 5; i++) stepViaduct(card)
    expect(card.hasTitle).toBe(true)
    expect(paintViaduct(card).length).toBe(card.w * card.h)
  }
})
