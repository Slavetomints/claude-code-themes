// The Workstation theme's scene: a desk by a window, drawn two ways (a wide strip above the
// prompt and the welcome card). The `style` option picks the desk: `retro`, a beige tower and
// a CRT glowing green text, or `modern`, two dark monitors full of code, a mechanical keyboard,
// a lamp and a plant. Either way the window beside it shows the real weather outside, the
// screens type and scroll, and at night the room goes dark and the screens light the desk.
//
// The seasons show outside (snow, blossom, leaves, autumn color), and on the desk: a pumpkin
// in October, a little tree in December.

import { CLEAR, mixColor, windPush } from './shared/conditions'
import type { Conditions } from './shared/conditions'
import { makeGlow } from './shared/fire'
import { glyph } from './shared/font'
import { paintPumpkin, paintXmasTree } from './shared/holidays'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import { makeFall, paintFall, stepFall } from './shared/season'
import type { Fall, Season } from './shared/season'
import { amountOf, drawIcicles, drawPile, isRainy, isSnowy, makeDrops, makeSkyWeather, moveDrops, openAir, paintDrops, paintGlaze, paintSkyWeather, stepSkyWeather } from './shared/weather-fx'
import type { Drop, SkyWeather } from './shared/weather-fx'

/** Which picture: the view above the prompt or the welcome card. */
export type Kind = 'view' | 'card'

/** Which desk: the beige tower and green CRT, or the dark monitors full of code. */
export type Style = 'retro' | 'modern'

/** The `style` option as a style: `modern`, or `retro` for anything else. */
export const resolveStyle = (option: unknown): Style => (option === 'modern' ? 'modern' : 'retro')

/** A box in pixels: x0 and y0 inside, x1 and y1 just past it. */
export type Box = { x0: number; y0: number; x1: number; y1: number }

/** A run of text on a screen: a word `len` pixels long, in a color. */
type Word = { len: number; color: number }

/** One line of a screen's text: indented, its words, and its length with the gaps. */
type Line = { indent: number; words: Word[]; length: number; isPrompt: boolean }

/**
 * A screen's text, typing and scrolling. A shell types its commands a character at a time
 * and prints their output a line at a time; an editor types code; a log prints lines.
 */
export type Screen = {
  box: Box
  /** What it shows: the retro shell, an editor of code, or a log scrolling by. */
  mode: 'shell' | 'code' | 'graph'
  bg: number
  lines: Line[]
  /** How many lines fit. */
  rows: number
  /** Pixels of the last line shown so far. */
  shown: number
  /** Frames to wait before the next line. */
  pause: number
  /** Where the text starts: the first line's top, on a terminal row so it stays sharp. */
  top: number
  left: number
  width: number
  /** A graph's readings, newest last, 0 to 1. */
  values: number[]
}

/** The workstation's state: the room, the window and its weather, the screens and the desk. */
export type Desk = {
  kind: Kind
  style: Style
  columns: number
  rows: number
  S: number
  w: number
  h: number
  season: Season
  cond: Conditions
  now: () => number
  title: string
  hasTitle: boolean
  base: Uint32Array
  /** The window's glass, where the outdoors shows. */
  glass: Uint8Array
  /** The glass's pixels, listed once, so each frame copies only them. */
  glassAt: Int32Array
  outdoors: Uint32Array
  win: Box
  /** The sky the outdoors leaves open, where clouds and lightning show. */
  open: Uint8Array
  skyWx: SkyWeather | undefined
  fall: Fall | undefined
  drops: Drop[]
  screens: Screen[]
  /** The tower's drive light, flickering while it works. */
  led: { x: number; y: number; isOn: boolean } | undefined
  /** Where the mug's steam rises from. */
  mug: { x: number; y: number }
  /** The keyboard's underglow on the modern desk, after dark. */
  glowStrip: { x0: number; x1: number; y: number } | undefined
  /** The modern desk's RGB: the keyboard's keys, and the rings of the tower's fans with each pixel's angle. */
  rgb: { keys: Int32Array; fans: { at: Int32Array; angle: Float32Array }[] } | undefined
  /** A pumpkin in October, a little tree in December, on the desk. */
  treat: { kind: 'pumpkin' | 'tree'; x: number; y: number; size: number } | undefined
  /** How dark the room is, 0 (day) to about 0.8 (night). */
  light: number
  isNight: boolean
  flash: number
  tick: number
}

/** The card's title, the clock (for the desk's October and December), and the style. */
export type DeskOptions = { title?: string; now?: () => number; style?: unknown }

const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// The dark a room falls into at night: a cool near-black.
const NIGHT = 0x07080e

/** The two desks' colors. */
const LOOKS = {
  retro: {
    wall: 0xa49678,
    wallStripe: 0x9a8c6e,
    trim: 0x6e5a40,
    deskTop: 0x8a5c36,
    deskEdge: 0x6a4428,
    deskFront: 0x5a3a22,
    frame: 0xeae4d2,
    frameShade: 0xc8c0ac,
    case: 0xd8cfb2,
    caseLight: 0xece4cc,
    caseShade: 0xb4aa8e,
    caseDark: 0x8a8068,
    screenBg: 0x061408,
    glow: 0x3aff6a,
    title: [0xc8ffc0, 0x3ad86a] as const,
    titleShadow: 0x0e2a14,
  },
  modern: {
    wall: 0x30343f,
    wallStripe: 0x2c303a,
    trim: 0x22252e,
    deskTop: 0xb48a5a,
    deskEdge: 0x8a6640,
    deskFront: 0x6a4c30,
    frame: 0x1a1c22,
    frameShade: 0x111216,
    case: 0x1c1d22,
    caseLight: 0x3a3c44,
    caseShade: 0x111216,
    caseDark: 0x0a0a0d,
    screenBg: 0x1a1b26,
    glow: 0x8aa8ff,
    title: [0xf4f0ff, 0xa88aff] as const,
    titleShadow: 0x14121e,
  },
} as const

// The colors text comes in: green on the CRT, an editor's syntax colors on the modern desk.
const GREEN = { bright: 0x8aff9a, mid: 0x3ae86a, dim: 0x1e9a44 } as const
const SYNTAX = [0xc792ea, 0x82aaff, 0xc3e88d, 0xffcb6b, 0xf78c6c, 0x89ddff] as const
const COMMENT = 0x5c6390
const LOAD = { low: 0x7ee0a3, mid: 0xffcb6b, high: 0xff6b8b, grid: 0x1c1e2c, label: 0xa6accd } as const

/** The workstation at a size, for the season, the conditions and the style. */
export const makeDesk = (kind: Kind, columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'night' }, opts: DeskOptions = {}, S = SCALE): Desk => {
  const w = columns * S
  const h = rows * 2 * S
  const phase = cond.phase
  const isDim = cond.cloud === 'overcast' || cond.lightning === 'near' || cond.haze === 'fog'
  // Night is dark; dawn and dusk half so; a gray, stormy day dims the room too, so the
  // screens stand out more.
  const light = phase === 'night' ? 0.78 : phase === 'day' ? (isDim ? (cond.lightning === 'near' ? 0.42 : 0.28) : 0) : 0.42
  const d: Desk = {
    kind,
    style: resolveStyle(opts.style),
    columns,
    rows,
    S,
    w,
    h,
    season,
    cond,
    now: opts.now ?? Date.now,
    title: opts.title ?? '',
    hasTitle: false,
    base: new Uint32Array(w * h),
    glass: new Uint8Array(w * h),
    glassAt: new Int32Array(0),
    outdoors: new Uint32Array(w * h),
    win: { x0: 0, y0: 0, x1: 0, y1: 0 },
    open: new Uint8Array(w * h),
    skyWx: undefined,
    fall: undefined,
    drops: [],
    screens: [],
    led: undefined,
    mug: { x: -100, y: -100 },
    glowStrip: undefined,
    rgb: undefined,
    treat: undefined,
    light,
    isNight: phase === 'night',
    flash: 0,
    tick: 0,
  }
  build(d)
  // The screens start full, as if work's been going on a while.
  d.screens.forEach((s, k) => {
    const rand = rng(3 + k)
    if (s.mode === 'graph') {
      while (s.values.length < s.box.x1 - s.box.x0 - 2) s.values.push(nextReading(s, rand))
      return
    }
    while (s.lines.length < s.rows) s.lines.push(newLine(s, rand))
    s.shown = s.lines[s.lines.length - 1]!.length
  })
  return d
}

