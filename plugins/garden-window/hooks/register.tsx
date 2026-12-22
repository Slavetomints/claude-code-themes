// The Japanese garden: a maple, a koi pond, a stone lantern and a red bridge, above the prompt
// and on the welcome card. The tree blossoms in spring, greens in summer, reddens in autumn and
// stands bare under snow in winter; the pond ripples in the rain. Everything else (the season,
// the sun, the weather, the info box) is shared.

import type { Register } from 'claude-code'

import { makeScene, paintScene, sceneCells, stepScene } from './garden'
import { registerTheme } from './shared/theme'
import type { ThemeSpec } from './shared/theme'

export const register: Register = (on, options) => {
  const spec: ThemeSpec = {
    plugin: 'garden-window',
    colorTheme: { name: 'Garden', slug: 'garden' },
    defaultTitle: 'GARDEN',
    // The info box's colors: blossom pink, maple red, moss green, stone and lantern gold.
    ink: {
      frame: '#5a4a4e',
      label: '#e08aa8',
      gold: '#f0c060',
      accent: '#d8584a',
      text: '#f2eef0',
      path: '#7fc8a0',
      branch: '#6fcf97',
      dim: '#a8a0a2',
    },
    view: (columns, rows, season, cond) => {
      const s = makeScene('view', columns, rows, season, cond)
      return { columns, rows, step: () => stepScene(s), cells: () => sceneCells(s, paintScene(s)) }
    },
    card: {
      rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
      minColumns: 60,
      make: (columns, rows, title, season, cond) => {
        const s = makeScene('card', columns, rows, season, cond, { title })
        return { columns, rows, hasTitle: s.hasTitle, step: () => stepScene(s), cells: () => sceneCells(s, paintScene(s)) }
      },
    },
  }
  return registerTheme(on, options, spec)
}
