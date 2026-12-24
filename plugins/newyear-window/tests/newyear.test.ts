import { expect, test } from 'claude-code/testing'

import { makeScene, paintScene, resolveStage, stageAt, stepScene } from '../hooks/skyline'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { sharedOption, takingOver } from '../hooks/shared/theme'

const at = (s: string) => new Date(s)

test('the night follows the clock: a quiet skyline, the last minute, then fireworks', async () => {
  expect(stageAt(at('2026-12-31T20:00:00')).kind).toBe('before')
  expect(stageAt(at('2026-12-31T23:59:30')).kind).toBe('countdown')
  expect(stageAt(at('2026-12-31T23:59:30')).secs).toBe(30)
  expect(stageAt(at('2027-01-01T00:00:30')).kind).toBe('fireworks')
  expect(stageAt(at('2027-01-01T00:10:00')).kind).toBe('fireworks')
  expect(Math.round(stageAt(at('2027-01-01T00:10:00')).mins)).toBe(10)
  expect(stageAt(at('2027-01-01T00:40:00')).kind).toBe('before')
  expect(stageAt(at('2026-07-04T12:00:00')).kind).toBe('before')
  expect(resolveStage('midnight', at('2026-07-04T12:00:00')).kind).toBe('fireworks')
  expect(resolveStage('countdown', at('2026-07-04T12:00:00')).kind).toBe('countdown')
})

test('it takes over on New Year\'s Eve and Day, unless told not to', async () => {
  const enabled = ['cabin-window', 'newyear-window']
  const on = { pluginConfigs: {} }
  const off = { pluginConfigs: { 'newyear-window@slavetomints-themes': { options: { takeOver: 'off' } } } }
  expect(takingOver(on, enabled, at('2026-12-31T21:00:00'))).toBe('newyear-window')
  expect(takingOver(on, enabled, at('2027-01-01T09:00:00'))).toBe('newyear-window')
  expect(takingOver(on, enabled, at('2027-01-02T09:00:00'))).toBe(undefined)
  expect(takingOver(off, enabled, at('2026-12-31T21:00:00'))).toBe(undefined)
  expect(takingOver(on, ['cabin-window'], at('2026-12-31T21:00:00'))).toBe(undefined)
})

const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' } as const
for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
  test(`every weather paints ${WHEN[phase]}, in the strip and on the card`, { timeoutMs: 20000 }, async () => {
    for (const name of Object.keys(PRESETS)) {
      for (const scene of ['eve', 'countdown', 'midnight', 'after']) {
        const r = makeScene('view', 80, 10, 'winter', { ...CLEAR, ...PRESETS[name], phase }, { scene })
        stepScene(r)
        expect(paintScene(r).length).toBe(r.w * r.h)
      }
    }
    const card = makeScene('card', 120, 17, 'summer', { ...CLEAR, phase }, { title: 'HAPPY NEW YEAR', scene: 'midnight' })
    stepScene(card)
    expect(paintScene(card).length).toBe(card.w * card.h)
  })
}

test('it keeps its own greeting instead of a title set on another theme', async () => {
  const s = { pluginConfigs: { 'campfire-window@slavetomints-themes': { options: { title: 'MINTS', weatherLocation: 'Bozeman, Montana' } } } }
  expect(sharedOption(s, 'newyear-window', 'title', true)).toBe(undefined)
  expect(sharedOption(s, 'newyear-window', 'weatherLocation')).toBe('Bozeman, Montana')
  const own = { pluginConfigs: { ...s.pluginConfigs, 'newyear-window@slavetomints-themes': { options: { title: '2027' } } } }
  expect(sharedOption(own, 'newyear-window', 'title', true)).toBe('2027')
})
