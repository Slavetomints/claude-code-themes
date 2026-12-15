// The city: a high-rise window above the prompt looking out at the skyline, and the
// skyline as a panorama on the welcome card. The `city` option picks which city;
// everything else (seasons, weather, the sun, the info box) is shared.

import type { Register } from 'claude-code'

import { cityNamed } from './cities'
import { registerTheme } from './shared/theme'
import type { ThemeSpec } from './shared/theme'
import { makeSkyline, paintSkyline, skylineCells, stepSkyline } from './shared/skyline'

const citySpec = (name: unknown): ThemeSpec => {
  const city = cityNamed(name)
  return {
    plugin: 'city-window',
    colorTheme: { name: city.name, slug: city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
    defaultTitle: city.title,
    // A real city shows its own weather and local time.
    home: city.home ? { name: city.name, ...city.home } : undefined,
    // The info box's colors: steel, lake blue, window gold, the flag's red stars.
    ink: {
      frame: '#4a505c',
      label: '#7fc4f0',
      gold: '#ffc46b',
      accent: '#ff5a6a',
      text: '#e8ecf2',
      path: '#9ad8ff',
      branch: '#8fd0a0',
      dim: '#8a909a',
    },
    view: (columns, rows, season, cond) => {
      const s = makeSkyline(city, columns, rows, season, cond)
      return { columns, rows, step: () => stepSkyline(s), cells: () => skylineCells(s, paintSkyline(s)) }
    },
    card: {
      rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
      minColumns: 60,
      make: (columns, rows, title, season, cond) => {
        const s = makeSkyline(city, columns, rows, season, cond, { title })
        return { columns, rows, hasTitle: s.hasTitle, step: () => stepSkyline(s), cells: () => skylineCells(s, paintSkyline(s)) }
      },
    },
  }
}

export const register: Register = (on, options) => registerTheme(on, options, citySpec(options.city))
