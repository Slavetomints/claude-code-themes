#!/usr/bin/env bash
# Bundles one theme's scene engine for the promo site's live playground into
# site/assets/js/<plugin>-engine.js, exposing window.ThemeEngine for
# site/assets/js/theme-explorer.js to run on a <canvas>. Self-hosted output: no
# third-party requests at runtime. Rerun after changing the theme's drawing.
# Needs Node and network access for esbuild (fetched via npx, pinned).
#
# Usage: tools/build-theme-engine.sh <plugin> [--check]
#   --check builds to a temp file and fails if it differs from the committed
#   bundle, instead of overwriting it (for CI).
set -euo pipefail

plugin="${1:-}"
[ -z "$plugin" ] && { echo "usage: $0 <plugin> [--check]" >&2; exit 2; }
check=false
[ "${2:-}" = "--check" ] && check=true

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/.." && pwd)"
hooks="$root/plugins/$plugin/hooks"
[ -d "$hooks" ] || { echo "no such plugin: $plugin" >&2; exit 2; }
entry="$hooks/_web-entry.ts"
committed="$root/site/assets/js/$plugin-engine.js"

out="$committed"; tmp=""
if $check; then tmp="$(mktemp)"; out="$tmp"; fi
cleanup() { rm -f "$entry" "$tmp"; }
trap cleanup EXIT

# Each theme's entry maps its own make/step/paint/cells into a common ThemeEngine.
case "$plugin" in
  christmas-window)
    cat > "$entry" <<'TS'
import { makeRoom, stepRoom, paintRoom, roomCells } from './room'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Christmas', columns: COLS, rows: ROWS,
  controls: [
    { key: 'stage', label: 'The night', values: [{ v: 'eve', label: 'Eve' }, { v: 'visit', label: 'Midnight' }, { v: 'morning', label: 'Morning' }] },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { stage: 'eve', weather: 'snow' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: 'night' as const }
    const r = makeRoom('view', COLS, ROWS, 'winter', cond, { scene: state.stage })
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepRoom(r, rand)
    return { columns: COLS, rows: ROWS, step: () => stepRoom(r, rand), cells: () => roomCells(r, paintRoom(r)) }
  },
}
TS
    ;;
  newyear-window)
    cat > "$entry" <<'TS'
import { makeScene, stepScene, paintScene, sceneCells } from './skyline'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'New Year', columns: COLS, rows: ROWS,
  controls: [
    { key: 'stage', label: 'Midnight', values: [{ v: 'eve', label: 'Before' }, { v: 'countdown', label: 'Countdown' }, { v: 'midnight', label: 'Midnight' }, { v: 'after', label: 'After' }] },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { stage: 'countdown', weather: 'clear' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: 'night' as const }
    const s = makeScene('view', COLS, ROWS, 'winter', cond, { scene: state.stage })
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepScene(s, rand)
    return { columns: COLS, rows: ROWS, step: () => stepScene(s, rand), cells: () => sceneCells(s, paintScene(s)) }
  },
}
TS
    ;;
  cabin-window)
    cat > "$entry" <<'TS'
import { makeScene, step, paint, sceneCells } from './scene'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
const seasons = [{ v: 'spring', label: 'Spring' }, { v: 'summer', label: 'Summer' }, { v: 'autumn', label: 'Autumn' }, { v: 'winter', label: 'Winter' }]
const times = [{ v: 'dawn', label: 'Dawn' }, { v: 'day', label: 'Day' }, { v: 'dusk', label: 'Dusk' }, { v: 'night', label: 'Night' }]
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Cabin', columns: COLS, rows: ROWS,
  controls: [
    { key: 'season', label: 'Season', values: seasons },
    { key: 'time', label: 'Time', values: times },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { season: 'winter', time: 'night', weather: 'snow' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time }
    const s = makeScene(COLS, ROWS, 1, state.season, cond)
    const rand = rng(7)
    for (let i = 0; i < 60; i++) step(s, rand)
    return { columns: COLS, rows: ROWS, step: () => step(s, rand), cells: () => sceneCells(s, paint(s)) }
  },
}
TS
    ;;
  lighthouse-window)
    cat > "$entry" <<'TS'
