// Seattle toward Puget Sound: the Space Needle's saucer on its tripod, dark Columbia Center
// over the skyline, the older Smith Tower with its pyramid cap, and the Sound out to the
// right under the big grey Northwest sky.

import type { City } from '../shared/city'

/** Seattle on Elliott Bay, with the Space Needle. */
export const SEATTLE: City = {
  name: 'Seattle',
  title: 'SEATTLE',
  home: { lat: 47.6062, lon: -122.3321, timeZone: 'America/Los_Angeles', country: 'US' },
  water: { from: 0.72, freezes: false },
  facades: [0x44484e, 0x4e4a46, 0x565258, 0x605a50, 0x3e4852, 0x6a6458, 0x4a545e, 0x303640],
  landmarks: [
    {
      // The Space Needle: a thin tripod to a wide flying-saucer deck and a spire.
      name: 'Space Needle',
      at: 0.15,
      color: 0xc8ccd0,
      parts: [
        { kind: 'taper', x: -1.5, w: 3, wTop: 1, h: 0.5 },
        { kind: 'ring', x: 0, w: 7, at: 0.5 },
        { kind: 'spire', x: -0.5, w: 1, from: 0.52, len: 0.08 },
      ],
    },
    {
      // Columbia Center: a dark three-lobed monolith, the tallest.
      name: 'Columbia Center',
      at: 0.32,
      color: 0x2e3238,
      parts: [{ kind: 'block', x: -3, w: 6, h: 0.72, windows: 'grid' }],
    },
    {
      // The Smith Tower: an old white tower with a pyramid cap.
      name: 'Smith Tower',
      at: 0.44,
      color: 0xcfccc0,
      parts: [
        { kind: 'block', x: -1.5, w: 3, h: 0.44, windows: 'ribs' },
        { kind: 'pyramid', x: -1.5, w: 3, h: 0.54, steps: 2, color: 0xaab0a8 },
      ],
    },
    {
      // The Rainier Tower, slim on its tapered pedestal.
      name: 'Rainier Tower',
      at: 0.54,
      color: 0x6a7682,
      parts: [{ kind: 'taper', x: -2, w: 4, wTop: 3, h: 0.56 }],
    },
    {
      // The waterfront towers down on the Sound.
      name: 'Waterfront',
      at: 0.65,
      color: 0x4a545e,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.46, windows: 'grid' }],
    },
  ],
  movers: [{ kind: 'sailboats' }, { kind: 'planes' }],
}
