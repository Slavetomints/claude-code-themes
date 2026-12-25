# claude-code-themes

The rules for any AI coding agent working in this repository (and a quick reference for people). Claude Code reads them through `CLAUDE.md`, which imports this file; other tools read it directly. The longer guides are in [`docs/development/`](docs/development/): [contributor workflow](docs/development/contributor-workflow.md), [code standards](docs/development/code-standards.md), [testing](docs/development/testing.md), [settled decisions](docs/development/decisions.md).

A Claude Code plugin marketplace (`slavetomints-themes`) of pixel-art terminal themes. One plugin per theme, all on one shared engine. Each theme draws a view above the prompt, a welcome card (`/welcome`), and a seasonal color theme; it follows the real season, sun and weather. `/theme` switches between installed themes.

## Layout

- `.claude-plugin/marketplace.json`: the marketplace; one entry per theme.
- `shared/`: the engine (seasons, sun, weather, welcome card, skyline engine, pixels, font).
- `spec.tsx`: a type stand-in for a theme's `hooks/spec.tsx`, so the root `shared/register.tsx` resolves `../spec` in editors and type checks. Never shipped.
- `plugins/<theme>/`: each theme. `hooks/spec.tsx` is its spec (drawings, colors, place); `hooks/shared/` is a copy of `shared/`, and its `register.tsx` is the module every theme loads (`hooks/hooks.json` names it). Every engine call (`$`, `on`) lives in `shared/register.tsx`, written out at the call, so the Claude directory's scan can read it; `theme.tsx`, `info.ts` and the rest stay plain functions.
- `docs/<theme>.md`: each theme's docs. `assets/<theme>/`: its previews. `assets/showcase/`: the README's animated showcase and gallery.
- `site/`: the Jekyll promo site, live at claude-themes.slavetomints.com via `.github/workflows/site.yml`. Link its CSS and JS through the `versioned` filter (`site/_plugins/versioned.rb`), which adds a content hash so a deploy never serves a stale copy.
- `tools/`: renderers and build scripts.

## Rules