import { makeScene, stepScene, paintScene, sceneCells } from './lighthouse'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
const seasons = [{ v: 'spring', label: 'Spring' }, { v: 'summer', label: 'Summer' }, { v: 'autumn', label: 'Autumn' }, { v: 'winter', label: 'Winter' }]
const times = [{ v: 'dawn', label: 'Dawn' }, { v: 'day', label: 'Day' }, { v: 'dusk', label: 'Dusk' }, { v: 'night', label: 'Night' }]
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Lighthouse', columns: COLS, rows: ROWS,
  controls: [
    { key: 'season', label: 'Season', values: seasons },
    { key: 'time', label: 'Time', values: times },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { season: 'summer', time: 'night', weather: 'clear' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time }
    const s = makeScene('view', COLS, ROWS, state.season, cond)
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepScene(s, rand)
    return { columns: COLS, rows: ROWS, step: () => stepScene(s, rand), cells: () => sceneCells(s, paintScene(s)) }
  },
}
TS
    ;;
  garden-window)
    cat > "$entry" <<'TS'
import { makeScene, stepScene, paintScene, sceneCells } from './garden'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
const seasons = [{ v: 'spring', label: 'Spring' }, { v: 'summer', label: 'Summer' }, { v: 'autumn', label: 'Autumn' }, { v: 'winter', label: 'Winter' }]
const times = [{ v: 'dawn', label: 'Dawn' }, { v: 'day', label: 'Day' }, { v: 'dusk', label: 'Dusk' }, { v: 'night', label: 'Night' }]
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Garden', columns: COLS, rows: ROWS,
  controls: [
    { key: 'season', label: 'Season', values: seasons },
    { key: 'time', label: 'Time', values: times },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { season: 'spring', time: 'day', weather: 'clear' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time }
    const s = makeScene('view', COLS, ROWS, state.season, cond)
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepScene(s, rand)
    return { columns: COLS, rows: ROWS, step: () => stepScene(s, rand), cells: () => sceneCells(s, paintScene(s)) }
  },
}
TS
    ;;
  wrigleyville-window)
    cat > "$entry" <<'TS'
import { makeBox, stepBox, paintBox, boxCells } from './box'
import { makeMarquee, stepMarquee, paintMarquee, marqueeCells } from './marquee'
import { specFor } from './spec'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
const seasons = [{ v: 'summer', label: 'Summer' }, { v: 'spring', label: 'Spring' }, { v: 'autumn', label: 'Autumn' }, { v: 'winter', label: 'Winter' }]
const times = [{ v: 'day', label: 'Day' }, { v: 'dusk', label: 'Dusk' }, { v: 'night', label: 'Night' }, { v: 'dawn', label: 'Dawn' }]
// The month for each season, so a game is on in spring and summer and the park sits empty in
// autumn (October) and winter.
const MONTH: Record<string, string> = { spring: '2026-05-14', summer: '2026-07-14', autumn: '2026-10-14', winter: '2026-01-14' }
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Wrigleyville', columns: COLS, rows: ROWS,
  controls: [
    { key: 'season', label: 'Season', values: seasons },
    { key: 'time', label: 'Time', values: times },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { season: 'summer', time: 'day', weather: 'clear' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time }
    const now = Date.parse(`${MONTH[state.season] || MONTH.summer}T20:00:00Z`)
    const b = makeBox(COLS, ROWS, state.season, cond, { now: () => now })
    const rand = rng(7)
    for (let i = 0; i < 20; i++) stepBox(b, rand)
    return { columns: COLS, rows: ROWS, step: () => stepBox(b, rand), cells: () => boxCells(b, paintBox(b)) }
  },
  // The marquee at Clark and Addison, on the same month as the view; its size and title
  // are the spec's.
  card(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time }
    const now = Date.parse(`${MONTH[state.season] || MONTH.summer}T20:00:00Z`)
    const spec = specFor({})
    const columns = 130, rows = spec.card.rows(columns)
    const m = makeMarquee(columns, rows, state.season, cond, { title: spec.defaultTitle, now: () => now })
    const rand = rng(7)
    for (let i = 0; i < 20; i++) stepMarquee(m, rand)
    return { columns, rows, step: () => stepMarquee(m, rand), cells: () => marqueeCells(m, paintMarquee(m)) }
  },
}
TS
    ;;
  train-window)
    cat > "$entry" <<'TS'
import { makeCarriage, stepCarriage, paintCarriage, carriageCells } from './carriage'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
const seasons = [{ v: 'spring', label: 'Spring' }, { v: 'summer', label: 'Summer' }, { v: 'autumn', label: 'Autumn' }, { v: 'winter', label: 'Winter' }]
const times = [{ v: 'dawn', label: 'Dawn' }, { v: 'day', label: 'Day' }, { v: 'dusk', label: 'Dusk' }, { v: 'night', label: 'Night' }]
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Train', columns: COLS, rows: ROWS,
  controls: [
    { key: 'season', label: 'Season', values: seasons },
    { key: 'time', label: 'Time', values: times },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { season: 'autumn', time: 'day', weather: 'clear' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time }
    const c = makeCarriage(COLS, ROWS, state.season, cond)
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepCarriage(c, rand)
    return { columns: COLS, rows: ROWS, step: () => stepCarriage(c, rand), cells: () => carriageCells(c, paintCarriage(c)) }
  },
}
TS
    ;;
  campfire-window)
    cat > "$entry" <<'TS'
