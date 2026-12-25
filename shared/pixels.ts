// Pixels to terminal cells, and the small helpers every scene uses.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

/** Small seeded PRNG, so the same width always grows the same forest. */
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Two 0xRRGGBB colors mixed: t = 0 gives a, 1 gives b. */
export const mix = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, t))
  // Written out per channel, with no closure: scenes call this hundreds of thousands of times
  // a frame, and a function made on every call is slow in the runtime plugins run in.
  const ar = (a >> 16) & 0xff, ag = (a >> 8) & 0xff, ab = a & 0xff
  const br = (b >> 16) & 0xff, bg = (b >> 8) & 0xff, bb = b & 0xff
  return (Math.round(ar + (br - ar) * k) << 16) | (Math.round(ag + (bg - ag) * k) << 8) | Math.round(ab + (bb - ab) * k)
}

/** How much finer than one half block per pixel the band draws. See toCellsFine. */
export const SCALE = 2

// The block characters a cell can draw at 2 by 4 detail. A shape and its inverse draw the same
// with the colors swapped, so each pair appears once. All are Block Elements, which terminals
// draw themselves rather than from the font, so they tile without seams. In order, since the
// first of two that fit equally well wins: upper half, lower quarter, lower three quarters,
// left half, the four quadrants, and the two diagonal pairs of quadrants.
const FINE_GLYPHS = [0x2580, 0x2582, 0x2586, 0x258c, 0x2598, 0x259d, 0x2596, 0x2597, 0x259a, 0x259e]

// The last frame packed at each size: its pixels and its cells. Most of a scene holds still from
// one frame to the next, and telling that a cell did is far cheaper than fitting it again.
const packed = new Map<number, { px: Uint32Array; words: Uint32Array }>()
/** Sizes remembered at once: a view and a card, before and after the terminal is resized. */
const REMEMBERED = 4

/**
 * Packs `(columns * 2) * (rows * 4)` pixels into a Raster's `cells`. Each cell takes the
 * block character and two colors that come closest to its eight pixels: a quarter, half or
 * three-quarter split for horizons and shorelines, quadrants for edges that run up and down.
 */
