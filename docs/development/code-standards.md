# Code standards

How code in this repository is written, so any file reads like the rest and a review can be about what the change does, not how it's spelled. Where a tool can check a rule, it does: once a linter accepts it, that part is settled. One command will run every check, `npm run check` (**new**: [#163](https://github.com/Slavetomints/claude-code-themes/issues/163)).

Where a rule below isn't enforced yet, it says **new** and links the issue that adds the check.

## The short version

- Match the formatting around you, and don't reformat lines you aren't otherwise changing.
- Engine calls (`$`, `on`) live only in `shared/register.tsx`. Everything else is plain functions.
- Drawing is deterministic: given its inputs and a random source, a frame is always the same.
- Every file opens with a comment saying what it is; every export has a doc comment saying what it does.
- Tests ship with the change. A drawing change ships previews.
- Plain words: no em dashes, no hype, comments that say why.

## TypeScript

### Formatting

By hand, matching the code around it. There is no formatter: the drawing code is dense on purpose (a short `case` and its `return` on one line, a row of related statements, a one-line loop over pixels), and no formatter keeps that ([#157](https://github.com/Slavetomints/claude-code-themes/issues/157) has the numbers).

- No semicolons. Single quotes. Two-space indents. Trailing commas in multi-line lists.
- Keep lines readable: most stay under 140 columns. A long signature or data table may run longer rather than wrap awkwardly.
- Don't reformat lines you aren't changing; a diff should show only what the change does.

### Linting (ESLint with typescript-eslint)

**New**: [#158](https://github.com/Slavetomints/claude-code-themes/issues/158). `typescript-eslint`'s recommended rules, plus:

- No `any`. Use `unknown` and narrow, or name the type.
- No unused variables or imports (prefix an intentionally unused parameter with `_`).
- No non-null `!` where a check reads as clearly. Use it only when the value is guaranteed, and say why in a comment.
- No floating promises: `await` it, return it, or mark it `void` on purpose (as the frame clock does with `$.ui.blit`).
- No `console` in `shared/` or `plugins/` (the engine has `$.ui.log`). `tools/` may log.

### Naming

- `camelCase` for values and functions, `PascalCase` for types, `UPPER_SNAKE` for module constants (`FRAME_MS`, `CARD_ID`).
- Booleans read as yes-or-no questions: `isActive`, `hasTitle`, `isDirty`. Not `active`, `title`, `dirty`.
- A drawing has four verbs, always these names: `make<Thing>` builds its state, `step<Thing>` advances one frame, `paint<Thing>` draws the pixels, `<thing>Cells` turns pixels into a `Raster`'s cells. New scenes follow the same four.
- Files are lowercase, one word where one will do (`camp.ts`, `marquee.ts`), kebab-case otherwise (`weather-fx.ts`).
- Units in the name when they aren't obvious: `everyMs`, `tempF`, `tempC`, `utcOffset` (minutes).

### Comments and documentation

- **Every file opens with a comment** of one to five lines: what it is, and for a shared file, the reminder to edit `shared/` and sync.
- **Every export has a doc comment** (`/** ... */`): one line on what it does, then anything a caller needs (units, ranges, what it returns when it can't). **New**: [#159](https://github.com/Slavetomints/claude-code-themes/issues/159) enforces it on exports with `eslint-plugin-jsdoc`.
- Inside functions, comment the why, not the what. "Dusk comes on its own time, between weather reports" is a good comment; "update conditions" is not.
- No TODOs in merged code. Open an issue and link it instead.

### The engine boundary

- Every call on the engine (`$.noun.method(...)`) and every `on(...)` registration lives in `shared/register.tsx`, written out at the call: literal addresses, literal commands, options objects written in place.
- A function that takes `$` is declared at the top level of that same file. Nothing else takes `$` or `on`.
- A theme's own code is `hooks/spec.tsx` (its `ThemeSpec`) and its drawing files. They make no engine calls.
- Why: the code reads as a list of everything a theme does on your machine, and the Claude directory's scan can read it.

### Drawing

- **Deterministic.** Randomness comes in as a `rand: () => number` parameter (defaulting to `Math.random` at the edge), and time as a `now` or `ms` value. Tests and previews pass a seeded `rng` and a fixed time; never call `Math.random()` or `Date.now()` deep inside drawing code where a test can't reach it.
- **Within the frame budget.** A frame is drawn every 120 ms. `step` and `paint` together should take well under that at the widest terminal (512 columns). Precompute what doesn't change per frame in `make`. **New**: [#184](https://github.com/Slavetomints/claude-code-themes/issues/184) adds a timing test per theme.
- **Cells, not pixels, for structure.** A terminal cell is 8 by 16 pixels and two colors. Detail finer than a half-cell blurs; edges that should read crisp (a wall top, a band of ivy) snap to cell rows.
- **Palettes live in data.** Colors come from the theme's palette or `conditions`, not from hex literals scattered through drawing code, except a scene's fixed local colors grouped at the top of its file.

### Errors and the network

- A theme never throws into Claude Code. Every engine call that can fail is in a `try`/`catch` that keeps the last good value and, where it helps, says so on the card ("weather unavailable").
- Tell the user what's actually wrong: "weather unavailable" for an outage, "no place called ..." only when the place truly isn't found.
- Every request goes to a host in the plugin's `network.hosts`, with the User-Agent `claude-code-themes (a Claude Code plugin)`. A new host is also named in the plugin README and the root README's Privacy table.

## Tests

A testing guide is coming (**new**: [#170](https://github.com/Slavetomints/claude-code-themes/issues/170)). In short:

- Each theme has `tests/module.test.tsx` (the module loads and draws) and tests for what it draws.
- A drawing change adds or updates a test that would have failed before it: a pixel difference between two weathers, a feature that appears at night, a fish that stays in its pond.
- Tests use a seeded `rng` and a fixed time, so they never flake.
- Network in tests is mocked, and the mock matches the real reply's shape. A test that passes because its mock is out of date is a bug.

## Shell (`tools/*.sh`)

- `#!/usr/bin/env bash` and `set -euo pipefail`. Quote every expansion. Clean under `shellcheck`.
- A comment block at the top: what it does, its flags, what it needs installed.

## Python (`tools/*.py`)

- Checked with `ruff` (lint and format). **New**: [#161](https://github.com/Slavetomints/claude-code-themes/issues/161).
- Only for the generators (`build-sky.py`, `build-land-mask.py`); new tools are TypeScript.

## YAML and GitHub Actions

- Every action pinned to a full commit SHA with the version in a comment. Workflows read-only at the top; write permissions only on the job that needs them.
- Checked with `actionlint`, and `yamllint` (**new**: [#161](https://github.com/Slavetomints/claude-code-themes/issues/161)).

## Markdown and docs

- Checked with `typos`, and `markdownlint` (**new**: [#161](https://github.com/Slavetomints/claude-code-themes/issues/161)).
- The project's voice: plain and specific, no em dashes, no hype words. Headings in sentence case.
- A change to what a theme draws updates `docs/<theme>.md`; a new process gets a guide in `docs/development/`.

## Generated files

Never edit them by hand; regenerate them. The list, with the command for each, is in [CLAUDE.md](../../CLAUDE.md#rules).

## Changing these standards

Open an issue with the Feature request form ("Docs"). A style rule changes when a tool can check it or when it removes a real source of confusion, not on taste alone. A change that reformats many lines lands as its own commit, listed in `.git-blame-ignore-revs` so `git blame` skips it.
