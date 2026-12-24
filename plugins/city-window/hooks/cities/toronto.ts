// Toronto toward Lake Ontario: First Canadian Place and the bank towers of the Financial
// District, the CN Tower standing far over them with its pod and mast, and the lake out to
// the right, icing along the harbourfront in winter.

import type { City } from '../shared/city'

/** Toronto on Lake Ontario, with the CN Tower. */
export const TORONTO: City = {
  name: 'Toronto',
  title: 'TORONTO',
  home: { lat: 43.6532, lon: -79.3832, timeZone: 'America/Toronto', country: 'CA' },
  water: { from: 0.72, freezes: true },
  facades: [0x3e434c, 0x4e4a46, 0x5a5650, 0x6a6258, 0x3a4450, 0x7a7266, 0x4a5460, 0x2e3338],
  landmarks: [
    {
      // First Canadian Place: a tall white marble slab.
      name: 'First Canadian Place',
      at: 0.12,
      color: 0xd8d4c8,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.64, windows: 'ribs' }],
    },
    {
      // Scotia Plaza: a red-granite tower.
      name: 'Scotia Plaza',
      at: 0.2,
      color: 0x8a4a40,
      parts: [{ kind: 'block', x: -2, w: 4, h: 0.56, windows: 'grid' }],
    },
    {
      // The CN Tower: a slender concrete shaft to a round pod and a long antenna mast.
      name: 'CN Tower',
      at: 0.34,
      color: 0xaab0b8,
      parts: [
        { kind: 'taper', x: -1.5, w: 3, wTop: 1.2, h: 0.72 },
        { kind: 'ring', x: 0, w: 5, at: 0.6 },
        { kind: 'antenna', x: 0, from: 0.72, len: 0.18 },
      ],
    },
    {
      // Commerce Court West: a dark stainless tower.
      name: 'Commerce Court',
      at: 0.46,
      color: 0x33383e,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.54, windows: 'grid' }],
    },
    {
      // Aura, the tallest residential tower.
      name: 'Aura',
      at: 0.56,
      color: 0x5f6e7a,
      parts: [
        { kind: 'block', x: -2, w: 4, h: 0.58, windows: 'grid' },
        { kind: 'spire', x: -0.5, w: 1, from: 0.58, len: 0.08 },
      ],
    },
    {
      // The Toronto Star building and the waterfront blocks.
      name: 'Waterfront',
      at: 0.65,
      color: 0x4a5560,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.44, windows: 'grid' }],
    },
  ],
  movers: [{ kind: 'sailboats' }, { kind: 'planes' }],
}
