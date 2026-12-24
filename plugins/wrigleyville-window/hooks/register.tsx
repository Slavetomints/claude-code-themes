// Wrigleyville: a box at Wrigley Field above the prompt, looking out over the field, and the
// red marquee at Clark and Addison on the welcome card. The park's own weather, sun and local
// time come from Chicago; everything else (seasons, the info box) is shared.

import type { Register } from 'claude-code'

import { boxCells, makeBox, paintBox, stepBox } from './box'
import { makeMarquee, marqueeCells, paintMarquee, stepMarquee } from './marquee'
import { registerTheme } from './shared/theme'
import type { ThemeSpec } from './shared/theme'

const WRIGLEYVILLE: ThemeSpec = {
  plugin: 'wrigleyville-window',
  colorTheme: { name: 'Wrigleyville', slug: 'wrigleyville' },
  defaultTitle: 'WRIGLEYVILLE',
  home: { name: 'Wrigleyville', lat: 41.9484, lon: -87.6553, timeZone: 'America/Chicago', country: 'US' },
  // The info box's colors: Cubs blue and red, the marquee's amber, the ivy's green.
  ink: {
    frame: '#2a4a8a',
    label: '#cc3433',
    gold: '#ffb43a',
    accent: '#ff6a5a',
    text: '#f4f4f0',
    path: '#7fb0f0',
    branch: '#5aba4a',
    dim: '#9aa0aa',
  },
  view: (columns, rows, season, cond) => {
    const b = makeBox(columns, rows, season, cond)
    return { columns, rows, step: () => stepBox(b), cells: () => boxCells(b, paintBox(b)) }
  },
  card: {
    rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
    minColumns: 60,
    make: (columns, rows, title, season, cond) => {
      const m = makeMarquee(columns, rows, season, cond, { title })
      return { columns, rows, hasTitle: m.hasTitle, step: () => stepMarquee(m), cells: () => marqueeCells(m, paintMarquee(m)) }
    },
  },
}

export const register: Register = (on, options) => registerTheme(on, options, WRIGLEYVILLE)