/** Draws everything that holds still: the room, the desk and what's on it, the outdoors. */
const build = (d: Desk) => {
  const { w, h, S, kind, style } = d
  const L = LOOKS[style]
  const isCard = kind === 'card'
  const u = h / 40
  const U = (n: number) => Math.max(1, Math.round(n * u))
  const base = d.base
  // Lit things don't fall dark with the room: the screens, the lamp's bulb, the lights.
  const lit = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const put = (x: number, y: number, c: number, isLit = false) => {
    x = Math.round(x)
    y = Math.round(y)
    if (!isIn(x, y)) return
    base[at(x, y)] = c
    lit[at(x, y)] = isLit ? 1 : 0
  }
  const rect = (x0: number, y0: number, x1: number, y1: number, c: number | ((x: number, y: number) => number), isLit = false) => {
    for (let y = Math.round(y0); y < Math.round(y1); y++) for (let x = Math.round(x0); x < Math.round(x1); x++) put(x, y, typeof c === 'number' ? c : c(x, y), isLit)
  }

  // The desk's top runs the width of the picture, seen a little from above: its back edge
  // against the wall, its front edge, then the desk's front (and on the card, under it, the floor).
  const deskY = Math.round(h * (isCard ? 0.72 : 0.7))
  const depth = U(isCard ? 4 : 5)
  const front = deskY + depth
  const edge = front + U(isCard ? 1.5 : 2)

  // The wall: striped wallpaper behind the old desk, a plain dark wall behind the new one.
  const stripe = U(6)
  rect(0, 0, w, deskY, (x, _y) => (style === 'retro' && Math.floor(x / stripe) % 2 ? L.wallStripe : L.wall))
  rect(0, deskY - 1, w, deskY, L.trim)
  rect(0, deskY, w, front, (x, y) => mix(L.deskTop, 0xffffff, ((front - y) / depth) * 0.06 + (hash(x >> 3, y) < 0.3 ? 0.03 : 0)))
  rect(0, front, w, edge, L.deskEdge)
  if (isCard) {
    // Under the desk: its shadow, the floor, the legs at either end and a drawer pedestal.
    const floorY = Math.round(h * 0.93)
    rect(0, edge, w, floorY, mixColor(L.wall, 0x000000, 0.55))
    rect(0, floorY, w, h, style === 'retro' ? 0x6a5a48 : 0x4a4038)
    rect(U(2), edge, U(4), floorY, L.deskFront)
    rect(w - U(4), edge, w - U(2), floorY, L.deskFront)
    const pedX = Math.round(w * 0.7)
    rect(pedX, edge, pedX + U(12), floorY, L.deskFront)
    for (const k of [0.33, 0.66]) rect(pedX + U(1), edge + (floorY - edge) * k, pedX + U(11), edge + (floorY - edge) * k + 1, mixColor(L.deskFront, 0x000000, 0.35))
    for (const k of [0.16, 0.5, 0.83]) rect(pedX + U(5), edge + (floorY - edge) * k, pedX + U(7), edge + (floorY - edge) * k + 1, style === 'retro' ? 0xc8a86a : 0x9a9ca8)
  } else rect(0, edge, w, h, (x, y) => (hash(x >> 4, y >> 2) < 0.5 ? L.deskFront : mixColor(L.deskFront, 0x000000, 0.08)))

  // The window, on the left: a white frame and blinds pulled up on the old desk, a thin
  // black frame on the new.
  const wx0 = Math.round(w * (isCard ? 0.04 : 0.03))
  const ww = isCard ? Math.max(U(20), Math.min(U(46), Math.round(w * 0.22))) : Math.max(U(22), Math.min(Math.round(h * 1.3), Math.round(w * 0.2)))
  const wx1 = wx0 + ww
  const wy0 = U(isCard ? 5 : 3)
  const wy1 = deskY - U(isCard ? 6 : 4)
  d.win = { x0: wx0, y0: wy0, x1: wx1, y1: wy1 }
  const bar = style === 'retro' ? U(1) : Math.max(1, Math.round(u * 0.7))
  for (let y = wy0 - bar; y <= wy1 + bar; y++)
    for (let x = wx0 - bar; x <= wx1 + bar; x++) {
      const isEdge = x < wx0 || x > wx1 || y < wy0 || y > wy1
      const midX = (wx0 + wx1) / 2
      const isMuntin = style === 'retro' ? Math.abs(x - midX) < u * 0.6 || Math.abs(y - (wy0 + wy1) / 2) < u * 0.6 : Math.abs(x - midX) < u * 0.5
      if (isEdge || isMuntin) put(x, y, isEdge && (y > wy1 || x > wx1) ? L.frameShade : L.frame)
      else d.glass[at(x, y)] = 1
    }
  rect(wx0 - U(2), wy1 + bar, wx1 + U(3), wy1 + bar + U(1.5), L.frameShade) // the sill
  if (style === 'retro') {
    // Venetian blinds, raised: a stack of slats across the top of the glass, and the cord.
    const stack = U(isCard ? 3 : 2.5)
    for (let y = wy0; y < wy0 + stack; y++)
      for (let x = wx0; x <= wx1; x++) {
        put(x, y, (y - wy0) % 2 ? 0xc8c0aa : 0xe4dcc6)
        d.glass[at(x, y)] = 0
      }
    for (let y = wy0 + stack; y < wy0 + stack + U(isCard ? 9 : 6); y++) put(wx1 - U(2), y, 0xd8d0ba)
  }

  // The title's place on the card: across the wall above the desk, right of the window.
  const chars = isCard && d.title ? d.title.toUpperCase().split('') : []
  const widthAt = (k: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * k, 0) + Math.max(0, chars.length - 1) * k
  const titleLeft = wx1 + U(6)
  const titleRoom = w - U(4) - titleLeft
  let f = 0
  for (let k = 1; k <= 6 * S && chars.length; k++) if (7 * k <= h * 0.16 && widthAt(k) <= titleRoom * 0.9) f = k
  const titleY = U(3)
  const titleBottom = f > 0 ? titleY + 7 * f + 2 : U(2)
  d.hasTitle = f > 0

  // What stands on the desk, at the back: the monitor (or two) and the things beside it.
  const sitY = deskY + 1
  const room = { x0: wx1 + U(isCard ? 6 : 5), x1: w - U(3) }
  const tallest = Math.min(Math.round(h * (isCard ? 0.44 : 0.62)), sitY - titleBottom - U(isCard ? 3 : 2))
  type Item = { id: string; w: number; optional: number }
  const items: Item[] = []
  const crtH = tallest
  const crtW = Math.round(crtH * 1.22)
  const towerH = Math.round(crtH * (style === 'retro' ? 0.96 : 0.92))
  const towerW = Math.max(U(7), Math.round(towerH * (style === 'retro' ? 0.6 : 0.64)))
  // The power user's monitors on one arm: a portrait screen of code, an ultrawide in the
  // middle, and a third for the graphs. A narrow strip keeps the ultrawide and as many as fit.
  const monH = Math.round(tallest * 0.64)
  const ultraW = Math.round(monH * 2.2)
  const sideW = Math.round(monH * 1.5)
  const portH = Math.min(Math.round(monH * 1.3), tallest - U(4))
  const portW = Math.round(portH * 0.6)
  const sets = [
    { portrait: true, side: true },
    { portrait: true, side: false },
    { portrait: false, side: false },
  ]
  const widthOf = (set: { portrait: boolean; side: boolean }) => ultraW + (set.portrait ? portW + U(1) : 0) + (set.side ? sideW + U(1) : 0)
  const monSet = sets.find(set => widthOf(set) + towerW + U(3) * 3 <= room.x1 - room.x0) ?? sets[2]!
  const monsW = widthOf(monSet)
  if (style === 'retro') {
    items.push({ id: 'books', w: U(8), optional: 2 })
    items.push({ id: 'crt', w: crtW, optional: 0 })
    items.push({ id: 'tower', w: towerW, optional: 1 })
    items.push({ id: 'lamp', w: U(10), optional: 3 })
  } else {
    items.push({ id: 'plant', w: U(8), optional: 3 })
    items.push({ id: 'monitors', w: monsW, optional: 0 })
    items.push({ id: 'headphones', w: U(6), optional: 2 })
    items.push({ id: 'tower', w: towerW, optional: 1 })
    items.push({ id: 'lamp', w: U(12), optional: 4 })
  }
  // Leave out the least needed things until the rest fit, then spread them out.
  const minGap = U(3)
  const fits = () => items.reduce((sum, it) => sum + it.w, 0) + minGap * (items.length + 1) <= room.x1 - room.x0
  while (!fits() && items.some(it => it.optional > 0)) {
    const drop = items.reduce((a, b) => (b.optional > a.optional ? b : a))
    items.splice(items.indexOf(drop), 1)
  }
  const total = items.reduce((sum, it) => sum + it.w, 0)
  const gap = Math.max(minGap, Math.min(U(isCard ? 12 : 14), (room.x1 - room.x0 - total) / (items.length + 1)))
  let x = room.x0 + Math.max(0, (room.x1 - room.x0 - total - gap * (items.length - 1)) / 2)
  const place: Record<string, number> = {}
  for (const it of items) {
    place[it.id] = Math.round(x)
    x += it.w + gap
  }
  const firstX = place[items[0]!.id]!
  const lastX1 = place[items[items.length - 1]!.id]! + items[items.length - 1]!.w
  const glows: { map: Float32Array; color: number; amount: number }[] = []
  const isLampOn = d.light > 0.2

  if (style === 'retro') {
    // The CRT: a deep beige case, a bezel, the glass curved in at its corners, a stand.
    const cx0 = place.crt!
    const cy1 = sitY - U(2)
    const cy0 = cy1 - crtH + U(2)
    rect(cx0 + U(3), cy1, cx0 + crtW - U(3), sitY, L.caseShade) // the stand
    rect(cx0 + U(5), cy1 + U(1), cx0 + crtW - U(5), sitY, L.caseDark)
    rect(cx0, cy0, cx0 + crtW, cy1, (xx, yy) => (yy === cy0 || xx === cx0 ? L.caseLight : xx >= cx0 + crtW - 1 || yy >= cy1 - 1 ? L.caseShade : L.case))
    const bez = Math.max(2, Math.round(crtW * 0.1))
    const sb: Box = { x0: cx0 + bez, y0: cy0 + bez, x1: cx0 + crtW - bez, y1: cy1 - Math.round(bez * 1.5) }
    rect(sb.x0 - 1, sb.y0 - 1, sb.x1 + 1, sb.y1 + 1, L.caseDark)
    rect(sb.x0, sb.y0, sb.x1, sb.y1, L.screenBg, true)
    for (const [xx, yy] of [[sb.x0, sb.y0], [sb.x1 - 1, sb.y0], [sb.x0, sb.y1 - 1], [sb.x1 - 1, sb.y1 - 1]] as const) put(xx, yy, L.caseDark)
    // The badge and the power light under the screen.
    rect(cx0 + bez, cy1 - bez, cx0 + bez + U(3), cy1 - bez + 1, 0x6a6a72)
    put(cx0 + crtW - bez - 1, cy1 - bez, 0x4aff6a, true)
    d.screens.push(makeScreen(sb, 'shell', L.screenBg))
    glows.push({ map: makeGlow(w, h, (sb.x0 + sb.x1) / 2, sitY + depth * 0.4, crtW * 1.3, h * (isCard ? 0.32 : 0.5)), color: 0x3aff6a, amount: 0.34 })
    glows.push({ map: makeGlow(w, h, (sb.x0 + sb.x1) / 2, (sb.y0 + sb.y1) / 2, crtW * 1.1, crtH * 0.9), color: 0x3aff6a, amount: 0.12 })
    // A sticky note on the case's corner.
    rect(cx0 + crtW - U(4), cy0 + U(1), cx0 + crtW - U(1), cy0 + U(4), 0xf4e46a)
    rect(cx0 + crtW - U(3.5), cy0 + U(2), cx0 + crtW - U(1.5), cy0 + U(2) + 1, 0x8a7a3a)

    // The tower: drive bays, a floppy slot, the power button and its lights.
    if (place.tower !== undefined) {
      const tx0 = place.tower
      const ty0 = sitY - towerH
      rect(tx0, ty0, tx0 + towerW, sitY, (xx, yy) => (yy === ty0 || xx === tx0 ? L.caseLight : xx === tx0 + towerW - 1 ? L.caseShade : L.case))
      const bay = (yy: number, hh: number) => {
        rect(tx0 + 1, yy, tx0 + towerW - 1, yy + hh, L.caseShade)
        rect(tx0 + 1, yy + hh, tx0 + towerW - 1, yy + hh + 1, L.caseDark)
      }
      bay(ty0 + U(2), U(2))
      bay(ty0 + U(5), U(2))
      // The 3.5-inch floppy drive: a dark slot and its eject button.
      const fy = ty0 + U(9)
      rect(tx0 + U(1), fy, tx0 + towerW - U(2), fy + 1, L.caseDark)
      put(tx0 + towerW - U(1) - 1, fy + 1, L.caseShade)
      // Vents low on the front.
      for (let yy = sitY - U(8); yy < sitY - U(2); yy += 2) rect(tx0 + U(1), yy, tx0 + towerW - U(1), yy + 1, L.caseShade)
      put(tx0 + Math.floor(towerW / 2), ty0 + U(12), L.caseDark) // the power button
      put(tx0 + U(1), ty0 + U(14), 0x4aff6a, true)
      d.led = { x: tx0 + U(1) + 2, y: ty0 + U(14), isOn: false }
      rect(tx0 + U(1), sitY - 1, tx0 + towerW - U(1), sitY, L.caseDark) // its feet
    }
    // Manuals and floppies stacked at the left.
    if (place.books !== undefined) {
      const bx = place.books
      const spines = [0x2a4a8a, 0xb83a2a, 0xe8e0c8, 0x2a6a3a]
      let top = sitY
      for (let k = 0; k < (isCard ? 4 : 3); k++) {
        const bh = U(1.5) + (k % 2)
        const inset = k % 2 ? 1 : 0
        rect(bx + inset, top - bh, bx + U(8) - inset, top, spines[k]!)
        rect(bx + inset, top - 1, bx + U(8) - inset, top, mixColor(spines[k]!, 0x000000, 0.3))
        top -= bh
      }
      const disks = [0x2a2a30, 0x3a5aa8, 0xc83a3a]
      for (let k = 0; k < 3; k++) rect(bx + U(1) + k, top - U(1) * (k + 1), bx + U(5) + k, top - U(1) * k, disks[k]!)
    }
    // A banker's lamp: a brass stem and a green glass shade.
    if (place.lamp !== undefined) {
      const lx = place.lamp
      const shadeY = sitY - U(9)
      rect(lx + U(2), sitY - U(1), lx + U(8), sitY, 0xb8902a)
      rect(lx + U(4.5), shadeY + U(2), lx + U(5.5), sitY - U(1), 0xc8a03a)
      rect(lx, shadeY, lx + U(10), shadeY + U(2), (xx, yy) => (yy === shadeY ? 0x4ab86a : xx < lx + U(2) ? 0x1e6a3a : 0x2a8a4a))
      if (isLampOn) {
        rect(lx + U(1), shadeY + U(2), lx + U(9), shadeY + U(2) + 1, 0xfff0c0, true)
        glows.push({ map: makeGlow(w, h, lx + U(5), sitY + depth * 0.3, U(18), h * (isCard ? 0.22 : 0.4)), color: 0xffd890, amount: 0.42 })
      }
    }
  } else {
    // The monitors on one arm: its post clamped to the back of the desk, a bar behind them.
    const mx0 = place.monitors!
    const my1 = sitY - U(5)
    const midY = my1 - Math.round(monH / 2)
    const ux0 = mx0 + (monSet.portrait ? portW + U(1) : 0)
    rect(ux0 + ultraW / 2 - U(1), midY, ux0 + ultraW / 2 + U(1), sitY - U(1), 0x2a2c34) // the post
    rect(ux0 + ultraW / 2 - U(2.5), sitY - U(1.5), ux0 + ultraW / 2 + U(2.5), sitY, 0x1a1b20) // the clamp
    rect(mx0 + U(2), midY, mx0 + monsW - U(2), midY + Math.max(1, U(0.8)), 0x2a2c34) // the bar
    const monitor = (x0: number, y0: number, mw: number, mh: number) => {
      rect(x0, y0, x0 + mw, y0 + mh, L.case)
      rect(x0, y0 + mh - 1, x0 + mw, y0 + mh, L.caseLight)
      const sb: Box = { x0: x0 + 1, y0: y0 + 1, x1: x0 + mw - 1, y1: y0 + mh - Math.max(1, U(0.8)) }
      glows.push({ map: makeGlow(w, h, (sb.x0 + sb.x1) / 2, sitY + depth * 0.4, mw * 0.9, h * (isCard ? 0.28 : 0.46)), color: 0x8aa8ff, amount: 0.2 })
      return sb
    }
    if (monSet.portrait) {
      const sb = monitor(mx0, my1 - portH, portW, portH)
      rect(sb.x0, sb.y0, sb.x1, sb.y1, L.screenBg, true)
      d.screens.push(makeScreen(sb, 'code', L.screenBg))
    }
    {
      // The ultrawide: a file tree down its left side, the editor beside it.
      const sb = monitor(ux0, my1 - monH, ultraW, monH)
      const treeW = Math.round((sb.x1 - sb.x0) * 0.22)
      rect(sb.x0, sb.y0, sb.x0 + treeW, sb.y1, 0x14151e, true)
      rect(sb.x0 + treeW, sb.y0, sb.x1, sb.y1, L.screenBg, true)
      for (let y = Math.ceil((sb.y0 + 1) / 4) * 4, k = 0; y + 1 < sb.y1; y += 4, k++) {
        const indent = (k % 3) * 2
        const len = Math.min(treeW - 3 - indent, 3 + ((k * 5) % 5))
        rect(sb.x0 + 2 + indent, y, sb.x0 + 2 + indent + Math.max(1, len), y + 2, k === 2 ? 0xc792ea : 0x5c6390, true)
      }
      d.screens.push(makeScreen({ x0: sb.x0 + treeW, y0: sb.y0, x1: sb.x1, y1: sb.y1 }, 'code', L.screenBg))
    }
    if (monSet.side) {
      const sb = monitor(ux0 + ultraW + U(1), my1 - monH, sideW, monH)
      rect(sb.x0, sb.y0, sb.x1, sb.y1, 0x101118, true)
      d.screens.push(makeScreen(sb, 'graph', 0x101118))
    }
    // Bias lighting on the wall behind them, glowing once the room's dim.
    glows.push({ map: makeGlow(w, h, mx0 + monsW / 2, my1 - monH / 2, monsW * 0.72, monH * 1.15), color: 0xa070ff, amount: 0.32 })

    // The tower: a black case, mesh down the front, RGB fans behind it, a lit power button.
    if (place.tower !== undefined) {
      const tx0 = place.tower
      const ty0 = sitY - towerH
      rect(tx0, ty0, tx0 + towerW, sitY, (xx, yy) => (yy === ty0 || xx === tx0 ? 0x3a3c46 : xx === tx0 + towerW - 1 ? 0x0c0c10 : 0x16171c))
      const inset = Math.max(1, U(1))
      const mesh: Box = { x0: tx0 + inset, y0: ty0 + U(3), x1: tx0 + towerW - inset, y1: sitY - U(2) }
      rect(mesh.x0, mesh.y0, mesh.x1, mesh.y1, (xx, yy) => ((xx + yy) % 2 ? 0x0e0e12 : 0x1c1d24))
      rect(tx0 + inset, ty0 + U(1), tx0 + inset + U(2), ty0 + U(1) + 1, 0x4a4c56)
      put(tx0 + towerW - inset - U(1), ty0 + U(1), 0xa88aff, true)
      rect(tx0 + U(1), sitY - 1, tx0 + towerW - U(1), sitY, 0x0a0a0d) // its feet
      // Fans stacked in the front, as many as fit.
      const r = Math.max(2, Math.floor((mesh.x1 - mesh.x0) / 2) - 1)
      const fans: { at: Int32Array; angle: Float32Array }[] = []
      const count = Math.max(1, Math.floor((mesh.y1 - mesh.y0) / (2 * r + 2)))
      const space = (mesh.y1 - mesh.y0) / count
      for (let k = 0; k < count; k++) {
        const cx = (mesh.x0 + mesh.x1 - 1) / 2
        const cy = mesh.y0 + space * (k + 0.5) - 0.5
        const at: number[] = []
        const angle: number[] = []
        for (let yy = Math.floor(cy - r - 1); yy <= cy + r + 1; yy++)
          for (let xx = Math.floor(cx - r - 1); xx <= cx + r + 1; xx++) {
            const dist = Math.hypot(xx - cx, yy - cy)
            if (Math.abs(dist - r) < 0.75 && isIn(xx, yy)) {
              at.push(yy * w + xx)
              angle.push(Math.atan2(yy - cy, xx - cx) / (Math.PI * 2))
              lit[yy * w + xx] = 1
            } else if (dist < 1 && isIn(xx, yy)) put(xx, yy, 0x2a2c34)
          }
        fans.push({ at: Int32Array.from(at), angle: Float32Array.from(angle) })
      }
      d.rgb = { keys: new Int32Array(0), fans }
      glows.push({ map: makeGlow(w, h, tx0 + towerW / 2, sitY, towerW * 1.4, h * (isCard ? 0.2 : 0.34)), color: 0xa070ff, amount: 0.28 })
    }
    // Headphones on a stand.
    if (place.headphones !== undefined) {
      const hx = place.headphones + U(3)
      const top = sitY - U(isCard ? 11 : 10)
      rect(hx - U(2.5), sitY - U(0.8), hx + U(2.5), sitY, 0x2a2c34)
      rect(hx, top + U(1), hx + 1, sitY - U(0.8), 0x3a3c46)
      for (let k = -U(2.5); k <= U(2.5); k++) put(hx + k, top + Math.round((k / U(2.5)) ** 2 * U(1.2)), 0x24262e)
      for (const side of [-1, 1]) rect(hx + side * U(2.5) - (side < 0 ? U(1) : 0), top + U(1.5), hx + side * U(2.5) + (side > 0 ? U(1) : 1), top + U(5), side < 0 ? 0x2a2c34 : 0x1a1b20)
      put(hx - U(2.5) - U(1) + 1, top + U(3), 0xa88aff)
    }
    // A plant in a white pot.
    if (place.plant !== undefined) {
      const px0 = place.plant
      const potTop = sitY - U(4)
      rect(px0 + U(1.5), potTop, px0 + U(6.5), sitY, (xx, _yy) => (xx < px0 + U(3) ? 0xeee8dc : 0xd0c8b8))
      rect(px0 + U(1), potTop, px0 + U(7), potTop + 1, 0xf4f0e8)
      const leaves = [0x3a8a4a, 0x2a6a3a, 0x5aaa5a]
      const cx = px0 + U(4)
      for (let k = 0; k < 9; k++) {
        const ang = -Math.PI / 2 + (k - 4) * 0.34
        const len = U(4 + (k % 3) * 1.4)
        for (let t = 0; t < len; t++) {
          const lx = cx + Math.cos(ang) * t * 0.9
          const ly = potTop - Math.sin(-ang) * t
          put(lx, ly, leaves[k % 3]!)
          if (t > len * 0.4) put(lx + (k < 4 ? -1 : 1), ly, leaves[(k + 1) % 3]!)
        }
      }
    }
    // An arched desk lamp: a weighted base, an arm up and over, the head looking down.
    if (place.lamp !== undefined) {
      const lx = place.lamp
      const top = Math.max(titleBottom + U(1), sitY - U(isCard ? 15 : 13))
      rect(lx + U(7), sitY - U(1), lx + U(12), sitY, 0xb8bcc4)
      rect(lx + U(9), top + U(1), lx + U(9) + Math.max(1, U(0.6)), sitY - U(1), 0xd0d4dc)
      rect(lx + U(2), top, lx + U(9) + Math.max(1, U(0.6)), top + Math.max(1, U(0.6)), 0xd0d4dc)
      rect(lx, top, lx + U(4), top + U(2), (xx, _y) => (xx < lx + U(1) ? 0xe4e8ee : 0xb8bcc4))
      if (isLampOn) {
        rect(lx, top + U(2), lx + U(4), top + U(2) + 1, 0xfff4d8, true)
        glows.push({ map: makeGlow(w, h, lx + U(2), sitY + depth * 0.3, U(16), h * (isCard ? 0.3 : 0.5)), color: 0xffe2a8, amount: 0.44 })
      }
    }
  }

  // Something on the wall, in the widest bare stretch beside the desk's things: a cork
  // board of notes behind the old desk, a shelf of books and a framed print behind the new.
  const spans = [
    { x0: wx1 + U(6), x1: firstX - U(4) },
    { x0: lastX1 + U(4), x1: w - U(4) },
  ].sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0))
  const span = spans[0]!
  const wallTop = Math.max(titleBottom + U(2), U(isCard ? 6 : 5))
  const wallBottom = sitY - U(isCard ? 8 : 9)
  const decorW = Math.min(U(isCard ? 26 : 22), span.x1 - span.x0)
  if (decorW >= U(12) && wallBottom - wallTop >= U(7)) {
    const dx0 = Math.round((span.x0 + span.x1 - decorW) / 2)
    const dh = Math.min(U(isCard ? 12 : 11), wallBottom - wallTop)
    const dy0 = Math.round(wallTop + (wallBottom - wallTop - dh) / 2)
    if (style === 'retro') {
      // The cork board: a wood frame, cork, and notes pinned up.
      rect(dx0, dy0, dx0 + decorW, dy0 + dh, 0x7a5232)
      rect(dx0 + 1, dy0 + 1, dx0 + decorW - 1, dy0 + dh - 1, (xx, yy) => (hash(xx, yy) < 0.3 ? 0xb88a56 : 0xc89a64))
      const notes = [0xf4e46a, 0xf4f0e8, 0x8ad0f0, 0xf4a8c0, 0xb8e88a]
      const nw = U(4)
      for (let k = 0, nx = dx0 + U(1.5); nx + nw < dx0 + decorW - 1; k++, nx += nw + U(1.5)) {
        const ny = dy0 + U(1.5) + (k % 2) * U(2)
        const nh = Math.min(U(4), dy0 + dh - 1 - ny)
        if (nh < 2) continue
        rect(nx, ny, nx + nw, ny + nh, notes[k % notes.length]!)
        for (let ly = ny + 2; ly < ny + nh - 1; ly += 2) rect(nx + 1, ly, nx + nw - 1, ly + 1, mixColor(notes[k % notes.length]!, 0x000000, 0.3))
        put(nx + Math.floor(nw / 2), ny, [0xd83a3a, 0x3a6ad8][k % 2]!)
      }
    } else {
      // A floating shelf with a row of books and a little plant, and a framed print beside it.
      const shelfW = Math.round(decorW * 0.58)
      const shelfY = dy0 + dh - U(1)
      rect(dx0, shelfY, dx0 + shelfW, shelfY + U(1), 0xb48a5a)
      rect(dx0, shelfY + U(1), dx0 + shelfW, shelfY + U(1) + 1, 0x6a4c30)
      const spines = [0xc792ea, 0x82aaff, 0xe8e4dc, 0xf78c6c, 0x5a6a8a, 0xc3e88d]
      let bx = dx0 + U(1)
      for (let k = 0; bx < dx0 + shelfW - U(4); k++) {
        const bw = U(1) + (k % 3 === 0 ? 1 : 0)
        const bh = Math.min(dh - U(2), U(4) + ((k * 7) % 3))
        rect(bx, shelfY - bh, bx + bw, shelfY, spines[k % spines.length]!)
        bx += bw + (k % 4 === 3 ? 1 : 0)
      }
      rect(dx0 + shelfW - U(3), shelfY - U(2), dx0 + shelfW - U(1), shelfY, 0xe8e4dc)
      put(dx0 + shelfW - U(2), shelfY - U(3), 0x4a9a4a)
      put(dx0 + shelfW - U(2) - 1, shelfY - U(2.5), 0x3a8a4a)
      const fx0 = dx0 + shelfW + U(3)
      const fw = dx0 + decorW - fx0
      if (fw >= U(5)) {
        rect(fx0, dy0, fx0 + fw, dy0 + dh - U(2), 0xe8e4dc)
        rect(fx0 + 1, dy0 + 1, fx0 + fw - 1, dy0 + dh - U(2) - 1, (xx, yy) => {
          const t = (yy - dy0) / Math.max(1, dh - U(2))
          const hill = dy0 + (dh - U(2)) * (0.6 + 0.15 * Math.sin((xx - fx0) * 0.5))
          return yy > hill ? 0x3a5a7a : mix(0xf78c6c, 0xc792ea, t * 1.5)
        })
      }
    }
  }

  // At the front of the desk: the keyboard, the mouse, the mug and the season's treat.
  const center = style === 'retro' ? place.crt! + crtW / 2 : place.monitors! + (monSet.portrait ? portW + U(1) : 0) + ultraW / 2
  const kbW = Math.round(Math.min(style === 'retro' ? crtW * 1.05 : ultraW * 0.8, U(isCard ? 30 : 34)))
  const kbY0 = deskY + Math.max(1, Math.round(depth * 0.25))
  const kbY1 = front - Math.max(1, Math.round(depth * 0.12))
  const kx0 = Math.round(center - kbW / 2)
  if (style === 'modern') {
    // A big felt desk mat under the keyboard and mouse.
    rect(kx0 - U(6), kbY0 - 1, kx0 + kbW + U(14), front, (xx, yy) => (yy === kbY0 - 1 || xx === kx0 - U(6) ? 0x3a3c48 : 0x22242c))
  }
  for (let y = kbY0; y < kbY1; y++)
    for (let xx = kx0; xx < kx0 + kbW; xx++) {
      const isFrontEdge = y === kbY1 - 1
      const isKey = (xx - kx0) % 2 === 1 && !isFrontEdge && y > kbY0
      const caseC = style === 'retro' ? (isFrontEdge ? L.caseShade : L.caseLight) : isFrontEdge ? 0x15161a : 0x24262e
      let c = caseC
      if (isKey) {
        const row = y - kbY0
        const col = xx - kx0
        c = style === 'retro' ? (col > kbW - 6 ? 0xb4aa8e : 0xd8cfb2) : col < 3 && row === 1 ? 0xa88aff : col > kbW - 5 ? 0x6a6c78 : 0xd8d8dc
      }
      put(xx, y, c)
    }
  if (style === 'modern') {
    d.glowStrip = { x0: kx0, x1: kx0 + kbW, y: kbY1 }
    // Every key is backlit.
    const keys: number[] = []
    for (let y = kbY0 + 1; y < kbY1 - 1; y++) for (let xx = kx0 + 1; xx < kx0 + kbW; xx += 2) if (isIn(xx, y)) keys.push(y * w + xx)
    d.rgb = { keys: Int32Array.from(keys), fans: d.rgb?.fans ?? [] }
  }
  // The mouse, on a pad (the old desk) or the mat.
  const mx = kx0 + kbW + U(4)
  if (style === 'retro') rect(mx - U(2), kbY0, mx + U(5), front - 1, 0x2a3a6a)
  rect(mx, kbY0 + 1, mx + U(2.5), kbY1, style === 'retro' ? L.caseLight : 0x1a1a1e)
  put(mx + 1, kbY0 + 1, style === 'retro' ? L.caseShade : 0x3a3c44)
  if (style === 'retro') for (let k = 0; k < U(4); k++) put(mx + 1 - Math.round(Math.sin(k * 0.6) * 1.5), kbY0 - k, 0x8a8068) // its cord
  // The mug, left of the keyboard.
  const mugX = kx0 - U(isCard ? 6 : 5)
  const mugW = U(3)
  const mugH = U(isCard ? 4 : 3.5)
  if (mugX - U(1) > d.win.x1 + U(1)) {
    const mugC = style === 'retro' ? 0xc83a2a : 0xe8e4dc
    rect(mugX, front - 1 - mugH, mugX + mugW, front - 1, (xx, _y) => (xx === mugX ? mixColor(mugC, 0xffffff, 0.25) : mugC))
    rect(mugX, front - 1 - mugH, mugX + mugW, front - mugH, 0x2a1a10)
    put(mugX + mugW, front - 1 - mugH + U(1), mugC)
    put(mugX + mugW + 1, front - mugH + U(1), mugC)
    put(mugX + mugW, front - 1 - U(1), mugC)
    d.mug = { x: mugX + Math.floor(mugW / 2), y: front - 2 - mugH }
  }
  // October brings a pumpkin to the desk; December, a little tree.
  const month = new Date(d.now()).getMonth()
  const treatX = mx + U(isCard ? 9 : 8)
  if ((month === 9 || month === 11) && treatX + U(3) < w) d.treat = { kind: month === 9 ? 'pumpkin' : 'tree', x: treatX, y: front - 1, size: isCard ? 2 : 1 }

  // Night, dusk and a dark day dim the room; what's lit keeps its color. Then the screens'
  // and the lamp's light falls on the desk and the wall around them.
  if (d.light > 0) for (let i = 0; i < base.length; i++) if (!d.glass[i] && !lit[i]) base[i] = mixColor(base[i]!, NIGHT, d.light)
  const strength = Math.min(1, d.light * 1.4)
  for (const g of glows) {
    const k = g.amount * strength
    if (k <= 0) continue
    for (let i = 0; i < base.length; i++) {
      const v = g.map[i]!
      if (v > 0 && !d.glass[i] && !lit[i]) base[i] = mix(base[i]!, g.color, Math.min(0.6, v * k))
    }
  }

  // The title over it all, undimmed.
  if (f > 0) {
    let tx = Math.round(titleLeft + (titleRoom - widthAt(f)) / 2)
    const shadow = Math.max(1, Math.round(f / 2))
    for (const ch of chars) {
      const g = glyph(ch)
      for (let gy = 0; gy < 7; gy++)
        for (let gx = 0; gx < g[0]!.length; gx++) {
          if (g[gy]![gx] !== '#') continue
          for (let yy = 0; yy < f; yy++)
            for (let xx = 0; xx < f; xx++) {
              put(tx + gx * f + xx + shadow, titleY + gy * f + yy + shadow, L.titleShadow)
              put(tx + gx * f + xx, titleY + gy * f + yy, mix(L.title[0], L.title[1], (gy * f + yy) / (7 * f)), true)
            }
        }
      tx += g[0]!.length * f + f
    }
  }

  const listed: number[] = []
  for (let i = 0; i < d.glass.length; i++) if (d.glass[i]) listed.push(i)
  d.glassAt = Int32Array.from(listed)
  paintOutdoors(d)
}

