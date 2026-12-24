// Downtown Los Angeles under a wide sky: the Wilshire Grand's sail and spire, the round-
// crowned US Bank Tower, and the bank towers of Bunker Hill, the city sprawling off into the
// haze with no water in sight.

import type { City } from '../shared/city'

/** Los Angeles: downtown's towers, the Wilshire Grand and the US Bank Tower among them. */
export const LOS_ANGELES: City = {
  name: 'Los Angeles',
  title: 'LOS ANGELES',
  home: { lat: 34.0522, lon: -118.2437, timeZone: 'America/Los_Angeles', country: 'US' },
  facades: [0x4a4e54, 0x5a5650, 0x6a6258, 0x7a7262, 0x44505a, 0x8a8274, 0x5a646e, 0x3a4048],
  landmarks: [
    {
      // The Wilshire Grand Center: a glass tower to a sail-like crown and a spire.
      name: 'Wilshire Grand Center',
      at: 0.14,
      color: 0x8fb0c4,
      parts: [
        { kind: 'taper', x: -3, w: 6, wTop: 4, h: 0.76 },
        { kind: 'spire', x: -0.5, w: 1, from: 0.76, len: 0.12 },
      ],
    },
    {
      // The US Bank Tower: a cylindrical tower with a glass-crown top.
      name: 'US Bank Tower',
      at: 0.27,
      color: 0x9aa0a6,
      parts: [
        { kind: 'block', x: -2.5, w: 5, h: 0.66, windows: 'grid' },
        { kind: 'ring', x: 0, w: 5, at: 0.66 },
      ],
    },
    {
      // Aon Center: a dark square column.
      name: 'Aon Center',
      at: 0.38,
      color: 0x33383e,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.58, windows: 'grid' }],
    },
    {
      // The Gas Company Tower: a glass slab with a cylinder set into its crown.
      name: 'Gas Company Tower',
      at: 0.48,
      color: 0x5f7080,
      parts: [{ kind: 'block', x: -3, w: 6, h: 0.56, windows: 'bands' }],
    },
    {
      // Two California Plaza.
      name: 'Two California Plaza',
      at: 0.58,
      color: 0x6a6e76,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.5, windows: 'grid' }],
    },
    {
      // The Oue Skyspace and the towers off down Figueroa.
      name: 'Figueroa',
      at: 0.68,
      color: 0x4a545e,
      parts: [{ kind: 'block', x: -2, w: 4, h: 0.44, windows: 'grid' }],
    },
  ],
  movers: [{ kind: 'planes' }],
}
