// Christmas: a living room on Christmas Eve, above the prompt and on the welcome card. On
// December 24 and 25 it takes over from whichever theme is showing (the takeOver option
// turns that off); any other day it shows when picked in /theme. Everything else (seasons,
// weather, the sun, the info box) is shared.

import type { Register } from 'claude-code'

import { makeRoom, paintRoom, roomCells, stepRoom } from './room'
import { registerTheme } from './shared/theme'
import type { ThemeSpec } from './shared/theme'

export const register: Register = (on, options) => {
  const scene = options.scene
  const spec: ThemeSpec = {
    plugin: 'christmas-window',
    colorTheme: { name: 'Christmas', slug: 'christmas' },
    defaultTitle: 'MERRY CHRISTMAS',
    keepsOwnTitle: true,
    // The info box's colors: holly, berries, tinsel gold, snow.
    ink: {
      frame: '#5a4a3a',
      label: '#e8b84a',
      gold: '#ffd27a',
      accent: '#d83a3a',
      text: '#f4f0e8',
      path: '#8ac8e8',
      branch: '#6ac87a',
      dim: '#a8a098',
    },
    view: (columns, rows, season, cond) => {
      const r = makeRoom('view', columns, rows, season, cond, { scene })
      return { columns, rows, step: () => stepRoom(r), cells: () => roomCells(r, paintRoom(r)) }
    },
    card: {
      rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
      minColumns: 60,
      make: (columns, rows, title, season, cond) => {
        const r = makeRoom('card', columns, rows, season, cond, { title, scene })
        return { columns, rows, hasTitle: true, step: () => stepRoom(r), cells: () => roomCells(r, paintRoom(r)) }
      },
    },
  }
  return registerTheme(on, options, spec)
}
