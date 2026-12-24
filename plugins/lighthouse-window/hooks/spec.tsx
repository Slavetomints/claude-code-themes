// The lighthouse: a tower on a rocky coast above the prompt and on the welcome card. The sea
// rolls to the horizon, the surf builds with the real wind, fog rolls in off the water, and at
// night the beam sweeps out across the sky. Everything else (seasons, weather, the sun, the
// info box) is shared.

import { makeScene, paintScene, sceneCells, stepScene } from './lighthouse'
import type { SpecFor, ThemeSpec } from './shared/theme'

/** The lighthouse's spec; it takes no options of its own. */
export const specFor: SpecFor = () => {
  const spec: ThemeSpec = {
    plugin: 'lighthouse-window',
    colorTheme: { name: 'Lighthouse', slug: 'lighthouse' },
    defaultTitle: 'LIGHTHOUSE',
    // The info box's colors: beam gold, sea blue, foam white and weathered red.
    ink: {
      frame: '#3a4a5e',
      label: '#f4c05a',
      gold: '#ffd980',
      accent: '#5fb0d8',
      text: '#eef2f6',
      path: '#7fd0e8',
      branch: '#6fcf97',
      dim: '#98a4b0',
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
  return spec
}
