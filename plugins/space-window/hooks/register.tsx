// The space station: the cupola above the prompt looking down at the Earth wherever the
// real ISS is right now, with the live weather on the ground under it, and the station
// itself on the welcome card. Everything else (the info box) is shared.

import type { Register } from 'claude-code'

import { cupolaCells, makeCupola, paintCupola, stepCupola } from './cupola'
import { belowUrl, ISS_URL, KP_URL, takeBelow, takeIss, takeKp } from './orbit'
import { registerTheme } from './shared/theme'
import type { ThemeSpec } from './shared/theme'

const SPACE: ThemeSpec = {
  plugin: 'space-window',
  colorTheme: { name: 'Space Station', slug: 'space-station' },
  defaultTitle: 'ORBIT',
  // The info box's colors: hull gray, solar-array gold, Earth blue, aurora green.
  ink: {
    frame: '#5a6070',
    label: '#e8b048',
    gold: '#ffd27a',
    accent: '#9ad8ff',
    text: '#e8ecf4',
    path: '#8ab8f0',
    branch: '#4aff9a',
    dim: '#8a90a0',
  },
  // The ISS's position each minute, the weather on the ground under it every five, the
  // aurora's K index each half hour.
  live: [
    { url: ISS_URL, everyMs: 60_000, take: takeIss },
    { url: () => belowUrl(), everyMs: 5 * 60_000, take: takeBelow },
    { url: KP_URL, everyMs: 30 * 60_000, take: takeKp },
  ],
  view: (columns, rows, _season, cond, where, isPreview) => {
    const c = makeCupola(columns, rows, cond, where, { isPreview })
    return { columns, rows, step: () => stepCupola(c), cells: () => cupolaCells(c, paintCupola(c)) }
  },
  card: {
    rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
    minColumns: 60,
    make: (columns, rows, title, _season, cond) => {
      const c = makeCupola(columns, rows, cond, undefined, { title })
      return { columns, rows, hasTitle: c.card?.hasTitle === true, step: () => stepCupola(c), cells: () => cupolaCells(c, paintCupola(c)) }
    },
  },
}

export const register: Register = (on, options) => registerTheme(on, options, SPACE)
