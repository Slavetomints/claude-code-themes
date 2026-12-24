import { expect, test } from 'claude-code/testing'

import { isGameSeason, makeBox, paintBox, stepBox } from '../hooks/box'
import { makeMarquee, paintMarquee, stepMarquee } from '../hooks/marquee'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { rng } from '../hooks/shared/pixels'

const JULY = () => Date.parse('2026-07-14T20:00:00Z')
const JANUARY = () => Date.parse('2026-01-14T20:00:00Z')

test('a game is on from April to September, the park empty the rest of the year', async () => {
  expect(isGameSeason('summer', 6)).toBe(true)
  expect(isGameSeason('spring', 3)).toBe(true)
  expect(isGameSeason('spring', 2)).toBe(false)
  expect(isGameSeason('autumn', 8)).toBe(true)
  expect(isGameSeason('autumn', 9)).toBe(false)
  expect(isGameSeason('winter', 0)).toBe(false)
  const july = makeBox(120, 12, 'summer', { ...CLEAR, phase: 'day' }, { now: JULY })
  expect(july.isGame && july.players.length > 0 && july.fans.length > 0).toBe(true)
  const january = makeBox(120, 12, 'winter', { ...CLEAR, phase: 'day' }, { now: JANUARY })
  expect(january.isGame || january.players.length > 0 || january.fans.length > 0).toBe(false)
})

test('rain stops play: the tarp goes on and the players come off', async () => {
  const delay = makeBox(120, 12, 'summer', { ...CLEAR, ...PRESETS['rain'], phase: 'day' }, { now: JULY })
  expect(delay.isDelay).toBe(true)
  expect(delay.players.length).toBe(0)
})

test('anything that falls stops play, not only rain; nothing does out of season', async () => {
  for (const [name, preset] of Object.entries(PRESETS)) {
    const falls = (preset.precip ?? 'none') !== 'none' || preset.lightning === 'near'
    const box = makeBox(120, 12, 'summer', { ...CLEAR, ...preset, phase: 'day' }, { now: JULY })
    expect({ name, isDelay: box.isDelay }).toEqual({ name, isDelay: falls })
    const winter = makeBox(120, 12, 'winter', { ...CLEAR, ...preset, phase: 'day' }, { now: JANUARY })
    expect({ name, isDelay: winter.isDelay }).toEqual({ name, isDelay: false })
  }
  for (const name of ['sleet', 'hail', 'mix', 'snow', 'heavy-snow', 'blizzard', 'freezing-rain', 'drizzle']) {
    expect(makeBox(120, 12, 'summer', { ...CLEAR, ...PRESETS[name], phase: 'day' }, { now: JULY }).isDelay).toBe(true)
  }
})

test('the pitcher throws: frames change while a game is on', async () => {
  const b = makeBox(120, 12, 'summer', { ...CLEAR, phase: 'night' }, { now: JULY })
  const rand = rng(1)
  const frames = Array.from({ length: 12 }, () => {
    stepBox(b, rand)
    return paintBox(b).join(',')
  })
  expect(new Set(frames).size > 1).toBe(true)
})

test('the card has its entrance gates under the banner: open and lit on a game night, shut off-season', async () => {
  for (const columns of [60, 100, 130, 240]) {
    const rows = Math.max(16, Math.min(26, Math.round(columns / 7)))
    const night = makeMarquee(columns, rows, 'summer', { ...CLEAR, phase: 'night' }, { title: 'WRIGLEYVILLE', now: JULY })
    // Tall enough to read as doors: at least a cell of the terminal.
    expect(night.gates.bottom - night.gates.top + 1).toBeGreaterThanOrEqual(4)
    const lit = (m: typeof night) => {
      let n = 0
      for (let y = m.gates.top; y <= m.gates.bottom; y++) for (let x = 0; x < m.w; x++) n += m.glowing[y * m.w + x]!
      return n
    }
    expect(lit(night)).toBeGreaterThan(0)
    const winter = makeMarquee(columns, rows, 'winter', { ...CLEAR, phase: 'night' }, { title: 'WRIGLEYVILLE', now: JANUARY })
    expect(lit(winter)).toBe(0)
  }
})

test('the marquee carries the title on its message board, from a narrow card to a wide one', async () => {
  for (const [columns, rows] of [[60, 16], [120, 17], [200, 26]] as const) {
    const m = makeMarquee(columns, rows, 'summer', { ...CLEAR, phase: 'night' }, { title: 'GO CUBS GO', now: JULY })
    expect(m.hasTitle).toBe(true)
    expect(m.led.length > 0).toBe(true)
  }
  expect(makeMarquee(120, 17, 'summer', { ...CLEAR, phase: 'day' }, { title: '' }).hasTitle).toBe(false)
})

const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' } as const
for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
  test(`every weather paints ${WHEN[phase]}, in the box and on the card`, { timeoutMs: 20000 }, async () => {
    for (const name of Object.keys(PRESETS)) {
      for (const now of [JULY, JANUARY]) {
        const b = makeBox(80, 10, 'summer', { ...CLEAR, ...PRESETS[name], phase }, { now })
        stepBox(b)
        expect(paintBox(b).length).toBe(b.w * b.h)
      }
      const m = makeMarquee(80, 16, 'winter', { ...CLEAR, ...PRESETS[name], phase }, { title: 'WRIGLEYVILLE' })
      stepMarquee(m)
      expect(paintMarquee(m).length).toBe(m.w * m.h)
    }
  })
}
