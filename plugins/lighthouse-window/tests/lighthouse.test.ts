import { expect, test } from 'claude-code/testing'

import { makeScene, paintScene, stepScene } from '../hooks/lighthouse'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { rng } from '../hooks/shared/pixels'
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
  // Spray comes and goes with each breaking wave, so count it over the whole run, from a
  // seeded random source, not at one moment.
  const calmRand = rng(5)
  const stormRand = rng(5)
  let calmSpray = 0
  let stormSpray = 0
  for (let i = 0; i < 200; i++) {
    stepScene(calm, calmRand)
    stepScene(storm, stormRand)
    calmSpray += calm.spray.length
    stormSpray += storm.spray.length
  }
  expect(stormSpray).toBeGreaterThan(0)
  expect(stormSpray).toBeGreaterThan(calmSpray)
})

const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' } as const
for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
  test(`every weather paints ${WHEN[phase]}, in the strip and on the card`, { timeoutMs: 20000 }, async () => {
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

// Whitecaps ride the crests and grow with the wind (#96).
test('the wind whips up whitecaps on the sea', async () => {
  const lum = (c: number) => ((c >> 16) & 0xff) * 0.3 + ((c >> 8) & 0xff) * 0.59 + (c & 0xff) * 0.11
  const foamy = (wind: 'calm' | 'windy') => {
    const r = makeScene('view', 120, 12, 'summer', { ...CLEAR, wind, phase: 'night' }, {})
    for (let i = 0; i < 40; i++) stepScene(r, () => 0.5)
    const px = paintScene(r)
    let n = 0
    let sea = 0
    for (let i = 0; i < px.length; i++) {
      if (!r.sea[i]) continue
      sea++
      if (lum(px[i]!) - lum(r.base[i]!) > 40) n++
    }
    return n / sea
  }
  expect(foamy('windy') > foamy('calm') * 1.5).toBe(true)
})
