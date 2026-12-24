// Tokyo toward the bay: the twin-towered Metropolitan Government Building and the Cocoon on
// the left, red-and-white Tokyo Tower in the middle, Roppongi's Mori Tower, and the Skytree
// standing over everything, with Tokyo Bay out to the right and summer fireworks over it.

import type { City } from '../shared/city'

/** Tokyo's skyline, with Tokyo Tower and the Skytree. */
export const TOKYO: City = {
  name: 'Tokyo',
  title: 'TOKYO',
  home: { lat: 35.6762, lon: 139.6503, timeZone: 'Asia/Tokyo', country: 'JP' },
  water: { from: 0.73, freezes: false },
  facades: [0x3e424a, 0x4a4e56, 0x5a5660, 0x6a6660, 0x3a4450, 0x7a7468, 0x4a5464, 0x2e3340],
  landmarks: [
    {
      // The Metropolitan Government Building: a tower that splits into twin peaks.
      name: 'Metropolitan Government Building',
      at: 0.1,
      color: 0x6a6e78,
      parts: [
        { kind: 'block', x: -3.5, w: 7, h: 0.4, windows: 'grid' },
        { kind: 'block', x: -3.5, w: 2.5, h: 0.6, windows: 'grid' },
        { kind: 'block', x: 1, w: 2.5, h: 0.6, windows: 'grid' },
      ],
    },
    {
      // The Mode Gakuen Cocoon Tower: a tapering latticed cocoon.
      name: 'Cocoon Tower',
      at: 0.2,
      color: 0x5a6a7a,
      parts: [{ kind: 'taper', x: -2.5, w: 5, wTop: 3, h: 0.56, xbrace: true }],
    },
    {
      // Tokyo Tower: a red-and-white latticed tower with an antenna, like the Eiffel's cousin.
      name: 'Tokyo Tower',
      at: 0.32,
      color: 0xd8483a,
      parts: [
        { kind: 'taper', x: -3.5, w: 7, wTop: 1.5, h: 0.62, xbrace: true },
        { kind: 'antenna', x: 0, from: 0.62, len: 0.14 },
      ],
    },
    {
      // Roppongi Hills Mori Tower: a broad dark monolith.
      name: 'Mori Tower',
      at: 0.43,
      color: 0x3a4048,
      parts: [{ kind: 'block', x: -3, w: 6, h: 0.56, windows: 'grid' }],
    },
    {
      // Tokyo Skytree: the tallest, a latticed shaft to an observation bulb and a long mast.
      name: 'Tokyo Skytree',
      at: 0.54,
      color: 0x8a9aa8,
      parts: [
        { kind: 'taper', x: -2.5, w: 5, wTop: 2, h: 0.7, xbrace: true },
        { kind: 'ring', x: 0, w: 4, at: 0.7 },
        { kind: 'antenna', x: 0, from: 0.72, len: 0.16 },
      ],
    },
    {
      // Shibuya Scramble Square: a glass slab over the great crossing.
      name: 'Shibuya Scramble Square',
      at: 0.65,
      color: 0x5f7484,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.5, windows: 'grid' }],
    },
  ],
  movers: [
    { kind: 'sailboats' },
    { kind: 'planes' },
    // Summer fireworks over the bay on weekend nights.
    { kind: 'fireworks', at: 0.86, days: [6, 0] },
  ],
}
