// Sydney toward the harbour: the Sydney Tower's golden turret on its spindle, the twisting
// crown of Crown Sydney, the towers of the CBD, and on the harbour the white shells of the
// Opera House with the steel arch of the Harbour Bridge beyond. South of the equator, so its
// seasons run opposite yours.

import type { City } from '../shared/city'

/** Sydney's skyline on the harbour, with Sydney Tower. */
export const SYDNEY: City = {
  name: 'Sydney',
  title: 'SYDNEY',
  home: { lat: -33.8688, lon: 151.2093, timeZone: 'Australia/Sydney', country: 'AU' },
  water: { from: 0.72, freezes: false },
  facades: [0x4a4e54, 0x565258, 0x625c52, 0x6e665a, 0x44505a, 0x7a7266, 0x505a64, 0x343a44],
  landmarks: [
    {
      // Crown Sydney: a twisting glass tower on the water's edge.
      name: 'Crown Sydney',
      at: 0.16,
      color: 0x8fa8b4,
      parts: [{ kind: 'taper', x: -2.5, w: 5, wTop: 3, h: 0.66 }],
    },
    {
      // The Sydney Tower Eye: a slender spindle to a golden turret.
      name: 'Sydney Tower',
      at: 0.3,
      color: 0xb8a060,
      parts: [
        { kind: 'taper', x: -1, w: 2, wTop: 1, h: 0.66 },
        { kind: 'ring', x: 0, w: 4, at: 0.6 },
        { kind: 'spire', x: -0.5, w: 1, from: 0.66, len: 0.14 },
      ],
    },
    {
      // Governor Phillip Tower and the CBD banks.
      name: 'Governor Phillip Tower',
      at: 0.42,
      color: 0x5f6a74,
      parts: [
        { kind: 'block', x: -2.5, w: 5, h: 0.6, windows: 'grid' },
        { kind: 'antenna', x: 0, from: 0.6, len: 0.08 },
      ],
    },
    {
      // Chifley Tower.
      name: 'Chifley Tower',
      at: 0.53,
      color: 0x6a6e76,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.54, windows: 'grid' }],
    },
    {
      // Barangaroo's International Towers down by the harbour.
      name: 'Barangaroo',
      at: 0.64,
      color: 0x4e5a64,
      parts: [
        { kind: 'block', x: -3, w: 3, h: 0.5, windows: 'grid' },
        { kind: 'block', x: 0.5, w: 2.5, h: 0.44, windows: 'grid' },
      ],
    },
  ],
  movers: [
    // The Opera House on its point, the Harbour Bridge arching over the water beyond it.
    { kind: 'opera', at: 0.77 },
    { kind: 'bridge', style: 'arch', at: 0.88, color: 0x9aa0a8 },
    { kind: 'sailboats' },
    { kind: 'planes' },
  ],
}
