// New Year's: a city skyline at night, above the prompt and on the welcome card. From New
// Year's Eve into New Year's Day it takes over from whichever theme is showing (the takeOver
// option turns that off); any other day it shows when picked in /theme. The night runs by
// your own clock: a countdown clock, then the last minute, then fireworks over the city and
// the new year. Everything else (seasons, weather, the sun, the info box) is shared.

import type { Register } from 'claude-code'

import { makeScene, paintScene, sceneCells, stepScene } from './skyline'
import { registerTheme } from './shared/theme'
import type { ThemeSpec } from './shared/theme'

export const register: Register = (on, options) => {
  const scene = options.scene
  const spec: ThemeSpec = {
    plugin: 'newyear-window',
    colorTheme: { name: 'New Year', slug: 'newyear' },
    defaultTitle: 'HAPPY NEW YEAR',
    keepsOwnTitle: true,
    // The info box's colors: midnight gold, champagne, fireworks pink and blue on the dark.
    ink: {
      frame: '#3a3a5a',
      label: '#ffd86a',
      gold: '#ffe8a0',
      accent: '#ff9ad8',
      text: '#f0f0fa',
      path: '#8ad8ff',
      branch: '#9ad0ff',
      dim: '#9a9ab0',
    },
    view: (columns, rows, season, cond) => {
      const s = makeScene('view', columns, rows, season, cond, { scene })
      return { columns, rows, step: () => stepScene(s), cells: () => sceneCells(s, paintScene(s)) }
    },
    card: {
      rows: columns => Math.max(16, Math.min(26, Math.round(columns / 7))),
      minColumns: 60,
      make: (columns, rows, title, season, cond) => {
        const s = makeScene('card', columns, rows, season, cond, { title, scene })
        return { columns, rows, hasTitle: s.hasTitle, step: () => stepScene(s), cells: () => sceneCells(s, paintScene(s)) }
      },
    },
  }
  return registerTheme(on, options, spec)
}
