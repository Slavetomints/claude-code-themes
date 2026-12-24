// Starlit Camp: a camp under the real night sky. Above the prompt, the whole horizon around
// the camp with the fire in the middle; on the welcome card, a clearing in the mountains
// with a tent, the fire and the constellations. Everything else (seasons, weather, the sun,
// the info box) is shared.

import type { Register } from 'claude-code'

import { campCells, makeCamp, paintCamp, stepCamp } from './camp'
import { registerTheme } from './shared/theme'
import type { ThemeSpec } from './shared/theme'

const CAMPFIRE: ThemeSpec = {
  plugin: 'campfire-window',
  colorTheme: { name: 'Starlit Camp', slug: 'campfire' },
  defaultTitle: 'STARLIT CAMP',
  // The info box's colors: firelight, embers, tent canvas, the night sky, pine.
  ink: {
    frame: '#5a4a5a',
    label: '#ffa04a',
    gold: '#ffd27a',
    accent: '#e8782e',
    text: '#f4ece4',
    path: '#9ab0e8',
    branch: '#7ab87a',
    dim: '#a09aa8',
  },
  view: (columns, rows, season, cond, where) => {
    const c = makeCamp('view', columns, rows, season, cond, { where })
    return { columns, rows, step: () => stepCamp(c), cells: () => campCells(c, paintCamp(c)) }
  },
  card: {
    rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
    minColumns: 60,
    make: (columns, rows, title, season, cond, where) => {
      const c = makeCamp('card', columns, rows, season, cond, { title, where })
      return { columns, rows, hasTitle: c.hasTitle, step: () => stepCamp(c), cells: () => campCells(c, paintCamp(c)) }
    },
  },
}

export const register: Register = (on, options) => registerTheme(on, options, CAMPFIRE)
