import { expect, test } from 'claude-code/testing'

import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { rng } from '../hooks/shared/pixels'
import { sharedOption } from '../hooks/shared/theme'
import { makeDesk, paintDesk, resolveStyle, stepDesk } from '../hooks/workstation'
import type { Style } from '../hooks/workstation'

const STYLES: readonly Style[] = ['retro', 'modern']
// A fixed day in June, so nothing seasonal sits on the desk unless a test asks for it.
const JUNE = () => new Date(2026, 5, 10, 12).getTime()
const lum = (c: number) => ((c >> 16) & 0xff) * 0.3 + ((c >> 8) & 0xff) * 0.59 + (c & 0xff) * 0.11

test('the style option picks the desk, retro unless it says modern', async () => {
  expect(resolveStyle('modern')).toBe('modern')
  expect(resolveStyle('retro')).toBe('retro')
  expect(resolveStyle(undefined)).toBe('retro')
  expect(resolveStyle('nonsense')).toBe('retro')
})

const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' } as const
for (const style of STYLES)
  for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
    test(`every weather paints ${WHEN[phase]} on the ${style} desk, in the strip and on the card`, { timeoutMs: 20000 }, async () => {
      for (const name of Object.keys(PRESETS)) {
        const d = makeDesk('view', 80, 10, 'summer', { ...CLEAR, ...PRESETS[name], phase }, { style, now: JUNE })
        stepDesk(d, rng(1))
        expect(paintDesk(d).length).toBe(d.w * d.h)
      }
      const card = makeDesk('card', 120, 17, 'winter', { ...CLEAR, phase }, { title: 'WORKSTATION', style, now: JUNE })
      stepDesk(card, rng(1))
      expect(paintDesk(card).length).toBe(card.w * card.h)
    })
  }

test('it fits the narrowest strip and the shortest one, each screen inside the picture', async () => {
  for (const style of STYLES)
    for (const [columns, rows] of [[24, 7], [40, 10], [512, 10]] as const) {
      const d = makeDesk('view', columns, rows, 'autumn', { ...CLEAR, phase: 'night' }, { style, now: JUNE })
      expect(d.screens.length).toBeGreaterThan(0)
      for (const s of d.screens) {
        expect(s.box.x0 >= 0 && s.box.x1 <= d.w && s.box.y0 >= 0 && s.box.y1 <= d.h).toBe(true)
        expect(s.box.x1 > s.box.x0 && s.box.y1 > s.box.y0).toBe(true)
      }
      stepDesk(d, rng(2))
      expect(paintDesk(d).length).toBe(d.w * d.h)
    }
})

test('the power user gets three monitors when there is room, and fewer on a narrow strip', async () => {
  const wide = makeDesk('view', 160, 10, 'summer', { ...CLEAR, phase: 'day' }, { style: 'modern', now: JUNE })
  const narrow = makeDesk('view', 50, 10, 'summer', { ...CLEAR, phase: 'day' }, { style: 'modern', now: JUNE })
  expect(wide.screens.length).toBe(3)
  expect(wide.screens.some(s => s.mode === 'graph')).toBe(true)
  expect(narrow.screens.length).toBeLessThan(3)
  expect(wide.rgb?.fans.length ?? 0).toBeGreaterThan(0)
  expect(wide.rgb?.keys.length ?? 0).toBeGreaterThan(0)
})

test('the screens keep typing: what they show changes from frame to frame', async () => {
  for (const style of STYLES) {
    const d = makeDesk('view', 130, 10, 'summer', { ...CLEAR, phase: 'day' }, { style, now: JUNE })
    const rand = rng(4)
    const box = d.screens[0]!.box
    const screen = (px: Uint32Array) => {
      const out: number[] = []
      for (let y = box.y0; y < box.y1; y++) for (let x = box.x0; x < box.x1; x++) out.push(px[y * d.w + x]!)
      return out.join(',')
    }
    const first = screen(paintDesk(d))
    let changed = false
    for (let i = 0; i < 60 && !changed; i++) {
      stepDesk(d, rand)
      changed = screen(paintDesk(d)) !== first
    }
    expect(changed).toBe(true)
  }
})