/** The view through the window, drawn once: the sky, the street or the city, a tree in its season. */
const paintOutdoors = (d: Desk) => {
  const { w, win, season, cond, style, S } = d
  const out = d.outdoors
  const phase = cond.phase
  const isNight = phase === 'night'
  const overcast = cond.cloud === 'overcast' ? (cond.lightning === 'near' ? 0.8 : 0.6) : 0
  const skies: Record<string, readonly [number, number]> = {
    day: [0x6aa0d8, 0xcfe2f2],
    dawn: [0x4a5aa0, 0xffb08a],
    dusk: [0x2e2e6a, 0xff8a5a],
    night: [0x050816, 0x18223e],
  }
  const [top, low] = skies[phase]!
  const gray = isNight ? 0x14161c : 0xa0a6b0
  const isSnowGround = season === 'winter' || isSnowy(cond)
  const horizon = Math.round(win.y0 + (win.y1 - win.y0) * 0.7)
  const rand = rng(11 + w)
  for (let y = win.y0; y <= win.y1; y++) {
    const t = (y - win.y0) / Math.max(1, horizon - win.y0)
    for (let x = win.x0; x <= win.x1; x++) {
      let c = mixColor(mix(top, low, Math.min(1, t)), gray, overcast)
      if (y >= horizon) {
        const g = isSnowGround ? (isNight ? 0x6a7690 : 0xe8eef6) : isNight ? 0x1a2a1c : season === 'autumn' ? 0x7a7a3a : 0x5a8a3a
        c = mix(g, 0x000000, ((y - horizon) / Math.max(1, win.y1 - horizon)) * 0.2)
      }
      out[y * w + x] = c
    }
  }
  // Stars, on a clear night.
  if (isNight && cond.cloud !== 'overcast' && cond.haze === 'none')
    for (let k = 0; k < ((win.x1 - win.x0) * (horizon - win.y0)) / 16; k++) {
      const x = win.x0 + Math.floor(rand() * (win.x1 - win.x0))
      const y = win.y0 + Math.floor(rand() * Math.max(1, horizon - win.y0 - 2))
      out[y * w + x] = mix(out[y * w + x]!, 0xe8ecff, 0.4 + rand() * 0.5)
    }
  const beforeLand = out.slice()
  const u = d.h / 40
  const at = (x: number, y: number) => y * w + x
  const inWin = (x: number, y: number) => x >= win.x0 && x <= win.x1 && y >= win.y0 && y <= win.y1
  const put = (x: number, y: number, c: number) => {
    x = Math.round(x)
    y = Math.round(y)
    if (inWin(x, y)) out[at(x, y)] = c
  }
  if (style === 'retro') {
    // Houses across the street: pitched roofs, windows lit after dark.
    let x = win.x0 - Math.floor(rand() * 6)
    while (x < win.x1) {
      const hw = Math.max(6, Math.round((9 + rand() * 7) * u))
      const hh = Math.max(3, Math.round((3 + rand() * 2) * u))
      const roof = Math.round(hh * 0.8)
      const wall = isNight ? 0x2a2630 : [0xc8b08a, 0xa8b8c8, 0xd8c8b8][Math.floor(rand() * 3)]!
      for (let dx = 0; dx < hw; dx++) {
        for (let dy = 0; dy < hh; dy++) put(x + dx, horizon - dy, dx % 4 === 2 && dy === Math.floor(hh / 2) ? (isNight ? 0xffd890 : 0x5a6a7a) : wall)
        const peak = Math.round(roof * (1 - Math.abs(dx - hw / 2) / (hw / 2)))
        for (let dy = 0; dy < peak; dy++) put(x + dx, horizon - hh - dy, isSnowGround && dy === peak - 1 ? 0xf0f4fa : isNight ? 0x1a161e : 0x6a3a2a)
      }
      x += hw + Math.round((3 + rand() * 6) * u)
    }
  } else {
    // The city: towers of different heights, their windows lit at night.
    let x = win.x0 - Math.floor(rand() * 4)
    while (x < win.x1) {
      const bw = Math.max(4, Math.round((4 + rand() * 6) * u))
      const bh = Math.max(4, Math.round((horizon - win.y0) * (0.3 + rand() * 0.55)))
      const tone = isNight ? 0x151824 : mixColor([0x7a8494, 0x8a909c, 0x6a7484][Math.floor(rand() * 3)]!, gray, overcast * 0.5)
      for (let dx = 0; dx < bw; dx++)
        for (let dy = 0; dy < bh; dy++) {
          const isWindow = dx % 2 === 1 && dy % 3 === 1 && dy < bh - 1
          const on = isWindow && hash(x + dx, dy) < (isNight ? 0.4 : 0.15)
          put(x + dx, horizon - dy, on ? (isNight ? 0xffd890 : 0x9ab0c8) : dx === 0 ? mixColor(tone, 0xffffff, 0.1) : tone)
        }
      x += bw + Math.round(rand() * 2 * u)
    }
  }
  // A street tree, in its season: bare and snowy, in blossom, green, or turned.
  const tx = Math.round(win.x0 + (win.x1 - win.x0) * 0.68)
  const tr = Math.max(3, Math.round((win.y1 - win.y0) * 0.24))
  const ty = horizon - Math.round(tr * 1.4)
  const dim = (c: number) => (isNight ? mixColor(c, NIGHT, 0.7) : c)
  for (let y = ty; y <= horizon + 1; y++) for (let k = 0; k < Math.max(1, Math.round(u)); k++) put(tx + k, y, dim(0x4a3424))
  if (season === 'winter') {
    for (let b = 0; b < 6; b++) {
      const ang = -Math.PI / 2 + (b - 2.5) * 0.45
      const len = tr * (0.8 + hash(b, 3) * 0.5)
      for (let t = 0; t < len; t++) {
        const x = tx + Math.cos(ang) * t
        const y = ty + tr * 0.4 + Math.sin(ang) * t
        put(x, y, dim(0x4a3424))
        if (isSnowGround && t % 2 === 0) put(x, y - 1, dim(0xf4f8fc))
      }
    }
  } else {
    const leaf = season === 'spring' ? [0x6aaa5a, 0x8ac86a, 0xf4b8d0] : season === 'summer' ? [0x3a7a3a, 0x4a9a4a, 0x2a6a2e] : [0xd8762a, 0xe8b03a, 0xb83a2a]
    for (let y = -tr; y <= tr; y++)
      for (let x = -Math.round(tr * 1.2); x <= Math.round(tr * 1.2); x++) {
        const dd = Math.hypot(x / 1.2, y)
        if (dd > tr + (hash(x, y) - 0.5) * 2) continue
        const n = hash(tx + x, ty + y)
        put(tx + x, ty + y, dim(leaf[n < 0.15 && season === 'spring' ? 2 : n < 0.5 ? 0 : 1]!))
      }
    // A few leaves on the ground under it in autumn.
    if (season === 'autumn') for (let k = 0; k < tr * 2; k++) put(tx - tr * 1.5 + rand() * tr * 3, horizon + 1 + rand() * (win.y1 - horizon - 1), dim(leaf[Math.floor(rand() * 3)]!))
  }

  // The sky's weather, where the land leaves the sky open.
  d.open = openAir(out, beforeLand)
  for (let i = 0; i < d.open.length; i++) if (!d.glass[i] || i >= horizon * w) d.open[i] = 0
  d.skyWx = makeSkyWeather(cond, out, d.open, w, win.x0, win.x1, win.y0, horizon, S, isNight, rng(41 + w))
  if (cond.haze !== 'none' || cond.precip === 'drizzle') {
    const veil = isNight ? 0x30343e : 0xc8ccd4
    const amt = cond.haze === 'fog' ? 0.6 : cond.haze === 'mist' ? 0.3 : 0.25
    for (let y = win.y0; y <= win.y1; y++) for (let x = win.x0; x <= win.x1; x++) out[at(x, y)] = mix(out[at(x, y)]!, veil, amt)
  }
  const isGlass = (x: number, y: number) => inWin(x, y) && d.glass[at(x, y)] === 1
  // Icicles in freezing rain, hanging from the first row of glass (under the retro desk's
  // raised blinds); snow, sleet or hail heaped on the sill's side of the glass.
  let glassTop = win.y0
  while (glassTop < win.y1 && !d.glass[at(win.x0 + 1, glassTop)]) glassTop++
  if (cond.precip === 'freezing') drawIcicles(out, w, glassTop, S, rand, isGlass)
  if (isSnowy(cond) || cond.precip === 'hail' || cond.precip === 'sleet') {
    const isHail = cond.precip === 'hail'
    const isSlush = cond.precip === 'sleet' || cond.precip === 'mix'
    const depth = (isHail ? 1 : isSlush ? 0.8 : cond.isBlowing ? 2.4 : 1.4) * amountOf(cond) * S
    drawPile(out, w, win.y1, depth, isSlush ? 0xb8c2cc : 0xf6f9fc, isSlush ? 0x8a96a4 : 0xc8d6e4, rand, isGlass, isHail)
  }
  // Rain on the glass, and what falls past it.
  const isBeads = cond.precip === 'drizzle' || cond.precip === 'freezing'
  d.drops =
    isRainy(cond) || cond.lightning === 'near'
      ? makeDrops(Math.round((((win.x1 - win.x0) * (win.y1 - win.y0)) / (S * S * (isBeads ? 5 : 9))) * amountOf(cond)), rand, isGlass, w, win.y0, win.y1, S, isBeads ? 0 : cond.intensity === 'heavy' ? 0.45 : 0.2)
      : []
  d.fall = makeFall(season, cond, win.x0, win.y0, win.x1, win.y1, S, isNight, rand, 4)
}