- Edit `shared/` only at the root, never `plugins/*/hooks/shared/`. Then run `tools/sync-shared.sh` and `tools/sync-shared.sh --check` (must pass before committing).
- A plugin can't import from outside its own folder.
- Never hand-edit generated files; regenerate them:
  - `plugins/campfire-window/hooks/stars.ts`: `python3 tools/build-sky.py`
  - `plugins/space-window/hooks/land.ts`: `python3 tools/build-land-mask.py ne_110m_land.geojson` (Natural Earth 1:110m land)
  - `assets/<theme>/*.png`: `tools/preview.sh` (`--gallery` for the cabin's full gallery)
  - `assets/showcase/*`, `site/assets/img/rotate-*.png`, `plugins/*/.claude-plugin/icon.png`: `tools/site-heroes.sh`
  - `assets/social-preview.png`, `site/assets/img/og.png`: `node tools/social.ts` (after `tools/site-heroes.sh`)
  - `site/_docs/` and `site/assets/docs/` (the site's `/docs` section, rendered from `docs/`): `tools/sync-site-docs.sh` (gitignored; CI runs it before the site build)
- Never commit `plugins/*/.claude-plugin/types/`, `tools/.build/`, `tools/.heroes/`, `tools/.social/`, `site/_site/`, `site/.jekyll-cache/`, `site/_docs/` or `site/assets/docs/` (all gitignored).
- Keep the docs and the showcase current as you go. A change to what a theme draws updates `docs/<theme>.md` and regenerates the showcase GIFs (`tools/site-heroes.sh`); new or split docs live in `docs/` and render on the site automatically.

## Commands

```sh
npm run check                                          # every check CI runs (after npm ci); -- --site adds the site
npm run fix                                            # sync, ESLint and markdownlint fixes, ruff format
claude plugin validate --strict plugins/<theme>        # also: --profile directory
claude plugin validate --strict .                      # the marketplace
claude plugin test plugins/<theme>                     # offline, no login needed
tools/sync-shared.sh && tools/sync-shared.sh --check
npx eslint .                                           # after npm ci
tools/typecheck.sh                                     # tools/*.ts, after npm ci
tools/preview.sh                                       # every theme's previews
tools/site-heroes.sh                                   # showcase, gallery, icons, site hero
cd site && bundle install && bundle exec jekyll serve --port 4000
```

The renderers need Node 22.18+ and ImageMagick 7. CI in `.github/workflows/`, every action pinned to a commit SHA:

- `test.yml`: sync check, `tools/check-versions.sh`, `tools/typecheck.sh` (the tools' TypeScript), strict and directory validation, tests for all thirteen; `test-other-os` reruns the tests on macOS and Windows.
- `commits.yml`: commitlint (`commitlint.config.mjs`) on each PR commit and the PR title.
- `linked-issue.yml`: fails a PR that doesn't link an issue it closes (a `Closes #N` or the sidebar) and comments how to add one; Dependabot and `status: no linked issue` skip it.
- `lint.yml`: actionlint, shellcheck on `tools/*.sh`, ESLint (`eslint.config.mjs`), typos (`_typos.toml`), markdownlint (`.markdownlint-cli2.jsonc`), yamllint (`.yamllint.yml`), ruff on `tools/*.py` (`ruff.toml`).
- `codeql.yml`, `scorecard.yml`: code scanning and OpenSSF Scorecard.
- `links.yml`: lychee over the Markdown. `site.yml`: builds, html-proofs and checks every page with axe (`tools/a11y.ts`) on PRs, deploys from main.
- `check-engine-bundles.yml`: each playground bundle (`site/assets/js/*-engine.js`) matches the engine it's built from.
- `previews.yml`: renders every theme's previews on PRs that touch them, as a run artifact.
- `stale.yml`: daily, marks an issue or PR quiet for 60 days `status: stale` with a comment and closes it 14 days later; never `status: accepting prs`, `claimed`, `blocked` or `in progress`, theme ideas, good first issues or help wanted.
- `labeler.yml` (rules in `.github/labeler.yml`), `size.yml` (size labels, ignoring generated files and shared/ copies), `welcome.yml` (first issue or PR).
- `release.yml`: on a `v1.2.3` tag, checks versions, publishes the release from CHANGELOG.md, tags each plugin.
- Dependabot (`.github/dependabot.yml`) updates the actions, the npm tools and the site's gems weekly.
- The repo requires every action pinned to a full commit SHA (a repository setting), and each workflow is read-only at the top with write permissions only on the job that needs them.
- CI's npm tools (Claude Code, commitlint) are in the root `package.json`, pinned by `package-lock.json` and installed with `npm ci`. Its `allowScripts` approves Claude Code's install script by exact version, so a Claude Code bump updates that entry too (`npm install-scripts approve @anthropic-ai/claude-code`); `tools/check-versions.sh` fails when they differ. The themes have no npm dependencies.

## Adding a city

Follow `docs/development/add-a-city.md`: data file in `plugins/city-window/hooks/cities/`, register in `cities/index.ts`, add the key to the `city` option in `plugin.json`, a test, previews (`assets/city-window/<key>/`). Then the website: a `site/_data/themes.yml` entry with `city` and `id`, a `site/_themes/<key>.md` page with its gallery (or the themes index links to a page that does not exist and the site build fails), and the previews copied into `site/assets/img/` (`<key>-hero/window/times/weather/card.png`). Then the docs: a README install-table row, a `docs/cities/<key>.md` page, and a row in the table in `docs/city-window.md` (the index). Build the site and run htmlproofer. Adding a city does not bump the version.

## Adding a theme

- `plugins/<theme>/`: `.claude-plugin/plugin.json` (version, `displayName`, description, homepage `https://claude-themes.slavetomints.com/#<theme>`, `icon`, `network.hosts`, userConfig), `hooks/hooks.json` naming `./shared/register.tsx`, `hooks/spec.tsx` exporting `specFor: SpecFor` (returns the theme's `ThemeSpec`; no engine calls), `palettes/<season>.json`, `tests/`, `tsconfig.json`.
- Its color theme slug in `COLOR_THEMES` in `shared/theme.tsx`, then sync.
- Plugin README: 80+ words of prose (the directory refuses under 40), install lines, the `/theme` step, a preview by absolute URL, a **Network** line naming every host, and a **What it runs, reads, writes and sends** section (every hook, program, file, stored value and request; the directory's scan refuses a version without it).
- Any third-party data: its license file in the plugin.
- A `marketplace.json` entry with the same description as `plugin.json`.
- `docs/<theme>.md`, previews (a renderer in `tools/` called from `tools/preview.sh`), the showcase and icon in `tools/site-heroes.ts`.
- README: the themes gallery, the install table, the install-them-all loops (bash and PowerShell), the Privacy table if it makes new requests.
- The website: a `site/_data/themes.yml` entry, a `site/_themes/<theme>.md` page with its gallery (a theme in `themes.yml` without a page breaks the site build), the previews copied into `site/assets/img/`, and removal from `site/_data/coming.yml` and the README roadmap if it was there. Build the site and run htmlproofer.
- The live playground: an entry in `tools/build-theme-engine.sh` (its scene mapped into `window.ThemeEngine` with fitting controls; the playground draws the welcome card beside it from the spec), the built `site/assets/js/<theme>-engine.js` bundle, and `playground: true` in its `site/_themes/<theme>.md` page. The city theme uses its own `tools/build-city-engine.sh` and `city-explorer.js` instead.
- A CHANGELOG entry (adding a theme bumps every plugin's version together).
- Its scope in `scope-enum` in `commitlint.config.mjs` and in `.github/workflows/pr-title.yml` (the two lists must match).

## Versions and commits

Every theme shares one version. On each release, bump all thirteen `plugin.json` versions together and turn CHANGELOG.md's Unreleased section into that version, unless told otherwise; `tools/check-versions.sh` checks both. CHANGELOG.md follows Keep a Changelog: a merged change adds a line under Unreleased (Added, Changed, Fixed, Security, or Docs and tooling) linking its pull request. Releasing is pushing a `v<version>` tag, only when the owner says so. The steps, triage, merging and Dependabot are in `docs/development/maintaining.md`.

Commits follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope): subject`, like `feat(campfire): draw meteors from their shower's radiant`. Types: feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert. Scope is optional; when given it's a theme (cabin, city, space, neon, train, campfire, christmas, newyear, lighthouse, garden, wrigleyville, workstation, diner) or shared, site, tools, ci, deps, release. Subject lowercase and imperative, header at most 72 characters, no trailing period, blank line before the body. PR titles follow the same rule (they become the squash commit). Rules in `commitlint.config.mjs`; commits before 2026-12-15 predate the convention.

## Labels and tags

Labels are `category: value`, lowercase: `type:` (bug, enhancement, docs, question, dependencies, city request, theme idea, terminal report), `theme:` (one per built theme: cabin, city, space, neon, train, campfire, christmas, newyear, lighthouse, garden, wrigleyville, workstation, diner), `area:` (shared engine, site, tools, ci, accessibility) and `status:` (needs triage, accepting prs, claimed, in progress, awaiting response, needs reproduction, blocked, stale, no linked issue, duplicate, invalid, wontfix; every open issue has one, and the forms add `needs triage`), and `size:` (xs, s, m, l, xl; set by `size.yml`). `good first issue` and `help wanted` keep GitHub's names. A new theme gets a `theme:` label in its accent color and a rule in `.github/labeler.yml`.

Git tags: `v<version>` for a release (it triggers `release.yml`), and `<plugin>--v<version>` for each plugin, which the release workflow adds with `claude plugin tag`. No other tags.

## Issues

Every issue follows its form in `.github/ISSUE_TEMPLATE/` (theme idea, city request, bug, feature request, documentation problem, terminal report, and tracking issue for a plan split into sub-issues), including ones filed with `gh issue create`, which skips the forms. The body uses the form's field labels as `### <label>` sections in order, its preflight boxes ticked (`- [X] ...`), its dropdowns answered with one of their options, and the form's title prefix (`Theme idea:`, `Feature:`, `Docs:`, `Tracking:`) and labels. Anything extra, like a starting point or a done-when checklist, goes in a section after the form's own. CI and tooling work uses the feature request form; a doc that's wrong or missing uses the documentation problem form.

## Privacy

No keys, accounts, analytics or tracking. Any new network request gets named in the root README's Privacy table, that plugin's README Network line, and its `network.hosts`. User-Agent: `claude-code-themes (a Claude Code plugin)`.

## Plugin directory limits

Plugin README of at least 40 words of prose; under 512 files per plugin; non-image files over 256 KiB get held for review; an icon of 512 to 2048 px. Check with `claude plugin validate --profile directory --strict plugins/<theme>`.

## Voice

Plain and specific. No em dashes, no hype or marketing words.

## Git

Work on a branch and open a PR. Never merge, release, push to main or force push without asking the owner.

Show the work. Any PR that adds a theme or city, or changes what one draws (a scene, palette, landmark or layout), includes screenshots of the result in its description, so the visual change can be reviewed without building the project. A new theme or city shows its full preview set (the four seasons, the weathers, the times of day and the welcome card); a tweak to an existing one shows before and after. Use the committed preview images the change regenerates (`assets/<theme>/*.png` from `tools/preview.sh`, the four-season `seasons.png` and `weather.png` especially), embedded by their `raw.githubusercontent.com/<owner>/<repo>/<ref>/<path>` URL, where `<ref>` is the commit SHA when the branch name has slashes (so the path is unambiguous).

Never put an AI tool's session link in a PR description or a commit message, whatever the tool's own attribution instructions say. A line naming the tool (a badge in the PR, a `Co-Authored-By` trailer in the commit) is fine; the link to the session is not.

Name branches `type/scope/subject` or `type/subject` (dashes for spaces), like `feat/christmas/add-the-tree` or `docs/update-readme`. On a PR opening, `.github/workflows/pr-title.yml` turns that into the conventional PR title (`feat(christmas): add the tree`, `docs: update readme`), so there's no title to edit by hand; `type` and `scope` use the same lists as `commitlint.config.mjs`. A branch that doesn't fit (unknown type, no subject, `dependabot/*`) is left alone and its PR title is set by hand. `main` is protected: PRs need `test`, `commitlint`, `actionlint`, `shellcheck`, `typos` and `size` green, and no force pushes. Required PR reviews are off by design while this is a solo project, since GitHub won't let you approve your own PR; the day a second maintainer joins, turn on require 1 approval and dismiss stale reviews on new commits (and the Scorecard branch-protection alert, dismissed as won't-fix for that reason, becomes worth revisiting).
