// The workstation: a desk by a window, above the prompt and on the welcome card. The `style`
// option picks the desk, a beige tower and a green CRT (`retro`) or dark monitors full of code
// (`modern`); the window beside it shows the real weather. Everything else (seasons, weather,
// the sun, the info box) is shared.

import { deskCells, makeDesk, paintDesk, resolveStyle, stepDesk } from './workstation'
import type { Ink, SpecFor, ThemeSpec } from './shared/theme'

/** The info box's colors, one set per desk: phosphor green and beige, or editor purple and blue. */
const INK: Record<'retro' | 'modern', Ink> = {
  retro: {
    frame: '#3a4a38',
    label: '#5aff7a',
    gold: '#e8dcb0',
    accent: '#3ae86a',
    text: '#e4f4e0',
    path: '#9af0a8',
    branch: '#ffcb6b',
    dim: '#8a9a88',
  },
  modern: {
    frame: '#3a3c50',
    label: '#c792ea',
    gold: '#ffcb6b',
    accent: '#82aaff',
    text: '#e4e6f4',
    path: '#89ddff',
    branch: '#c3e88d',
    dim: '#8a8eac',
  },
}

/** The workstation's spec, for the desk the `style` option picks. */
export const specFor: SpecFor = options => {
  const style = resolveStyle(options.style)
  const spec: ThemeSpec = {
    plugin: 'workstation-window',
    colorTheme: { name: 'Workstation', slug: 'workstation' },
    defaultTitle: 'WORKSTATION',
    ink: INK[style],
    view: (columns, rows, season, cond) => {
      const d = makeDesk('view', columns, rows, season, cond, { style })
      return { columns, rows, step: () => stepDesk(d), cells: () => deskCells(d, paintDesk(d)) }
    },
    card: {
      rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
      minColumns: 60,
      make: (columns, rows, title, season, cond) => {
        const d = makeDesk('card', columns, rows, season, cond, { title, style })
        return { columns, rows, hasTitle: d.hasTitle, step: () => stepDesk(d), cells: () => deskCells(d, paintDesk(d)) }
      },
    },
  }
  return spec
}
