import { expect, test } from 'claude-code/testing'

import { makeScene, paintScene, stepScene } from '../hooks/lighthouse'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { sharedOption } from '../hooks/shared/theme'

test('the scene has a sea below the horizon, a lantern above it, and the rocks in front', async () => {
  const c = makeScene('card', 120, 18, 'summer', { ...CLEAR, phase: 'night' }, { title: 'LIGHTHOUSE' })
  expect(c.horizon > 0 && c.horizon < c.h).toBe(true)
  expect(c.lantern.y < c.horizon).toBe(true)
  expect(c.rockTop > c.horizon).toBe(true)
  expect(c.hasTitle).toBe(true)
})

test('the surf throws up spray, more of it in a storm', async () => {
  const calm = makeScene('view', 100, 10, 'summer', { ...CLEAR, phase: 'day' }, {})
  const storm = makeScene('view', 100, 10, 'summer', { ...CLEAR, ...PRESETS['thunderstorm'], phase: 'day' }, {})
  for (let i = 0; i < 200; i++) { stepScene(calm); stepScene(storm) }
  expect(storm.spray.length >= calm.spray.length).toBe(true)
})

const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' } as const
for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
  test(`every weather paints ${WHEN[phase]}, in the strip and on the card`, async () => {
    for (const name of Object.keys(PRESETS)) {
      const c = makeScene('view', 80, 10, 'summer', { ...CLEAR, ...PRESETS[name], phase }, {})
      stepScene(c)
      expect(paintScene(c).length).toBe(c.w * c.h)
    }
    const card = makeScene('card', 120, 17, 'winter', { ...CLEAR, phase }, { title: 'LIGHTHOUSE' })
    stepScene(card)
    expect(paintScene(card).length).toBe(card.w * card.h)
  })
}

test('it takes a title set on another theme of the collection', async () => {
  const s = { pluginConfigs: { 'campfire-window@slavetomints-themes': { options: { title: 'MINTS', weatherLocation: 'Bozeman, Montana' } } } }
  expect(sharedOption(s, 'lighthouse-window', 'title')).toBe('MINTS')
  expect(sharedOption(s, 'lighthouse-window', 'weatherLocation')).toBe('Bozeman, Montana')
})
