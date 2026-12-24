# Getting set up

What you need on your machine to work on the themes, and how to run them locally. For just installing and using the themes, see the [install guides](../install/linux.md) instead.

## What you need

- **Node 22.18 or newer**. The tools are TypeScript run directly by Node, no build step. `.nvmrc` names the major version CI uses, so `nvm use` (or `fnm use`) picks it; `package.json`'s `engines` names the minimum.
- **ImageMagick 7**, for rendering the preview images.
- **Claude Code**, to validate and test plugins. Testing is offline and needs no login. `npm ci` installs the version CI pins, as `npx claude`.
- **Ruby, Bundler and Jekyll**, only if you touch the promo site in `site/` (`cd site && bundle install`). `site/.ruby-version` names the Ruby CI uses, which rbenv, asdf and chruby pick up inside `site/`.

Check each:

```sh
node --version     # v22.18.0 or newer
magick --version   # Version: ImageMagick 7.x
claude --version   # any recent version; npx --no-install claude --version for CI's
cd site && ruby --version   # ruby 3.4.x, only for the site
```

## Or skip all that

The repo has a dev container (`.devcontainer/`) with Node, Ruby, ImageMagick 7, shellcheck and pipx, and `npm ci` already run. Open it in [GitHub Codespaces](https://codespaces.new/Slavetomints/claude-code-themes), or in VS Code with the Dev Containers extension (**Reopen in Container**), and `npm run check` works straight away. CI builds it and runs that on every change to it.

## Clone and bootstrap

```sh
git clone https://github.com/Slavetomints/claude-code-themes
cd claude-code-themes
npm ci                 # the pinned CI tools (Claude Code, commitlint); the themes themselves have no deps
```

## Your editor

Any editor works: `.editorconfig` sets two-space indents, LF line endings and a final newline. In VS Code (or VSCodium), opening the folder suggests the extensions for the linters CI runs (ESLint, markdownlint, YAML, ruff, typos, EditorConfig), and `.vscode/settings.json`:

- fixes what ESLint can when you save; nothing reformats the file, since formatting is by hand ([code standards](code-standards.md));
- uses the TypeScript `npm ci` installs;
- marks each plugin's `hooks/shared/` read-only, because it's a copy of `shared/`, so you edit the root instead;
- keeps generated files and build output out of search.

## Try the themes while you work

Install them from your clone so Claude Code reads them from the folder you are editing:

```sh
claude plugin marketplace add ./claude-code-themes
claude plugin install campfire-window@slavetomints-themes
```

After editing a plugin, run `/reload-plugins` in Claude Code to see the change, and `/welcome` to redraw the welcome card.

## Running it locally

One command runs every check CI runs, and prints what passed, failed or was skipped:

```sh
npm run check            # add -- --site to build the site and run htmlproofer and the axe check too
                         # (the axe check needs: npx playwright install chromium-headless-shell)
npm run fix              # sync shared/, apply ESLint's and markdownlint's fixes, format the Python
```

It runs the shared-engine sync check, the version check, the tools' type check, ESLint, markdownlint, the marketplace's and each plugin's strict and directory validation and tests, and the playground bundle checks. typos, actionlint, shellcheck, yamllint and ruff run when they're installed (yamllint, ruff and shellcheck also through `pipx`), and are listed as skipped otherwise; CI runs them all.

An optional pre-commit hook runs the quick ones on what you're committing (the sync check if `shared/` changed, ESLint and markdownlint on the staged files, typos if it's installed):

```sh
npm run hooks                        # turn it on
git commit --no-verify               # skip it once
git config --unset core.hooksPath    # turn it off
```

It's a plain script in `.githooks/`, with nothing to install; CI runs every check either way.

To run one piece while you work:

```sh
claude plugin test plugins/<theme>            # offline, no login
claude plugin validate --strict plugins/<theme>   # add --profile directory for the directory checks
tools/preview.sh                              # every theme's preview images
cd site && bundle exec jekyll serve           # the promo site at http://localhost:4000
```

When you are ready to open a pull request, see [commits and pull requests](commits-and-prs.md).

## Troubleshooting

### A theme doesn't load

**Symptom:** after an edit, nothing draws above the prompt, or Claude Code reports that a plugin's hooks module failed to load.

**Cause:** the module threw while loading: a syntax error, an import that doesn't resolve (a renamed export, a file that moved), or a `required` option left unset.

**Fix:** run `claude plugin validate --strict plugins/<theme>`, which type-checks the module and names the line. Then `/reload-plugins`. To see what the module logged, start Claude Code with `claude --debug-file /tmp/claude-debug.log` and search the file for the plugin's name.

### Your installed themes broke when you switched branches

**Symptom:** you checked out a branch and every theme you use stopped drawing, or a half-finished one took over.

**Cause:** if you installed the themes from your clone (`claude plugin marketplace add ./claude-code-themes`), Claude Code loads them from the folder you are editing. Whatever branch is checked out there is what your terminal runs.

**Fix:** keep that folder on `main`, and do risky or multi-step work in a git worktree beside it:

```sh
git worktree add ../claude-code-themes-wip -b fix/my-change
cd ../claude-code-themes-wip
# work, commit, push; then, once it's merged:
cd ../claude-code-themes && git worktree remove ../claude-code-themes-wip
```

### `tools/sync-shared.sh --check` fails

**Symptom:** CI's `test` job, or the check locally, says `out of date: plugins/<theme>/hooks/shared`.

**Cause:** a file in a plugin's `hooks/shared/` was edited, or `shared/` was edited without syncing. The plugin copies are generated from `shared/` at the repo root.

**Fix:** make the change in `shared/` at the root (move it there if you edited a copy), then run `tools/sync-shared.sh` and commit every copy it rewrites.

### The preview tools fail with ImageMagick

**Symptom:** `tools/preview.sh` or `tools/site-heroes.sh` fails with `magick: command not found`, or `convert` complains about its options.

**Cause:** the tools need ImageMagick 7, whose command is `magick`. ImageMagick 6 (still the default on some Linux distributions) only has `convert`.

**Fix:** install ImageMagick 7 and check `magick --version` prints `Version: ImageMagick 7`. On macOS, `brew install imagemagick`; on Linux, your distribution's `imagemagick` package if it is version 7, or the AppImage from imagemagick.org.

### `npx claude` says the native binary isn't installed

**Symptom:** after `npm ci`, `npx --no-install claude --version` fails with `claude native binary not installed`.

**Cause:** npm 11 and later run a package's install script only when `allowScripts` in `package.json` approves that exact version. Claude Code fetches its binary in its install script, so if the approval names another version, npm skips it.

**Fix:** on `main` the approval matches the pinned version (`tools/check-versions.sh` checks it). If you bumped Claude Code yourself, run `npm install-scripts approve @anthropic-ai/claude-code`, commit the `package.json` change, and run `npm ci` again.