/** A screen of a kind, empty, with its text area worked out to sit on terminal rows. */
const makeScreen = (box: Box, mode: Screen['mode'], bg: number): Screen => {
  // Text is two pixels tall, one line per terminal row (four pixels), so it packs into cells
  // cleanly; it starts on the first whole row inside the screen.
  const top = Math.ceil((box.y0 + 1) / 4) * 4
  const rows = Math.max(1, Math.floor((box.y1 - top) / 4))
  const left = box.x0 + 2
  return { box, mode, bg, lines: [], rows, shown: 0, pause: 0, top, left, width: Math.max(4, box.x1 - left - 2), values: [] }
}

/** A new line for a screen: a shell's prompt and command or its output, a line of code, a log line. */
const newLine = (s: Screen, rand: () => number): Line => {
  const words: Word[] = []
  let indent = 0
  let isPrompt = false
  const room = s.width - 3
  const add = (len: number, color: number) => {
    const used = words.reduce((sum, wd) => sum + wd.len + 1, 0) + indent
    if (used + len > room) return false
    words.push({ len, color })
    return true
  }
  if (s.mode === 'shell') {
    // After a command, its output; after the output, a new prompt.
    const last = s.lines[s.lines.length - 1]
    isPrompt = !last || (!last.isPrompt && rand() < 0.35)
    if (isPrompt) {
      add(3, GREEN.bright)
      for (let k = 0; k < 1 + Math.floor(rand() * 2); k++) add(2 + Math.floor(rand() * 4), GREEN.bright)
    } else {
      indent = rand() < 0.3 ? 2 : 0
      const n = 1 + Math.floor(rand() * 4)
      for (let k = 0; k < n; k++) if (!add(1 + Math.floor(rand() * 6), rand() < 0.7 ? GREEN.mid : GREEN.dim)) break
    }
  } else if (s.mode === 'code') {
    const prev = s.lines[s.lines.length - 1]
    const depth = prev ? Math.max(0, Math.min(4, prev.indent / 2 + Math.floor(rand() * 3) - 1)) : 0
    // On a narrow screen (the portrait one in a short strip) code indents only as far as
    // leaves room for a word.
    indent = Math.min(depth * 2, Math.max(0, room - 5))
    if (rand() < 0.06) {
      // A blank line, or a comment.
      if (rand() < 0.5) add(3 + Math.floor(rand() * 8), COMMENT)
    } else {
      if (!add(2 + Math.floor(rand() * 3), SYNTAX[0])) add(Math.max(1, room - indent), SYNTAX[0])
      const n = 2 + Math.floor(rand() * 4)
      for (let k = 0; k < n; k++) if (!add(1 + Math.floor(rand() * 5), SYNTAX[1 + Math.floor(rand() * (SYNTAX.length - 1))]!)) break
    }
  }
  const length = indent + words.reduce((sum, wd) => sum + wd.len + 1, 0)
  return { indent, words, length, isPrompt }
}

