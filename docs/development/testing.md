# Testing

How the themes are tested, what a change has to cover, and how to keep tests from flaking. Run everything with `npm run check`; this page is about writing the tests it runs.

## Where tests live

Each theme's tests are in `plugins/<theme>/tests/`, as `*.test.ts` or `*.test.tsx`. Run one theme's:

```sh
claude plugin test plugins/cabin-window
```

It runs every test file in that folder, each in its own child process, offline, with no login. It doesn't type-check the tests; `claude plugin validate --strict plugins/<theme>` does, so run both.

Most themes have:

| File | What it covers |
| --- | --- |
| `module.test.tsx` | The module loads and draws the view above the prompt. The first thing to fail if an import breaks. |
| `<theme>.test.ts` | The theme's own drawing: its features, by season, time and weather. |
| `weather.test.ts` | How the theme draws the weather presets. |
| `conditions.test.ts` | The shared engine's weather reading. The same file in every theme; edit one copy and copy it to the others. |
| `frame-time.test.ts` | That a frame fits the frame budget. The same file in every theme. |
| `info.test.ts` (cabin) | The welcome card's info box parsing in `shared/info.ts`: the weather location, the branch, the NWS grid. |

The shared engine has no test folder of its own: a plugin can't import from outside itself, so its tests live in a theme (mostly the cabin) and import from `../hooks/shared/`.

## The testing kit

A test file imports its kit from `claude-code/testing`:

```ts
import { expect, mock, test } from 'claude-code/testing'

test('snow falls on a timer', { options: { weather: 'snow' } }, async ($, on) => {
  const clock = mock.clock(on)
  on('settings.read', () => ({ value: { theme: 'dark' } }))
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', component: 'AbovePrompt', props })
  await clock.advance(120 * 3)
  expect(await ui.find({ type: 'Raster' })).toBeDefined()
})
```

- `test(name, options?, fn)`. `options.options` sets the plugin's options as if the user had configured them (`{ city: 'chicago' }` for the city theme, which won't load without one). `options.timeoutMs` raises the 5-second limit for a test that draws every weather.
- `fn($, on)`: `on(event, handler)` answers the engine calls beneath the plugin, as Claude Code would (`settings.read`, `http.fetch`, `process.run`, `session.repo`, `ui.blit`, and the rest). Register every `on` before the test's first `$` call. `$` drives the engine: `$.ui.mount(...)` renders a component and returns something you can `find` in and `unmount`; `$.session.start(...)` and `$.turn.complete(...)` fire those events.
- `mock.clock(on)` takes over the timers, so `clock.advance(ms)` runs the frame clock without waiting.

The cabin's `tests/cabin-window.test.tsx` is the fullest example: a `startSession` helper answers every call a session start makes, and the tests check the welcome card's text.

Drawing tests don't need the engine at all. They call a scene's functions directly:

```ts
import { expect, test } from 'claude-code/testing'

import { makeScene, stepScene } from '../hooks/garden'
import { CLEAR } from '../hooks/shared/conditions'
import { rng } from '../hooks/shared/pixels'

test('the koi swim across the pond', () => {
  const rand = rng(7)
  const s = makeScene('view', 120, 12, 'summer', { ...CLEAR, phase: 'day' })
  const before = s.koi.map(k => k.x)
  for (let i = 0; i < 40; i++) stepScene(s, rand)
  expect(s.koi.some((k, i) => k.x !== before[i])).toBe(true)
})
```

## What a change has to cover

| Change | Needs |
| --- | --- |
| A bug fix | A test that fails without the fix. Run it once before the fix to see it fail. |
| A scene's feature | A test that it's there when it should be and not when it shouldn't: the lantern lit at night and not by day, the koi inside the pond. |
| A weather | That it draws without trouble in every theme (the `every weather paints ...` tests) and looks different from its neighbors (rain against overcast, in `weather.test.ts`). |
| A city | Its landmarks and every weather draw, and its clock follows its own time zone and daylight saving (`plugins/city-window/tests/city.test.tsx`). |
| The shared engine | A test in a theme, usually the cabin, through the engine (`$`, `on`) when the change is in `shared/register.tsx`, or directly when it's a plain function. |
| The site | No test runner yet: say in the PR what you checked in a browser, at phone width too. |

## Keep tests from flaking

- **Seed the randomness.** Pass a seeded `rng(n)` from `shared/pixels.ts` to every `step` and anything else that takes a `rand`. A test that steps with `Math.random` passes most of the time, which is worse than failing.
- **Fix the time.** Anything that reads the clock takes a `now` (`{ now: () => Date.parse('2026-07-14T20:00:00Z') }`). Never let a test depend on today's date or the machine's time zone.
- **Shape mocks like the real reply.** A mocked `http.fetch` returns what the real service sends: the NWS `/points` reply with its `gridId`, `gridX` and `gridY`, Open-Meteo's geocoding reply with its `results`. A test that passes because its mock skipped a field tests nothing; check a real reply when you write one.
- **Compare over time, not at a moment.** Spray, rain and lightning come and go. Count them over a run of frames rather than at the last one.
- **Give slow tests room.** A test that draws every weather at full size can take seconds on a slow runner: give it `timeoutMs: 20000`.

## Previews are review too

Tests catch what you thought to check; a preview catches what you didn't. A change to what a theme draws regenerates its previews (`tools/preview.sh`) and the showcase (`tools/site-heroes.sh`), and the pull request shows before and after. Look at them yourself first, at full size.
