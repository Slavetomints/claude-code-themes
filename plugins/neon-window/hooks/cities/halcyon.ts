// Halcyon: an invented megacity, all glass and neon, seen from a high floor. An arcology
// stepping up on the left, a holo-tower, a needle ringed in light, twin towers joined by a
// sky-bridge, a corporate wedge on the right; a maglev threading the blocks below, flying
// cars in lanes, searchlights in the smog.

import type { City } from '../shared/city'

/** Halcyon, the invented neon megacity. */
export const HALCYON: City = {
  name: 'Halcyon',
  title: 'HALCYON',
  facades: [0x1e1c2a, 0x2a2638, 0x24283a, 0x1a1e2c, 0x2e2a3e, 0x34304a, 0x20242e],
  sky: { dayTop: 0x8a8c98, dayLow: 0xc8b8a0, nightTop: 0x07051a, nightLow: 0x4a1a5e },
  neon: {
    colors: [0xff2a8a, 0x2af0ff, 0xb04aff, 0xffd02a, 0x4aff8a, 0xff6a2a],
    billboards: 3,
    lanes: 3,
    searchlights: 3,
    smog: 0.6,
  },
  landmarks: [
    {
      name: 'the Arcology',
      at: 0.18,
      color: 0x2a2638,
      parts: [
        { kind: 'pyramid', x: -12, w: 24, h: 0.62, steps: 6 },
        { kind: 'spire', x: -0.5, w: 2, from: 0.62, len: 0.12, color: 0x8a86a0 },
        { kind: 'ring', x: -4, w: 8, at: 0.5 },
      ],
    },
    {
      name: 'the Holo Tower',
      at: 0.37,
      color: 0x24283a,
      parts: [
        { kind: 'block', x: -4, w: 8, h: 0.68, windows: 'bands' },
        { kind: 'screen', x: -3.5, w: 7, from: 0.36, h: 0.22 },
        { kind: 'antenna', x: 0, from: 0.68, len: 0.1 },
      ],
    },
    {
      name: 'the Needle',
      at: 0.52,
      color: 0x1a1e2c,
      parts: [
        { kind: 'block', x: -1.5, w: 3, h: 0.8, windows: 'ribs' },
        { kind: 'spire', x: -0.5, w: 1, from: 0.8, len: 0.14 },
        { kind: 'ring', x: -3, w: 6, at: 0.5 },
        { kind: 'ring', x: -3, w: 6, at: 0.64 },
        { kind: 'ring', x: -2.5, w: 5, at: 0.76 },
      ],
    },
    {
      name: 'the Twins',
      at: 0.7,
      color: 0x2e2a3e,
      parts: [
        { kind: 'block', x: -9, w: 6, h: 0.74, windows: 'grid' },
        { kind: 'block', x: 3, w: 6, h: 0.68, windows: 'grid' },
        { kind: 'bridge', x: -3, w: 6, at: 0.5 },
        { kind: 'bridge', x: -3, w: 6, at: 0.6 },
        { kind: 'antenna', x: -6, from: 0.74, len: 0.08 },
        { kind: 'antenna', x: 6, from: 0.68, len: 0.08 },
      ],
    },
    {
      name: 'the Wedge',
      at: 0.88,
      color: 0x34304a,
      parts: [
        { kind: 'taper', x: -5, w: 10, wTop: 3, h: 0.7 },
        { kind: 'screen', x: -2.5, w: 5, from: 0.3, h: 0.14 },
      ],
    },
  ],
  movers: [{ kind: 'train', colors: { body: 0x2a2a3a, stripe: 0x2af0ff } }],
}
