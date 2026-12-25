# Settled decisions

Choices that have been made on purpose, with the reason, so they don't get reopened by accident. Each can change, but only through an issue that says what's different now. Newest last.

## The themes have no npm dependencies

**2026-12-14.** A theme is the plugin folder and nothing else: no `node_modules`, no install step, nothing pulled at load time. The engine and drawing code are plain TypeScript in the repo. The root `package.json` holds only the tools CI and contributors run (Claude Code, the linters), pinned by `package-lock.json`.

**Why:** a theme runs inside Claude Code on someone's machine. Every dependency is code they didn't choose to run, and a supply-chain risk for something that only draws pixels.

## No keys, accounts, analytics or tracking

**2026-12-14.** The themes call only free, keyless public services (the National Weather Service, Open-Meteo, wheretheiss.at, NOAA), send nothing about the person beyond the place they typed, and the site makes no third-party requests except the Space Station playground's. Every request carries the User-Agent `claude-code-themes (a Claude Code plugin)`, and every host is named in the root README's Privacy table, the plugin's README and its `network.hosts`.

**Why:** a terminal theme has no business knowing who you are.

## `shared/` is copied into each plugin

**2026-12-14.** The engine lives once, in `shared/` at the root, and `tools/sync-shared.sh` copies it into every `plugins/<theme>/hooks/shared/`. CI fails if a copy drifts.

**Why:** a plugin can't import from outside its own folder, and each one has to install on its own. Copying keeps one source of truth while every plugin stays self-contained. Edit `shared/` at the root, never a copy.

## Every theme shares one version

**2026-12-15.** All thirteen `plugin.json` versions move together, with one CHANGELOG entry per release; `tools/check-versions.sh` enforces it. A release is a `v<version>` tag.

**Why:** they share one engine, so a change to it is a change to all of them. One number says which engine you have.

## The city option has no default

**2026-12-22.** The city theme's `city` option is required. Chicago used to be the default.

**Why:** no city should be privileged; you pick yours like any other. A required option that isn't set stops the theme loading, so "a random city until you pick" isn't possible: it's a default or required, and it's required.

## Plugin names never change once released

**2026-12-24.** When the campfire theme became "Starlit Camp", only its display name changed; the plugin is still `campfire-window`.

**Why:** the plugin name is how people installed it (`campfire-window@slavetomints-themes`). Renaming it would break every install and every link.

## Every engine call is in `shared/register.tsx`

**2026-12-24.** Every call on the engine (`$.noun.method(...)`) and every `on(...)` is written out in that one file, with literal addresses and commands. A theme's own code is its `hooks/spec.tsx` and drawing files, which make no engine calls.

**Why:** the code reads as a list of everything a theme does on your machine, for people and for the Claude directory's scan.

## Formatting is by hand

**2026-12-24.** There is no formatter. ESLint checks the rules that catch bugs; the [code standards](code-standards.md) describe the formatting.

**Why:** the drawing code is dense on purpose (a short `case` and its `return` on one line, a row of related statements), and Prettier, at its closest settings, would have reformatted about 3,700 lines (#157).

## The Claude directory submission is paused

**2026-12-24.** The themes aren't submitted to the Claude plugin directory for now. [Listing in the Claude directory](list-in-the-claude-directory.md) records where it stands.

**Why:** what's left needs a verified organization and appeals, not code. It resumes when that changes.

## No unused-code finder

**2026-12-24.** knip isn't used (#162).

**Why:** the copy-per-plugin layout defeats it. An export that only some themes use looks unused in the other copies, the root `shared/` looks unused because the plugins import their copies, and the preview tools import from copies made at run time. A trial run's findings were nearly all false positives. ESLint catches unused variables and imports within a file.