/** A graph's next reading: a load that wanders, now and then spiking. */
const nextReading = (s: Screen, rand: () => number) => {
  const last = s.values[s.values.length - 1] ?? 0.4
  const spike = rand() < 0.04 ? 0.35 : 0
  return Math.max(0.08, Math.min(0.95, last + (rand() - 0.5) * 0.22 + spike - (last > 0.7 ? 0.08 : 0)))
}

/** Moves a screen on a frame: types a little more, or starts the next line and scrolls. */
const stepScreen = (s: Screen, rand: () => number) => {
  if (s.mode === 'graph') {
    // The graph moves along every other frame.
    if (s.pause-- > 0) return
    s.pause = 1
    s.values.push(nextReading(s, rand))
    if (s.values.length > s.box.x1 - s.box.x0 - 2) s.values.shift()
    return
  }
  if (s.pause > 0) {
    s.pause--
    return
  }
  const last = s.lines[s.lines.length - 1]
  if (last && s.shown < last.length) {
    // Commands and code are typed; output and logs print a line at once.
    const isTyped = s.mode === 'code' || (s.mode === 'shell' && last.isPrompt)
    s.shown = isTyped ? s.shown + (rand() < 0.75 ? 1 : 0) : last.length
    if (s.shown >= last.length) s.pause = s.mode === 'shell' ? (last.isPrompt ? 6 + Math.floor(rand() * 8) : Math.floor(rand() * 3)) : s.mode === 'code' ? 2 + Math.floor(rand() * 5) : 3 + Math.floor(rand() * 14)
    return
  }
  s.lines.push(newLine(s, rand))
  if (s.lines.length > s.rows) s.lines.shift()
  s.shown = 0
}

