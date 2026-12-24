// The cabin: a window above the prompt onto a lake in the woods, and a log cabin on the
// welcome card. Everything else (seasons, weather, the sun, the info box) is shared.

import { cardCells, cardRows, makeCard, MIN_COLUMNS, paintCard, stepCard } from './card'
import { makeScene, paint, sceneCells, step } from './scene'
import type { SpecFor, ThemeSpec } from './shared/theme'

const CABIN: ThemeSpec = {
  plugin: 'cabin-window',
  colorTheme: { name: 'Cabin', slug: 'cabin' },
  defaultTitle: 'CABIN',
  // The info box's colors, pulled from the scene: cabin wood, lamp glow, scarf pink, night sky.
  ink: {
    frame: '#7a5a40',
    label: '#d98c5f',
    gold: '#ffc46b',
    accent: '#ff8fae',
    text: '#f3e9dc',
    path: '#a9c7e8',
    branch: '#b5c99a',
    dim: '#a8988a',
  },
  view: (columns, rows, season, cond) => {
    const scene = makeScene(columns, rows, undefined, season, cond)
    return { columns, rows, step: () => step(scene), cells: () => sceneCells(scene, paint(scene)) }
  },
  card: {
    rows: cardRows,
    minColumns: MIN_COLUMNS,
    make: (columns, rows, title, season, cond) => {
      const card = makeCard(columns, rows, title, undefined, season, cond)
      return { columns, rows, hasTitle: card.hasTitle, step: () => stepCard(card), cells: () => cardCells(card, paintCard(card)) }
    },
  },
}

/** The cabin's spec; it takes no options of its own. */
export const specFor: SpecFor = () => CABIN
