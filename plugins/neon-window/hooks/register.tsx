// The neon city: its skyline from a high floor above the prompt, and the whole megacity
// as a panorama on the welcome card. Everything else (seasons, weather, the sun, the info
// box) is shared.

import type { Register } from 'claude-code'

import { cityNamed } from './cities'
import { registerTheme } from './shared/theme'
import type { ThemeSpec } from './shared/theme'
import { makeSkyline, paintSkyline, skylineCells, stepSkyline } from './shared/skyline'
import { makePanorama, panoramaCells, paintPanorama, stepPanorama } from './panorama'

const neonSpec = (name: unknown): ThemeSpec => {
  const city = cityNamed(name)
  return {
    plugin: 'neon-window',
    colorTheme: { name: city.name, slug: city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
    defaultTitle: city.title,
    // The info box's colors: hot pink, cyan, violet and sodium yellow on the dark.
    ink: {
      frame: '#b04aff',
      label: '#ff2a8a',
      gold: '#ffd02a',
      accent: '#2af0ff',
      text: '#f0e8ff',
      path: '#2af0ff',
      branch: '#4aff8a',
      dim: '#8a80a0',
    },
    view: (columns, rows, season, cond) => {
      const s = makeSkyline(city, columns, rows, season, cond)
      return { columns, rows, step: () => stepSkyline(s), cells: () => skylineCells(s, paintSkyline(s)) }
    },
    card: {
      rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
      minColumns: 60,
      make: (columns, rows, title, season, cond) => {
        const p = makePanorama(city, columns, rows, title, season, cond)
        return { columns, rows, hasTitle: p.hasTitle, step: () => stepPanorama(p), cells: () => panoramaCells(p, paintPanorama(p)) }
      },
    },
  }
}

export const register: Register = (on, options) => registerTheme(on, options, neonSpec(options.city))
