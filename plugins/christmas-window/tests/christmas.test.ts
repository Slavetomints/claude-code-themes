import { expect, test } from 'claude-code/testing'

import { makeRoom, paintRoom, resolveStage, stageAt, stepRoom } from '../hooks/room'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { rng } from '../hooks/shared/pixels'
import { sharedOption, takingOver } from '../hooks/shared/theme'

const at = (s: string) => new Date(s)

test('the night follows the clock: the cookies wait, the sleigh flies, Santa has been', async () => {
  expect(stageAt(at('2026-12-24T20:00:00'))).toEqual({ isAfter: false, isSleigh: false })
  expect(stageAt(at('2026-12-24T23:45:00'))).toEqual({ isAfter: false, isSleigh: true })
  expect(stageAt(at('2026-12-25T00:10:00'))).toEqual({ isAfter: true, isSleigh: true })
  expect(stageAt(at('2026-12-25T09:00:00'))).toEqual({ isAfter: true, isSleigh: false })
  expect(stageAt(at('2027-01-03T09:00:00')).isAfter).toBe(true)
  expect(stageAt(at('2026-07-04T12:00:00'))).toEqual({ isAfter: false, isSleigh: false })
  expect(resolveStage('visit', at('2026-07-04T12:00:00')).isSleigh).toBe(true)
})

test('it takes over on Christmas Eve and Day, unless told not to', async () => {
  const enabled = ['cabin-window', 'christmas-window']
  const on = { pluginConfigs: {} }
  const off = { pluginConfigs: { 'christmas-window@slavetomints-themes': { options: { takeOver: 'off' } } } }
  expect(takingOver(on, enabled, at('2026-12-24T09:00:00'))).toBe('christmas-window')
  expect(takingOver(on, enabled, at('2026-12-25T21:00:00'))).toBe('christmas-window')
  expect(takingOver(on, enabled, at('2026-12-26T09:00:00'))).toBe(undefined)
  expect(takingOver(off, enabled, at('2026-12-25T09:00:00'))).toBe(undefined)
  expect(takingOver(on, ['cabin-window'], at('2026-12-25T09:00:00'))).toBe(undefined)
})

const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' } as const
for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
  test(`every weather paints ${WHEN[phase]}, in the strip and on the card`, { timeoutMs: 20000 }, async () => {
    for (const name of Object.keys(PRESETS)) {
      for (const scene of ['eve', 'visit', 'morning']) {
        const r = makeRoom('view', 80, 10, 'winter', { ...CLEAR, ...PRESETS[name], phase }, { scene })
        stepRoom(r)
        expect(paintRoom(r).length).toBe(r.w * r.h)
      }
    }
    const card = makeRoom('card', 120, 17, 'summer', { ...CLEAR, phase }, { title: 'MERRY CHRISTMAS', scene: 'morning' })
    stepRoom(card)
    expect(paintRoom(card).length).toBe(card.w * card.h)
  })
}

test('it keeps its own greeting instead of a title set on another theme', async () => {
  const s = { pluginConfigs: { 'campfire-window@slavetomints-themes': { options: { title: 'MINTS', weatherLocation: 'Bozeman, Montana' } } } }
  expect(sharedOption(s, 'christmas-window', 'title', true)).toBe(undefined)
  expect(sharedOption(s, 'christmas-window', 'weatherLocation')).toBe('Bozeman, Montana')
  const own = { pluginConfigs: { ...s.pluginConfigs, 'christmas-window@slavetomints-themes': { options: { title: 'HO HO HO' } } } }
  expect(sharedOption(own, 'christmas-window', 'title', true)).toBe('HO HO HO')
})

// At midnight the view goes up on the roof: Santa in the chimney, the sleigh and the reindeer.
test('during the visit the strip and the card are up on the roof, Santa waving', async () => {
  for (const [kind, rows] of [['view', 10], ['card', 17]] as const) {
    const r = makeRoom(kind, 120, rows, 'winter', { ...CLEAR, phase: 'night' }, { scene: 'visit', title: 'MERRY CHRISTMAS' })
    expect(r.roof !== undefined).toBe(true)
    const rand = rng(3)
    const frames = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => {
      stepRoom(r, rand)
      return paintRoom(r).join(',')
    })
    expect(new Set(frames).size > 1).toBe(true)
    for (const name of Object.keys(PRESETS)) {
      const w = makeRoom(kind, 120, rows, 'winter', { ...CLEAR, ...PRESETS[name], phase: 'night' }, { scene: 'visit' })
      stepRoom(w, rand)
      expect(paintRoom(w).length).toBe(w.w * w.h)
    }
  }
  const morning = makeRoom('view', 120, 10, 'winter', { ...CLEAR, phase: 'night' }, { scene: 'morning' })
  expect(morning.roof).toBe(undefined)
})

// Heavy snow used to fill the small window with white noise (#97); it should read as more
// snow than a light fall, without blanking the glass.
test('heavy snow falls thicker past the window without whiting it out', async () => {
  const white = (name: string) => {
    const r = makeRoom('view', 120, 12, 'winter', { ...CLEAR, ...PRESETS[name], phase: 'night' }, { scene: 'eve' })
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepRoom(r, rand)
    const px = paintRoom(r)
    let glass = 0
    let n = 0
    for (let i = 0; i < px.length; i++) {
      if (!r.glass[i]) continue
      glass++
      const c = px[i]!
      if (((c >> 16) & 0xff) > 200 && ((c >> 8) & 0xff) > 200 && (c & 0xff) > 200) n++
    }
    return n / glass
  }
  expect(white('heavy-snow') > white('snow')).toBe(true)
  expect(white('heavy-snow') < 0.08).toBe(true)
})
