// Paris across the rooftops to the Seine: Sacré-Coeur white on its hill, the towers and spire
// of Notre-Dame, the Eiffel Tower standing over the city, dark Montparnasse and the towers of
// La Defense beyond, with the river out to the right and the bateaux on it.

import type { City } from '../shared/city'

export const PARIS: City = {
  name: 'Paris',
  title: 'PARIS',
  home: { lat: 48.8566, lon: 2.3522, timeZone: 'Europe/Paris', country: 'FR' },
  water: { from: 0.74, freezes: false },
  facades: [0x6a6256, 0x7a7262, 0x8a7e6a, 0x5a564c, 0x9a8e78, 0x6a6a5e, 0x4a4840, 0x7e7464],
  landmarks: [
    {
      // The Basilica of Sacre-Coeur: white domes on the hill of Montmartre.
      name: 'Sacre-Coeur',
      at: 0.14,
      color: 0xe6e2d6,
      parts: [
        { kind: 'block', x: -3, w: 6, h: 0.26, windows: 'ribs' },
        { kind: 'pyramid', x: -1.5, w: 3, h: 0.42, steps: 2, color: 0xeef0ea },
        { kind: 'spire', x: -0.5, w: 1, from: 0.42, len: 0.05, color: 0xcfc8b4 },
      ],
    },
    {
      // Notre-Dame: two square towers, a long nave, and the spire rebuilt over the crossing.
      name: 'Notre-Dame',
      at: 0.28,
      color: 0x8a7e68,
      parts: [
        { kind: 'block', x: -3, w: 2.5, h: 0.34, windows: 'ribs' },
        { kind: 'block', x: 0.5, w: 2.5, h: 0.34, windows: 'ribs' },
        { kind: 'block', x: -0.5, w: 1.5, h: 0.28, windows: 'none' },
        { kind: 'spire', x: -0.5, w: 1, from: 0.3, len: 0.12 },
      ],
    },
    {
      // The Eiffel Tower: an iron lattice spreading from four feet to a needle over the city.
      name: 'Eiffel Tower',
      at: 0.45,
      color: 0x8a6c4a,
      parts: [
        { kind: 'taper', x: -4, w: 8, wTop: 1.5, h: 0.82, xbrace: true },
        { kind: 'spire', x: -0.5, w: 1, from: 0.82, len: 0.08 },
      ],
    },
    {
      // The Tour Montparnasse: the one dark modern slab on the skyline.
      name: 'Tour Montparnasse',
      at: 0.58,
      color: 0x2e3236,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.58, windows: 'grid' }],
    },
    {
      // La Defense: the business district's glass towers beyond the city.
      name: 'La Defense',
      at: 0.67,
      color: 0x7a8a96,
      parts: [
        { kind: 'block', x: -2.5, w: 5, h: 0.5, windows: 'grid' },
        { kind: 'block', x: -3.5, w: 2, h: 0.44, windows: 'grid' },
      ],
    },
  ],
  movers: [{ kind: 'sailboats' }, { kind: 'planes' }],
}