/** Moves the desk on a frame: the screens, the drive light, the weather at the window. */
export const stepDesk = (d: Desk, rand: () => number = Math.random) => {
  d.tick++
  for (const s of d.screens) stepScreen(s, rand)
  if (d.led) {
    const shell = d.screens[0]
    const isBusy = !!shell && shell.pause === 0 && shell.lines.length > 0
    d.led.isOn = isBusy ? rand() < 0.6 : rand() < 0.05
  }
  if (d.skyWx) stepSkyWeather(d.skyWx)
  if (d.fall) stepFall(d.fall, d.tick, windPush(d.cond.wind), rand)
  if (d.drops.length) moveDrops(d.drops, d.win.y0, d.win.y1, rand)
  if (d.flash > 0) d.flash--
  else if (d.cond.lightning !== 'none' && rand() < (d.cond.lightning === 'near' ? 0.02 : 0.008)) d.flash = d.cond.lightning === 'near' ? 4 : 2
}

/** Paints a screen's text, its cursor and, on the CRT, its scanlines. */
const paintScreen = (px: Uint32Array, w: number, s: Screen, isCrt: boolean, tick: number) => {
  const { box } = s
  for (let y = box.y0; y < box.y1; y++)
    for (let x = box.x0; x < box.x1; x++) {
      const i = y * w + x
      // The CRT's corners stay the bezel's.
      if (isCrt && (x === box.x0 || x === box.x1 - 1) && (y === box.y0 || y === box.y1 - 1)) continue
      px[i] = s.bg
    }
  if (s.mode === 'graph') {
    // A load graph: faint grid lines, a label, and the readings as bars along the bottom.
    for (let y = s.top; y < box.y1; y += 4) for (let x = box.x0; x < box.x1; x++) px[y * w + x] = LOAD.grid
    for (let k = 0; k < Math.min(6, s.width); k++) {
      px[s.top * w + s.left + k] = k < 3 ? LOAD.low : LOAD.label
      px[(s.top + 1) * w + s.left + k] = k < 3 ? LOAD.low : LOAD.label
    }
    const floor = box.y1 - 1
    const span = Math.max(2, floor - (s.top + 3))
    s.values.forEach((v, k) => {
      const x = box.x0 + 1 + k
      const tall = Math.max(1, Math.round(v * span))
      const c = v > 0.75 ? LOAD.high : v > 0.5 ? LOAD.mid : LOAD.low
      for (let y = floor; y > floor - tall; y--) px[y * w + x] = y === floor - tall + 1 ? c : mix(s.bg, c, 0.18)
    })
    return
  }
  const cursorOn = Math.floor(tick / 4) % 2 === 0
  s.lines.forEach((line, n) => {
    const y = s.top + n * 4
    if (y + 1 >= box.y1) return
    const isLast = n === s.lines.length - 1
    const limit = isLast ? s.shown : line.length
    let x = s.left + line.indent
    let used = line.indent
    for (const wd of line.words) {
      for (let k = 0; k < wd.len && used < limit; k++, used++, x++) {
        px[y * w + x] = wd.color
        px[(y + 1) * w + x] = wd.color
      }
      x++
      used++
      if (used >= limit) break
    }
    // The current line in an editor is highlighted, faintly.
    if (isLast && s.mode === 'code') for (let xx = box.x0; xx < box.x1; xx++) for (const yy of [y - 1, y + 2]) if (yy >= box.y0 && yy < box.y1) px[yy * w + xx] = mix(px[yy * w + xx]!, 0x2a2c40, 0.6)
    if (isLast && cursorOn) {
      const cx = Math.min(box.x1 - 2, s.left + Math.min(limit, line.length))
      const cc = isCrt ? GREEN.bright : 0xffcc00
      px[y * w + cx] = cc
      px[(y + 1) * w + cx] = cc
    }
  })
  if (isCrt) {
    // Scanlines, and the glow of the phosphor spilling a little around the text.
    for (let y = box.y0; y < box.y1; y++)
      for (let x = box.x0; x < box.x1; x++) {
        const i = y * w + x
        if (y % 2) px[i] = mix(px[i]!, 0x000000, 0.18)
        else if (px[i] === s.bg && ((x > box.x0 && px[i - 1] !== s.bg) || (x < box.x1 - 1 && px[i + 1] !== s.bg))) px[i] = mix(s.bg, GREEN.dim, 0.35)
      }
  }
}

