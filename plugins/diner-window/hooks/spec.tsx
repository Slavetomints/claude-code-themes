// The Diner theme: a booth by the window of an all-night diner, above the prompt and on the
// welcome card (diner.ts draws both). Everything else (seasons, weather, the sun, the info box)
// is shared.

import { dinerCells, makeDiner, paintDiner, stepDiner } from './diner'
import type { SpecFor, ThemeSpec } from './shared/theme'

/** The diner's spec; it takes no options of its own. */
export const specFor: SpecFor = () => {
  const spec: ThemeSpec = {
    plugin: 'diner-window',
    colorTheme: { name: 'Diner', slug: 'diner' },
    defaultTitle: 'DINER',
    // The info box's colors: neon pink, the counter's teal and mustard.
    ink: {
      frame: '#4a3a44',
      label: '#ff7aa8',
      gold: '#f4c868',
      accent: '#6ae0d6',
      text: '#f4ece8',
      path: '#8ae8e0',
      branch: '#f4a070',
      dim: '#a0929a',
    },
    view: (columns, rows, season, cond) => {
      const d = makeDiner('view', columns, rows, season, cond)
      return { columns, rows, step: () => stepDiner(d), cells: () => dinerCells(d, paintDiner(d)) }
    },
    card: {
      rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
      minColumns: 60,
      make: (columns, rows, title, season, cond) => {
        const d = makeDiner('card', columns, rows, season, cond, { title })
        return { columns, rows, hasTitle: d.hasTitle, step: () => stepDiner(d), cells: () => dinerCells(d, paintDiner(d)) }
      },
    },
  }
  return spec
}