import { makeCamp, stepCamp, paintCamp, campCells } from './camp'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
const seasons = [{ v: 'spring', label: 'Spring' }, { v: 'summer', label: 'Summer' }, { v: 'autumn', label: 'Autumn' }, { v: 'winter', label: 'Winter' }]
const times = [{ v: 'dawn', label: 'Dawn' }, { v: 'day', label: 'Day' }, { v: 'dusk', label: 'Dusk' }, { v: 'night', label: 'Night' }]
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Starlit Camp', columns: COLS, rows: ROWS,
  controls: [
    { key: 'season', label: 'Season', values: seasons },
    { key: 'time', label: 'Time', values: times },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { season: 'summer', time: 'night', weather: 'clear' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time }
    const c = makeCamp('view', COLS, ROWS, state.season, cond, {})
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepCamp(c, rand)
    return { columns: COLS, rows: ROWS, step: () => stepCamp(c, rand), cells: () => campCells(c, paintCamp(c)) }
  },
}
TS
    ;;
  neon-window)
    cat > "$entry" <<'TS'
import { makeSkyline, stepSkyline, paintSkyline, skylineCells } from './shared/skyline'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
import { HALCYON } from './cities/halcyon'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
const seasons = [{ v: 'spring', label: 'Spring' }, { v: 'summer', label: 'Summer' }, { v: 'autumn', label: 'Autumn' }, { v: 'winter', label: 'Winter' }]
const times = [{ v: 'dawn', label: 'Dawn' }, { v: 'day', label: 'Day' }, { v: 'dusk', label: 'Dusk' }, { v: 'night', label: 'Night' }]
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Halcyon', columns: COLS, rows: ROWS,
  controls: [
    { key: 'season', label: 'Season', values: seasons },
    { key: 'time', label: 'Time', values: times },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { season: 'summer', time: 'night', weather: 'clear' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time }
    const s = makeSkyline(HALCYON, COLS, ROWS, state.season, cond)
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepSkyline(s, rand)
    return { columns: COLS, rows: ROWS, step: () => stepSkyline(s, rand), cells: () => skylineCells(s, paintSkyline(s)) }
  },
}
TS
    ;;
  space-window)
    cat > "$entry" <<'TS'
import { makeCupola, stepCupola, paintCupola, cupolaCells } from './cupola'
import { belowUrl, ISS_URL, setBelow, takeBelow, takeIss } from './orbit'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 13
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
// Live: the real weather under the station right now; or pick a weather to preview under it.
const weather = [{ v: 'live', label: 'Live, under the ISS' }, ...Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))]
// The real ISS from wheretheiss.at, and while Live is picked the weather under it from
// Open-Meteo, both from the visitor's browser, every five minutes.
let isLive = false
let timer: ReturnType<typeof setInterval> | undefined
const pull = async () => {
  try { const r = await fetch(ISS_URL); if (r.ok) takeIss(await r.text()) } catch { /* offline: the orbit model carries on */ }
  if (!isLive) return
  try { const r = await fetch(belowUrl()); if (r.ok && isLive) takeBelow(await r.text()) } catch { /* offline: the Earth shows without it */ }
}
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Space Station', columns: COLS, rows: ROWS, cardPhase: 'day',
  controls: [
    { key: 'weather', label: 'Weather below', values: weather },
  ],
  defaults: { weather: 'live' },
  make(state: Record<string, string>) {
    isLive = state.weather === 'live' || !PRESETS[state.weather]
    setBelow(isLive ? undefined : { ...CLEAR, ...PRESETS[state.weather] })
    void pull()
    if (timer === undefined) timer = setInterval(() => void pull(), 5 * 60_000)
    const c = makeCupola(COLS, ROWS, { ...CLEAR, phase: 'day' })
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepCupola(c, rand)
    return { columns: COLS, rows: ROWS, step: () => stepCupola(c, rand), cells: () => cupolaCells(c, paintCupola(c)) }
  },
}
TS
    ;;
  workstation-window)
    cat > "$entry" <<'TS'