/** Hue around the color wheel, for the keyboard's underglow; any `t` wraps, negative too. */
const hue = (t: number) => {
  // JavaScript's % keeps the sign, so wrap into 0 to 6 by hand, or a negative t is black.
  const k = (n: number) => (((n + t * 6) % 6) + 6) % 6
  const ch = (n: number) => Math.round(255 * Math.max(0, Math.min(1, Math.min(k(n), 4 - k(n)))))
  return (ch(5) << 16) | (ch(3) << 8) | ch(1)
}

/** Paints the desk's pixels for this frame over its base layer. */
export const paintDesk = (d: Desk): Uint32Array => {
  const { w, h } = d
  const px = d.base.slice()
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  // The outdoors, the sky's weather, what falls past, rain on the glass.
  for (let n = 0; n < d.glassAt.length; n++) {
    const i = d.glassAt[n]!
    px[i] = d.outdoors[i]!
  }
  if (d.skyWx) paintSkyWeather(px, w, d.skyWx, d.open, d.tick, d.isNight)
  const isGlass = (x: number, y: number) => isIn(x, y) && d.glass[y * w + x] === 1
  if (d.cond.precip === 'freezing') paintGlaze(px, d.tick, i => d.glass[i] === 1 && !d.open[i], d.isNight)
  if (d.fall) paintFall(px, w, d.fall, d.cond, windPush(d.cond.wind), isGlass)
  if (d.drops.length) paintDrops(px, w, d.drops, isGlass, d.cond.precip === 'freezing')

  // The screens.
  for (const s of d.screens) paintScreen(px, w, s, d.style === 'retro', d.tick)
  if (d.led?.isOn) px[d.led.y * w + d.led.x] = 0xffb03a

  // Steam off the mug, curling up.
  if (d.mug.x >= 0)
    for (let k = 0; k < 6; k++) {
      const y = d.mug.y - k
      const x = Math.round(d.mug.x + Math.sin((d.tick + k * 3) * 0.25) * (k / 3))
      if (isIn(x, y) && ((d.tick >> 1) + k) % 5 !== 0) px[y * w + x] = mix(px[y * w + x]!, 0xe8e8ec, 0.32 - k * 0.04)
    }

  // The keyboard's underglow cycling slowly, once the room is dim.
  if (d.glowStrip && d.light > 0.2) {
    const { x0, x1, y } = d.glowStrip
    for (let x = x0; x < x1; x++) if (isIn(x, y)) px[y * w + x] = mix(px[y * w + x]!, hue((x - x0) / (x1 - x0) * 0.5 + d.tick * 0.004), 0.6)
  }

  // The RGB: a rainbow rolling across the keys, the tower's fans spinning through the colors.
  if (d.rgb) {
    const k = d.light > 0.2 ? 0.85 : 0.45
    for (let n = 0; n < d.rgb.keys.length; n++) {
      const i = d.rgb.keys[n]!
      px[i] = mix(px[i]!, hue((i % w) / w * 2 - d.tick * 0.012), k)
    }
    for (const fan of d.rgb.fans)
      for (let n = 0; n < fan.at.length; n++) {
        const i = fan.at[n]!
        const a = fan.angle[n]!
        px[i] = mix(hue(a + d.tick * 0.01), 0x000000, (((a + d.tick * 0.09) % 1) + 1) % 1 < 0.15 ? 0.45 : 0)
      }
  }

  // The season's treat on the desk, dimmed with the room.
  if (d.treat) {
    const dimBy = d.light * 0.6
    const put = (x: number, y: number, c: number) => {
      if (isIn(x, y)) px[y * w + x] = mixColor(c, NIGHT, dimBy)
    }
    if (d.treat.kind === 'pumpkin') paintPumpkin(put, d.treat.x, d.treat.y, d.treat.size as 1 | 2, d.light > 0.4, d.tick)
    else paintXmasTree(put, d.treat.x, d.treat.y, d.treat.size === 2 ? 9 : 6, d.light > 0.4, d.tick)
  }

  // Lightning lights the window and, more faintly, the room.
  if (d.flash > 0) for (let i = 0; i < px.length; i++) px[i] = mix(px[i]!, 0xe8ecff, d.glass[i] ? (d.flash >= 3 ? 0.55 : 0.25) : d.flash >= 3 ? 0.18 : 0.06)
  return px
}

/** The desk's pixels as the terminal's cells. */
export const deskCells = (d: Desk, px: Uint32Array) => toCellsFine(d.columns, d.rows, px)