test('at night the room goes dark but the screens stay lit', async () => {
  for (const style of STYLES) {
    const day = makeDesk('view', 130, 10, 'summer', { ...CLEAR, phase: 'day' }, { style, now: JUNE })
    const night = makeDesk('view', 130, 10, 'summer', { ...CLEAR, phase: 'night' }, { style, now: JUNE })
    const box = day.screens[0]!.box
    const average = (px: Uint32Array, inScreen: boolean) => {
      let sum = 0
      let n = 0
      for (let y = 0; y < day.h; y++)
        for (let x = 0; x < day.w; x++) {
          const isIn = x >= box.x0 && x < box.x1 && y >= box.y0 && y < box.y1
          if (isIn !== inScreen || day.glass[y * day.w + x]) continue
          sum += lum(px[y * day.w + x]!)
          n++
        }
      return sum / n
    }
    const dayPx = paintDesk(day)
    const nightPx = paintDesk(night)
    expect(average(nightPx, false)).toBeLessThan(average(dayPx, false) * 0.6)
    expect(Math.abs(average(nightPx, true) - average(dayPx, true))).toBeLessThan(8)
  }
})

test('a gray, stormy day dims the room too', async () => {
  const clear = makeDesk('view', 130, 10, 'summer', { ...CLEAR, phase: 'day' }, { now: JUNE })
  const storm = makeDesk('view', 130, 10, 'summer', { ...CLEAR, ...PRESETS.thunderstorm, phase: 'day' }, { now: JUNE })
  expect(storm.light).toBeGreaterThan(clear.light)
})

test('rain beads on the window, and snow piles up along its bottom', async () => {
  const rain = makeDesk('view', 130, 10, 'summer', { ...CLEAR, ...PRESETS.rain, phase: 'day' }, { now: JUNE })
  const dry = makeDesk('view', 130, 10, 'summer', { ...CLEAR, phase: 'day' }, { now: JUNE })
  expect(rain.drops.length).toBeGreaterThan(0)
  expect(dry.drops.length).toBe(0)
  const whiteAlongBottom = (season: 'winter' | 'summer', weather: string) => {
    const d = makeDesk('view', 130, 10, season, { ...CLEAR, ...PRESETS[weather], phase: 'day' }, { now: JUNE })
    const y = d.win.y1
    let n = 0
    for (let x = d.win.x0; x <= d.win.x1; x++) if (d.glass[y * d.w + x] && lum(d.outdoors[y * d.w + x]!) > 200) n++
    return n
  }
  expect(whiteAlongBottom('summer', 'snow')).toBeGreaterThan(whiteAlongBottom('summer', 'clear'))
})

test('a pumpkin sits on the desk in October and a little tree in December, nothing in June', async () => {
  const on = (month: number) => makeDesk('view', 130, 10, 'autumn', { ...CLEAR, phase: 'day' }, { now: () => new Date(2026, month, 10, 12).getTime() }).treat?.kind
  expect(on(9)).toBe('pumpkin')
  expect(on(11)).toBe('tree')
  expect(on(5)).toBe(undefined)
})

test('the card draws its title, a title set on another theme of the collection included', async () => {
  const card = makeDesk('card', 120, 18, 'summer', { ...CLEAR, phase: 'night' }, { title: 'WORKSTATION', now: JUNE })
  expect(card.hasTitle).toBe(true)
  const s = { pluginConfigs: { 'campfire-window@slavetomints-themes': { options: { title: 'MINTS' } } } }
  expect(sharedOption(s, 'workstation-window', 'title')).toBe('MINTS')
})

// The keys' rainbow rolls on with the frame count; it must keep its colors however long the
// view has been up (a negative hue once wrapped to black after about 300 frames).
test('the keyboard stays lit in color after a long while', async () => {
  const d = makeDesk('view', 130, 10, 'summer', { ...CLEAR, phase: 'night' }, { style: 'modern', now: JUNE })
  const rand = rng(6)
  for (let i = 0; i < 600; i++) stepDesk(d, rand)
  const px = paintDesk(d)
  const keys = Array.from(d.rgb!.keys)
  const colorful = keys.filter(i => {
    const c = px[i]!
    const r = (c >> 16) & 0xff
    const g = (c >> 8) & 0xff
    const b = c & 0xff
    return Math.max(r, g, b) - Math.min(r, g, b) > 60
  })
  expect(colorful.length).toBeGreaterThan(keys.length / 2)
})

// The retro desk's raised blinds cover the top of the glass; icicles hang below them.
test('freezing rain hangs icicles on the retro window, under the blinds', async () => {
  for (const style of STYLES) {
    const d = makeDesk('view', 130, 10, 'winter', { ...CLEAR, ...PRESETS['freezing-rain'], phase: 'night' }, { style, now: JUNE })
    let bright = 0
    for (let y = d.win.y0; y < d.win.y0 + 8; y++)
      for (let x = d.win.x0; x <= d.win.x1; x++) if (d.glass[y * d.w + x] && lum(d.outdoors[y * d.w + x]!) > 180) bright++
    expect(bright).toBeGreaterThan(0)
  }
})