export const toCellsFine = (columns: number, rows: number, px: Uint32Array): string => {
  const w = columns * 2
  const size = columns * 65536 + rows
  const last = packed.get(size)
  const old = last?.px
  const words = last?.words ?? new Uint32Array(columns * rows * 3)
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      // The cell's eight pixels, two across and four down.
      const a = row * 4 * w + col * 2
      const c = a + w
      const e = c + w
      const g = e + w
      const p0 = px[a]!
      const p1 = px[a + 1]!
      const p2 = px[c]!
      const p3 = px[c + 1]!
      const p4 = px[e]!
      const p5 = px[e + 1]!
      const p6 = px[g]!
      const p7 = px[g + 1]!
      if (old && p0 === old[a] && p1 === old[a + 1] && p2 === old[c] && p3 === old[c + 1] && p4 === old[e] && p5 === old[e + 1] && p6 === old[g] && p7 === old[g + 1]) continue
      const i = (row * columns + col) * 3
      if (p0 === p1 && p0 === p2 && p0 === p3 && p0 === p4 && p0 === p5 && p0 === p6 && p0 === p7) {
        words[i] = 0x2580
        words[i + 1] = words[i + 2] = p0 & 0xf8f8f8
        continue
      }
      // Each quadrant's sum of each channel, and the top and bottom rows'. Every shape is made of
      // these. Red and blue travel in one number, 16 bits apart, since eight 8-bit values never
      // reach 2^11.
      const ul = (p0 & 0xff00ff) + (p2 & 0xff00ff)
      const ur = (p1 & 0xff00ff) + (p3 & 0xff00ff)
      const ll = (p4 & 0xff00ff) + (p6 & 0xff00ff)
      const lr = (p5 & 0xff00ff) + (p7 & 0xff00ff)
      const gul = ((p0 >> 8) & 0xff) + ((p2 >> 8) & 0xff)
      const gur = ((p1 >> 8) & 0xff) + ((p3 >> 8) & 0xff)
      const gll = ((p4 >> 8) & 0xff) + ((p6 >> 8) & 0xff)
      const glr = ((p5 >> 8) & 0xff) + ((p7 >> 8) & 0xff)
      const all = ul + ur + ll + lr
      const gall = gul + gur + gll + glr
      const top = (p0 & 0xff00ff) + (p1 & 0xff00ff)
      const gtop = ((p0 >> 8) & 0xff) + ((p1 >> 8) & 0xff)
      const low = (p6 & 0xff00ff) + (p7 & 0xff00ff)
      const glow = ((p6 >> 8) & 0xff) + ((p7 >> 8) & 0xff)
      // The closest shape is the one whose two colors keep the most of the pixels' energy: the
      // sum of each side's square over its size, times 12 so it stays a whole number.
      let best = 0
      let bestFit = halves(ul + ur, gul + gur, all, gall)
      let fit = quarter(low, glow, all, gall)
      if (fit > bestFit) {
        best = 1
        bestFit = fit
      }
      fit = quarter(top, gtop, all, gall)
      if (fit > bestFit) {
        best = 2
        bestFit = fit
      }
      fit = halves(ul + ll, gul + gll, all, gall)
      if (fit > bestFit) {
        best = 3
        bestFit = fit
      }
      fit = quarter(ul, gul, all, gall)
      if (fit > bestFit) {
        best = 4
        bestFit = fit
      }
      fit = quarter(ur, gur, all, gall)
      if (fit > bestFit) {
        best = 5
        bestFit = fit
      }
      fit = quarter(ll, gll, all, gall)
      if (fit > bestFit) {
        best = 6
        bestFit = fit
      }
      fit = quarter(lr, glr, all, gall)
      if (fit > bestFit) {
        best = 7
        bestFit = fit
      }
      fit = halves(ul + lr, gul + glr, all, gall)
      if (fit > bestFit) {
        best = 8
        bestFit = fit
      }
      fit = halves(ur + ll, gur + gll, all, gall)
      if (fit > bestFit) best = 9
      // That shape's covered side: its sums, and how many pixels it has.
      let s = ur + ll
      let gs = gur + gll
      let n = 4
      switch (best) {
        case 0:
          s = ul + ur
          gs = gul + gur
          break
        case 1:
          s = low
          gs = glow
          n = 2
          break
        case 2:
          s = all - top
          gs = gall - gtop
          n = 6
          break
        case 3:
          s = ul + ll
          gs = gul + gll
          break
        case 4:
          s = ul
          gs = gul
          n = 2
          break
        case 5:
          s = ur
          gs = gur
          n = 2
          break
        case 6:
          s = ll
          gs = gll
          n = 2
          break
        case 7:
          s = lr
          gs = glr
          n = 2
          break
        case 8:
          s = ul + lr
          gs = gul + glr
          break
      }
      const t = all - s
      const m = 8 - n
      words[i] = FINE_GLYPHS[best]!
      words[i + 1] = ((Math.round((s >> 16) / n) << 16) | (Math.round(gs / n) << 8) | Math.round((s & 0xffff) / n)) & 0xf8f8f8
      words[i + 2] = ((Math.round((t >> 16) / m) << 16) | (Math.round((gall - gs) / m) << 8) | Math.round((t & 0xffff) / m)) & 0xf8f8f8
    }
  }
  if (!last && packed.size >= REMEMBERED) packed.delete(packed.keys().next().value!)
  packed.set(size, { px: px.slice(), words })
  return toBase64(words)
}

// How well two colors do for four pixels and the other four, times 12. `s` holds red and blue
// sums (see toCellsFine), `g` green, for one side; `all` and `gall` for the whole cell.
const halves = (s: number, g: number, all: number, gall: number) => {
  const t = all - s
  const h = gall - g
  const r = s >> 16
  const b = s & 0xffff
  const u = t >> 16
  const v = t & 0xffff
  return 3 * (r * r + g * g + b * b + u * u + h * h + v * v)
}

// The same for two pixels and the other six.
const quarter = (s: number, g: number, all: number, gall: number) => {
  const t = all - s
  const h = gall - g
  const r = s >> 16
  const b = s & 0xffff
  const u = t >> 16
  const v = t & 0xffff
  return 6 * (r * r + g * g + b * b) + 2 * (u * u + h * h + v * v)
}

/** Packs `w * (rows * 2)` pixels into a Raster's `cells`: one upper half block per cell, top pixel as foreground. */
export const toCells = (w: number, rows: number, px: Uint32Array): string => {
  const words = new Uint32Array(w * rows * 3)
  for (let row = 0; row < rows; row++) {
    for (let x = 0; x < w; x++) {
      const i = (row * w + x) * 3
      words[i] = 0x2580
      words[i + 1] = px[2 * row * w + x]! & 0xf8f8f8
      words[i + 2] = px[(2 * row + 1) * w + x]! & 0xf8f8f8
    }
  }
  return toBase64(words)
}

/** A cells array as the base64 string a Raster takes. */
export const toBase64 = (words: Uint32Array): string => {
  const bytes: Uint8Array & { toBase64?: () => string } = new Uint8Array(words.buffer)
  // Built in where the engine is new enough, and then it costs next to nothing.
  if (bytes.toBase64) return bytes.toBase64()
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}
