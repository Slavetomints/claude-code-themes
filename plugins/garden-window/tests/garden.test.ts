import { expect, test } from 'claude-code/testing'

import { makeScene, paintScene, stepScene } from '../hooks/garden'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { sharedOption } from '../hooks/shared/theme'

test('the garden has a koi pond, a stone lantern, and the title on the card', async () => {
  const c = makeScene('card', 120, 18, 'spring', { ...CLEAR, phase: 'day' }, { title: 'GARDEN' })
  expect(c.koi.length > 0).toBe(true)
  expect(c.pond.some(v => v === 1)).toBe(true)
  expect(c.lantern.y > 0 && c.lantern.y < c.waterline).toBe(true)
  expect(c.hasTitle).toBe(true)
})

test('the koi swim across the pond', async () => {
  const c = makeScene('view', 120, 10, 'summer', { ...CLEAR, phase: 'day' }, {})
  const x0 = c.koi.map(k => k.x)
  for (let i = 0; i < 20; i++) stepScene(c)
  expect(c.koi.some((k, i) => k.x !== x0[i])).toBe(true)
})

test('the lantern lights at night, not by day', async () => {
  const day = makeScene('view', 100, 10, 'autumn', { ...CLEAR, phase: 'day' }, {})
  const night = makeScene('view', 100, 10, 'autumn', { ...CLEAR, phase: 'night' }, {})
  expect(day.lantern.lit).toBe(0)
  expect(night.lantern.lit > 0).toBe(true)
})

const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' } as const
for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
  test(`every weather and season paints ${WHEN[phase]}, in the strip and on the card`, async () => {
    for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) {
      for (const name of Object.keys(PRESETS)) {
        const c = makeScene('view', 80, 10, season, { ...CLEAR, ...PRESETS[name], phase }, {})
        stepScene(c)
        expect(paintScene(c).length).toBe(c.w * c.h)
      }
    }
    const card = makeScene('card', 120, 17, 'spring', { ...CLEAR, phase }, { title: 'GARDEN' })
    stepScene(card)
    expect(paintScene(card).length).toBe(card.w * card.h)
  })
}

test('it takes a title set on another theme of the collection', async () => {
  const s = { pluginConfigs: { 'campfire-window@slavetomints-themes': { options: { title: 'MINTS' } } } }
  expect(sharedOption(s, 'garden-window', 'title')).toBe('MINTS')
})

// The koi stay in the water (#104): head to tail, every fish keeps inside its row of the pond.
test('the koi never swim out through the bank', async () => {
  for (const kind of ['view', 'card'] as const) {
    const r = makeScene(kind, 120, kind === 'card' ? 17 : 10, 'summer', { ...CLEAR, phase: 'day' }, {})
    for (let t = 0; t < 600; t++) {
      stepScene(r, () => 0.5)
      if (t < 60) continue
      for (const k of r.koi) {
        const row = r.pondRows[Math.round(k.y)]
        expect(row !== undefined).toBe(true)
        const tail = k.x - k.dir * (k.len + Math.max(3, Math.round(k.len * 0.45)))
        expect(Math.min(k.x, tail) >= row![0] - 1 && Math.max(k.x, tail) <= row![1] + 1).toBe(true)
      }
    }
  }
})