import { makeDesk, stepDesk, paintDesk, deskCells } from './workstation'
import { CLEAR, PRESETS } from './shared/conditions'
import type { Phase } from './shared/conditions'
import { rng } from './shared/pixels'
import type { Season } from './shared/season'
const COLS = 120, ROWS = 12
const CARD_COLS = 130, CARD_ROWS = 19
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
const seasons = [{ v: 'spring', label: 'Spring' }, { v: 'summer', label: 'Summer' }, { v: 'autumn', label: 'Autumn' }, { v: 'winter', label: 'Winter' }]
const times = [{ v: 'dawn', label: 'Dawn' }, { v: 'day', label: 'Day' }, { v: 'dusk', label: 'Dusk' }, { v: 'night', label: 'Night' }]
const condOf = (state: Record<string, string>) => ({ ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time as Phase })
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Workstation', columns: COLS, rows: ROWS,
  controls: [
    { key: 'style', label: 'Desk', values: [{ v: 'retro', label: 'Retro' }, { v: 'modern', label: 'Modern' }] },
    { key: 'season', label: 'Season', values: seasons },
    { key: 'time', label: 'Time', values: times },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { style: 'retro', season: 'summer', time: 'night', weather: 'rain' },
  make(state: Record<string, string>) {
    const d = makeDesk('view', COLS, ROWS, state.season as Season, condOf(state), { style: state.style })
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepDesk(d, rand)
    return { columns: COLS, rows: ROWS, step: () => stepDesk(d, rand), cells: () => deskCells(d, paintDesk(d)) }
  },
  // The card follows the desk control too, so the modern card shows with the modern desk.
  card(state: Record<string, string>) {
    const d = makeDesk('card', CARD_COLS, CARD_ROWS, state.season as Season, condOf(state), { title: 'WORKSTATION', style: state.style })
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepDesk(d, rand)
    return { columns: CARD_COLS, rows: CARD_ROWS, step: () => stepDesk(d, rand), cells: () => deskCells(d, paintDesk(d)) }
  },
}
TS
    ;;
  diner-window)
    cat > "$entry" <<'TS'
import { makeDiner, stepDiner, paintDiner, dinerCells } from './diner'
import { CLEAR, PRESETS } from './shared/conditions'
import type { Phase } from './shared/conditions'
import { rng } from './shared/pixels'
import type { Season } from './shared/season'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
const seasons = [{ v: 'spring', label: 'Spring' }, { v: 'summer', label: 'Summer' }, { v: 'autumn', label: 'Autumn' }, { v: 'winter', label: 'Winter' }]
const times = [{ v: 'dawn', label: 'Dawn' }, { v: 'day', label: 'Day' }, { v: 'dusk', label: 'Dusk' }, { v: 'night', label: 'Night' }]
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Diner', columns: COLS, rows: ROWS,
  controls: [
    { key: 'season', label: 'Season', values: seasons },
    { key: 'time', label: 'Time', values: times },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { season: 'summer', time: 'night', weather: 'rain' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: state.time as Phase }
    const d = makeDiner('view', COLS, ROWS, state.season as Season, cond)
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepDiner(d, rand)
    return { columns: COLS, rows: ROWS, step: () => stepDiner(d, rand), cells: () => dinerCells(d, paintDiner(d)) }
  },
}
TS
    ;;
  *)
    echo "no web entry defined for $plugin yet" >&2; exit 2 ;;
esac

# Every playground also draws the welcome card, from the theme's own spec (the card the
# terminal shows), on the same controls. An entry that sets ThemeEngine.card keeps its own.
cat >> "$entry" <<'TS'
import { specFor as cardSpecFor } from './spec'
import { CLEAR as CARD_CLEAR, PRESETS as CARD_PRESETS } from './shared/conditions'
import type { Phase } from './shared/conditions'
import type { Season } from './shared/season'
{
  const engine = (globalThis as Record<string, unknown>).ThemeEngine as Record<string, unknown>
  const CARD_COLS = 130
  if (!engine.card) {
    engine.card = (state: Record<string, string>) => {
      const spec = cardSpecFor({ scene: state.stage })
      const cond = { ...CARD_CLEAR, ...(CARD_PRESETS[state.weather] || {}), phase: (state.time || engine.cardPhase || 'night') as Phase }
      const rows = spec.card.rows(CARD_COLS)
      const d = spec.card.make(CARD_COLS, rows, spec.defaultTitle, (state.season || engine.cardSeason || 'winter') as Season, cond)
      for (let i = 0; i < 60; i++) d.step()
      return d
    }
  }
}
TS

npx --yes esbuild@0.25.0 "$entry" \
  --bundle --format=iife --minify --target=es2020 \
  --outfile="$out"

if $check; then
  if ! diff -q "$committed" "$tmp" >/dev/null 2>&1; then
    echo "out of date: site/assets/js/$plugin-engine.js (run tools/build-theme-engine.sh $plugin)" >&2
    exit 1
  fi
  echo "site/assets/js/$plugin-engine.js is up to date"
else
  echo "wrote site/assets/js/$plugin-engine.js"
fi
