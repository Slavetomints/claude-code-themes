// The train: a steam train's carriage window above the prompt with the country sliding
// past, and a steam locomotive crossing a viaduct on the welcome card. Everything else (seasons, weather, the sun, the
// info box) is shared.

import type { Register } from 'claude-code'

import { carriageCells, makeCarriage, paintCarriage, stepCarriage } from './carriage'
import { makeViaduct, paintViaduct, stepViaduct, viaductCells } from './viaduct'
import { registerTheme } from './shared/theme'
import type { ThemeSpec } from './shared/theme'

const TRAIN: ThemeSpec = {
  plugin: 'train-window',
  colorTheme: { name: 'Train', slug: 'train' },
  defaultTitle: 'ALL ABOARD',
  // The info box's colors: carriage brass, seat plush, field gold, sky blue.
  ink: {
    frame: '#6a5a4a',
    label: '#d8a84a',
    gold: '#ffd27a',
    accent: '#c85a4a',
    text: '#f0e8dc',
    path: '#8ab8e0',
    branch: '#8ac06a',
    dim: '#a09888',
  },
  view: (columns, rows, season, cond) => {
    const c = makeCarriage(columns, rows, season, cond)
    return { columns, rows, step: () => stepCarriage(c), cells: () => carriageCells(c, paintCarriage(c)) }
  },
  card: {
    rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
    minColumns: 60,
    make: (columns, rows, title, season, cond) => {
      const v = makeViaduct(columns, rows, title, season, cond)
      return { columns, rows, hasTitle: v.hasTitle, step: () => stepViaduct(v), cells: () => viaductCells(v, paintViaduct(v)) }
    },
  },
}

export const register: Register = (on, options) => registerTheme(on, options, TRAIN)
